// Synthetic wiring only. No network, DB, credentials, or mounted Worker.
// Usage: node scripts/check-complaint-http-orchestrator.mjs /absolute/list-tools.mjs /absolute/ajv.js
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { createForumComplaintHttpOrchestrator } from "../app/forum-control/complaint-http-orchestrator.mjs";
import { ForumControlLedgerRejected } from "../db/forum-control-read-ledger.mjs";

const [catalogPath, ajvPath] = process.argv.slice(2);
assert.ok(catalogPath && ajvPath, "Pinned catalog and local Ajv paths are required");
const { listToolsForScopes } = await import(pathToFileURL(catalogPath).href);
const Ajv = createRequire(import.meta.url)(ajvPath);
const ajv = new Ajv({ ownProperties: true, coerceTypes: false, removeAdditional: false, useDefaults: false });
const tools = new Map(listToolsForScopes(["forum.control.read"]).map(tool => [tool.name, tool]));
const validate = (direction, name, value) => ajv.validate(tools.get(name)[direction + "Schema"], value);
const origin = "https://forum.synthetic.invalid";
const owner = Object.freeze({ grantId: "first", userId: "synthetic", sessionId: "original" });
const other = Object.freeze({ ...owner, grantId: "second", sessionId: "different" });
const rows = new Map(), comments = new Map(), hooks = new WeakMap();
const calls = { budget: 0, admit: 0, webhook: 0, forward: 0, native: 0, finish: 0,
  preflight: 0, permit: 0, sent: 0, verify: 0 };
let blocked = false, next = "normal", canRead = true, commentSeq = 22;
function rowFor(scope, id) {
  const row = rows.get(id);
  return row && Object.keys(owner).every(key => row.scope[key] === scope[key]) ? row : null;
}
const reverse = { forReceiptReadback: candidate => ({ ...candidate }) };
const options = {
  enabled: true, origin, validate, inputTimeoutMs: 40,
  async reserveIngress(route) {
    assert.ok(["request", "status", "webhook"].includes(route));
    ++calls.budget; return !blocked;
  },
  async admitBearer(request) {
    ++calls.admit;
    if (request.headers.get("Authorization") === "Bearer fixture-first") return owner;
    if (request.headers.get("Authorization") === "Bearer fixture-second") return other;
    return null;
  },
  delivery: {
    async postOnce(scope, meta) {
      ++calls.forward; assert.ok(rowFor(scope, meta.requestId));
      if (next === "request-uncertain") throw new Error("secret upstream details");
      return { state: "pending-or-unavailable" };
    },
    async resolveVerifiedWebhookScope(pub) {
      return rows.get(pub.requestId)?.scope ?? null;
    },
  },
  proof: {
    ...reverse,
    async fromRequestWebhook(request) {
      ++calls.webhook;
      const trusted = hooks.get(request);
      const original = await request.text();
      if (trusted) assert.equal(original, trusted.original, "Request bytes must not be regenerated");
      if (!trusted) return null;
      return { ...trusted, evidence: Object.freeze({ verified: true }) };
    },
  },
  ledger: {
    async register(scope, request) {
      const row = { scope, request, meta: { requestId: request.requestId, requestRef: randomUUID(), receiptRef: randomUUID() } };
      rows.set(request.requestId, row);
      return { ...row.meta };
    },
    async claimVerifiedRequest(scope, pub, evidence) {
      const row = rowFor(scope, pub.requestId);
      assert.equal(evidence.verified, true);
      if (!row || row.claim || row.meta.requestRef !== pub.ref || next === "claim-uncertain")
        throw new ForumControlLedgerRejected("unavailable");
      row.claim = { ...row.meta, stamp: "unique-native-finish" };
      return { request: row.request, claim: row.claim };
    },
    async finish(scope, claim, result, artifact) {
      ++calls.finish;
      const row = rowFor(scope, claim.requestId);
      assert.equal(row.claim, claim);
      assert.equal(artifact, null);
      row.result = result;
      if (next === "finish-uncertain") throw new ForumControlLedgerRejected("unavailable");
      if (next === "finish-wrong") return { ...row.meta, receiptRef: randomUUID() };
      return { ...row.meta };
    },
    async recordVerifiedReceipt(scope, pub, proof) {
      const row = rowFor(scope, pub.requestId);
      ++calls.verify;
      assert.equal(pub.commentId, proof.commentId);
      assert.equal(pub.ref, row.meta.receiptRef);
      if (!comments.has(pub.commentId)) throw new ForumControlLedgerRejected("unverified");
      row.publication = pub;
    },
    async locate(scope, id, kind = "request") {
      const row = rowFor(scope, id);
      if (!row || (kind === "artifact" && !row.artifact)) return { state: "unavailable" };
      return row.publication ? { state: "receipt-observed", publication: row.publication } : { state: "pending" };
    },
    async readVerified(scope, pub, evidence, artifactId) {
      const row = rowFor(scope, pub.requestId);
      assert.deepEqual(pub, evidence); ++calls.verify;
      if (!row || !canRead || !comments.has(pub.commentId)) throw new ForumControlLedgerRejected("denied");
      return artifactId ? row.artifact : row.result;
    },
  },
  async executePlanner(req, { scope, readArtifact }) {
    assert.ok(rowFor(scope, req.requestId));
    ++calls.native;
    assert.equal(await readArtifact("not-an-artifact"), null);
    assert.equal(await readArtifact(randomUUID()), null);
    assert.equal(req.tool, "list_complaint_cases");
    return { result: { requestId: req.requestId, op: req.tool, status: "read-ok", code: "overview",
      result: { observedAt: "2026-12-06T00:00:00.000Z", coverage: "complete", source: "web",
        nextCursor: null, projection: { cases: [], total: 0 } } }, artifact: null };
  },
  async permitReceiptPreflight(scope, claim) {
    ++calls.permit;
    const row = rowFor(scope, claim.requestId);
    return Boolean(row?.result && row.claim === claim && next !== "permit-unknown");
  },
  async permitReceiptPost(scope, claim) {
    ++calls.permit;
    const row = rowFor(scope, claim.requestId);
    return Boolean(row?.result && row.claim === claim && next !== "permit-unknown" && !row.revoked);
  },
  async prepareReceiptPublication(env) {
    ++calls.preflight;
    const row = rows.get(env.requestId);
    assert.deepEqual(env, { version: 1, kind: "receipt", requestId: row.meta.requestId, ref: row.meta.receiptRef });
    if (next === "preflight-error") throw new Error("secret preflight");
    if (next === "revoked-preflight") row.revoked = true;
    return async () => {
      ++calls.sent;
      if (next === "send-uncertain") throw new Error("secret POST acknowledgement");
      const id = String(++commentSeq);
      if (next !== "no-readback") comments.set(id, env);
      return id;
    };
  },
};

const newRequest = (route, body, options = {}) => {
  const raw = options.raw ?? (body instanceof ReadableStream ? body : JSON.stringify(body));
  return new Request(options.url ?? origin + "/api/forum-control/" + route, {
    method: options.method ?? "POST",
    headers: { "content-type": "application/json", ...(options.actor === null ? {} :
      { authorization: "Bearer fixture-" + (options.actor ?? "first") }), ...options.headers },
    ...(options.method === "GET" ? {} : { body: raw, ...(typeof raw === "string" ? {} : { duplex: "half" }) }),
  });
};
const handle = createForumComplaintHttpOrchestrator(options);
const dispatch = (route, input, opts) => handle(route, newRequest(route, input, opts));
const status = async (id, actor) => (await dispatch("status", { requestId: id }, { actor })).json();
const model = tool => ({ version: 1, tool, requestId: randomUUID(), arguments: {} });
async function createList() {
  const req = model("list_complaint_cases");
  const reply = await dispatch("request", req);
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await reply.json(), { requestId: req.requestId, op: req.tool, status: "pending", code: "delivery-pending" });
  return req.requestId;
}
async function webhook(id, verified = true, { invalidRaw } = {}) {
  const raw = invalidRaw ?? '{  "signed":true, "payload":"synthetic only" }';
  const request = newRequest("webhook", null, { raw });
  if (verified) hooks.set(request, { original: raw, deliveryId: randomUUID(), publication: {
    commentId: "21", requestId: id, ref: rows.get(id).meta.requestRef,
  } });
  return handle("webhook", request);
}

assert.equal((await createForumComplaintHttpOrchestrator()("request", newRequest("request", {}))).status, 404);
assert.throws(() => createForumComplaintHttpOrchestrator({ ...options, permitReceiptPost: undefined }), /dependency/u);
assert.throws(() => createForumComplaintHttpOrchestrator({ ...options, origin: origin + "/" }), /origin/u);
assert.equal((await dispatch("request", {}, { method: "GET" })).status, 405);
assert.equal((await dispatch("request", {}, { url: origin + "/api/forum-control/status" })).status, 404);
assert.equal((await dispatch("request", {}, { headers: { "content-type": "text/plain" } })).status, 415);
assert.equal((await dispatch("request", {}, { headers: { "content-length": "65537" } })).status, 413);
assert.equal((await dispatch("request", {}, { actor: null })).status, 401);
assert.equal(calls.budget, 0);
blocked = true;
assert.equal((await dispatch("request", model("list_complaint_cases"))).status, 429);
assert.equal((await dispatch("status", { requestId: randomUUID() })).status, 429);
assert.equal((await webhook(randomUUID(), false)).status, 429);
assert.equal(calls.admit + calls.webhook + calls.forward + calls.native, 0);
blocked = false;
assert.equal((await dispatch("request", null, { raw: '{"version":1,"\\u0076ersion":1}' })).status, 400);
assert.equal((await dispatch("status", null, { raw: '{"x":{"q":1,"\\u0071":2}}' })).status, 400);
assert.equal((await webhook(randomUUID(), false, { invalidRaw: '{"x":{"q":1,"q":2}}' })).status, 400);
assert.equal(calls.admit + calls.webhook, 0);
let cancelled = false;
const stalled = new ReadableStream({ start() {}, cancel() { cancelled = true; } });
assert.equal((await dispatch("status", stalled)).status, 400);
assert.equal(cancelled, true);
const overflow = new ReadableStream({ start(ctrl) { ctrl.enqueue(new Uint8Array(65537)); ctrl.close(); } });
assert.equal((await dispatch("request", overflow)).status, 400);
assert.equal((await dispatch("request", model("decide_complaint"))).status, 400);
assert.equal((await dispatch("request", { ...model("prepare_task"), arguments: { mode: "bulk", inspectionIds: [randomUUID()], targetStarts: [] } })).status, 400);
assert.equal((await dispatch("request", { ...model("read_task_status"), arguments: { taskId: randomUUID(), cursor: "three" } })).status, 400);
assert.equal(calls.forward + calls.native, 0);
assert.equal((await dispatch("request", model("list_complaint_cases"), { actor: "unverified" })).status, 401);

let id = await createList();
assert.equal(calls.native, 0);
assert.equal((await status(id, "second")).status, "unavailable");
assert.equal((await status(id)).transport, "pending");
assert.equal((await webhook(id, false)).status, 403);
assert.equal(calls.native, 0);
assert.equal((await webhook(id)).status, 202);
assert.equal(calls.native, 1); assert.equal(calls.sent, 1); assert.equal(calls.verify, 1);
assert.equal((await webhook(id)).status, 202);
assert.equal(calls.native, 1); assert.equal(calls.sent, 1);
const visible = await status(id);
assert.equal(visible.transport, "published"); assert.equal(visible.receipt.result.projection.total, 0);
assert.equal(calls.verify, 2);
canRead = false;
assert.equal((await status(id)).status, "unavailable");
canRead = true;
assert.equal((await status(id)).transport, "published");
comments.clear();
assert.equal((await status(id)).status, "unavailable");

for (const fault of ["claim-uncertain", "finish-uncertain", "finish-wrong", "permit-unknown",
  "preflight-error", "revoked-preflight", "send-uncertain", "no-readback"]) {
  next = fault;
  id = await createList();
  const sent = calls.sent, before = calls.native;
  const res = await webhook(id);
  assert.equal(res.status, 202, fault);
  assert.equal(await res.text(), "");
  const expectedSends = ["send-uncertain", "no-readback"].includes(fault) ? 1 : 0;
  assert.equal(calls.sent, sent + expectedSends, fault);
  assert.equal((await status(id)).transport, "pending", fault);
  assert.equal((await webhook(id)).status, 202);
  assert.equal(calls.sent, sent + expectedSends, fault);
  assert.equal(calls.native, before + (fault === "claim-uncertain" ? 0 : 1), fault);
}
next = "request-uncertain";
id = await createList();
assert.equal((await status(id)).transport, "pending");
console.log("Verified offline boundary, budget, unique JSON, bearer and webhook scope, isolated finish→one-shot receipt, readback/revalidation, and no retry on uncertainty.");
