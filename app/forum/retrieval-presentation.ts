import type { RankedRetrievalTopic, RetrievalReason } from "../../db/forum-retrieval-ranking";
import { forumIndexPath, forumTopicPath } from "./paths";

export const RETRIEVAL_PUBLIC_EVIDENCE_LIMIT = 1280;
const reasonKeys = ["helpSolutionsSimilarMatchTitle", "helpSolutionsSimilarMatchTags",
  "helpSolutionsSimilarMatchBody", "retrievalMatchBestAnswer", "retrievalMatchSemantic", "sectionLabel", "categoryLabel"] as const;
export type RetrievalReasonKey = typeof reasonKeys[number];
export function isRetrievalReasonKey(value: unknown): value is RetrievalReasonKey {
  return typeof value === "string" && reasonKeys.some(key => key === value);
}
export interface PublicRetrievalCard {
  readonly id: string;
  readonly title: string;
  readonly href: string;
  readonly reasonKey: RetrievalReasonKey;
  readonly evidence: string;
  readonly isSolved: boolean;
  readonly hasBestAnswer: boolean;
}

/** No query, vector, digest, score, revision id, account or source object in this DTO. */
export function retrievalReasonKey(kind: RetrievalReason["kind"]): RetrievalReasonKey {
  switch (kind) {
    case "section": return "sectionLabel";
    case "category": return "categoryLabel";
    case "title": return "helpSolutionsSimilarMatchTitle";
    case "tag": return "helpSolutionsSimilarMatchTags";
    case "best-answer": return "retrievalMatchBestAnswer";
    case "question":
    case "reply": return "helpSolutionsSimilarMatchBody";
    case "semantic": return "retrievalMatchSemantic";
  }
}

export function boundedRetrievalLabel(value: string, limit: number): string {
  // Preserve complete code points and do not let an author's directional
  // controls escape the surrounding isolated text.
  let result = "";
  for (const char of value.replace(/[\u202a-\u202e\u2066-\u2069]/gu, "")) {
    if (result.length + char.length > limit) break;
    result += char;
  }
  return result;
}

/** Forum IDs are normally UUIDs. Only unambiguous canonical path segments
 * are admitted to new discovery links; legacy unusual IDs stay searchable. */
export function isRetrievalRouteId(id: string): boolean {
  return id.length <= 200 && id !== "." && id !== ".." && /^[\p{L}\p{N}_.:-]{1,200}$/u.test(id);
}

export function isRetrievalTagKey(value: string): boolean {
  return !!value.trim() && value.length <= 64 && value !== "." && value !== ".." &&
    !/%2f/i.test(value) && !/[/\\\p{Cc}\p{Cs}\p{Cf}]/u.test(value);
}

export function isRetrievalTopicHref(locale: string, href: string, expectedId?: string): boolean {
  const prefix = forumIndexPath(locale) + "/topics/";
  if (href.length > 2048 || !href.startsWith(prefix)) return false;
  const [path, fragment, ...rest] = href.slice(prefix.length).split("#");
  if (rest.length) return false;
  try {
    const topicId = decodeURIComponent(path);
    if (!isRetrievalRouteId(topicId) || forumTopicPath(locale, topicId) !== prefix + path ||
        (expectedId !== undefined && topicId !== expectedId)) return false;
    if (fragment === undefined) return true;
    if (!fragment.startsWith("post-")) return false;
    const post = fragment.slice(5);
    const postId = decodeURIComponent(post);
    return isRetrievalRouteId(postId) && encodeURIComponent(postId) === post;
  } catch { return false; }
}

export function publicRetrievalCards(locale: string, ranked: readonly RankedRetrievalTopic[], limit: number): PublicRetrievalCard[] {
  const cards: PublicRetrievalCard[] = [];
  const seen = new Set<string>();
  for (const { source, reason } of ranked) {
    if (cards.length >= limit) break;
    if (seen.has(source.id) || !isRetrievalRouteId(source.id)) continue;
    const postKind = reason.kind === "question" || reason.kind === "reply" || reason.kind === "best-answer";
    const post = reason.postId === undefined ? undefined : source.posts.find(item => item.id === reason.postId);
    if (postKind ? !post || post.kind !== reason.kind || post.excerpt !== reason.text || !isRetrievalRouteId(post.id) ||
      (reason.kind === "best-answer" && source.bestAnswerPostId !== post.id) :
      reason.postId !== undefined || (reason.kind === "tag" ? !source.tags.includes(reason.text)
        : reason.kind === "section" ? source.sectionId === null || reason.text !== source.sectionName
        : reason.kind === "category" ? source.sectionId === null || reason.text !== source.categoryName : reason.text !== source.title)) continue;
    const title = boundedRetrievalLabel(source.title, 640);
    const evidence = boundedRetrievalLabel(reason.text, RETRIEVAL_PUBLIC_EVIDENCE_LIMIT);
    if (!title.trim() || !evidence.trim()) continue;
    const href = forumTopicPath(locale, source.id) + (post ? "#post-" + encodeURIComponent(post.id) : "");
    if (!isRetrievalTopicHref(locale, href, source.id)) continue;
    seen.add(source.id);
    cards.push({ id: source.id, title, evidence, reasonKey: retrievalReasonKey(reason.kind), isSolved: source.isSolved, hasBestAnswer: source.bestAnswerPostId !== null, href });
  }
  return cards;
}
