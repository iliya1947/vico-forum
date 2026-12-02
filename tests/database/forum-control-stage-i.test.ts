import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { ForumService } from "../../db/forum-service";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PostgresOverviewRequests } from "../../app/forum-control/request-store.server";
import type { ForumControlOAuthConfig } from "../../app/forum-control/oauth-provider.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { debitControlBudget } from "../../app/forum-control/budget.server";
import { createCanonicalReads } from "../../app/forum-control/canonical-reads.server";
import { createPreflight } from "../../app/forum-control/preflight.server";
import { readPreparedTask, type PreparedStep } from "../../app/forum-control/prepared-task.server";
import { selectPreparedTopicFlag } from "../../app/forum-control/pin-command.server";
import { readArtifactByteLimit, readResultByteLimit } from "../../app/forum-control/read-result-limits";
import type { ReadTransportRequest } from "../../app/forum-control/transport-wire.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test")) throw new Error("Disposable loopback *_test DB required");
const schema = "forum_control_stage_i", options = "-c search_path=" + schema;
const db = new Client({ connectionString: url, options }), other = new Client({ connectionString: url, options });
const config: ForumControlOAuthConfig = { ownerUserId: "i-owner", issuer: "http://localhost/api/auth", clientId: "i-site", resource: "http://localhost/mcp", redirectUri: "http://localhost/callback", repositoryId: "123", loginPage: "http://localhost/login", consentPage: "http://localhost/consent" };
const store = new PostgresOverviewRequests(db, config), rival = new PostgresOverviewRequests(other, config);
let grant: ForumControlGrant;
beforeAll(async () => {
  await db.connect(); await other.connect();
  await db.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
  for (const file of (await readdir("drizzle")).filter(f => /^\d{4}_.+\.sql$/.test(f)).sort()) await db.query((await readFile("drizzle/" + file, "utf8")).replaceAll('"public".', '"' + schema + '".'));
  await db.query('insert into "user"(id,name,email) values($1,$1,$2)', [config.ownerUserId, "i-owner@example.invalid"]);
  await db.query("insert into oauth_client(id,client_id,redirect_uris,require_pkce) values('i-client',$1,$2,true)", [config.clientId, [config.redirectUri]]);
  await db.query("insert into oauth_resource(id,identifier,name) values('i-resource',$1,'I')", [config.resource]);
  await db.query("insert into oauth_client_resource(id,client_id,resource_id) values('i-link',$1,$2)", [config.clientId, config.resource]);
}, 60000);
beforeEach(async () => {
  const sessionId = crypto.randomUUID();
  await db.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,now()+interval '1 hour',now())", [sessionId, config.ownerUserId, crypto.randomUUID()]);
  grant = { id: crypto.randomUUID(), userId: config.ownerUserId, sessionId, clientId: config.clientId, issuer: config.issuer, resource: config.resource, repositoryId: config.repositoryId, scopes: [forumControlScopes.read, forumControlScopes.write], revokedAt: null };
  await db.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())", [grant.id, grant.userId, sessionId, grant.clientId, grant.issuer, grant.resource, grant.repositoryId, grant.scopes]);
  await db.query("delete from forum_control_budget");
});
afterAll(async () => { await other.end(); await db.query(`drop schema if exists ${schema} cascade`); await db.end(); });
async function registered() {
  const row = await store.register({ version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} }, grant);
  // Advance only the disposable delivery age, preserving its TTL.
  await db.query("update forum_control_request set created_at=created_at-interval '3 seconds' where id=$1", [row.id]);
  return row;
}
const delivery = (row: Awaited<ReturnType<typeof registered>>, commentId = "42") => ({ deliveryId: crypto.randomUUID(), commentId, envelope: { version: 1 as const, kind: "request" as const, requestId: row.id, ref: row.requestRef } });
describe("Final M-06 retained read size boundaries", () => {
  async function claimed(tool: string, args: Record<string, unknown>) {
    const request: ReadTransportRequest = { version: 1, tool, arguments: args, requestId: crypto.randomUUID() };
    const row = await store.register(request, grant);
    expect(await store.accept(delivery(row))).not.toBeNull();
    expect(await store.claim(row.id)).not.toBeNull();
    const context = await store.readClaimed(row.id);
    if (!context) throw new Error("Missing claimed read");
    return { request, row, context };
  }

  it("finishes a real independent bulk preparation at the aggregate artifact limit and rejects just above it", async () => {
    // All sources are real canonical native topic reads in this disposable
    // schema. No domain operation is dispatched by any of these preparations.
    const scoped = new URL(url!);
    scoped.searchParams.set("options", options);
    const reads = createCanonicalReads({ connectionString: scoped.href, ownerUserId: config.ownerUserId, cursorSecret: "m06-fixture" });
    const prepare = createPreflight(reads, "m06-fixture");
    const forum = new ForumService(new DrizzleForumRepository(drizzle(db), { cooldownMs: 0, now: () => new Date() }, undefined, undefined, config.ownerUserId));
    await db.query("insert into forum_categories(id,name,sort_position) values('m06-category','M06 category',100)");
    await db.query("insert into forum_sections(id,category_id,name,sort_position) values('m06-section','m06-category','M06 section',100)");
    const seed = async (topicId: string, titleRevisionId: string) => {
      await forum.createTopicWithInitialPost({ id: topicId, sectionId: "m06-section", authorId: config.ownerUserId,
        titleRevision: { id: titleRevisionId, originalContent: "M06 topic", sourceLocale: "en" },
        initialPost: { id: crypto.randomUUID(), topicId, authorId: config.ownerUserId,
          bodyRevision: { id: crypto.randomUUID(), originalContent: "M06 body", sourceLocale: "en" } } });
    };
    const inspect = async (topicId: string): Promise<PreparedStep> => {
      const { row, context } = await claimed("inspect_pin_topic", { topicId });
      const outcome = await prepare(context.request, context.grant, store.readArtifact.bind(store));
      if (outcome.status !== "read-ok" || !outcome.artifact) throw new Error("Native M06 inspection failed");
      expect((await store.completeOverview(row.id, async () => outcome))?.outcome).toBe("read-ok");
      expect((await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43"))?.receiptCommentId).toBe("43");
      return outcome.artifact.data as unknown as PreparedStep;
    };

    // Derive the exact aggregate boundary from a real inspection, not an
    // estimate of a step count or an artificial oversized JSON blob.
    const templateTopic = "m06-template-topic", templateTitle = "m06-template-title";
    await seed(templateTopic, templateTitle);
    const template = JSON.stringify(await inspect(templateTopic));
    const suffix = (i: number) => String(i).padStart(2, "0");
    const topic = (i: number, padding: number) => "m06-topic-" + suffix(i) + "x".repeat(padding);
    const title = (i: number, extra: number) => "m06-title-" + suffix(i) + "y".repeat(extra);
    const count = 40;
    const predictedBytes = (padding: number, extra: number) => Buffer.byteLength(JSON.stringify({
      taskId: crypto.randomUUID(), digest: "0".repeat(64), mode: "bulk",
      targets: Array.from({ length: count }, (_, i) => ({ targetIndex: i, steps: [
        JSON.parse(template.replaceAll(templateTopic, topic(i, padding)).replaceAll(templateTitle, title(i, i === count - 1 ? extra : 0))),
      ] })),
    }), "utf8");
    const base = predictedBytes(0, 0);
    const increment = predictedBytes(1, 0) - base;
    expect(increment).toBeGreaterThan(0);
    const padding = Math.floor((readArtifactByteLimit - base) / increment) - 1;
    const extra = readArtifactByteLimit - predictedBytes(padding, 0);
    expect(padding).toBeGreaterThan(0);
    expect(topic(0, padding).length).toBeLessThanOrEqual(2048);
    expect(extra).toBeGreaterThan(1);
    const common: PreparedStep[] = [];
    for (let i = 0; i < count - 1; i++) {
      await seed(topic(i, padding), title(i, 0));
      common.push(await inspect(topic(i, padding)));
    }
    const variants: { bytes: number; steps: PreparedStep[] }[] = [];
    for (const [index, delta] of [-1, 0, 1].entries()) {
      const i = count - 1 + index;
      await seed(topic(i, padding), title(i, extra + delta));
      variants.push({ bytes: readArtifactByteLimit + delta, steps: [...common, await inspect(topic(i, padding))] });
    }
    const domainState = async () => (await db.query(`select
      (select count(*)::text from forum_topics) as topics,
      (select count(*)::text from forum_posts) as posts,
      (select count(*)::text from forum_topic_pins) as pins,
      (select count(*)::text from admin_history) as history,
      (select count(*)::text from forum_control_request where command_id is not null) as commands`)).rows[0];
    const before = await domainState();

    for (const { bytes, steps } of variants) {
      const { request, row, context } = await claimed("prepare_task", {
        mode: "bulk", targets: steps.map(step => ({ steps: [step.inspectionId] })),
      });
      const outcome = await prepare(context.request, context.grant, store.readArtifact.bind(store));
      if (outcome.status !== "read-ok" || !outcome.artifact) throw new Error("Expected valid native bulk before persistence size check");
      const artifact = outcome.artifact;
      expect(Buffer.byteLength(JSON.stringify(artifact.data), "utf8")).toBe(bytes);
      expect(Buffer.byteLength(JSON.stringify(outcome.result), "utf8")).toBeLessThan(readResultByteLimit);
      const manifest = await readPreparedTask(artifact.data, grant.id, artifact.id);
      if (!manifest) throw new Error("Invalid bulk manifest");
      expect(manifest.targets).toHaveLength(count);
      for (const [targetIndex, step] of steps.entries()) {
        expect(selectPreparedTopicFlag(manifest, { taskId: artifact.id, targetIndex, stepIndex: 0 }, "pin_topic"))
          .toMatchObject({ topicId: step.args.topicId, isPinned: false });
      }

      const accepted = bytes <= readArtifactByteLimit;
      const done = await store.completeOverview(row.id, async () => outcome);
      expect(done?.finishedAt).toBeInstanceOf(Date);
      expect(done?.outcome).toBe(accepted ? "read-ok" : "conflict");
      expect(done?.code).toBe(accepted ? "prepared" : "artifact-too-large");
      expect(await store.claim(row.id)).toBeNull();
      expect(await store.completeOverview(row.id, async () => { throw new Error("Must not prepare again"); })).toBeNull();
      expect((await store.register(request, grant)).finishedAt).toEqual(done?.finishedAt);
      expect((await rival.inspect(row.id, grant))?.outcome).toBe(done?.outcome);
      expect(await store.readArtifact(artifact.id, grant)).toBeNull(); // not published yet
      expect((await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43"))?.receiptCommentId).toBe("43");
      const published = accepted
        ? { status: "read-ok", code: "prepared", result: outcome.result }
        : { status: "conflict", code: "artifact-too-large" };
      expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toEqual(published);
      expect(await rival.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toEqual(published);
      if (accepted) {
        expect(await store.readArtifact(artifact.id, grant)).toEqual({ tool: "prepare_task", artifact: artifact.data });
      } else {
        expect(await store.readArtifact(artifact.id, grant)).toBeNull();
        const raw = (await db.query("select result,artifact,artifact_id,artifact_expires_at from forum_control_request where id=$1", [row.id])).rows[0];
        expect(raw).toEqual({ result: null, artifact: null, artifact_id: null, artifact_expires_at: null });
        await expect(store.registerWrite({ version: 1, tool: "pin_topic", requestId: crypto.randomUUID(),
          arguments: { taskId: artifact.id, targetIndex: 0, stepIndex: 0 } }, grant)).rejects.toMatchObject({
          status: "denied", code: "prepared-task-unavailable",
        });
        await db.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1", [row.id]);
        expect(await store.inspect(row.id, grant)).toMatchObject({ expired: true, outcome: "conflict", finishedAt: done?.finishedAt });
        expect(await store.claim(row.id)).toBeNull();
      }
      expect(await domainState()).toEqual(before);
    }
  }, 180000);

  it("terminally rejects a known oversized read result without treating UTF-16 length as bytes", async () => {
    for (const delta of [-1, 0, 1]) {
      const { row, request } = await claimed("read_admin_overview", {});
      const bytes = readResultByteLimit + delta;
      const overhead = Buffer.byteLength(JSON.stringify({ marker: "" }), "utf8");
      const count = Math.floor((bytes - overhead) / 4);
      const result = { marker: "😀".repeat(count) + "x".repeat(bytes - overhead - count * 4) };
      expect(Buffer.byteLength(JSON.stringify(result), "utf8")).toBe(bytes);
      const done = await store.completeOverview(row.id, async () => ({ status: "read-ok", result }));
      expect(done?.finishedAt).toBeInstanceOf(Date);
      expect(done?.outcome).toBe(delta > 0 ? "conflict" : "read-ok");
      expect((await store.register(request, grant)).finishedAt).toEqual(done?.finishedAt);
      expect(await store.completeOverview(row.id, async () => { throw new Error("Must not repeat read"); })).toBeNull();
      expect((await store.recordReceiptPublication(row.id, grant, row.receiptRef, "43"))?.receiptCommentId).toBe("43");
      const expected = delta > 0 ? { status: "conflict", code: "result-too-large" } : { status: "read-ok", result };
      expect(await store.readPublished(row.id, grant, row.receiptRef, "43", async () => true)).toEqual(expected);
      if (delta > 0) expect((await db.query("select result from forum_control_request where id=$1", [row.id])).rows[0]?.result).toBeNull();
    }
  });
});

describe("Stage I durable account ceilings and one-shot recovery", () => {
  it("serializes competing debits at the exact cap across connections and rebinding", async () => {
    const calls = await Promise.all(Array.from({ length: 20 }, (_, i) => debitControlBudget(i % 2 ? db : other, "request", 7)));
    expect(calls.filter(Boolean)).toHaveLength(7);
    expect(await debitControlBudget(db, "request", 7)).toBe(false);
    expect((await db.query("select requests,recoveries from forum_control_budget")).rows).toEqual([{ requests: 7, recoveries: 0 }]);
    expect(await debitControlBudget(other, "recovery", 1)).toBe(true);
    expect(await debitControlBudget(db, "recovery", 1)).toBe(false);
    expect(await debitControlBudget(db, "request", 0)).toBe(false);
  });
  it("uses PostgreSQL grace time even when the Worker wall clock is ahead or behind", async () => {
    const fresh = await store.register({ version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} }, grant);
    const workerNow = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(workerNow + 86400000);
    try {
      expect(await store.reserveRecovery(fresh.id, grant, "42", 2)).toBe(false);
      await db.query("update forum_control_request set created_at=clock_timestamp()-interval '3 seconds' where id=$1", [fresh.id]);
      clock.mockReturnValue(workerNow - 86400000);
      expect(await store.reserveRecovery(fresh.id, grant, "42", 2)).toBe(true);
    } finally { clock.mockRestore(); }
  });
  it("does not hand a reserved started-but-unfinished request to another claimant", async () => {
    const row = await registered();
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(true);
    await store.accept(delivery(row));
    expect(await store.claim(row.id)).not.toBeNull();
    const state = await store.inspect(row.id, grant);
    expect(state?.startedAt).not.toBeNull(); expect(state?.finishedAt).toBeNull();
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(false);
    expect(await rival.acceptRecovery(delivery(row))).toBeNull();
    expect(await rival.claim(row.id)).toBeNull();
    expect((await db.query("select recoveries from forum_control_budget")).rows).toEqual([{ recoveries: 1 }]);
  });
  it("rechecks revocation and expiry after reservation, without accepting or claiming the callback", async () => {
    for (const reason of ["revoke", "expire"] as const) {
      const row = await registered();
      expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(true);
      if (reason === "revoke") await db.query("update forum_control_grant set revoked_at=now() where id=$1", [grant.id]);
      else await db.query("update forum_control_request set expires_at=now()-interval '1 second' where id=$1", [row.id]);
      try {
        if (reason === "revoke") {
          await expect(rival.acceptRecovery(delivery(row))).rejects.toThrow();
          await expect(rival.claim(row.id)).rejects.toThrow();
        } else {
          expect(await rival.acceptRecovery(delivery(row))).toBeNull();
          expect(await rival.claim(row.id)).toBeNull();
        }
        const state = (await db.query("select accepted_at,started_at,finished_at,recovery_reserved_at from forum_control_request where id=$1", [row.id])).rows[0];
        expect(state).toMatchObject({ accepted_at: null, started_at: null, finished_at: null });
        expect(state.recovery_reserved_at).not.toBeNull();
      } finally { await db.query("update forum_control_grant set revoked_at=null where id=$1", [grant.id]); }
    }
    expect((await db.query("select recoveries from forum_control_budget")).rows).toEqual([{ recoveries: 2 }]);
  });
  it("reserves once before dispatch, retains a lost ACK charge, and rejects an unreserved or mismatched message", async () => {
    const row = await registered();
    expect(await store.acceptRecovery(delivery(row))).toBeNull();
    expect(await store.reserveRecovery(row.id, grant, "42", 1)).toBe(true);
    expect(await rival.reserveRecovery(row.id, grant, "42", 1)).toBe(false);
    expect(await store.acceptRecovery(delivery(row, "43"))).toBeNull();
    expect(await store.acceptRecovery({ ...delivery(row), envelope: { ...delivery(row).envelope, ref: crypto.randomUUID() } })).toBeNull();
    expect(await store.acceptRecovery(delivery(row))).not.toBeNull();
    const second = await registered(); expect(await store.reserveRecovery(second.id, grant, "44", 1)).toBe(false);
  });
  it("shares the original claim with the webhook, including an accepted row whose wake was lost", async () => {
    const row = await registered(); await store.accept(delivery(row));
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(true);
    const accepted = await store.acceptRecovery(delivery(row)); expect(accepted?.acceptedAt).not.toBeNull();
    const claims = await Promise.all([store.claim(row.id), rival.claim(row.id)]);
    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(false);
    expect(await store.acceptRecovery(delivery(row))).toBeNull();
  });
  it("denies revoked, expired, foreign-grant and too-early reservations without charging", async () => {
    const early = await store.register({ version: 1, tool: "read_admin_overview", requestId: crypto.randomUUID(), arguments: {} }, grant);
    expect(await store.reserveRecovery(early.id, grant, "42", 2)).toBe(false);
    const row = await registered();
    expect(await store.reserveRecovery(row.id, { ...grant, id: crypto.randomUUID() }, "42", 2)).toBe(false);
    await db.query("update forum_control_grant set revoked_at=now() where id=$1", [grant.id]);
    await expect(store.reserveRecovery(row.id, grant, "42", 2)).rejects.toThrow();
    await db.query("update forum_control_grant set revoked_at=null where id=$1", [grant.id]);
    await db.query("update forum_control_request set expires_at=now()-interval '1 second' where id=$1", [row.id]);
    expect(await store.reserveRecovery(row.id, grant, "42", 2)).toBe(false);
    const started = await registered();
    await store.accept(delivery(started));
    expect(await store.claim(started.id)).not.toBeNull();
    expect((await store.inspect(started.id, grant))?.finishedAt).toBeNull();
    expect(await store.reserveRecovery(started.id, grant, "42", 2)).toBe(false);
    expect((await db.query("select * from forum_control_budget")).rowCount).toBe(0);
  });
});
