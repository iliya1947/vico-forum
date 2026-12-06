import assert from "node:assert/strict";
import type { Client } from "pg";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { createForumControlIngressDecisionAdapter } from "../app/forum-control/ingress-budget-admission.server";
import { createForumControlNativeLedgerHost } from "../app/forum-control/native-ledger-host.server";

const owner = "fixture-owner", session = "fixture-original-session", id = "fixture-grant";
const original = { userId: owner, sessionId: session, grantId: id };
const binding = { origin: "https://forum.invalid", issuer: "https://forum.invalid/api/auth",
  ownerUserId: owner, clientId: "fixture-client", resource: "https://relay.invalid/mcp",
  redirectUri: "https://chat.invalid/return", loginPage: "https://forum.invalid/login",
  consentPage: "https://forum.invalid/consent", repositoryId: "123" };
const wire = { version: 1, tool: "list_complaint_cases", requestId: "10000000-0000-4000-8000-000000000001", arguments: {} };
const negative = { tool: wire.tool, request: wire,
  result: { requestId: wire.requestId, op: wire.tool, status: "denied", code: "resource-unavailable" } };
const events: string[] = [];
const clients: Client[] = [];
let nativeVersion = 4, nativeReads = 0;
const requireLocal = createRequire(resolve("package.json"));
const { createSingleComplaintPlanning } = requireLocal("./workers/forum-control-complaint-planning.mjs");
const { validateComplaintReadStandalone } = requireLocal(process.argv[2] ? resolve(process.argv[2]) :
  "./app/forum-control/complaint-read-standalone.mjs");
let mode: "normal" | "revoked" | "isolation-denied" | "lost-commit" = "normal";

function createClient(connection: string): Client {
  assert.equal(connection, "fixture-native-connection");
  let isolated = false;
  const query = (async (sql: string, parameters?: unknown[]) => {
    events.push(sql);
    if (sql === "BEGIN") return { command: "BEGIN" };
    if (sql.startsWith("SET LOCAL ")) return { command: "SET" };
    if (sql === "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ") {
      if (mode === "isolation-denied") return { command: "UNEXPECTED" };
      isolated = true;
      return { command: "SET" };
    }
    if (sql === "ROLLBACK") return { command: "ROLLBACK" };
    if (sql === "COMMIT") {
      assert.equal(isolated, true);
      if (mode === "lost-commit") throw new Error("synthetic lost COMMIT acknowledgement");
      return { command: "COMMIT" };
    }
    assert.equal(isolated, true, "no snapshot or lock before native isolation setup");
    if (sql === "show transaction_isolation") return { rows: [{ transaction_isolation: "repeatable read" }] };
    if (sql.startsWith("select c.id")) {
      assert.deepEqual(parameters, ["fixture-case"]);
      nativeReads++;
      return { rows: [{ id: "fixture-case", version: nativeVersion, state: "open", target_id: "fixture-private-target",
        initial_decision_id: null, priority_override: null, has_appeals: false, recipient_count: 2, reasons: ["spam"] }] };
    }
    if (sql.includes("end allowed")) {
      assert.deepEqual(parameters, [owner, "forum.complaint.review", owner]);
      return { rows: [{ allowed: true }] };
    }
    if (sql.includes('from "user"')) {
      assert.match(sql, /for no key update/);
      assert.deepEqual(parameters, [owner]);
      return { rows: [{ deactivated_at: null, deactivated_by_user_id: null, retain_at_least_until: null }] };
    }
    if (sql.includes('from "session"')) {
      assert.match(sql, /for update/);
      assert.deepEqual(parameters, [session, owner]);
      return { rows: [{ id: session }] };
    }
    if (sql.includes("from forum_control_grant")) {
      assert.match(sql, /for update/);
      assert.deepEqual(parameters, [id]);
      return { rows: [{ id, userId: owner, sessionId: session, clientId: "fixture-client",
        issuer: binding.issuer, resource: binding.resource, repositoryId: binding.repositoryId,
        scopes: ["forum.control.read"], revokedAt: mode === "revoked" ? new Date() : null }] };
    }
    if (sql.includes("from oauth_client ")) {
      assert.match(sql, /for share of c,l,r/);
      assert.deepEqual(parameters, ["fixture-client", binding.resource, binding.redirectUri]);
      return { rows: [{ client_id: "fixture-client" }] };
    }
    throw new Error("Unexpected synthetic SQL");
  }) as Client["query"];
  const native = { query, async connect() { events.push("connect"); }, async end() { events.push("end"); } } as unknown as Client;
  clients.push(native);
  return native;
}

async function main(): Promise<void> {
  assert.equal(createForumControlNativeLedgerHost({ createClient }), null);
  assert.equal(clients.length, 0);
  const options = { enabled: true, siteOrigin: binding.origin, binding, connectionString: "fixture-native-connection",
    admittedScope: original, createClient };
  assert.throws(() => createForumControlNativeLedgerHost({ ...options, binding: { ...binding, issuer: "https://evil.invalid/api/auth" } }));
  const host = createForumControlNativeLedgerHost(options);
  assert.ok(host);
  original.sessionId = "fixture-replacement-session";
  const exact = { userId: owner, sessionId: session, grantId: id };
  assert.equal(host.assertOutsideTransaction(), true);
  let releaseDetached: () => void = () => {};
  const runDetached = new Promise<void>(resolve => { releaseDetached = resolve; });
  let detached: Promise<void> | undefined;

  const result = await host.transact(async db => {
    assert.equal(db, clients[0]);
    assert.equal(host.assertOutsideTransaction(), false);
    assert.equal(host.assertOwningRelease(db, exact), false);
    assert.equal(await host.authorizeProjection(db, exact, negative), false);
    await assert.rejects(host.transact(async () => true), /reentry/);
    const before = events.length;
    assert.equal(await host.lockGrant(db, original), null);
    assert.equal(await host.lockGrant({} as Client, exact), null);
    assert.equal(events.length, before);
    assert.deepEqual(await host.lockGrant(db, exact), exact);
    assert.equal(host.assertOwningRelease(db, exact), true);
    assert.equal(await host.authorizeProjection(db, exact, negative), true);
    assert.equal(await host.authorizeProjection(db, { ...exact, grantId: "different" }, negative), false);
    detached = runDetached.then(async () => {
      assert.equal(host.assertOutsideTransaction(), false);
      assert.equal(host.assertOwningRelease(db, exact), false);
      assert.equal(await host.lockGrant(db, exact), null);
    });
    return "committed";
  });
  assert.equal(result, "committed");
  assert.deepEqual(events.slice(-2), ["COMMIT", "end"]);
  assert.equal(host.assertOutsideTransaction(), true);
  releaseDetached();
  await detached;
  mode = "revoked";
  let before = events.length;
  await assert.rejects(host.transact(async db => {
    await assert.rejects(host.lockGrant(db, exact));
    return "must not commit caught denial";
  }));
  assert.ok(events.slice(before).includes("ROLLBACK"));
  assert.ok(!events.slice(before).includes("COMMIT"));
  mode = "isolation-denied";
  before = events.length;
  await assert.rejects(host.transact(async () => { assert.fail("must not enter work"); }), /isolation/);
  assert.deepEqual(events.slice(-2), ["ROLLBACK", "end"]);
  assert.ok(!events.slice(before).includes("COMMIT"));
  mode = "lost-commit";
  before = events.length;
  await assert.rejects(host.transact(async db => {
    assert.deepEqual(await host.lockGrant(db, exact), exact);
    return "do not release";
  }), /transaction failed/);
  assert.deepEqual(events.slice(-2), ["COMMIT", "end"]);
  assert.ok(!events.slice(before).includes("ROLLBACK"));
  mode = "normal";
  const planner = createSingleComplaintPlanning(validateComplaintReadStandalone);
  const args = { caseId: "fixture-case", outcome: "confirmed", reasoning: "synthetic retained reasoning" };
  const baseline = { caseId: args.caseId, caseVersion: 4, caseState: "open", targetId: "fixture-private-target",
    initialDecisionId: null, initialOutcome: null, priorityOverride: null, appeals: "[]", reasons: '["spam"]',
    recipientCount: 2, settingsVersion: null, weights: null };
  const ctx = { ...exact, async inspect() { return { args, baseline }; },
    async artifact(id: string) { return artifacts.get(id) ?? null; } };
  const artifacts = new Map<string, unknown>();
  const inspectRequest = { version: 1, tool: "inspect_decide_complaint",
    requestId: "10000000-0000-4000-8000-000000000002", arguments: args };
  const inspection = await planner(inspectRequest,ctx);
  assert.equal(inspection.result.status, "read-ok");
  artifacts.set(inspection.artifact.inspectionId,inspection.artifact);
  const prepareRequest = { version: 1, tool: "prepare_task", requestId: "10000000-0000-4000-8000-000000000003",
    arguments: { mode: "single", targets: [{ steps: [inspection.artifact.inspectionId] }] } };
  const prepare = await planner(prepareRequest,ctx);
  assert.equal(prepare.result.status, "read-ok");
  artifacts.set(prepare.artifact.taskId,prepare.artifact);
  const statusRequest = { version: 1, tool: "read_task_status", requestId: "10000000-0000-4000-8000-000000000004",
    arguments: { taskId: prepare.artifact.taskId } };
  const status = await planner(statusRequest,ctx);
  const prepareGraph = { root: { tool: prepareRequest.tool, request: prepareRequest, result: prepare.result },
    prepare: { request: prepareRequest, ...prepare }, inspection: { request: inspectRequest, ...inspection } };
  const statusGraph = { ...prepareGraph, root: { tool: statusRequest.tool, request: statusRequest, result: status.result } };
  assert.equal(await host.transact(async db => { await host.lockGrant(db,exact); return host.reprojectCurrent(db,exact,prepareGraph); }),false);
  assert.equal(nativeReads,0,"missing planner must not read a protected projection");

  const hostWithPlanner = createForumControlNativeLedgerHost({ ...options, admittedScope:exact,
    pinnedComplaintTaskPlanner:planner });
  assert.ok(hostWithPlanner);
  const countBeforePlan = clients.length;
  await hostWithPlanner.transact(async db => {
    assert.equal(await hostWithPlanner.reprojectCurrent(db,exact,prepareGraph),false);
    await hostWithPlanner.lockGrant(db,exact);
    assert.equal(await hostWithPlanner.reprojectCurrent({} as Client,exact,prepareGraph),false);
    assert.equal(await hostWithPlanner.reprojectCurrent(db,{...exact,sessionId:"replacement"},prepareGraph),false);
    assert.equal(nativeReads,0);
    assert.equal(await hostWithPlanner.reprojectCurrent(db,exact,prepareGraph),true);
    assert.equal(await hostWithPlanner.reprojectCurrent(db,exact,statusGraph),true);
    assert.equal(await hostWithPlanner.authorizeProjection(db,exact,statusGraph.root),false,
      "direct checker still refuses a task without the external dependency proof coordinator");
    nativeVersion++;
    assert.equal(await hostWithPlanner.reprojectCurrent(db,exact,statusGraph),false);
  });
  assert.equal(clients.length-countBeforePlan,1,"task reprojection uses the existing native Client only");
  assert.equal(nativeReads,3);
  let debits=0;
  let next: "allow" | "budget-refused" | "budget-unavailable" = "allow";
  const reserve = createForumControlIngressDecisionAdapter(async()=>{ debits++; return next; });
  assert.equal(await reserve("request"),true);
  next="budget-refused"; assert.equal(await reserve("status"),false);
  next="budget-unavailable"; await assert.rejects(reserve("webhook"),/unavailable/);
  assert.equal(debits,3);
  await assert.rejects(reserve("actions"),/unavailable/);
  assert.equal(debits,3,"unknown route must not reach the debit");
  const unavailable = createForumControlIngressDecisionAdapter(async()=>{ debits++; throw Error("fixture"); });
  await assert.rejects(unavailable("request"),/Forum ingress unavailable/);
  assert.equal(debits,4,"no retry or double-debit on a failed attempt");
  console.log("Owned native Complaint task reprojection and one-debit ingress adapter passed; synthetic PostgreSQL only.");
}

void main().catch(error => { console.error(error); process.exitCode = 1; });
