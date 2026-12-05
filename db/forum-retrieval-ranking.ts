import type { PublicRetrievalSource, RetrievalScope } from "./forum-retrieval-source";
import { HELP_SIMILAR_TITLE_TERM_LIMIT, helpSimilarTitleTerms, usefulHelpSimilarTerm } from "./forum-help-similarity-terms";

export const HYBRID_SEMANTIC_LIMIT = 16;
// Provisional fixture-only gate. Real multilingual quality calibration is not U4.
export const HYBRID_MIN_SIMILARITY = 0.8;
const RRF_K = 60;

export interface SemanticRetrievalHit {
  readonly topicId: string;
  readonly generation: string;
  readonly sourceSignature: string;
  readonly inputDigest: string;
  readonly similarity: number;
}

export type RetrievalReason = {
  readonly kind: "title" | "tag" | "question" | "best-answer" | "reply" | "semantic" | "section" | "category";
  readonly text: string;
  readonly postId?: string;
};

export interface RankedRetrievalTopic {
  readonly source: PublicRetrievalSource;
  readonly reason: RetrievalReason;
}

type Rank = { item: RankedRetrievalTopic; exact: boolean; score: number };

function compareId(a: string, b: string) { return a < b ? -1 : a > b ? 1 : 0; }
function normalize(value: string) { return value.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " "); }
function includesTerm(text: string, term: string) { return !!term && normalize(text).includes(term); }

function technicalQuery(raw: string) {
  const value = raw.normalize("NFKC").trim();
  return /^[A-Za-z0-9_.:/#+@-]+$/u.test(value) && /[A-Za-z]/u.test(value) &&
    (/[0-9_.:/#+@-]/u.test(value) || /^[A-Z][A-Z0-9_]{2,}$/u.test(value));
}
function containsTechnicalToken(text: string, query: string) {
  const value = normalize(text);
  const word = /[\p{L}\p{N}\p{M}_+#@]/u;
  for (let at = value.indexOf(query); at >= 0; at = value.indexOf(query, at + query.length)) {
    const before = Array.from(value.slice(0, at)).at(-1) ?? "";
    const after = Array.from(value.slice(at + query.length))[0] ?? "";
    if (!word.test(before) && !word.test(after)) return true;
  }
  return false;
}
function lexicalReason(source: PublicRetrievalSource, query: string, technical: boolean): { reason: RetrievalReason; exact: boolean } | null {
  if (!query) return null;
  if (normalize(source.title) === query) return { reason: { kind: "title", text: source.title }, exact: true };
  const exactTag = source.tags.find(tag => normalize(tag) === query);
  if (exactTag !== undefined) return { reason: { kind: "tag", text: exactTag }, exact: true };
  if (technical) {
    if (containsTechnicalToken(source.title, query)) return { reason: { kind: "title", text: source.title }, exact: true };
    const codeTag = source.tags.find(tag => containsTechnicalToken(tag, query));
    if (codeTag !== undefined) return { reason: { kind: "tag", text: codeTag }, exact: true };
    const codePost = source.posts.find(post => containsTechnicalToken(post.excerpt, query));
    if (codePost) return { reason: { kind: codePost.kind, text: codePost.excerpt, postId: codePost.id }, exact: true };
  }
  if (includesTerm(source.title, query)) return { reason: { kind: "title", text: source.title }, exact: false };
  const tag = source.tags.find(tag => includesTerm(tag, query));
  if (tag !== undefined) return { reason: { kind: "tag", text: tag }, exact: false };
  const post = source.posts.find(post => includesTerm(post.excerpt, query));
  if (post) return { reason: { kind: post.kind, text: post.excerpt, postId: post.id }, exact: false };
  if (source.sectionId !== null) {
    if (source.sectionName && includesTerm(source.sectionName, query)) return { reason: { kind: "section", text: source.sectionName }, exact: false };
    if (includesTerm(source.categoryName, query)) return { reason: { kind: "category", text: source.categoryName }, exact: false };
  }
  return null;
}

/** Native Help is term-based, unlike ordinary whole-phrase Search. Re-prove
 * at least one of its allowed title terms in current bounded public evidence.
 * The raw Help body and draft tags are not needed by this discovery path. */
function helpTermReason(source: PublicRetrievalSource, query: string): { reason: RetrievalReason; exact: boolean } | null {
  const terms = helpSimilarTitleTerms(query, HELP_SIMILAR_TITLE_TERM_LIMIT);
  if (terms.some(term => containsTechnicalToken(source.title, term))) {
    return { reason: { kind: "title", text: source.title }, exact: false };
  }
  const useful = terms.filter(usefulHelpSimilarTerm);
  const tag = source.tags.find(value => useful.some(term => includesTerm(value, term)));
  if (tag !== undefined) return { reason: { kind: "tag", text: tag }, exact: false };
  const post = source.posts.find(value => useful.some(term => includesTerm(value.excerpt, term)));
  return post ? { reason: { kind: post.kind, text: post.excerpt, postId: post.id }, exact: false } : null;
}

/** Only current, already revalidated semantic hits may reach this ranking step.
 * The canonical lexical list remains independent: a match outside the bounded
 * public projection is not proof for a Consultant card, but is still a valid
 * ordinary Search/Help result. No score, digest or vector is a public reason. */
export function rankForumRetrieval(
  scope: RetrievalScope,
  query: string,
  lexicalIds: readonly string[],
  verifiedSemantic: readonly SemanticRetrievalHit[],
  sources: readonly PublicRetrievalSource[],
  limit: number,
): RankedRetrievalTopic[] {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new RangeError("invalid hybrid result limit");
  if (scope !== "forum" && scope !== "help") throw new RangeError("invalid hybrid scope");
  const eligibleIds = new Set(sources.filter(source => scope === "forum" || source.sectionId === null).map(source => source.id));
  const lexical = new Map([...new Set(lexicalIds)].filter(id => eligibleIds.has(id)).map((id, index) => [id, index + 1]));
  const hits = new Map<string, SemanticRetrievalHit>();
  for (const hit of verifiedSemantic) {
    if (!eligibleIds.has(hit.topicId) || !Number.isFinite(hit.similarity) || hit.similarity < HYBRID_MIN_SIMILARITY || hit.similarity > 1) continue;
    const previous = hits.get(hit.topicId);
    if (!previous || hit.similarity > previous.similarity) hits.set(hit.topicId, hit);
  }
  const semantic = new Map([...hits.values()].sort((a, b) => b.similarity - a.similarity || compareId(a.topicId, b.topicId))
    .slice(0, HYBRID_SEMANTIC_LIMIT).map((hit, index) => [hit.topicId, index + 1]));
  const ranks: Rank[] = [];
  const seen = new Set<string>();
  const term = normalize(query);
  const technical = technicalQuery(query);
  for (const source of sources) {
    if (seen.has(source.id) || (scope === "help" && source.sectionId !== null)) continue;
    seen.add(source.id);
    const lexicalRank = lexical.get(source.id);
    const semanticRank = semantic.get(source.id);
    if (!lexicalRank && !semanticRank) continue;
    const match = lexicalRank ? lexicalReason(source, term, technical) ?? (scope === "help" ? helpTermReason(source, query) : null) : null;
    if (!match && !semanticRank) continue;
    // A semantic-only hit is labelled as such, not as a fabricated lexical match.
    const reason: RetrievalReason = match?.reason ?? { kind: "semantic", text: source.title };
    ranks.push({ item: { source, reason }, exact: match?.exact ?? false,
      score: (match && lexicalRank ? 1 / (RRF_K + lexicalRank) : 0) + (semanticRank ? 1 / (RRF_K + semanticRank) : 0) });
  }
  // Do not promote an unrelated solved result over more relevant evidence.
  return ranks.sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score ||
    Number(b.item.source.isSolved && !!b.item.source.bestAnswerPostId) - Number(a.item.source.isSolved && !!a.item.source.bestAnswerPostId) ||
    compareId(a.item.source.id, b.item.source.id)).slice(0, limit).map(rank => rank.item);
}
