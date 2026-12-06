import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const [typescriptFile, nativeDomain, plannerFile, ledgerFile, bridgeFile, catalogFile, ajvFile] = process.argv.slice(2);
if (!ajvFile) throw new Error("Usage: node check-complaint-release-authorization.mjs TYPESCRIPT_ENTRY NATIVE_DOMAIN_TS " +
  "PLANNER_MJS LEDGER_MJS BRIDGE_MJS CATALOG_MJS AJV_ENTRY");
const [{ createSingleComplaintPlanning }, { createForumControlReadLedger }, { createForumControlPublicationBridge },
  { listToolsForScopes }, { default: Ajv }] = await Promise.all(
    [plannerFile, ledgerFile, bridgeFile, catalogFile, ajvFile].map(file => import(pathToFileURL(file).href)));
const schemas = new Map(listToolsForScopes(["forum.control.read"]).map(tool => [tool.name, tool]));
const ajv = new Ajv({ schemaId: "auto" });
const validate = (direction, tool, value) => ajv.validate(schemas.get(tool)[direction + "Schema"], value);

const ts = createRequire(import.meta.url)(typescriptFile);
function loadModule(path, modules) {
  const js = ts.transpileModule(readFileSync(path instanceof URL ? path : new URL(path, import.meta.url), "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }}).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", js)(name => {
    assert.ok(Object.hasOwn(modules, name), "Unexpected module: " + name);
    return modules[name];
  }, module, module.exports);
  return module.exports;
}
const grant = Object.freeze({ grantId: "g", userId: "owner", sessionId: "original" });
const baselineId = "63012c7c-d8df-4ef9-b268-ffdc0d187d01";
let ownerThread = true, level = "repeatable read", activeGrant = true, registered = true,
  reviewAllowed = true, identityAllowed = true, forceReadFailure = false, revokeAfterRead = false,
  renderedVersion = 1, readCalls = 0, clock = 0, locks = 0, resourceChecks = 0;
const lifecycle = {
  assertConnection(connection) { assert.equal(connection, client); },
  ownsCurrentWork() { return ownerThread; },
};
let inspectionRow, nativeVersion = 3, lockedSourceSession = true, snapshotActive = false;
const client = { async query(sql, params) {
  if (sql === "show transaction_isolation") return { rows: [{ transaction_isolation: level }] };
  if (sql.startsWith("select c.id")) {
    assert.deepEqual(params, ["case"]);
    return { rows: [{ id: "case", state: "open", version: nativeVersion, target_id: "target-key",
      initial_decision_id: null, priority_override: null, has_appeals: false, recipient_count: 2, reasons: ["spam"] }] };
  }
  assert.ok(snapshotActive, "ledger/projection reads may not use a second connection");
  assert.deepEqual(params.slice(0,4), [grant.grantId, grant.userId, grant.sessionId, baselineId]);
  if (sql.startsWith("select artifact,result")) {
    return { rows: inspectionRow && params[4] === inspectionRow.artifact_id &&
      inspectionRow.receipt_comment_id && inspectionRow.artifact_expired === false
      ? [{ artifact: structuredClone(inspectionRow.artifact), result: structuredClone(inspectionRow.result) }] : [] };
  }
  assert.match(sql, /^select /u);
  return { rows: inspectionRow ? [structuredClone(inspectionRow)] : [] };
}};
const claim = { name: "map used only during synthetic tests" };
const permit = { project: 1 };
const date = () => new Date(100000 + ++clock).toISOString();
const actualDomain = loadModule(pathToFileURL(nativeDomain), {});
const projectorMocks = {
  "../../db/hyperdrive-authorization": {},
  "../../db/hyperdrive-complaint-queue": {},
  "../../db/hyperdrive-complaint-review": {},
  "../../db/complaints-domain": actualDomain,
  "../../db/authorization-repository": { async effectivePermission(c, who, permission, owner) {
    assert.equal(c, client); assert.equal(who, "owner"); assert.equal(owner, "owner");
    assert.equal(permission, "forum.complaint.review");
    return reviewAllowed;
  } },
  "../../db/postgres-deadlines": {},
  "../../db/user-measure-admin-forum": {},
  "../localization/registry": {},
  "./delegation-admission.server": {},
  "./delegation-store.server": {},
  "./oauth-read-scope": {},
};
const nativeProjectors = loadModule("../app/forum-control/complaint-native-read.server.ts", projectorMocks);
// Reuse production projector shapes and budgets, but control fixture clock/text.
class LocaleRegistry { find() { return { locale: { direction: "ltr" } }; } }
const queue = () => ({ page: 0, hasMore: false, total: 1, cases: [{
  id: "case", kind: "post", state: "open", version: renderedVersion, topicLocale: "en",
  sourceLocale: "en", topicTitle: "Own topic", reasons: { spam: 1 },
}] });
const toPage = (items = []) => ({ page: 0, hasMore: false, total: items.length, items });
const detail = showIdentity => ({ id: "case", version: renderedVersion, reports: toPage([{
  id: "report", reason: "spam", ...(showIdentity ? { reporter: { id: "r", name: "protected reporter" } } : {}),
}]), notes: toPage(), evidence: toPage(), context: toPage() });
const renderQueue = (raw, registry, degraded, hasRegistry) =>
  ({ ...nativeProjectors.projectNativeComplaintQueue(raw, registry, degraded, hasRegistry), observedAt: date() });
const renderReview = raw => ({ ...nativeProjectors.projectNativeComplaintReview(raw), observedAt: date() });
const { createComplaintReleaseAuthorization } = loadModule("../app/forum-control/complaint-release-authorization.server.ts", {
  "drizzle-orm/node-postgres": { drizzle(connection) { assert.equal(connection, client); return permit; } },
  "../../db/authorization-repository": { async effectivePermission(c, who, permission, owner) {
    assert.equal(c, client); assert.equal(who, "owner"); assert.equal(owner, "owner");
    if (permission === "forum.complaint.review") return reviewAllowed;
    if (permission === "forum.complaint.reporterIdentity.read") return identityAllowed;
    return permission === "forum.helpDuplicate.manage";
  } },
  "../../db/complaints-domain": { complaintId(value) { assert.equal(value, "case"); return value; } },
  "../../db/complaint-queue-read": { async readComplaintQueue(db, who, page) {
    assert.equal(db, permit); assert.equal(who, "owner"); assert.equal(page, 0);
    readCalls++;
    if (forceReadFailure) throw new Error("No DB proof");
    if (revokeAfterRead) activeGrant = false;
    return queue();
  } },
  "../../db/complaint-review-read": { async readComplaintReviewInTx(db, id, actor, pages, identity, help, permissions) {
    assert.equal(db, permit); assert.equal(id, "case"); assert.equal(actor, "owner");
    assert.deepEqual(pages, { reports: 0, notes: 0, evidence: 0, context: 0 });
    assert.equal(help, true); assert.equal(permissions.identity, identity); assert.equal(permissions.pin, false);
    readCalls++;
    return detail(identity);
  } },
  "../localization/registry": { InMemoryLocaleRegistry: LocaleRegistry },
  "./delegation-admission.server": { async requireLockedForumControlGrant(c, life, binding, id, ownerSession, load, required) {
    assert.equal(c, client); assert.equal(life, lifecycle); assert.equal(binding.ownerUserId, "owner");
    assert.equal(required, "forum.control.read");
    locks++;
    if (!activeGrant || !lockedSourceSession || id !== grant.grantId || ownerSession.userId !== grant.userId ||
        ownerSession.sessionId !== grant.sessionId) throw new Error("not current exact grant");
    assert.equal(await load(c, id), claim);
  } },
  "./delegation-store.server": {
    async loadForumControlGrant(c, id, lock) {
      assert.equal(c, client); assert.equal(id, grant.grantId); assert.equal(lock, true);
      return claim;
    },
    async requireRegisteredClientResource(c, _binding, lock) {
      assert.equal(c, client); assert.equal(lock, true); resourceChecks++;
      if (!registered) throw new Error("client changed");
    },
  },
  "./oauth-read-scope": { forumControlReadScope: "forum.control.read" },
  "./complaint-native-read.server": { projectNativeComplaintQueue: renderQueue, projectNativeComplaintReview: renderReview,
    readNativeInitialComplaintInspection: nativeProjectors.readNativeInitialComplaintInspection },
});
const use = createComplaintReleaseAuthorization({ client, lifecycle, binding: { ownerUserId: "owner" } });
const list = "list_complaint_cases", review = "read_complaint_review", plan = "prepare_task";
const envelope = (tool, args, projected) => ({
  tool, request: { version: 1, tool, requestId: baselineId, arguments: args },
  result: { requestId: baselineId, ...(tool !== plan ? { op: tool } : {}),
    status: "read-ok", code: "overview", result: projected },
});
const listed = envelope(list, {}, renderQueue(queue(), new LocaleRegistry(), true, false));
const reviewed = envelope(review, { caseId: "case" }, renderReview(detail(true)));
assert.equal(await use(client, grant, listed), true);
assert.equal(locks, 2); assert.equal(resourceChecks, 2);
assert.equal(await use(client, grant, reviewed), true);
assert.equal(readCalls, 2);
assert.equal(await use({}, grant, listed), false);
ownerThread = false; assert.equal(await use(client, grant, listed), false); ownerThread = true;
level = "read committed"; assert.equal(await use(client, grant, listed), false); level = "serializable";
assert.equal(await use(client, { ...grant, sessionId: "replacement" }, listed), false);
registered = false; assert.equal(await use(client, grant, listed), false); registered = true;
reviewAllowed = false; assert.equal(await use(client, grant, listed), false); reviewAllowed = true;
assert.equal(readCalls, 2);
identityAllowed = false; assert.equal(await use(client, grant, reviewed), false); identityAllowed = true;
renderedVersion++; assert.equal(await use(client, grant, listed), false); renderedVersion--;
const tampered = structuredClone(listed);
tampered.result.result.observedAt = "not valid";
assert.equal(await use(client, grant, tampered), false);
const localeEnriched = structuredClone(listed);
localeEnriched.result.result.source = "combined";
assert.equal(await use(client, grant, localeEnriched), false);
assert.equal(await use(client, grant, { ...listed, artifact: { private: "present" } }), false);
const draft = envelope(plan, { mode: "single" }, {});
assert.equal(await use(client, grant, draft), false);
const stale = { ...draft, result: { requestId: baselineId, status: "stale", code: "inspection-changed" } };
assert.equal(await use(client, grant, stale), true);
assert.equal(await use(client, grant, { ...stale, result: { ...stale.result, task: {} } }), false);
const wrongId = structuredClone(listed);
wrongId.result.requestId = "13012c7c-d8df-4ef9-b268-ffdc0d187d01";
assert.equal(await use(client, grant, wrongId), false);
forceReadFailure = true; assert.equal(await use(client, grant, listed), false); forceReadFailure = false;
revokeAfterRead = true; assert.equal(await use(client, grant, listed), false);

revokeAfterRead = false; activeGrant = true;
const inspect = "inspect_decide_complaint";
const request = { version: 1, tool: inspect, requestId: baselineId,
  arguments: { caseId: "case", outcome: "confirmed", reasoning: "native plan" } };
const planner = createSingleComplaintPlanning(validate);
const generated = await planner(request, { ...grant,
  inspect: args => nativeProjectors.readNativeInitialComplaintInspection(client, grant.userId, "owner", args,
    (_status, code) => new Error(code)) });
assert.equal(generated.result.status, "read-ok");
const canonical = x => Array.isArray(x) ? "[" + x.map(canonical).join(",") + "]" :
  x !== null && typeof x === "object" ? "{" + Object.keys(x).sort().map(k => JSON.stringify(k) + ":" + canonical(x[k])).join(",") + "}" :
    JSON.stringify(x);
inspectionRow = {
  id: baselineId, tool: inspect, input: request.arguments,
  digest: createHash("sha256").update(canonical(request)).digest("hex"), request_expired: false,
  artifact_expired: false, finished_at: true, accepted_at: true, outcome: "read-ok", outcome_code: "inspection",
  result: generated.result, artifact_id: generated.artifact.inspectionId, artifact: generated.artifact,
  request_ref: "c8636127-ba8f-42e2-b725-4827e51bcfc1", receipt_ref: "ba8558d9-8c94-4bf0-a156-bc8b706968b2", receipt_comment_id: "100",
};
let trustedPublication = true, proofReads = 0;
const bridge = createForumControlPublicationBridge({
  async verifyRequestWebhook() { assert.fail("Release status must not execute or ask GitHub under DB lock"); },
  async verifyComment(commentId, envelope) {
    assert.equal(snapshotActive, false);
    proofReads++;
    return trustedPublication && commentId === inspectionRow.receipt_comment_id &&
      envelope.requestId === baselineId && envelope.ref === inspectionRow.receipt_ref && envelope.kind === "receipt";
  },
});
const ledger = createForumControlReadLedger({
  async transact(work) {
    assert.equal(snapshotActive, false); snapshotActive = true;
    try { return await work(client); } finally { snapshotActive = false; }
  },
  async lockGrant(connection, scope) {
    assert.equal(connection, client); assert.deepEqual(scope, grant); return grant;
  },
  verifyPublication: bridge.verifyPublication, validate, authorizeProjection: use,
});
const publication = { requestId: baselineId, ref: inspectionRow.receipt_ref, commentId: "100" };
const proof = bridge.forReceiptReadback(publication);
const positive = await ledger.readVerified(grant, publication, proof);
assert.deepEqual(positive, generated.result);
assert.equal(Object.hasOwn(positive, "baseline"), false);
assert.deepEqual(await ledger.readVerified(grant, publication, proof, generated.artifact.inspectionId), generated.artifact);
trustedPublication = false;
await assert.rejects(ledger.readVerified(grant, publication, proof), /unverified/u);
trustedPublication = true;
nativeVersion++;
await assert.rejects(ledger.readVerified(grant, publication, proof), /denied/u); nativeVersion--;
inspectionRow.artifact = { ...generated.artifact, baseline: { ...generated.artifact.baseline, targetId: "tampered" } };
await assert.rejects(ledger.readVerified(grant, publication, proof), /denied/u);
inspectionRow.artifact = generated.artifact;
inspectionRow.result = { ...generated.result, inspection: { ...generated.result.inspection, summary: "Changed projection" } };
await assert.rejects(ledger.readVerified(grant, publication, proof), /denied/u);
inspectionRow.result = generated.result;
inspectionRow.artifact_expired = true;
await assert.rejects(ledger.readVerified(grant, publication, proof), /denied/u);
inspectionRow.artifact_expired = false;
lockedSourceSession = false;
await assert.rejects(ledger.readVerified(grant, publication, proof), /denied/u);
assert.equal(proofReads, 8);
console.log("same-client Complaint reauthorization and ledger-verified fresh inspection release; stale source, revoked proof, tampering, changed session and plan fail closed (synthetic PG/App)");
