import type {
  ForumReader,
  ForumSearchResult,
  ForumHelpSimilarQuestionQuery,
  ForumHelpSimilarQuestionSummary,
} from "./forum-repository";

export type ForumRetrievalRequest =
  | { readonly scope: "forum"; readonly query: string; readonly limit?: number }
  | { readonly scope: "help"; readonly query: ForumHelpSimilarQuestionQuery; readonly limit?: number };

export type ForumRetrievalLexicalResult =
  | { readonly scope: "forum"; readonly items: ForumSearchResult[] }
  | { readonly scope: "help"; readonly items: ForumHelpSimilarQuestionSummary[] };

/**
 * Shared retrieval entry for later U4 orchestration. In U3 this is only the
 * canonical lexical fallback: no change to Search/Help rank, corpus, limits,
 * visibility or error semantics; no derived-index dependency or provider call.
 */
export class ForumRetrievalService {
  constructor(private readonly lexical: Pick<ForumReader, "search" | "searchHelpSolutionsSimilar">) {}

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
}
