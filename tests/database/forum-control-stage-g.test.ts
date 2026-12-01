import { readFile, readdir } from "node:fs/promises";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PostgresOverviewRequests, type OverviewRequestRow } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { canonicalJson, isRecord } from "../../app/forum-control/transport-wire.server";
import { sha256Text } from "../../app/localization/fingerprint";
import { readPreparedTask, taskDependenciesConflict, type PreparedManifest, type PreparedStep } from "../../app/forum-control/prepared-task.server";
import { classifyReadFailure, createCanonicalReads, sameReadProjection } from "../../app/forum-control/canonical-reads.server";
import { accountDependencies, accountTarget } from "../../app/forum-control/account-command.server";
import { prepareAccountCommand, type AccountWriteTool } from "../../db/account-command";
import { AuthorizationService } from "../../db/authorization-service";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";
import { PostgresUserMeasuresRepository, UserMeasuresService } from "../../db/user-measures";
import { PostgresRegistrationSettingsRepository } from "../../db/registration-settings";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Disposable loopback *_test DB required");
const schema = "forum_control_stage_g_test";
const db = new Client({ connectionString: url, options: "-c search_path=" + schema });
const pool = new Pool({ connectionString: url, options: "-c search_path=" + schema });
const config: ForumControlOAuthConfig = { ownerUserId: "g-owner", issuer: "http://localhost/api/auth", clientId: "g-site",
  resource: "http://localhost/mcp", redirectUri: "http://localhost/callback", repositoryId: "123", loginPage: "http://localhost/login", consentPage: "http://localhost/consent" };
const store = new PostgresOverviewRequests(db, config);
const webAuthorization = new AuthorizationService(new PostgresAuthorizationRepository(pool, config.ownerUserId));
const webMeasures = new UserMeasuresService(new PostgresUserMeasuresRepository(pool, config.ownerUserId));
let grant: ForumControlGrant;
let target: string;
const owner = config.ownerUserId;

beforeAll(async () => {
  await db.connect();
  await db.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
  for (const file of (await readdir("drizzle")).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort())
    await db.query((await readFile("drizzle/" + file, "utf8")).replaceAll('"public".', '"' + schema + '".'));
  await db.query('insert into "user"(id,name,email) values($1,$1,$2)', [owner, owner + "@example.invalid"]);
  await db.query("insert into oauth_client(id,client_id,redirect_uris,require_pkce) values('g-client',$1,$2,true)", [config.clientId, [config.redirectUri]]);
  await db.query("insert into oauth_resource(id,identifier,name) values('g-resource',$1,'G fixture')", [config.resource]);
  await db.query("insert into oauth_client_resource(id,client_id,resource_id) values('g-link',$1,$2)", [config.clientId, config.resource]);
});
beforeEach(async () => {
  target = "g-target-" + crypto.randomUUID();
  await db.query('insert into "user"(id,name,email) values($1,$1,$2)', [target, target + "@example.invalid"]);
  const sessionId = crypto.randomUUID();
  await db.query('insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,now()+interval \'1 hour\',now())', [sessionId, owner, crypto.randomUUID()]);
  grant = { id: crypto.randomUUID(), userId: owner, sessionId, clientId: config.clientId, issuer: config.issuer,
    resource: config.resource, repositoryId: config.repositoryId, scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
  await db.query(`insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at)
    values($1,$2,$3,$4,$5,$6,$7,$8,now())`, [grant.id, owner, sessionId, grant.clientId, grant.issuer, grant.resource, grant.repositoryId, grant.scopes]);
});
afterAll(async () => { await pool.end(); await db.query(`drop schema if exists ${schema} cascade`); await db.end(); });

type Input = [AccountWriteTool, Record<string, unknown>];
async function receive(row: OverviewRequestRow) {
  await store.accept({ deliveryId: crypto.randomUUID(), commentId: "42", envelope: { version: 1, kind: "request", requestId: row.id, ref: row.requestRef } });
  const claimed = await store.claim(row.id);
  if (!claimed) throw new Error("Claim missing");
  return claimed;
}
async function task(inputs: Input[], mode: PreparedManifest["mode"] = inputs.length === 1 ? "single" : "compound") {
  const steps: PreparedStep[] = [];
  for (const [op, args] of inputs) {
    const snapshot = await prepareAccountCommand(db, owner, owner, op, args);
    const dependencies = accountDependencies(op, args, snapshot);
    const after = mode === "bulk" ? [] : steps.flatMap((previous, i) => taskDependenciesConflict(previous.dependencies, dependencies) ? [i] : []);
    steps.push({ inspectionId: crypto.randomUUID(), op, args, observedAt: new Date().toISOString(), summary: "G fixture",
      target: accountTarget(op, args), preconditions: Object.entries(snapshot).map(([name, value]) => ({ name, value })), consequences: [], dependencies,
      ...(after.length ? { after } : {}) });
  }
  const targets = mode === "bulk" ? steps.map((step, targetIndex) => ({ targetIndex, steps: [step] })) : [{ targetIndex: 0, steps }];
  const taskId = crypto.randomUUID();
  const digest = await sha256Text(canonicalJson({ version: 1, grantId: grant.id, mode, targets }));
  const manifest: PreparedManifest = { taskId, digest, mode, targets };
  const row = await store.register({ version: 1, tool: "prepare_task", requestId: crypto.randomUUID(), arguments: {
    mode, targets: targets.map(group => ({ steps: group.steps.map(step => step.inspectionId) })) } }, grant);
  await receive(row);
  await store.completeOverview(row.id, async () => ({ status: "read-ok", code: "prepared", result: {},
    artifact: { id: taskId, data: manifest as unknown as Record<string, unknown> } }));
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43");
  return manifest;
}
async function dispatch(manifest: PreparedManifest, targetIndex = 0, stepIndex = 0) {
  const op = manifest.targets[targetIndex].steps[stepIndex].op;
  if (!(["create_custom_role", "rename_custom_role", "delete_custom_role", "replace_role_grants", "assign_user_role", "set_user_permission_override",
    "create_measure", "change_measure", "lift_measure", "resolve_measure_appeal", "deactivate_account", "set_google_registration", "set_email_registration"] as string[]).includes(op)) throw new Error();
  const request = { version: 1 as const, tool: op as AccountWriteTool, requestId: crypto.randomUUID(), arguments: { taskId: manifest.taskId, targetIndex, stepIndex } };
  const row = await store.registerWrite(request, grant);
  if (!row.finishedAt) await store.completeTopicFlag(await receive(row), db);
  const finished = await store.inspect(row.id, grant);
  if (!finished) throw new Error("Finished row missing");
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "44");
  const receipt = await store.readPublishedWrite(row.id, grant, row.receiptRef, "44");
  if (!receipt) throw new Error("Published receipt missing");
  return receipt;
}
async function single(op: AccountWriteTool, args: Record<string, unknown>) { return dispatch(await task([[op, args]])); }
async function createMeasure() {
  const value = await single("create_measure", { userId: target, reason: "G private measure reason", restrictions: ["replies.create"], expiresAt: null });
  expect(value).toMatchObject({ status: "committed", changed: true, version: "1" });
  return (value.target as { id: string }).id;
}

describe("Stage G canonical commands and transactional request receipts", () => {
  it("runs every authorization command through the native writer, advancing compound facts and preserving no-op/replay", async () => {
    const created = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Role A" });
    const roleId = (created.target as { id: string }).id;
    const manifest = await task([
      ["rename_custom_role", { roleId, displayName: "Role B" }],
      ["replace_role_grants", { roleId, permissions: ["forum.reply.create"] }],
      ["assign_user_role", { userId: target, roleId }],
      ["set_user_permission_override", { userId: target, permission: "forum.topic.pin", effect: "allow" }],
    ]);
    for (let i = 0; i < 4; i++) expect(await dispatch(manifest, 0, i)).toMatchObject({ status: "committed", changed: true });
    const final = await dispatch(manifest, 0, 3);
    expect(await dispatch(manifest, 0, 3)).toEqual(final);
    const resolved = await new PostgresAuthorizationRepository(pool, owner).resolveUser(target);
    expect(resolved.role.id).toBe(roleId); expect(resolved.grants).toEqual(["forum.reply.create"]);
    expect(resolved.overrides["forum.topic.pin"]).toBe("allow");
    expect(await single("set_user_permission_override", { userId: target, permission: "forum.topic.pin", effect: "deny" })).toMatchObject({ status: "committed", changed: true });
    expect(await single("set_user_permission_override", { userId: target, permission: "forum.topic.pin", effect: null })).toMatchObject({ status: "committed", changed: true });
    expect(await single("rename_custom_role", { roleId, displayName: "Role B" })).toMatchObject({ status: "committed", changed: false });
    await single("assign_user_role", { userId: target, roleId: "builtin-user" });
    expect(await single("delete_custom_role", { roleId })).toMatchObject({ status: "committed", changed: true });
    expect((await db.query("select id from authz_roles where id=$1", [roleId])).rowCount).toBe(0);
  });

  it("detects authorization A→B→A through web History even when the target values match", async () => {
    const created = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "A" });
    const roleId = (created.target as { id: string }).id;
    const frozen = await task([["rename_custom_role", { roleId, displayName: "Final" }]]);
    await webAuthorization.renameCustomRole(owner, roleId, { displayName: "B" });
    await webAuthorization.renameCustomRole(owner, roleId, { displayName: "A" });
    expect(await dispatch(frozen)).toMatchObject({ status: "stale" });
    expect((await db.query("select display_name from authz_roles where id=$1", [roleId])).rows[0].display_name).toBe("A");
  });

  it("advances a role-level authorization effect into a dependent measure, but rejects the pair as independent bulk goals", async () => {
    const created = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Original role" });
    const roleId = (created.target as { id: string }).id;
    await single("assign_user_role", { userId: target, roleId });
    const inputs: Input[] = [
      ["rename_custom_role", { roleId, displayName: "Renamed role" }],
      ["create_measure", { userId: target, reason: "Causal role then measure", restrictions: ["replies.create"], expiresAt: null }],
    ];
    for (const pair of [inputs, [...inputs].reverse()]) {
      const invalid = await task(pair, "bulk");
      expect(await readPreparedTask(invalid, grant.id, invalid.taskId)).toBeNull();
    }
    const compound = await task(inputs);
    expect(compound.targets[0].steps[1].after).toEqual([0]);
    expect(await readPreparedTask(compound, grant.id, compound.taskId)).toEqual(compound);
    expect(await dispatch(compound)).toMatchObject({ status: "committed", changed: true });
    const measured = await dispatch(compound, 0, 1);
    expect(measured).toMatchObject({ status: "committed", changed: true, version: "1" });
    expect((await db.query("select target_user_id from user_measures where id=$1", [(measured.target as { id: string }).id])).rows[0].target_user_id).toBe(target);
    expect((await new PostgresAuthorizationRepository(pool, owner).resolveUser(target)).role.displayName).toBe("Renamed role");
  });

  it("classifies an occupied slug at inspection as conflict but a competing creation after preparation as stale", async () => {
    const slug = "g-" + crypto.randomUUID(), args = { slug, displayName: "Prepared role" };
    const frozen = await task([["create_custom_role", args]]);
    await webAuthorization.createCustomRole(owner, { slug, displayName: "Existing role" });
    let classified: ReturnType<typeof classifyReadFailure> | undefined;
    try { await prepareAccountCommand(db, owner, owner, "create_custom_role", args); }
    catch (error) { classified = classifyReadFailure(error); }
    expect(classified).toMatchObject({ status: "conflict", code: "role-slug-in-use" });
    expect(await dispatch(frozen)).toMatchObject({ status: "stale", code: "account-command-baseline-changed" });
    const rows = (await db.query("select display_name from authz_roles where slug=$1", [slug])).rows;
    expect(rows).toEqual([{ display_name: "Existing role" }]);
  });

  it("keeps both registration flags, handles compound own versions and rejects web ABA", async () => {
    const before = await new PostgresRegistrationSettingsRepository(pool).read();
    const group = await task([["set_google_registration", { enabled: !before.googleRegistrationEnabled }],
      ["set_email_registration", { enabled: !before.emailRegistrationEnabled }]]);
    expect(await dispatch(group)).toMatchObject({ status: "committed", changed: true });
    expect(await dispatch(group, 0, 1)).toMatchObject({ status: "committed", changed: true, version: String(before.version + 2) });
    const repository = new PostgresRegistrationSettingsRepository(pool);
    const current = await repository.read();
    const frozen = await task([["set_google_registration", { enabled: current.googleRegistrationEnabled }]]);
    const changed = await repository.update(owner, owner, { ...current, expectedVersion: current.version, googleRegistrationEnabled: !current.googleRegistrationEnabled });
    await repository.update(owner, owner, { ...current, expectedVersion: changed.version });
    expect(await dispatch(frozen)).toMatchObject({ status: "stale" });
  });

  it("preserves measure overlap, versions, disabled restrictions and canonical lift consequences", async () => {
    const id = await createMeasure(), other = await createMeasure();
    const pending = crypto.randomUUID();
    await webMeasures.submitAppeal({ id: pending, measureId: id, actorId: target, body: "G private appeal body" });
    const compound = await task([["change_measure", { measureId: id, restrictions: ["topics.create"], expiresAt: null, reason: "Changed" }],
      ["lift_measure", { measureId: id, reason: "Lifted" }]]);
    expect(await dispatch(compound)).toMatchObject({ status: "committed", changed: true, version: "2" });
    expect(await dispatch(compound, 0, 1)).toMatchObject({ status: "committed", changed: true, version: "3", appealId: pending, appealOutcome: "moot" });
    expect((await db.query("select status from user_measure_appeals where id=$1", [pending])).rows[0].status).toBe("moot");
    expect((await db.query("select lifted_at from user_measures where id=$1", [other])).rows[0].lifted_at).toBeNull();
  });

  it("rejects measure A→B→A and a new appeal after lift preparation without closing it", async () => {
    const id = await createMeasure();
    const frozen = await task([["change_measure", { measureId: id, restrictions: ["topics.create"], expiresAt: null, reason: "Frozen" }]]);
    await webMeasures.change({ actorId: owner, measureId: id, operationId: crypto.randomUUID(), expectedVersion: 1, restrictions: ["topics.create"], expiresAt: null, reason: "B" });
    await webMeasures.change({ actorId: owner, measureId: id, operationId: crypto.randomUUID(), expectedVersion: 2, restrictions: ["replies.create"], expiresAt: null, reason: "A" });
    expect(await dispatch(frozen)).toMatchObject({ status: "stale" });
    const lift = await task([["lift_measure", { measureId: id, reason: "Before new appeal" }]]);
    const appealId = crypto.randomUUID();
    await webMeasures.submitAppeal({ actorId: target, measureId: id, id: appealId, body: "New appeal" });
    expect(await dispatch(lift)).toMatchObject({ status: "stale" });
    expect((await db.query("select status from user_measure_appeals where id=$1", [appealId])).rows[0].status).toBe("pending");
  });

  it.each(["rejected", "accepted"] as const)("resolves an exact %s measure appeal with native operation identity", async outcome => {
    const id = await createMeasure(), appealId = crypto.randomUUID();
    await webMeasures.submitAppeal({ actorId: target, measureId: id, id: appealId, body: "Appeal" });
    const prepared = await task([["resolve_measure_appeal", { measureId: id, appealId, outcome, explanation: "G private review",
      remedy: outcome === "accepted" ? "lift" : null, restrictions: null, expiresAt: null }]]);
    const receipt = await dispatch(prepared);
    expect(receipt).toMatchObject({ status: "committed", changed: true, appealId, appealOutcome: outcome, version: outcome === "accepted" ? "2" : "1" });
    expect(await dispatch(prepared)).toEqual(receipt);
    expect((await db.query("select count(*)::int n from admin_history where context->>'operationId'=$1", [receipt.commandId])).rows[0].n).toBe(1);
  });

  it("continues an independent bulk target after a stale measure target", async () => {
    const second = "g-independent-" + crypto.randomUUID();
    await db.query('insert into "user"(id,name,email) values($1,$1,$2)', [second, second + "@example.invalid"]);
    const args = { reason: "Bulk measure", restrictions: ["replies.create"], expiresAt: null };
    const prepared = await task([["create_measure", { ...args, userId: target }], ["create_measure", { ...args, userId: second }]], "bulk");
    expect(await readPreparedTask(prepared, grant.id, prepared.taskId)).toEqual(prepared);
    await webMeasures.create({ id: crypto.randomUUID(), actorId: owner, targetUserId: target, ...args });
    expect(await dispatch(prepared, 0, 0)).toMatchObject({ status: "stale" });
    expect(await dispatch(prepared, 1, 0)).toMatchObject({ status: "committed", changed: true });
    const progress = await store.inspectTaskProgress(prepared.taskId, grant);
    expect(progress?.steps.map(step => step.row?.outcome)).toEqual(["stale", "committed"]);
  });

  it("rolls back domain and History when the transactional command-receipt update fails", async () => {
    const id = await createMeasure();
    const prepared = await task([["lift_measure", { measureId: id, reason: "Must roll back" }]]);
    await db.query(`create function g_receipt_failure() returns trigger language plpgsql as $$ begin
      if NEW.outcome='committed' and NEW.tool='lift_measure' then raise exception 'fixture receipt failure'; end if; return NEW; end $$;
      create trigger g_receipt_failure before update on forum_control_request for each row execute function g_receipt_failure()`);
    try {
      expect(await dispatch(prepared)).toMatchObject({ status: "unavailable" });
      expect((await db.query("select lifted_at,version from user_measures where id=$1", [id])).rows[0]).toMatchObject({ lifted_at: null, version: 1 });
      expect((await db.query("select id from admin_history where target_id=$1 and action='measure.lifted'", [id])).rowCount).toBe(0);
    } finally { await db.query("drop trigger g_receipt_failure on forum_control_request; drop function g_receipt_failure()"); }
  });

  it("denies a revoked grant at native commit admission, leaving a proven negative receipt", async () => {
    const prepared = await task([["deactivate_account", { userId: target }]]);
    const row = await store.registerWrite({ version: 1, tool: "deactivate_account", requestId: crypto.randomUUID(),
      arguments: { taskId: prepared.taskId, targetIndex: 0, stepIndex: 0 } }, grant);
    const claimed = await receive(row);
    await db.query("update forum_control_grant set revoked_at=now() where id=$1", [grant.id]);
    expect((await store.completeTopicFlag(claimed, db))?.outcome).toBe("denied");
    expect((await db.query('select deactivated_at from "user" where id=$1', [target])).rows[0].deactivated_at).toBeNull();
  });

  it("deactivates a foreign active account once, preserving its retained event and public content", async () => {
    const prepared = await task([["deactivate_account", { userId: target }]]);
    const receipt = await dispatch(prepared);
    expect(receipt).toMatchObject({ status: "committed", changed: true, target: { kind: "user", id: target } });
    expect(await dispatch(prepared)).toEqual(receipt);
    expect((await db.query("select id from owner_events where correlation_id=$1", [receipt.commandId])).rows.map(r => r.id)).toEqual([receipt.eventId]);
    expect((await db.query('select retain_at_least_until >= ((deactivated_at at time zone \'UTC\')+interval \'1 year\') at time zone \'UTC\' valid from "user" where id=$1', [target])).rows[0].valid).toBe(true);
  });

  it("distinguishes private profile observation time from actual account changes", async () => {
    const scopedUrl = new URL(url!);
    scopedUrl.searchParams.set("options", "-c search_path=" + schema);
    const reads = createCanonicalReads({ connectionString: scopedUrl.href, ownerUserId: owner, cursorSecret: "g-private-profile-fixture" });
    const tool = "read_owner_user_private_profile";
    async function snapshot() {
      const result = await reads.read(tool, { userId: target }, grant);
      if (result.status !== "read-ok" || !isRecord(result.result.projection)) throw new Error("Expected private profile");
      expect(result.result.projection.targetUserId).toBe(target);
      return result.result.projection;
    }
    const first = await snapshot();
    await db.query("select pg_sleep(0.02)");
    const second = await snapshot();
    expect(second.observedAt).not.toBe(first.observedAt);
    expect(canonicalJson(second)).not.toBe(canonicalJson(first));
    expect(sameReadProjection(tool, first, second)).toBe(true);
    expect(sameReadProjection("read_user_profile", first, second)).toBe(false);
    expect(sameReadProjection(tool, first, { ...second, observedAt: null })).toBe(false);
    expect(sameReadProjection(tool, null, second)).toBe(false);

    const sessionId = crypto.randomUUID(), token = crypto.randomUUID();
    await db.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,now()+interval '1 hour',now())", [sessionId, target, token]);
    const withSession = await snapshot();
    expect(withSession.sessionCounts).toMatchObject({ active: "1", expiredRetained: "0" });
    expect(withSession.sessions).toMatchObject([{ id: sessionId, status: "active" }]);
    expect(JSON.stringify(withSession)).not.toContain(token);
    expect(sameReadProjection(tool, second, withSession)).toBe(false);

    await db.query("update session set expires_at=now()-interval '1 second' where id=$1", [sessionId]);
    const expired = await snapshot();
    expect(expired.sessions).toMatchObject([{ id: sessionId, status: "expired-retained" }]);
    expect(expired.sessionCounts).toMatchObject({ active: "0", expiredRetained: "1" });
    expect(sameReadProjection(tool, withSession, expired)).toBe(false);

    await webAuthorization.setUserOverride(owner, target, "forum.topic.pin", "allow");
    const history = await snapshot();
    expect(history.history).not.toEqual(expired.history);
    expect(history.lifecycle).toEqual(expired.lifecycle);
    expect(history.sessions).toEqual(expired.sessions);
    expect(sameReadProjection(tool, expired, history)).toBe(false);

    const receipt = await single("deactivate_account", { userId: target });
    expect(receipt).toMatchObject({ status: "committed", changed: true });
    const deactivated = await snapshot();
    expect(deactivated.lifecycle).toMatchObject({ status: "deactivated", deactivatedAt: receipt.deactivatedAt,
      retainAtLeastUntil: receipt.retainAtLeastUntil });
    expect(sameReadProjection(tool, history, deactivated)).toBe(false);
    await db.query("select pg_sleep(0.02)");
    const retained = await snapshot();
    expect(retained.observedAt).not.toBe(deactivated.observedAt);
    expect(sameReadProjection(tool, deactivated, retained)).toBe(true);
    expect(await reads.read(tool, { userId: target }, { ...grant, userId: target })).toMatchObject({ status: "denied" });
  });
});
