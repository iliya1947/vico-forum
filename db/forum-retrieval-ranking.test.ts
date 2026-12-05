// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ForumSearchResult, ForumHelpSimilarQuestionSummary, ForumReader } from "./forum-repository";
import { buildRetrievalIndexDocument } from "./forum-retrieval-document";
import { ForumRetrievalService, type CurrentSemanticIdentity, type ForumHybridDependencies } from "./forum-retrieval";
import { rankForumRetrieval, type SemanticRetrievalHit } from "./forum-retrieval-ranking";
import type { PublicRetrievalSource } from "./forum-retrieval-source";

function source(id: string, overrides: Partial<PublicRetrievalSource> = {}): PublicRetrievalSource {
  return { id, titleRevisionId: id + "-r", title: "Unrelated " + id, sourceLocale: "en", tags: [], posts: [],
    categoryId: "category", categoryName: "Category", sectionName: "Section", sectionId: "section", isSolved: false, isClosed: false, bestAnswerPostId: null, ...overrides };
}
function searchItem(item: PublicRetrievalSource): ForumSearchResult {
  return { id: item.id, title: item.title, sourceLocale: item.sourceLocale, authorName: "Fixture",
    postCount: 1, activityAt: new Date(0), section: { id: "section", name: "Section" },
    category: { id: "category", name: "Category" }, tags: [] };
}
const exact = source("exact", { title: "EPIPE" });
const partial = source("partial", { posts: [{ id: "p1", revisionId: "r1", sourceLocale: "en", excerpt: "EPIPE2 is different", kind: "reply" }] });
const answer = source("answer", { posts: [{ id: "p2", revisionId: "r2", sourceLocale: "en", excerpt: "Fix EPIPE now", kind: "best-answer" }], bestAnswerPostId: "p2" });
const related = source("related", { title: "Broken pipe", isSolved: true, bestAnswerPostId: "p3",
  posts: [{ id: "p3", revisionId: "r3", sourceLocale: "en", excerpt: "Handle a closed stream", kind: "best-answer" }] });
const tagged = source("tagged", { tags: ["EPIPE"] });
const weak = source("weak");
function hit(topicId: string, similarity: number): SemanticRetrievalHit {
  return { topicId, similarity, generation: "1", sourceSignature: "a".repeat(64), inputDigest: "b".repeat(64) };
}
async function ready(item: PublicRetrievalSource, generation = "1", modelId = "fixture:u4") {
  const document = await buildRetrievalIndexDocument(item);
  if (!document) throw new Error("Invalid source fixture");
  const identity: CurrentSemanticIdentity = { topicId: item.id, generation, modelId,
    projectionVersion: document.projectionVersion, sourceSignature: document.sourceSignature, inputDigest: document.inputDigest };
  return { identity, hit: { topicId: item.id, generation, sourceSignature: document.sourceSignature, inputDigest: document.inputDigest, similarity: 0.95 } };
}
function ids(items: ReturnType<typeof rankForumRetrieval>) { return items.map(item => item.source.id); }

describe("U4 deterministic bounded fusion", () => {
  it("keeps exact title, tag and whole technical-token evidence ahead of a fused partial match", () => {
    const ranked = rankForumRetrieval("forum", "EPIPE", [partial.id, exact.id, tagged.id, answer.id],
      [hit(partial.id, 1), hit(related.id, 1)], [exact, partial, answer, related, tagged], 5);
    expect(ids(ranked)).toEqual([exact.id, tagged.id, answer.id, partial.id, related.id]);
    expect(ranked[2].reason).toEqual({ kind: "best-answer", text: "Fix EPIPE now", postId: "p2" });
    expect(ranked[4].reason).toEqual({ kind: "semantic", text: related.title });
  });

  it("does not confuse C++ with C+++ when ranking a whole technical token", () => {
    const longer = source("longer", { title: "C+++ extension" });
    const whole = source("whole", { title: "Working with C++ templates" });
    const result = rankForumRetrieval("forum", "C++", [longer.id, whole.id], [hit(longer.id, 1)], [longer, whole], 3);
    expect(ids(result)).toEqual([whole.id, longer.id]);
  });

  it("prefers an actual token over an earlier partial match in the same source", () => {
    const both = source("both", { title: "EPIPE2", posts: answer.posts });
    expect(rankForumRetrieval("forum", "EPIPE", [both.id], [], [both], 3)[0].reason.kind).toBe("best-answer");
  });

  it("deduplicates, has deterministic semantic ties, excludes missing/weak/invalid hits and never pads", () => {
    const ranked = rankForumRetrieval("forum", "EPIPE", [exact.id, exact.id, weak.id],
      [hit(related.id, 0.95), hit(related.id, 0.9), hit(weak.id, 0.799), hit(partial.id, NaN), hit(answer.id, 1.01), hit("missing", 1)],
      [weak, related, exact, exact, partial, answer], 3);
    expect(ids(ranked)).toEqual([exact.id, related.id]);
    const ties = [hit("b", 0.9), hit("a", 0.9)];
    expect(ids(rankForumRetrieval("forum", "x", [], ties, [source("b"), source("a")], 3))).toEqual(["a", "b"]);
    expect(ids(rankForumRetrieval("forum", "x", [], [...ties].reverse(), [source("a"), source("b")], 3))).toEqual(["a", "b"]);
    // A stale lexical membership without a current match must not boost a
    // semantic-only result over a verified lexical result.
    expect(ids(rankForumRetrieval("forum", "EPIPE", [related.id, partial.id],
      [hit(related.id, 0.9), hit(partial.id, 0.95)], [related, partial], 3))).toEqual([partial.id, related.id]);
  });

  it("re-proves native Help term matches without calling a partial term an exact phrase", () => {
    const phrase = source("phrase", { sectionId: null, title: "Worker auth problem" });
    const partial = source("partial", { sectionId: null, title: "Worker auth failure" });
    const irrelevant = source("irrelevant", { sectionId: null, title: "How do I" });
    const query = "Worker auth problem";
    const ranked = rankForumRetrieval("help", query, [partial.id, irrelevant.id, phrase.id], [], [phrase, partial, irrelevant], 3);
    expect(ids(ranked)).toEqual([phrase.id, partial.id]);
    expect(ranked[1].reason).toEqual({ kind: "title", text: partial.title });
    expect(rankForumRetrieval("forum", query, [partial.id], [], [partial], 3)).toEqual([]);
  });

  it("does not apply the Consultant cap to the full result set and excludes non-Help sources", () => {
    const list = Array.from({ length: 50 }, (_, i) => source(String(i), { title: "EPIPE" }));
    const lexical = list.map(item => item.id);
    expect(rankForumRetrieval("forum", "EPIPE", lexical, [], list, 50)).toHaveLength(50);
    expect(rankForumRetrieval("forum", "EPIPE", lexical, [], list, 3)).toHaveLength(3);
    expect(ids(rankForumRetrieval("help", "EPIPE", [exact.id, tagged.id], [], [exact, { ...tagged, sectionId: null }], 5))).toEqual([tagged.id]);
    expect(() => rankForumRetrieval("forum", "x", [], [], [], 0)).toThrow(RangeError);
  });
});

describe("U4 shared retrieval orchestration", () => {
  it("revalidates generation, model, projection, source digest and current canonical visibility in one snapshot", async () => {
    const stale = source("stale"), hidden = source("hidden"), moved = source("moved"), wrongModel = source("model"), wrongProjection = source("projection"), wrongDigest = source("digest");
    const changed = { ...stale, titleRevisionId: "new-revision" };
    const wrongGeneration = source("generation");
    const fixtures = await Promise.all([related, stale, hidden, moved, wrongModel, wrongProjection, wrongDigest, wrongGeneration].map(item => ready(item)));
    const lexical = [searchItem(exact)];
    let lexicalCalls = 0;
    const reader: Pick<ForumReader, "search" | "searchHelpSolutionsSimilar"> = {
      search: async () => { lexicalCalls++; return lexical; }, searchHelpSolutionsSimilar: async () => [],
    };
    const deps: ForumHybridDependencies = {
      fixture: { modelId: "fixture:u4", lookup: async () => fixtures.map(value => value.hit) },
      readSnapshot: async (batch, scope, modelId) => {
        expect(scope).toBe("forum"); expect(modelId).toBe("fixture:u4"); expect(batch.length).toBeLessThanOrEqual(16);
        const sources = [exact, related, changed, moved, wrongModel, wrongProjection, wrongDigest, wrongGeneration];
        const current = fixtures.map(value => value.identity).map(identity => identity.topicId === moved.id
          ? { ...identity, sourceSignature: "c".repeat(64) }
          : identity.topicId === wrongModel.id ? { ...identity, modelId: "fixture:other" }
          : identity.topicId === wrongProjection.id ? { ...identity, projectionVersion: 999 }
          : identity.topicId === wrongDigest.id ? { ...identity, inputDigest: "d".repeat(64) }
          : identity.topicId === wrongGeneration.id ? { ...identity, generation: "2" } : identity);
        return { sources: sources.filter(item => batch.includes(item.id)), current: current.filter(item => batch.includes(item.topicId)) };
      },
    };
    const result = await new ForumRetrievalService(reader, deps).hybridSearch({ scope: "forum", query: "EPIPE" }, 3);
    expect(lexicalCalls).toBe(2);
    expect(result.lexical).toEqual({ scope: "forum", items: lexical });
    expect(result.ranked.map(item => item.source.id)).toEqual([exact.id, related.id]);
    expect(JSON.stringify(result.ranked)).not.toContain(fixtures[0].identity.inputDigest);
  });

  it("preserves lexical results even if fixture lookup or index hydration fails", async () => {
    const lexical = [searchItem(exact), searchItem(weak)];
    const reader = { search: async () => lexical, searchHelpSolutionsSimilar: async () => [] };
    const proof = await ready(related);
    const request = { scope: "forum", query: "EPIPE" } as const;
    const noFixture = await new ForumRetrievalService(reader).hybridSearch(request, 3);
    expect(noFixture).toEqual({ lexical: { scope: "forum", items: lexical }, ranked: [], verification: "unavailable" });
    for (const failure of ["lookup", "snapshot"] as const) {
      const calls: Array<string | undefined> = [];
      const service = new ForumRetrievalService(reader, {
        fixture: { modelId: "fixture:u4", lookup: async () => {
          if (failure === "lookup") throw new Error("fixture unavailable");
          return [proof.hit];
        } },
        readSnapshot: async (batch, scope, modelId) => {
          expect(scope).toBe("forum"); expect(batch).toContain(exact.id);
          calls.push(modelId);
          if (modelId) throw new Error("index unavailable");
          return { sources: [exact, weak], current: [] };
        },
      });
      const result = await service.hybridSearch(request, 3);
      expect(result.lexical).toEqual(noFixture.lexical);
      expect(result.ranked.map(item => item.source.id)).toEqual([exact.id]);
      expect(calls).toEqual(failure === "lookup" ? [undefined] : ["fixture:u4", undefined]);
    }
  });

  it("keeps a current lexical hit when its semantic generation is stale; rejects duplicate source evidence", async () => {
    const lexical = [searchItem(exact), searchItem(tagged)];
    const proof = await ready(exact);
    const result = await new ForumRetrievalService({ search: async () => lexical, searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "fixture:u4", lookup: async () => [proof.hit] },
      readSnapshot: async () => ({ sources: [exact, tagged, tagged], current: [{ ...proof.identity, generation: "2" }] }),
    }).hybridSearch({ scope: "forum", query: "EPIPE" }, 3);
    expect(result.ranked.map(item => item.source.id)).toEqual([exact.id]);
    expect(result.ranked[0].reason.kind).toBe("title");
    expect(result.lexical).toEqual({ scope: "forum", items: lexical });
  });

  it("uses only the explicit Help title at the fixture boundary and preserves the native Help body check", async () => {
    const help = { ...exact, sectionId: null };
    const query = { title: " EPIPE ", body: "private draft canary", tags: ["node"] };
    const native: ForumHelpSimilarQuestionSummary[] = [{ id: help.id, title: help.title, replyCount: 1, isSolved: false, tags: [], matchSource: "title" }];
    const seen: string[] = [];
    const result = await new ForumRetrievalService({ search: async () => [], searchHelpSolutionsSimilar: async (value) => {
      expect(value).toEqual(query); return native;
    } }, {
      fixture: { modelId: "fixture:u4", lookup: async (scope, value) => { expect(scope).toBe("help"); seen.push(value); return []; } },
      readSnapshot: async () => ({ sources: [help, related], current: [] }),
    }).hybridSearch({ scope: "help", query }, 5);
    expect(seen).toEqual(["EPIPE"]);
    expect(result.lexical).toEqual({ scope: "help", items: native });
    expect(result.ranked.map(item => item.source.id)).toEqual([help.id]);
  });

  it("rejects oversized hit batches and ambiguous ready identities", async () => {
    const proof = await ready(related);
    for (const invalid of ["oversized", "ambiguous"] as const) {
      let seenModel: string | undefined;
      const result = await new ForumRetrievalService({ search: async () => [searchItem(exact)], searchHelpSolutionsSimilar: async () => [] }, {
        fixture: { modelId: "fixture:u4", lookup: async () => invalid === "oversized" ? Array.from({ length: 17 }, () => proof.hit) : [proof.hit] },
        readSnapshot: async (batch, scope, modelId) => {
          expect(scope).toBe("forum"); expect(batch).toContain(exact.id);
          seenModel = modelId;
          return { sources: [exact, related], current: [proof.identity, proof.identity] };
        },
      }).hybridSearch({ scope: "forum", query: "EPIPE" }, 3);
      expect(result.ranked.map(item => item.source.id)).toEqual([exact.id]);
      expect(seenModel).toBe(invalid === "oversized" ? undefined : "fixture:u4");
    }
  });

  it("uses the fresh lexical result after fixture lookup instead of stale membership", async () => {
    let calls = 0;
    const service = new ForumRetrievalService({ search: async () => ++calls === 1 ? [searchItem(exact)] : [searchItem(tagged)], searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "fixture:u4", lookup: async () => [] },
      readSnapshot: async (batch) => {
        expect(batch).toEqual([tagged.id]);
        return { sources: [tagged], current: [] };
      },
    });
    const result = await service.hybridSearch({ scope: "forum", query: "EPIPE" }, 3);
    expect(result.lexical).toEqual({ scope: "forum", items: [searchItem(tagged)] });
    expect(result.ranked.map(item => item.source.id)).toEqual([tagged.id]);
  });

  it("does not call nonfixture models or send obvious credentials; bounds every canonical batch", async () => {
    const list = Array.from({ length: 50 }, (_, i) => source(String(i), { title: "EPIPE" }));
    const lexical = list.map(searchItem);
    let lookups = 0;
    const batches: number[] = [];
    const service = new ForumRetrievalService({ search: async () => lexical, searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "external", lookup: async () => { lookups++; return []; } },
      readSnapshot: async (batch, scope, modelId) => {
        expect(scope).toBe("forum"); expect(modelId).toBeUndefined(); batches.push(batch.length);
        return { sources: list.filter(item => batch.includes(item.id)), current: [] };
      },
    });
    expect((await service.hybridSearch({ scope: "forum", query: "EPIPE" }, 3)).ranked).toHaveLength(3);
    expect(batches).toEqual([16, 16, 16, 2]);
    expect((await service.hybridSearch({ scope: "forum", query: "password=fixture" }, 50)).ranked).toEqual([]);
    expect(lookups).toBe(0);
    const allowedModel = new ForumRetrievalService({ search: async () => lexical, searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "fixture:u4", lookup: async () => { lookups++; return []; } },
      readSnapshot: async () => { throw new Error("must not hydrate secret query"); },
    });
    expect((await allowedModel.hybridSearch({ scope: "forum", query: "password=fixture" }, 50)).ranked).toEqual([]);
    expect(lookups).toBe(0);
  });

  it("cancels a noncooperative fixture when the actual HTTP request is aborted and does not hydrate stale evidence", async () => {
    const abort = new AbortController();
    const lexical = [searchItem(exact)];
    let calls = 0;
    let observed: AbortSignal | undefined;
    let started!: () => void;
    const ready = new Promise<void>(resolve => { started = resolve; });
    const service = new ForumRetrievalService({ search: async () => { calls++; return lexical; }, searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "fixture:u4", lookup: (scope, query, signal) => {
        expect(scope).toBe("forum"); expect(query).toBe("EPIPE");
        observed = signal; started();
        return new Promise(() => undefined);
      } },
      readSnapshot: async () => { throw new Error("aborted request must not hydrate"); },
    });
    const pending = service.hybridSearch({ scope: "forum", query: "EPIPE" }, 3, abort.signal);
    await ready;
    abort.abort();
    expect(await pending).toEqual({ lexical: { scope: "forum", items: lexical }, ranked: [], verification: "unavailable" });
    expect(observed?.aborted).toBe(true);
    expect(calls).toBe(1);
  });

  it("keeps control characters, invalid Unicode and obvious secrets out of every fixture lookup", async () => {
    const queries = ["EPIPE\u0000", "EPIPE\ud800", "EPIPE\u202e", "api_key=private"];
    let lookups = 0;
    const service = new ForumRetrievalService({ search: async () => [searchItem(exact)], searchHelpSolutionsSimilar: async () => [] }, {
      fixture: { modelId: "fixture:u4", lookup: async () => { lookups++; return []; } },
      readSnapshot: async () => { throw new Error("unsafe query must not hydrate"); },
    });
    for (const query of queries) expect((await service.hybridSearch({ scope: "forum", query }, 3)).ranked).toEqual([]);
    expect(lookups).toBe(0);
  });
});

it("ranks only current structure names and keeps renames outside vector identity", async () => {
  const old = source("current-structure", { categoryName: "Runtime Tools", sectionName: "Cloudflare Workers" });
  const renamed = { ...old, sectionName: "Edge Services" };
  expect(rankForumRetrieval("forum", "Cloudflare", [old.id], [], [old], 3)[0].reason).toEqual({ kind: "section", text: "Cloudflare Workers" });
  expect(rankForumRetrieval("forum", "Cloudflare", [old.id], [], [renamed], 3)).toEqual([]);
  expect(rankForumRetrieval("forum", "Edge Services", [old.id], [], [renamed], 3)[0].source.id).toBe(old.id);
  expect(rankForumRetrieval("forum", "Runtime Tools", [old.id], [], [renamed], 3)[0].reason.kind).toBe("category");
  expect(await buildRetrievalIndexDocument(old)).toEqual(await buildRetrievalIndexDocument(renamed));
  expect(rankForumRetrieval("help", "Runtime Tools", [old.id], [], [{ ...old, sectionId: null }], 3)).toEqual([]);
});

it.each(["forum", "help"] as const)("distinguishes verification from an empty bounded result in %s", async scope => {
  const item = scope === "help" ? { ...exact, sectionId: null } : exact;
  const native: ForumHelpSimilarQuestionSummary[] = [{ id: item.id, title: item.title, replyCount: 1, isSolved: false, tags: [], matchSource: "title" }];
  const reader = { search: async () => [searchItem(item)], searchHelpSolutionsSimilar: async () => native };
  const request = scope === "forum" ? { scope, query: "EPIPE" } as const
    : { scope, query: { title: "EPIPE", body: "", tags: [] } } as const;
  for (const mode of ["empty", "valid", "hidden", "failure", "duplicate", "semantic", "structure", "cancelled"] as const) {
    const abort = new AbortController();
    const service = new ForumRetrievalService(mode === "empty" ? { search: async () => [], searchHelpSolutionsSimilar: async () => [] } : reader, {
      ...(mode === "semantic" ? { fixture: { modelId: "fixture:u4", lookup: async () => { throw Error("optional failure"); } } } : {}),
      ...(mode === "structure" ? { readStructureMatches: async () => { throw Error("optional failure"); } } : {}),
      readSnapshot: async () => {
        if (mode === "failure") throw Error("canonical failure");
        if (mode === "cancelled") abort.abort();
        return { sources: mode === "hidden" ? [] : mode === "duplicate" ? [item, item] : [item], current: [] };
      },
    });
    const result = await service.hybridSearch(request, 3, abort.signal);
    expect(result.verification).toBe(["failure", "duplicate", "cancelled"].includes(mode) ? "unavailable" : "verified");
    expect(ids(result.ranked)).toEqual(["valid", "semantic", "structure"].includes(mode) ? [item.id] : []);
    expect(result.lexical.items).toEqual(mode === "empty" ? [] : scope === "forum" ? [searchItem(item)] : native);
  }
  expect((await new ForumRetrievalService(reader).hybridSearch(request, 3)).verification).toBe("unavailable");
});

it("does not treat a partial multi-batch canonical read as a verified miss", async () => {
  const list = Array.from({ length: 17 }, (_, i) => source(String(i), { title: "EPIPE" }));
  const lexical = list.map(searchItem);
  let reads = 0;
  const result = await new ForumRetrievalService({ search: async () => lexical, searchHelpSolutionsSimilar: async () => [] }, {
    readSnapshot: async batch => {
      if (++reads === 2) throw Error("second batch unavailable");
      return { sources: list.filter(item => batch.includes(item.id)), current: [] };
    },
  }).hybridSearch({ scope: "forum", query: "EPIPE" }, 3);
  expect(reads).toBe(2);
  expect(result).toEqual({ lexical: { scope: "forum", items: lexical }, ranked: [], verification: "unavailable" });
});
