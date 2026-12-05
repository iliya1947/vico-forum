import type { PublicRetrievalCard } from "./retrieval-presentation";
import { forumSearchPath } from "./paths";

export const SEARCH_RELATED_LIMIT = 16;
export const SEARCH_NATIVE_LIMIT = 50;
export const HELP_SIMILAR_LIMIT = 5;
export const HELP_RETRIEVAL_REQUEST_FIELD = "retrievalRequestId";
export const HELP_RETRIEVAL_BINDING_FIELD = "retrievalSessionBinding";
export function isHelpRetrievalRequestId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value);
}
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
