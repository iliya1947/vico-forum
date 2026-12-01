import type { PublicRetrievalCard } from "./retrieval-presentation";
import { forumSearchPath } from "./paths";

export const SEARCH_RELATED_LIMIT = 16;
export const SEARCH_NATIVE_LIMIT = 50;
export const HELP_SIMILAR_LIMIT = 5;
export interface SearchRelatedAdmission {
  readonly actorId: string;
  readonly binding: string;
}
export interface SearchRelatedResponse {
  readonly query: string;
  readonly cards: readonly PublicRetrievalCard[];
}
export function searchRelatedPath(locale: string): string {
  return forumSearchPath(locale) + "/related";
}
