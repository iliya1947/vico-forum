export const FORUM_SEARCH_LIMIT = 200;

export function normalizeForumSearchQuery(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

export function forumSearchQueryTooLong(normalized: string): boolean {
  return Array.from(normalized).length > FORUM_SEARCH_LIMIT;
}
