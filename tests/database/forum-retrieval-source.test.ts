import { consultantPlacement } from "../../app/consultant/placement.server";
import type { ConsultantDependencies } from "../../app/consultant/dependencies.server";
import type { NavigationEvidenceCheck } from "../../app/consultant/discovery.server";
import { projectDisclosure } from "../../app/consultant/disclosure.server";
import type { ForumOutputSnapshot } from "../../db/forum-output-snapshot";
import { PostgresStructureWriter } from "../../db/forum-structure";
import { createAuthorizationCapability } from "../../db/authorization-service";
import { PostgresAuthorizationRepository } from "../../db/authorization-repository";
import { readFile, readdir } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client, Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { readPublicRetrievalSources, readStructureRetrievalIds } from "../../db/forum-retrieval-source";
import { buildRetrievalIndexDocument } from "../../db/forum-retrieval-document";
import { ForumRetrievalService } from "../../db/forum-retrieval";

const url = process.env.DATABASE_URL;
if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Disposable loopback *_test PostgreSQL is required");
const schema = "forum_retrieval_source_test";
const options = "-c search_path=" + schema;
const client = new Client({ connectionString: url, options });
const pool = new Pool({ connectionString: url, options, max: 2 });
const database = drizzle(pool);
let tick = Date.now();
const repository = new DrizzleForumRepository(database, { cooldownMs: 0, now: () => new Date(++tick) });
const retrieval = new ForumRetrievalService(repository);

beforeAll(async () => {
  await client.connect();
  await client.query("drop schema if exists " + schema + " cascade; create schema " + schema);
  for (const file of (await readdir("drizzle")).filter(name => /^\d{4}_.+\.sql$/u.test(name)).sort())
    await client.query((await readFile("drizzle/" + file, "utf8")).replaceAll('"public".', '"' + schema + '".'));
  await repository.createCategory({ id: "retrieval-category", name: "Retrieval" });
  await repository.createSection({ id: "retrieval-section", categoryId: "retrieval-category", name: "Retrieval" });
});
afterAll(async () => {
  await pool.end();
  await client.query("drop schema if exists " + schema + " cascade");
  await client.end();
});

async function seed(sectionId = "retrieval-section") {
  const actorId = crypto.randomUUID(), topicId = crypto.randomUUID(), questionId = crypto.randomUUID();
  const titleRevisionId = crypto.randomUUID(), marker = "retrieval-" + topicId;
  await client.query('insert into "user"(id,name,email) values($1,$1,$2)', [actorId, actorId + "@test.invalid"]);
  await repository.createTopicWithInitialPost({
    id: topicId, sectionId, authorId: actorId,
    titleRevision: { id: titleRevisionId, originalContent: marker, sourceLocale: "en" },
    tags: [{ key: "node", name: "Node" }],
    initialPost: { id: questionId, topicId, authorId: actorId,
      bodyRevision: { id: crypto.randomUUID(), originalContent: "original question", sourceLocale: "en" } },
  });
  async function reply(text: string) {
    const id = crypto.randomUUID();
    await repository.createPost({
      id, topicId, authorId: actorId,
      bodyRevision: { id: crypto.randomUUID(), originalContent: text, sourceLocale: "en" },
    });
    return id;
  }
  return { actorId, topicId, questionId, titleRevisionId, marker, reply };
}

describe("current public retrieval evidence in PostgreSQL", () => {
  it("samples the question and selected answer before bounded visible replies", async () => {
    const topic = await seed();
    for (let i = 0; i < 6; i++) await topic.reply("reply " + i + " " + "x".repeat(700));
    const best = await topic.reply("selected answer");
    await repository.selectBestAnswer(topic.topicId, best, topic.actorId);
    const sources = await readPublicRetrievalSources(database, [topic.topicId, "missing", topic.topicId]);
    expect(sources).toHaveLength(1);
    const source = sources[0];
    expect(source).toMatchObject({
      id: topic.topicId, titleRevisionId: topic.titleRevisionId, title: topic.marker,
      tags: ["node"], bestAnswerPostId: best, sectionId: "retrieval-section",
    });
    expect(source.posts.map(post => post.kind)).toEqual(["question", "best-answer", "reply", "reply", "reply", "reply"]);
    expect(source.posts[0].id).toBe(topic.questionId);
    expect(source.posts[1].id).toBe(best);
    expect(source.posts.filter(post => post.kind === "reply").every(post => post.excerpt.length <= 320)).toBe(true);
    expect(JSON.stringify(source)).not.toContain(topic.actorId);
    expect(await buildRetrievalIndexDocument(source)).not.toBeNull();
  });

  it("excludes hidden topics/posts and historical title revisions without changing lexical visibility", async () => {
    const topic = await seed();
    const best = await topic.reply("best answer");
    await repository.selectBestAnswer(topic.topicId, best, topic.actorId);
    const revised = await repository.editOwnTopicTitle({
      topicId: topic.topicId, actorId: topic.actorId,
      expectedRevisionId: topic.titleRevisionId, title: topic.marker + " revised",
    });
    await client.query("update forum_posts set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id in ($1,$2)", [topic.questionId, best]);
    const [source] = await readPublicRetrievalSources(database, [topic.topicId]);
    expect(source.titleRevisionId).toBe(revised.id);
    expect(source.posts).toEqual([]);
    expect(source.bestAnswerPostId).toBeNull();
    expect(await retrieval.lexicalSearch({ scope: "forum", query: topic.marker }))
      .toMatchObject({ scope: "forum", items: [{ id: topic.topicId }] });
    await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1", [topic.topicId]);
    expect(await readPublicRetrievalSources(database, [topic.topicId])).toEqual([]);
    expect(await retrieval.lexicalSearch({ scope: "forum", query: topic.marker }))
      .toEqual({ scope: "forum", items: [] });
    await client.query("update forum_topics set is_hidden=false,visibility_version=2,visibility_changed_at=now() where id=$1", [topic.topicId]);
    await client.query("update forum_posts set is_hidden=false,visibility_version=2,visibility_changed_at=now() where id in ($1,$2)", [topic.questionId, best]);
    const [restored] = await readPublicRetrievalSources(database, [topic.topicId]);
    expect(restored.posts.map(post => post.id)).toEqual([topic.questionId, best]);
    expect(restored.bestAnswerPostId).toBe(best);
  });

  it("confines Help evidence and delegates Help lexical search to its existing corpus", async () => {
    const ordinary = await seed();
    const help = await seed(HELP_SOLUTIONS_SERVICE_SECTION_ID);
    const sources = await readPublicRetrievalSources(database, [ordinary.topicId, help.topicId], "help");
    expect(sources.map(source => source.id)).toEqual([help.topicId]);
    expect(sources[0].sectionId).toBeNull();
    const query = { title: help.marker, body: "original question", tags: ["node"] };
    expect(await retrieval.lexicalSearch({ scope: "help", query }))
      .toEqual({ scope: "help", items: await repository.searchHelpSolutionsSimilar(query) });
  });
});

it("uses canonical current structure names immediately on rename without vector reindex or lexical widening", async () => {
  const item = await seed();
  const service = new ForumRetrievalService(repository, {
    readStructureMatches: (query, scope) => readStructureRetrievalIds(database, query, scope),
    readSnapshot: async (ids, scope) => ({ sources: await readPublicRetrievalSources(database, ids, scope), current: [] }),
  });
  const original = await buildRetrievalIndexDocument((await readPublicRetrievalSources(database, [item.topicId]))[0]);
  const sectionName = "CurrentSection" + crypto.randomUUID();
  const categoryName = "CurrentCategory" + crypto.randomUUID();
  await client.query("update forum_sections set name=$1 where id='retrieval-section'", [sectionName]);
  await client.query("update forum_categories set name=$1 where id='retrieval-category'", [categoryName]);
  expect(await repository.search(sectionName)).toEqual([]);
  let found = await service.hybridSearch({ scope: "forum", query: sectionName, limit: 50 }, 16);
  expect(found.lexical.items).toEqual([]);
  expect(found.ranked.find(hit => hit.source.id === item.topicId)?.reason).toEqual({ kind: "section", text: sectionName });
  const renamed = "RenamedSection" + crypto.randomUUID();
  await client.query("update forum_sections set name=$1 where id='retrieval-section'", [renamed]);
  expect((await service.hybridSearch({ scope: "forum", query: sectionName, limit: 50 }, 16)).ranked).toEqual([]);
  found = await service.hybridSearch({ scope: "forum", query: renamed, limit: 50 }, 16);
  expect(found.ranked.some(hit => hit.source.id === item.topicId)).toBe(true);
  expect((await service.hybridSearch({ scope: "forum", query: categoryName, limit: 50 }, 16)).ranked.some(hit => hit.source.id === item.topicId)).toBe(true);
  expect(await readStructureRetrievalIds(database, renamed, "help")).toEqual([]);
  expect(await readStructureRetrievalIds(database, "unknown" + crypto.randomUUID(), "forum")).toEqual([]);
  const current = (await readPublicRetrievalSources(database, [item.topicId]))[0];
  expect(current.sectionName).toBe(renamed);
  expect(await buildRetrievalIndexDocument(current)).toEqual(original);
});


it("bounds the native public tag directory without admitting hidden-only or unused keys", async () => {
  const visible = await seed();
  const hidden = await seed();
  await client.query("insert into forum_tags(key,name) values('hidden-r3-only','Hidden only'),('unused-r3','Unused'),('public-r3','Public')");
  await client.query("insert into forum_topic_tags(topic_id,tag_key) values($1,'hidden-r3-only'),($2,'public-r3')", [hidden.topicId, visible.topicId]);
  await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1", [hidden.topicId]);
  const publicTags = await repository.readTags();
  expect(publicTags.some(tag => tag.key === "public-r3")).toBe(true);
  expect(publicTags.some(tag => ["hidden-r3-only", "unused-r3"].includes(tag.key))).toBe(false);
  expect(await repository.readTags(1)).toEqual(publicTags.slice(0, 1));
  await expect(repository.readTags(0)).rejects.toBeInstanceOf(RangeError);
  await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now() where id=$1", [visible.topicId]);
  expect((await repository.readTags()).some(tag => tag.key === "public-r3")).toBe(false);
});


it("rebuilds no-hit placement after canonical last-section moves without changing category identity", async () => {
  const { actorId } = await seed();
  await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.structure.manage','allow')", [actorId]);
  const authorization = createAuthorizationCapability(new PostgresAuthorizationRepository(pool));
  const writer = new PostgresStructureWriter(pool, authorization);
  const categoryId = crypto.randomUUID(), children = [crypto.randomUUID(), crypto.randomUUID()];
  await repository.createCategory({ id: categoryId, name: "Placement Proof" });
  for (const id of children) await repository.createSection({ id, categoryId, name: "Child" });
  const resolved = await authorization.forUser(actorId).resolve();
  const disclosure = projectDisclosure(resolved, false);
  expect(disclosure.permissions.has("forum.topic.create")).toBe(true);
  const deps = { locale: () => "en", reader: () => repository, restrictions: async () => new Set() } as unknown as ConsultantDependencies;
  const input = { consultationId: crypto.randomUUID(), turnId: crypto.randomUUID(), question: "Find a topic about Placement Proof", page: { kind: "none" as const } };
  let proof!: NavigationEvidenceCheck;
  const result = await consultantPlacement(input, "Placement Proof", actorId, disclosure, deps, true, check => { proof = check; });
  expect(result.cards[0].href).toBe("/en/categories/" + categoryId);
  // The real native readers supply the candidate/final views; no provider or
  // account-fence behavior is replaced by this focused placement proof.
  const snapshot: ForumOutputSnapshot = { authorization: resolved, restrictions: new Set(), reader: repository,
    publicSources: ids => readPublicRetrievalSources(database, ids) };
  expect(await proof(snapshot)).toBe(true);
  for (const [index, sectionId] of children.entries()) {
    const version = (await client.query("select version::text from forum_structure_state where id=1")).rows[0].version;
    await writer.moveSection(actorId, sectionId, { expectedCategoryId: categoryId, targetCategoryId: "retrieval-category", expectedStructureVersion: version });
    const category = await repository.readCategory(categoryId);
    expect(category).toMatchObject({ id: categoryId, name: "Placement Proof" });
    expect(category!.sections).toHaveLength(1 - index);
    const checked = await proof(snapshot);
    if (index === 0) expect(checked).toBe(true);
    else expect(checked).toMatchObject({ replacement: { kind: "navigation", notice: "no-match",
      cards: [{ href: "/en/categories/help-solutions", instructionKey: "consultantPlacement" }] } });
  }
  const current = await consultantPlacement(input, "Placement Proof", actorId, disclosure, deps, true);
  expect(current.cards[0]).toMatchObject({ href: "/en/categories/help-solutions", instructionKey: "consultantPlacement" });
  expect(current.notice).toBe("no-match");
  expect(await proof({ ...snapshot, restrictions: new Set(["topics.create"]) })).toMatchObject({
    replacement: { notice: "no-match-read", cards: [{ href: "/en/categories/help-solutions", instructionKey: "helpSolutionsIntro" }] },
  });
});
