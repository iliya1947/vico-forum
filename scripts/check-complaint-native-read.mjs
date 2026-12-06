import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

// The fixture supplies synthetic PG rows and service boundary substitutions;
// it exercises the adapter, not a real native query, an MCP route or OAuth.
const [domainFile, catalogFile, ajvFile, tsFile] = process.argv.slice(2);
if (![domainFile, catalogFile, ajvFile, tsFile].every(Boolean)) {
  throw new Error("Usage: node check-complaint-native-read.mjs MAIN_DOMAIN_TS PINNED_CATALOG_MODULE AJV_ENTRY TYPESCRIPT_ENTRY");
}
const ts = createRequire(import.meta.url)(tsFile);
function evaluate(file, imports) {
  const js = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }}).outputText;
  const module = { exports: {} };
  const require = name => {
    assert.ok(Object.hasOwn(imports, name), "unexpected adapter dependency " + name);
    return imports[name];
  };
  new Function("require", "module", "exports", js)(require, module, module.exports);
  return module.exports;
}
const domain = evaluate(domainFile, {});
const [{ listToolsForScopes }, { default: Ajv }] = await Promise.all([
  import(pathToFileURL(catalogFile).href), import(pathToFileURL(ajvFile).href),
]);
const schema = new Map(listToolsForScopes(["forum.control.read"]).map(d => [d.name, d.outputSchema]));
const ajv = new Ajv({ schemaId: "auto", verbose: false });
function schemaResult(tool, result) {
  const ok = ajv.validate(schema.get(tool), { requestId: randomUUID(), op: tool, status: "read-ok", code: "overview", result });
  assert.ok(ok, JSON.stringify(ajv.errors));
}
class Denied extends Error {}
const original = { id: "grant", userId: "owner", sessionId: "original-session", revokedAt: null, scopes: ["forum.control.read"] };
let grant = original, current = true, registered = true, allowed = true, closeAfterService = false,
  state = "open", caseExists = true;
const calls = []; let requestNumber = 0;
const fixtureReview = {
  id: "case", state: "open", version: 2, kind: "post", topicId: "topic",
  reports: { page: 10000, hasMore: true, total: 50, items: [{ id: "report",
    explanation: 'long'.repeat(20000) + '🎉', reporter: { id: "permitted", name: "visible", email: "secret@example.invalid" } }] },
  notes: { page: 0, hasMore: false, total: 0, items: [] },
  evidence: { page: 0, hasMore: false, total: 1, items: [{ id: "item", fileName: "fake.txt",
    byteSize: 12, objectKey: "must-not-leak" }] },
  context: { page: 0, hasMore: false, total: 0, items: [] },
  permissions: { identity: true }, ignored: "never release",
};
const nativeSeq = [];
function clientFactory(connectionString) {
  assert.equal(connectionString, "synthetic-only");
  const id = ++requestNumber;
  return {
    async connect() { calls.push([id, "connect"]); },
    async end() { calls.push([id, "end"]); },
    async query(sql, values) {
      calls.push([id, sql, values]);
      if (/^select c\.id/u.test(sql)) {
        assert.deepEqual(values, ["case"]);
        assert.match(sql, /where c\.id = \$1/u);
        assert.match(sql, /affected_author_id user_id union\s+select reporter_user_id/u);
        return { rows: caseExists ? [{ id: "case", version: 3, state, target_id: "target", initial_decision_id: null,
          priority_override: null, has_appeals: false, recipient_count: 2, reasons: ["spam"] }] : [] };
      }
      return { rows: [] };
    },
  };
}
const { createNativeComplaintPlanningReaders } = evaluate(new URL("../app/forum-control/complaint-native-read.server.ts", import.meta.url), {
  "../../db/hyperdrive-authorization": { createHyperdriveAuthorization(db) { assert.equal(db, "synthetic-only"); return "raw"; } },
  "../../db/user-measure-admin-forum": { withForumAdministrativeRestrictions(raw) { assert.equal(raw, "raw"); return "restricted"; } },
  "../../db/hyperdrive-complaint-queue": { createHyperdriveComplaintQueue(_db, auth) {
    assert.equal(auth, "restricted");
    return { async readQueue(owner, offset) {
      nativeSeq.push("list"); assert.equal(owner, "owner"); assert.equal(offset, 0);
      if (closeAfterService) current = false;
      return { page: 0, hasMore: false, total: 1, cases: [{ id: "case", topicLocale: "en", sourceLocale: "unknown",
        reasons: { spam: 1, injected: 2 }, rawPrivateNotes: "no" }] };
    }};
  }},
  "../../db/hyperdrive-complaint-review": { createHyperdriveComplaintReview(_db, auth) {
    assert.equal(auth, "restricted");
    return { async read(owner, id, pages) {
      nativeSeq.push("review");
      assert.equal(owner, "owner"); assert.equal(id, "case");
      assert.deepEqual(pages, { reports: 10000, notes: 0, evidence: 0, context: 0 });
      return fixtureReview;
    }};
  }},
  "../../db/complaints-domain": domain,
  "../../db/authorization-repository": { async effectivePermission(_client, user, perm, owner) {
    assert.equal(user, owner); assert.equal(perm, "forum.complaint.review"); return allowed;
  }},
  "../../db/postgres-deadlines": { createWebClient() { throw new Error("network not allowed"); },
    bestEffortDiscardClient(client) { void client.end(); } },
  "../localization/registry": { InMemoryLocaleRegistry: class {
    find(locale) { return locale === "en" ? { locale: { direction: "ltr" } } : undefined; }
  }},
  "./delegation-admission.server": { ForumControlDenied: Denied,
    async requireLiveForumControlGrant(_client, binding, fresh, scope) {
      assert.equal(binding.ownerUserId, fresh.userId); assert.equal(scope, "forum.control.read");
      if (!current || fresh.revokedAt) throw new Denied();
    }},
  "./delegation-store.server": {
    async loadForumControlGrant(_client, grantId) { assert.equal(grantId, "grant"); return grant; },
    async requireRegisteredClientResource(_client, _binding, lock) {
      assert.equal(lock, false); if (!registered) throw new Denied();
    },
  },
  "./oauth-read-scope": { forumControlReadScope: "forum.control.read" },
});
const fault = (status, code) => Object.assign(new Error(code), { status });
const bind = createNativeComplaintPlanningReaders({ connectionString: "synthetic-only", clientFactory,
  binding: { ownerUserId: "owner" }, fault });
const port = bind(original);
const listed = await port.project("list_complaint_cases", {});
schemaResult("list_complaint_cases", listed);
assert.equal(listed.coverage, "partial");
assert.deepEqual(listed.projection.cases[0], { id: "case", topicLocale: "en", topicDirection: "ltr",
  sourceLocale: "unknown", excerptDirection: "auto", reasons: { spam: 1 } });
const review = await port.project("read_complaint_review", { caseId: "case", reports: 10001 });
schemaResult("read_complaint_review", review);
assert.equal(review.coverage, "partial");
assert.equal(review.projection.reports.page, 10001);
assert.equal(review.projection.reports.hasMore, false);
assert.equal(review.projection.reports.pageLimitReached, true);
assert.deepEqual(review.projection.reports.items[0].reporter, { id: "permitted", name: "visible" });
assert.deepEqual(review.projection.evidence.items[0], { id: "item", fileName: "fake.txt", byteSize: 12 });
assert.ok(!Object.hasOwn(review.projection, "permissions"));

const input = { caseId: " case ", outcome: "confirmed", reasoning: " genuine " };
const plan = await port.inspect(input);
assert.deepEqual(plan, { args: { caseId: "case", outcome: "confirmed", reasoning: "genuine" },
  baseline: { caseId: "case", caseVersion: 3, caseState: "open", targetId: "target",
    initialDecisionId: null, initialOutcome: null, priorityOverride: null, appeals: "[]", reasons: '["spam"]',
    recipientCount: 2, settingsVersion: null, weights: null } });
assert.ok(calls.some((entry, i) => entry[1] === "begin transaction isolation level repeatable read read only" &&
  /^select c\.id/u.test(calls[i+1][1]) && calls[i+2][1] === "commit" && [calls[i+1][0], calls[i+2][0]].every(id => id === entry[0])));
async function rejects(work, status) { await assert.rejects(work, error => error.status === status); }
state = "resolved"; await rejects(() => port.inspect(input), "stale");
assert.ok(calls.some(entry => entry[1] === "rollback")); state = "open";
caseExists = false; await rejects(() => port.inspect(input), "denied"); caseExists = true;
allowed = false; await rejects(() => port.inspect(input), "denied"); allowed = true;
await rejects(() => port.inspect({ ...input, alias: "arbitrary" }), "conflict");
await rejects(() => port.project("list_complaint_cases", { page: 10002 }), "conflict");
await rejects(() => port.project("decide_complaint", {}), "conflict");
const previousReads = nativeSeq.length;
grant = { ...original, sessionId: "replacement" }; await rejects(() => port.project("list_complaint_cases", {}), "denied");
grant = original;
registered = false; await rejects(() => port.project("list_complaint_cases", {}), "denied"); registered = true;
assert.equal(nativeSeq.length, previousReads);
closeAfterService = true; await rejects(() => port.project("list_complaint_cases", {}), "denied");
assert.equal(nativeSeq.length, previousReads + 1);
assert.ok(calls.every(([, sql]) => !/^(insert|update|delete)\b/ui.test(sql)));
console.log("native Complaint adapter: fixed scoped reads, schema/projector, bounded page, read-only baseline/rollback and fresh grant rejection passed (synthetic dependencies)");
