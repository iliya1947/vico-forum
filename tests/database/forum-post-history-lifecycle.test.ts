import { readFile, readdir } from "node:fs/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DrizzleForumRepository } from "../../db/forum-repository";
import { ForumService } from "../../db/forum-service";
import { createCanonicalReads } from "../../app/forum-control/canonical-reads.server";
import type { ForumControlGrant } from "../../app/forum-control/delegation-admission.server";
import { forumControlScopes } from "../../app/forum-control/write-tool-contract";
import { historicalForumMeasureAdmission } from "./historical-forum-measure-admission";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL required");
const url = new URL(databaseUrl);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("Disposable local *_test database required");
}

const schema = "forum_post_history_lifecycle_test";
const client = new Client({ connectionString: databaseUrl, options: `-c search_path=${schema}` });
const forum = new DrizzleForumRepository(drizzle(client), { cooldownMs: 0, now: () => new Date() },
  historicalForumMeasureAdmission);

beforeAll(async () => {
  await client.connect();
  await client.query(`drop schema if exists ${schema} cascade; create schema ${schema}`);
  for (const file of (await readdir("drizzle")).filter(f => /^\d{4}_.+\.sql$/.test(f)).sort()) {
    await client.query((await readFile(`drizzle/${file}`, "utf8")).replaceAll('"public".', `"${schema}".`));
  }
  for (const [id, name] of [
    ["h-inactive", "SECRET_HISTORY_RETAINED_NAME"],
    ["h-active", "Active editor"],
    ["h-reviewer", "Reviewer"],
  ]) {
    await client.query('insert into "user"(id,name,email,image) values ($1,$2,$3,$4)', [
      id, name, `${id}@example.test`, `SECRET_HISTORY_IMAGE_${id}`,
    ]);
  }
  await forum.createCategory({ id: "h-category", name: "History test" });
  await forum.createSection({ id: "h-section", categoryId: "h-category", name: "History test section" });
  await forum.createTopicWithInitialPost({
    id: "h-topic", sectionId: "h-section", authorId: "h-inactive",
    titleRevision: { id: "h-title", originalContent: "Post history", sourceLocale: "en" },
    initialPost: {
      id: "h-post", topicId: "h-topic", authorId: "h-inactive",
      bodyRevision: { id: "h-rev-1", originalContent: "First **source**\nשלום", sourceLocale: "he" },
    },
  });
  // Revisions are append-only. Assign tied timestamps on INSERT relative to the
  // immutable original row, not by updating history.
  await client.query(`insert into forum_post_revisions
    (id,post_id,author_id,original_content,source_locale,created_at)
    values
    ('h-rev-2','h-post','h-active','Second source','en',
      (select created_at + interval '1 minute' from forum_post_revisions where id='h-rev-1')),
    ('h-rev-3','h-post','h-inactive','Third source','und',
      (select created_at + interval '1 minute' from forum_post_revisions where id='h-rev-1'))`);
});
afterAll(async () => {
  try { await client.query(`drop schema if exists ${schema} cascade`); } finally { await client.end(); }
});

describe("native forum-control pagination", () => {
  it("reassembles an older visible revision losslessly through bounded connected read chunks", async () => {
    const ownerUserId = "h-active";
    const topicId = "history-segments-topic";
    const postId = "history-segments-post";
    const revisionId = "history-segments-original";
    const paragraph = "An ordinary paragraph with **Markdown**, distinct punctuation, and a line break.\n\n";
    const prefix = paragraph.repeat(Math.ceil(4095 / paragraph.length)).slice(0, 4095);
    const originalContent = prefix + "💜\n\n" + paragraph.repeat(120);
    const service = new ForumService(forum);
    await service.createTopicWithInitialPost({
      id: topicId, sectionId: "h-section", authorId: ownerUserId,
      titleRevision: { id: "history-segments-title", originalContent: "Visible revision text", sourceLocale: "en" },
      initialPost: {
        id: postId, topicId, authorId: ownerUserId,
        bodyRevision: { id: revisionId, originalContent, sourceLocale: "en" },
      },
    });
    await service.revisePostBody(postId, revisionId, {
      id: "history-segments-current", originalContent: "A shorter current revision.", sourceLocale: "en",
    }, ownerUserId);

    const scopedUrl = new URL(url);
    scopedUrl.searchParams.set("options", "-c search_path=" + schema);
    const config = { connectionString: scopedUrl.href, ownerUserId, cursorSecret: "history-segments-fixture" };
    const grant: ForumControlGrant = { id: "history-segments-grant", userId: ownerUserId,
      sessionId: "history-segments-session", clientId: "fixture-client", issuer: "https://example.test",
      resource: "https://example.test/mcp", repositoryId: "fixture", scopes: [forumControlScopes.read], revokedAt: null };
    type Revision = { id: string; sourceLocale: string; createdAt: string; originalContent: string;
      originalContentOffset: number; originalContentHasMore: boolean };
    const read = async (filters: { revisionId?: string; cursor?: string } = {}) => {
      const outcome = await createCanonicalReads(config).read("read_post_revisions", { topicId, postId, ...filters }, grant);
      if (outcome.status !== "read-ok") throw new Error("Native revision read did not complete: " + outcome.code);
      expect(Buffer.byteLength(JSON.stringify(outcome.result), "utf8")).toBeLessThanOrEqual(65_536);
      return outcome.result as { coverage: "complete" | "partial"; nextCursor: string | null;
        projection: { items: Revision[] } };
    };

    const listing = await read();
    expect(listing.coverage).toBe("partial");
    expect(listing.projection.items.map(item => item.id)).toHaveLength(2);
    expect(listing.projection.items.some(item => item.id === "history-segments-current")).toBe(true);
    const listed = listing.projection.items.find(item => item.id === revisionId);
    if (!listed) throw new Error("Archived revision missing from visible history");
    expect(listed).toMatchObject({ sourceLocale: "en", originalContentOffset: 0, originalContentHasMore: true });
    expect(listed.originalContent).toBe(originalContent.slice(0, listed.originalContent.length));

    let recovered = "";
    let cursor: string | null = null;
    for (let index = 0; index < 8; index++) {
      const page = await read(cursor ? { revisionId, cursor } : { revisionId });
      expect(page.projection.items).toHaveLength(1);
      const [chunk] = page.projection.items;
      expect(chunk).toMatchObject({ id: revisionId, sourceLocale: "en", createdAt: listed.createdAt,
        originalContentOffset: recovered.length, originalContentHasMore: page.nextCursor !== null });
      expect(chunk.originalContent.length).toBeGreaterThan(0);
      if (index === 0) expect(chunk.originalContent.length).toBe(4095);
      expect(page.coverage).toBe(page.nextCursor === null ? "complete" : "partial");
      recovered += chunk.originalContent;
      cursor = page.nextCursor;
      if (cursor === null) break;
    }
    expect(cursor).toBeNull();
    expect(recovered).toBe(originalContent);
  });

  it("reaches every search match across the old 100-result ceiling and a microsecond boundary", async () => {
    await client.query(`
      with seed as (
        select 'page-search-' || lpad(n::text, 3, '0') as id,
          '2026-10-03 00:00:00+00'::timestamptz + (n / 25) * interval '1 microsecond' as created_at
        from generate_series(1, 105) as ids(n)
      ), topics as (
        insert into forum_topics (id, section_id, author_id, current_title_revision_id, created_at)
        select id, 'h-section', 'h-active', id || '-title', created_at from seed
        returning id, current_title_revision_id
      )
      insert into forum_topic_title_revisions (id, topic_id, author_id, original_content, source_locale)
      select current_title_revision_id, id, 'h-active', 'pagination-fixture-search', 'en' from topics
    `);
    const expected = Array.from({ length: 105 }, (_, n) => `page-search-${String(105 - n).padStart(3, "0")}`);
    let before: Awaited<ReturnType<typeof forum.searchTopicsPage>>["next"] = null;
    for (let start = 0; start < expected.length; start += 25) {
      const page = await forum.searchTopicsPage("pagination-fixture-search", before ?? undefined);
      expect(page.items.map(item => item.id)).toEqual(expected.slice(start, start + 25));
      expect(page.next === null).toBe(start + 25 >= expected.length);
      before = page.next;
    }
  });

  it("preserves thread tombstones and revision order when a page ends inside a timestamp tie", async () => {
    const topicId = "page-thread";
    const rootId = "page-thread-root";
    await forum.createTopicWithInitialPost({
      id: topicId, sectionId: "h-section", authorId: "h-active",
      titleRevision: { id: "page-thread-title", originalContent: "Paged thread", sourceLocale: "en" },
      initialPost: {
        id: rootId, topicId, authorId: "h-active",
        bodyRevision: { id: "page-thread-initial", originalContent: "Root", sourceLocale: "en" },
      },
    });
    await client.query(`
      with seed as (
        select n, 'page-thread-' || lpad(n::text, 3, '0') as id,
          (select created_at from forum_posts where id='page-thread-root') + interval '1 microsecond' as created_at
        from generate_series(1, 18) as ids(n)
      ), posts as (
        insert into forum_posts
          (id, topic_id, author_id, current_revision_id, parent_post_id, created_at, is_hidden, visibility_version, visibility_changed_at)
        select id, 'page-thread', 'h-active', id || '-body', 'page-thread-root', created_at,
          n=14, case when n=14 then 1 else 0 end, case when n=14 then created_at else null end
        from seed
        returning id, current_revision_id
      )
      insert into forum_post_revisions (id, post_id, author_id, original_content, source_locale)
      select current_revision_id, id, 'h-active', 'Reply source', 'en' from posts
    `);
    await client.query(`
      insert into forum_post_revisions (id, post_id, author_id, original_content, source_locale, created_at)
      select 'page-revision-' || lpad(n::text, 3, '0'), 'page-thread-root', 'h-active', 'Revision source', 'en',
        (select created_at from forum_post_revisions where id='page-thread-initial') + interval '1 microsecond'
      from generate_series(1, 18) as ids(n)
    `);

    const first = (await forum.readTopicPostsPage(topicId))!;
    expect(first.topic.posts).toHaveLength(15);
    expect(first.topic.posts.at(-1)).toMatchObject({ id: "page-thread-014", kind: "hidden", parentPostId: rootId });
    expect(first.next).not.toBeNull();
    const second = (await forum.readTopicPostsPage(topicId, first.next!))!;
    expect(second.next).toBeNull();
    expect([...first.topic.posts, ...second.topic.posts]).toEqual((await forum.readTopicPage(topicId))?.posts);

    const revisions = await forum.readPostHistoryPage(rootId, topicId);
    expect(revisions.items).toHaveLength(15);
    expect(revisions.items.at(-1)?.id).toBe("page-revision-004");
    expect(revisions.next).not.toBeNull();
    const remaining = await forum.readPostHistoryPage(rootId, topicId, revisions.next!);
    expect(remaining.next).toBeNull();
    expect([...revisions.items, ...remaining.items]).toEqual(await forum.readPostHistory(rootId, topicId));
    expect(await forum.readPostHistoryPage(rootId, "h-topic", revisions.next!)).toEqual({ items: [], next: null });
  });
});

describe("SA04-H native PostgreSQL post revision author lifecycle", () => {
  it("neutralizes inactive revision authors without changing the complete history chain", async () => {
    const original = await forum.readPostHistory("h-post", "h-topic");
    expect(original.map(x => x.id)).toEqual(["h-rev-3", "h-rev-2", "h-rev-1"]);
    expect(original.map(x => x.authorName)).toEqual([
      "SECRET_HISTORY_RETAINED_NAME", "Active editor", "SECRET_HISTORY_RETAINED_NAME",
    ]);
    expect(original.map(x => x.authorId)).toEqual(["h-inactive", "h-active", "h-inactive"]);
    expect(original.every(x => !("authorIdentityKind" in x))).toBe(true);
    expect(await forum.readPostHistory("h-post", "wrong-topic")).toEqual([]);
    expect(await forum.readPostHistory("wrong-post", "h-topic")).toEqual([]);

    await client.query(`update "user" set deactivated_at='2026-10-03',
      deactivated_by_user_id='h-reviewer', retain_at_least_until='2027-10-04'
      where id='h-inactive'`);
    const after = await forum.readPostHistory("h-post", "h-topic");
    expect(after.map(x => x.id)).toEqual(original.map(x => x.id));
    expect(after.map(x => x.authorId)).toEqual(original.map(x => x.authorId));
    expect(after.map(x => x.originalContent)).toEqual(original.map(x => x.originalContent));
    expect(after.map(x => x.sourceLocale)).toEqual(original.map(x => x.sourceLocale));
    expect(after.map(x => x.createdAt)).toEqual(original.map(x => x.createdAt));
    expect(after.map(x => x.authorName)).toEqual(["Deleted user", "Active editor", "Deleted user"]);
    expect(after.map(x => x.authorIdentityKind ?? null)).toEqual(["deleted", null, "deleted"]);
    for (const row of after) {
      expect(Object.keys(row).sort()).toEqual([
        "authorId", "authorName", ...(row.authorIdentityKind ? ["authorIdentityKind"] : []),
        "createdAt", "id", "originalContent", "sourceLocale",
      ].sort());
    }
    const serialized = JSON.stringify(after);
    for (const secret of ["SECRET_HISTORY_RETAINED_NAME", "SECRET_HISTORY_IMAGE_",
      '"deactivatedAt":', '"deactivatedByUserId":', '"retainAtLeastUntil":']) {
      expect(serialized).not.toContain(secret);
    }
    const physical = await client.query<{original_content:string;author_id:string}>(`
      select original_content,author_id from forum_post_revisions where post_id='h-post'
      order by created_at desc,id desc`);
    expect(physical.rows.map(row => row.original_content)).toEqual(after.map(row => row.originalContent));
    expect(physical.rows.map(row => row.author_id)).toEqual(after.map(row => row.authorId));
  });
  it("denies legacy post-location and all history revisions through hidden post/topic and preserves history on Restore", async () => {
    const original = await forum.readPostHistory("h-post", "h-topic");
    expect(original).toHaveLength(3);
    expect(await forum.readPostLocation("h-post")).toMatchObject({ topicId: "h-topic" });
    try {
      await client.query("update forum_posts set is_hidden=true, visibility_version=visibility_version+1, visibility_changed_at=clock_timestamp() where id='h-post'");
      expect(await forum.readPostLocation("h-post")).toBeUndefined();
      expect(await forum.readPostHistory("h-post", "h-topic")).toEqual([]);

      await client.query("update forum_posts set is_hidden=false, visibility_version=visibility_version+1, visibility_changed_at=clock_timestamp() where id='h-post'");
      await client.query("update forum_topics set is_hidden=true, visibility_version=visibility_version+1, visibility_changed_at=clock_timestamp() where id='h-topic'");
      expect(await forum.readPostLocation("h-post")).toBeUndefined();
      expect(await forum.readPostHistory("h-post", "h-topic")).toEqual([]);
    } finally {
      await client.query("update forum_topics set is_hidden=false, visibility_version=visibility_version+1, visibility_changed_at=clock_timestamp() where id='h-topic'");
      await client.query("update forum_posts set is_hidden=false, visibility_version=visibility_version+1, visibility_changed_at=clock_timestamp() where id='h-post'");
    }
    const restored = await forum.readPostHistory("h-post", "h-topic");
    expect(restored.map(row => row.id)).toEqual(original.map(row => row.id));
    expect(restored.map(row => row.originalContent)).toEqual(original.map(row => row.originalContent));
    expect(await forum.readPostLocation("h-post")).toMatchObject({ topicId: "h-topic" });
  });
});
