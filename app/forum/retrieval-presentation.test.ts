import { describe, expect, it } from "vitest";
import type { PublicRetrievalSource } from "../../db/forum-retrieval-source";
import type { RankedRetrievalTopic, RetrievalReason } from "../../db/forum-retrieval-ranking";
import { isRetrievalTagKey, isRetrievalTopicHref, publicRetrievalCards } from "./retrieval-presentation";

const source: PublicRetrievalSource = {
  id: "topic", titleRevisionId: "private-title-revision", title: "Broken stream", sourceLocale: "en",
  tags: ["node"], categoryId: "category", categoryName: "Category", sectionName: "Section", sectionId: "section", isSolved: true, isClosed: false,
  bestAnswerPostId: "answer", posts: [
    { id: "answer", revisionId: "private-answer-revision", sourceLocale: "en", kind: "best-answer", excerpt: "Fix EPIPE" },
    { id: "reply", revisionId: "private-reply-revision", sourceLocale: "en", kind: "reply", excerpt: "Retry the stream" },
  ],
};
const item = (reason: RetrievalReason, current: PublicRetrievalSource = source): RankedRetrievalTopic => ({ source: current, reason });
describe("current public retrieval presentation", () => {
  it("projects only matching current evidence and canonical topic or post links", () => {
    const answer = item({ kind: "best-answer", text: "Fix EPIPE", postId: "answer" });
    const cards = publicRetrievalCards("he", [answer, answer], 3);
    expect(cards).toEqual([{ id: "topic", title: "Broken stream", href: "/he/topics/topic#post-answer",
      reasonKey: "retrievalMatchBestAnswer", evidence: "Fix EPIPE", isSolved: true, hasBestAnswer: true }]);
    expect(JSON.stringify(cards)).not.toContain("private-");
    expect(publicRetrievalCards("en", [item({ kind: "tag", text: "node" })], 3)[0].href).toBe("/en/topics/topic");
  });

  it.each([
    ["topic:legacy", "answer:legacy", "/en/topics/topic:legacy#post-answer%3Alegacy"],
    ["тема", "ответ", "/en/topics/%D1%82%D0%B5%D0%BC%D0%B0#post-%D0%BE%D1%82%D0%B2%D0%B5%D1%82"],
  ])("uses the router's canonical raw path param and independent fragment encoding for %s", (id, postId, href) => {
    const current = { ...source, id, bestAnswerPostId: postId, posts: [{ ...source.posts[0], id: postId }] };
    const cards = publicRetrievalCards("en", [item({ kind: "best-answer", text: "Fix EPIPE", postId }, current)], 3);
    expect(cards[0]).toMatchObject({ id, href });
    expect(isRetrievalTopicHref("en", href, id)).toBe(true);
    expect(isRetrievalTopicHref("en", "/en/topics/" + encodeURIComponent(encodeURIComponent(id)), id)).toBe(false);
    expect(isRetrievalTopicHref("en", href, "other")).toBe(false);
  });

  it("rejects stale or fabricated best answer, post, title, tag and semantic evidence", () => {
    const answer = { kind: "best-answer", text: "Fix EPIPE", postId: "answer" } as const;
    for (const candidate of [
      item(answer, { ...source, bestAnswerPostId: "reply" }),
      item(answer, { ...source, posts: [] }),
      item({ ...answer, text: "Fabricated answer" }),
      item({ kind: "reply", text: "Retry the stream" }),
      item({ kind: "title", text: "Fake title" }),
      item({ kind: "tag", text: "fake" }),
      item({ kind: "semantic", text: "Invented explanation" }),
      item({ kind: "title", text: source.title, postId: "reply" }),
    ]) expect(publicRetrievalCards("en", [candidate], 3)).toEqual([]);
  });

  it("rejects invalid topic and post segments, mismatched ids, query and external links", () => {
    for (const href of ["https://other.test/en/topics/topic", "/ru/topics/topic", "/en/topics/topic?x=1",
      "/en/topics/../private", "/en/topics/topic#post-%2Fprivate", "/en/topics/topic#post-answer#extra",
      "/en/topics/other", "/en/topics/%74opic"])
      expect(isRetrievalTopicHref("en", href, "topic")).toBe(false);
    expect(isRetrievalTopicHref("en", "/en/topics/topic#post-answer", "topic")).toBe(true);
    expect(isRetrievalTagKey(".")).toBe(false);
    expect(isRetrievalTagKey("a%2Fb")).toBe(false);
    expect(isRetrievalTagKey("node")).toBe(true);
  });
});

it("shows current best-answer presence independently of the match reason and does not expose its ID", () => {
  const title = publicRetrievalCards("en", [item({ kind: "title", text: source.title })], 3)[0];
  expect(title).toMatchObject({ hasBestAnswer: true, reasonKey: "helpSolutionsSimilarMatchTitle" });
  expect(title).not.toHaveProperty("bestAnswerPostId");
  expect(publicRetrievalCards("en", [item({ kind: "title", text: source.title }, { ...source, bestAnswerPostId: null })], 3)[0].hasBestAnswer).toBe(false);
});
