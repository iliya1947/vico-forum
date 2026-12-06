// Dormant orchestration only: never import this into or mount a Worker by default.
// No credentials, runtime settings, client, or fallback authorization.
import { ForumControlLedgerRejected } from "../../db/forum-control-read-ledger.mjs";
import { forumControlLedgerTools } from "../../db/forum-control-read-delivery.mjs";

const tools = new Set(forumControlLedgerTools);
const routes = new Set(["request", "status", "webhook"]);
const headers = { "cache-control": "private, no-store", "referrer-policy": "no-referrer" };
const blank = status => new Response(null, { status, headers });
const json = value => Response.json(value, { headers });
const uuid = value => typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const field = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const literalId = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const identity = value => {
  if (!record(value) || ![value.grantId, value.userId, value.sessionId].every(field)) return null;
  return Object.freeze({ grantId: value.grantId, userId: value.userId, sessionId: value.sessionId });
};
const metadata = value => exact(value, ["requestId", "requestRef", "receiptRef"]) &&
  [value.requestId, value.requestRef, value.receiptRef].every(uuid);
const publication = value => exact(value, ["requestId", "ref", "commentId"]) &&
  uuid(value.requestId) && uuid(value.ref) && literalId(value.commentId);
const outputStatus = new Set(["read-ok", "denied", "conflict", "stale", "unavailable"]);
const pending = request => ({
  requestId: request.requestId, status: "pending", code: "delivery-pending",
  ...(request.tool === "inspect_decide_complaint" ? { op: "decide_complaint" }
    : request.tool === "list_complaint_cases" || request.tool === "read_complaint_review" ? { op: request.tool } : {}),
});
const statusPending = id => ({ requestId: id, transport: "pending", status: "pending", code: "delivery-pending" });
const statusUnavailable = id => ({
  requestId: id, transport: "unavailable", status: "unavailable", code: "receipt-unavailable",
});
function isAllowedRequest(value, validate) {
  if (!exact(value, ["version", "tool", "requestId", "arguments"]) || value.version !== 1 ||
      !tools.has(value.tool) || !uuid(value.requestId) || !record(value.arguments)) return false;
  const args = value.arguments;
  if (value.tool === "prepare_task" && (!exact(args, ["mode", "targets"]) || args.mode !== "single" ||
      !Array.isArray(args.targets) || args.targets.length !== 1 || !exact(args.targets[0], ["steps"]) ||
      !Array.isArray(args.targets[0].steps) || args.targets[0].steps.length !== 1 ||
      !uuid(args.targets[0].steps[0]))) return false;
  if (value.tool === "read_task_status" && (!exact(args, ["taskId"]) || !uuid(args.taskId))) return false;
  return validate("input", value.tool, args) === true;
}

// Parse JSON grammar first, then reject duplicates (including escaped aliases)
// and excessive nesting. The input is already strict, bounded UTF-8.
function parseUnique(text) {
  const data = JSON.parse(text);
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[{}[\]:,]/gu) ?? [];
  const stack = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "{" || token === "[") {
      if (stack.length >= 32) throw new Error("Invalid bounded JSON");
      stack.push(token === "{" ? new Set() : null);
    } else if (token === "}" || token === "]") stack.pop();
    else if (token.startsWith('"') && tokens[i + 1] === ":") {
      const keys = stack.at(-1), key = JSON.parse(token);
      if (!keys || keys.has(key)) throw new Error("Invalid bounded JSON");
      keys.add(key);
    }
  }
  return data;
}

async function readUnique(request, limit, timeoutMs) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Invalid bounded JSON");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const stop = () => { void reader.cancel().catch(() => {}); };
  let expired = false, timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => {
    expired = true; stop(); reject(new Error("Input timeout"));
  }, timeoutMs); });
  async function consume() {
    let size = 0, text = "";
    for (;;) {
      const part = await reader.read();
      if (expired) throw new Error("Input timeout");
      if (part.done) break;
      size += part.value?.byteLength ?? limit + 1;
      if (size > limit) throw new Error("Body too large");
      text += decoder.decode(part.value, { stream: true });
    }
    return parseUnique(text + decoder.decode());
  }
  try { return await Promise.race([timeout, consume()]); }
  finally { clearTimeout(timer); stop(); }
}

function requireMethods(value, names) {
  if (!value || names.some(name => typeof value[name] !== "function"))
    throw new TypeError("Missing native forum orchestration dependency");
}

/**
 * Trusted closures only. No parameter below derives authority from JSON.
 * reserveIngress(route) must durably enforce a hard cap before native I/O.
 * admitBearer(Request) verifies the exact native OAuth client/resource and live
 * Owner/grant/source session and returns scope only. resolveVerifiedWebhookScope
 * belongs to delivery, verifies the signed opaque tuple, and resolves via the
 * persisted ledger. The ledger independently verifies again when claiming.
 * executePlanner(request, {scope, readArtifact}) uses native complaint access +
 * locked current admission; readArtifact independently re-verifies retained
 * provenance and projection. transact behind the ledger waits for definite
 * COMMIT, so a successful finish is a unique, non-recoverable send authority.
 * Both receipt gates require the private capability minted by this exact
 * ledger facade after one definite finish. Preflight eligibility is checked
 * before App preflight and final eligibility consumes the capability once. prepareReceiptPublication may only preflight
 * App identity and return one sender; sender performs one POST with no retry.
 * Proof.forReceiptReadback and ledger.record/read must freshly verify exact
 * App provenance; an ACK or a successful finish is never published status.
 * All injected native operations enforce their own finite I/O deadlines.
 */
export function createForumComplaintHttpOrchestrator({
  enabled = false, origin, reserveIngress, admitBearer, delivery, proof, ledger,
  executePlanner, validate, permitReceiptPreflight, permitReceiptPost, prepareReceiptPublication,
  inputTimeoutMs = 3000,
} = {}) {
  if (enabled === false) return async () => blank(404);
  if (enabled !== true || typeof origin !== "string" || !Number.isSafeInteger(inputTimeoutMs) ||
      inputTimeoutMs < 1 || inputTimeoutMs > 8000) throw new TypeError("Invalid native forum routing configuration");
  const pinned = new URL(origin);
  if (pinned.protocol !== "https:" || pinned.origin !== origin) throw new TypeError("Exact HTTPS forum origin required");
  if ([reserveIngress, admitBearer, executePlanner, validate, permitReceiptPreflight, permitReceiptPost,
    prepareReceiptPublication].some(fn => typeof fn !== "function"))
    throw new TypeError("Missing native forum orchestration dependency");
  requireMethods(delivery, ["postOnce", "resolveVerifiedWebhookScope"]);
  requireMethods(proof, ["fromRequestWebhook", "forReceiptReadback"]);
  requireMethods(ledger, ["register", "claimVerifiedRequest", "finish", "recordVerifiedReceipt", "locate", "readVerified"]);

  async function handleWebhook(request) {
    let found;
    try { found = await proof.fromRequestWebhook(request); }
    catch { return blank(503); }
    if (!publication(found?.publication) || !found.evidence || !uuid(found.deliveryId)) return blank(403);
    // After verified ingress give a generic acknowledgement regardless of
    // claim, projection, send or readback. No webhook response discloses data.
    try {
      const scope = identity(await delivery.resolveVerifiedWebhookScope(found.publication, found.evidence));
      if (!scope) return blank(202);
      const selected = await ledger.claimVerifiedRequest(scope, found.publication, found.evidence);
      if (!isAllowedRequest(selected?.request, validate) || selected.request.requestId !== found.publication.requestId ||
          selected.claim?.requestId !== selected.request.requestId || selected.claim.requestRef !== found.publication.ref ||
          !uuid(selected.claim.receiptRef)) return blank(202);
      const readArtifact = async artifactId => {
        if (!uuid(artifactId)) return null;
        const located = await ledger.locate(scope, artifactId, "artifact");
        if (located?.state !== "receipt-observed" || !publication(located.publication)) return null;
        return ledger.readVerified(scope, located.publication, proof.forReceiptReadback(located.publication), artifactId);
      };
      const plan = await executePlanner(selected.request, { scope, readArtifact });
      if (!exact(plan, ["result", "artifact"])) return blank(202);
      const fresh = await ledger.finish(scope, selected.claim, plan.result, plan.artifact);
      if (!metadata(fresh) || fresh.requestId !== selected.claim.requestId ||
          fresh.requestRef !== selected.claim.requestRef || fresh.receiptRef !== selected.claim.receiptRef ||
          await permitReceiptPreflight(scope, selected.claim) !== true) return blank(202);
      const envelope = Object.freeze({ version: 1, kind: "receipt", requestId: fresh.requestId, ref: fresh.receiptRef });
      const send = await prepareReceiptPublication(envelope);
      if (typeof send !== "function" || await permitReceiptPost(scope, selected.claim) !== true) return blank(202);
      // Only a unique successful immutable finish reaches this exact call.
      // Do not search/recover here or call again after any uncertain outcome.
      const commentId = await send();
      if (literalId(commentId)) {
        const received = Object.freeze({ requestId: envelope.requestId, ref: envelope.ref, commentId });
        await ledger.recordVerifiedReceipt(scope, received, proof.forReceiptReadback(received));
      }
    } catch { /* no duplicate execution, send, or exposure on error */ }
    return blank(202);
  }

  async function readStatus(scope, id) {
    try {
      const located = await ledger.locate(scope, id);
      if (located?.state === "pending") return json(statusPending(id));
      if (located?.state !== "receipt-observed" || !publication(located.publication) ||
          located.publication.requestId !== id) return json(statusUnavailable(id));
      const receipt = await ledger.readVerified(scope, located.publication, proof.forReceiptReadback(located.publication));
      if (!record(receipt) || receipt.requestId !== id || !outputStatus.has(receipt.status) ||
          !field(receipt.code)) return json(statusUnavailable(id));
      const value = { requestId: id, transport: "published", status: receipt.status, code: receipt.code, receipt };
      if (validate("output", "read_request_status", value) !== true ||
          new TextEncoder().encode(JSON.stringify(value)).byteLength > 131072) return json(statusUnavailable(id));
      return json(value);
    } catch { return json(statusUnavailable(id)); }
  }

  // Worker boundary shape; the factory deliberately never mounts it.
  return async function handle(route, request) {
    if (!routes.has(route) || !(request instanceof Request) ||
        request.url !== origin + "/api/forum-control/" + route) return blank(404);
    if (request.method !== "POST") return blank(405);
    const contentType = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase();
    if (contentType !== "application/json") return blank(415);
    const limit = route === "webhook" ? 262144 : 65536;
    const length = request.headers.get("Content-Length");
    if (length !== null && (!/^\d+$/u.test(length) || Number(length) > limit)) return blank(413);
    if (route !== "webhook" && (request.headers.has("Cookie") ||
        !/^Bearer [A-Za-z0-9_-]{1,2048}$/iu.test(request.headers.get("Authorization") ?? ""))) return blank(401);
    try {
      const reserved = await reserveIngress(route);
      if (reserved !== true) return blank(reserved === false ? 429 : 503);
    } catch { return blank(503); }
    let body;
    try {
      // Verify the original raw Request, not bytes regenerated by JSON. This
      // bounded inspection of a clone never supplies webhook identity/scope.
      body = await readUnique(route === "webhook" ? request.clone() : request, limit, inputTimeoutMs);
      if (!record(body)) throw new Error("Invalid bounded JSON");
    } catch {
      if (route === "webhook") void request.body?.cancel().catch(() => {});
      return blank(400);
    }
    if (route === "webhook") return handleWebhook(request);
    let scope;
    try { scope = identity(await admitBearer(request)); }
    catch { return blank(503); }
    if (!scope) return blank(401);
    if (route === "status") return exact(body, ["requestId"]) && uuid(body.requestId)
      ? readStatus(scope, body.requestId) : blank(400);
    try {
      if (!isAllowedRequest(body, validate)) return blank(400);
      const registered = await ledger.register(scope, body);
      if (!metadata(registered) || registered.requestId !== body.requestId) return blank(503);
      try { await delivery.postOnce(scope, registered); }
      catch { /* request accepted into ledger; transmission/results unknown */ }
      return json(pending(body));
    } catch (error) {
      if (error instanceof ForumControlLedgerRejected) {
        if (error.kind === "invalid-request") return blank(400);
        if (["denied", "conflict", "expired"].includes(error.kind)) return blank(409);
      }
      return blank(503);
    }
  };
}
