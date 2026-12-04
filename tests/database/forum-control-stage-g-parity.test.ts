import { readFile, readdir } from "node:fs/promises";
import { Client, Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { ForumService } from "../../db/forum-service";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accountWriteTools, type AccountWriteTool } from "../../db/account-command";
import { AuthorizationService } from "../../db/authorization-service";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";
import { UserMeasuresService, PostgresUserMeasuresRepository } from "../../db/user-measures";
import { PostgresRegistrationSettingsRepository } from "../../db/registration-settings";
import { PostgresOwnerAccountLifecycleCommand } from "../../db/owner-account-lifecycle";
import { PostgresOverviewRequests, type OverviewRequestRow } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { createPreflight } from "../../app/forum-control/preflight.server";
import { createCanonicalReads } from "../../app/forum-control/canonical-reads.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Disposable loopback *_test DB required");
const owner = "parity-owner", subject = "parity-subject";
const config: ForumControlOAuthConfig = { ownerUserId: owner, issuer: "http://localhost/api/auth", clientId: "parity-site",
  resource: "http://localhost/mcp", redirectUri: "http://localhost/callback", repositoryId: "123",
  loginPage: "http://localhost/login", consentPage: "http://localhost/consent" };
const grant: ForumControlGrant = { id: crypto.randomUUID(), userId: owner, sessionId: crypto.randomUUID(),
  clientId: config.clientId, issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId,
  scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
const targetSession = crypto.randomUUID(), ownerToken = crypto.randomUUID(), targetToken = crypto.randomUUID();
const disposableRole = crypto.randomUUID(), reviewMeasure = crypto.randomUUID(), appealId = crypto.randomUUID();
const retainedMeasure = crypto.randomUUID(), retainedAppeal = crypto.randomUUID();

function fixture(schema: "forum_control_g_parity_web" | "forum_control_g_parity_mcp") {
  const scopedUrl = new URL(url!);
  scopedUrl.searchParams.set("options", "-c search_path=" + schema);
  const db = new Client({ connectionString: scopedUrl.href });
  const pool = new Pool({ connectionString: scopedUrl.href });
  return { schema, db, pool, url: scopedUrl.href,
    authorization: new AuthorizationService(new PostgresAuthorizationRepository(pool, owner)),
    measures: new UserMeasuresService(new PostgresUserMeasuresRepository(pool, owner)),
    settings: new PostgresRegistrationSettingsRepository(pool),
    lifecycle: new PostgresOwnerAccountLifecycleCommand(pool, owner) };
}
const web = fixture("forum_control_g_parity_web"), mcp = fixture("forum_control_g_parity_mcp");
const store = new PostgresOverviewRequests(mcp.db, config);
const preflight = createPreflight(createCanonicalReads({ connectionString: mcp.url, ownerUserId: owner,
  cursorSecret: "g-parity-fixture" }), "g-parity-fixture");

beforeAll(async () => {
  const migrations = await Promise.all((await readdir("drizzle")).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort()
    .map(name => readFile("drizzle/" + name, "utf8")));
  for (const side of [web, mcp]) {
    const db = side.db;
    await db.connect();
    await db.query(`drop schema if exists ${side.schema} cascade; create schema ${side.schema}`);
    for (const sql of migrations) await db.query(sql.replaceAll('"public".', '"' + side.schema + '".'));
    for (const id of [owner, subject]) {
      await db.query('insert into "user"(id,name,email,created_at,updated_at) values($1,$1,$2,$3,$3)',
        [id, id + "@example.invalid", "2026-01-01T00:00:00Z"]);
    }
    for (const [id, userId, token] of [[grant.sessionId, owner, ownerToken], [targetSession, subject, targetToken]])
      await db.query("insert into session(id,user_id,token,expires_at,created_at,updated_at) values($1,$2,$3,$4,$5,$5)",
        [id, userId, token, "2099-01-01T00:00:00Z", "2026-01-01T00:00:00Z"]);
    await db.query("insert into forum_online_presence(user_id,last_seen_at) values($1,$2)", [subject, "2026-01-01T00:00:00Z"]);
    await db.query("insert into forum_categories(id,name,sort_position) values('parity-category','Parity category',100)");
    await db.query("insert into forum_sections(id,category_id,name,sort_position) values('parity-section','parity-category','Parity section',100)");
    let clock = Date.parse("2026-01-01T00:00:00Z");
    const forum = new ForumService(new DrizzleForumRepository(drizzle(db), {
      cooldownMs: 5000, now: () => new Date(clock += 5001),
    }, undefined, undefined, owner));
    await forum.createTopicWithInitialPost({
      id: "parity-topic", sectionId: "parity-section", authorId: owner,
      titleRevision: { id: "parity-title", originalContent: "Parity topic", sourceLocale: "en" },
      initialPost: { id: "parity-first", topicId: "parity-topic", authorId: owner,
        bodyRevision: { id: "parity-first-revision", originalContent: "Initial post", sourceLocale: "en" } },
    });
    for (const id of ["parity-reply", "parity-suppressed"]) await forum.createPost({
      id, topicId: "parity-topic", authorId: subject,
      bodyRevision: { id: id + "-revision", originalContent: "Retained reply", sourceLocale: "en" },
    });
    // Seed the same existing valid notification/suppression tuples on both
    // sides, with deterministic IDs/clocks independent of native random IDs.
    // The compared administrative writers below do not touch this fixture.
    await db.query("delete from forum_reply_notifications where topic_id='parity-topic'");
    await db.query("delete from forum_post_notification_suppressions where post_id in ('parity-reply','parity-suppressed')");
    await db.query(`insert into forum_reply_notifications(id,recipient_user_id,actor_user_id,topic_id,post_id,kind,created_at)
      values('parity-notification',$1,$2,'parity-topic','parity-reply','reply',$3)`, [owner, subject, "2026-01-01T00:00:10Z"]);
    await db.query("insert into forum_post_notification_suppressions(recipient_user_id,post_id) values($1,'parity-suppressed')", [owner]);
    // Establish identical native starting states, including an existing
    // appeal and an unassigned role. Neither side uses a fake domain writer.
    await side.authorization.createCustomRole(owner, { slug: "parity-disposable", displayName: "Disposable" }, disposableRole);
    await side.measures.create({ id: reviewMeasure, actorId: owner, targetUserId: subject,
      reason: "Existing measure", restrictions: ["replies.create"], expiresAt: null });
    await side.measures.submitAppeal({ id: appealId, measureId: reviewMeasure, actorId: subject, body: "Existing appeal" });
    await side.measures.create({ id: retainedMeasure, actorId: owner, targetUserId: subject,
      reason: "Retained measure", restrictions: ["replies.create"], expiresAt: null });
    await side.measures.submitAppeal({ id: retainedAppeal, measureId: retainedMeasure, actorId: subject, body: "Retained appeal" });
  }
  await mcp.db.query("insert into oauth_client(id,client_id,redirect_uris,require_pkce) values('parity-client',$1,$2,true)", [config.clientId, [config.redirectUri]]);
  await mcp.db.query("insert into oauth_resource(id,identifier,name) values('parity-resource',$1,'Parity fixture')", [config.resource]);
  await mcp.db.query("insert into oauth_client_resource(id,client_id,resource_id) values('parity-link',$1,$2)", [config.clientId, config.resource]);
  await mcp.db.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())",
    [grant.id, owner, grant.sessionId, grant.clientId, grant.issuer, grant.resource, grant.repositoryId, grant.scopes]);
}, 60_000);
afterAll(async () => {
  for (const side of [web, mcp]) {
    await side.pool.end();
    await side.db.query(`drop schema if exists ${side.schema} cascade`);
    await side.db.end();
  }
}, 30_000);

async function receive(row: OverviewRequestRow) {
  await store.accept({ deliveryId: crypto.randomUUID(), commentId: "42",
    envelope: { version: 1, kind: "request", requestId: row.id, ref: row.requestRef } });
  const claimed = await store.claim(row.id);
  if (!claimed) throw new Error("Claim missing");
  return claimed;
}
async function plan(tool: string, args: Record<string, unknown>) {
  const row = await store.register({ version: 1, tool, arguments: args, requestId: crypto.randomUUID() }, grant);
  await receive(row);
  const context = await store.readClaimed(row.id);
  if (!context) throw new Error("Claimed read missing");
  const result = await preflight(context.request, context.grant, store.readArtifact.bind(store));
  const finished = await store.completeOverview(row.id, async () => result);
  if (!finished?.finishedAt) throw new Error("Preparation incomplete");
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43");
  const published = await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true);
  if (published?.status !== "read-ok") throw new Error("Preparation failed: " + published?.status + "/" + published?.code);
  return published.result;
}
async function prepare(op: AccountWriteTool, args: Record<string, unknown>) {
  const inspection = await plan("inspect_" + op, args);
  const prepared = await plan("prepare_task", { mode: "single", targets: [{ steps: [inspection.inspectionId] }] });
  if (typeof prepared.taskId !== "string") throw new Error("Task identity missing");
  return prepared.taskId;
}
async function dispatch(op: AccountWriteTool, taskId: string) {
  const row = await store.registerWrite({ version: 1, tool: op, requestId: crypto.randomUUID(),
    arguments: { taskId, targetIndex: 0, stepIndex: 0 } }, grant);
  if (!row.finishedAt) await store.completeTopicFlag(await receive(row), mcp.db);
  await store.recordReceiptPublication(row.id, grant, row.receiptRef, "44");
  const receipt = await store.readPublishedWrite(row.id, grant, row.receiptRef, "44");
  if (!receipt) throw new Error("Write receipt missing");
  return receipt;
}

// Full affected domain state, independent of the transport. Only database-
// generated clocks and History/event UUIDs are omitted from cross-schema
// equality. Receipt/event/clock correspondence is checked in each schema.
// Shared synthetic inputs and a single generated command ID keep every
// logical identity, version and fingerprint equal across the two runs.
async function snapshot(db: Client) {
  const rows = async (sql: string) => (await db.query(sql)).rows;
  return {
    roles: await rows("select id,slug,display_name,is_system from authz_roles order by id"),
    grants: await rows("select role_id,permission_key from authz_role_permissions order by role_id,permission_key"),
    assignments: await rows("select user_id,role_id from authz_user_roles order by user_id"),
    overrides: await rows("select user_id,permission_key,effect from authz_user_permission_overrides order by user_id,permission_key"),
    settings: await rows("select id,google_registration_enabled,email_registration_enabled,version from forum_registration_settings order by id"),
    measures: await rows(`select id,target_user_id,issuer_user_id,issuer_authority_floor,create_fingerprint,initial_reason,
      latest_change_reason,expires_at,version,lifted_at is not null as lifted,lifted_by_user_id,lift_reason from user_measures order by id`),
    restrictions: await rows("select * from user_measure_restrictions order by measure_id,restriction_key"),
    appeals: await rows(`select id,measure_id,subject_user_id,ordinal,body,status,reviewer_user_id,
      resolved_at is not null as resolved,reviewer_explanation,remedy from user_measure_appeals order by id`),
    accounts: await rows(`select id,name,email,email_verified,deactivated_at is not null as deactivated,deactivated_by_user_id,
      case when deactivated_at is null then retain_at_least_until is null else
        retain_at_least_until=((deactivated_at at time zone 'UTC')+interval '1 year') at time zone 'UTC' end as retention_valid
      from "user" order by id`),
    sessions: await rows("select id,user_id,expires_at from session order by id"),
    presence: await rows("select user_id,last_seen_at from forum_online_presence order by user_id"),
    topics: await rows("select id,section_id,author_id,current_title_revision_id from forum_topics order by id"),
    posts: await rows("select id,topic_id,author_id,current_revision_id from forum_posts order by id"),
    history: await rows("select position::text,actor_id,actor_label,action,target_type,target_id,target_label,context,reason from admin_history order by admin_history.position"),
    lifecycle: await rows(`select position::text,source,occurrence_key,kind,monitor_key,entity_type,entity_id,actor_user_id,target_user_id,
      correlation_id,payload - 'retainAtLeastUntil' as payload from owner_events order by owner_events.position`),
    notifications: await rows("select * from forum_reply_notifications order by id"),
    notificationSuppressions: await rows("select * from forum_post_notification_suppressions order by recipient_user_id,post_id"),
  };
}

describe("Stage G equal-state native web-command parity", () => {
  it("compares each of the thirteen writes against its standalone web writer, including native History and notification effects", async () => {
    const initial = await snapshot(web.db);
    expect(initial.notifications).toHaveLength(1);
    expect(initial.notificationSuppressions).toHaveLength(1);
    const covered = new Set<AccountWriteTool>();
    async function compare(op: AccountWriteTool, args: Record<string, unknown>, action: string,
      native: (operationId: string) => Promise<unknown>, target: (operationId: string) => { kind: string; id: string },
      version: (after: Awaited<ReturnType<typeof snapshot>>) => string, extra: Record<string, unknown> = {}, changed = true) {
      const before = await snapshot(web.db);
      expect(await snapshot(mcp.db), op + " equal initial state").toEqual(before);
      const taskId = await prepare(op, args);
      expect(await snapshot(mcp.db), op + " read-only preparation").toEqual(before);
      const nativeResult = await native(taskId);
      const result = await dispatch(op, taskId);
      const webAfter = await snapshot(web.db), mcpAfter = await snapshot(mcp.db);
      expect(mcpAfter, op + " equal resulting state").toEqual(webAfter);
      // Text serialization preserves bigint precision; delta ordering uses
      // the underlying numeric column and must preserve the previous prefix.
      for (const [previous, current] of [[before.history, webAfter.history], [before.lifecycle, webAfter.lifecycle]]) {
        expect(current.slice(0, previous.length), op + " preserves previous events").toEqual(previous);
        expect(current.every((event, index) => index === 0 ||
          BigInt(current[index - 1].position) < BigInt(event.position)), op + " numeric event ordering").toBe(true);
      }
      expect(result, op + " exact receipt").toMatchObject({ status: "committed", changed, op,
        taskId, commandId: taskId, target: target(taskId), version: version(webAfter), ...extra });
      expect(webAfter.notifications, op + " native notifications").toEqual(before.notifications);
      expect(webAfter.notificationSuppressions, op + " native notification suppressions").toEqual(before.notificationSuppressions);
      if (!changed) {
        expect(webAfter, op + " no-op preserves domain state").toEqual(before);
        expect(result).not.toHaveProperty("eventId");
      } else if (op === "deactivate_account") {
        expect(webAfter.history).toEqual(before.history);
        expect(webAfter.lifecycle.slice(before.lifecycle.length)).toEqual([expect.objectContaining({
          kind: action, source: "account", entity_id: subject, actor_user_id: owner, target_user_id: subject,
          correlation_id: taskId, payload: { state: "deactivated" },
        })]);
        for (const side of [web, mcp]) {
          const event = (await side.db.query(`select e.id,e.payload,u.deactivated_at,u.retain_at_least_until,
            e.occurred_at=u.deactivated_at as clock_matches
            from owner_events e join "user" u on u.id=e.target_user_id where e.correlation_id=$1`, [taskId])).rows;
          expect(event).toHaveLength(1);
          expect(event[0]).toMatchObject({ clock_matches: true, payload: { state: "deactivated",
            retainAtLeastUntil: event[0].retain_at_least_until.toISOString() } });
          expect(side === mcp ? result : nativeResult).toMatchObject({ changed: true, eventId: event[0].id,
            deactivatedAt: event[0].deactivated_at.toISOString(), retainAtLeastUntil: event[0].retain_at_least_until.toISOString() });
        }
        expect(webAfter.accounts.find(row => row.id === subject)).toMatchObject({ deactivated: true, retention_valid: true, deactivated_by_user_id: owner });
        expect(webAfter.sessions).toEqual(before.sessions);
        expect(webAfter.presence).toEqual([]);
      } else {
        expect(webAfter.lifecycle).toEqual(before.lifecycle);
        const events = webAfter.history.slice(before.history.length);
        expect(events, op + " one native History occurrence").toEqual([expect.objectContaining({ action, actor_id: owner })]);
        const rawEvent = (await mcp.db.query("select id from admin_history where position=$1::bigint", [events[0].position])).rows[0];
        expect(result.eventId).toBe(rawEvent.id);
      }
      expect(await dispatch(op, taskId), op + " immutable replay").toEqual(result);
      expect(await snapshot(mcp.db), op + " replay leaves state unchanged").toEqual(mcpAfter);
      covered.add(op);
      return { result, nativeResult, taskId };
    }
    const roleVersion = (state: Awaited<ReturnType<typeof snapshot>>) => String(state.history.at(-1)?.position);
    const role = (id: string) => ({ kind: "role", id });
    const user = () => ({ kind: "user", id: subject });
    const settings = () => ({ kind: "registration-settings", id: "registration-settings" });
    // In the web create path this ID would be generated by the service.
    // Using the same fresh ID in isolated schemas aligns all later FK and
    // idempotency inputs without suppressing any native transaction effect.
    const created = await compare("create_custom_role", { slug: "parity-new", displayName: "  Role A  " }, "role.created",
      id => web.authorization.createCustomRole(owner, { slug: "parity-new", displayName: "Role A" }, id), role, roleVersion);
    const roleId = created.taskId;
    await compare("rename_custom_role", { roleId: " " + roleId + " ", displayName: " Role B " }, "role.renamed",
      () => web.authorization.renameCustomRole(owner, roleId, { displayName: "Role B" }), () => role(roleId), roleVersion);
    await compare("rename_custom_role", { roleId, displayName: "Role B" }, "role.renamed",
      () => web.authorization.renameCustomRole(owner, roleId, { displayName: "Role B" }), () => role(roleId), roleVersion, {}, false);
    await compare("replace_role_grants", { roleId, permissions: ["forum.reply.create"] }, "role.grantsChanged",
      () => web.authorization.replaceRoleGrants(owner, roleId, ["forum.reply.create"]), () => role(roleId), roleVersion);
    await compare("replace_role_grants", { roleId, permissions: ["forum.reply.create"] }, "role.grantsChanged",
      () => web.authorization.replaceRoleGrants(owner, roleId, ["forum.reply.create"]), () => role(roleId), roleVersion, {}, false);
    await compare("assign_user_role", { userId: " " + subject + " ", roleId }, "user.roleAssigned",
      () => web.authorization.assignUserRole(owner, subject, roleId), user, roleVersion);
    await compare("assign_user_role", { userId: subject, roleId }, "user.roleAssigned",
      () => web.authorization.assignUserRole(owner, subject, roleId), user, roleVersion, {}, false);
    await compare("set_user_permission_override", { userId: subject, permission: "forum.topic.pin", effect: "allow" }, "user.overrideChanged",
      () => web.authorization.setUserOverride(owner, subject, "forum.topic.pin", "allow"), user, roleVersion);
    await compare("set_user_permission_override", { userId: subject, permission: "forum.topic.pin", effect: "allow" }, "user.overrideChanged",
      () => web.authorization.setUserOverride(owner, subject, "forum.topic.pin", "allow"), user, roleVersion, {}, false);
    await compare("delete_custom_role", { roleId: disposableRole }, "role.deleted",
      () => web.authorization.deleteCustomRole(owner, disposableRole), () => role(disposableRole), roleVersion);

    const firstSettings = await web.settings.read();
    expect(firstSettings.googleRegistrationEnabled).toBe(true);
    expect(firstSettings.emailRegistrationEnabled).toBe(true);
    const google = await compare("set_google_registration", { enabled: false }, "settings.registrationChanged",
      () => web.settings.update(owner, owner, { expectedVersion: firstSettings.version, googleRegistrationEnabled: false, emailRegistrationEnabled: true }),
      settings, state => String(state.settings[0].version));
    expect(google.nativeResult).toMatchObject({ googleRegistrationEnabled: false, emailRegistrationEnabled: true, version: firstSettings.version + 1 });
    const email = await compare("set_email_registration", { enabled: false }, "settings.registrationChanged",
      () => web.settings.update(owner, owner, { expectedVersion: firstSettings.version + 1, googleRegistrationEnabled: false, emailRegistrationEnabled: false }),
      settings, state => String(state.settings[0].version));
    expect(email.nativeResult).toMatchObject({ googleRegistrationEnabled: false, emailRegistrationEnabled: false, version: firstSettings.version + 2 });
    for (const op of ["set_google_registration", "set_email_registration"] as const) await compare(op, { enabled: false }, "settings.registrationChanged",
      () => web.settings.update(owner, owner, { expectedVersion: firstSettings.version + 2, googleRegistrationEnabled: false, emailRegistrationEnabled: false }),
      settings, state => String(state.settings[0].version), {}, false);

    const input = { userId: subject, restrictions: ["replies.create"], expiresAt: null, reason: "Create" };
    const made = await compare("create_measure", input, "measure.created",
      id => web.measures.create({ id, actorId: owner, targetUserId: subject, restrictions: input.restrictions, expiresAt: null, reason: input.reason }),
      id => ({ kind: "measure", id }), () => "1");
    const measureId = made.taskId, measure = () => ({ kind: "measure", id: measureId });
    expect(made.nativeResult).toEqual({ id: measureId, version: 1 });
    const change = { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Change" };
    const changed = await compare("change_measure", change, "measure.changed",
      operationId => web.measures.change({ ...change, actorId: owner, operationId, expectedVersion: 1 }),
      measure, () => "2");
    expect(changed.nativeResult).toEqual({ id: measureId, version: 2, changed: true });
    const same = await compare("change_measure", change, "measure.changed",
      operationId => web.measures.change({ ...change, actorId: owner, operationId, expectedVersion: 2 }),
      measure, () => "2", {}, false);
    expect(same.nativeResult).toEqual({ id: measureId, version: 2, changed: false });
    const lifted = await compare("lift_measure", { measureId, reason: "Lift" }, "measure.lifted",
      operationId => web.measures.lift({ measureId, reason: "Lift", actorId: owner, operationId, expectedVersion: 2 }),
      measure, () => "3", { appealId: null, appealOutcome: null });
    expect(lifted.nativeResult).toEqual({ id: measureId, version: 3, changed: true });
    const review = { measureId: reviewMeasure, appealId, outcome: "accepted", remedy: "change", explanation: "Review",
      restrictions: ["topics.create"], expiresAt: null };
    const reviewed = await compare("resolve_measure_appeal", review, "measure.appealResolved",
      operationId => web.measures.resolveAppeal({ ...review, actorId: owner, operationId, expectedVersion: 1 }),
      () => ({ kind: "measure-appeal", id: appealId }), () => "2", { appealId, appealOutcome: "accepted" });
    expect(reviewed.nativeResult).toEqual({ appealId, measureId: reviewMeasure, outcome: "accepted", remedy: "change", version: 2 });

    await compare("deactivate_account", { userId: subject }, "account.deactivated",
      operationId => web.lifecycle.deactivate({ actorId: owner, targetId: subject, operationId }), user, () => "1");
    // Deactivation does not authorize the retained subject to act, but the
    // existing web AP-10 manager can still administer retained measures.
    const retained = await compare("create_measure", input, "measure.created",
      id => web.measures.create({ id, actorId: owner, targetUserId: subject, restrictions: input.restrictions, expiresAt: null, reason: input.reason }),
      id => ({ kind: "measure", id }), () => "1");
    const retainedId = retained.taskId;
    const retainedChange = { ...change, measureId: retainedId };
    await compare("change_measure", retainedChange, "measure.changed",
      operationId => web.measures.change({ ...retainedChange, actorId: owner, operationId, expectedVersion: 1 }),
      () => ({ kind: "measure", id: retainedId }), () => "2");
    await compare("lift_measure", { measureId: retainedId, reason: "Lift" }, "measure.lifted",
      operationId => web.measures.lift({ measureId: retainedId, reason: "Lift", actorId: owner, operationId, expectedVersion: 2 }),
      () => ({ kind: "measure", id: retainedId }), () => "3", { appealId: null, appealOutcome: null });
    const retainedReview = { measureId: retainedMeasure, appealId: retainedAppeal, outcome: "rejected",
      remedy: null, explanation: "Retained review", restrictions: null, expiresAt: null };
    await compare("resolve_measure_appeal", retainedReview, "measure.appealResolved",
      operationId => web.measures.resolveAppeal({ ...retainedReview, actorId: owner, operationId, expectedVersion: 1 }),
      () => ({ kind: "measure-appeal", id: retainedAppeal }), () => "1", { appealId: retainedAppeal, appealOutcome: "rejected" });
    expect([...covered].sort()).toEqual([...accountWriteTools].sort());
  }, 120_000);
});
