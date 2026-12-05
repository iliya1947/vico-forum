import type {
  ForumReader,
  ForumSearchResult,
  ForumHelpSimilarQuestionQuery,
  ForumHelpSimilarQuestionSummary,
} from "./forum-repository";
import { buildRetrievalIndexDocument, isRetrievalModelId, boundedRetrievalQuery } from "./forum-retrieval-document";
import { isRetrievalId, RETRIEVAL_SOURCE_LIMIT, type PublicRetrievalSource, type RetrievalScope } from "./forum-retrieval-source";
import { HYBRID_MIN_SIMILARITY, HYBRID_SEMANTIC_LIMIT, rankForumRetrieval, type RankedRetrievalTopic, type SemanticRetrievalHit } from "./forum-retrieval-ranking";

export type ForumRetrievalRequest =
  | { readonly scope: "forum"; readonly query: string; readonly limit?: number }
  | { readonly scope: "help"; readonly query: ForumHelpSimilarQuestionQuery; readonly limit?: number };

export type ForumRetrievalLexicalResult =
  | { readonly scope: "forum"; readonly items: ForumSearchResult[] }
  | { readonly scope: "help"; readonly items: ForumHelpSimilarQuestionSummary[] };

/** Local fixtures or the U5 admitted adapter. Lookup hits are not current evidence.
 * A fresh same-snapshot canonical/ready identity read is required before using a hit. */
export interface FixtureSemanticLookup {
  readonly modelId: string;
  lookup(scope: RetrievalScope, query: string, signal: AbortSignal): Promise<readonly SemanticRetrievalHit[]>;
}
export interface CurrentSemanticIdentity {
  readonly topicId: string;
  readonly generation: string;
  readonly modelId: string;
  readonly projectionVersion: number;
  readonly sourceSignature: string;
  readonly inputDigest: string;
}
export interface ForumRetrievalSnapshot {
  readonly sources: readonly PublicRetrievalSource[];
  readonly current: readonly CurrentSemanticIdentity[];
}
export interface ForumHybridDependencies {
  /** In one DB snapshot: current canonical sources and, only when a fixture
   * model is requested, ready index identities verified against those sources.
   * No model is required for the canonical-only fallback. */
  readSnapshot(ids: readonly string[], scope: RetrievalScope, modelId?: string): Promise<ForumRetrievalSnapshot>;
  readStructureMatches?(query: string, scope: RetrievalScope): Promise<readonly string[]>;
  readonly fixture?: FixtureSemanticLookup;
}
export interface ForumHybridResult {
  /** The original, complete native lexical result is never padded, truncated,
   * or replaced by a projection/embedding failure. */
  readonly lexical: ForumRetrievalLexicalResult;
  /** Bounded, verified discovery evidence, not a model or browser DTO. */
  readonly ranked: readonly RankedRetrievalTopic[];
  /** Missing, failed or cancelled canonical verification is not a no-hit. */
  readonly verification: "verified" | "unavailable";
}

function validHit(hit: SemanticRetrievalHit): boolean {
  return !!hit && isRetrievalId(hit.topicId) && typeof hit.generation === "string" && /^[1-9][0-9]{0,18}$/u.test(hit.generation)
    && typeof hit.sourceSignature === "string" && /^[0-9a-f]{64}$/u.test(hit.sourceSignature)
    && typeof hit.inputDigest === "string" && /^[0-9a-f]{64}$/u.test(hit.inputDigest)
    && Number.isFinite(hit.similarity) && hit.similarity >= HYBRID_MIN_SIMILARITY && hit.similarity <= 1;
}

async function boundedFixtureLookup(fixture: FixtureSemanticLookup, scope: RetrievalScope, query: string, signal?: AbortSignal) {
  if (signal?.aborted) return [];
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => abort.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  let rejectAbort: (() => void) | undefined;
  try {
    const cancelled = new Promise<never>((_, reject) => {
      rejectAbort = () => reject(new Error("fixture lookup cancelled"));
      abort.signal.addEventListener("abort", rejectAbort, { once: true });
      if (signal?.aborted) abort.abort();
    });
    timer = setTimeout(cancel, 1500);
    if (abort.signal.aborted) { await cancelled; return []; }
    const hits = await Promise.race([Promise.resolve().then(() => abort.signal.aborted ? [] : fixture.lookup(scope, query, abort.signal)), cancelled]);
    return !abort.signal.aborted && Array.isArray(hits) && hits.length <= HYBRID_SEMANTIC_LIMIT ? hits.filter(validHit) : [];
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
    if (rejectAbort) abort.signal.removeEventListener("abort", rejectAbort);
  }
}

/** Shared retrieval orchestration. U3 callers retain their original lexical
 * contract; U4 discovery explicitly requests verified, bounded evidence. */
export class ForumRetrievalService {
  constructor(private readonly lexical: Pick<ForumReader, "search" | "searchHelpSolutionsSimilar">,
    private readonly hybrid?: ForumHybridDependencies) {}

  async publicSources(ids: readonly string[]): Promise<readonly PublicRetrievalSource[]> {
    return this.hybrid ? (await this.hybrid.readSnapshot(ids, "forum")).sources : [];
  }

  get semanticEnabled(): boolean { return isRetrievalModelId(this.hybrid?.fixture?.modelId); }

  async lexicalSearch(request: Extract<ForumRetrievalRequest, { scope: "forum" }>): Promise<Extract<ForumRetrievalLexicalResult, { scope: "forum" }>>;
  async lexicalSearch(request: Extract<ForumRetrievalRequest, { scope: "help" }>): Promise<Extract<ForumRetrievalLexicalResult, { scope: "help" }>>;
  async lexicalSearch(request: ForumRetrievalRequest): Promise<ForumRetrievalLexicalResult>;
  async lexicalSearch(request: ForumRetrievalRequest): Promise<ForumRetrievalLexicalResult> {
    switch (request.scope) {
      case "forum":
        return { scope: "forum", items: await (request.limit === undefined ? this.lexical.search(request.query) : this.lexical.search(request.query, request.limit)) };
      case "help":
        return { scope: "help", items: await (request.limit === undefined ? this.lexical.searchHelpSolutionsSimilar(request.query) : this.lexical.searchHelpSolutionsSimilar(request.query, request.limit)) };
      default:
        throw new RangeError("invalid retrieval scope");
    }
  }

  async hybridSearch(request: ForumRetrievalRequest, rankedLimit: number, signal?: AbortSignal): Promise<ForumHybridResult> {
    if (!Number.isInteger(rankedLimit) || rankedLimit < 1 || rankedLimit > 100) throw new RangeError("invalid hybrid result limit");
    let lexical = await this.lexicalSearch(request);
    const unavailable = (): ForumHybridResult => ({ lexical, ranked: [], verification: "unavailable" });
    const deps = this.hybrid;
    if (!deps || signal?.aborted) return unavailable();
    // Existing Help lexical check may consume the explicitly submitted body;
    // the fixture semantic boundary sees ONLY the bounded title, never a draft.
    const query = boundedRetrievalQuery(request.scope === "forum" ? request.query : request.query.title);
    if (!query) return unavailable();
    const fixture = deps.fixture;
    let hits: readonly SemanticRetrievalHit[] = [];
    if (fixture && isRetrievalModelId(fixture.modelId)) {
      try { hits = await boundedFixtureLookup(fixture, request.scope, query, signal); }
      catch { /* The fixture is optional; native search is still authoritative. */ }
      // Canonical failure propagates; never substitute an earlier lexical
      // snapshot after a potentially long lookup or moderation transition.
      if (signal?.aborted) return unavailable();
      lexical = await this.lexicalSearch(request);
    }
    if (signal?.aborted) return unavailable();
    let structureIds: readonly string[] = [];
    try { structureIds = await deps.readStructureMatches?.(query, request.scope) ?? []; }
    catch { /* Structure ranking is optional; ordinary lexical remains available. */ }
    const lexicalIds = [...new Set([...lexical.items.map(item => item.id),
      ...structureIds.slice(0, RETRIEVAL_SOURCE_LIMIT)].filter(isRetrievalId))].slice(0, 100 + RETRIEVAL_SOURCE_LIMIT);
    const hydrate = async (candidateHits: readonly SemanticRetrievalHit[]): Promise<ForumHybridResult> => {
      const ids = [...new Set([...lexicalIds, ...candidateHits.map(hit => hit.topicId)])];
      const sources: PublicRetrievalSource[] = [];
      const verified: SemanticRetrievalHit[] = [];
      let ambiguousSource = false;
      for (let offset = 0; offset < ids.length; offset += RETRIEVAL_SOURCE_LIMIT) {
        if (signal?.aborted) return unavailable();
        const batch = ids.slice(offset, offset + RETRIEVAL_SOURCE_LIMIT);
        const batchHits = candidateHits.filter(hit => batch.includes(hit.topicId));
        const modelId = batchHits.length ? fixture?.modelId : undefined;
        const snapshot = await deps.readSnapshot(batch, request.scope, modelId);
        if (signal?.aborted) return unavailable();
        for (const id of batch) {
          const matches = snapshot.sources.filter(source => source.id === id);
          // Successful omission can mean hidden/ineligible; duplicate
          // canonical identity is ambiguous, not a verified miss.
          if (matches.length > 1) ambiguousSource = true;
          if (matches.length !== 1) continue;
          const source = matches[0];
          if (request.scope === "help" && source.sectionId !== null) continue;
          const document = await buildRetrievalIndexDocument(source);
          if (!document) continue;
          const ready = snapshot.current.filter(item => item.topicId === id);
          if (modelId && ready.length === 1) {
            const identity = ready[0];
            if (identity.modelId === modelId && identity.projectionVersion === document.projectionVersion &&
                identity.sourceSignature === document.sourceSignature && identity.inputDigest === document.inputDigest) {
              verified.push(...batchHits.filter(hit => hit.topicId === id && hit.generation === identity.generation &&
                hit.sourceSignature === identity.sourceSignature && hit.inputDigest === identity.inputDigest));
            }
          }
          // A stale or unavailable semantic hit does not erase independent
          // current lexical evidence. A missing/hidden source erases both.
          sources.push(source);
        }
      }
      return signal?.aborted ? unavailable() : {
        lexical, ranked: rankForumRetrieval(request.scope, query, lexicalIds, verified, sources, rankedLimit),
        verification: ambiguousSource ? "unavailable" : "verified",
      };
    };
    try { return await hydrate(hits); }
    catch {
      // Do not retain partially hydrated semantic evidence. If the optional
      // index path failed, retry only the canonical projection, once.
      if (hits.length && !signal?.aborted) {
        try { return await hydrate([]); }
        catch { /* Canonical lexical result stays available. */ }
      }
      return unavailable();
    }
  }
}
