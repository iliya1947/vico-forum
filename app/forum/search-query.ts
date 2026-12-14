export const FORUM_SEARCH_LIMIT = 200;

export function normalizeForumSearchQuery(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

export function forumSearchQueryTooLong(normalized: string): boolean {
  return Array.from(normalized).length > FORUM_SEARCH_LIMIT;
}

// Similar-question titles have their own product limit even though query normalization is shared.
export const HELP_SIMILAR_TITLE_LIMIT = 200;

export function helpSimilarTitleInvalid(normalized: string): boolean {
  return Array.from(normalized).length > HELP_SIMILAR_TITLE_LIMIT || normalized.includes("\u0000");
}
