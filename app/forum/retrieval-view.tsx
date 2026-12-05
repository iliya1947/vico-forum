import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useMatches, useNavigation, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { useHeaderAuthUser } from "../auth/auth-controls";
import { subscribeAuthSessionChanged } from "../auth/session-change";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { SEARCH_RELATED_LIMIT, searchRelatedPath, HELP_RETRIEVAL_REQUEST_FIELD, type SearchRelatedAdmission } from "./retrieval-contract";
import type { HelpSimilarQuestionsActionData } from "./mutations.server";
import { isRetrievalRouteId, isRetrievalTopicHref, isRetrievalReasonKey, RETRIEVAL_PUBLIC_EVIDENCE_LIMIT, type PublicRetrievalCard } from "./retrieval-presentation";

/** Decode the resource independently of any loader trust. Only canonical
 * topic links, bounded literal evidence and known UI reason keys are accepted. */
export function decodeSearchRelated(value: unknown, locale: string, query: string): PublicRetrievalCard[] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (Object.keys(record).some(key => key !== "query" && key !== "cards") || record.query !== query ||
    !Array.isArray(record.cards) || record.cards.length > SEARCH_RELATED_LIMIT) return null;
  const cards: PublicRetrievalCard[] = [];
  const seen = new Set<string>();
  for (const raw of record.cards) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const card = raw as Record<string, unknown>;
    if (Object.keys(card).some(key => !["id", "title", "href", "reasonKey", "evidence", "isSolved", "hasBestAnswer"].includes(key)) ||
      typeof card.id !== "string" || !isRetrievalRouteId(card.id) || seen.has(card.id) ||
      typeof card.title !== "string" || !card.title.trim() || card.title.length > 640 ||
      typeof card.evidence !== "string" || !card.evidence.trim() || card.evidence.length > RETRIEVAL_PUBLIC_EVIDENCE_LIMIT ||
      !isRetrievalReasonKey(card.reasonKey) || typeof card.isSolved !== "boolean" || typeof card.hasBestAnswer !== "boolean" ||
      typeof card.href !== "string") return null;
    if (!isRetrievalTopicHref(locale, card.href, card.id)) return null;
    seen.add(card.id);
    cards.push({ id: card.id, title: card.title, href: card.href, evidence: card.evidence,
      reasonKey: card.reasonKey, isSolved: card.isSolved, hasBestAnswer: card.hasBestAnswer });
  }
  return cards;
}

export function RelatedTopicCards({ cards }: { cards: readonly PublicRetrievalCard[] }) {
  const { t } = useTranslation("common");
  return <ul className="section-topic-list">
    {cards.map(card => <li key={card.id}>
      <Link className="section-topic-card" to={card.href}>
        <span className="section-topic-copy">
          <strong><bdi dir="auto">{card.title}</bdi></strong>
          <small>{t(card.reasonKey)}</small>
          <small><bdi dir="auto">{card.evidence}</bdi></small>
          <small>{t(card.isSolved ? "solved" : "retrievalUnsolved")}</small>
          {card.hasBestAnswer ? <small>{t("bestAnswer")}</small> : null}
        </span>
      </Link>
    </li>)}
  </ul>;
}

export function SearchRelatedResults({ locale, query, admission, edited, lexicalIds }: {
  locale: string; query: string; admission?: SearchRelatedAdmission; edited: boolean; lexicalIds: readonly string[];
}) {
  const { t } = useTranslation("common");
  const actor = useHeaderAuthUser()?.id;
  const boundary = useMatches().find(match => match.id === "routes/locale-boundary")?.loaderData as
    { authUser?: { id: string } | null; consultantIdentity?: { binding: string | null; observation: string } } | undefined;
  const observation = boundary?.consultantIdentity?.observation;
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const actorId = admission?.actorId;
  const binding = admission?.binding;
  const key = JSON.stringify([location.key, locale, query, actorId, binding, observation]);
  const identityReady = !!query && !!actorId && !!binding && actor === actorId && actorId === boundary?.authUser?.id &&
    binding === boundary?.consultantIdentity?.binding && !!observation && !edited &&
    navigation.state === "idle" && revalidator.state === "idle";
  const [suspended, setSuspended] = useState(false);
  const suspendedRef = useRef(false);
  const ready = identityReady && !suspended;
  // One attempt per committed observation, never per focus event.
  const attempted = useRef<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ key: string; cards: readonly PublicRetrievalCard[] } | null>(null);
  const committed = useRef({ key, observation, identityReady });
  const refresh = useRef<{ baseline: string | undefined; completed: boolean } | null>(null);
  const background = useRef(false);
  const restore = useCallback(() => {
    const check = refresh.current;
    const latest = committed.current;
    if (!check?.completed || !latest.identityReady || !latest.observation || latest.observation === check.baseline ||
      background.current || document.visibilityState === "hidden") return;
    refresh.current = null;
    suspendedRef.current = false;
    setSuspended(false);
  }, []);
  const invalidate = useCallback(() => {
    refresh.current = null;
    suspendedRef.current = true;
    active.current?.abort();
    setResult(null);
    setSuspended(true);
  }, []);
  const refreshIdentity = useCallback(() => {
    if (!suspendedRef.current || background.current || document.visibilityState === "hidden" ||
      (refresh.current && !refresh.current.completed)) return;
    const check = { baseline: committed.current.observation, completed: false };
    refresh.current = check;
    void Promise.resolve(revalidator.revalidate()).then(() => {
      if (refresh.current !== check) return;
      check.completed = true;
      restore();
    }).catch(() => { if (refresh.current === check) refresh.current = null; });
  }, [revalidator.revalidate, restore]);
  useLayoutEffect(() => {
    const previous = committed.current;
    committed.current = { key, observation, identityReady };
    if (!ready || previous.key !== key) {
      active.current?.abort();
      setResult(null);
    }
    restore();
  }, [key, observation, identityReady, ready, restore]);
  useEffect(() => {
    if (!ready || !actorId || !binding || attempted.current === key) return;
    const controller = new AbortController();
    active.current = controller;
    // StrictMode's synchronous cleanup may cancel an effect before a request
    // starts. The microtask records an attempt only for the live effect.
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted || suspendedRef.current || committed.current.key !== key ||
        attempted.current === key || document.visibilityState === "hidden") return;
      attempted.current = key;
      try {
        const response = await fetch(searchRelatedPath(locale), {
          method: "POST", mode: "same-origin", credentials: "same-origin", redirect: "error",
          cache: "no-store", referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json", Accept: "application/json",
            [CONSULTANT_EXPECTED_ACTOR_HEADER]: encodeURIComponent(actorId),
            [CONSULTANT_EXPECTED_SESSION_HEADER]: binding },
          body: JSON.stringify({ query }), signal: controller.signal,
        });
        if (!response.ok || response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") return;
        const cards = decodeSearchRelated(await response.json(), locale, query);
        if (!controller.signal.aborted && !suspendedRef.current && committed.current.key === key &&
          committed.current.identityReady && cards) setResult({ key, cards });
      } catch { /* Search's canonical lexical results remain unchanged. */ }
    });
    return () => { controller.abort(); if (active.current === controller) active.current = null; };
  }, [ready, key, locale, query, actorId, binding]);
  useLayoutEffect(() => {
    const blur = () => { background.current = true; invalidate(); };
    const focus = () => { background.current = false; refreshIdentity(); };
    const visibility = () => {
      if (document.visibilityState === "hidden") blur();
      else { background.current = !document.hasFocus(); refreshIdentity(); }
    };
    const show = (event: PageTransitionEvent) => {
      if (event.persisted) { background.current = !document.hasFocus(); refreshIdentity(); }
    };
    const unsubscribe = subscribeAuthSessionChanged(() => { invalidate(); refreshIdentity(); });
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    window.addEventListener("pagehide", blur);
    window.addEventListener("pageshow", show);
    document.addEventListener("visibilitychange", visibility);
    if (document.visibilityState === "hidden") blur();
    return () => {
      unsubscribe(); window.removeEventListener("blur", blur); window.removeEventListener("focus", focus);
      window.removeEventListener("pagehide", blur); window.removeEventListener("pageshow", show);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [invalidate, refreshIdentity]);
  // Render against the current navigation and identity before any effect can
  // run. A stale promise cannot publish into a different committed query.
  const lexical = new Set(lexicalIds);
  const cards = ready && result?.key === key ? result.cards.filter(card => !lexical.has(card.id)) : [];
  return cards.length ? <section className="search-results" aria-label={t("retrievalRelatedHeading")}>
    <h2>{t("retrievalRelatedHeading")}</h2><RelatedTopicCards cards={cards} />
  </section> : null;
}

type HelpFence = {
  requestId: string; actorId: string; binding: string; locale: string;
  settled?: { locationKey: string; observation: string };
};
/** Only the current explicit Help similarity submit may publish supplementary
 * evidence. Native lexical form and draft state are independent of this fence. */
export function useHelpRelatedFence(locale: string, enabled: boolean, related: HelpSimilarQuestionsActionData["related"]) {
  const actorId = useHeaderAuthUser()?.id;
  const boundary = useMatches().find(match => match.id === "routes/locale-boundary")?.loaderData as
    { authUser?: { id: string } | null; consultantIdentity?: { binding: string | null; observation: string } } | undefined;
  const binding = boundary?.consultantIdentity?.binding;
  const observation = boundary?.consultantIdentity?.observation;
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const idle = navigation.state === "idle" && revalidator.state === "idle";
  const [fence, setFence] = useState<HelpFence | null>(null);
  const identity = !!actorId && actorId === boundary?.authUser?.id && !!binding && !!observation;
  const valid = !!fence && enabled && identity && fence.actorId === actorId && fence.binding === binding && fence.locale === locale;
  const matched = valid && related?.requestId === fence?.requestId && related?.actorId === actorId &&
    related?.binding === binding && related?.locale === locale;
  const invalidate = () => setFence(null);
  useLayoutEffect(() => {
    if (!fence) return;
    if (!valid || revalidator.state !== "idle" || (fence.settled &&
      (!idle || fence.settled.locationKey !== location.key || fence.settled.observation !== observation))) {
      setFence(null);
    } else if (!fence.settled && navigation.state !== "idle" &&
      navigation.formData?.get(HELP_RETRIEVAL_REQUEST_FIELD) !== fence.requestId && !matched) {
      setFence(null);
    } else if (!fence.settled && idle && matched && observation) {
      setFence({ ...fence, settled: { locationKey: location.key, observation } });
    }
  }, [fence, valid, matched, idle, revalidator.state, navigation.state, navigation.formData, location.key, observation]);
  useLayoutEffect(() => {
    const clear = () => setFence(null);
    const visibility = () => { if (document.visibilityState === "hidden") clear(); };
    const unsubscribe = subscribeAuthSessionChanged(clear);
    window.addEventListener("blur", clear);
    window.addEventListener("pagehide", clear);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      unsubscribe(); window.removeEventListener("blur", clear); window.removeEventListener("pagehide", clear);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  function begin(): string {
    if (!enabled || !identity || !actorId || !binding || !idle || document.visibilityState === "hidden" ||
      typeof crypto.randomUUID !== "function") {
      invalidate();
      return "";
    }
    const requestId = crypto.randomUUID();
    setFence({ requestId, actorId, binding, locale });
    return requestId;
  }
  return { binding: identity ? binding ?? "" : "", begin, invalidate,
    show: !!(matched && idle && fence?.settled?.locationKey === location.key &&
      fence?.settled?.observation === observation) };
}
