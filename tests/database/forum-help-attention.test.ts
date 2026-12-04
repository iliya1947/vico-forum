import { readFile, readdir } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { historicalForumMeasureAdmission } from "./historical-forum-measure-admission";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const parsed = new URL(url);
if (!["localhost", "127.0.0.1"].includes(parsed.hostname) || !parsed.pathname.endsWith("_test")) {
  throw new Error("Attention integration tests require a disposable local *_test database");
}

const schema = "forum_help_attention_test";
const client = new Client({ connectionString: url, options: `-c search_path=${schema}` });
let clock = Date.parse("2026-10-01T00:00:00Z");
const forum = new DrizzleForumRepository(drizzle(client), {
  cooldownMs: 5000,
  now: () => new Date(clock += 5001),
}, historicalForumMeasureAdmission);

beforeAll(async () => {
  await client.connect();
  await client.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
  await client.query(`set search_path to ${schema}`);
  for (const name of (await readdir("drizzle")).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort()) {
    const statement = (await readFile(`drizzle/${name}`, "utf8"))
      .replaceAll('"public".', `"${schema}".`);
    await client.query(statement);
  }
  for (const id of ["author", "reporter", "manager"]) {
    await client.query(
      `insert into "user" (id, name, email, email_verified, created_at, updated_at)
       values ($1, $1, $2, true, now(), now())`,
      [id, `${id}@example.test`],
    );
  }
  for (const id of ["unanswered", "single", "mixed", "appeal"]) {
    await forum.createTopicWithInitialPost({
      id,
      sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID,
      authorId: "author",
      titleRevision: { id: `${id}-title`, originalContent: `Question ${id}`, sourceLocale: "en" },
      initialPost: {
        id: `${id}-post`,
        topicId: id,
        authorId: "author",
        bodyRevision: { id: `${id}-body`, originalContent: `Details for ${id}`, sourceLocale: "en" },
      },
    });
  }
  await client.query(`
    insert into forum_help_signals
      (id, kind, topic_id, submitted_by_user_id, explanation, proposed_original_topic_id)
    values
      ('s1', 'needs-details', 'single', 'reporter', 'Please clarify', null),
      ('s2', 'needs-details', 'mixed', 'reporter', 'Need details', null),
      ('s3', 'duplicate', 'mixed', 'manager', null, 'unanswered')
  `);
  await client.query(`
    insert into forum_help_duplicate_relationships
      (id, duplicate_topic_id, original_topic_id, confirmed_by_user_id)
    values ('d1', 'mixed', 'unanswered', 'manager'),
           ('d2', 'appeal', 'unanswered', 'manager')
  `);
  await client.query(`
    insert into forum_help_duplicate_appeals
      (id, relationship_id, appellant_user_id, explanation)
    values ('a1', 'd1', 'author', 'I dispute this duplicate'),
           ('a2', 'd2', 'author', 'Please review the decision')
  `);
});

afterAll(async () => {
  await client.query("set search_path to public");
  await client.query(`drop schema if exists ${schema} cascade`);
  await client.end();
});

describe("Help moderator attention queue", () => {
  const all = {
    signalKinds: ["needs-details", "needs-review", "solution-outdated", "duplicate"] as const,
    appeals: true,
  };

  it("selects pending cases, duplicates mixed questions across groups and excludes merely unanswered topics", async () => {
    const page = await forum.readHelpSolutionsNeedsAttention({}, all);
    expect(page?.questions.map((question) => question.id).sort()).toEqual(["appeal", "mixed", "single"]);
    expect(page?.questions.some((question) => question.id === "unanswered")).toBe(false);
    expect(page?.questions.find((question) => question.id === "single")?.attention).toEqual({
      signals: { "needs-details": 1 },
      totalSignals: 1,
      appeal: false,
    });
    expect(page?.questions.find((question) => question.id === "mixed")?.attention).toEqual({
      signals: { "needs-details": 1, duplicate: 1 },
      totalSignals: 2,
      appeal: true,
    });
    expect(page?.questions.find((question) => question.id === "appeal")?.attention).toEqual({
      signals: {},
      totalSignals: 0,
      appeal: true,
    });
  });

  it("isolates inaccessible signal types and appeals by effective moderation permission", async () => {
    const details = await forum.readHelpSolutionsNeedsAttention({}, { signalKinds: ["needs-details"], appeals: false });
    expect(details?.questions.map((question) => question.id).sort()).toEqual(["mixed", "single"]);
    expect(details?.questions.find((question) => question.id === "mixed")?.attention).toEqual({
      signals: { "needs-details": 1 }, totalSignals: 1, appeal: false,
    });

    const appeals = await forum.readHelpSolutionsNeedsAttention({}, { signalKinds: [], appeals: true });
    expect(appeals?.questions.map((question) => question.id).sort()).toEqual(["appeal", "mixed"]);
    expect(appeals?.questions.find((question) => question.id === "mixed")?.attention).toEqual({
      signals: {}, totalSignals: 0, appeal: true,
    });
    expect((await forum.readHelpSolutionsNeedsAttention({}, { signalKinds: [], appeals: false }))?.questions).toEqual([]);
  });

  it("counts every visible pending task, while Mixed counts topics", async () => {
    expect(await forum.readHelpAttentionCounts(all)).toEqual({
      "needs-details": 2, "needs-review": 0, "solution-outdated": 0,
      duplicate: 1, appeals: 2, mixed: 1,
    });
    expect(await forum.readHelpAttentionCounts({ signalKinds: ["needs-details"], appeals: false })).toEqual({
      "needs-details": 2, "needs-review": 0, "solution-outdated": 0,
      duplicate: 0, appeals: 0, mixed: 0,
    });
    expect(await forum.readHelpAttentionCounts({ signalKinds: [], appeals: true })).toEqual({
      "needs-details": 0, "needs-review": 0, "solution-outdated": 0,
      duplicate: 0, appeals: 2, mixed: 0,
    });
  });

  it("returns full individual case records and preserves moderator visibility", async () => {
    const details = await forum.readHelpAttentionCases("needs-details", all);
    expect(details.cases.map(({ id }) => id)).toEqual(["s1", "s2"]);
    expect(details.cases[0]).toMatchObject({
      type: "signal", id: "s1", kind: "needs-details",
      submittedByUserId: "reporter", submittedByName: "reporter",
      topicId: "single", topicTitle: "Question single", explanation: "Please clarify",
      targetPostId: null, original: null,
    });
    expect(details.hasMore).toBe(false);
    expect(details.cases[0]?.createdAt).toBeInstanceOf(Date);

    const duplicate = await forum.readHelpAttentionCases("duplicate", all);
    expect(duplicate.cases).toHaveLength(1);
    expect(duplicate.cases[0]).toMatchObject({
      type: "signal", id: "s3", kind: "duplicate",
      submittedByUserId: "manager",
      original: { id: "unanswered", title: "Question unanswered" },
    });

    const appeals = await forum.readHelpAttentionCases("appeals", all);
    expect(appeals.cases.map(({ id }) => id)).toEqual(["a1", "a2"]);
    expect(appeals.cases[0]).toMatchObject({
      type: "appeal", kind: "appeal", submittedByUserId: "author",
      explanation: "I dispute this duplicate",
      original: { id: "unanswered", title: "Question unanswered" },
    });

    const mixed = await forum.readHelpAttentionCases("mixed", all);
    expect(mixed.cases.map(({ id }) => id)).toEqual(["s2", "s3"]);
    expect((await forum.readHelpAttentionCases("mixed", {
      signalKinds: ["needs-details"], appeals: false,
    })).cases).toEqual([]);
    expect((await forum.readHelpAttentionCases("duplicate", {
      signalKinds: ["needs-details"], appeals: true,
    })).cases).toEqual([]);
    expect((await forum.readHelpAttentionCases("appeals", {
      signalKinds: ["duplicate"], appeals: false,
    })).cases).toEqual([]);
    expect((await forum.readHelpAttentionCases("needs-review", {
      signalKinds: [], appeals: false,
    })).cases).toEqual([]);
    await expect(forum.readHelpAttentionCases("needs-details", all, -1))
      .rejects.toThrow(RangeError);
  });

  it("honors combined filters before attention selection and drops resolved tasks", async () => {
    expect((await forum.readHelpSolutionsNeedsAttention({ solution: "solved" }, all))?.questions).toEqual([]);
    await client.query(`
      update forum_help_signals
      set status = 'rejected', resolved_by_user_id = 'manager', resolved_at = now()
      where id = 's1'
    `);
    await client.query(`
      update forum_help_duplicate_appeals
      set status = 'rejected', resolved_by_user_id = 'manager', resolved_at = now()
      where id = 'a2'
    `);
    const remaining = await forum.readHelpSolutionsNeedsAttention({}, all);
    expect(remaining?.questions.map((question) => question.id)).toEqual(["mixed"]);
  });

  it("keeps authoritative Needs review distinct from user submissions", async () => {
    await forum.createTopicWithInitialPost({
      id: "review",
      sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID,
      authorId: "author",
      titleRevision: { id: "review-title", originalContent: "Review solution", sourceLocale: "en" },
      initialPost: {
        id: "review-question", topicId: "review", authorId: "author",
        bodyRevision: { id: "review-question-body", originalContent: "Question", sourceLocale: "en" },
      },
    });
    await forum.createPost({
      id: "review-answer", topicId: "review", authorId: "manager",
      bodyRevision: { id: "review-answer-body", originalContent: "Answer", sourceLocale: "en" },
    });
    await forum.selectBestAnswer("review", "review-answer", "author");
    await forum.markTopicSolved("review", "author");
    await forum.setHelpSolutionModeration("review", "needs-review", null, "manager", "review-answer");

    const queue = await forum.readHelpAttentionCases("needs-review", all);
    expect(queue.cases).toContainEqual(expect.objectContaining({
      type: "review-status", kind: "review-status", id: "review-answer",
      topicId: "review", topicTitle: "Review solution",
      submittedByUserId: null, submittedByName: null,
      explanation: null, targetPostId: "review-answer",
    }));
    expect((await forum.readHelpAttentionCases("needs-review", {
      signalKinds: ["duplicate"], appeals: true,
    })).cases).toEqual([]);
  });

  it("locks appeal identity when a moderator acts on a case", async () => {
    await expect(forum.resolveHelpDuplicateAppeal("mixed", "manager", "rejected", "another-appeal"))
      .rejects.toThrow("expected pending appeal");
    const stillPending = await forum.readPendingHelpDuplicateAppeal("mixed");
    expect(stillPending?.id).toBe("a1");
    await forum.resolveHelpDuplicateAppeal("mixed", "manager", "rejected", "a1");
    expect(await forum.readPendingHelpDuplicateAppeal("mixed")).toBeUndefined();
  });

  it("pages individual signals after filtering by the selected group", async () => {
    await client.query(`
      insert into "user" (id, name, email, email_verified, created_at, updated_at)
      select 'batch-' || n, 'Batch ' || n, 'batch-' || n || '@example.test', true, now(), now()
      from generate_series(1, 53) as n
    `);
    await client.query(`
      insert into forum_help_signals (id, kind, topic_id, submitted_by_user_id, explanation)
      select 'batch-signal-' || n, 'needs-details', 'unanswered', 'batch-' || n, 'Please clarify'
      from generate_series(1, 53) as n
    `);
    const first = await forum.readHelpAttentionCases("needs-details", all);
    const second = await forum.readHelpAttentionCases("needs-details", all, 1);
    expect(first.cases).toHaveLength(50);
    expect(first.hasMore).toBe(true);
    expect(second.cases).toHaveLength(4);
    expect(second.hasMore).toBe(false);
    expect(new Set([...first.cases, ...second.cases].map(({ id }) => id)).size).toBe(54);
    const mixed = await forum.readHelpAttentionCases("mixed", all);
    expect(mixed.cases.filter(({ topicId }) => topicId === "unanswered")).toHaveLength(53);
  });

  it("pages both Needs review sources in one bounded database result even on late pages", async () => {
    const base = Date.parse("2026-10-10T00:00:00.000Z");
    const createSolved = async (id: string, review: boolean) => {
      await forum.createTopicWithInitialPost({
        id, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, authorId: "author",
        titleRevision: { id: id + "-title", originalContent: id, sourceLocale: "en" },
        initialPost: { id: id + "-question", topicId: id, authorId: "author",
          bodyRevision: { id: id + "-question-body", originalContent: "Question", sourceLocale: "en" } },
      });
      await forum.createPost({ id: id + "-answer", topicId: id, authorId: "manager",
        bodyRevision: { id: id + "-answer-body", originalContent: "Answer", sourceLocale: "en" } });
      await forum.selectBestAnswer(id, id + "-answer", "author");
      await forum.markTopicSolved(id, "author");
      if (review) await forum.setHelpSolutionModeration(id, "needs-review", null, "manager", id + "-answer");
    };
    await createSolved("bounded-signals", false);
    await createSolved("bounded-review-early", true);
    await createSolved("bounded-review-late", true);
    await createSolved("bounded-hidden-review", true);
    await createSolved("bounded-hidden-topic", true);
    const statuses = [
      { id: "review-answer", time: 0 },
      { id: "bounded-review-early-answer", time: 49 },
      { id: "bounded-review-late-answer", time: 1000 },
    ];
    for (const { id, time } of statuses) {
      await client.query("update forum_posts set created_at=$1 where id=$2", [new Date(base + time), id]);
    }
    await client.query(`update forum_posts set is_hidden=true,visibility_version=1,visibility_changed_at=now()
      where id='bounded-hidden-review-answer'`);
    await client.query(`update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=now()
      where id='bounded-hidden-topic'`);
    await client.query(`
      insert into "user" (id, name, email, email_verified, created_at, updated_at)
      select 'review-batch-person-' || n, 'Review person ' || n, 'review-batch-person-' || n || '@example.test', true, now(), now()
      from generate_series(0,1050) n
    `);
    await client.query(`
      insert into forum_help_signals (id,kind,topic_id,target_post_id,submitted_by_user_id,explanation,created_at)
      select 'review-batch-signal-' || n,'needs-review','bounded-signals','bounded-signals-answer',
        'review-batch-person-' || n,'Please review', $1::timestamptz + n * interval '1 millisecond'
      from generate_series(0,1050) n
    `, [new Date(base)]);
    // Hidden selected-answer rows must not enter either source.
    await client.query(`insert into forum_help_signals
      (id,kind,topic_id,target_post_id,submitted_by_user_id,explanation,created_at)
      values ('bounded-hidden-signal','needs-review','bounded-hidden-review','bounded-hidden-review-answer','reporter','Hidden',$1),
        ('bounded-hidden-topic-signal','needs-review','bounded-hidden-topic','bounded-hidden-topic-answer','reporter','Hidden topic',$1)`,
      [new Date(base)]);
    // Tie at a page boundary: native UUID IDs, distinct microseconds within
    // one JS Date millisecond, and the existing case-type precedence.
    const tiedSignalIds = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
    for (const [index, id] of tiedSignalIds.entries()) {
      await client.query(`update forum_help_signals set id=$1,created_at=$2::timestamptz + $3 * interval '1 microsecond'
        where id=$4`, [id, new Date(base + 48), index === 0 ? 900 : 100, "review-batch-signal-" + (48 + index)]);
    }
    const expected = [
      ...statuses.map(({id,time}) => ({ id, type: "review-status", time })),
      ...Array.from({ length: 1051 }, (_, i) => ({ id: i === 48 || i === 49 ? tiedSignalIds[i - 48] : "review-batch-signal-" + i,
        type: "signal", time: i === 49 ? 48 : i })),
    ].sort((a,b) => a.time - b.time || (a.type + ":" + a.id).localeCompare(b.type + ":" + b.id, "en"));
    const queries: { query: string; params: unknown[] }[] = [];
    const loggedForum = new DrizzleForumRepository(drizzle(client, {
      logger: { logQuery(query, params) { queries.push({ query, params }); } },
    }), { cooldownMs: 5000, now: () => new Date(clock += 5001) }, historicalForumMeasureAdmission);
    for (const page of [0, 1, 19, 20, 21, 22, 10000]) {
      queries.length = 0;
      const result = await loggedForum.readHelpAttentionCases("needs-review", all, page);
      expect(result.page).toBe(page);
      expect(result.hasMore).toBe(expected.length > (page + 1) * 50);
      expect(result.cases.map(({ id, type, createdAt }) => ({ id, type, time: createdAt.getTime() - base })))
        .toEqual(expected.slice(page * 50, (page + 1) * 50));
      expect(queries).toHaveLength(1);
      expect(queries[0].query).toMatch(/union all/i);
      expect(queries[0].query).toMatch(/limit\s+\$\d+\s+offset\s+\$\d+/i);
      expect(queries[0].params.slice(-2)).toEqual([51, page * 50]);
      for (const item of result.cases) {
        expect(item.createdAt).toBeInstanceOf(Date);
        if (item.type === "signal") {
          expect(item.submittedByName).toMatch(/^Review person /);
          expect(item.targetPostId).toBe("bounded-signals-answer");
        } else {
          expect(item).toMatchObject({ kind: "review-status", submittedByUserId: null, submittedByName: null,
            explanation: null, targetPostId: item.id, original: null });
        }
      }
    }
    expect((await loggedForum.readHelpAttentionCases("needs-review", { signalKinds: ["duplicate"], appeals: true }, 20)).cases).toEqual([]);
  });
});
