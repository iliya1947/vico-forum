import { readFile, readdir } from "node:fs/promises";
import { Client, Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { complaintWriteTools, type ComplaintWriteTool } from "../../db/complaint-command";
import { DrizzleComplaintsRepository } from "../../db/complaints-repository";
import { ComplaintsService } from "../../db/complaints-service";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { createAuthorizationCapability } from "../../db/authorization-service";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";
import { PostgresOverviewRequests, type OverviewRequestRow } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { complaintTarget } from "../../app/forum-control/complaint-command.server";
import { createPreflight } from "../../app/forum-control/preflight.server";
import { createCanonicalReads } from "../../app/forum-control/canonical-reads.server";
import type { ComplaintPriorityWeights } from "../../app/complaints/queue-contract";
import { canonicalJson } from "../../app/forum-control/transport-wire.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Disposable loopback *_test DB required");
const owner = "h-owner", reporter = "h-reporter", outsider = "h-outsider";
const config: ForumControlOAuthConfig = { ownerUserId: owner, issuer: "http://localhost/api/auth", clientId: "h-site", resource: "http://localhost/mcp",
  redirectUri: "http://localhost/callback", repositoryId: "123", loginPage: "http://localhost/login", consentPage: "http://localhost/consent" };
const grant: ForumControlGrant = { id: crypto.randomUUID(), userId: owner, sessionId: crypto.randomUUID(), clientId: config.clientId,
  issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId, scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
function fixture(schema: string) {
  const scoped = new URL(url!); scoped.searchParams.set("options", "-c search_path=" + schema);
  const db = new Client({ connectionString: scoped.href }), pool = new Pool({ connectionString: scoped.href });
  const auth = createAuthorizationCapability(new PostgresAuthorizationRepository(pool, owner));
  return { schema, db, pool, url: scoped.href, service: new ComplaintsService(new DrizzleComplaintsRepository(drizzle(db), { tenMinutes: 10000, day: 10000 }), auth),
    forum: new DrizzleForumRepository(drizzle(db), { cooldownMs: 0, now: () => new Date() }, undefined, undefined, owner) };
}
const web = fixture("forum_control_h_web"), mcp = fixture("forum_control_h_mcp");
const store = new PostgresOverviewRequests(mcp.db, config);
const reads = createCanonicalReads({ connectionString: mcp.url, ownerUserId: owner, cursorSecret: "h-fixture" });
const preflight = createPreflight(reads, "h-fixture");
type Input = [ComplaintWriteTool, Record<string, unknown>];
const cases: { caseId: string; postId: string; revisionId: string; topicId: string; appealId?: string }[] = [];
async function newCase(side = mcp) {
  const topicId = crypto.randomUUID(), postId = crypto.randomUUID(), revisionId = crypto.randomUUID();
  await side.forum.createTopicWithInitialPost({ id: topicId, sectionId: "h-section", authorId: owner,
    titleRevision: { id: crypto.randomUUID(), originalContent: "H title", sourceLocale: "en" },
    initialPost: { id: postId, topicId, authorId: owner, bodyRevision: { id: revisionId, originalContent: "h-private-evidence", sourceLocale: "en" } } });
  const target = { kind: "post" as const, topicId, postId, revisionId };
  const { caseId } = await side.service.submit(reporter, { target, operationId: crypto.randomUUID(), reason: "spam", explanation: null });
  // Affected author is also a reporter: native notification fanout must deduplicate.
  await side.service.submit(owner, { target, operationId: crypto.randomUUID(), reason: "spam", explanation: null });
  return { caseId, postId, revisionId, topicId };
}
async function version(caseId: string, side = mcp): Promise<number> { return (await side.db.query("select version from forum_complaint_cases where id=$1", [caseId])).rows[0].version; }
async function receive(row: OverviewRequestRow, targetStore = store) {
  await targetStore.accept({ deliveryId: crypto.randomUUID(), commentId: "42", envelope: { version: 1, kind: "request", requestId: row.id, ref: row.requestRef } });
  const claim = await targetStore.claim(row.id); if (!claim) throw new Error("Claim missing"); return claim;
}
async function plan(tool: string, args: Record<string, unknown>): Promise<{ status: string; code?: string; result?: Record<string, unknown> }> {
  const row = await store.register({ version: 1, tool, arguments: args, requestId: crypto.randomUUID() }, grant);
  await receive(row);
  const context = await store.readClaimed(row.id); if (!context) throw new Error("Claimed read missing");
  const result = await preflight(context.request, context.grant, store.readArtifact.bind(store));
  const done = await store.completeOverview(row.id, async () => result); if (!done?.finishedAt) throw new Error("Preparation incomplete");
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43");
  const published = await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true);
  return published!;
}
async function task(groups: Input[][], mode: "single" | "compound" | "bulk" = groups.length > 1 ? "bulk" : groups[0].length > 1 ? "compound" : "single") {
  const targets = [];
  for (const group of groups) {
    const steps = [];
    for (const [op, args] of group) {
      const inspection = await plan("inspect_" + op, args);
      expect(inspection.status).toBe("read-ok");
      steps.push(inspection.result!.inspectionId);
    }
    targets.push({ steps });
  }
  return plan("prepare_task", { mode, targets });
}
async function ready(groups: Input[][]) {
  const result = await task(groups); expect(result.status).toBe("read-ok");
  return result.result! as { taskId: string; targets: { steps: { op: ComplaintWriteTool }[] }[] };
}
async function register(prepared: Awaited<ReturnType<typeof ready>>, ti = 0, si = 0, requestId = crypto.randomUUID()) {
  return store.registerWrite({ version: 1, tool: prepared.targets[ti].steps[si].op, requestId,
    arguments: { taskId: prepared.taskId, targetIndex: ti, stepIndex: si } }, grant);
}
async function dispatch(prepared: Awaited<ReturnType<typeof ready>>, ti = 0, si = 0) {
  const row = await register(prepared, ti, si);
  if (!row.finishedAt) await store.completeTopicFlag(await receive(row), mcp.db);
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "44");
  const receipt = await store.readPublishedWrite(row.id, grant, row.receiptRef, "44");
  if (!receipt) throw new Error("Write receipt missing"); return receipt;
}
const tables = ["forum_complaint_targets", "forum_complaint_cases", "forum_complaints", "forum_complaint_decisions", "forum_complaint_notes",
  "forum_complaint_appeals", "forum_complaint_events", "forum_complaint_evidence_attachments", "forum_complaint_activity", "forum_complaint_priority_settings", "forum_reply_notifications", "admin_history"];
async function facts(db = mcp.db) {
  const state: Record<string, Record<string, unknown>[]> = {};
  for (const table of tables) state[table] = (await db.query("select * from " + table + " order by 1")).rows;
  return state;
}
async function semanticFacts(db: Client) {
  const state = await facts(db), ids = new Map<string, string>();
  for (const [table, key] of [["forum_complaint_decisions", "decision"], ["forum_complaint_notes", "note"], ["forum_complaint_appeals", "appeal"], ["forum_complaint_events", "event"], ["forum_reply_notifications", "notice"]])
    for (const row of state[table]) ids.set(String(row.id), canonicalJson([key, row.case_id ?? row.complaint_case_id ?? null, row.operation_id ?? null, row.body ?? null, row.ordinal ?? null, row.recipient_user_id ?? null, row.kind ?? null]));
  const normalize = (value: unknown): unknown => value instanceof Date ? "native-clock" : typeof value === "string" ? ids.get(value) ?? value
    : Array.isArray(value) ? value.map(normalize) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)])) : value;
  return Object.fromEntries(Object.entries(state).map(([table, rows]) => [table, rows.map(normalize).sort((a, b) => canonicalJson(a).localeCompare(canonicalJson(b)))]));
}
beforeAll(async () => {
  const migrations = await Promise.all((await readdir("drizzle")).filter(f => /^\d{4}_.+\.sql$/.test(f)).sort().map(f => readFile("drizzle/" + f, "utf8")));
  for (const side of [web, mcp]) {
    await side.db.connect(); await side.db.query(`drop schema if exists ${side.schema} cascade; create schema ${side.schema}`);
    for (const sql of migrations) await side.db.query(sql.replaceAll('"public".', '"' + side.schema + '".'));
    for (const id of [owner, reporter, outsider]) await side.db.query('insert into "user"(id,name,email) values($1,$1,$2)', [id, id + "@example.invalid"]);
    await side.db.query("insert into forum_categories(id,name) values('h-category','H')");
    await side.db.query("insert into forum_sections(id,category_id,name) values('h-section','h-category','H')");
  }
  for (let i = 0; i < 3; i++) {
    const c = await newCase(web); cases.push(c);
    if (i > 0) {
      const decisionId = await web.service.decide(owner, { caseId: c.caseId, expectedVersion: await version(c.caseId, web), operationId: crypto.randomUUID(), outcome: "confirmed", reasoning: "h-private-initial-result" });
      Object.assign(c, { appealId: await web.service.appeal(owner, { caseId: c.caseId, decisionId, operationId: crypto.randomUUID(), argument: "h-private-appeal" }) });
    }
  }
  // Copy only the valid starting domain fixture produced by native writers.
  // The compared writes below run independently on equal states.
  await mcp.db.query("begin; set constraints all deferred");
  for (const table of ["forum_topics", "forum_topic_title_revisions", "forum_posts", "forum_post_revisions", ...tables.filter(t => t !== "forum_complaint_priority_settings" && t !== "admin_history")])
    await mcp.db.query(`insert into ${mcp.schema}.${table} select * from ${web.schema}.${table}`);
  await mcp.db.query("commit");
  await mcp.db.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,'2099-01-01',now())", [grant.sessionId, owner, crypto.randomUUID()]);
  await mcp.db.query("insert into oauth_client(id,client_id,redirect_uris,require_pkce) values('h-client',$1,$2,true)", [config.clientId, [config.redirectUri]]);
  await mcp.db.query("insert into oauth_resource(id,identifier,name) values('h-resource',$1,'H')", [config.resource]);
  await mcp.db.query("insert into oauth_client_resource(id,client_id,resource_id) values('h-link',$1,$2)", [config.clientId, config.resource]);
  await mcp.db.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())", [grant.id, owner, grant.sessionId, grant.clientId, grant.issuer, grant.resource, grant.repositoryId, grant.scopes]);
}, 60_000);
afterAll(async () => { for (const side of [web, mcp]) { await side.pool.end(); await side.db.query(`drop schema if exists ${side.schema} cascade`); await side.db.end(); } }, 30_000);

describe("Stage H real preflight, native writers and atomic request receipts", () => {
  it("compares all five commands to native web writers from equal states, including same-value writes, resolved notes, immutable results and exact notifications", async () => {
    const covered = new Set<ComplaintWriteTool>();
    async function compare(op: ComplaintWriteTool, args: Record<string, unknown>, native: (id: string) => Promise<unknown>) {
      const before = await semanticFacts(web.db); expect(await semanticFacts(mcp.db)).toEqual(before);
      const prepared = await ready([[[op, args]]]);
      expect(await semanticFacts(mcp.db)).toEqual(before);
      const nativeResult = await native(prepared.taskId), receipt = await dispatch(prepared);
      expect(receipt).toMatchObject({ status: "committed", op, changed: true, taskId: prepared.taskId, commandId: prepared.taskId });
      expect(await semanticFacts(mcp.db)).toEqual(await semanticFacts(web.db));
      const persisted = await facts(); expect(await dispatch(prepared)).toEqual(receipt); expect(await facts()).toEqual(persisted);
      if (op === "set_complaint_priority_weights") {
        expect(receipt).not.toHaveProperty("eventId");
        expect(receipt.version).toBe(String((await mcp.service.readPrioritySettings(owner)).version));
      }
      else {
        expect(receipt.version).toBe(String(await version(String(args.caseId))));
        const event = (await mcp.db.query("select * from forum_complaint_events where id=$1 and operation_id=$2", [receipt.eventId, prepared.taskId])).rows[0];
        expect(event).toBeDefined();
        if (op === "append_complaint_note") expect(receipt.noteId).toBe(event.note_id);
        if (op === "decide_complaint") expect(receipt.decisionId).toBe(event.decision_id);
        if (op === "resolve_complaint_appeal") expect(receipt.appealId).toBe(nativeResult);
      }
      expect(receipt.notificationCount).toBe(op === "decide_complaint" || op === "resolve_complaint_appeal" ? 2 : 0);
      covered.add(op); return receipt;
    }
    const c = cases[0];
    for (const priority of [2, 2, null]) await compare("set_complaint_priority_override", { caseId: c.caseId, priority }, async operationId => web.service.changePriority(owner, { caseId: c.caseId, operationId, expectedVersion: await version(c.caseId, web), priority }));
    const currentWeights = (await web.service.readPrioritySettings(owner)).weights;
    for (let i = 0; i < 2; i++) await compare("set_complaint_priority_weights", { weights: currentWeights }, async () => web.service.savePrioritySettings(owner, { expectedVersion: (await web.service.readPrioritySettings(owner)).version, weights: currentWeights }));
    await compare("append_complaint_note", { caseId: c.caseId, body: "h-private-note" }, operationId => web.service.addNote(owner, { caseId: c.caseId, operationId, body: "h-private-note" }));
    const decision = await compare("decide_complaint", { caseId: c.caseId, outcome: "confirmed", reasoning: "h-private-final" }, async operationId => web.service.decide(owner, { caseId: c.caseId, operationId, expectedVersion: await version(c.caseId, web), outcome: "confirmed", reasoning: "h-private-final" }));
    await compare("append_complaint_note", { caseId: c.caseId, body: "h-private-resolved-note" }, operationId => web.service.addNote(owner, { caseId: c.caseId, operationId, body: "h-private-resolved-note" }));
    for (const [index, outcome] of [[1, "upheld"], [2, "overturned"]] as const) {
      const a = cases[index]; const initial = (await mcp.db.query("select * from forum_complaint_decisions where case_id=$1", [a.caseId])).rows;
      await compare("resolve_complaint_appeal", { caseId: a.caseId, appealId: a.appealId, outcome, reasoning: "h-private-review" }, operationId => web.service.resolveAppeal(owner, { caseId: a.caseId, appealId: a.appealId!, operationId, outcome, reasoning: "h-private-review" }));
      expect((await mcp.db.query("select * from forum_complaint_decisions where case_id=$1", [a.caseId])).rows).toEqual(initial);
    }
    expect([...covered].sort()).toEqual([...complaintWriteTools].sort());
    await mcp.db.query("update forum_reply_notifications set read_at=now() where complaint_decision_id=$1", [decision.decisionId]);
    const read = (await mcp.db.query("select * from forum_reply_notifications where complaint_decision_id=$1 order by id", [decision.decisionId])).rows;
    expect(read).toHaveLength(2); expect(read.every(r => r.read_at !== null)).toBe(true);
    expect(await dispatch({ taskId: String(decision.taskId), targets: [{ steps: [{ op: "decide_complaint" }] }] })).toEqual(decision);
    expect((await mcp.db.query("select * from forum_reply_notifications where complaint_decision_id=$1 order by id", [decision.decisionId])).rows).toEqual(read);
    expect((await mcp.db.query("select count(*)::int n from user_measures")).rows[0].n).toBe(0);
  }, 60_000);

  it("advances same-Case and weights → Automatic causal chains from exact receipts", async () => {
    const c = await newCase();
    const weights = (await mcp.service.readPrioritySettings(owner)).weights;
    const prepared = await ready([[["set_complaint_priority_weights", { weights }], ["set_complaint_priority_override", { caseId: c.caseId, priority: null }],
      ["append_complaint_note", { caseId: c.caseId, body: "causal-note" }], ["decide_complaint", { caseId: c.caseId, outcome: "not-confirmed", reasoning: "causal-result" }],
      ["append_complaint_note", { caseId: c.caseId, body: "causal-resolved-note" }]]]);
    for (let si = 0; si < 5; si++) expect(await dispatch(prepared, 0, si)).toMatchObject({ status: "committed" });
    expect(await version(c.caseId)).toBe(6);
    const progress = await store.inspectTaskProgress(prepared.taskId, grant);
    expect(progress?.steps.map(s => s.row?.outcome)).toEqual(Array(5).fill("committed"));
  });
  it("rejects irreversible own-task complaint transitions before approval", async () => {
    const c = await newCase(), a = await newCase();
    const decisionId = await mcp.service.decide(owner, { caseId: a.caseId, expectedVersion: await version(a.caseId), operationId: crypto.randomUUID(), outcome: "confirmed", reasoning: "Initial decision" });
    const appealId = await mcp.service.appeal(owner, { caseId: a.caseId, decisionId, operationId: crypto.randomUUID(), argument: "Appeal" });
    const decision: Input = ["decide_complaint", { caseId: c.caseId, outcome: "confirmed", reasoning: "Decision" }];
    const priority: Input = ["set_complaint_priority_override", { caseId: c.caseId, priority: 3 }];
    const before = await facts();
    for (const group of [
      [decision, priority],
      [decision, ["decide_complaint", { caseId: c.caseId, outcome: "not-confirmed", reasoning: "Second decision" }]],
      [["resolve_complaint_appeal", { caseId: a.caseId, appealId, outcome: "upheld", reasoning: "First" }],
        ["resolve_complaint_appeal", { caseId: a.caseId, appealId, outcome: "overturned", reasoning: "Second" }]],
    ] as Input[][]) {
      const rejected = await task([group]);
      expect(rejected).toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
      expect(rejected.result).toBeUndefined();
    }
    const accepted = await ready([[priority, decision]]);
    expect(await facts()).toEqual(before);
    expect(await dispatch(accepted, 0, 0)).toMatchObject({ status: "committed" });
    expect(await dispatch(accepted, 0, 1)).toMatchObject({ status: "committed" });
  });
  it("rejects cross-goal shared writes but permits independent Automatic readers in bulk", async () => {
    const a = await newCase(), b = await newCase(); const weights = (await mcp.service.readPrioritySettings(owner)).weights;
    expect((await task([[["set_complaint_priority_weights", { weights }]], [["set_complaint_priority_override", { caseId: a.caseId, priority: null }]]])).status).toBe("conflict");
    const independent = await ready([[["set_complaint_priority_override", { caseId: a.caseId, priority: null }]], [["set_complaint_priority_override", { caseId: b.caseId, priority: null }]]]);
    expect(await dispatch(independent, 0)).toMatchObject({ status: "committed" });
    expect(await dispatch(independent, 1)).toMatchObject({ status: "committed" });
  });
  it("stops dependents after stale while continuing an independent Case, and detects priority/settings ABA", async () => {
    const a = await newCase(), b = await newCase();
    const prepared = await ready([[["append_complaint_note", { caseId: a.caseId, body: "must-not-append" }], ["decide_complaint", { caseId: a.caseId, outcome: "confirmed", reasoning: "must-not-decide" }]], [["append_complaint_note", { caseId: b.caseId, body: "independent" }]]]);
    await mcp.service.addNote(owner, { caseId: a.caseId, operationId: crypto.randomUUID(), body: "intervening" });
    expect(await dispatch(prepared, 0, 0)).toMatchObject({ status: "stale" });
    await expect(dispatch(prepared, 0, 1)).rejects.toMatchObject({ status: "skipped" });
    expect(await dispatch(prepared, 1, 0)).toMatchObject({ status: "committed" });
    const priority = await ready([[["set_complaint_priority_override", { caseId: a.caseId, priority: 3 }]]]);
    for (const value of [2, null]) await mcp.service.changePriority(owner, { caseId: a.caseId, operationId: crypto.randomUUID(), expectedVersion: await version(a.caseId), priority: value });
    expect(await dispatch(priority)).toMatchObject({ status: "stale" });
    const weights = (await mcp.service.readPrioritySettings(owner)).weights;
    const automatic = await ready([[["set_complaint_priority_override", { caseId: a.caseId, priority: null }]]]);
    for (const value of [({ ...weights, spam: weights.spam === 1 ? 2 : 1 }) as ComplaintPriorityWeights, weights])
      await mcp.service.savePrioritySettings(owner, { expectedVersion: (await mcp.service.readPrioritySettings(owner)).version, weights: value });
    expect(await dispatch(automatic)).toMatchObject({ status: "stale" });
  });
  it("invalidates a frozen decision on an extra report and frozen Appeal on an intervening native outcome", async () => {
    const c = await newCase();
    const frozen = await ready([[["decide_complaint", { caseId: c.caseId, outcome: "confirmed", reasoning: "Frozen" }]]]);
    await mcp.service.submit(outsider, { target: { kind: "post", topicId: c.topicId, postId: c.postId, revisionId: c.revisionId }, operationId: crypto.randomUUID(), reason: "harassment", explanation: null });
    expect(await dispatch(frozen)).toMatchObject({ status: "stale" });
    const decisionId = await mcp.service.decide(owner, { caseId: c.caseId, operationId: crypto.randomUUID(), expectedVersion: await version(c.caseId), outcome: "confirmed", reasoning: "Native result" });
    const appealId = await mcp.service.appeal(owner, { caseId: c.caseId, decisionId, operationId: crypto.randomUUID(), argument: "Native appeal" });
    const args = { caseId: c.caseId, appealId, outcome: "upheld" as const, reasoning: "Frozen appeal" };
    const appeal = await ready([[["resolve_complaint_appeal", args]]]);
    const beforeVersion = await version(c.caseId);
    await mcp.service.resolveAppeal(owner, { ...args, operationId: crypto.randomUUID(), outcome: "overturned" });
    expect(await version(c.caseId)).toBe(beforeVersion);
    expect(await dispatch(appeal)).toMatchObject({ status: "stale" });
  });
  it("rolls back notes, priority, events, decisions, Appeals, fanout and settings with the command receipt", async () => {
    const c = await newCase(), weights = (await mcp.service.readPrioritySettings(owner)).weights;
    const a = await newCase();
    const decisionId = await mcp.service.decide(owner, { caseId: a.caseId, operationId: crypto.randomUUID(), expectedVersion: await version(a.caseId), outcome: "confirmed", reasoning: "Initial" });
    const appealId = await mcp.service.appeal(owner, { caseId: a.caseId, decisionId, operationId: crypto.randomUUID(), argument: "Appeal" });
    await mcp.db.query(`create function h_receipt_failure() returns trigger language plpgsql as $$ begin
      if NEW.outcome='committed' then raise exception 'fixture receipt failure'; end if; return NEW; end $$;
      create trigger h_receipt_failure before update on forum_control_request for each row execute function h_receipt_failure()`);
    try {
      for (const [op, args] of [["set_complaint_priority_override", { caseId: c.caseId, priority: 3 }], ["resolve_complaint_appeal", { caseId: a.caseId, appealId, outcome: "overturned", reasoning: "rollback-appeal" }], ["append_complaint_note", { caseId: c.caseId, body: "rollback-note" }], ["decide_complaint", { caseId: c.caseId, outcome: "confirmed", reasoning: "rollback-result" }], ["set_complaint_priority_weights", { weights }]] as Input[]) {
        const prepared = await ready([[[op, args]]]), before = await facts();
        const failure = await dispatch(prepared);
        expect(failure).toMatchObject({ status: "unavailable", code: "write-rolled-back", attemptedTarget: complaintTarget(op, args) });
        expect(failure).not.toHaveProperty("target");
        expect(JSON.stringify(failure)).not.toContain("rollback-note");
        expect(JSON.stringify(failure)).not.toContain("rollback-result");
        expect(JSON.stringify(failure)).not.toContain("rollback-appeal");
        expect(await facts()).toEqual(before);
      }
    } finally { await mcp.db.query("drop trigger h_receipt_failure on forum_control_request; drop function h_receipt_failure()"); }
  });
  it("rechecks grant revocation and delivery expiry after claim before any effect", async () => {
    for (const kind of ["revoke", "expire"] as const) {
      const c = await newCase(); const prepared = await ready([[["append_complaint_note", { caseId: c.caseId, body: "denied-note" }]]]);
      const row = await register(prepared), claimed = await receive(row), before = await facts();
      if (kind === "revoke") await mcp.db.query("update forum_control_grant set revoked_at=now() where id=$1", [grant.id]);
      else await mcp.db.query("update forum_control_request set expires_at=now()-interval '1 second' where id=$1", [row.id]);
      try { expect((await store.completeTopicFlag(claimed, mcp.db))?.outcome).toBe(kind === "revoke" ? "denied" : "stale"); expect(await facts()).toEqual(before); }
      finally { await mcp.db.query("update forum_control_grant set revoked_at=null where id=$1", [grant.id]); }
    }
  });
  it("retains frozen evidence and rejects foreign attachment membership without exposing storage keys", async () => {
    const topicId = crypto.randomUUID(), postId = crypto.randomUUID(), revisionId = crypto.randomUUID(), attachmentId = crypto.randomUUID(), foreignId = crypto.randomUUID();
    await mcp.forum.createTopicWithInitialPost({ id: topicId, sectionId: "h-section", authorId: owner, titleRevision: { id: crypto.randomUUID(), originalContent: "Evidence title", sourceLocale: "en" },
      initialPost: { id: postId, topicId, authorId: owner, bodyRevision: { id: revisionId, originalContent: "immutable evidence", sourceLocale: "en" } } });
    for (const id of [attachmentId, foreignId]) await mcp.db.query(`insert into forum_attachments(id,owner_id,object_key,file_name,declared_mime,detected_type,response_mime,byte_size,verification_status,created_at)
      values($1,$2,$3,'evidence.txt','text/plain','text','text/plain',4,'type-checked',now())`, [id, owner, "h-private-key/" + id]);
    await mcp.db.query("insert into forum_post_attachments(post_id,attachment_id,created_at) values($1,$2,now())", [postId, attachmentId]);
    const { caseId } = await mcp.service.submit(reporter, { target: { kind: "post", topicId, postId, revisionId }, reason: "spam", explanation: null, operationId: crypto.randomUUID() });
    const retained = (await mcp.db.query("select * from forum_complaint_evidence_attachments where attachment_id=$1", [attachmentId])).rows;
    expect(retained).toHaveLength(1);
    const prepared = await ready([[["decide_complaint", { caseId, outcome: "confirmed", reasoning: "Evidence retained" }]]]);
    await mcp.db.query("begin; set constraints all deferred");
    const edited = crypto.randomUUID();
    await mcp.db.query("insert into forum_post_revisions(id,post_id,author_id,original_content,source_locale) values($1,$2,$3,'new live text','en')", [edited, postId, owner]);
    await mcp.db.query("update forum_posts set current_revision_id=$1 where id=$2", [edited, postId]);
    await mcp.db.query("delete from forum_post_attachments where post_id=$1", [postId]); await mcp.db.query("commit");
    expect(await mcp.forum.setPostVisibility({ topicId, postId, actorId: owner, hidden: true, reason: "Hide live source", expectedVisibilityVersion: 0, expectedRevisionId: edited })).toEqual({ hidden: true, visibilityVersion: 1, changed: true });
    expect(await dispatch(prepared)).toMatchObject({ status: "committed" });
    expect((await mcp.db.query("select * from forum_complaint_evidence_attachments where attachment_id=$1", [attachmentId])).rows).toEqual(retained);
    const admitted = await reads.read("read_complaint_evidence", { caseId, attachmentId }, grant);
    expect(admitted.status).toBe("read-ok"); expect(canonicalJson(admitted)).not.toContain("h-private-key");
    expect((await reads.read("read_complaint_evidence", { caseId, attachmentId: foreignId }, grant)).status).toBe("denied");
    expect((await reads.read("read_complaint_evidence", { caseId, attachmentId }, { ...grant, userId: outsider })).status).toBe("denied");
    expect((await mcp.db.query("select post_revision_id from forum_complaint_targets where id=(select target_id from forum_complaint_cases where id=$1)", [caseId])).rows[0].post_revision_id).toBe(revisionId);
  });
  it("binds a transport ID to its original digest and keeps a repeated step on the original command", async () => {
    const c = await newCase();
    const prepared = await ready([[["append_complaint_note", { caseId: c.caseId, body: "Digest-bound note" }]]]);
    const requestId = crypto.randomUUID();
    const row = await register(prepared, 0, 0, requestId), same = await register(prepared, 0, 0, requestId);
    expect(row.id).toBe(requestId);
    expect(same.id).toBe(row.id);
    await expect(store.registerWrite({ version: 1, tool: "decide_complaint", requestId,
      arguments: { taskId: prepared.taskId, targetIndex: 0, stepIndex: 0 } }, grant)).rejects.toThrow();
    const result = await dispatch(prepared);
    expect(result).toMatchObject({ requestId: row.id, commandId: row.commandId, status: "committed" });
    const replay = await register(prepared); expect(replay.id).toBe(row.id);
    expect((await mcp.db.query("select id from forum_complaint_notes where case_id=$1", [c.caseId])).rowCount).toBe(1);
  });
  it("keeps a lost commit acknowledgement unknown until observing the same durable command, without duplicate fanout", async () => {
    const c = await newCase(), prepared = await ready([[["decide_complaint", { caseId: c.caseId, outcome: "confirmed", reasoning: "Unknown ACK" }]]]);
    const row = await register(prepared), claim = await receive(row);
    const connection = new Client({ connectionString: mcp.url }); await connection.connect();
    const uncertain = new PostgresOverviewRequests(connection, config), original = connection.query;
    let armed = true;
    connection.query = (async (...args: unknown[]) => {
      const result = await Reflect.apply(original, connection, args);
      if (armed && typeof args[0] === "string" && /^commit$/i.test(args[0].trim())) { armed = false; throw new Error("fixture lost commit ACK"); }
      return result;
    }) as typeof connection.query;
    try { await expect(uncertain.completeTopicFlag(claim, connection)).rejects.toThrow(); }
    finally { connection.query = original; await connection.end(); }
    const committed = await dispatch(prepared); expect(committed).toMatchObject({ status: "committed", notificationCount: 2 });
    const persisted = await facts(); expect(await dispatch(prepared)).toEqual(committed); expect(await facts()).toEqual(persisted);
    expect((await mcp.db.query("select id from forum_complaint_events where operation_id=$1", [row.commandId])).rowCount).toBe(1);
    expect((await mcp.db.query("select id from forum_reply_notifications where complaint_decision_id=$1", [committed.decisionId])).rowCount).toBe(2);
  });
});
