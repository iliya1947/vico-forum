// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  buildRetrievalIndexDocument, fixtureModelId, normalizeRetrievalVector,
  RETRIEVAL_DIMENSIONS, RETRIEVAL_INPUT_MAX_BYTES,
} from "./forum-retrieval-document";
import { RETRIEVAL_SOURCE_LIMIT, validateRetrievalIds, type PublicRetrievalSource } from "./forum-retrieval-source";
import { ForumRetrievalService } from "./forum-retrieval";
import type { ForumReader } from "./forum-repository";

const source: PublicRetrievalSource = {
  id: "topic", titleRevisionId: "title-1", title: "Как исправить EPIPE?", sourceLocale: "ru",
  tags: ["typescript", "node"], categoryId: "category", sectionId: "section",
  isSolved: false, isClosed: false, bestAnswerPostId: "answer",
  posts: [
    { id: "question", revisionId: "q-1", kind: "question", sourceLocale: "ru",
      excerpt: "Вызов fs.readFile", moderationStatus: null },
    { id: "answer", revisionId: "a-1", kind: "best-answer", sourceLocale: "he",
      excerpt: "בדיקת EPIPE", moderationStatus: null },
  ],
};

describe("bounded retrieval input", () => {
  it("deduplicates bounded IDs and rejects malformed or sparse batches", () => {
    expect(validateRetrievalIds(["a", "b", "a"])).toEqual(["a", "b"]);
    expect(validateRetrievalIds([])).toEqual([]);
    for (const ids of [
      Array<string>(1), [""], [" "], ["\0"], ["a".repeat(257)],
      Array.from({ length: RETRIEVAL_SOURCE_LIMIT + 1 }, (_, i) => String(i)),
    ]) expect(() => validateRetrievalIds(ids)).toThrow(RangeError);
  });

  it("preserves source languages, technical terms and ordered roles without identifiers", async () => {
    const document = await buildRetrievalIndexDocument(source);
    expect(document?.parts).toEqual([
      { kind: "title", locale: "ru", text: source.title },
      { kind: "tag", locale: null, text: "node" },
      { kind: "tag", locale: null, text: "typescript" },
      { kind: "question", locale: "ru", text: source.posts[0].excerpt },
      { kind: "best-answer", locale: "he", text: source.posts[1].excerpt },
    ]);
    expect(JSON.stringify(document?.parts)).not.toContain("q-1");
    expect(document?.sourceSignature).toMatch(/^[0-9a-f]{64}$/u);
  });

  it("distinguishes immutable source changes from unchanged embedding input", async () => {
    const first = await buildRetrievalIndexDocument(source);
    const corrected = await buildRetrievalIndexDocument({ ...source, titleRevisionId: "title-2" });
    expect(first).not.toBeNull();
    expect(corrected?.sourceSignature).not.toBe(first?.sourceSignature);
    expect(corrected?.inputDigest).toBe(first?.inputDigest);
    const moved = await buildRetrievalIndexDocument({ ...source, categoryId: "other", isSolved: true, isClosed: true });
    expect(moved).toEqual(first);
    const changedLocale = await buildRetrievalIndexDocument({ ...source, titleRevisionId: "title-3", sourceLocale: "en" });
    expect(changedLocale?.inputDigest).not.toBe(first?.inputDigest);
  });

  it("rejects obvious credential or contact evidence and over-limit inventories", async () => {
    for (const title of [
      "password=synthetic", "API_KEY: synthetic", "Bearer abcdefghijklmnop",
      "https://user:example@example.test/", "name@example.test",
      "-----BEGIN PRIVATE KEY-----", "eyJabc.def.ghi", "",
    ]) expect(await buildRetrievalIndexDocument({ ...source, title })).toBeNull();
    expect(await buildRetrievalIndexDocument({ ...source, tags: Array.from({ length: 11 }, (_, i) => String(i)) })).toBeNull();
    expect(await buildRetrievalIndexDocument({ ...source, tags: ["x".repeat(65)] })).toBeNull();
    expect(await buildRetrievalIndexDocument({ ...source, posts: [source.posts[0], source.posts[0]] })).toBeNull();
  });

  it("bounds encoded input without splitting Unicode code points", async () => {
    const long = "🧪".repeat(700);
    const document = await buildRetrievalIndexDocument({
      ...source, title: long, tags: ["界".repeat(64)],
      posts: [
        ...source.posts.map((post) => ({ ...post, excerpt: long })),
        ...Array.from({ length: 4 }, (_, i) => ({
          id: String(i), revisionId: "r" + i, kind: "reply" as const,
          excerpt: long, sourceLocale: "en", moderationStatus: null,
        })),
      ],
    });
    expect(document).not.toBeNull();
    expect(new TextEncoder().encode(JSON.stringify(document?.parts)).length).toBeLessThanOrEqual(RETRIEVAL_INPUT_MAX_BYTES);
    expect(document?.parts.every((part) => !part.text.includes("\uFFFD"))).toBe(true);
    expect(document?.parts.some((part) => part.kind === "best-answer")).toBe(true);
  });
});

describe("fixture-only vector boundary", () => {
  it("rejects nonfixture model IDs", () => {
    const embed = async () => [1];
    expect(fixtureModelId({ modelId: "fixture:local-v1", embed })).toBe("fixture:local-v1");
    for (const modelId of ["external", "fixture:", "fixture:UPPER", "fixture:a/b", "fixture:" + "a".repeat(65)])
      expect(() => fixtureModelId({ modelId, embed })).toThrow(RangeError);
  });

  it("rejects malformed, zero and nonfinite vectors and normalizes a valid vector", () => {
    const vector = Array.from({ length: RETRIEVAL_DIMENSIONS }, (_, i) => i + 1);
    const normalized = normalizeRetrievalVector(vector);
    expect(normalized).toHaveLength(RETRIEVAL_DIMENSIONS);
    expect(Math.hypot(...normalized!)).toBeCloseTo(1, 6);
    for (const invalid of [
      [], [1], Array<number>(RETRIEVAL_DIMENSIONS), Array<number>(RETRIEVAL_DIMENSIONS).fill(0),
      [NaN, ...vector.slice(1)], [Infinity, ...vector.slice(1)],
    ]) expect(normalizeRetrievalVector(invalid)).toBeNull();
  });
});

describe("canonical lexical fallback", () => {
  it("delegates unchanged requests to the corresponding reader only", async () => {
    const search = vi.fn<ForumReader["search"]>().mockResolvedValue([]);
    const searchHelpSolutionsSimilar = vi.fn<ForumReader["searchHelpSolutionsSimilar"]>().mockResolvedValue([]);
    const service = new ForumRetrievalService({ search, searchHelpSolutionsSimilar });
    expect(await service.lexicalSearch({ scope: "forum", query: " EPIPE ", limit: 3 }))
      .toEqual({ scope: "forum", items: [] });
    expect(search).toHaveBeenCalledExactlyOnceWith(" EPIPE ", 3);
    expect(searchHelpSolutionsSimilar).not.toHaveBeenCalled();
    const query = { title: "EPIPE", body: "fs.readFile", tags: ["node"] };
    expect(await service.lexicalSearch({ scope: "help", query, limit: 2 }))
      .toEqual({ scope: "help", items: [] });
    expect(searchHelpSolutionsSimilar).toHaveBeenCalledExactlyOnceWith(query, 2);
    expect(search).toHaveBeenCalledTimes(1);
    search.mockRejectedValueOnce(new Error("reader unavailable"));
    await expect(service.lexicalSearch({ scope: "forum", query: "x" })).rejects.toThrow("reader unavailable");
  });
});
