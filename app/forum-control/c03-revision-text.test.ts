import { expect, it, vi } from "vitest";
import { createCanonicalReads } from "./canonical-reads.server";
import type { ForumControlGrant } from "./delegation-admission.server";
import { isValidReadToolInput } from "./read-tool-contract";
import { jsonByteLength } from "./read-projections";
import { forumControlScopes } from "./write-tool-contract";

const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session", clientId: "client",
  issuer: "https://example.test", resource: "https://example.test/mcp", repositoryId: "repo",
  scopes: [forumControlScopes.read], revokedAt: null };
const config = { connectionString: "postgres://localhost/unused", ownerUserId: grant.userId, cursorSecret: "c03-tests" };
const createdAt = "2026-12-06T00:00:00.000000Z";
const args = { topicId: "topic", postId: "post" };
const originalContent = String.fromCharCode(1).repeat(4095) + "💜" + "z".repeat(8600);

it.each(["read_post_revisions", "read_hidden_post_revisions"] as const)("%s recovers exact clipped text under native authority", async name => {
  const reader = createCanonicalReads(config);
  const has = vi.fn().mockResolvedValue(true);
  vi.spyOn(reader.authorization, "forUser").mockReturnValue({ has, resolve: vi.fn() });
  const inspect = vi.spyOn(reader.hidden, "inspect").mockResolvedValue({
    kind: "post", id: args.postId, topicId: args.topicId, isHidden: true, visibilityVersion: 1,
    currentRevisionId: "current", visibilityChangedAt: createdAt, lastEvent: null, parentPostId: null,
    parentUnavailable: false, topicHidden: false,
  });
  const rev = { id: "revision", sourceLocale: "en", originalContent, createdAt };
  const older = { ...rev, id: "older" };
  const native = (revisionId?: string) => revisionId === undefined
    ? { items: [rev, older], next: { id: "older", createdAt } }
    : { items: [rev, older].filter(row => row.id === revisionId), next: null };
  const visible = vi.spyOn(reader.forum, "readPostHistoryPage").mockImplementation(async (_p, _t, _before, revisionId) => {
    const page = native(revisionId);
    return { ...page, items: page.items.map(row => ({ ...row, createdAt: new Date(row.createdAt), authorId: "author", authorName: "Author" })) };
  });
  const hidden = vi.spyOn(reader.hidden, "revisions").mockImplementation(async (_actor, _target, _before, revisionId) => native(revisionId));
  const list = await reader.read(name, args, grant);
  if (list.status !== "read-ok") throw new Error("Expected list");
  expect(list.result).toMatchObject({ coverage: "partial", projection: { items: [
    { id: "revision", originalContentOffset: 0, originalContentHasMore: true },
    { id: "older", originalContentOffset: 0, originalContentHasMore: true },
  ] } });
  expect(typeof list.result.nextCursor).toBe("string");
  for (const revisionId of ["revision", "older"]) {
    const exact = { ...args, revisionId };
    expect(isValidReadToolInput(name, exact)).toBe(true);
    let recovered = "";
    let cursor: string | null = null;
    for (let index = 0; index < 5; index++) {
      const result = await reader.read(name, cursor ? { ...exact, cursor } : exact, grant);
      if (result.status !== "read-ok") throw new Error("Expected revision chunk");
      expect(jsonByteLength(result.result)).toBeLessThanOrEqual(65536);
      const page = result.result as { projection: { items: Array<{ id: string; originalContent: string;
        originalContentOffset: number; originalContentHasMore: boolean }> }; nextCursor: string | null };
      expect(page.projection.items).toHaveLength(1);
      const [row] = page.projection.items;
      expect(row).toMatchObject({ id: revisionId, originalContentOffset: recovered.length, originalContentHasMore: page.nextCursor !== null });
      if (!cursor) {
        expect(row.originalContent.length).toBe(4095);
        expect(typeof page.nextCursor).toBe("string");
        expect((await reader.read(name, { ...args, revisionId: "other", cursor: page.nextCursor }, grant)).status).toBe("conflict");
        expect((await reader.read(name, { ...exact, cursor: list.result.nextCursor }, grant)).status).toBe("conflict");
      }
      recovered += row.originalContent;
      cursor = page.nextCursor;
      if (cursor === null) break;
    }
    expect(cursor).toBeNull();
    expect(recovered).toBe(originalContent);
  }
  const denied = { status: "denied", code: "resource-unavailable" };
  expect(await reader.read(name, { ...args, revisionId: "missing" }, grant)).toEqual(denied);
  if (name === "read_hidden_post_revisions") {
    expect(hidden).toHaveBeenLastCalledWith(grant.userId, { kind: "post", ...args }, undefined, "missing");
    inspect.mockResolvedValueOnce(undefined);
    hidden.mockClear();
  } else {
    expect(visible).toHaveBeenLastCalledWith(args.postId, args.topicId, undefined, "missing");
    has.mockImplementation(async permission => permission !== "forum.post.history.read");
    visible.mockClear();
  }
  expect(await reader.read(name, { ...args, revisionId: "revision" }, grant)).toEqual(denied);
  expect(name === "read_hidden_post_revisions" ? hidden : visible).not.toHaveBeenCalled();
});
