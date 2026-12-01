import type {
  ForumReader,
  ForumSearchResult,
  ForumHelpSimilarQuestionQuery,
  ForumHelpSimilarQuestionSummary,
} from "./forum-repository";
import { buildRetrievalIndexDocument, isRetrievalFixtureModelId, unsuitableText } from "./forum-retrieval-document";
import { isRetrievalId, RETRIEVAL_SOURCE_LIMIT, type PublicRetrievalSource, type RetrievalScope } from "./forum-retrieval-source";
import { HYBRID_MIN_SIMILARITY, HYBRID_SEMANTIC_LIMIT, rankForumRetrieval, type RankedRetrievalTopic, type SemanticRetrievalHit } from "./forum-retrieval-ranking";

export type ForumRetrievalRequest =
  | { readonly scope: "forum"; readonly query: string; readonly limit?: number }
  | { readonly scope: "help"; readonly query: ForumHelpSimilarQuestionQuery; readonly limit?: number };

export type ForumRetrievalLexicalResult =
  | { readonly scope: "forum"; readonly items: ForumSearchResult[] }
  | { readonly scope: "help"; readonly items: ForumHelpSimilarQuestionSummary[] };

/** Only a fixture is admitted in U4. Lookup hits are not current evidence.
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
  readonly fixture?: FixtureSemanticLookup;
}
export interface ForumHybridResult {
  /** The original, complete native lexical result is never padded, truncated,
   * or replaced by a projection/embedding failure. */
  readonly lexical: ForumRetrievalLexicalResult;
  /** Bounded, verified discovery evidence, not a model or browser DTO. */
  readonly ranked: readonly RankedRetrievalTopic[];
}

function validHit(hit: SemanticRetrievalHit): boolean {
  return !!hit && isRetrievalId(hit.topicId) && typeof hit.generation === "string" && /^[1-9][0-9]{0,18}$/u.test(hit.generation)
    && typeof hit.sourceSignature === "string" && /^[0-9a-f]{64}$/u.test(hit.sourceSignature)
    && typeof hit.inputDigest === "string" && /^[0-9a-f]{64}$/u.test(hit.inputDigest)
    && Number.isFinite(hit.similarity) && hit.similarity >= HYBRID_MIN_SIMILARITY && hit.similarity <= 1;
}

async function boundedFixtureLookup(fixture: FixtureSemanticLookup, scope: RetrievalScope, query: string) {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const hits = await Promise.race([
      fixture.lookup(scope, query, abort.signal),
      new Promise<never>((_, reject) => { timer = setTimeout(() => { abort.abort(); reject(new Error("fixture lookup deadline")); }, 1500); }),
    ]);
    // Never trust unbounded or invalid fixture results as a source of IDs.
    return Array.isArray(hits) && hits.length <= HYBRID_SEMANTIC_LIMIT ? hits.filter(validHit) : [];
  } finally { if (timer !== undefined) clearTimeout(timer); }
}

/** Shared retrieval orchestration. U3 callers retain their original lexical
 * contract; U4 discovery explicitly requests verified, bounded evidence. */
export class ForumRetrievalService {
  constructor(private readonly lexical: Pick<ForumReader, "search" | "searchHelpSolutionsSimilar">,
    private readonly hybrid?: ForumHybridDependencies) {}

  get semanticEnabled(): boolean { return isRetrievalFixtureModelId(this.hybrid?.fixture?.modelId); }

  async lexicalSearch(request: Extract<ForumRetrievalRequest, { scope: "forum" }>): Promise<Extract<ForumRetrievalLexicalResult, { scope: "forum" }>>;
  async lexicalSearch(request: Extract<ForumRetrievalRequest, { scope: "help" }>): Promise<Extract<ForumRetrievalLexicalResult, { scope: "help" }>>;
  async lexicalSearch(request: ForumRetrievalRequest): Promise<ForumRetrievalLexicalResult>;
  async lexicalSearch(request: ForumRetrievalRequest): Promise<ForumRetrievalLexicalResult> {
    switch (request.scope) {
      case "forum":
        return { scope: "forum", items: await this.lexical.search(request.query, request.limit) };
      case "help":
        return { scope: "help", items: await this.lexical.searchHelpSolutionsSimilar(request.query, request.limit) };
      default:
        throw new RangeError("invalid retrieval scope");
    }
  }

  async hybridSearch(request: ForumRetrievalRequest, rankedLimit: number): Promise<ForumHybridResult> {
    if (!Number.isInteger(rankedLimit) || rankedLimit < 1 || rankedLimit > 100) throw new RangeError("invalid hybrid result limit");
    let lexical = await this.lexicalSearch(request);
    const deps = this.hybrid;
    if (!deps) return { lexical, ranked: [] };
    // Existing Help lexical check may consume the explicitly submitted body;
    // the fixture semantic boundary sees ONLY the bounded title, never a draft.
    const query = (request.scope === "forum" ? request.query : request.query.title).normalize("NFKC").trim().replace(/\s+/gu, " ");
    if (!query || query.length > 200 || unsuitableText(query)) return { lexical, ranked: [] };
    const fixture = deps.fixture;
    let hits: readonly SemanticRetrievalHit[] = [];
    if (fixture && isRetrievalFixtureModelId(fixture.modelId)) {
      try { hits = await boundedFixtureLookup(fixture, request.scope, query); }
      catch { /* The fixture is optional; native search is still authoritative. */ }
      // Canonical failure propagates; never substitute an earlier lexical
      // snapshot after a potentially long lookup or moderation transition.
      lexical = await this.lexicalSearch(request);
    }
    const lexicalIds = [...new Set(lexical.items.map(item => item.id).filter(isRetrievalId))].slice(0, 100);
    const hydrate = async (candidateHits: readonly SemanticRetrievalHit[]) => {
      const ids = [...new Set([...lexicalIds, ...candidateHits.map(hit => hit.topicId)])];
      const sources: PublicRetrievalSource[] = [];
      const verified: SemanticRetrievalHit[] = [];
      for (let offset = 0; offset < ids.length; offset += RETRIEVAL_SOURCE_LIMIT) {
        const batch = ids.slice(offset, offset + RETRIEVAL_SOURCE_LIMIT);
        const batchHits = candidateHits.filter(hit => batch.includes(hit.topicId));
        const modelId = batchHits.length ? fixture?.modelId : undefined;
        const snapshot = await deps.readSnapshot(batch, request.scope, modelId);
        for (const id of batch) {
          const matches = snapshot.sources.filter(source => source.id === id);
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
      return rankForumRetrieval(request.scope, query, lexicalIds, verified, sources, rankedLimit);
    };
    try { return { lexical, ranked: await hydrate(hits) }; }
    catch {
      // Do not retain partially hydrated semantic evidence. If the optional
      // index path failed, retry only the canonical projection, once.
      if (hits.length) {
        try { return { lexical, ranked: await hydrate([]) }; }
        catch { /* Canonical lexical result stays available. */ }
      }
      return { lexical, ranked: [] };
    }
  }
}
