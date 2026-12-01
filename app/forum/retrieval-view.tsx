import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigation, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { useHeaderAuthUser } from "../auth/auth-controls";
import { subscribeAuthSessionChanged } from "../auth/session-change";
import { CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { forumTopicPath } from "./paths";
import { SEARCH_RELATED_LIMIT, searchRelatedPath, type SearchRelatedAdmission } from "./retrieval-contract";
import { isRetrievalRouteId, RETRIEVAL_PUBLIC_EVIDENCE_LIMIT, type PublicRetrievalCard } from "./retrieval-presentation";

const reasonKeys = new Set<string>(["helpSolutionsSimilarMatchTitle", "helpSolutionsSimilarMatchTags",
  "helpSolutionsSimilarMatchBody", "retrievalMatchBestAnswer", "retrievalMatchSemantic"]);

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
    if (Object.keys(card).some(key => !["id", "title", "href", "reasonKey", "evidence", "isSolved"].includes(key)) ||
      typeof card.id !== "string" || !isRetrievalRouteId(card.id) || seen.has(card.id) ||
      typeof card.title !== "string" || !card.title.trim() || card.title.length > 640 ||
      typeof card.evidence !== "string" || !card.evidence.trim() || card.evidence.length > RETRIEVAL_PUBLIC_EVIDENCE_LIMIT ||
      typeof card.reasonKey !== "string" || !reasonKeys.has(card.reasonKey) || typeof card.isSolved !== "boolean" ||
      typeof card.href !== "string") return null;
    const base = forumTopicPath(locale, encodeURIComponent(card.id));
    if (card.href !== base) {
      if (!card.href.startsWith(base + "#post-")) return null;
      const fragment = card.href.slice((base + "#post-").length);
      try {
        const postId = decodeURIComponent(fragment);
        if (!isRetrievalRouteId(postId) || encodeURIComponent(postId) !== fragment) return null;
      } catch { return null; }
    }
    seen.add(card.id);
    cards.push({ id: card.id, title: card.title, href: card.href, evidence: card.evidence,
      reasonKey: card.reasonKey as PublicRetrievalCard["reasonKey"], isSolved: card.isSolved });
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
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const actorId = admission?.actorId;
  const binding = admission?.binding;
  const attemptKey = JSON.stringify([location.key, locale, query]);
  const key = JSON.stringify([attemptKey, actorId, binding]);
  const ready = !!query && !!actorId && !!binding && actor === actorId && !edited &&
    navigation.state === "idle" && revalidator.state === "idle";
  const attempted = useRef<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ key: string; cards: readonly PublicRetrievalCard[] } | null>(null);
  useLayoutEffect(() => {
    if (!ready) {
      active.current?.abort();
      setResult(null);
    }
  }, [ready]);
  useEffect(() => {
    if (!ready || !actorId || !binding || attempted.current === attemptKey) return;
    const controller = new AbortController();
    active.current = controller;
    // StrictMode's synchronous cleanup may cancel an effect before a request
    // starts. The microtask records an attempt only for the live effect.
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted || attempted.current === attemptKey || document.visibilityState === "hidden") return;
      attempted.current = attemptKey;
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
        if (!controller.signal.aborted && cards) setResult({ key, cards });
      } catch { /* Search's canonical lexical results remain unchanged. */ }
    });
    return () => { controller.abort(); if (active.current === controller) active.current = null; };
  }, [ready, key, attemptKey, locale, query, actorId, binding]);
  useEffect(() => {
    const invalidate = () => { attempted.current = attemptKey; active.current?.abort(); setResult(null); };
    const visibility = () => { if (document.visibilityState === "hidden") invalidate(); };
    const unsubscribe = subscribeAuthSessionChanged(invalidate);
    window.addEventListener("blur", invalidate);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      unsubscribe(); window.removeEventListener("blur", invalidate);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [attemptKey]);
  // Render against the current navigation and identity before any effect can
  // run. A stale promise cannot publish into a different committed query.
  const lexical = new Set(lexicalIds);
  const cards = ready && result?.key === key ? result.cards.filter(card => !lexical.has(card.id)) : [];
  return cards.length ? <section className="search-results" aria-label={t("retrievalRelatedHeading")}>
    <h2>{t("retrievalRelatedHeading")}</h2><RelatedTopicCards cards={cards} />
  </section> : null;
}
