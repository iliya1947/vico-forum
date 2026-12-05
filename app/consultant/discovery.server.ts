import { readConsultantPublicTagKeys } from "./dependencies.server";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { boundedRetrievalQuery } from "../../db/forum-retrieval-document";
import type { ForumRetrievalRequest } from "../../db/forum-retrieval";
import { matchingPublicRetrievalSources, type PublicRetrievalSource } from "../../db/forum-retrieval-source";
import type { ForumOutputSnapshot } from "../../db/forum-output-snapshot";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { forumCategoryPath, forumSearchPath, forumSectionPath, forumTagPath } from "../forum/paths";
import { boundedRetrievalLabel, isRetrievalRouteId, isRetrievalTagKey, publicRetrievalCards } from "../forum/retrieval-presentation";
import type { ConsultantCard, ConsultantRequest, ConsultantResult } from "./contract";
import type { ConsultantDependencies } from "./dependencies.server";
import type { Disclosure } from "./disclosure.server";

import { meaningfulSubject } from "./placement.server";

export function wantsTopicDiscovery(input: ConsultantRequest): boolean {
  return input.continuation?.clarifyIntent === "discovery" || /^(?:(?:is there|are there)\s+(?:(?:already|an?|any|existing)\s+)*(?:topics?|discussions?)|(?:find|search(?: for)?|look for)\s+(?:a |the |existing )?(?:topics?|discussions?)|(?:есть (?:ли )?(?:уже )?|найди |найти |ищу )тем[аыу]|יש (?:כבר )?נושא|(?:מצא|חפש) נושא)/iu.test(input.question.normalize("NFKC").trim());
}

const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\s+/gu, " ");
function safeTerm(value: string): string | null {
  const term = normalize(value).replace(/[?!]+$/u, "").trim();
  return boundedRetrievalQuery(term);
}

export function consultantDiscoveryTerm(input: ConsultantRequest): string | null {
  // Explicit discovery and narrowly recognized technical-question forms.
  // Never send the raw page model, selected profile, session or permissions.
  const value = normalize(input.question);
  if (input.page.kind === "search" && /^(?:similar topics|related topics|find more|похожие темы|найди ещё|נושאים דומים|מצא עוד)[.!?]?$/iu.test(value)) {
    return safeTerm(input.page.term);
  }
  const patterns = [
    /^(?:is there|are there)\s+(?:(?:already|an?|any|existing)\s+)*(?:topics?|discussions?)(?: already)?\s+(?:about|on|for)\s+(.+)$/iu,
    /^есть\s+(?:ли\s+)?(?:уже\s+)?тем[аы]\s+(?:про|об?)\s+(.+)$/iu,
    /^יש\s+(?:כבר\s+)?נושא\s+(?:על|בנושא)\s+(.+)$/u,
    /^(?:please\s+)?(?:find|search(?: for)?|look for)\s+(?:(?:a|the|existing)\s+)?(?:topics?|discussions?)\s+(?:about|on)\s+(.+)$/iu,
    /^(?:find|search for|look for)\s+(.+)$/iu,
    /^(?:найди|найти|ищу|поиск)\s+(?:тем[уыа]\s+)?(?:про\s+|об?\s+)?(.+)$/iu,
    /^(?:חפש|למצוא|מצא)\s+(?:נושא\s+)?(?:על\s+|בנושא\s+)?(.+)$/u,
    /^(?:how (?:do i |to |can i )?(?:fix|resolve|solve)|как (?:исправить|решить|устранить)|איך (?:לתקן|לפתור))\s+(.+)$/iu,
    /^(?:similar questions? about|похожие вопросы (?:про|об?)|שאלות דומות (?:על|בנושא))\s+(.+)$/iu,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(value);
    if (match) return meaningfulSubject(match[1]) ? safeTerm(match[1]) : null;
  }
  if (input.continuation?.clarifyIntent === "discovery") return meaningfulSubject(value) ? safeTerm(value) : null;
  // A submitted standalone technical identifier is useful without inference.
  return /^[A-Za-z0-9_.:/#+@-]+$/u.test(value) && /[A-Za-z]/u.test(value) &&
    (/[0-9_.:/#+@-]/u.test(value) || /^[A-Z][A-Z0-9_]{2,}$/u.test(value)) ? safeTerm(value) : null;
}

function helpScope(input: ConsultantRequest) {
  return input.page.kind === "category" && input.page.categoryId === HELP_SOLUTIONS_CATEGORY_ID ||
    input.page.kind === "editor" && input.page.destination === "help" ||
    /^(?:similar questions?|похожие вопросы|שאלות דומות)(?:\s|$)/iu.test(input.question);
}
function requestFor(input: ConsultantRequest, term: string): ForumRetrievalRequest {
  return helpScope(input) ? { scope: "help", query: { title: term, body: "", tags: [] }, limit: 5 }
    : { scope: "forum", query: term, limit: 50 };
}

// The selected evidence must survive any later request-side admission close.
// Compare the exact bounded canonical projection, including revision identity,
// visibility membership, tags and current solved/location metadata.
// Local no-hit placement can instead return a replacement rebuilt entirely
// from this final native view. Source-dependent checks still discard on false.
export type NavigationEvidenceCheck = (snapshot: ForumOutputSnapshot) => Promise<boolean | { replacement: ConsultantResult }>;
async function currentSources(retrieval: Pick<ForumOutputSnapshot, "publicSources">, expected: readonly PublicRetrievalSource[]) {
  if (!expected.length) return true;
  const current = await retrieval.publicSources(expected.map(source => source.id));
  return matchingPublicRetrievalSources(expected, current).size === expected.length;
}

export async function discoverConsultantTopics(input: ConsultantRequest, term: string, deps: ConsultantDependencies, signal?: AbortSignal) {
  const retrieval = deps.retrieval();
  const request = requestFor(input, term);
  const locale = deps.locale();
  // Cards keep their requested corpus. The explicit full-results link is the
  // ordinary forum Search for the same term, not an unfiltered Help landing page.
  const moreHref = forumSearchPath(locale) + "?" + new URLSearchParams({ q: term }).toString();
  const unavailable = () => ({ cards: [] as ConsultantCard[], moreHref, verification: "unavailable" as const,
    revalidate: async () => false });
  if (!retrieval || signal?.aborted) return unavailable();
  try {
    const result = await retrieval.hybridSearch(request, (request.limit ?? 50) + 16, signal);
    const presented = publicRetrievalCards(locale, result.ranked, result.ranked.length)
      .filter(item => boundedRetrievalLabel(item.title, 200).trim()).slice(0, 3);
    const cards: ConsultantCard[] = presented.map(item => ({
      feature: "search", labelKey: "retrievalRelatedTopic", instructionKey: item.reasonKey,
      href: item.href, resourceLabel: boundedRetrievalLabel(item.title, 200), evidence: item.evidence, isSolved: item.isSolved, hasBestAnswer: item.hasBestAnswer,
    }));
    const ids = new Set(presented.map(item => item.id));
    const evidence = result.ranked.filter(item => ids.has(item.source.id)).map(item => item.source);
    return { cards, moreHref, verification: result.verification,
      revalidate: (snapshot: ForumOutputSnapshot) => currentSources(snapshot, evidence) };
  } catch (error) {
    if (!(error instanceof ForumStorageUnavailableError)) throw error;
    return unavailable();
  }
}

type EditorIntent = { kind: "title" | "tags" | "placement"; term: string | null };
function editorIntent(question: string): EditorIntent | null {
  const value = normalize(question);
  const patterns: readonly [EditorIntent["kind"], RegExp][] = [
    ["title", /^(?:suggest (?:a )?title (?:for|about)|(?:предложи|подбери) заголовок (?:для|про)|הצע כותרת (?:ל|עבור|על))\s+(.+)$/iu],
    ["tags", /^(?:suggest tags (?:for|about)|(?:предложи|подбери) теги (?:для|про)|הצע תגיות (?:ל|עבור|על))\s+(.+)$/iu],
    ["placement", /^(?:which section for|where (?:should i |to )?(?:post|ask) about|в какой раздел (?:писать )?(?:про|об?)|איפה (?:לפרסם|לשאול) (?:על|בנושא))\s+(.+)$/iu],
  ];
  for (const [kind, pattern] of patterns) {
    const match = pattern.exec(value);
    if (match) return { kind, term: safeTerm(match[1]) };
  }
  return null;
}

/** Advisory only. The panel never reads a form, attachment or raw draft.
 * A proposed title is the user's explicit topic phrase, not an invented
 * summary or copied title. Tags and placement require verified public evidence. */
export async function suggestConsultantEditor(input: ConsultantRequest, actor: string, disclosure: Disclosure,
  deps: ConsultantDependencies, signal?: AbortSignal, onU4?: () => void,
  onEvidence?: (check: NavigationEvidenceCheck) => void): Promise<ConsultantCard[] | null> {
  if (input.page.kind !== "editor") return null;
  const intent = editorIntent(input.question);
  if (!intent) return null;
  const retrieval = deps.retrieval();
  if (!retrieval) return null;
  onU4?.();
  deps.provider()?.requireTopicCreation();
  if (!disclosure.complete || !disclosure.permissions.has("forum.topic.create") ||
    (await deps.restrictions(actor)).has("topics.create") || !intent.term) return [];
  const page = input.page;
  if (intent.kind === "tags" && page.tagIds === undefined) return [];
  const locale = deps.locale();
  const reader = deps.reader();
  const selectedTagsCurrent = async (current: Pick<typeof reader, "readTags">) => {
    if (intent.kind !== "tags" || !page.tagIds?.length) return true;
    const keys = await readConsultantPublicTagKeys(current);
    return keys !== undefined && page.tagIds.every(tag => keys.includes(tag));
  };
  if (!await selectedTagsCurrent(reader)) return [];
  const help = forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID);
  let destination = help;
  const evidence = new Map<string, PublicRetrievalSource>();
  const sections = new Map<string, { name: string; categoryId: string }>();
  if (page.destination === "section") {
    if (!isRetrievalRouteId(page.sectionId) || page.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID) return [];
    const section = await reader.readSection(page.sectionId);
    if (!section || section.id !== page.sectionId || section.category.id === HELP_SOLUTIONS_CATEGORY_ID || !isRetrievalRouteId(section.id)) return [];
    destination = forumSectionPath(locale, section.id);
    sections.set(section.id, { name: section.name, categoryId: section.category.id });
  }
  const finalize = async (cards: ConsultantCard[]) => {
    if (!cards.length || signal?.aborted) return [];
    const current = await deps.disclosure(actor, true);
    if (!current.complete || !current.permissions.has("forum.topic.create") ||
      (await deps.restrictions(actor)).has("topics.create")) return [];
    onEvidence?.(async snapshot => {
      if (!await selectedTagsCurrent(snapshot.reader)) return false;
      for (const [id, expected] of sections) {
        const section = await snapshot.reader.readSection(id);
        if (!section || section.id !== id || section.name !== expected.name ||
          section.category.id !== expected.categoryId) return false;
      }
      return currentSources(snapshot, [...evidence.values()]);
    });
    return cards;
  };
  if (intent.kind === "title") {
    return finalize([{ feature: "sections", labelKey: "retrievalSuggestedTitle", instructionKey: "retrievalTitleReview",
      href: destination, resourceLabel: boundedRetrievalLabel(intent.term, 200) }]);
  }
  const request = intent.kind === "placement"
    ? { scope: "forum" as const, query: intent.term, limit: 50 }
    : requestFor(input, intent.term);
  const { ranked } = await retrieval.hybridSearch(request, 16, signal);
  const cards: ConsultantCard[] = [];
  const seen = new Set<string>();
  const selectedTags = new Set(page.tagIds ?? []);
  for (const { source } of ranked) {
    if (cards.length >= 3) break;
    if (intent.kind === "tags") {
      for (const tag of source.tags) {
        if (cards.length >= 3) break;
        if (seen.has(tag) || selectedTags.has(tag) || !isRetrievalTagKey(tag)) continue;
        seen.add(tag);
        evidence.set(source.id, source);
        cards.push({ feature: "tags", labelKey: "retrievalSuggestedTag", instructionKey: "consultantTags",
          href: forumTagPath(locale, tag), resourceLabel: boundedRetrievalLabel(tag, 64) });
      }
    } else {
      const sectionId = source.sectionId;
      if (sectionId === null) {
        if (!seen.has(HELP_SOLUTIONS_SERVICE_SECTION_ID)) {
          seen.add(HELP_SOLUTIONS_SERVICE_SECTION_ID);
          evidence.set(source.id, source);
          cards.push({ feature: "help", labelKey: "retrievalSuggestedSection", instructionKey: "consultantPlacement", href: help });
        }
      } else if (!seen.has(sectionId) && isRetrievalRouteId(sectionId) && sectionId !== HELP_SOLUTIONS_SERVICE_SECTION_ID) {
        const section = await reader.readSection(sectionId);
        if (!section || section.category.id === HELP_SOLUTIONS_CATEGORY_ID || section.id !== sectionId) continue;
        seen.add(sectionId);
        evidence.set(source.id, source);
        sections.set(section.id, { name: section.name, categoryId: section.category.id });
        cards.push({ feature: "sections", labelKey: "retrievalSuggestedSection", instructionKey: "consultantPlacement",
          href: forumSectionPath(locale, sectionId), resourceLabel: boundedRetrievalLabel(section.name, 200) });
      }
    }
  }
  return finalize(cards);
}
