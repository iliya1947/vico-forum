import { helpSimilarTitleTerms } from "../../db/forum-help-similarity-terms";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { forumCategoryPath, forumSectionPath } from "../forum/paths";
import { boundedRetrievalLabel, isRetrievalRouteId } from "../forum/retrieval-presentation";
import { CONSULTANT_CATALOG_VERSION, type ConsultantCard, type ConsultantRequest, type ConsultantResult } from "./contract";
import type { ConsultantDependencies } from "./dependencies.server";
import type { Disclosure } from "./disclosure.server";
import type { NavigationEvidenceCheck } from "./discovery.server";

const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
export function meaningfulSubject(value: string | null): value is string {
  return !!value && !/^(?:(?:my|this|that|such|the|a|an|some)\s+)*(?:question|error|problem|issue|topic)[.!?]?$|^(?:(?:мо[яйюего]+|эт[а-я]+|так[а-я]+|како[а-я]+)\s+)*(?:вопрос[а-я]*|ошибк[а-я]*|проблем[а-я]*)[.!?]?$|^(?:השאלה שלי|השאלה|השגיאה הזאת|שגיאה כזאת|הבעיה הזאת)[.!?]?$/iu.test(value.trim());
}
export function placementSubject(input: ConsultantRequest): { requested: boolean; term: string | null } {
  const question = input.question.normalize("NFKC").trim();
  const pattern = /^(?:which (?:section|category) (?:for|fits)|where (?:should i |can i |to )?(?:post|ask)(?: a question)? (?:about|on)|(?:в какой раздел|где|куда) (?:писать|спросить|задать вопрос)?\s*(?:про|об?)|איפה (?:לפרסם|לשאול)(?: שאלה)? (?:על|בנושא)|איזה (?:מדור|קטגוריה) מתאים ל)\s+(.+)$/iu;
  const match = pattern.exec(question);
  const continued = input.continuation?.clarifyIntent === "placement";
  const term = (match?.[1] ?? (continued ? question : "")).replace(/[.!?]+$/u, "").trim();
  return { requested: !!match || continued || /^(?:which (?:section|category).*(?:question|post)|where (?:should i |can i |to )?(?:ask|post)(?: my question)?|какой раздел подходит|куда (?:задать|писать)|איזה (?:מדור|קטגוריה) מתאים|איפה (?:לשאול|לפרסם))(?:.*)$/iu.test(question),
    term: meaningfulSubject(term) && term.length <= 200 ? term : null };
}
function containsName(subject: string, name: string) {
  const text = normalize(subject), term = normalize(name), word = /[\p{L}\p{N}\p{M}]/u;
  if (term.length < 3) return false;
  for (let at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + term.length)) {
    if (!word.test(text[at - 1] ?? "") && !word.test(text[at + term.length] ?? "")) return true;
  }
  return false;
}

function nameScore(subject: string | null, name: string): number {
  if (!subject) return 0;
  if (containsName(subject, name)) return 100 + Math.min(name.length, 200);
  const terms = new Set(helpSimilarTitleTerms(subject, 16));
  return helpSimilarTitleTerms(name.slice(0, 200), 16).filter(term => term.length >= 3 && terms.has(term)).length;
}

/** An ordinary category is a placement intermediary only while a real
 * ordinary Section can still provide the next native step. */
export function hasPlacementSection(category: { readonly sections: readonly { readonly id: string }[] }): boolean {
  return category.sections.some(section => section.id !== HELP_SOLUTIONS_SERVICE_SECTION_ID && isRetrievalRouteId(section.id));
}

/** No inference: only current ordinary structure and native creation guards.
 * A topic search miss is not proof that a new section exists or can be written. */
export async function consultantPlacement(input: ConsultantRequest, subject: string | null, actor: string,
  disclosure: Disclosure, deps: ConsultantDependencies, noMatch: boolean,
  onEvidence?: (check: NavigationEvidenceCheck) => void): Promise<ConsultantResult> {
  const locale = deps.locale();
  const help = forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID);
  const canCreate = disclosure.complete && disclosure.permissions.has("forum.topic.create") &&
    !(await deps.restrictions(actor)).has("topics.create");
  const page = input.page;
  const section = !subject && page.kind === "section" && page.sectionId !== HELP_SOLUTIONS_SERVICE_SECTION_ID
    ? await deps.reader().readSection(page.sectionId) : undefined;
  const category = !subject && page.kind === "category" && page.categoryId !== HELP_SOLUTIONS_CATEGORY_ID
    ? await deps.reader().readCategory(page.categoryId) : undefined;
  const contextual = section && section.category.id !== HELP_SOLUTIONS_CATEGORY_ID && isRetrievalRouteId(section.id)
    ? { ...section, kind: "section" as const } : category && isRetrievalRouteId(category.id) && hasPlacementSection(category)
      ? { ...category, kind: "category" as const } : null;
  const contextualHelp = !subject && page.kind === "category" && page.categoryId === HELP_SOLUTIONS_CATEGORY_ID;
  const hierarchy = await deps.reader().readHomepage();
  const ordinary = hierarchy.filter(category => category.id !== HELP_SOLUTIONS_CATEGORY_ID && isRetrievalRouteId(category.id));
  const sectionMatches = ordinary.flatMap(category => category.sections)
    .filter(section => section.id !== HELP_SOLUTIONS_SERVICE_SECTION_ID && isRetrievalRouteId(section.id))
    .map(section => ({ item: section, score: nameScore(subject, section.name) }));
  const categoryMatches = ordinary.filter(hasPlacementSection).map(category => ({ item: category, score: nameScore(subject, category.name) }));
  const bestScore = sectionMatches.reduce((best, match) => Math.max(best, match.score),
    categoryMatches.reduce((best, match) => Math.max(best, match.score), 0));
  const sections = sectionMatches.filter(match => match.score > 0 && match.score === bestScore).map(match => match.item);
  const categories = categoryMatches.filter(match => match.score > 0 && match.score === bestScore).map(match => match.item);
  const ambiguous = sections.length > 1 || sections.length === 0 && categories.length > 1;
  const clarify = (!subject && !contextual && !contextualHelp || ambiguous) && !input.continuation?.clarifyIntent;
  const destination = contextual ?? (!clarify && sections.length === 1 ? { ...sections[0], kind: "section" as const }
    : !clarify && sections.length === 0 && categories.length === 1 ? { ...categories[0], kind: "category" as const } : null);
  const card: ConsultantCard = destination ? { feature: "sections", labelKey: destination.kind === "category" ? "categoryLabel" : "retrievalSuggestedSection",
    instructionKey: destination.kind === "category" ? "consultantCategoryBrowse"
      : canCreate && !clarify ? "consultantPlacement" : "consultantOpenPage",
    href: destination.kind === "section" ? forumSectionPath(locale, destination.id) : forumCategoryPath(locale, destination.id),
    resourceLabel: boundedRetrievalLabel(destination.name, 200) }
    : { feature: "help", labelKey: "helpSolutionsHeading",
      instructionKey: canCreate && !clarify ? "consultantPlacement" : "helpSolutionsIntro", href: help };
  const result: ConsultantResult = { catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: input.consultationId, turnId: input.turnId,
    kind: "navigation", cards: [card],
    ...(clarify ? { notice: "clarify" as const, clarification: noMatch ? "discovery" as const : "placement" as const }
      : noMatch ? { notice: canCreate && destination?.kind !== "category" ? "no-match" as const : "no-match-read" as const } : {}) };
  onEvidence?.(async snapshot => {
    const current = await consultantPlacement(input, subject, actor, disclosure,
      { ...deps, reader: () => snapshot.reader, restrictions: async () => snapshot.restrictions }, noMatch);
    if (JSON.stringify(current) === JSON.stringify(result)) return true;
    // A healthy no-hit still needs an available next step after its old
    // destination changes. Reuse this current result, not the stale card or a
    // new retrieval/provider call. Contextual navigation keeps its fallback.
    return noMatch ? { replacement: current } : false;
  });
  return result;
}
