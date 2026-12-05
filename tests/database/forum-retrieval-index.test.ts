import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client, Pool, type PoolClient } from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { ForumService } from "../../db/forum-service";
import { ForumRetrievalIndex, RETRIEVAL_MAX_ATTEMPTS, createForumFixtureSemanticLookup, readForumRetrievalSnapshot } from "../../db/forum-retrieval-index";
import { ForumRetrievalService } from "../../db/forum-retrieval";
import { buildRetrievalIndexDocument, RetrievalFixtureRetryableError, type RetrievalInputPart } from "../../db/forum-retrieval-document";
import { readPublicRetrievalSources } from "../../db/forum-retrieval-source";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { createRowLockGate, settledResult } from "./pg-row-lock-test-tools";
import { RouterContextProvider } from "react-router";
import { authSessionContext, type AuthSession } from "../../app/auth/request-context";
import { authorizationContext, authorizationOwnerContext } from "../../app/authorization/request-context";
import { localeContext } from "../../app/localization/request-context";
import { forumReaderContext, forumRetrievalContext, forumRetrievalAdmissionContext, forumRetrievalSessionFreshnessContext, forumRetrievalFreshAuthorizationContext, forumOutputBoundaryContext } from "../../app/forum/request-context";
import { createHyperdriveForumOutputBoundary } from "../../db/forum-output-snapshot";
import { userMeasureContext, type UserMeasureCapability } from "../../app/measures/request-context";
import { createHyperdriveConsultantAdmission, createHyperdriveConsultantSessionFreshness } from "../../db/hyperdrive-consultant-admission";
import { createHyperdriveAuthorization } from "../../db/hyperdrive-authorization";
import { createFreshForumAuthorization, withForumAdministrativeRestrictions } from "../../db/user-measure-admin-forum";
import { PostgresUserMeasureReader } from "../../db/user-measure-read";
import { consultantDependenciesContext, createConsultantDependencies } from "../../app/consultant/dependencies.server";
import { consultantSessionBinding } from "../../app/consultant/identity.server";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER, type ConsultantRequest } from "../../app/consultant/contract";
import { HELP_RETRIEVAL_BINDING_FIELD, HELP_RETRIEVAL_REQUEST_FIELD } from "../../app/forum/retrieval-contract";
import { action as searchRelated } from "../../app/routes/search-related";
import { action as consultantAction } from "../../app/routes/consultant";
import { helpSolutionsCategoryAction } from "../../app/forum/actions.server";
import { WorkersAiAdmissionStore } from "../../db/workers-ai-admission";
import { WorkersAiProvider } from "../../app/consultant/workers-ai.server";
import { consultantProviderContext } from "../../app/consultant/provider-context.server";
import type { UserAiPolicy } from "../../app/consultant/provider-policy.server";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Disposable loopback *_test PostgreSQL is required");
const schema = "forum_retrieval_index_test";
const options = "-c search_path=" + schema;
const client = new Client({ connectionString: url, options });
const applicationName = "forum-retrieval-index-fixture";
const pool = new Pool({ connectionString: url, options, application_name: applicationName, max: 4 });
const database = drizzle(pool);
let tick = Date.now();
const repository = new DrizzleForumRepository(database, { cooldownMs: 0, now: () => new Date(++tick) });
const service = new ForumService(repository);
const vector = Array.from({ length: 256 }, (_, i) => i === 0 ? 1 : 0);
const model = (modelId = "fixture:index", embed: (parts: readonly RetrievalInputPart[]) => Promise<readonly number[]> = async () => vector) =>
  new ForumRetrievalIndex(database, { modelId, embed });

async function seed(topicId: string = randomUUID(), title = "retrieval topic " + topicId, sectionId = "index-section",
  tags: { key: string; name: string }[] = []) {
  const postId = randomUUID(), titleRevisionId = randomUUID(), bodyRevisionId = randomUUID();
  await repository.createTopicWithInitialPost({
    id: topicId, sectionId, authorId: "index-author", tags,
    titleRevision: { id: titleRevisionId, originalContent: title, sourceLocale: "en" },
    initialPost: { id: postId, topicId, authorId: "index-author",
      bodyRevision: { id: bodyRevisionId, originalContent: "question body", sourceLocale: "en" } },
  });
  return { topicId, postId, titleRevisionId, bodyRevisionId, title };
}
type Topic = Awaited<ReturnType<typeof seed>>;
async function row(topicId: string) {
  return (await client.query("select * from forum_retrieval_index where topic_id=$1", [topicId])).rows[0];
}
async function due(topicId: string) {
  await client.query("update forum_retrieval_index set next_eligible_at=statement_timestamp()-interval '1 second',lease_expires_at=case when lease_token is null then null else statement_timestamp()-interval '1 second' end where topic_id=$1", [topicId]);
}
async function expire(topicId: string) {
  await client.query("update forum_retrieval_index set next_eligible_at=statement_timestamp()-interval '1 second',lease_expires_at=statement_timestamp()-interval '1 second' where topic_id=$1", [topicId]);
}
function topicVisibility(f: Topic, hidden: boolean, version: number) {
  return service.setTopicVisibility({ topicId: f.topicId, actorId: "index-moderator", hidden,
    expectedVisibilityVersion: version, expectedRevisionId: f.titleRevisionId, reason: "Review" });
}
function postVisibility(f: Topic, hidden: boolean, version: number) {
  return service.setPostVisibility({ topicId: f.topicId, postId: f.postId, actorId: "index-moderator", hidden,
    expectedVisibilityVersion: version, expectedRevisionId: f.bodyRevisionId, reason: "Review" });
}

let oldVisible: Topic, oldHidden: Topic;
beforeAll(async () => {
  await client.connect();
  await client.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  const migrations = (await readdir("drizzle")).filter(name => /^\d{4}_.+\.sql$/u.test(name)).sort();
  for (const file of migrations.filter(name => name !== "0079_forum_retrieval_index.sql"))
    await client.query((await readFile("drizzle/" + file, "utf8")).replaceAll('"public".', '"' + schema + '".'));
  await client.query("insert into \"user\"(id,name,email) values ('index-author','Author','author@index.test'),('index-moderator','Moderator','moderator@index.test'); insert into authz_user_roles(user_id,role_id) values ('index-moderator','builtin-moderator')");
  await repository.createCategory({ id: "index-category", name: "Retrieval" });
  await repository.createSection({ id: "index-section", categoryId: "index-category", name: "Retrieval" });
  oldVisible = await seed("backfill-a");
  oldHidden = await seed("backfill-b");
  await topicVisibility(oldHidden, true, 0);
  await client.query((await readFile("drizzle/0079_forum_retrieval_index.sql", "utf8")).replaceAll('"public".', '"' + schema + '".'));
});
afterEach(async () => { await client.query("delete from forum_retrieval_index"); });
afterAll(async () => {
  await pool.end();
  await client.query("drop schema if exists " + schema + " cascade");
  await client.end();
});

describe("U3 transactional retrieval index", () => {
  it("backfills old public rows by bounded keyset, skips hidden rows, never overwrites a new generation", async () => {
    const index = model();
    expect(await row(oldVisible.topicId)).toBeUndefined();
    expect(await index.backfill(null, 1)).toEqual({ scanned: 1, inserted: 1, next: oldVisible.topicId });
    expect(await index.backfill(oldVisible.topicId, 1)).toEqual({ scanned: 1, inserted: 0, next: oldHidden.topicId });
    expect(await index.backfill(oldHidden.topicId, 1)).toEqual({ scanned: 0, inserted: 0, next: null });
    expect(await row(oldHidden.topicId)).toBeUndefined();
    const generation = (await row(oldVisible.topicId)).source_generation;
    await repository.reviseTopicTitle(oldVisible.topicId, oldVisible.titleRevisionId,
      { id: randomUUID(), originalContent: "edited", sourceLocale: "en" }, "index-author");
    expect(await index.backfill(null, 1)).toMatchObject({ inserted: 0 });
    expect(BigInt((await row(oldVisible.topicId)).source_generation)).toBe(BigInt(generation) + 1n);
    await expect(index.backfill(null, 17)).rejects.toBeInstanceOf(RangeError);
  });

  it.each(["edit", "hide"] as const)(
    "does not overwrite a concurrent canonical %s while backfilling missing work",
    async mutation => {
      const prefix = "zz-u3-backfill-" + mutation;
      const f = await seed(prefix + "-1");
      // Simulate a pre-index topic. No other writer is allowed to erase a
      // canonical generation; this DELETE is confined to the owner fixture.
      await client.query("delete from forum_retrieval_index where topic_id=$1", [f.topicId]);
      const gate = createRowLockGate(pool, statement =>
        statement.includes("FROM forum_topics t") && statement.includes("FOR KEY SHARE OF t"));
      const backfill = new ForumRetrievalIndex(drizzle(gate.pool), {
        modelId: "fixture:index", embed: async () => vector,
      });
      const pending = settledResult(backfill.backfill(prefix + "-0", 1));
      try {
        await Promise.race([
          gate.acquired,
          pending.then(result => { throw new Error("Backfill did not acquire its canonical page lock", { cause: result.error }); }),
        ]);
        // The backfill has acquired a real canonical key-share lock but
        // has not inserted anything. The canonical writer must finish now,
        // not after the backfill transaction or provider is released.
        if (mutation === "edit") {
          await repository.reviseTopicTitle(f.topicId, f.titleRevisionId,
            { id: randomUUID(), originalContent: "concurrent edit", sourceLocale: "en" }, "index-author");
        } else {
          await topicVisibility(f, true, 0);
        }
        const changed = await row(f.topicId);
        expect(changed).toMatchObject({ status: mutation === "hide" ? "terminal" : "dirty", embedding: null });
        gate.resume();
        const result = await pending;
        expect(result.error).toBeUndefined();
        expect(result.value).toEqual({ scanned: 1, inserted: 0, next: f.topicId });
        expect(await row(f.topicId)).toEqual(changed);
        const index = model();
        if (mutation === "edit") {
          expect(await index.drainOne()).toBe("ready");
          expect((await index.readCurrent([f.topicId]))[0].source.title).toBe("concurrent edit");
        } else {
          expect(await index.drainOne()).toBe("idle");
          expect(await index.readCurrent([f.topicId])).toEqual([]);
        }
      } finally {
        gate.resume();
        await pending;
      }
    },
  );

  it("invalidates actual canonical title, body, tags and selected answer mutations; reuses identical bounded input", async () => {
    const f = await seed();
    let calls = 0;
    const index = model("fixture:index", async () => { calls++; return vector; });
    expect(await index.drainOne()).toBe("ready");
    const initial = await row(f.topicId);
    expect(await index.readCurrent([f.topicId])).toHaveLength(1);
    const newTitleId = randomUUID();
    await repository.reviseTopicTitle(f.topicId, f.titleRevisionId,
      { id: newTitleId, originalContent: f.title, sourceLocale: "en" }, "index-author");
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.drainOne()).toBe("reused");
    expect(calls).toBe(1);
    expect((await row(f.topicId)).input_digest).toBe(initial.input_digest);
    expect((await row(f.topicId)).source_signature).not.toBe(initial.source_signature);

    await repository.revisePostBody(f.postId, f.bodyRevisionId,
      { id: randomUUID(), originalContent: "edited question", sourceLocale: "de" }, "index-author");
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.drainOne()).toBe("ready");
    const answerId = randomUUID();
    await repository.createPost({ id: answerId, topicId: f.topicId, authorId: "index-author",
      bodyRevision: { id: randomUUID(), originalContent: "answer", sourceLocale: "en" } });
    expect(await index.drainOne()).toBe("ready");
    await repository.selectBestAnswer(f.topicId, answerId, "index-author");
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.drainOne()).toBe("ready");
    expect((await index.readCurrent([f.topicId]))[0].source.bestAnswerPostId).toBe(answerId);
    // Canonical tag membership writes (currently inserted during creation).
    await client.query("insert into forum_tags(key,name) values ('index-tag','Index tag') on conflict do nothing");
    await client.query("insert into forum_topic_tags(topic_id,tag_key) values ($1,'index-tag')", [f.topicId]);
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.drainOne()).toBe("ready");
    expect((await index.readCurrent([f.topicId]))[0].source.tags).toContain("index-tag");
    await client.query("delete from forum_topic_tags where topic_id=$1 and tag_key='index-tag'", [f.topicId]);
    expect((await row(f.topicId)).embedding).toBeNull();
    expect(await index.drainOne()).toBe("ready");
    const stable = (await row(f.topicId)).source_generation;
    await repository.editOwnTopicTitle({ topicId: f.topicId, actorId: "index-author", expectedRevisionId: newTitleId, title: f.title });
    expect((await row(f.topicId)).source_generation).toBe(stable);
    await repository.setTopicClosed({ topicId: f.topicId, actorId: "index-moderator", isClosed: true, expectedClosureVersion: 0 });
    expect((await row(f.topicId)).source_generation).toBe(stable);
    expect(await index.readCurrent([f.topicId])).toHaveLength(1);
  });

  it("never projects Help moderation facts into public source, provider input or ready index evidence", async () => {
    const f = await seed(randomUUID(), "Help retrieval privacy", HELP_SOLUTIONS_SERVICE_SECTION_ID);
    const answerId = randomUUID();
    await repository.createPost({
      id: answerId, topicId: f.topicId, authorId: "index-moderator",
      bodyRevision: { id: randomUUID(), originalContent: "public solution", sourceLocale: "en" },
    });
    await repository.selectBestAnswer(f.topicId, answerId, "index-author");
    await repository.markTopicSolved(f.topicId, "index-author");
    const [before] = await readPublicRetrievalSources(database, [f.topicId], "help");
    const document = await buildRetrievalIndexDocument(before);
    expect(document).not.toBeNull();
    expect(before.bestAnswerPostId).toBe(answerId);
    expect(before.posts.map(post => post.kind)).toEqual(["question", "best-answer"]);
    expect(before.posts[1]).toEqual({
      id: answerId, revisionId: expect.any(String), sourceLocale: "en",
      excerpt: "public solution", kind: "best-answer",
    });

    // Use the actual canonical moderation writer rather than only mocking
    // a row or asserting absence on a fixture that was never marked.
    await repository.setHelpSolutionModeration(f.topicId, "needs-review", null, "index-moderator", answerId);
    const moderated = await repository.readTopicPage(f.topicId);
    const moderatedAnswer = moderated?.posts.find(post => post.id === answerId);
    if (!moderatedAnswer || moderatedAnswer.kind === "hidden") {
      throw new Error("Expected the selected Help solution to be visible");
    }
    expect(moderatedAnswer.solutionModerationStatus).toBe("needs-review");

    for (const scope of ["forum", "help"] as const) {
      const [source] = await readPublicRetrievalSources(database, [f.topicId], scope);
      expect(source).toEqual(before);
      expect(JSON.stringify(source)).not.toMatch(/needs-review|moderationStatus|solutionModerationStatus|solutionOutdatedReason/);
      expect(await buildRetrievalIndexDocument(source)).toEqual(document);
    }

    const calls: (readonly RetrievalInputPart[])[] = [];
    const index = model("fixture:privacy", async parts => { calls.push(parts); return vector; });
    expect(await index.drainOne()).toBe("ready");
    expect(calls).toEqual([document!.parts]);
    expect(JSON.stringify(calls)).not.toContain("needs-review");
    const current = await index.readCurrent([f.topicId], "help");
    expect(current).toHaveLength(1);
    expect(current[0]).toMatchObject({
      source: before, sourceSignature: document!.sourceSignature, inputDigest: document!.inputDigest,
    });
    expect(JSON.stringify(current)).not.toContain("needs-review");
    const ready = await row(f.topicId);

    // The public forum's outdated status and reason remain canonical. They
    // are deliberately not part of this narrower retrieval projection.
    const outdatedReason = "synthetic outdated explanation";
    await repository.setHelpSolutionModeration(f.topicId, "outdated", outdatedReason, "index-moderator", answerId);
    const outdated = await repository.readTopicPage(f.topicId);
    expect(outdated?.posts.find(post => post.id === answerId)).toMatchObject({
      solutionModerationStatus: "outdated", solutionOutdatedReason: outdatedReason,
    });
    const [outdatedSource] = await readPublicRetrievalSources(database, [f.topicId], "help");
    expect(outdatedSource).toEqual(before);
    expect(JSON.stringify(outdatedSource)).not.toContain(outdatedReason);
    expect(await buildRetrievalIndexDocument(outdatedSource)).toEqual(document);
    expect(await row(f.topicId)).toEqual(ready);
    expect(await index.readCurrent([f.topicId], "help")).toEqual(current);
    expect(await index.drainOne()).toBe("idle");
    expect(calls).toHaveLength(1);
  });

  it("clears embeddings immediately on Hide, restores lexical data first and rejects late completion", async () => {
    const f = await seed(), index = model();
    expect(await index.drainOne()).toBe("ready");
    await postVisibility(f, true, 0);
    expect((await row(f.topicId)).embedding).toBeNull();
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.drainOne()).toBe("ready");
    expect((await index.readCurrent([f.topicId]))[0].source.posts).toEqual([]);
    await postVisibility(f, false, 1);
    const claim = (await index.claim())!;
    const prepared = (await index.prepare(claim))!;
    await topicVisibility(f, true, 0);
    expect(await row(f.topicId)).toMatchObject({ status: "terminal", embedding: null, lease_token: null });
    expect(await index.complete(claim, prepared.document, vector)).toBe(false);
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await repository.readTopicPage(f.topicId)).toBeUndefined();
    await topicVisibility(f, false, 1);
    expect(await repository.readTopicPage(f.topicId)).toBeDefined();
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.complete(claim, prepared.document, vector)).toBe(false);
    expect(await index.drainOne()).toBe("ready");
    expect(await index.readCurrent([f.topicId])).toHaveLength(1);
  });

  it("gives concurrent workers one lease and fences expiry, exhaustion and cleanup", async () => {
    const f = await seed(), index = model();
    const claims = (await Promise.all([index.claim(), index.claim()])).filter(c => c !== null);
    expect(claims).toHaveLength(1);
    const first = claims[0], prepared = (await index.prepare(first))!;
    expect(await index.cleanup()).toEqual({ terminal: 0, cleared: 0 });
    await expire(f.topicId);
    expect(await index.complete(first, prepared.document, vector)).toBe(false);
    const second = (await index.claim())!;
    expect(second.token).not.toBe(first.token);
    expect(await index.fail(first, true)).toBe("lost");
    await expire(f.topicId);
    const third = (await index.claim())!;
    expect((await row(f.topicId)).attempts).toBe(RETRIEVAL_MAX_ATTEMPTS);
    expect(await index.claim()).toBeNull();
    expect(await index.cleanup()).toEqual({ terminal: 0, cleared: 0 });
    await expire(f.topicId);
    expect(await index.cleanup(1)).toEqual({ terminal: 1, cleared: 0 });
    expect(await index.fail(third, true)).toBe("lost");
    expect(await row(f.topicId)).toMatchObject({ status: "terminal", lease_token: null, embedding: null });
  });

  it("backs off explicit retryable fixture failures and reindexes only the chosen model", async () => {
    const f = await seed();
    let calls = 0;
    const index = model("fixture:old", async () => { calls++; if (calls === 1) throw new RetrievalFixtureRetryableError(); return vector; });
    expect(await index.drainOne()).toBe("retry");
    expect(await index.drainOne()).toBe("idle");
    await due(f.topicId);
    expect(await index.drainOne()).toBe("ready");
    const replacement = model("fixture:new");
    expect(await replacement.readCurrent([f.topicId])).toEqual([]);
    expect(await replacement.reconcile()).toMatchObject({ reset: 1 });
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await replacement.drainOne()).toBe("ready");
    expect(await replacement.readCurrent([f.topicId])).toHaveLength(1);
    expect(await index.claim()).toBeNull();
  });

  it("fences an active lease when a new model is selected", async () => {
    const f = await seed(), old = model("fixture:old"), replacement = model("fixture:new");
    const claim = (await old.claim())!;
    const prepared = (await old.prepare(claim))!;
    expect(await replacement.reconcile()).toMatchObject({ reset: 1 });
    const current = (await replacement.claim())!;
    expect(current.generation).not.toBe(claim.generation);
    expect(current.token).not.toBe(claim.token);
    expect(await old.complete(claim, prepared.document, vector)).toBe(false);
    expect(await old.fail(claim, true)).toBe("lost");
    const fresh = (await replacement.prepare(current))!;
    expect(await replacement.complete(current, fresh.document, vector)).toBe(true);
    expect(await old.readCurrent([f.topicId])).toEqual([]);
    expect(await replacement.readCurrent([f.topicId])).toHaveLength(1);
  });

  it("drops stale retained embeddings in bounded cleanup and fails closed on canonical drift", async () => {
    const f = await seed(), index = model();
    expect(await index.drainOne()).toBe("ready");
    const revision = randomUUID();
    await repository.reviseTopicTitle(f.topicId, f.titleRevisionId,
      { id: revision, originalContent: "changed title", sourceLocale: "en" }, "index-author");
    expect((await row(f.topicId)).embedding).not.toBeNull();
    await client.query("update forum_retrieval_index set updated_at=now()-interval '2 days' where topic_id=$1", [f.topicId]);
    expect(await index.cleanup(1)).toEqual({ terminal: 0, cleared: 1 });
    expect((await row(f.topicId)).embedding).toBeNull();
    expect(await index.drainOne()).toBe("ready");
    // Simulate a missed canonical invalidation only in this disposable schema;
    // restore the trigger even if the fixture writer fails.
    await client.query("alter table forum_topics disable trigger forum_topics_retrieval_invalidate");
    try {
      await repository.reviseTopicTitle(f.topicId, revision,
        { id: randomUUID(), originalContent: "unfenced revision", sourceLocale: "en" }, "index-author");
    } finally {
      await client.query("alter table forum_topics enable trigger forum_topics_retrieval_invalidate");
    }
    expect((await row(f.topicId)).status).toBe("ready");
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await index.reconcile()).toMatchObject({ reset: 1 });
    expect(await index.drainOne()).toBe("ready");
    expect((await index.readCurrent([f.topicId]))[0].source.title).toBe("unfenced revision");
  });

  it("terminalizes unsuitable source or malformed fixture vectors without a retry loop", async () => {
    const f = await seed(), index = model("fixture:invalid", async () => [NaN]);
    expect(await index.drainOne()).toBe("terminal");
    expect(await index.drainOne()).toBe("idle");
    expect(await row(f.topicId)).toMatchObject({ status: "terminal", embedding: null });
    const sensitive = await seed(randomUUID(), "password=example");
    let calls = 0;
    const invalid = model("fixture:invalid", async () => { calls++; return vector; });
    expect(await invalid.drainOne()).toBe("invalid");
    expect(calls).toBe(0);
    expect(await row(sensitive.topicId)).toMatchObject({ status: "terminal", embedding: null });
    expect(await invalid.reconcile()).toMatchObject({ reset: 0 });
  });

  it("does not run a provider call inside an open index transaction; CAS rejects an intervening writer", async () => {
    const f = await seed();
    const index = model("fixture:write", async () => {
      // Check actual PostgreSQL transaction state rather than assuming a
      // successful concurrent writer alone proves no transaction is open.
      const active = await client.query<{ count: string }>(
        "select count(*)::text as count from pg_stat_activity where application_name=$1 and xact_start is not null",
        [applicationName],
      );
      expect(active.rows[0]?.count).toBe("0");
      await repository.reviseTopicTitle(f.topicId, f.titleRevisionId,
        { id: randomUUID(), originalContent: "updated during fixture inference", sourceLocale: "en" }, "index-author");
      return vector;
    });
    expect(await index.drainOne()).toBe("lost");
    expect(await row(f.topicId)).toMatchObject({ status: "dirty", embedding: null, lease_token: null });
    expect(await index.readCurrent([f.topicId])).toEqual([]);
    expect(await model("fixture:write").drainOne()).toBe("ready");
  });

  it("keeps schema-first old writers working without index grants or direct trigger authority", async () => {
    const f = await seed(), index = model();
    expect(await index.drainOne()).toBe("ready");
    const before = BigInt((await row(f.topicId)).source_generation);
    const role = "retrieval_old_writer_" + randomUUID().replaceAll("-", "");
    await client.query('create role "' + role + '" nologin');
    try {
      await client.query('grant usage on schema ' + schema + ' to "' + role + '"; grant select,update on forum_topics to "' + role + '"');
      await client.query('set role "' + role + '"');
      try {
        const rights = await client.query("select has_table_privilege(current_user,$1,'UPDATE') as derived,has_function_privilege(current_user,$2,'EXECUTE') as direct", [schema + ".forum_retrieval_index", schema + ".invalidate_forum_retrieval_source()"]);
        expect(rights.rows[0]).toEqual({ derived: false, direct: false });
        await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1", [f.topicId]);
        await expect(client.query("update forum_retrieval_index set status='dirty' where topic_id=$1", [f.topicId])).rejects.toMatchObject({ code: "42501" });
      } finally { await client.query("reset role"); }
      expect(await row(f.topicId)).toMatchObject({ status: "terminal", embedding: null });
      expect(BigInt((await row(f.topicId)).source_generation)).toBe(before + 1n);
    } finally {
      await client.query('drop owned by "' + role + '"; drop role "' + role + '"');
    }
  });

  it("rejects a mismatched ready generation and rolls back trigger effects with its canonical transaction", async () => {
    const f = await seed(), index = model();
    expect(await index.drainOne()).toBe("ready");
    const before = await row(f.topicId);
    await expect(client.query("update forum_retrieval_index set source_generation=source_generation+1 where topic_id=$1", [f.topicId])).rejects.toMatchObject({ code: "23514" });
    await client.query("begin");
    try {
      await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1", [f.topicId]);
      expect((await row(f.topicId)).status).toBe("terminal");
    } finally { await client.query("rollback"); }
    expect(await row(f.topicId)).toEqual(before);
    expect(await index.readCurrent([f.topicId])).toHaveLength(1);
  });
});

describe("U4 exact fixture retrieval with current PostgreSQL evidence", () => {
  it("uses current lexical and ready semantic candidates without leaking hidden, stale or out-of-corpus sources", async () => {
    const marker = "EPIPE-" + randomUUID();
    const exact = await seed(randomUUID(), marker);
    const related = await seed(randomUUID(), "Broken stream fixture");
    const weak = await seed(randomUUID(), "Unrelated fixture");
    const help = await seed(randomUUID(), "Help stream solution fixture", HELP_SOLUTIONS_SERVICE_SECTION_ID);
    const index = model("fixture:hybrid", async parts => parts[0].text === weak.title
      ? Array.from({ length: 256 }, (_, i) => i === 1 ? 1 : 0) : vector);
    for (let i = 0; i < 4; i++) expect(await index.drainOne()).toBe("ready");
    let queryCalls = 0;
    const fixture = createForumFixtureSemanticLookup(database, {
      modelId: "fixture:hybrid",
      embedQuery: async query => {
        queryCalls++;
        expect(query).toBe(marker);
        const active = await client.query<{ count: string }>(
          "select count(*)::text as count from pg_stat_activity where application_name=$1 and xact_start is not null",
          [applicationName],
        );
        expect(active.rows[0]?.count).toBe("0");
        return vector;
      },
    });
    const signal = new AbortController().signal;
    const hits = await fixture.lookup("forum", marker, signal);
    expect(hits.map(hit => hit.topicId).sort()).toEqual([exact.topicId, related.topicId, help.topicId].sort());
    expect(hits.every(hit => hit.similarity > 0.99)).toBe(true);
    expect((await fixture.lookup("help", marker, signal)).map(hit => hit.topicId)).toEqual([help.topicId]);

    const readSnapshot = (ids: readonly string[], scope: "forum" | "help", modelId?: string) =>
      readForumRetrievalSnapshot(database, ids, scope, modelId);
    const retrieval = new ForumRetrievalService(repository, { fixture, readSnapshot });
    const result = await retrieval.hybridSearch({ scope: "forum", query: marker }, 3);
    expect(result.lexical.items.map(item => item.id)).toEqual([exact.topicId]);
    expect(result.ranked[0].source.id).toBe(exact.topicId);
    expect(result.ranked[0].reason.kind).toBe("title");
    expect(result.ranked.slice(1).map(item => item.source.id).sort()).toEqual([related.topicId, help.topicId].sort());
    expect(result.ranked.slice(1).every(item => item.reason.kind === "semantic")).toBe(true);
    expect(queryCalls).toBe(3);

    await repository.reviseTopicTitle(related.topicId, related.titleRevisionId,
      { id: randomUUID(), originalContent: "Changed current stream fixture", sourceLocale: "en" }, "index-author");
    await topicVisibility(help, true, 0);
    const snapshot = await readSnapshot([exact.topicId, related.topicId, help.topicId], "forum", fixture.modelId);
    expect(snapshot.sources.map(source => source.id)).toEqual([exact.topicId, related.topicId]);
    expect(snapshot.current.map(identity => identity.topicId)).toEqual([exact.topicId]);
    // A delayed candidate response is not a proof of readiness or visibility.
    const delayed = new ForumRetrievalService(repository, { readSnapshot, fixture: { ...fixture, lookup: async () => hits } });
    expect((await delayed.hybridSearch({ scope: "forum", query: marker }, 3)).ranked.map(item => item.source.id)).toEqual([exact.topicId]);
    const canonical = await readSnapshot([related.topicId, help.topicId], "forum");
    expect(canonical.sources.map(source => source.title)).toEqual(["Changed current stream fixture"]);
    expect(canonical.current).toEqual([]);
  });

  it("rejects nonfixture models, credential queries, malformed vectors and aborted requests", async () => {
    expect(() => createForumFixtureSemanticLookup(database, { modelId: "external", embedQuery: async () => vector })).toThrow(RangeError);
    let calls = 0;
    const fixture = createForumFixtureSemanticLookup(database, {
      modelId: "fixture:hybrid",
      embedQuery: async () => { calls++; return [NaN]; },
    });
    const controller = new AbortController();
    expect(await fixture.lookup("forum", "password=fixture", controller.signal)).toEqual([]);
    expect(await fixture.lookup("forum", "stream", controller.signal)).toEqual([]);
    expect(calls).toBe(1);
    controller.abort();
    expect(await fixture.lookup("forum", "stream", controller.signal)).toEqual([]);
    expect(calls).toBe(1);
  });
});


// Use the production admission factories against persisted rows. Pause the
// actual U4 retrieval at its final canonical snapshot (outside any open
// transaction), not a mocked second call to an already cached resolver.
type LateSurface = "search" | "help" | "consultant" | "editor";
function deferredLookup() {
  let resolve!: () => void;
  const promise = new Promise<void>(complete => { resolve = complete; });
  return { promise, resolve };
}

describe("U4 late admission over persisted session and permission changes", () => {
  async function fixture(surface: LateSurface, mutation: "session" | "permission") {
    const actor = randomUUID();
    const sessionId = randomUUID();
    const token = randomUUID();
    const marker = "U4EPIPE" + randomUUID().replaceAll("-", "");
    const date = new Date();
    const session: AuthSession = {
      user: { id: actor, name: "Retrieval actor", email: actor + "@example.invalid", emailVerified: true, createdAt: date, updatedAt: date },
      session: { id: sessionId, token, userId: actor, createdAt: date, updatedAt: date,
        expiresAt: new Date(date.getTime() + 600_000) },
    };
    const binding = await consultantSessionBinding(session);
    if (!binding) throw Error("missing fixture binding");
    const connection = url!;
    const newClient = (connectionString: string) => new Client({ connectionString, options });
    const newPool = (connectionString: string) => new Pool({ connectionString, options, max: 1 });
    const freshSession = createHyperdriveConsultantSessionFreshness(connection, newClient);
    const freshAuthorization = createFreshForumAuthorization(connection, newPool);
    const assertActive = createHyperdriveConsultantAdmission(connection, newClient);
    const reader = new PostgresUserMeasureReader(pool, undefined);
    const origin = "https://forum.example";
    await client.query('insert into "user"(id,name,email) values ($1,$2,$3)', [actor, session.user.name, session.user.email]);
    try {
      await client.query(`insert into "session"(id,token,user_id,expires_at,updated_at)
        values ($1,$2,$3,timezone('UTC',clock_timestamp())+interval '10 minutes',timezone('UTC',clock_timestamp()))`,
        [sessionId, token, actor]);
      expect(await freshSession(session)).toBe(true);
      expect((await freshAuthorization(actor)).effectivePermissions).toContain("forum.topic.create");
      const exact = await seed(randomUUID(), marker, HELP_SOLUTIONS_SERVICE_SECTION_ID);
      const related = await seed(randomUUID(), "Related transport " + randomUUID(), HELP_SOLUTIONS_SERVICE_SECTION_ID);
      const index = model("fixture:late-admission");
      expect(await index.drainOne()).toBe("ready");
      expect(await index.drainOne()).toBe("ready");
      const semantic = createForumFixtureSemanticLookup(database, { modelId: "fixture:late-admission", embedQuery: async () => vector });
      const entered = deferredLookup();
      const release = deferredLookup();
      function makeContext(paused: boolean) {
        const context = new RouterContextProvider();
        const authorization = withForumAdministrativeRestrictions(createHyperdriveAuthorization(connection, newPool), connection, newPool);
        context.set(authSessionContext, session);
        context.set(localeContext, { translationLocale: "en", fallbackLocales: [], direction: "ltr",
          formatting: { locale: "en", timeZone: "UTC" }, nativeName: "English", presentationMetadata: {} });
        context.set(authorizationContext, authorization);
        // React Router treats an absent undefined-default context as missing.
        // Match the Worker binding contract for an ordinary, non-Owner actor.
        context.set(authorizationOwnerContext, undefined);
        context.set(forumRetrievalFreshAuthorizationContext, freshAuthorization);
        context.set(forumRetrievalSessionFreshnessContext, freshSession);
        context.set(forumRetrievalAdmissionContext, assertActive);
        context.set(forumReaderContext, repository);
        context.set(forumOutputBoundaryContext, createHyperdriveForumOutputBoundary(url!, undefined, newPool));
        context.set(userMeasureContext, { activeRestrictions: (id: string) => reader.activeRestrictions(id) } as UserMeasureCapability);
        context.set(forumRetrievalContext, new ForumRetrievalService(repository, {
          fixture: semantic,
          readSnapshot: async (ids, scope, modelId) => {
            const result = await readForumRetrievalSnapshot(database, ids, scope, modelId);
            if (paused) {
              entered.resolve();
              await release.promise;
            }
            return result;
          },
        }));
        context.set(consultantDependenciesContext, createConsultantDependencies(context, assertActive, true));
        return { context, authorization };
      }
      function invoke(context: RouterContextProvider) {
        const headers = { Origin: origin, "Content-Type": "application/json",
          [CONSULTANT_EXPECTED_ACTOR_HEADER]: encodeURIComponent(actor), [CONSULTANT_EXPECTED_SESSION_HEADER]: binding! };
        if (surface === "search") {
          return searchRelated({ context, params: { locale: "en" }, request: new Request(origin + "/en/search/related", {
            method: "POST", headers, body: JSON.stringify({ query: marker }),
          }) });
        }
        if (surface === "help") {
          const body = new FormData();
          body.set("intent", "checkSimilarHelpQuestions"); body.set("title", marker);
          body.set("body", ""); body.set("tags", "");
          body.set(HELP_RETRIEVAL_REQUEST_FIELD, randomUUID()); body.set(HELP_RETRIEVAL_BINDING_FIELD, binding!);
          return helpSolutionsCategoryAction({ context, params: { locale: "en", categoryId: "help-solutions" },
            request: new Request(origin + "/en/categories/help-solutions", { method: "POST", headers: { Origin: origin }, body }) });
        }
        const input: ConsultantRequest = {
          consultationId: randomUUID(), turnId: randomUUID(),
          question: surface === "editor" ? "Which section for " + marker : "Find a topic about " + marker,
          page: surface === "editor" ? { kind: "editor", destination: "help" } : { kind: "none" },
        };
        return consultantAction({ context, request: new Request(origin + "/en/consultant", {
          method: "POST", headers, body: JSON.stringify(input),
        }) });
      }
      // Positive control: the real route must return the protected U4 output
      // before mutation. A broken or empty fixture cannot make a deny test pass.
      const control = await invoke(makeContext(false).context);
      if (surface === "help") {
        expect(control).toMatchObject({ data: { related: { cards: expect.arrayContaining([{ id: related.topicId,
          href: "/en/topics/" + related.topicId, title: related.title, evidence: related.title,
          reasonKey: "retrievalMatchSemantic", isSolved: false, hasBestAnswer: false }]) } }, init: { status: 200 } });
      } else {
        if (!(control instanceof Response)) throw Error("expected resource response");
        expect(control.status).toBe(200);
        const data = await control.json();
        if (surface === "search") expect(data).toMatchObject({ cards: expect.arrayContaining([expect.objectContaining({ id: related.topicId })]) });
        else if (surface === "editor") expect(data).toMatchObject({ cards: expect.arrayContaining([expect.objectContaining({ labelKey: "retrievalSuggestedSection" })]) });
        else expect(data).toMatchObject({ cards: expect.arrayContaining([expect.objectContaining({ href: "/en/topics/" + exact.topicId })]) });
      }
      const { context, authorization } = makeContext(true);
      const pending = invoke(context);
      try {
        await Promise.race([entered.promise, pending.then(() => { throw Error("route returned before paused snapshot"); })]);
        if (mutation === "session") {
          const deleted = await client.query('delete from "session" where id=$1 and user_id=$2', [sessionId, actor]);
          expect(deleted.rowCount).toBe(1);
          // A different valid session for the same user must not rescue the
          // already admitted request. The actor remains active throughout.
          await client.query(`insert into "session"(id,token,user_id,expires_at,updated_at)
            values ($1,$2,$3,timezone('UTC',clock_timestamp())+interval '10 minutes',timezone('UTC',clock_timestamp()))`,
            [randomUUID(), randomUUID(), actor]);
          await expect(assertActive(actor)).resolves.toBeUndefined();
          expect(await freshSession(session)).toBe(false);
        } else {
          expect(await authorization.forUser(actor).has("forum.topic.create")).toBe(true);
          await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values ($1,'forum.topic.create','deny')", [actor]);
          // Prove the original cached resolver still says allow, exactly as
          // production does. Only the independently fresh capability sees deny.
          expect(await authorization.forUser(actor).has("forum.topic.create")).toBe(true);
          expect((await freshAuthorization(actor)).effectivePermissions).not.toContain("forum.topic.create");
          expect(await freshSession(session)).toBe(true);
        }
      } finally {
        release.resolve();
        await pending.catch(() => undefined);
      }
      const result = await pending;
      if (surface === "help") {
        expect(result).toMatchObject({ data: { error: mutation === "session" ? "unauthenticated" : "forbidden" },
          init: { status: mutation === "session" ? 401 : 403 } });
        expect(JSON.stringify(result)).not.toContain(related.topicId);
      } else {
        if (!(result instanceof Response)) throw Error("expected resource response");
        expect(result.headers.get("Cache-Control")).toBe("private, no-store");
        if (mutation === "session") {
          expect(result.status).toBe(401);
          expect(await result.json()).toEqual({ error: "unauthenticated" });
        } else {
          expect(result.status).toBe(200);
          const data = await result.json();
          expect(data).toMatchObject({ kind: "fallback" });
          expect(JSON.stringify(data)).not.toContain("retrievalSuggested");
          expect(JSON.stringify(data)).not.toContain(related.topicId);
        }
      }
    } finally {
      await client.query('delete from "user" where id=$1', [actor]);
    }
  }

  it.each(["search", "help", "consultant"] as const)("rejects a revoked exact session on %s after retrieval", surface => fixture(surface, "session"));
  it.each(["help", "editor"] as const)("rejects a persisted permission downgrade on %s despite the cached initial allow", surface => fixture(surface, "permission"));
});

const providerPolicy: UserAiPolicy = {
  account: "synthetic-u5", freePlanVerified: true, accountWideCutoffVerified: true, statelessDataPolicyVerified: true, tokenBoundVerified: true,
  dailyMicroNeurons: 1_000_000_000, translationReserveMicroNeurons: 400_000_000, interactiveMicroNeurons: 500_000_000,
  backfillMicroNeurons: 100_000_000, dailyCalls: 100, translationReserveCalls: 10, perUserDailyCalls: 10, concurrency: 4, framingTokens: 32,
};

describe("U5 grounded responses over real public sources and sessions", () => {
  async function requestExplanation(mutate?: (topic: Topic, token: string) => Promise<void>, evidenceIds = ["e0", "e1"], title = "OAuth redirect_uri matching", topicId: string = randomUUID()) {
    const topic = await seed(topicId, title);
    const token = randomUUID(), actor = randomUUID(), sessionId = randomUUID();
    const now = new Date();
    await client.query('insert into "user"(id,name,email) values ($1,$2,$3)', [actor, "PRIVATE_PROFILE_CANARY", actor + "@private.invalid"]);
    await client.query('insert into "session"(id,token,user_id,expires_at,updated_at) values ($1,$2,$3,$4,$5)',
      [sessionId, token, actor, new Date(now.getTime() + 600_000), now]);
    const session: AuthSession = {
      user: { id: actor, name: "PRIVATE_PROFILE_CANARY", email: actor + "@private.invalid", emailVerified: true, createdAt: now, updatedAt: now },
      session: { id: sessionId, token, userId: actor, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 600_000) },
    };
    const newClient = (connection: string) => new Client({ connectionString: connection, options });
    const newPool = (connection: string) => new Pool({ connectionString: connection, options, max: 1 });
    const context = new RouterContextProvider();
    context.set(authSessionContext, session);
    context.set(localeContext, { translationLocale: "en", fallbackLocales: [], direction: "ltr", formatting: { locale: "en", timeZone: "UTC" }, nativeName: "English", presentationMetadata: {} });
    context.set(authorizationOwnerContext, undefined);
    context.set(authorizationContext, withForumAdministrativeRestrictions(createHyperdriveAuthorization(url!, newPool), url!, newPool));
    context.set(forumRetrievalFreshAuthorizationContext, createFreshForumAuthorization(url!, newPool));
    context.set(forumRetrievalSessionFreshnessContext, createHyperdriveConsultantSessionFreshness(url!, newClient));
    context.set(forumReaderContext, repository);
    context.set(forumOutputBoundaryContext, createHyperdriveForumOutputBoundary(url!, undefined, newPool));
    context.set(forumRetrievalContext, new ForumRetrievalService(repository, {
      readSnapshot: (ids, scope, modelId) => readForumRetrievalSnapshot(database, ids, scope, modelId),
    }));
    const deps = createConsultantDependencies(context, createHyperdriveConsultantAdmission(url!, newClient), true);
    context.set(consultantDependenciesContext, deps);
    const payloads: string[] = [];
    const provider = new WorkersAiProvider({ run: async (_model, input) => {
      const active = await client.query<{ count: string }>("select count(*)::text as count from pg_stat_activity where application_name=$1 and xact_start is not null", [applicationName]);
      expect(active.rows[0].count).toBe("0");
      payloads.push(JSON.stringify(input));
      await mutate?.(topic, token);
      return { choices: [{ message: { content: JSON.stringify({ text: "OAuth redirect_uri matching is discussed.", evidenceIds }) }, finish_reason: "stop" }] };
    } }, providerPolicy, "synthetic-u5-only-secret-at-least-32-bytes", new WorkersAiAdmissionStore(database, providerPolicy), actor,
    async () => { await deps.assertActive(actor); return (await deps.disclosure(actor, true)).complete && await deps.freshSession(session); });
    context.set(consultantProviderContext, provider);
    const input: ConsultantRequest = { consultationId: randomUUID(), turnId: randomUUID(), question: "What is this topic about?", page: { kind: "topic", topicId: topic.topicId } };
    const response = await consultantAction({ context, request: new Request("https://forum.example/en/consultant", {
      method: "POST", headers: { Origin: "https://forum.example", "Content-Type": "application/json" }, body: JSON.stringify(input),
    }) });
    const body = await response.json() as Record<string, unknown>;
    for (const payload of payloads) {
      for (const forbidden of [actor, token, sessionId, session.user.email, "PRIVATE_PROFILE_CANARY"]) expect(payload).not.toContain(forbidden);
    }
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    return { response, body, payloads, topic };
  }

  it("returns a grounded short response and server-built public citations", async () => {
    const r = await requestExplanation();
    expect(r.response.status).toBe(200); expect(r.payloads).toHaveLength(1);
    expect(r.body.answer).toEqual({ text: "OAuth redirect_uri matching is discussed.", sources: [
      { href: "/en/topics/" + r.topic.topicId, label: r.topic.title },
      { href: "/en/topics/" + r.topic.topicId + "#post-" + r.topic.postId, label: r.topic.title },
    ] });
  });

  it.each([
    ["legacy:topic", "/en/topics/legacy:topic"],
    ["тема", "/en/topics/%D1%82%D0%B5%D0%BC%D0%B0"],
  ])("builds grounded citations for canonical topic ID %s", async (id, href) => {
    const r = await requestExplanation(undefined, ["e0", "e1"], "OAuth redirect_uri matching", id);
    expect(r.response.status).toBe(200);
    expect(r.payloads).toHaveLength(1);
    expect(r.body.answer).toMatchObject({ sources: [
      { href, label: r.topic.title }, { href: href + "#post-" + r.topic.postId, label: r.topic.title },
    ] });
  });

  it.each(["hide", "edit"] as const)("drops the entire answer after a concurrent canonical %s", async mutation => {
    const r = await requestExplanation(async topic => {
      if (mutation === "hide") await topicVisibility(topic, true, 0);
      else await repository.revisePostBody(topic.postId, topic.bodyRevisionId,
        { id: randomUUID(), originalContent: "Changed current question", sourceLocale: "en" }, "index-author");
    });
    expect(r.payloads).toHaveLength(1); expect(r.body).not.toHaveProperty("answer");
  });

  it("suppresses output after the persisted session is revoked during inference", async () => {
    const r = await requestExplanation(async (_topic, token) => { await client.query('delete from "session" where token=$1', [token]); });
    expect(r.payloads).toHaveLength(1); expect(r.response.status).toBe(401); expect(r.body).toEqual({ error: "unauthenticated" });
  });

  it("discards a grounded answer if persisted disclosure changes during inference", async () => {
    const r = await requestExplanation(async (_topic, token) => {
      const active = (await client.query<{ user_id: string }>('select user_id from "session" where token=$1', [token])).rows[0];
      await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [active.user_id]);
    });
    expect(r.payloads).toHaveLength(1);
    expect(r.response.status).toBe(200);
    expect(r.body).toMatchObject({ kind: "fallback" });
    expect(r.body).not.toHaveProperty("answer");
  });

  it("rejects a made-up source without presenting model text", async () => {
    const r = await requestExplanation(undefined, ["e0", "invented"]);
    expect(r.payloads).toHaveLength(1); expect(r.body).not.toHaveProperty("answer");
  });

  it("keeps sensitive public source fragments on the local path", async () => {
    const r = await requestExplanation(undefined, ["e0"], "api_key=PUBLIC_SECRET_CANARY");
    expect(r.payloads).toEqual([]); expect(r.body).not.toHaveProperty("answer");
  });
});

it("U5 defers unadmitted document work without consuming retries, then resumes when budget permits", async () => {
  const f = await seed(randomUUID(), "Deferred public document");
  const low = { ...providerPolicy, account: "synthetic-u5-deferred", backfillMicroNeurons: 1 };
  const restored = { ...providerPolicy, account: low.account };
  let calls = 0;
  const binding = { run: async () => { calls++; return { data: [{ embedding: vector }] }; } };
  const instance = (policy: UserAiPolicy) => new ForumRetrievalIndex(database,
    new WorkersAiProvider(binding, policy, "synthetic-u5-only-secret-at-least-32-bytes",
      new WorkersAiAdmissionStore(database, policy), null, async () => true));
  const paused = instance(low);
  expect(await paused.drainOne()).toBe("retry");
  expect(calls).toBe(0);
  expect(await row(f.topicId)).toMatchObject({ status: "dirty", attempts: 0, lease_token: null, embedding: null });
  expect(await paused.drainOne()).toBe("idle");
  await due(f.topicId);
  expect(await instance(restored).drainOne()).toBe("ready");
  expect(calls).toBe(1);
  expect(await row(f.topicId)).toMatchObject({ status: "ready", attempts: 1 });
});

describe("U5 durable document retry lifecycle", () => {
  function fixture(run: () => Promise<unknown>) {
    const policy = { ...providerPolicy, account: "retry-" + randomUUID() };
    const account = createHash("sha256").update(JSON.stringify(["vico-workers-ai-v1", policy.account, "account"])).digest("hex");
    const held: Promise<void>[] = [];
    const binding = { run: vi.fn(run) };
    const instance = () => new ForumRetrievalIndex(database,
      new WorkersAiProvider(binding, policy, "synthetic-u5-only-secret-at-least-32-bytes",
        new WorkersAiAdmissionStore(database, policy), null, async () => true, undefined, work => { held.push(work); }));
    const attempts = async () => (await client.query(
      "select occurrence_key,document_key,completed_at,micro_neurons from workers_ai_attempts where account_key=$1 order by created_at,occurrence_key", [account])).rows;
    const budget = async () => (await client.query("select calls,reserved from workers_ai_budget where account_key=$1", [account])).rows[0];
    return { binding, instance, held, attempts, budget };
  }

  it("admits a new claim after a known-settled provider error and index backoff", async () => {
    const f = await seed(randomUUID(), "Retryable canonical document");
    let physical = 0;
    const t = fixture(async () => {
      if (++physical === 1) throw new Error("Synthetic settled provider failure");
      return { data: [{ embedding: vector }] };
    });
    expect(await t.instance().drainOne()).toBe("retry");
    expect(await row(f.topicId)).toMatchObject({ status: "dirty", attempts: 1, lease_token: null });
    expect(await t.instance().drainOne()).toBe("idle");
    const first = (await t.attempts())[0];
    expect(first.completed_at).toBeInstanceOf(Date);
    await due(f.topicId);
    expect(await t.instance().drainOne()).toBe("ready");
    expect(await row(f.topicId)).toMatchObject({ status: "ready", attempts: 2 });
    expect(t.binding.run).toHaveBeenCalledTimes(2);
    const rows = await t.attempts();
    expect(rows).toHaveLength(2);
    expect(rows[1].document_key).toBe(first.document_key);
    expect(rows[1].occurrence_key).not.toBe(first.occurrence_key);
    expect(rows[1].completed_at).toBeInstanceOf(Date);
    expect(await t.budget()).toMatchObject({ calls: 2, reserved: String(2 * Number(first.micro_neurons)) });
  });

  it("defers later claims while the physical attempt is unknown, then allows a bounded retry after settlement", async () => {
    const f = await seed(randomUUID(), "Unknown canonical document");
    let release!: (value: unknown) => void;
    const pending = new Promise(resolve => { release = resolve; });
    let physical = 0;
    const t = fixture(async () => ++physical === 1 ? pending : { data: [{ embedding: vector }] });
    try {
      expect(await t.instance().drainOne()).toBe("retry");
      expect(await row(f.topicId)).toMatchObject({ status: "dirty", attempts: 1 });
      expect((await t.attempts())[0].completed_at).toBeNull();
      await due(f.topicId);
      expect(await t.instance().drainOne()).toBe("retry");
      expect(await row(f.topicId)).toMatchObject({ status: "dirty", attempts: 1 });
      expect(t.binding.run).toHaveBeenCalledOnce();
      expect(await t.budget()).toMatchObject({ calls: 1 });
      expect(await t.attempts()).toHaveLength(1);
      release({ data: [{ embedding: vector }] });
      await Promise.all(t.held);
      expect((await t.attempts())[0].completed_at).toBeInstanceOf(Date);
      await due(f.topicId);
      expect(await t.instance().drainOne()).toBe("ready");
      expect(await row(f.topicId)).toMatchObject({ status: "ready", attempts: 2 });
      expect(t.binding.run).toHaveBeenCalledTimes(2);
      expect(await t.budget()).toMatchObject({ calls: 2 });
    } finally { release(null); await Promise.all(t.held); }
  });

  it("keeps known-settled retries bounded and terminal at the existing index limit", async () => {
    const f = await seed(randomUUID(), "Exhausted canonical document");
    const t = fixture(async () => { throw new Error("Synthetic settled provider failure"); });
    for (let n = 1; n <= RETRIEVAL_MAX_ATTEMPTS; n++) {
      expect(await t.instance().drainOne()).toBe(n < RETRIEVAL_MAX_ATTEMPTS ? "retry" : "terminal");
      expect((await row(f.topicId)).attempts).toBe(n);
      if (n < RETRIEVAL_MAX_ATTEMPTS) await due(f.topicId);
    }
    expect(await row(f.topicId)).toMatchObject({ status: "terminal", embedding: null, lease_token: null });
    expect(await t.instance().drainOne()).toBe("idle");
    const rows = await t.attempts();
    expect(rows).toHaveLength(RETRIEVAL_MAX_ATTEMPTS);
    expect(new Set(rows.map(item => item.document_key)).size).toBe(1);
    expect(new Set(rows.map(item => item.occurrence_key)).size).toBe(RETRIEVAL_MAX_ATTEMPTS);
    expect(rows.every(item => item.completed_at instanceof Date)).toBe(true);
    expect(t.binding.run).toHaveBeenCalledTimes(RETRIEVAL_MAX_ATTEMPTS);
    expect(await t.budget()).toMatchObject({ calls: RETRIEVAL_MAX_ATTEMPTS });
  });
});

it("U5 uses one registered vector space for admitted document and query adapters", async () => {
  const f = await seed(randomUUID(), "Bounded canonical document");
  const models: string[] = [];
  const admission = new WorkersAiAdmissionStore(database, providerPolicy);
  const background = new WorkersAiProvider({ run: async (name, payload) => {
    models.push(name);
    expect(payload).toHaveProperty("dimensions", 256);
    expect(JSON.stringify(payload)).toContain("title: Bounded canonical document | text:");
    return { data: [{ embedding: vector }] };
  } }, providerPolicy, "synthetic-u5-only-secret-at-least-32-bytes", admission, null, async () => true);
  const index = new ForumRetrievalIndex(database, background);
  expect(await index.drainOne()).toBe("ready");
  const actor = randomUUID();
  const lookup = (expected: string) => createForumFixtureSemanticLookup(database, new WorkersAiProvider({ run: async (name, payload) => {
    models.push(name);
    expect(payload).toHaveProperty("input", ["task: search result | query: " + expected]);
    return { data: [{ embedding: vector }] };
  } }, providerPolicy, "synthetic-u5-only-secret-at-least-32-bytes", admission, actor, async () => true));
  const clock = vi.spyOn(Date, "now").mockReturnValue(1_796_000_000_000);
  try {
    const hits = await lookup("paraphrase").lookup("forum", "paraphrase", new AbortController().signal);
    expect(hits.map(hit => hit.topicId)).toEqual([f.topicId]);
    // Direct Search and Help share the same query embedding occurrence, not
    // results or scope. A distinct query can still use the shared provider.
    expect(await lookup("paraphrase").lookup("help", " paraphrase ", new AbortController().signal)).toEqual([]);
    expect(models).toEqual(["@cf/google/embeddinggemma-2", "@cf/google/embeddinggemma-2"]);
    expect(await lookup("independent").lookup("help", "independent", new AbortController().signal)).toEqual([]);
    expect(models).toEqual(["@cf/google/embeddinggemma-2", "@cf/google/embeddinggemma-2", "@cf/google/embeddinggemma-2"]);
  } finally { clock.mockRestore(); }
  expect((await index.readCurrent([f.topicId]))[0].source.title).toBe(f.title);
  await topicVisibility(f, true, 0);
  expect(await index.readCurrent([f.topicId])).toEqual([]);
});

describe("FINAL-F01 output after a late persisted-session gate", () => {
  it.each(["none", "hide", "edit"] as const)("pre-egress %s rechecks public evidence after dispatch authorization and the late actor read", async mutation => {
    const topic = await seed(randomUUID(), "Current public inference evidence"), actor = randomUUID(), sessionId = randomUUID();
    const now = new Date();
    const session: AuthSession = {
      user: { id: actor, name: "Egress actor", email: actor + "@egress.invalid", emailVerified: true, createdAt: now, updatedAt: now },
      session: { id: sessionId, token: randomUUID(), userId: actor, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 600_000) },
    };
    await client.query('insert into "user"(id,name,email) values($1,$2,$3)', [actor, session.user.name, session.user.email]);
    await client.query('insert into "session"(id,token,user_id,expires_at,updated_at) values($1,$2,$3,$4,$5)',
      [sessionId, session.session.token, actor, session.session.expiresAt, now]);
    const original = await buildRetrievalIndexDocument((await readPublicRetrievalSources(database, [topic.topicId]))[0]);
    expect(original).not.toBeNull();
    const newClient = (connection: string) => new Client({ connectionString: connection, options });
    const account = { ...providerPolicy, account: "f01-egress-" + actor };
    const admission = new WorkersAiAdmissionStore(database, account);
    const start = admission.startDispatch.bind(admission);
    let armed = false, gateReads = 0, sourceProofs = 0;
    admission.startDispatch = async (...args) => { armed = await start(...args); return armed; };
    const run = vi.fn(async () => ({ choices: [{ message: { content: JSON.stringify({ text: "Current public explanation.", evidenceIds: ["e0"] }) }, finish_reason: "stop" }] }));
    const provider = new WorkersAiProvider({ run }, account, "synthetic-pre-egress-identity-key-only", admission, actor, async () => {
      await createHyperdriveConsultantAdmission(url!, newClient)(actor);
      const valid = await createHyperdriveConsultantSessionFreshness(url!, newClient)(session);
      if (armed) {
        gateReads++;
        if (mutation === "hide") await topicVisibility(topic, true, 0);
        if (mutation === "edit") await repository.reviseTopicTitle(topic.topicId, topic.titleRevisionId,
          { id: randomUUID(), originalContent: "Revised before physical inference", sourceLocale: "en" }, "index-author");
      }
      return valid;
    });
    provider.bindTurn(randomUUID(), randomUUID());
    try {
      const output = await provider.generate({ locale: "en", question: "What is this topic about?",
        evidence: [{ id: "e0", text: "Current public inference evidence" }] }, async () => {
        sourceProofs++;
        const current = await readPublicRetrievalSources(database, [topic.topicId]);
        const document = current.length === 1 ? await buildRetrievalIndexDocument(current[0]) : null;
        return !!document && document.sourceSignature === original!.sourceSignature && document.inputDigest === original!.inputDigest;
      });
      expect(gateReads).toBe(1); // The mutation site is reached before AND after correction.
      expect(sourceProofs).toBe(1);
      expect(run).toHaveBeenCalledTimes(mutation === "none" ? 1 : 0);
      if (mutation === "none") expect(output?.text).toBe("Current public explanation.");
      else expect(output).toBeNull();
      await provider.endTurn();
      // A provably undispatched child settles without refunding admission.
      expect((await client.query("select count(*)::int n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(0);
    } finally {
      await provider.endTurn();
      await client.query('delete from "user" where id=$1', [actor]);
    }
  });

  it("shares one fresh read-only snapshot across authority, measures, source and nested native readers", async () => {
    const actor = randomUUID(), token = randomUUID(), sessionId = randomUUID(), measure = randomUUID();
    const now = new Date(), topic = await seed(randomUUID(), "Original coherent source");
    const session: AuthSession = {
      user: { id: actor, name: "Snapshot actor", email: actor + "@snapshot.invalid", emailVerified: true, createdAt: now, updatedAt: now },
      session: { id: sessionId, token, userId: actor, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 600_000) },
    };
    await client.query('insert into "user"(id,name,email) values($1,$2,$3)', [actor, session.user.name, session.user.email]);
    await client.query('insert into "session"(id,token,user_id,expires_at,updated_at) values($1,$2,$3,$4,$5)',
      [sessionId, token, actor, session.session.expiresAt, now]);
    let snapshotClient: PoolClient | undefined;
    const boundary = createHyperdriveForumOutputBoundary(url!, undefined, connection => {
      const owned = new Pool({ connectionString: connection, options, max: 1 });
      owned.on("acquire", current => { snapshotClient = current; });
      return owned;
    });
    try {
      await boundary(session, async snapshot => {
        expect((await snapshotClient!.query("select current_setting('transaction_isolation') isolation,current_setting('transaction_read_only') readonly")).rows)
          .toEqual([{ isolation: "repeatable read", readonly: "on" }]);
        expect(snapshot.authorization.effectivePermissions).toContain("forum.topic.create");
        expect(snapshot.restrictions.size).toBe(0);
        // These are real concurrent writes on a different connection. The
        // final view must not combine post-change authority with old evidence.
        await repository.reviseTopicTitle(topic.topicId, topic.titleRevisionId,
          { id: randomUUID(), originalContent: "Changed coherent source", sourceLocale: "en" }, "index-author");
        await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [actor]);
        await client.query(`insert into user_measures(id,target_user_id,issuer_user_id,issuer_authority_floor,create_fingerprint,initial_reason)
          values($1,$2,'index-moderator',1,$3,'Concurrent snapshot control')`, [measure, actor, "e".repeat(64)]);
        await client.query("insert into user_measure_restrictions(measure_id,restriction_key) values($1,'topics.create')", [measure]);
        expect((await snapshot.publicSources([topic.topicId]))[0].title).toBe("Original coherent source");
        expect((await snapshot.reader.readTopicPage(topic.topicId))?.title.originalContent).toBe("Original coherent source");
      });
      // A subsequent final operation starts a NEW view, with every new fact.
      await boundary(session, async snapshot => {
        expect(snapshot.authorization.effectivePermissions).not.toContain("forum.topic.create");
        expect(snapshot.restrictions.has("topics.create")).toBe(true);
        expect((await snapshot.publicSources([topic.topicId]))[0].title).toBe("Changed coherent source");
        expect((await snapshot.reader.readTopicPage(topic.topicId))?.title.originalContent).toBe("Changed coherent source");
      });
    } finally {
      await client.query("delete from user_measure_restrictions where measure_id=$1", [measure]);
      await client.query("delete from user_measures where id=$1", [measure]);
      await client.query('delete from "user" where id=$1', [actor]);
    }
  });

  type Surface = "search" | "help" | "discovery" | "summary" | "report" | "placement" | "editor" | "select" | "catalog" | "watch" | "save";
  const cases = [
    ...(["search", "help", "discovery", "summary"] as const).flatMap(surface =>
      (["none", "hide", "edit"] as const).map(mutation => ({ surface, mutation }))),
    ...(["none", "hide", "restrict"] as const).map(mutation => ({ surface: "report" as const, mutation })),
    ...(["none", "rename", "restrict"] as const).map(mutation => ({ surface: "placement" as const, mutation })),
    ...(["none", "hide", "edit", "restrict"] as const).map(mutation => ({ surface: "editor" as const, mutation })),
    ...(["none", "select-answer", "hide-reply"] as const).map(mutation => ({ surface: "select" as const, mutation })),
    ...(["native-hide", "native-edit", "restrict"] as const).map(mutation => ({ surface: "help" as const, mutation })),
    ...(["search", "help", "discovery", "summary"] as const).map(surface => ({ surface, mutation: "session" as const })),
    ...(["discovery", "summary"] as const).map(surface => ({ surface, mutation: "permission" as const })),
    { surface: "report" as const, mutation: "hide-post" as const },
    ...(["none", "session", "permission"] as const).map(mutation => ({ surface: "catalog" as const, mutation })),
    ...(["watch", "save"] as const).flatMap(surface => (["none", "state"] as const).map(mutation => ({ surface, mutation }))),
  ];

  it.each(cases)("$surface / $mutation never publishes a pre-gate source or obsolete action", async ({ surface, mutation }) => {
    const actor = randomUUID(), section = randomUUID(), token = randomUUID(), sessionId = randomUUID();
    const marker = "F01NATIVE" + randomUUID().replaceAll("-", "");
    const oldTitle = "F01_PUBLIC_SOURCE_" + randomUUID().replaceAll("-", "");
    const oldSectionName = "F01_SECTION_" + randomUUID().replaceAll("-", "");
    const oldTag = "f01" + randomUUID().replaceAll("-", "");
    const now = new Date();
    const session: AuthSession = {
      user: { id: actor, name: "Final fence actor", email: actor + "@final.invalid", emailVerified: true, createdAt: now, updatedAt: now },
      session: { id: sessionId, token, userId: actor, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 600_000) },
    };
    await client.query('insert into "user"(id,name,email) values($1,$2,$3)', [actor, session.user.name, session.user.email]);
    await client.query('insert into "session"(id,token,user_id,expires_at,updated_at) values($1,$2,$3,$4,$5)',
      [sessionId, token, actor, session.session.expiresAt, now]);
    if (surface === "catalog") await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'admin.history.read','allow')", [actor]);
    await repository.createSection({ id: section, categoryId: "index-category", name: oldSectionName });
    const scope = surface === "help" ? HELP_SOLUTIONS_SERVICE_SECTION_ID : section;
    const target = await seed(randomUUID(), oldTitle, scope, surface === "editor" ? [{ key: oldTag, name: oldTag }] : []);
    const native = await seed(randomUUID(), marker, scope);
    let reply: { postId: string; bodyRevisionId: string } | undefined;
    if (surface === "select") {
      const postId = randomUUID(), bodyRevisionId = randomUUID();
      await repository.createPost({ id: postId, topicId: target.topicId, authorId: "index-author",
        bodyRevision: { id: bodyRevisionId, originalContent: "Visible candidate answer", sourceLocale: "en" } });
      reply = { postId, bodyRevisionId };
      await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.solution.manageAny','allow')", [actor]);
    }
    const index = model("fixture:final-output");
    expect(await index.drainOne()).toBe("ready");
    expect(await index.drainOne()).toBe("ready");
    const ready = (await readForumRetrievalSnapshot(database, [target.topicId], surface === "help" ? "help" : "forum", "fixture:final-output")).current[0];
    expect(ready).toBeDefined();
    const newClient = (connection: string) => new Client({ connectionString: connection, options });
    const newPool = (connection: string) => new Pool({ connectionString: connection, options, max: 1 });
    const fresh = createHyperdriveConsultantSessionFreshness(url!, newClient);
    const entered = deferredLookup(), release = deferredLookup();
    let dispatches = 0;

    async function invoke(paused: boolean) {
      const context = new RouterContextProvider();
      let closed = false, hydrated = false, stopped = false;
      const persistedSession = async (current: AuthSession) => {
        const valid = await fresh(current); // Production PG credential + AccountState read.
        if (paused && !stopped && (surface === "search" || surface === "help" ? hydrated : closed)) {
          stopped = true;
          entered.resolve();
          await release.promise; // Hold the real read's ACK, not its boolean result.
        }
        return valid;
      };
      context.set(authSessionContext, session);
      context.set(localeContext, { translationLocale: "en", fallbackLocales: [], direction: "ltr",
        formatting: { locale: "en", timeZone: "UTC" }, nativeName: "English", presentationMetadata: {} });
      context.set(authorizationOwnerContext, undefined);
      const authorization = withForumAdministrativeRestrictions(createHyperdriveAuthorization(url!, newPool), url!, newPool);
      context.set(authorizationContext, surface === "catalog" ? { ...authorization, forUser: id => {
        const resolver = authorization.forUser(id);
        return { ...resolver, resolve: async () => {
          const value = await resolver.resolve();
          if (paused && !stopped) { stopped = true; entered.resolve(); await release.promise; }
          return value;
        } };
      } } : authorization);
      context.set(forumRetrievalFreshAuthorizationContext, createFreshForumAuthorization(url!, newPool));
      context.set(forumRetrievalSessionFreshnessContext, persistedSession);
      context.set(forumRetrievalAdmissionContext, createHyperdriveConsultantAdmission(url!, newClient));
      context.set(userMeasureContext, { activeRestrictions: (id: string) => new PostgresUserMeasureReader(pool, undefined).activeRestrictions(id) } as UserMeasureCapability);
      context.set(forumReaderContext, repository);
      context.set(forumOutputBoundaryContext, createHyperdriveForumOutputBoundary(url!, undefined, newPool));
      context.set(forumRetrievalContext, new ForumRetrievalService(repository, {
        fixture: { modelId: "fixture:final-output", lookup: async () => {
          dispatches++;
          return [{ ...ready, similarity: 0.99 }];
        } },
        readSnapshot: async (ids, corpus, modelId) => {
          const snapshot = await readForumRetrievalSnapshot(database, ids, corpus, modelId);
          hydrated = true;
          return snapshot;
        },
      }));
      const deps = createConsultantDependencies(context, createHyperdriveConsultantAdmission(url!, newClient), true);
      context.set(consultantDependenciesContext, deps);
      const provider = new WorkersAiProvider({ run: async (_model, input) => {
        dispatches++;
        const evidence = JSON.parse((input.messages as { content: string }[])[1].content).evidence;
        return { choices: [{ message: { content: JSON.stringify({ text: "Summary: " + evidence[0].text, evidenceIds: ["e0", "e1"] }) }, finish_reason: "stop" }] };
      } }, { ...providerPolicy, account: "final-" + actor }, "synthetic-final-fence-key-at-least-32-bytes",
      new WorkersAiAdmissionStore(database, providerPolicy), actor, async () => {
        await deps.assertActive(actor);
        return (await deps.disclosure(actor, true)).complete && await deps.freshSession(session);
      });
      const finish = provider.endTurn.bind(provider);
      provider.endTurn = () => { closed = true; return finish(); };
      context.set(consultantProviderContext, surface === "catalog" ? null : provider);
      const origin = "https://forum.example";
      const binding = await consultantSessionBinding(session);
      const headers = { Origin: origin, "Content-Type": "application/json",
        [CONSULTANT_EXPECTED_ACTOR_HEADER]: encodeURIComponent(actor), [CONSULTANT_EXPECTED_SESSION_HEADER]: binding! };
      if (surface === "search") {
        const response = await searchRelated({ context, params: { locale: "en" }, request: new Request(origin + "/en/search/related", {
          method: "POST", headers, body: JSON.stringify({ query: marker }),
        }) });
        expect(response.status).toBe(paused && mutation === "session" ? 401 : 200);
        return await response.json();
      }
      if (surface === "help") {
        const body = new FormData();
        body.set("intent", "checkSimilarHelpQuestions"); body.set("title", marker); body.set("body", ""); body.set("tags", "");
        body.set(HELP_RETRIEVAL_REQUEST_FIELD, randomUUID()); body.set(HELP_RETRIEVAL_BINDING_FIELD, binding!);
        const result = await helpSolutionsCategoryAction({ context, params: { locale: "en", categoryId: "help-solutions" },
          request: new Request(origin + "/en/categories/help-solutions", { method: "POST", headers: { Origin: origin }, body }) });
        if ("init" in result) expect(result.init?.status).toBe(paused && mutation === "session" ? 401
          : paused && mutation === "restrict" ? 403 : 200);
        return "data" in result ? result.data : result;
      }
      const input: ConsultantRequest = { consultationId: randomUUID(), turnId: randomUUID(),
        question: surface === "discovery" ? "Find a topic about " + marker : surface === "summary" ? "What is this topic about?"
          : surface === "editor" ? "Suggest tags for " + marker : surface === "select" ? "select best answer"
          : surface === "watch" ? "watch this topic" : surface === "save" ? "save this topic" : surface === "report" ? "report message" : surface === "catalog" ? "Where is admin history?" : "where to ask a question",
        page: surface === "placement" ? { kind: "section", sectionId: section }
          : surface === "editor" ? { kind: "editor", destination: "section", sectionId: section, tagIds: [] }
          : { kind: "topic", topicId: target.topicId, ...(mutation === "hide-post" ? { postId: target.postId } : {}) },
      };
      const response = await consultantAction({ context, request: new Request(origin + "/en/consultant", {
        method: "POST", headers, body: JSON.stringify(input),
      }) });
      expect(response.status).toBe(paused && mutation === "session" ? 401 : 200);
      return await response.json();
    }
    const present = (body: unknown, kind: Surface) => {
      const json = JSON.stringify(body);
      return kind === "placement" ? json.includes(oldSectionName) && json.includes("consultantPlacement")
        : kind === "catalog" ? json.includes("/en/admin/history")
        : kind === "editor" ? json.includes(oldTag)
        : kind === "summary" ? json.includes('"answer"') && json.includes(oldTitle)
        : json.includes("/topics/" + target.topicId);
    };
    let pending: ReturnType<typeof invoke> | undefined;
    try {
      expect(present(await invoke(false), surface)).toBe(true); // Non-vacuous positive control.
      const before = dispatches;
      pending = invoke(true);
      await Promise.race([entered.promise, pending.then(() => { throw Error("Output returned before the late PG gate"); })]);
      expect(dispatches - before).toBe(["report", "placement", "select", "catalog", "watch", "save"].includes(surface) ? 0 : 1);
      if (mutation === "hide") await topicVisibility(target, true, 0);
      if (mutation === "edit") await repository.reviseTopicTitle(target.topicId, target.titleRevisionId,
        { id: randomUUID(), originalContent: "Changed public source", sourceLocale: "en" }, "index-author");
      if (mutation === "state") {
        if (surface === "watch") await repository.setTopicWatch({ topicId: target.topicId, actorId: actor, watching: true });
        else await repository.setTopicBookmark({ topicId: target.topicId, actorId: actor, bookmarked: true });
      }
      if (mutation === "rename") await client.query("update forum_sections set name=$2 where id=$1", [section, "Changed section"]);
      if (mutation === "session") await client.query('delete from "session" where id=$1', [sessionId]);
      if (mutation === "permission") {
        if (surface === "catalog") await client.query("update authz_user_permission_overrides set effect='deny' where user_id=$1 and permission_key='admin.history.read'", [actor]);
        else await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [actor]);
      }
      if (mutation === "native-hide") await topicVisibility(native, true, 0);
      if (mutation === "native-edit") await repository.reviseTopicTitle(native.topicId, native.titleRevisionId,
        { id: randomUUID(), originalContent: "Changed native lexical source", sourceLocale: "en" }, "index-author");
      if (mutation === "select-answer") await service.selectBestAnswer(target.topicId, reply!.postId, "index-author");
      if (mutation === "hide-reply") await service.setPostVisibility({ topicId: target.topicId, postId: reply!.postId,
        actorId: "index-moderator", hidden: true, expectedVisibilityVersion: 0, expectedRevisionId: reply!.bodyRevisionId, reason: "Late candidate removal" });
      if (mutation === "hide-post") await postVisibility(target, true, 0);
      if (mutation === "restrict") {
        const measure = randomUUID();
        await client.query(`insert into user_measures(id,target_user_id,issuer_user_id,issuer_authority_floor,create_fingerprint,initial_reason)
          values($1,$2,'index-moderator',1,$3,'Final gate restriction')`, [measure, actor, "f".repeat(64)]);
        await client.query("insert into user_measure_restrictions(measure_id,restriction_key) values($1,$2)",
          [measure, surface === "report" ? "complaints.submit" : "topics.create"]);
      }
      release.resolve();
      const body = await pending;
      expect(dispatches - before).toBe(["report", "placement", "select", "catalog", "watch", "save"].includes(surface) ? 0 : 1); // No inference retry.
      if (mutation === "none") expect(present(body, surface)).toBe(true);
      else if (mutation === "native-hide" || mutation === "native-edit") {
        expect(JSON.stringify(body)).not.toContain(native.topicId);
        // The user's submitted draft/title remains intact. Only published
        // topic results/evidence must lose the obsolete lexical match.
        const output = body as Record<string, unknown>;
        expect(JSON.stringify([output.results, output.related])).not.toContain(marker);
        expect(present(body, surface)).toBe(true);
      } else if (mutation === "edit" && surface !== "editor") expect(JSON.stringify(body)).not.toContain(oldTitle);
      else expect(present(body, surface)).toBe(false);
      expect((await repository.search(marker)).some(item => item.id === native.topicId))
        .toBe(!["native-hide", "native-edit"].includes(mutation));
      if (surface === "help" && !["native-hide", "native-edit", "restrict", "session"].includes(mutation))
        expect(JSON.stringify(body)).toContain(native.topicId);
    } finally {
      release.resolve();
      await pending?.catch(() => undefined);
      await client.query("delete from user_measure_restrictions where measure_id in (select id from user_measures where target_user_id=$1)", [actor]);
      await client.query("delete from user_measures where target_user_id=$1", [actor]);
      await client.query('delete from "user" where id=$1', [actor]);
    }
  });
});

describe("FINAL-F01-R1 coherent physical egress", () => {
  it.each([
    ...(["none", "session", "disclosure", "hide", "edit"] as const).map(mutation => ({ surface: "summary" as const, mutation })),
    ...(["none", "create-permission", "create-restriction"] as const).map(mutation => ({ surface: "editor" as const, mutation })),
  ])("proves current $surface authority/source together after a late PG gate: $mutation", async ({ surface, mutation }) => {
      const actor = randomUUID(), sessionId = randomUUID(), now = new Date(), measure = randomUUID();
      const session: AuthSession = {
        user: { id: actor, name: "Current proof", email: actor + "@r2.invalid", emailVerified: true, createdAt: now, updatedAt: now },
        session: { id: sessionId, token: randomUUID(), userId: actor, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 600_000) },
      };
      await client.query('insert into "user"(id,name,email) values($1,$2,$3)', [actor, session.user.name, session.user.email]);
      await client.query('insert into "session"(id,token,user_id,expires_at,updated_at) values($1,$2,$3,$4,$5)',
        [sessionId, session.session.token, actor, session.session.expiresAt, now]);
      await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'admin.history.read','allow')", [actor]);
      const target = await seed(randomUUID(), "Current coherent egress evidence", "index-section", [{ key: "r2-current", name: "R2 current" }]);
      const newClient = (connection: string) => new Client({ connectionString: connection, options });
      const newPool = (connection: string) => new Pool({ connectionString: connection, options, max: 1 });
      const context = new RouterContextProvider();
      context.set(authSessionContext, session);
      context.set(localeContext, { translationLocale: "en", fallbackLocales: [], direction: "ltr", formatting: { locale: "en", timeZone: "UTC" }, nativeName: "English", presentationMetadata: {} });
      context.set(forumReaderContext, repository);
      context.set(userMeasureContext, { activeRestrictions: (id: string) => new PostgresUserMeasureReader(pool, undefined).activeRestrictions(id) } as UserMeasureCapability);
      context.set(authorizationOwnerContext, undefined);
      context.set(authorizationContext, withForumAdministrativeRestrictions(createHyperdriveAuthorization(url!, newPool), url!, newPool));
      context.set(forumRetrievalFreshAuthorizationContext, createFreshForumAuthorization(url!, newPool));
      context.set(forumRetrievalSessionFreshnessContext, createHyperdriveConsultantSessionFreshness(url!, newClient));
      context.set(forumOutputBoundaryContext, createHyperdriveForumOutputBoundary(url!, undefined, newPool));
      const deps = createConsultantDependencies(context, createHyperdriveConsultantAdmission(url!, newClient), true);
      const expected = await deps.disclosure(actor, true);
      const original = await buildRetrievalIndexDocument((await readPublicRetrievalSources(database, [target.topicId]))[0]);
      const admission = new WorkersAiAdmissionStore(database, { ...providerPolicy, account: "r2-" + actor });
      const dispatch = admission.startDispatch.bind(admission), entered = deferredLookup(), release = deferredLookup();
      let armed = false, authorityProofs = 0, sourceProofs = 0;
      admission.startDispatch = async (...args) => {
        const result = await dispatch(...args);
        // Real native proof ACK held after source materialization and dispatch
        // admission; the final operation must start after this unrelated wait.
        await client.query('select id from "session" where id=$1', [sessionId]);
        armed = true; entered.resolve(); await release.promise;
        return result;
      };
      const run = vi.fn(async (model: string) => model.includes("embedding") ? { data: [{ embedding: vector }] } : ({ choices: [{ message: { content: JSON.stringify({ text: "Current explanation.", evidenceIds: ["e0"] }) }, finish_reason: "stop" }] }));
      const { requestUserAiEgressFence } = await import("../../app/consultant/dependencies.server");
      const provider = new WorkersAiProvider({ run }, { ...providerPolicy, account: "r2-" + actor },
        "synthetic-r2-coherent-proof-key-only", admission, actor, async () => {
          authorityProofs++;
          await deps.assertActive(actor);
          return (await deps.disclosure(actor, true)).complete && await deps.freshSession(session);
        }, undefined, undefined, requestUserAiEgressFence(deps, session, () => expected));
      provider.bindTurn(randomUUID(), randomUUID(), expected);
      context.set(consultantProviderContext, provider);
      context.set(forumRetrievalContext, new ForumRetrievalService(repository, {
        fixture: createForumFixtureSemanticLookup(database, provider),
        readSnapshot: (ids, scope, modelId) => readForumRetrievalSnapshot(database, ids, scope, modelId),
      }));
      const { suggestConsultantEditor } = await import("../../app/consultant/discovery.server");
      const pending = surface === "editor" ? suggestConsultantEditor({ consultationId: randomUUID(), turnId: randomUUID(),
        question: "Suggest tags for Current coherent egress evidence", page: { kind: "editor", destination: "section", sectionId: "index-section", tagIds: [] } }, actor, expected, deps)
        : provider.generate({ locale: "en", question: "What is this topic about?",
        evidence: [{ id: "e0", text: "Current coherent egress evidence" }] }, async snapshot => {
          sourceProofs++;
          // The production egress caller receives the very same authority view.
          expect(snapshot).toBeDefined();
          expect(snapshot!.authorization.effectivePermissions).toContain("forum.topic.create");
          expect(snapshot!.restrictions.has("topics.create")).toBe(false);
          const sources = await snapshot!.publicSources([target.topicId]);
          const document = sources.length === 1 ? await buildRetrievalIndexDocument(sources[0]) : null;
          return !!document && document.sourceSignature === original!.sourceSignature && document.inputDigest === original!.inputDigest;
        });
      try {
        await Promise.race([entered.promise, pending.then(() => { throw Error("Egress did not reach the native gate"); })]);
        expect(armed).toBe(true); expect(authorityProofs).toBeGreaterThan(0); expect(run).not.toHaveBeenCalled();
        if (mutation === "session") await client.query('delete from "session" where id=$1', [sessionId]);
        if (mutation === "disclosure") await client.query("update authz_user_permission_overrides set effect='deny' where user_id=$1 and permission_key='admin.history.read'", [actor]);
        if (mutation === "create-permission") await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [actor]);
        if (mutation === "create-restriction") {
          await client.query("insert into user_measures(id,target_user_id,issuer_user_id,issuer_authority_floor,create_fingerprint,initial_reason) values($1,$2,'index-moderator',1,$3,'R2 late restriction')", [measure, actor, "a".repeat(64)]);
          await client.query("insert into user_measure_restrictions(measure_id,restriction_key) values($1,'topics.create')", [measure]);
        }
        if (mutation === "hide") await topicVisibility(target, true, 0);
        if (mutation === "edit") await repository.reviseTopicTitle(target.topicId, target.titleRevisionId,
          { id: randomUUID(), originalContent: "Changed before coherent source proof", sourceLocale: "en" }, "index-author");
        release.resolve();
        const result = await pending;
        expect(run).toHaveBeenCalledTimes(mutation === "none" ? 1 : 0);
        expect(sourceProofs).toBe(surface === "summary" && ["none", "hide", "edit"].includes(mutation) ? 1 : 0);
        if (surface === "editor") expect(result).toEqual(mutation === "none" ? [expect.objectContaining({ resourceLabel: "r2-current" })] : []);
        else if (mutation === "none") expect(result).toMatchObject({ text: "Current explanation." });
        else expect(result).toBeNull();
        await provider.endTurn();
        expect((await client.query("select count(*)::int n from workers_ai_attempts where completed_at is null")).rows[0].n).toBe(0);
      } finally {
        release.resolve(); await pending; await provider.endTurn();
        await client.query("delete from user_measure_restrictions where measure_id=$1", [measure]);
        await client.query("delete from user_measures where id=$1", [measure]);
        await client.query('delete from "user" where id=$1', [actor]);
      }
    });
});
