import { timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import process from "node:process";

const defaultOrigin = "VICO_PUBLIC_ORIGIN";
const secretHeader = "x-vico-ingress-token";
const assetTypes = new Map([
  [".css", "text/css; charset=utf-8"], [".js", "text/javascript; charset=utf-8"],
  [".webp", "image/webp"], [".avif", "image/avif"], [".png", "image/png"],
  [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".svg", "image/svg+xml"],
  [".woff", "font/woff"], [".woff2", "font/woff2"], [".ico", "image/x-icon"],
]);
const hopByHop = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade",
]);

function required(name) {
  const value = process.env[name];
  if (!value || /[\r\n]/u.test(value)) throw new Error(name + " is missing or invalid");
  return value;
}

function canonicalOrigin(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error(defaultOrigin + " is invalid"); }
  if (url.protocol !== "https:" || (value !== url.origin && value !== url.origin + "/") ||
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error(defaultOrigin + " must be an exact HTTPS origin");
  }
  return url;
}

function neonDsn(name) {
  const value = required(name);
  let url, role;
  try {
    url = new URL(value);
    role = decodeURIComponent(url.username);
  } catch { throw new Error(name + " is invalid"); }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname.endsWith(".neon.tech") ||
      !role || !url.password || url.pathname.length <= 1 || url.hash || (url.port && url.port !== "5432") ||
      // The pinned pg client does not enforce libpq channel_binding DSN
      // options; accept only the TLS policy this runner can actually enforce.
      [...url.searchParams.keys()].some(key => key !== "sslmode") ||
      url.searchParams.getAll("sslmode").length !== 1 ||
      url.searchParams.get("sslmode") !== "verify-full") {
    throw new Error(name + " must be a Neon runtime DSN with sslmode=verify-full");
  }
  return { value, role };
}

function deny(output, status, body) {
  output.writeHead(status, { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" }).end(body);
}

function single(raw, header) {
  const values = raw.headersDistinct[header];
  return values?.length === 1 ? values[0] : null;
}

function nominated(values) {
  return new Set((values || []).flatMap(value => value.split(",")).map(value => value.trim().toLowerCase()));
}

function safeRequestHeaders(raw) {
  const headers = new Headers();
  const additionallyBlocked = nominated(raw.headersDistinct.connection);
  for (const [name, values] of Object.entries(raw.headersDistinct)) {
    if (hopByHop.has(name) || additionallyBlocked.has(name) || name === "forwarded" || name === secretHeader ||
        name === "x-real-ip" || name === "true-client-ip" ||
        name.startsWith("x-forwarded-") || name.startsWith("cf-")) continue;
    if (name === "cookie") headers.set(name, values.join("; "));
    else for (const value of values) headers.append(name, value);
  }
  return headers;
}

function responseHeaders(response) {
  const additionallyBlocked = nominated([response.headers.get("connection") ?? ""]);
  const headers = Object.fromEntries([...response.headers].filter(([name]) =>
    name !== "set-cookie" && !hopByHop.has(name) && !additionallyBlocked.has(name)));
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers["set-cookie"] = cookies;
  return headers;
}

async function assetIndex(directory) {
  const map = new Map();
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const type = assetTypes.get(extname(entry.name));
    if (!entry.isFile() || !type || !/^[a-zA-Z0-9._-]+$/u.test(entry.name)) {
      throw new Error("Unexpected generated Node client asset");
    }
    map.set("/assets/" + entry.name, { url: new URL(entry.name, directory), type });
  }
  if (!map.size) throw new Error("Vico Node assets are missing");
  return map;
}

async function main() {
  if (process.env.NODE_ENV !== "production") throw new Error("Use NODE_ENV=production for the pilot");
  const origin = canonicalOrigin(required(defaultOrigin));
  const ingressToken = required("VICO_INGRESS_TOKEN");
  const authSecret = required("BETTER_AUTH_SECRET");
  if (!/^[A-Za-z0-9_-]{43,128}$/u.test(ingressToken) || authSecret.length < 32 || authSecret === ingressToken) {
    throw new Error("Configure independent, randomly generated ingress and Better Auth secrets");
  }
  const tokenBytes = Buffer.from(ingressToken);
  const loc = neonDsn("VICO_NEON_LOCALIZATION_URL");
  const web = neonDsn("VICO_NEON_WEB_URL");
  if (loc.role === web.role ||
      ![loc.role, web.role].every(role => !/(^postgres$|owner|migrat|superuser)/iu.test(role))) {
    throw new Error("Configure two distinct non-owner Neon runtime roles");
  }
  const portText = process.env.PORT || "47125";
  const port = Number(portText);
  if (!/^\d{1,5}$/u.test(portText) || port < 1024 || port > 65535) throw new Error("PORT is invalid");
  const root = new URL("../", import.meta.url);
  const assets = await assetIndex(new URL("build/client/assets/", root));
  const { entry } = await import(new URL("build/server/index.js", root));
  if (typeof entry?.module?.createNodeApplication !== "function") throw new Error("Use the Vico Node Vite config");
  const application = entry.module.createNodeApplication();
  const env = {
    HYPERDRIVE: { connectionString: loc.value },
    WEB_HYPERDRIVE: { connectionString: web.value },
    BETTER_AUTH_SECRET: authSecret,
    BETTER_AUTH_URL: origin.origin,
  };
  const background = new Set();

  // Integration point for the opt-in diagnostic collector: wrap this
  // listener when constructing the server, not the streaming response.
  const handleHttp = (incoming, outgoing) => {
    const respond = async () => {
      const supplied = single(incoming, secretHeader);
      if (incoming.socket.remoteAddress !== "127.0.0.1" ||
          typeof supplied !== "string" || !/^[A-Za-z0-9_-]{43,128}$/u.test(supplied)) {
        deny(outgoing, 403, "Forbidden"); return;
      }
      const received = Buffer.from(supplied);
      if (received.length !== tokenBytes.length || !timingSafeEqual(received, tokenBytes)) {
        deny(outgoing, 403, "Forbidden"); return;
      }

      const host = single(incoming, "host");
      const raw = incoming.url;
      if (host?.toLowerCase() !== origin.host || typeof raw !== "string" ||
          !raw.startsWith("/") || raw.startsWith("//") || /[\\#\u0000-\u0020\u007f]/u.test(raw)) {
        deny(outgoing, 400, "Bad request"); return;
      }
      const url = new URL(raw, origin);
      if (url.origin !== origin.origin) { deny(outgoing, 400, "Bad request"); return; }
      const method = incoming.method;
      const isRead = method === "GET" || method === "HEAD";
      if (isRead && url.pathname === "/healthz") {
        outgoing.writeHead(204, { "cache-control": "no-store" }).end(); return;
      }

      const asset = assets.get(url.pathname);
      if (asset && isRead) {
        outgoing.writeHead(200, {
          "content-type": asset.type,
          "cache-control": "private, max-age=31536000, immutable",
          "x-content-type-options": "nosniff",
        });
        if (method === "HEAD") outgoing.end();
        else await pipeline(createReadStream(asset.url), outgoing);
        return;
      }
      if (url.pathname.startsWith("/assets/")) { deny(outgoing, 404, "Not found"); return; }

      const abort = new AbortController();
      outgoing.once("close", () => { if (!outgoing.writableFinished) abort.abort(); });
      incoming.once("aborted", () => abort.abort());
      if (outgoing.destroyed) return;
      const request = new Request(url, {
        method, headers: safeRequestHeaders(incoming), signal: abort.signal,
        ...(isRead ? {} : { body: Readable.toWeb(incoming), duplex: "half" }),
      });
      const response = await application.fetch(request, env, {
        waitUntil(promise) {
          const task = Promise.resolve(promise).catch(() => console.error("vico_node_background_failed"))
            .finally(() => background.delete(task));
          background.add(task);
        },
      });
      outgoing.writeHead(response.status, { ...responseHeaders(response), "cache-control": "private, no-store" });
      if (response.body && method !== "HEAD") await pipeline(Readable.fromWeb(response.body), outgoing);
      else { await response.body?.cancel(); outgoing.end(); }
    };
    void respond().catch(() => {
      if (!outgoing.destroyed) {
        if (outgoing.headersSent) outgoing.destroy();
        else deny(outgoing, 500, "Unexpected server failure");
        console.error("vico_node_request_failed");
      }
    });
  };
  const server = createServer({
    requestTimeout: 30_000, headersTimeout: 15_000, keepAliveTimeout: 5_000,
  }, handleHttp);
  server.once("error", () => { console.error("vico_node_listen_failed"); process.exitCode = 1; });
  server.listen(port, "127.0.0.1", () => console.log("Vico Node pilot listening on loopback port " + port));

  const shutdown = () => {
    const deadline = setTimeout(() => { server.closeAllConnections(); process.exit(1); }, 15_000);
    deadline.unref();
    server.close(() => {
      void Promise.allSettled(background).finally(() => clearTimeout(deadline));
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

try { await main(); }
catch (error) {
  const message = error?.message;
  const configuration = typeof message === "string" &&
    /^(VICO_|PORT is invalid|Configure |Unexpected generated Node client asset|Vico Node assets are missing|Use the Vico Node Vite config|Use NODE_ENV=production)/u.test(message);
  console.error(configuration ? message : "Vico Node pilot could not start");
  process.exitCode = 1;
}
