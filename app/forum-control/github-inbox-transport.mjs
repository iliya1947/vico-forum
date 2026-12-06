// Dormant App-only transport extracted from 0aa65a8:
// github-transport.server.ts:7–97,141–218,233–267;
// transport-wire.server.ts:8–79,155–178. No Actions or generic network access.
const origin = "https://api.github.com";
const apiVersion = "2026-03-10";
const uuid = value => typeof value === "string" && value.length === 36 &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const id = value => typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? String(value) : null;
const validId = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) && id(Number(value)) === value;
const segment = value => typeof value === "string" && /^[A-Za-z0-9_.-]{1,100}$/u.test(value) &&
  value.trim() === value && value !== "." && value !== "..";
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every(k => Object.hasOwn(value, k));
const keys = ["repositoryId", "repositoryOwnerId", "appId", "installationId", "botUserId",
  "inboxIssueId", "inboxNumber", "owner", "repository"];
const encoder = new TextEncoder();

export class ForumInboxTransportUnavailable extends Error {
  constructor() { super("Forum inbox transport unavailable"); this.name = "ForumInboxTransportUnavailable"; }
}
const unavailable = () => new ForumInboxTransportUnavailable();

function parseUnique(text) {
  const result = JSON.parse(text);
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[{}[\]:,]/g) ?? [];
  const stack = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "{" || token === "[") {
      if (stack.length >= 32) throw unavailable();
      stack.push(token === "{" ? new Set() : null);
    } else if (token === "}" || token === "]") stack.pop();
    else if (token.startsWith('"') && tokens[i + 1] === ":") {
      const names = stack.at(-1);
      const name = JSON.parse(token);
      if (!names || names.has(name)) throw unavailable();
      names.add(name);
    }
  }
  return result;
}

async function bounded(message, max) {
  const length = message.headers.get("Content-Length");
  if (length !== null && (!/^\d+$/u.test(length) || Number(length) > max)) throw unavailable();
  const reader = message.body?.getReader();
  if (!reader) throw unavailable();
  try {
    const chunks = [];
    let size = 0;
    for (;;) {
      const read = await reader.read();
      if (read.done) break;
      size += read.value.byteLength;
      if (size > max) throw unavailable();
      chunks.push(read.value);
    }
    const result = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
    return result;
  } finally { void reader.cancel().catch(() => {}); }
}
const decode = bytes => parseUnique(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
const base64url = bytes => btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const intoJWT = value => base64url(encoder.encode(JSON.stringify(value)));

function encodeEnvelope(value, kind = value?.kind) {
  if (!exact(value, ["version", "kind", "ref", "requestId"]) || value.version !== 1 ||
      (kind !== "request" && kind !== "receipt") || value.kind !== kind ||
      !uuid(value.ref) || !uuid(value.requestId)) throw new TypeError("Invalid forum inbox envelope");
  return JSON.stringify({ version: 1, kind, ref: value.ref, requestId: value.requestId });
}
function parseEnvelope(body) {
  if (typeof body !== "string" || body.length > 256) return null;
  try {
    const value = parseUnique(body);
    return encodeEnvelope(value) === body ? value : null;
  } catch { return null; }
}

function provisionedBinding(value) {
  if (!exact(value, keys)) throw new TypeError("Exact forum inbox binding required");
  const b = Object.freeze({ ...value });
  if (![b.repositoryId, b.repositoryOwnerId, b.appId, b.installationId,
    b.botUserId, b.inboxIssueId].every(validId) || !id(b.inboxNumber) ||
    !segment(b.owner) || !segment(b.repository)) throw new TypeError("Invalid forum inbox binding");
  return b;
}

/**
 * No defaults can activate transport or make network calls. Enabled composition
 * provides native fetch and a host-owned shared hard-stop reservation function.
 * reserveSubrequest() must durably account against the admitted allowance and
 * return exactly true before each attempt (including uncertain responses).
 * No retries/refunds are supplied here. Host also limits ingress before calling
 * webhook verification. Subrequest count is <=4 per verify/preflight+POST and
 * <=5 per bounded find, regardless of response. This is not a daily budget by itself.
 */
export function createForumGitHubInboxTransport({
  enabled = false, binding, privateKey, webhookSecret, fetcher, reserveSubrequest,
} = {}) {
  if (enabled === false) return null;
  if (enabled !== true || typeof fetcher !== "function" || typeof reserveSubrequest !== "function" ||
      typeof webhookSecret !== "string" || webhookSecret.length < 32 || webhookSecret.length > 4096)
    throw new TypeError("Complete native forum inbox configuration required");
  const b = provisionedBinding(binding);
  if (privateKey?.type !== "private" || privateKey.algorithm?.name !== "RSASSA-PKCS1-v1_5" ||
      privateKey.algorithm.hash?.name !== "SHA-256" || !Number.isSafeInteger(privateKey.algorithm.modulusLength) ||
      privateKey.algorithm.modulusLength < 2048 || !privateKey.usages?.includes("sign"))
    throw new TypeError("Native GitHub App signing key required");

  const repoPath = "/repos/" + b.owner + "/" + b.repository;
  const issuePath = repoPath + "/issues/" + b.inboxNumber;
  const repository = value => record(value) && id(value.id) === b.repositoryId &&
    value.private === true && value.visibility === "private" && id(value.owner?.id) === b.repositoryOwnerId;
  const issue = value => record(value) && id(value.id) === b.inboxIssueId && value.number === b.inboxNumber &&
    value.state === "open" && !Object.hasOwn(value, "pull_request");
  const bot = value => record(value) && id(value.id) === b.botUserId && value.type === "Bot";
  const trustedComment = value => {
    if (!record(value) || !bot(value.user) || !record(value.performed_via_github_app) ||
        id(value.performed_via_github_app.id) !== b.appId || value.issue_url !== origin + issuePath) return null;
    const commentId = id(value.id), envelope = parseEnvelope(value.body);
    return commentId && envelope ? { commentId, envelope } : null;
  };
  const sameComment = (value, encoded) => {
    const comment = trustedComment(value);
    return comment && value.body === encoded ? comment.commentId : null;
  };

  let token;
  async function api(path, bearer, status, body, allowMissing = false) {
    try {
      if (await reserveSubrequest() !== true) throw unavailable();
      const authentication = typeof bearer === "function" ? await bearer() : bearer;
      const response = await fetcher(origin + path, {
        method: body ? "POST" : "GET", redirect: "manual", signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + authentication,
          "X-GitHub-Api-Version": apiVersion, "User-Agent": "Vico-Forum-Control",
          ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (allowMissing && response.status === 404) {
        void response.body?.cancel().catch(() => {});
        return null;
      }
      if (response.status !== status) {
        void response.body?.cancel().catch(() => {});
        throw unavailable();
      }
      return decode(await bounded(response, 1048576));
    } catch { throw unavailable(); }
  }

  async function appJwt() {
    const now = Math.floor(Date.now() / 1000);
    const start = intoJWT({ alg: "RS256", typ: "JWT" }) + "." +
      intoJWT({ iss: b.appId, iat: now - 60, exp: now + 480 });
    const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, encoder.encode(start));
    return start + "." + base64url(new Uint8Array(signature));
  }

  async function mint() {
    const result = await api("/app/installations/" + b.installationId + "/access_tokens", appJwt, 201,
      { repository_ids: [Number(b.repositoryId)], permissions: { issues: "write" } });
    if (!record(result) || typeof result.token !== "string" || !/^[!-~]{1,4096}$/u.test(result.token) || result.token.trim() !== result.token ||
        typeof result.expires_at !== "string" || !record(result.permissions) || result.permissions.issues !== "write" ||
        !Object.entries(result.permissions).every(([name, level]) =>
          (name === "issues" && level === "write") || (name === "metadata" && level === "read")) ||
        (Object.hasOwn(result, "repositories") && (!Array.isArray(result.repositories) || result.repositories.length !== 1 ||
          id(result.repositories[0]?.id) !== b.repositoryId))) throw unavailable();
    const expires = Date.parse(result.expires_at);
    if (!Number.isFinite(expires) || expires <= Date.now() + 30000) throw unavailable();
    token = { value: result.token, expires };
    return token.value;
  }
  async function installationToken() {
    if (token && token.expires > Date.now() + 30000) return token.value;
    // Cache the finalized token, not an in-flight Worker request promise.
    return mint();
  }
  async function inboxToken() {
    const bearer = await installationToken();
    if (!repository(await api(repoPath, bearer, 200)) || !issue(await api(issuePath, bearer, 200))) throw unavailable();
    return bearer;
  }
  async function prepare(envelope, kind) {
    const body = encodeEnvelope(envelope, kind);
    const bearer = await inboxToken();
    // Caller must make the durable before-POST reservation separately.
    // One handle can be used once. The outcome is candidate ID, not readback.
    let attempted = false;
    return async () => {
      if (attempted) throw unavailable();
      attempted = true;
      const response = await api(issuePath + "/comments", bearer, 201, { body });
      const commentId = sameComment(response, body);
      if (!commentId) throw unavailable();
      return commentId;
    };
  }

  return Object.freeze({
    async verifyRequestWebhook(request) {
      if (!(request instanceof Request)) return null;
      const deliveryId = request.headers.get("X-GitHub-Delivery");
      const signature = request.headers.get("X-Hub-Signature-256");
      const json = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase() === "application/json";
      if (request.method !== "POST" || !json || request.headers.get("X-GitHub-Event") !== "issue_comment" ||
          !uuid(deliveryId) || !signature || signature.length !== 71 || !/^sha256=[0-9a-f]{64}$/u.test(signature)) return null;
      try {
        const raw = await bounded(request, 262144);
        const supplied = Uint8Array.from(signature.slice(7).match(/../g), hex => parseInt(hex, 16));
        const key = await crypto.subtle.importKey("raw", encoder.encode(webhookSecret),
          { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
        if (!await crypto.subtle.verify("HMAC", key, supplied, raw)) return null;
        const body = decode(raw);
        if (!record(body) || body.action !== "created" || !repository(body.repository) || !issue(body.issue) ||
            !bot(body.sender) || !record(body.installation) || id(body.installation.id) !== b.installationId) return null;
        const reply = trustedComment(body.comment);
        if (!reply || reply.envelope.kind !== "request") return null;
        return { deliveryId, ...reply };
      } catch { return null; }
    },
    prepareRequestPublication(envelope) { return prepare(envelope, "request"); },
    prepareReceiptPublication(envelope) { return prepare(envelope, "receipt"); },
    async findCandidate(envelope, since) {
      const body = encodeEnvelope(envelope);
      if (!(since instanceof Date) || !Number.isFinite(since.getTime())) throw new TypeError("Invalid inbox search time");
      const after = new Date(Math.floor(since.getTime() / 1000) * 1000 - 1000).toISOString();
      const bearer = await inboxToken();
      for (let page = 1; page <= 2; page++) {
        const query = new URLSearchParams({ since: after, per_page: "50", page: String(page) });
        const rows = await api(issuePath + "/comments?" + query, bearer, 200);
        if (!Array.isArray(rows) || rows.length > 50) throw unavailable();
        for (const row of rows) {
          const commentId = sameComment(row, body);
          if (commentId) return commentId;
        }
        if (rows.length < 50) break;
      }
      return null; // absence is not a licence to publish again
    },
    async verifyComment(commentId, envelope) {
      const body = encodeEnvelope(envelope);
      if (!validId(commentId)) return false;
      const bearer = await inboxToken();
      const result = await api(repoPath + "/issues/comments/" + commentId, bearer, 200, undefined, true);
      return sameComment(result, body) === commentId;
    },
  });
}
