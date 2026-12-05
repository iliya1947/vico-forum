import { forumSearchPath } from "../forum/paths";
import { RETRIEVAL_PUBLIC_EVIDENCE_LIMIT, isRetrievalReasonKey, isRetrievalTopicHref } from "../forum/retrieval-presentation";
import {
  CONSULTANT_CATALOG_VERSION, CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER, consultantPath, type ConsultantCard,
  type ConsultantRequest, type ConsultantResult, type ConsultantReplayStatus,
} from "./contract";

type UnknownRecord = Record<string, unknown>;
function record(value: unknown, keys: readonly string[]): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every(key => keys.includes(key)) ? value as UnknownRecord : null;
}
function sameLocalePath(href: unknown, locale: string): href is string {
  if (typeof href !== "string" || href.length > 2048 || !href.startsWith("/") || href.startsWith("//") ||
      href.includes("\\") || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(href)) return false;
  try {
    const url = new URL(href, "https://consultant.invalid");
    const root = "/" + encodeURIComponent(locale);
    return url.origin === "https://consultant.invalid" &&
      (url.pathname === root || url.pathname.startsWith(root + "/"));
  } catch { return false; }
}
function fullSearchHref(href: unknown, locale: string): href is string {
  if (!sameLocalePath(href, locale)) return false;
  const url = new URL(href, "https://consultant.invalid");
  const query = url.searchParams.get("q");
  return href === forumSearchPath(locale) + "?" + url.searchParams.toString() && !url.hash && url.searchParams.size === 1 &&
    !!query?.trim() && query.length <= 200 && !/[\p{Cc}\p{Cs}\p{Cf}]/u.test(query);
}

export function decodeConsultantResult(value: unknown, request: ConsultantRequest, locale: string,
  hasMessage: (key: string) => boolean): ConsultantResult | null {
  const result = record(value, ["catalogVersion", "consultationId", "turnId", "kind", "cards", "moreHref", "answer", "notice", "clarification"]);
  if (!result || result.catalogVersion !== CONSULTANT_CATALOG_VERSION ||
    result.consultationId !== request.consultationId || result.turnId !== request.turnId ||
    (result.kind !== "navigation" && result.kind !== "fallback") ||
    !Array.isArray(result.cards) || result.cards.length < 1 || result.cards.length > 3 ||
    (result.moreHref !== undefined && !fullSearchHref(result.moreHref, locale))) return null;
  if (result.notice !== undefined && (typeof result.notice !== "string" || !["no-match", "no-match-read", "clarify", "search-unverified"].includes(result.notice)) ||
      result.clarification !== undefined && result.clarification !== "discovery" && result.clarification !== "placement" ||
      (result.notice === "clarify") !== (result.clarification !== undefined)) return null;
  const cards: ConsultantCard[] = [];
  for (const item of result.cards) {
    const card = record(item, ["feature", "labelKey", "instructionKey", "href", "resourceLabel", "evidence", "isSolved", "hasBestAnswer"]);
    if (!card || typeof card.feature !== "string" || !/^[a-z0-9-]{1,64}$/.test(card.feature) ||
        typeof card.labelKey !== "string" || !/^[A-Za-z][A-Za-z0-9]*$/.test(card.labelKey) || !hasMessage(card.labelKey) ||
        typeof card.instructionKey !== "string" || !/^[A-Za-z][A-Za-z0-9]*$/.test(card.instructionKey) || !hasMessage(card.instructionKey) ||
        !sameLocalePath(card.href, locale) || (card.resourceLabel !== undefined &&
          (typeof card.resourceLabel !== "string" || card.resourceLabel.length > 200)) ||
        (card.labelKey === "retrievalRelatedTopic" || card.evidence !== undefined || card.isSolved !== undefined || card.hasBestAnswer !== undefined
          ? card.labelKey !== "retrievalRelatedTopic" || card.feature !== "search" || !isRetrievalReasonKey(card.instructionKey) ||
            !isRetrievalTopicHref(locale, card.href) || typeof card.resourceLabel !== "string" || !card.resourceLabel.trim() ||
            typeof card.evidence !== "string" || !card.evidence.trim() || card.evidence.length > RETRIEVAL_PUBLIC_EVIDENCE_LIMIT ||
            typeof card.isSolved !== "boolean" || typeof card.hasBestAnswer !== "boolean"
          : false)) return null;
    // The server is the feature/permission authority. The client has no
    // executable registry of privileged features. Display only decoded data.
    cards.push({ feature: card.feature as ConsultantCard["feature"],
      labelKey: card.labelKey as ConsultantCard["labelKey"], instructionKey: card.instructionKey as ConsultantCard["instructionKey"],
      href: card.href, ...(typeof card.resourceLabel === "string" ? { resourceLabel: card.resourceLabel } : {}),
      ...(typeof card.evidence === "string" && typeof card.isSolved === "boolean" ? { evidence: card.evidence, isSolved: card.isSolved, hasBestAnswer: card.hasBestAnswer as boolean } : {}) });
  }
  let answer: ConsultantResult["answer"];
  if (result.answer !== undefined) {
    if (request.page.kind !== "topic") return null;
    const a = record(result.answer, ["text", "sources"]);
    if (!a || typeof a.text !== "string" || !a.text.trim() || a.text.length > 800 || /[\p{Cc}\p{Cs}\p{Cf}<>]/u.test(a.text) ||
        !Array.isArray(a.sources) || a.sources.length < 1 || a.sources.length > 3) return null;
    const sources: { href: string; label: string }[] = [];
    for (const source of a.sources) {
      const s = record(source, ["href", "label"]);
      if (!s || !sameLocalePath(s.href, locale) || typeof s.label !== "string" || !s.label.trim() || s.label.length > 200) return null;
      const url = new URL(s.href, "https://consultant.invalid");
      if (url.search || !isRetrievalTopicHref(locale, s.href, request.page.topicId) ||
          request.page.postId !== undefined && url.hash && url.hash !== "#post-" + encodeURIComponent(request.page.postId) ||
          sources.some(previous => previous.href === s.href)) return null;
      sources.push({ href: s.href, label: s.label });
    }
    answer = { text: a.text, sources };
  }
  return { catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: request.consultationId,
    turnId: request.turnId, kind: result.kind, cards,
    ...(result.notice ? { notice: result.notice as ConsultantResult["notice"] } : {}),
    ...(result.clarification ? { clarification: result.clarification as "discovery" | "placement" } : {}),
    ...(typeof result.moreHref === "string" ? { moreHref: result.moreHref } : {}), ...(answer ? { answer } : {}) };
}

export type ConsultantClientOutcome =
  | { kind: "result"; result: ConsultantResult }
  | { kind: "replay"; status: ConsultantReplayStatus }
  | { kind: "revoked" | "invalid" | "unavailable" };

export async function requestConsultant(locale: string, actor: string, binding: string, request: ConsultantRequest, signal: AbortSignal,
  hasMessage: (key: string) => boolean, transport: typeof fetch = fetch): Promise<ConsultantClientOutcome> {
  try {
    const response = await transport(consultantPath(locale), {
      method: "POST", mode: "same-origin", credentials: "same-origin",
      cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", Accept: "application/json",
        [CONSULTANT_EXPECTED_ACTOR_HEADER]: encodeURIComponent(actor), [CONSULTANT_EXPECTED_SESSION_HEADER]: binding },
      body: JSON.stringify(request), signal,
    });
    if (response.status === 401 || response.status === 409) return { kind: "revoked" };
    if (response.status === 400 || response.status === 413 || response.status === 415) return { kind: "invalid" };
    if (!response.ok || response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return { kind: "unavailable" };
    }
    const value: unknown = await response.json();
    if (response.status === 202) {
      const marker = record(value, ["status"]);
      return marker && (marker.status === "in-progress" || marker.status === "completed")
        ? { kind: "replay", status: marker.status } : { kind: "unavailable" };
    }
    const result = decodeConsultantResult(value, request, locale, hasMessage);
    return result ? { kind: "result", result } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
