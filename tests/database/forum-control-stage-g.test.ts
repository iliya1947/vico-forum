import { readFile, readdir } from "node:fs/promises";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PostgresOverviewRequests, RequestIdConflict, isTaskProgressObservation, type OverviewRequestRow } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { canonicalJson, isRecord, isReadTransportRequest } from "../../app/forum-control/transport-wire.server";
import { createPreflight } from "../../app/forum-control/preflight.server";
import { sha256Text } from "../../app/localization/fingerprint";
import { readPreparedTask, taskDependenciesConflict, type PreparedManifest, type PreparedStep } from "../../app/forum-control/prepared-task.server";
import { classifyReadFailure, createCanonicalReads, sameReadProjection } from "../../app/forum-control/canonical-reads.server";
import { accountDependencies, accountTarget } from "../../app/forum-control/account-command.server";
import { prepareAccountCommand, type AccountWriteTool } from "../../db/account-command";
import { AuthorizationService } from "../../db/authorization-service";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";
import { PostgresUserMeasuresRepository, UserMeasuresService } from "../../db/user-measures";
import { PostgresRegistrationSettingsRepository } from "../../db/registration-settings";
import { PostgresOwnerAccountLifecycleCommand } from "../../db/owner-account-lifecycle";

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

function planning(planningGrant = grant) {
  const scopedUrl = new URL(url!);
  scopedUrl.searchParams.set("options", "-c search_path=" + schema);
  const reads = createCanonicalReads({ connectionString: scopedUrl.href, ownerUserId: owner, cursorSecret: "g-planning-fixture" });
  const preflight = createPreflight(reads, "g-planning-fixture");
  return async (tool: string, args: Record<string, unknown>) => {
    const row = await store.register({ version: 1, tool, requestId: crypto.randomUUID(), arguments: args }, planningGrant);
    await receive(row);
    const context = await store.readClaimed(row.id);
    if (!context) throw new Error("Claimed planning request missing");
    const outcome = await preflight(context.request, context.grant, store.readArtifact.bind(store));
    const finished = await store.completeOverview(row.id, async () => outcome);
    if (!finished?.finishedAt) throw new Error("Planning result missing");
    await store.recordReceiptPublication(row.id, planningGrant, row.receiptRef, "45");
    const result = await store.readPublished(row.id, planningGrant, row.receiptRef, "45", async () => true);
    if (!result) throw new Error("Published planning result missing");
    if (result.status !== "read-ok") {
      const stored = (await db.query("select artifact_id,artifact from forum_control_request where id=$1", [row.id])).rows[0];
      expect(stored).toEqual({ artifact_id: null, artifact: null });
    }
    return result;
  };
}

describe("Stage G canonical commands and transactional request receipts", () => {
  it("binds task status UUID and observation kind before and after the first command without creating a delivery", async () => {
    const manifest = await task([["create_measure", { userId: target, reason: "R4 observation",
      restrictions: ["replies.create"], expiresAt: null }]]);
    const before = { version: 1 as const, tool: "read_task_status", requestId: crypto.randomUUID(),
      arguments: { taskId: manifest.taskId } };
    const prepared = await store.register(before, grant);
    expect(isTaskProgressObservation(prepared)).toBe(false);
    expect(await store.readTaskObservation(prepared.id, grant)).toBeNull();
    expect(await store.inspectTaskProgress(manifest.taskId, grant)).toBeNull();
    await expect(store.register({ ...before, arguments: { taskId: crypto.randomUUID() } }, grant)).rejects.toBeInstanceOf(RequestIdConflict);

    const receipt = await dispatch(manifest);
    expect(receipt).toMatchObject({ status: "committed", changed: true });
    const replayBefore = await store.register(before, grant);
    expect(replayBefore).toMatchObject({ id: prepared.id, requestRef: prepared.requestRef, digest: prepared.digest });
    expect(isTaskProgressObservation(replayBefore)).toBe(false);

    const request = { ...before, requestId: crypto.randomUUID() };
    const row = await store.register(request, grant);
    expect(isTaskProgressObservation(row)).toBe(true);
    expect(row).toMatchObject({ commandId: null, acceptedAt: null, startedAt: null, finishedAt: null, outcome: null });
    expect(await store.readTaskObservation(row.id, grant)).toEqual(request);
    expect(await store.register(request, grant)).toEqual(row);
    expect(await store.inspect(row.id, grant, true)).toEqual(row);
    await expect(store.register({ ...request, arguments: { taskId: crypto.randomUUID() } }, grant)).rejects.toBeInstanceOf(RequestIdConflict);
    await expect(store.register({ ...request, arguments: { ...request.arguments, cursor: "another-cursor" } }, grant)).rejects.toBeInstanceOf(RequestIdConflict);
    expect(await store.readTaskObservation(row.id, { ...grant, id: crypto.randomUUID() })).toBeNull();
    await db.query("update forum_control_request set created_at=clock_timestamp()-interval '3 seconds' where id=$1", [row.id]);
    const delivery = { deliveryId: crypto.randomUUID(), commentId: "42",
      envelope: { version: 1 as const, kind: "request" as const, requestId: row.id, ref: row.requestRef } };
    expect(await store.accept(delivery)).toBeNull();
    expect(await store.reserveRecovery(row.id, grant, "42", 1)).toBe(false);
    expect(await store.acceptRecovery(delivery)).toBeNull();
    expect(await store.claim(row.id)).toBeNull();
    const progress = await store.inspectTaskProgress(manifest.taskId, grant);
    expect(progress?.steps).toHaveLength(1);
    expect(progress?.steps[0].row).toMatchObject({ commandId: receipt.commandId, id: receipt.requestId, outcome: "committed" });

    await db.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1", [row.id]);
    expect(await store.readTaskObservation(row.id, grant)).toBeNull();
    expect((await store.register(request, grant))).toMatchObject({ id: row.id, expired: true, code: row.code });
    await expect(store.register({ ...request, arguments: { taskId: crypto.randomUUID() } }, grant)).rejects.toBeInstanceOf(RequestIdConflict);
  });

  it("reports implicit default role scope and targeted raw authorization without loading unrelated roles", async () => {
    const scopedUrl = new URL(url!);
    scopedUrl.searchParams.set("options", "-c search_path=" + schema);
    const reads = () => createCanonicalReads({ connectionString: scopedUrl.href, ownerUserId: owner, cursorSecret: "r3-role-fixture" });
    const role = await new PostgresAuthorizationRepository(pool, owner).readRole("builtin-user");
    if (!role) throw new Error("Missing native default role");
    const inspection = await planning()("inspect_replace_role_grants", { roleId: role.id, permissions: role.grants });
    if (inspection.status !== "read-ok") throw new Error("Missing default role inspection");
    const explicit = (await db.query<{ count: number }>("select count(*)::int count from authz_user_roles where role_id=$1", [role.id])).rows[0].count;
    expect(inspection.result.preconditions).toEqual(expect.arrayContaining([
      { name: "explicitAssignmentCount", value: explicit },
      { name: "appliesToImplicitDefaultRoleUsers", value: true },
    ]));
    expect(inspection.result.consequences).toEqual(expect.arrayContaining([expect.stringContaining("without an explicit assignment")]));
    const initial = await reads().read("read_user_authorization", { userId: target }, grant);
    expect(initial).toMatchObject({ status: "read-ok", result: { projection: { userId: target, role: { id: role.id }, explicitAssignment: false } } });
    await db.query(`insert into authz_roles(id,slug,display_name)
      select gen_random_uuid()::text,'r3-unrelated-'||n,'Unrelated role' from generate_series(1,201) n`);
    try {
      const query = vi.spyOn(Client.prototype, "query");
      try {
        const after = await reads().read("read_user_authorization", { userId: target }, grant);
        if (initial.status !== "read-ok" || after.status !== "read-ok") throw new Error("Targeted authorization unavailable");
        expect(after.result.projection).toEqual(initial.result.projection);
        const sql = query.mock.calls.map(call => String(call[0]));
        expect(sql.some(statement => statement.includes("where u.id = $1"))).toBe(true);
        expect(sql.some(statement => statement.includes("select role_id from authz_role_permissions where permission_key=$1"))).toBe(false);
        expect(sql.some(statement => /from authz_roles\s+order by/.test(statement))).toBe(false);
      } finally { query.mockRestore(); }
      await webAuthorization.assignUserRole(owner, target, role.id);
      expect(await reads().read("read_user_authorization", { userId: target }, grant)).toMatchObject({
        status: "read-ok", result: { projection: { userId: target, role: { id: role.id }, explicitAssignment: true } },
      });
    } finally { await db.query("delete from authz_roles where slug like 'r3-unrelated-%'"); }
  });

  it("reports zero and nonzero native History gaps consistently on global, target and sessions-only pages", async () => {
    const scopedUrl = new URL(url!);
    scopedUrl.searchParams.set("options", "-c search_path=" + schema);
    const reads = () => createCanonicalReads({ connectionString: scopedUrl.href, ownerUserId: owner, cursorSecret: "r3-history-fixture" });
    const measureId = await createMeasure();
    const historyArgs = { monitor: "administration.measures" };
    const profileArgs = { userId: target };
    const check = async (count: string) => {
      const coverage = count === "0" ? "complete" : "partial";
      const expected = [{ reason: "moot-terminal-time-unproven", count }];
      for (const tool of ["read_owner_history", "read_owner_event_log"] as const)
        expect(await reads().read(tool, historyArgs, grant)).toMatchObject({ status: "read-ok", result: { coverage, projection: { coverage: expected } } });
      const profile = await reads().read("read_owner_user_private_profile", profileArgs, grant);
      expect(profile).toMatchObject({ status: "read-ok", result: { coverage, projection: { history: { coverage: expected } } } });
      return profile;
    };
    await check("0");
    const appealId = crypto.randomUUID();
    await db.query("insert into user_measure_appeals(id,measure_id,subject_user_id,ordinal,body,status) values($1,$2,$3,1,'Historical gap','moot')",
      [appealId, measureId, target]);
    try {
      await db.query(`insert into session(id,user_id,token,expires_at,updated_at)
        select gen_random_uuid()::text,$1,gen_random_uuid()::text,now()+interval '1 hour',now()
        from generate_series(1,26)`, [target]);
      const first = await check("1");
      if (first.status !== "read-ok" || typeof first.result.nextCursor !== "string") throw new Error("Missing profile continuation");
      const next = await reads().read("read_owner_user_private_profile", { ...profileArgs, cursor: first.result.nextCursor }, grant);
      expect(next).toMatchObject({ status: "read-ok", result: { coverage: "partial",
        projection: { history: { entries: [], coverage: [{ reason: "moot-terminal-time-unproven", count: "1" }] } } } });
    } finally { await db.query("delete from user_measure_appeals where id=$1", [appealId]); }
    await check("0");
  });

  it("prepares one immutable creation-to-role chain before any domain write and resolves only its committed ID", async () => {
    const plan = planning();
    const slug = "g-" + crypto.randomUUID();
    async function inspect(op: AccountWriteTool, args: Record<string, unknown>) {
      const value = await plan("inspect_" + op, args);
      if (value.status !== "read-ok") throw new Error("Inspection missing");
      expect(typeof value.result.inspectionId).toBe("string");
      return String(value.result.inspectionId);
    }
    const createdBy = await inspect("create_custom_role", { slug, displayName: "Planned role" });
    const roleId = { createdBy };
    const rename = await inspect("rename_custom_role", { roleId, displayName: "Final role" });
    const grants = await inspect("replace_role_grants", { roleId, permissions: ["forum.reply.create"] });
    const assignment = await inspect("assign_user_role", { roleId, userId: target });
    const steps = [createdBy, rename, grants, assignment];
    expect((await db.query("select id from authz_roles where slug=$1", [slug])).rowCount).toBe(0);
    expect(await plan("prepare_task", { mode: "single", targets: [{ steps: [rename] }] })).toMatchObject({ status: "conflict", code: "created-target-predecessor-required" });
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [rename, createdBy] }] })).toMatchObject({ status: "conflict" });
    expect(await plan("prepare_task", { mode: "bulk", targets: [{ steps: [createdBy] }, { steps: [rename] }] })).toMatchObject({ status: "conflict" });
    expect(await plan("inspect_lift_measure", { measureId: roleId, reason: "Wrong producer" })).toMatchObject({ status: "denied" });
    expect(await plan("inspect_delete_custom_role", { roleId: { createdBy: crypto.randomUUID() } })).toMatchObject({ status: "denied" });
    const foreign = { ...grant, id: crypto.randomUUID(), sessionId: crypto.randomUUID() };
    await db.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,now()+interval '1 hour',now())",
      [foreign.sessionId, owner, crypto.randomUUID()]);
    await db.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())",
      [foreign.id, owner, foreign.sessionId, foreign.clientId, foreign.issuer, foreign.resource, foreign.repositoryId, foreign.scopes]);
    expect(await planning(foreign)("inspect_delete_custom_role", { roleId })).toMatchObject({ status: "denied" });
    const prepared = await plan("prepare_task", { mode: "compound", targets: [{ steps }] });
    if (prepared.status !== "read-ok") throw new Error("Preparation missing");
    const taskId = String(prepared.result.taskId);
    const saved = await store.readArtifact(taskId, grant);
    const manifest = await readPreparedTask(saved?.artifact, grant.id, taskId);
    if (!manifest) throw new Error("Manifest missing");
    expect(manifest.targets[0].steps[1]).toMatchObject({ args: { roleId }, after: [0], target: { kind: "role-from-receipt", id: createdBy } });
    expect(JSON.stringify(prepared.result)).not.toContain('"name":"facts"');
    expect((await db.query("select id from authz_roles where slug=$1", [slug])).rowCount).toBe(0);
    await expect(dispatch(manifest, 0, 1)).rejects.toMatchObject({ code: "previous-step-pending" });
    const first = await dispatch(manifest);
    expect(first).toMatchObject({ status: "committed", changed: true, target: { kind: "role", id: first.commandId } });
    const actual = String(first.commandId);
    expect(actual).not.toBe(createdBy);
    expect(await dispatch(manifest, 0, 1)).toMatchObject({ status: "committed", target: { kind: "role", id: actual } });
    expect(await dispatch(manifest, 0, 2)).toMatchObject({ status: "committed", target: { kind: "role", id: actual } });
    const assigned = await dispatch(manifest, 0, 3);
    expect(assigned).toMatchObject({ status: "committed", target: { kind: "user", id: target } });
    expect(await dispatch(manifest, 0, 3)).toEqual(assigned);
    const current = await new PostgresAuthorizationRepository(pool, owner).resolveUser(target);
    expect(current.role).toMatchObject({ id: actual, slug, displayName: "Final role" });
    expect(current.grants).toEqual(["forum.reply.create"]);
    expect((await db.query("select action from admin_history where target_id=$1 order by position", [actual])).rows.map(row => row.action))
      .toEqual(["role.created", "role.renamed", "role.grantsChanged"]);
    expect((await db.query("select id from authz_roles where id=$1", [createdBy])).rowCount).toBe(0);

    // An assignment would make its initially unused planned role undeletable.
    const future = await inspect("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Future role" });
    const assignFuture = await inspect("assign_user_role", { userId: target, roleId: { createdBy: future } });
    const deleteFuture = await inspect("delete_custom_role", { roleId: { createdBy: future } });
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [future, assignFuture, deleteFuture] }] }))
      .toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });

    // A second, independently approved creation can be deleted by its result
    // without choosing an existing role from live state.
    const disposable = await inspect("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Disposable" });
    const deletion = await inspect("delete_custom_role", { roleId: { createdBy: disposable } });
    const removal = await plan("prepare_task", { mode: "compound", targets: [{ steps: [disposable, deletion] }] });
    if (removal.status !== "read-ok") throw new Error("Deletion preparation missing");
    const removeId = String(removal.result.taskId);
    const removeManifest = await readPreparedTask((await store.readArtifact(removeId, grant))?.artifact, grant.id, removeId);
    if (!removeManifest) throw new Error("Deletion manifest missing");
    const made = await dispatch(removeManifest);
    expect(await dispatch(removeManifest, 0, 1)).toMatchObject({ status: "committed", target: made.target });
    expect((await db.query("select id from authz_roles where id=$1", [made.commandId])).rowCount).toBe(0);
  });

  it("prepares a new measure and its exact future changes and lift in one task", async () => {
    const plan = planning();
    const creation = await plan("inspect_create_measure", { userId: target, restrictions: ["replies.create"], expiresAt: null, reason: "Planned create" });
    if (creation.status !== "read-ok") throw new Error("Creation inspection missing");
    const createdBy = String(creation.result.inspectionId), measureId = { createdBy };
    const changed = await plan("inspect_change_measure", { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Planned change" });
    const lifted = await plan("inspect_lift_measure", { measureId, reason: "Planned lift" });
    if (changed.status !== "read-ok" || lifted.status !== "read-ok") throw new Error("Dependent inspection missing");
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [createdBy, lifted.result.inspectionId, changed.result.inspectionId] }] }))
      .toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
    const prepared = await plan("prepare_task", { mode: "compound", targets: [{ steps: [createdBy, changed.result.inspectionId, lifted.result.inspectionId] }] });
    if (prepared.status !== "read-ok") throw new Error("Preparation missing");
    const taskId = String(prepared.result.taskId);
    const manifest = await readPreparedTask((await store.readArtifact(taskId, grant))?.artifact, grant.id, taskId);
    if (!manifest) throw new Error("Manifest missing");
    expect(manifest.targets[0].steps.map(step => step.after ?? [])).toEqual([[], [0], [0, 1]]);
    expect((await db.query("select id from user_measures where target_user_id=$1", [target])).rowCount).toBe(0);
    const first = await dispatch(manifest);
    expect(first).toMatchObject({ status: "committed", version: "1", target: { kind: "measure", id: first.commandId } });
    const actual = String(first.commandId);
    expect(await dispatch(manifest, 0, 1)).toMatchObject({ status: "committed", version: "2", target: first.target });
    const final = await dispatch(manifest, 0, 2);
    expect(final).toMatchObject({ status: "committed", version: "3", target: first.target, appealId: null, appealOutcome: null });
    expect(await dispatch(manifest, 0, 2)).toEqual(final);
    expect((await db.query("select version,lifted_at from user_measures where id=$1", [actual])).rows[0])
      .toMatchObject({ version: 3, lifted_at: expect.any(Date) });
    expect((await db.query("select action from admin_history where target_id=$1 order by position", [actual])).rows.map(row => row.action))
      .toEqual(["measure.created", "measure.changed", "measure.lifted"]);
  });

  it("records a terminal causal failure for a createdBy chain and continues an independent goal", async () => {
    const plan = planning();
    async function inspect(op: AccountWriteTool, args: Record<string, unknown>) {
      const result = await plan("inspect_" + op, args);
      if (result.status !== "read-ok") throw new Error("Inspection missing");
      return result.result.inspectionId;
    }
    const createdBy = await inspect("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Disposable causal role" });
    const roleId = { createdBy };
    const deletion = await inspect("delete_custom_role", { roleId });
    const rename = await inspect("rename_custom_role", { roleId, displayName: "Renamed causal role" });
    const grants = await inspect("replace_role_grants", { roleId, permissions: ["forum.reply.create"] });
    const beforeRegistration = await new PostgresRegistrationSettingsRepository(pool).read();
    const independent = await inspect("set_google_registration", { enabled: !beforeRegistration.googleRegistrationEnabled });
    expect(await plan("prepare_task", { mode: "bulk", targets: [
      { steps: [createdBy, deletion, rename, grants] }, { steps: [independent] },
    ] })).toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
    const prepared = await plan("prepare_task", { mode: "bulk", targets: [
      { steps: [createdBy, rename, grants, deletion] }, { steps: [independent] },
    ] });
    if (prepared.status !== "read-ok") throw new Error("Preparation missing");
    const taskId = String(prepared.result.taskId);
    const manifest = await readPreparedTask((await store.readArtifact(taskId, grant))?.artifact, grant.id, taskId);
    if (!manifest) throw new Error("Manifest missing");
    const created = await dispatch(manifest);
    const renamed = await dispatch(manifest, 0, 1);
    expect(created.status).toBe("committed");
    expect(renamed).toMatchObject({ status: "committed", target: created.target });
    // A valid confirmed chain can still lose its causal evidence at runtime.
    const prior = (await db.query("select result from forum_control_request where id=$1", [renamed.requestId])).rows[0].result;
    await db.query("update forum_control_request set result=$2::jsonb where id=$1", [renamed.requestId, JSON.stringify({ ...prior, accountPosition: null })]);
    const failed = await (async () => {
      try { return await dispatch(manifest, 0, 2); }
      finally { await db.query("update forum_control_request set result=$2::jsonb where id=$1", [renamed.requestId, JSON.stringify(prior)]); }
    })();
    expect(failed).toMatchObject({ status: "stale", requestId: expect.any(String), commandId: expect.any(String),
      attemptedTarget: { kind: "role", id: created.commandId } });
    expect(await dispatch(manifest, 0, 2)).toEqual(failed);
    await expect(dispatch(manifest, 0, 3)).rejects.toMatchObject({ status: "skipped", code: "previous-step-failed" });
    expect(await dispatch(manifest, 1, 0)).toMatchObject({ status: "committed", changed: true });
    const progress = await store.inspectTaskProgress(taskId, grant);
    expect(progress?.steps.map(step => [step.targetIndex, step.stepIndex, step.row?.outcome ?? (step.skipped ? "skipped" : "pending")]))
      .toEqual([[0, 0, "committed"], [0, 1, "committed"], [0, 2, "stale"], [0, 3, "skipped"], [1, 0, "committed"]]);
    expect(await dispatch(manifest)).toEqual(created);
    expect(await dispatch(manifest, 0, 1)).toEqual(renamed);
    expect((await db.query("select count(*)::int n from forum_control_request where task_id=$1 and step_index=2 and target_index=0 and replay_of is null and finished_at is not null", [taskId])).rows[0].n).toBe(1);
    expect((await db.query("select action from admin_history where target_id=$1 order by position", [created.commandId])).rows.map(row => row.action))
      .toEqual(["role.created", "role.renamed"]);
  });

  it("rejects a forged creation receipt or intervening web mutation rather than retargeting a dependent step", async () => {
    const plan = planning();
    async function prepareChain() {
      const creation = await plan("inspect_create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Original" });
      if (creation.status !== "read-ok") throw new Error("Creation inspection missing");
      const createdBy = String(creation.result.inspectionId);
      const rename = await plan("inspect_rename_custom_role", { roleId: { createdBy }, displayName: "Should not execute" });
      if (rename.status !== "read-ok") throw new Error("Rename inspection missing");
      const prepared = await plan("prepare_task", { mode: "compound", targets: [{ steps: [createdBy, rename.result.inspectionId] }] });
      if (prepared.status !== "read-ok") throw new Error("Preparation missing");
      const taskId = String(prepared.result.taskId);
      const manifest = await readPreparedTask((await store.readArtifact(taskId, grant))?.artifact, grant.id, taskId);
      if (!manifest) throw new Error("Manifest missing");
      return manifest;
    }
    const original = await prepareChain();
    const forged = structuredClone(original);
    forged.targets[0].steps[1].args.roleId = { createdBy: crypto.randomUUID() };
    forged.digest = await sha256Text(canonicalJson({ version: 1, grantId: grant.id, mode: forged.mode, targets: forged.targets }));
    expect(await readPreparedTask(forged, grant.id, original.taskId)).toBeNull();
    const historyCount = async () => (await db.query("select count(*)::int n from admin_history")).rows[0].n;
    const wrongId = crypto.randomUUID();
    const alterations = [
      { target: { kind: "role", id: wrongId } },
      { target: { kind: "measure", id: wrongId } },
      { commandId: wrongId }, { eventId: wrongId }, { taskId: wrongId },
      { op: "create_measure" }, { target: undefined },
    ];
    for (const alteration of alterations) {
      // Each proven terminal failure owns its coordinate permanently.
      // Use a new independently prepared chain for each tamper variant.
      const manifest = await prepareChain();
      const first = await dispatch(manifest);
      expect(first.status).toBe("committed");
      const prior = (await db.query("select result from forum_control_request where id=$1", [first.requestId])).rows[0].result;
      const before = await historyCount();
      await db.query("update forum_control_request set result=$2::jsonb where id=$1", [first.requestId, JSON.stringify({ ...prior, ...alteration })]);
      try {
        const failure = await dispatch(manifest, 0, 1);
        expect(failure).toMatchObject({ status: "stale", attemptedTarget: { kind: "role", id: first.commandId } });
        expect(failure).not.toHaveProperty("target");
        expect(await dispatch(manifest, 0, 1)).toEqual(failure);
        expect((await db.query("select count(*)::int n from forum_control_request where task_id=$1 and step_index=1 and replay_of is null and finished_at is not null", [manifest.taskId])).rows[0].n).toBe(1);
        expect(await historyCount()).toBe(before);
      } finally {
        await db.query("update forum_control_request set result=$2::jsonb where id=$1", [first.requestId, JSON.stringify(prior)]);
      }
    }
    const manifest = await prepareChain();
    const first = await dispatch(manifest);
    await webAuthorization.renameCustomRole(owner, String(first.commandId), { displayName: "Intervening web change" });
    const webCount = await historyCount();
    expect(await dispatch(manifest, 0, 1)).toMatchObject({ status: "stale" });
    expect(await historyCount()).toBe(webCount);
    expect((await db.query("select display_name from authz_roles where id=$1", [first.commandId])).rows[0].display_name).toBe("Intervening web change");
  }, 60000);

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
    const failure = await dispatch(frozen);
    expect(failure).toMatchObject({ status: "stale", code: "account-command-baseline-changed", attemptedTarget: { kind: "role-slug", id: slug } });
    expect(failure).not.toHaveProperty("target");
    expect(JSON.stringify(failure)).not.toContain("Prepared role");
    const rows = (await db.query("select display_name from authz_roles where slug=$1", [slug])).rows;
    expect(rows).toEqual([{ display_name: "Existing role" }]);
  });

  it("distinguishes missing or assigned authorization targets at inspection from post-preparation stale state", async () => {
    const plan = planning();
    const created = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Vanishing role" });
    const roleId = (created.target as { id: string }).id;
    const inputs: Input[] = [
      ["rename_custom_role", { roleId, displayName: "Never applied" }],
      ["replace_role_grants", { roleId, permissions: ["forum.reply.create"] }],
      ["assign_user_role", { roleId, userId: target }],
    ];
    const frozen: PreparedManifest[] = [];
    for (const input of inputs) frozen.push(await task([input]));
    await webAuthorization.deleteCustomRole(owner, roleId);
    const historyCount = async () => (await db.query("select count(*)::int n from admin_history")).rows[0].n;
    const before = await historyCount();
    for (const [index, [op, args]] of inputs.entries()) {
      expect(await plan("inspect_" + op, args)).toMatchObject({ status: "denied" });
      expect(await dispatch(frozen[index])).toMatchObject({ status: "stale", code: "account-command-baseline-changed" });
    }
    expect(await historyCount()).toBe(before);
    expect((await db.query("select id from authz_roles where id=$1", [roleId])).rowCount).toBe(0);
    expect((await db.query("select role_id from authz_user_roles where user_id=$1", [target])).rowCount).toBe(0);

    const replacement = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Assigned later" });
    const assignedId = (replacement.target as { id: string }).id;
    const deletion = await task([["delete_custom_role", { roleId: assignedId }]]);
    await webAuthorization.assignUserRole(owner, target, assignedId);
    const assignedHistory = await historyCount();
    expect(await plan("inspect_delete_custom_role", { roleId: assignedId })).toMatchObject({ status: "denied" });
    expect(await dispatch(deletion)).toMatchObject({ status: "stale", code: "account-command-baseline-changed" });
    expect(await historyCount()).toBe(assignedHistory);
    expect((await db.query("select id from authz_roles where id=$1", [assignedId])).rowCount).toBe(1);
    expect((await db.query("select role_id from authz_user_roles where user_id=$1", [target])).rows[0].role_id).toBe(assignedId);
  });

  it("rejects canonically invalid account commands before any executable preparation", async () => {
    const plan = planning(), measureId = await createMeasure(), appealId = crypto.randomUUID();
    await webMeasures.submitAppeal({ actorId: target, measureId, id: appealId, body: "Pending appeal" });
    const base = { userId: target, restrictions: ["replies.create"], expiresAt: null, reason: "Reason" };
    const appeal = { measureId, appealId, outcome: "accepted", remedy: "change", explanation: "No actual change",
      restrictions: ["replies.create"], expiresAt: null };
    const invalid: Input[] = [
      ["create_measure", { ...base, userId: " " + target }],
      ["create_measure", { ...base, userId: "界".repeat(683) }],
      ["create_measure", { ...base, expiresAt: "2000-01-01T00:00:00Z" }],
      ["create_measure", { ...base, expiresAt: "2026-02-31T00:00:00Z" }],
      ["rename_custom_role", { roleId: "   ", displayName: "Name" }],
      ["deactivate_account", { userId: target + "\u0001" }],
      ["deactivate_account", { userId: "😀".repeat(101) }],
      ["resolve_measure_appeal", appeal],
    ];
    const historyBefore = (await db.query("select count(*)::int n from admin_history")).rows[0].n;
    for (const [op, args] of invalid) {
      const result = await plan("inspect_" + op, args);
      expect(result).toMatchObject({ status: "conflict" });
      expect(result).not.toHaveProperty("artifact");
      expect(result).not.toHaveProperty("result");
    }
    // The closed wire already rejects NUL; the native preparation also
    // refuses it for direct callers instead of reaching PostgreSQL text.
    const nul = { ...base, reason: "bad\0reason" };
    expect(isReadTransportRequest({ version: 1, tool: "inspect_create_measure", requestId: crypto.randomUUID(), arguments: nul })).toBe(false);
    await expect(prepareAccountCommand(db, owner, owner, "create_measure", nul)).rejects.toThrow();
    const valid = await plan("inspect_resolve_measure_appeal", { ...appeal, restrictions: ["topics.create"] });
    expect(valid.status).toBe("read-ok");
    const sameChange = await plan("inspect_change_measure", { measureId, restrictions: ["replies.create"], expiresAt: null, reason: "Admitted no-op" });
    expect(sameChange.status).toBe("read-ok");
    const first = await plan("inspect_change_measure", { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Same remedy" });
    if (first.status !== "read-ok" || valid.status !== "read-ok" || sameChange.status !== "read-ok") throw new Error("Inspection missing");
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [first.result.inspectionId, valid.result.inspectionId] }] }))
      .toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [sameChange.result.inspectionId, valid.result.inspectionId] }] }))
      .toMatchObject({ status: "read-ok" });
    expect((await db.query("select status from user_measure_appeals where id=$1", [appealId])).rows[0].status).toBe("pending");
    expect((await db.query("select version from user_measures where id=$1", [measureId])).rows[0].version).toBe(1);
    expect((await db.query("select count(*)::int n from admin_history")).rows[0].n).toBe(historyBefore);
  });

  it("keeps pre-deactivation snapshots stale without prohibiting canonical retained-target measure management", async () => {
    const input = { userId: target, restrictions: ["replies.create"], expiresAt: null, reason: "Retained account measure" };
    const frozen = await task([["create_measure", input]]);
    const native = await new PostgresOwnerAccountLifecycleCommand(pool, owner).deactivate({
      actorId: owner, targetId: target, operationId: crypto.randomUUID(),
    });
    expect(native.changed).toBe(true);
    const before = (await db.query("select count(*)::int n from admin_history")).rows[0].n;
    const failure = await dispatch(frozen);
    expect(failure).toMatchObject({ status: "stale", code: "account-command-baseline-changed", attemptedTarget: { kind: "user", id: target } });
    expect(failure).not.toHaveProperty("target");
    expect(JSON.stringify(failure)).not.toContain("Retained account measure");
    expect((await db.query("select count(*)::int n from admin_history")).rows[0].n).toBe(before);
    expect((await db.query("select id from user_measures where target_user_id=$1", [target])).rowCount).toBe(0);
    const plan = planning();
    const fresh = await plan("inspect_create_measure", input);
    if (fresh.status !== "read-ok") throw new Error("Retained-target inspection unavailable");
    expect(fresh.result.preconditions).toEqual(expect.arrayContaining([{ name: "targetActive", value: false }]));
    const saved = await plan("prepare_task", { mode: "single", targets: [{ steps: [fresh.result.inspectionId] }] });
    if (saved.status !== "read-ok") throw new Error("Retained-target task unavailable");
    const taskId = String(saved.result.taskId);
    const manifest = await readPreparedTask((await store.readArtifact(taskId, grant))?.artifact, grant.id, taskId);
    if (!manifest) throw new Error("Retained-target manifest unavailable");
    expect(await dispatch(manifest)).toMatchObject({ status: "committed", changed: true, version: "1" });
    expect(await plan("inspect_deactivate_account", { userId: target })).toMatchObject({ status: "conflict" });
  });

  it("advances only the declared own deactivation into a retained-target measure", async () => {
    const id = await createMeasure();
    const compound = await task([
      ["deactivate_account", { userId: target }],
      ["lift_measure", { measureId: id, reason: "Lift retained measure" }],
    ]);
    expect(compound.targets[0].steps[1].after).toEqual([0]);
    expect(await dispatch(compound)).toMatchObject({ status: "committed", changed: true });
    expect(await dispatch(compound, 0, 1)).toMatchObject({ status: "committed", changed: true, version: "2" });
    expect((await db.query("select lifted_at,version from user_measures where id=$1", [id])).rows[0])
      .toMatchObject({ lifted_at: expect.any(Date), version: 2 });
  });

  it("rejects exhausted version-changing operations at inspection but preserves applicable no-ops and rejected appeals", async () => {
    const plan = planning(), measureId = await createMeasure(), appealId = crypto.randomUUID();
    await webMeasures.submitAppeal({ actorId: target, measureId, id: appealId, body: "Pending appeal" });
    // Boundary fixture: exercising billions of native updates is not needed.
    await db.query("update user_measures set version=2147483646 where id=$1", [measureId]);
    const change = await plan("inspect_change_measure", { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Last change" });
    const lift = await plan("inspect_lift_measure", { measureId, reason: "Last lift" });
    if (change.status !== "read-ok" || lift.status !== "read-ok") throw new Error("Boundary inspection missing");
    expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [change.result.inspectionId, lift.result.inspectionId] }] }))
      .toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
    await db.query("update user_measures set version=2147483647 where id=$1", [measureId]);
    expect(await plan("inspect_change_measure", { measureId, restrictions: ["replies.create"], expiresAt: null, reason: "Exhausted" })).toMatchObject({ status: "conflict" });
    expect(await plan("inspect_lift_measure", { measureId, reason: "Exhausted" })).toMatchObject({ status: "conflict" });
    const appeal = { measureId, appealId, explanation: "Review", restrictions: null, expiresAt: null };
    expect(await plan("inspect_resolve_measure_appeal", { ...appeal, outcome: "accepted", remedy: "lift" })).toMatchObject({ status: "conflict" });
    expect(await plan("inspect_resolve_measure_appeal", { ...appeal, outcome: "rejected", remedy: null })).toMatchObject({ status: "read-ok" });
    const registration = await new PostgresRegistrationSettingsRepository(pool).read();
    await db.query("update forum_registration_settings set version=2147483646 where id=1");
    try {
      const google = await plan("inspect_set_google_registration", { enabled: !registration.googleRegistrationEnabled });
      const email = await plan("inspect_set_email_registration", { enabled: !registration.emailRegistrationEnabled });
      if (google.status !== "read-ok" || email.status !== "read-ok") throw new Error("Boundary inspection missing");
      expect(await plan("prepare_task", { mode: "compound", targets: [{ steps: [google.result.inspectionId, email.result.inspectionId] }] }))
        .toMatchObject({ status: "conflict", code: "incompatible-task-sequence" });
      await db.query("update forum_registration_settings set version=2147483647 where id=1");
      expect(await plan("inspect_set_google_registration", { enabled: !registration.googleRegistrationEnabled })).toMatchObject({ status: "conflict" });
      expect(await plan("inspect_set_email_registration", { enabled: !registration.emailRegistrationEnabled })).toMatchObject({ status: "conflict" });
      expect(await plan("inspect_set_google_registration", { enabled: registration.googleRegistrationEnabled })).toMatchObject({ status: "read-ok" });
      expect(await plan("inspect_set_email_registration", { enabled: registration.emailRegistrationEnabled })).toMatchObject({ status: "read-ok" });
    } finally {
      await db.query("update forum_registration_settings set version=$1 where id=1", [registration.version]);
    }
  });

  it("keeps every account preparation private across inspection, saved receipt and undispatched task pages", async () => {
    const plan = planning(), measureId = await createMeasure(), appealId = crypto.randomUUID();
    await webMeasures.submitAppeal({ actorId: target, measureId, id: appealId, body: "Private appeal body" });
    await webAuthorization.setUserOverride(owner, target, "forum.topic.pin", "allow");
    const created = await single("create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "Public preparation role" });
    const roleId = (created.target as { id: string }).id;
    const inputs: Input[] = [
      ["create_custom_role", { slug: "g-" + crypto.randomUUID(), displayName: "New role" }],
      ["rename_custom_role", { roleId, displayName: "Rename" }],
      ["delete_custom_role", { roleId }],
      ["replace_role_grants", { roleId, permissions: ["forum.reply.create"] }],
      ["assign_user_role", { roleId, userId: target }],
      ["set_user_permission_override", { userId: target, permission: "forum.topic.close", effect: "deny" }],
      ["create_measure", { userId: target, restrictions: ["topics.create"], expiresAt: null, reason: "New measure" }],
      ["change_measure", { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Change" }],
      ["lift_measure", { measureId, reason: "Lift" }],
      ["resolve_measure_appeal", { measureId, appealId, outcome: "rejected", remedy: null, explanation: "Review", restrictions: null, expiresAt: null }],
      ["deactivate_account", { userId: target }],
      ["set_google_registration", { enabled: true }],
      ["set_email_registration", { enabled: false }],
    ];
    for (const [op, args] of inputs) {
      const inspection = await plan("inspect_" + op, args);
      if (inspection.status !== "read-ok") throw new Error("Expected public inspection");
      const value = inspection.result;
      expect(value.op).toBe(op);
      expect(value.preconditions).not.toEqual([]);
      expect(JSON.stringify(value.preconditions)).not.toMatch(/"name":"(?:facts|accountCommand|authorizationPosition|targetAuthorization|updatedAt|issuerFloor)"/);
      expect(value).not.toHaveProperty("dependencies");
      expect(typeof value.inspectionId).toBe("string");
      const saved = await store.readArtifact(String(value.inspectionId), grant);
      expect(saved?.artifact.preconditions).toEqual(expect.arrayContaining([
        { name: "accountCommand", value: true }, { name: "facts", value: expect.any(String) },
      ]));
      if (op === "create_measure" || op === "set_user_permission_override") {
        expect(JSON.stringify(saved?.artifact.preconditions)).toContain("forum.topic.pin");
        expect(JSON.stringify(value.preconditions)).not.toContain("forum.topic.pin");
      }
      const prepared = await plan("prepare_task", { mode: "single", targets: [{ steps: [value.inspectionId] }] });
      if (prepared.status !== "read-ok") throw new Error("Expected public task");
      expect(prepared.result.targets).toEqual([{ targetIndex: 0, steps: [value] }]);
      const internal = await store.readArtifact(String(prepared.result.taskId), grant);
      const manifest = await readPreparedTask(internal?.artifact, grant.id, String(prepared.result.taskId));
      expect(manifest?.targets[0].steps[0].preconditions).toEqual(saved?.artifact.preconditions);
      const status = await plan("read_task_status", { taskId: prepared.result.taskId });
      expect(status).toMatchObject({ status: "read-ok", result: prepared.result });
    }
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
