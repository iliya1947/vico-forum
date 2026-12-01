import type { ForumHelpSimilarQuestionQuery } from "./forum-repository";

/** Canonical Help term policy shared by native SQL and current public retrieval evidence. */
export const HELP_SIMILAR_TITLE_TERM_LIMIT = 6;
const HELP_SIMILAR_BODY_TERM_LIMIT = 6;
const HELP_SIMILAR_TAG_TERM_LIMIT = 4;
const HELP_SIMILAR_TAG_SEARCH_TERM_LIMIT = 4;
const HELP_SIMILAR_TOTAL_TERM_LIMIT = 16;
const HELP_SIMILAR_BODY_INPUT_LIMIT = 4_000;
const HELP_SIMILAR_TAG_INPUT_LIMIT = 8;
const HELP_SIMILAR_TAG_LENGTH_LIMIT = 100;
const HELP_SIMILAR_SINGLE_LETTER_TECH_TERMS = new Set(["c", "r"]);
const HELP_SIMILAR_TITLE_STOP_WORDS = new Set([
  "a", "an", "and", "are", "at", "be", "can", "could", "did", "do", "does", "for", "from",
  "how", "i", "in", "is", "my", "of", "on", "or", "our", "should", "that", "the", "this",
  "to", "we", "what", "when", "where", "which", "who", "why", "with", "would", "you", "your",
  "в", "вы", "где", "для", "и", "из", "или", "как", "какая", "какие", "какой", "когда", "кто",
  "ли", "мой", "моя", "мои", "мы", "на", "надо", "нужно", "почему", "с", "что", "это", "эта",
  "этот", "я",
  "או", "איך", "איפה", "אני", "אנחנו", "את", "אתם", "האם", "זה", "זאת", "למה", "מה", "מי",
  "מתי", "על", "עם", "של",
]);

export function helpSimilarNormalizedTags(tags: readonly string[]): string[] {
  return [...new Set(
    tags
      .slice(0, HELP_SIMILAR_TAG_INPUT_LIMIT)
      .map((tag) => tag
        .slice(0, HELP_SIMILAR_TAG_LENGTH_LIMIT)
        .normalize("NFKC")
        .trim()
        .replace(/\s+/gu, " ")
        .toLowerCase())
      .filter(Boolean),
  )];
}

export function helpSimilarSearchTerms(query: ForumHelpSimilarQuestionQuery): string[] {
  const titleTerms = helpSimilarTitleTerms(query.title, HELP_SIMILAR_TITLE_TERM_LIMIT);
  const normalizedTags = helpSimilarNormalizedTags(query.tags);
  const tagTerms = [...new Set(normalizedTags.flatMap((tag) => [
    tag,
    ...helpSimilarTextTerms(tag, HELP_SIMILAR_TAG_TERM_LIMIT),
  ]))].slice(0, HELP_SIMILAR_TAG_SEARCH_TERM_LIMIT);
  const bodyTerms = helpSimilarTextTerms(
    query.body.slice(0, HELP_SIMILAR_BODY_INPUT_LIMIT),
    HELP_SIMILAR_BODY_TERM_LIMIT,
  );
  const ordered = [...titleTerms, ...tagTerms, ...bodyTerms];

  return [...new Set(ordered)].slice(0, HELP_SIMILAR_TOTAL_TERM_LIMIT);
}

export function helpSimilarTitleTerms(value: string, limit: number): string[] {
  const normalized = value.normalize("NFKC").toLowerCase();
  const chunks = normalized.match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? [];
  const terms: string[] = [];
  for (const chunk of chunks) {
    const semanticLength = chunk.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
    const keep = semanticLength >= 2
      || /[+#]/u.test(chunk)
      || HELP_SIMILAR_SINGLE_LETTER_TECH_TERMS.has(chunk);
    if (!keep || HELP_SIMILAR_TITLE_STOP_WORDS.has(chunk) || terms.includes(chunk)) continue;
    terms.push(chunk);
    if (terms.length >= limit) break;
  }
  return terms;
}

function helpSimilarTextTerms(value: string, limit: number): string[] {
  const normalized = value.normalize("NFKC").toLowerCase();
  const chunks = normalized.match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? [];
  const terms: string[] = [];
  for (const chunk of chunks) {
    if (!usefulHelpSimilarTerm(chunk) || terms.includes(chunk)) continue;
    terms.push(chunk);
    if (terms.length >= limit) break;
  }
  return terms;
}

export function usefulHelpSimilarTerm(value: string): boolean {
  const semanticLength = value.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  return semanticLength >= 3 || (semanticLength === 1 && /[+#]/u.test(value));
}

export function helpSimilarTitleTokenPattern(value: string): string {
  let escaped = value;
  for (const char of ["\\", "^", "$", ".", "*", "+", "?", "(", ")", "[", "]", "{", "}", "|"]) {
    escaped = escaped.split(char).join("\\" + char);
  }
  return `(^|[^[:alnum:]_])${escaped}([^[:alnum:]_]|$)`;
}

