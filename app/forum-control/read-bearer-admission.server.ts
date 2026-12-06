// Native Stage 6 read admission only. This factory mounts no route, loads no
// secrets/configuration, and makes no external fetch. Never pass model input as
// auth runtime, database connection, trust binding, or client credentials.
import type { Client } from "pg";
import { bestEffortDiscardClient, createWebClient } from "../../db/postgres-deadlines";
import { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import type { AuthRuntime } from "../auth/request-context";
import { isBoundOwner } from "../authorization/owner";
import {
  ForumControlDenied, requireLockedForumControlGrant, requireScopedProviderClaims,
  type ForumControlBinding,
} from "./delegation-admission.server";
import {
  admitForumControlAccessToken, grantForAccessToken, loadForumControlGrant, requireRegisteredClientResource,
} from "./delegation-store.server";
import { forumControlReadScope } from "./oauth-read-scope";

export type ForumControlReadIdentity = Readonly<{ grantId: string; userId: string; sessionId: string }>;
type Binding = ForumControlBinding & { readonly redirectUri: string };
type Options = {
  readonly origin: string;
  readonly binding: Binding;
  readonly clientSecret: string;
  readonly auth: Pick<AuthRuntime, "handle" | "forumControl">;
  readonly connectionString: string;
  // The only optional seam; native Web DB deadlines are the default.
  readonly createClient?: (connectionString: string) => Client;
  readonly observationTimeoutMs?: number;
};

const responseLimit = 16_384;
const jsonTypes = "application/json";
const bearer = /^Bearer ([A-Za-z0-9_-]{1,2048})$/iu;
const deniedStatus = new Set([400, 401, 403]);
const field = (value: unknown, max = 512): value is string => typeof value === "string" &&
  value.length > 0 && value.length <= max && value.trim() === value;
const record = (value: unknown): value is Record<string, unknown> => value !== null &&
  typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;

export class ForumControlBearerUnavailable extends Error {
  constructor() { super("Native forum read admission unavailable"); this.name = "ForumControlBearerUnavailable"; }
}
const unavailable = () => new ForumControlBearerUnavailable();
const discardBody = (response: Response) => { void response.body?.cancel().catch(() => {}); };

function pinUrl(raw: string): URL {
  if (!field(raw, 2048)) throw new TypeError("Invalid native forum read binding");
  let url: URL;
  try { url = new URL(raw); } catch { throw new TypeError("Invalid native forum read binding"); }
  if (url.protocol !== "https:" || url.href !== raw || url.username || url.password || url.hash) {
    throw new TypeError("Invalid native forum read binding");
  }
  return url;
}

// Checked/depth-bounded before consuming provider claims. JSON.parse alone
// accepts duplicate keys, including escaped aliases of security fields.
function decodeUniqueJson(text: string): unknown {
  const data: unknown = JSON.parse(text);
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[{}[\]:,]/gu) ?? [];
  const stack: (Set<string> | null)[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "{" || token === "[") {
      if (stack.length >= 32) throw unavailable();
      stack.push(token === "{" ? new Set() : null);
    } else if (token === "}" || token === "]") stack.pop();
    else if (token.startsWith('"') && tokens[i + 1] === ":") {
      const keys = stack.at(-1), key = JSON.parse(token) as string;
      if (!keys || keys.has(key)) throw unavailable();
      keys.add(key);
    }
  }
  return data;
}

async function readClaims(response: Response, signal: AbortSignal): Promise<unknown> {
  const declared = response.headers.get("Content-Length");
  if (declared !== null && (!/^\d+$/u.test(declared) || Number(declared) > responseLimit)) {
    discardBody(response); throw unavailable();
  }
  const reader = response.body?.getReader();
  if (!reader) throw unavailable();
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", stop, { once: true });
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    let size = 0, text = "";
    for (;;) {
      if (signal.aborted) throw unavailable();
      const item = await reader.read();
      if (signal.aborted) throw unavailable();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > responseLimit) throw unavailable();
      text += decoder.decode(item.value, { stream: true });
    }
    return decodeUniqueJson(text + decoder.decode());
  } finally { signal.removeEventListener("abort", stop); stop(); }
}

/**
 * Inject the configured native AuthRuntime and bind to its exact provisioned
 * confidential OAuth client. Its own handler validates introspection on a
 * native owned client; this boundary then repeats the installed persisted
 * token/grant checks under all needed locks on a separate owned native client.
 * No unconfirmed scope crosses this boundary. Route hosts must still enforce
 * ingress budget before calling, and fresh grant/permissions on every later
 * ledger/planner/projection operation; this read cannot authorize effects.
 */
export function createNativeForumControlReadBearer(options: Options):
(request: Request) => Promise<ForumControlReadIdentity | null> {
  const {
    origin, clientSecret, auth, connectionString, createClient = createWebClient,
    observationTimeoutMs = 5000,
  } = options;
  const binding: Binding = Object.freeze({ ...options.binding });
  if (!field(origin, 2048)) throw new TypeError("Invalid native forum read binding");
  const base = pinUrl(origin + "/");
  if (base.protocol !== "https:" || base.origin !== origin || binding.issuer !== origin + "/api/auth" ||
      !field(clientSecret, 4096) || !/^[!-~]{1,4096}$/u.test(clientSecret) || !field(binding.clientId) ||
      !isBoundOwner(binding.ownerUserId, binding.ownerUserId) || !field(binding.ownerUserId) ||
      !/^[1-9][0-9]{0,19}$/u.test(binding.repositoryId) ||
      !field(connectionString, 8192) || typeof createClient !== "function" ||
      typeof auth?.handle !== "function" || typeof auth.forumControl?.revokeGrant !== "function" ||
      !Number.isSafeInteger(observationTimeoutMs) || observationTimeoutMs < 1 || observationTimeoutMs > 8000) {
    throw new TypeError("Invalid native forum read binding");
  }
  const resource = pinUrl(binding.resource), redirect = pinUrl(binding.redirectUri);
  if (resource.search || redirect.href === resource.href) throw new TypeError("Invalid native forum read binding");
  const introspectionUrl = binding.issuer + "/oauth2/introspect";
  const requestRoute = origin + "/api/forum-control/request";
  const statusRoute = origin + "/api/forum-control/status";
  const nativeHandle = auth.handle.bind(auth);

  async function observe(token: string): Promise<unknown> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const abort = new Promise<never>((_, reject) => { timer = setTimeout(() => {
      controller.abort(); reject(unavailable());
    }, observationTimeoutMs); });
    async function introspect() {
      const response = await nativeHandle(new Request(introspectionUrl, {
        method: "POST", headers: { accept: jsonTypes, "cache-control": "no-store" }, redirect: "error",
        signal: controller.signal,
        body: new URLSearchParams({
          client_id: binding.clientId, client_secret: clientSecret, token, token_type_hint: "access_token",
        }),
      }));
      if (!(response instanceof Response)) throw unavailable();
      if (controller.signal.aborted || response.redirected || (response.url !== "" && response.url !== introspectionUrl) ||
          response.headers.has("Set-Cookie")) {
        discardBody(response); throw unavailable();
      }
      if (deniedStatus.has(response.status)) { discardBody(response); throw new ForumControlDenied(); }
      if (response.status !== 200 || response.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() !== jsonTypes) {
        discardBody(response); throw unavailable();
      }
      return readClaims(response, controller.signal);
    }
    try { return await Promise.race([abort, introspect()]); }
    finally { clearTimeout(timer); controller.abort(); }
  }

  return async function admitBearer(request) {
    if (!(request instanceof Request) || request.method !== "POST" ||
        (request.url !== requestRoute && request.url !== statusRoute) || request.headers.has("Cookie")) return null;
    const token = bearer.exec(request.headers.get("Authorization") ?? "")?.[1];
    if (!token) return null;
    let client: Client | undefined;
    try {
      const claims = await observe(token);
      if (!record(claims) || typeof claims.active !== "boolean") throw unavailable();
      if (claims.active !== true) return null;
      client = createClient(connectionString);
      const conn = client;
      await conn.connect();
      const lifecycle = new AuthLifecycleTransaction(conn);
      return await lifecycle.run(async () => {
        // Match the native provider's first lock. It serializes mint/revoke
        // while the scope is observed. Session, grant and registration are
        // then explicitly relocked and checked with installed helpers.
        const owner = await conn.query<{ id: string }>('select id from "user" where id=$1 for no key update',
          [binding.ownerUserId]);
        if (owner.rows.length !== 1 || owner.rows[0]?.id !== binding.ownerUserId) throw new ForumControlDenied();
        const grant = await admitForumControlAccessToken(conn, binding, token, claims, forumControlReadScope);
        const locked = await requireLockedForumControlGrant(conn, lifecycle, binding, grant.id,
          { userId: grant.userId, sessionId: grant.sessionId },
          (db, id) => loadForumControlGrant(db, id, true), forumControlReadScope);
        await requireRegisteredClientResource(conn, binding, true);
        // Recheck the exact opaque token binding + DB clock after locks;
        // a replacement token, session or grant never inherits this request.
        const live = await grantForAccessToken(conn, binding, token);
        if (!live || live.id !== locked.id || live.userId !== locked.userId || live.sessionId !== locked.sessionId)
          throw new ForumControlDenied();
        requireScopedProviderClaims(claims, binding, live, forumControlReadScope);
        return Object.freeze({ grantId: locked.id, userId: locked.userId, sessionId: locked.sessionId });
      });
    } catch (error) {
      if (error instanceof ForumControlDenied) return null;
      // No credential, client ID, route query, response body, or nested error
      // propagates. Distinguish denied from unavailable for only 401/503.
      throw unavailable();
    } finally { if (client) bestEffortDiscardClient(client); }
  };
}
