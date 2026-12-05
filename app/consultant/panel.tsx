import { isRetrievalTagKey } from "../forum/retrieval-presentation";
import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ReactNode,
} from "react";
import { Link, useLocation, useMatches, useNavigation, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { useHeaderAuthUser, type HeaderAuthUser } from "../auth/auth-controls";
import { subscribeAuthSessionChanged } from "../auth/session-change";
import { credentialPagePath, safeForumReturnPath } from "../auth/credential-path";
import { forumCategoryPath, forumSearchPath } from "../forum/paths";
import { HELP_SOLUTIONS_CATEGORY_ID } from "../../db/forum-identifiers";
import type { TextDirection } from "../localization/locale";
import { CONSULTANT_PUBLIC_TAG_KEYS_LIMIT, CONSULTANT_MAX_QUESTION_LENGTH, type ConsultantPage, type ConsultantIdentityObservation } from "./contract";
import { requestConsultant } from "./client";
import { boundedConsultantPage, createConsultantStore } from "./session-store";

interface EntryContext {
  panelId: string;
  opened: boolean;
  refreshing: boolean;
  open(page: ConsultantPage | undefined, trigger: HTMLElement): void;
  syncEditor(page: ConsultantPage): void;
}
const ConsultantEntryContext = createContext<EntryContext | null>(null);

/** Context entry is deliberately optional outside the actual forum layout
 * (isolated route tests and static UI previews do not create a consultation). */
export function ConsultantEntry({ page }: { page: ConsultantPage }) {
  const entry = useContext(ConsultantEntryContext);
  const { t } = useTranslation("common");
  const pageKey = JSON.stringify(page);
  const sync = entry?.syncEditor;
  useEffect(() => { if (page.kind === "editor") sync?.(page); }, [pageKey, sync]); // bounded selected values only
  if (!entry) return null;
  return <button type="button" className="consultant-context-entry" aria-haspopup="dialog"
    aria-controls={entry.panelId} aria-expanded={entry.opened} disabled={entry.refreshing && entry.opened}
    onClick={event => entry.open(page, event.currentTarget)}>{t("consultantTitle")}</button>;
}

/** Only keys already proven public by the native loader may leave the form.
 * New/free-text and hidden-only tag names stay in the ordinary local editor. */
export function useConsultantEditorTags(publicKeys?: readonly string[]) {
  const actor = useHeaderAuthUser()?.id ?? null;
  const actorRef = useRef(actor);
  const readActor = useRef<string | null | undefined>(undefined);
  const keys = useRef(publicKeys);
  const [selection, setTags] = useState<{ actor: string | null; tagIds: readonly string[] | undefined }>({ actor, tagIds: [] });
  useLayoutEffect(() => {
    if (actorRef.current !== actor) {
      actorRef.current = actor;
      readActor.current = undefined;
      setTags({ actor, tagIds: undefined });
    }
  }, [actor]);
  const field = useRef<HTMLInputElement | null>(null);
  const read = useCallback(() => {
    const value = field.current?.value ?? "";
    const tags = value.length > 1024 ? undefined : [...new Set(value.split(",")
      .map(item => item.normalize("NFKC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("en-US")).filter(Boolean))];
    const dictionary = keys.current;
    // Native forms accept ten tags; the Consultant accepts eight. An incomplete
    // selection/directory stays unknown rather than being clipped into certainty.
    const valid = tags && tags.length <= 8 && tags.every(isRetrievalTagKey);
    const publicSelection = !valid ? undefined : !tags.length ? []
      : dictionary && dictionary.length <= CONSULTANT_PUBLIC_TAG_KEYS_LIMIT && dictionary.every(isRetrievalTagKey)
        ? tags.filter(tag => dictionary.includes(tag)) : undefined;
    const currentActor = actorRef.current;
    readActor.current = currentActor;
    setTags(previous => previous.actor === currentActor && JSON.stringify(previous.tagIds) === JSON.stringify(publicSelection)
      ? previous : { actor: currentActor, tagIds: publicSelection });
  }, []);
  useLayoutEffect(() => {
    keys.current = publicKeys;
    if (readActor.current === actorRef.current) read();
  }, [publicKeys, read]);
  const afterCommit = useCallback(() => {
    const owner = actorRef.current;
    queueMicrotask(() => { if (actorRef.current === owner) read(); });
  }, [read]);
  const ref = useCallback((node: HTMLInputElement | null) => { field.current = node; if (node) afterCommit(); }, [afterCommit]);
  const onReset = afterCommit;
  return { tagIds: selection.actor === actor ? selection.tagIds : undefined, ref, onChange: read, onReset };
}

const NARROW = "(max-width: 48rem)";
function narrowSnapshot() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(NARROW).matches;
}
function subscribeNarrow(listener: () => void) {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const media = window.matchMedia(NARROW);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const serverNarrow = () => false;

interface ConsultantProviderProps {
  children: ReactNode;
  locale: string;
  direction: TextDirection;
  loaderUser: HeaderAuthUser | null;
  identity: ConsultantIdentityObservation;
}

// Match the framework route identity rather than spelling/case/encoding of the
// URL. Credential lifecycle pages are deliberately isolated surfaces, including
// their SSR and closed-panel DOM. Crossing that boundary ends the consultation.
const credentialRouteIds = new Set([
  "routes/credential-sign-in", "routes/credential-sign-up",
  "routes/forgot-password", "routes/reset-password",
  "routes/verify-email", "routes/resend-verification",
]);
export function ConsultantForumBoundary(props: ConsultantProviderProps) {
  const matches = useMatches();
  if (matches.some(match => credentialRouteIds.has(match.id))) return <>{props.children}</>;
  return <ConsultantProvider {...props} />;
}

function ConsultantProvider({ children, locale, direction, loaderUser, identity }: ConsultantProviderProps) {
  const { t, i18n } = useTranslation("common");
  const headerUser = useHeaderAuthUser();
  // During loader/header reconciliation don't trust either identity alone.
  const reconciled = (loaderUser?.id ?? null) === (headerUser?.id ?? null);
  const actor = reconciled && identity.binding ? loaderUser?.id ?? null : null;
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [store] = useState(() => createConsultantStore());
  const session = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [opened, setOpened] = useState(false);
  const openedRef = useRef(false);
  const focusOnAdmission = useRef(false);
  const pendingEntry = useRef<{ page?: ConsultantPage; actor: string | null; binding: string | null; key: string } | null>(null);
  const narrow = useSyncExternalStore(subscribeNarrow, narrowSnapshot, serverNarrow);
  const panelId = useId();
  const titleId = useId();
  const inputId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const loading = navigation.state !== "idle" || revalidator.state !== "idle";
  const observation = useRef({ actor, identity, locale, key: location.key, loaderUser, headerUser, loading, reconciled });
  const refreshing = session.suspended || loading || !reconciled;
  const admitted = !refreshing && !!actor && session.actor === actor && session.binding === identity.binding && !session.revoked;
  const consultation = admitted ? session.consultation : null;

  // A refresh is not complete merely because a request was started, or an old
  // navigation became idle. Require a new canonical loader observation, the
  // completed refresh request, and reconciled header identity. Obsolete refresh
  // completions cannot reopen the gate after another blur/change.
  const refresh = useRef<{ baseline: string; completed: boolean } | null>(null);
  const background = useRef(false);
  const restoreFreshness = useCallback(() => {
    const current = refresh.current;
    const latest = observation.current;
    if (!current?.completed || latest.identity.observation === current.baseline ||
      latest.loading || !latest.reconciled || background.current || document.visibilityState === "hidden") return;
    refresh.current = null;
    const entry = pendingEntry.current;
    pendingEntry.current = null;
    store.resume();
    if (entry && openedRef.current && latest.actor && entry.actor === latest.actor &&
        entry.binding === latest.identity.binding && entry.key === latest.key) {
      store.start(latest.actor, entry.page);
    }
  }, [store]);
  const suspendIdentity = useCallback(() => {
    refresh.current = null;
    store.suspend();
  }, [store]);
  const refreshIdentity = useCallback((force = false) => {
    suspendIdentity();
    if (background.current || document.visibilityState === "hidden") return;
    // A closed, empty Consultant has no private state to refresh. Defer the
    // canonical read until it is opened; do not revalidate unrelated forms.
    if (!force && !openedRef.current && !store.get().consultation) return;
    const check = { baseline: observation.current.identity.observation, completed: false };
    refresh.current = check;
    void Promise.resolve(revalidator.revalidate()).then(() => {
      if (refresh.current !== check) return;
      check.completed = true;
      restoreFreshness();
    }).catch(() => {
      // Keep the gate closed on refresh failure. Another focus/auth event or
      // reopening can try a new canonical refresh, never a stale Consultant POST.
      if (refresh.current === check) refresh.current = null;
    });
  }, [revalidator.revalidate, restoreFreshness, suspendIdentity, store]);

  useLayoutEffect(() => {
    const previous = observation.current;
    const pageChanged = previous.key !== location.key || previous.locale !== locale;
    const identityChanged = previous.actor !== actor || previous.identity.binding !== identity.binding;
    const authorizationChanged = previous.identity.observation !== identity.observation ||
      previous.loaderUser !== loaderUser || previous.headerUser !== headerUser;
    observation.current = { actor, identity, locale, key: location.key, loaderUser, headerUser, loading, reconciled };
    store.observeIdentity(actor, identity.binding);
    if (!identityChanged && (pageChanged || authorizationChanged || loading && !previous.loading)) {
      store.invalidateObservation(pageChanged);
    }
    restoreFreshness();
  }, [actor, identity, locale, location.key, loaderUser, headerUser, loading, reconciled, store, restoreFreshness]);

  useLayoutEffect(() => {
    const onBlur = () => { background.current = true; pendingEntry.current = null; suspendIdentity(); };
    const onFocus = () => { background.current = false; refreshIdentity(); };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onBlur();
      else {
        background.current = !document.hasFocus();
        refreshIdentity();
      }
    };
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribe = subscribeAuthSessionChanged(() => refreshIdentity());
    if (document.visibilityState === "hidden") onBlur();
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe();
    };
  }, [refreshIdentity, suspendIdentity]);

  // Full-document transitions, including a possible browser back-forward
  // cache restore, must not turn the tab store into persistent history.
  useEffect(() => {
    const onPageHide = () => {
      pendingEntry.current = null;
      openedRef.current = false;
      focusOnAdmission.current = false;
      store.end();
      suspendIdentity();
      setOpened(false);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        background.current = !document.hasFocus();
        refreshIdentity();
      }
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [refreshIdentity, store, suspendIdentity]);

  // No active request or private text survives a genuine shell unmount.
  useEffect(() => () => {
    refresh.current = null;
    pendingEntry.current = null;
    openedRef.current = false;
    focusOnAdmission.current = false;
    store.reset(null);
  }, [store]);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!opened) {
      if (element.open) element.close();
      const target = returnFocus.current;
      returnFocus.current = null;
      if (target) (target.isConnected ? target : launcher.current)?.focus({ preventScroll: true });
      return;
    }
    // Reopen when crossing the responsive breakpoint: desktop is non-modal,
    // narrow screens use the browser's native modal focus trap and inertness.
    if (element.open) element.close();
    if (narrow) element.showModal();
    else element.show();
    (input.current ?? closeButton.current)?.focus({ preventScroll: true });
    return () => { if (element.open) element.close(); };
  }, [opened, narrow]);

  // On mobile the on-screen keyboard may resize only the visual viewport.
  // Keep the native sheet inside that viewport rather than behind the keyboard.
  useLayoutEffect(() => {
    const element = dialog.current;
    const viewport = window.visualViewport;
    if (!opened || !narrow || !element || !viewport) return;
    const updateViewport = () => {
      element.style.setProperty("--consultant-viewport-height", Math.floor(viewport.height) + "px");
      element.style.setProperty("--consultant-viewport-width", Math.floor(viewport.width) + "px");
      element.style.setProperty("--consultant-viewport-left", Math.max(0, viewport.offsetLeft) + "px");
      element.style.setProperty("--consultant-viewport-bottom",
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px");
    };
    updateViewport();
    viewport.addEventListener("resize", updateViewport);
    viewport.addEventListener("scroll", updateViewport);
    return () => {
      viewport.removeEventListener("resize", updateViewport);
      viewport.removeEventListener("scroll", updateViewport);
      element.style.removeProperty("--consultant-viewport-height");
      element.style.removeProperty("--consultant-viewport-width");
      element.style.removeProperty("--consultant-viewport-left");
      element.style.removeProperty("--consultant-viewport-bottom");
    };
  }, [opened, narrow]);

  // A revoked session/account switch changes the contents without mounting a
  // second dialog. Move focus to the available gate rather than a removed input.
  useLayoutEffect(() => {
    if (opened && admitted && focusOnAdmission.current) {
      focusOnAdmission.current = false;
      // A deferred initial open focused the Close button while waiting.
      // Do not steal focus from the forum or an intentional Finish action.
      if (document.activeElement === closeButton.current || document.activeElement === document.body) {
        input.current?.focus({ preventScroll: true });
      }
    }
    if (opened && dialog.current && (narrow || document.activeElement === document.body)
      && !dialog.current.contains(document.activeElement)) {
      (input.current ?? closeButton.current)?.focus({ preventScroll: true });
    }
  }, [opened, admitted, narrow, location.key]);

  function open(page: ConsultantPage | undefined, trigger: HTMLElement) {
    if (!opened || !dialog.current?.contains(document.activeElement)) returnFocus.current = trigger;
    openedRef.current = true;
    setOpened(true);
    const observed = store.get();
    if (observed.suspended || loading || !reconciled) {
      if (!opened) focusOnAdmission.current = true;
      pendingEntry.current = { page: page ? boundedConsultantPage(page) : undefined,
        actor: observed.actor, binding: observed.binding, key: location.key };
      if (!refresh.current || refresh.current.completed) refreshIdentity();
    } else if (actor) store.start(actor, page);
    if (opened) (input.current ?? closeButton.current)?.focus({ preventScroll: true });
  }
  function close() { pendingEntry.current = null; focusOnAdmission.current = false; openedRef.current = false; setOpened(false); }
  function finish() { store.end(); close(); }

  async function send() {
    if (!actor || !admitted || !opened || loading) return;
    // Transfer focus before prepare clears the draft and disables Send.
    // Otherwise a focused native submit button blurs to the document body.
    // Do not refocus on completion: desktop users may work in the background.
    const focused = document.activeElement;
    if (focused === document.body || dialog.current?.contains(focused)) {
      input.current?.focus({ preventScroll: true });
    }
    const pending = store.prepare(actor);
    if (!pending) return;
    const outcome = await requestConsultant(locale, pending.actor, pending.binding, pending.request, pending.signal,
      key => i18n.exists(key, { ns: "common" }));
    if (outcome.kind === "result") {
      if (!store.append(pending, outcome.result)) store.fail(pending, "unavailable");
    } else if (outcome.kind === "replay") {
      store.settleReplay(pending, outcome.status);
    } else if (outcome.kind === "revoked") {
      if (store.revoke(pending)) refreshIdentity(true);
    } else {
      store.fail(pending, outcome.kind);
    }
  }

  const syncEditor = useCallback((page: ConsultantPage) => {
    const current = store.get();
    const previous = current.consultation?.page;
    if (current.actor && previous?.kind === "editor" && page.kind === "editor" &&
        previous.destination === page.destination && (page.destination === "help" ||
          previous.destination === "section" && previous.sectionId === page.sectionId)) store.start(current.actor, page);
  }, [store]);
  const returnTo = safeForumReturnPath(locale, location.pathname, location.search, location.hash);
  return <ConsultantEntryContext.Provider value={{ panelId, opened, refreshing, open, syncEditor }}>
    {children}
    <div className="consultant-launcher-space" aria-hidden="true" />
    <button ref={launcher} type="button" className="consultant-launcher"
      aria-haspopup="dialog" aria-controls={panelId} aria-expanded={opened}
      onClick={event => opened ? close() : open(undefined, event.currentTarget)}>
      {t("consultantTitle")}
    </button>
    <dialog ref={dialog} id={panelId} className="consultant-panel" dir={direction}
      aria-labelledby={titleId} aria-modal={narrow || undefined}
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={event => {
        if (event.defaultPrevented) return;
        if (event.key === "Escape") { event.preventDefault(); close(); }
        // Native modal inertness prevents focus in the forum, but Chromium may
        // still Tab into browser chrome at either edge. Keep the modal's own
        // keyboard cycle inside the panel so that is not a false auth blur.
        if (narrow && event.key === "Tab") {
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
            "button, a[href], input, textarea, select, [tabindex]",
          )).filter(element => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0);
          const first = controls[0], last = controls.at(-1);
          if (first && last && document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus({ preventScroll: true });
          }
        }
      }}>
      <header className="consultant-panel-header">
        <h2 id={titleId}>{t("consultantTitle")}</h2>
        <button ref={closeButton} type="button" onClick={close}>{t("consultantClose")}</button>
        {session.consultation && (admitted || refreshing) ? <button type="button" onClick={finish}>{t("consultantFinish")}</button> : null}
      </header>
      {opened ? (refreshing ? <div className="consultant-panel-body" role="status" data-consultant-refreshing="true">{t("authPending")}</div>
      : !admitted ? <div className="consultant-panel-body">
        <p>{t("consultantGuestGate")}</p>
        <div className="consultant-links">
          <Link to={credentialPagePath(locale, "sign-in", returnTo)} onClick={close}>{t("signInGoogle")}</Link>
          <Link to={credentialPagePath(locale, "sign-up", returnTo)} onClick={close}>{t("signUp")}</Link>
        </div>
      </div> : <div className="consultant-panel-content">
        <div className="consultant-panel-body">
          <p className="consultant-intro">{t("consultantIntro")}</p>
          {consultation?.page.kind && consultation.page.kind !== "none" ?
            <p className="consultant-context-note">{t("consultantContextNote")}</p> : null}
          <ol className="consultant-turns" aria-label={t("consultantTurns")}>
            {consultation?.turns.map(turn => <li key={turn.id}><bdi dir="auto">{turn.question}</bdi></li>)}
          </ol>
          <div aria-live="polite" aria-atomic="true" className="consultant-result">
            {consultation?.pending ? <p role="status">{t("consultantPending")}</p> : null}
            {consultation?.replayStatus ? <p role="status">{t(consultation.replayStatus === "in-progress"
              ? "consultantReplayInProgress" : "consultantReplayCompleted")}</p> : null}
            {consultation?.error ? <p role="status">{t(consultation.error === "invalid" ? "consultantInvalid"
              : consultation.error === "changed" ? "consultantChanged" : "consultantUnavailable")}</p> : null}
            {consultation?.result ? <>
              <p>{t(consultation.result.notice === "clarify" ? "consultantClarifySubject"
                : consultation.result.notice === "no-match" ? "consultantNoMatch"
                : consultation.result.notice === "no-match-read" ? "consultantNoMatchBrowse"
                : consultation.result.notice === "search-unverified" ? "consultantSearchUnverified"
                : consultation.result.kind === "fallback" ? "consultantFallback" : "consultantResult")}</p>
              {consultation.result.answer ? <>
                <p><bdi dir="auto">{consultation.result.answer.text}</bdi></p>
                <ul>{consultation.result.answer.sources.map((source, index) =>
                  <li key={index}><Link to={source.href}><bdi dir="auto">{source.label}</bdi></Link></li>)}</ul>
              </> : null}
              <ul className="consultant-cards">
                {consultation.result.cards.map((card, index) => <li key={card.feature + ":" + index}>
                  {card.labelKey === "retrievalSuggestedTitle" ? <strong>{t(card.labelKey)}: <bdi dir="auto">{card.resourceLabel}</bdi></strong>
                    : <Link to={card.href}>{t(card.labelKey)}{card.resourceLabel ? <>: <bdi dir="auto">{card.resourceLabel}</bdi></> : null}</Link>}
                  <p>{t(card.instructionKey)}</p>
                  {card.evidence ? <p><bdi dir="auto">{card.evidence}</bdi></p> : null}
                  {card.isSolved !== undefined ? <p>{t(card.isSolved ? "solved" : "retrievalUnsolved")}</p> : null}
                  {card.hasBestAnswer ? <p>{t("bestAnswer")}</p> : null}
                </li>)}
              </ul>
              {consultation.result.moreHref ? <Link to={consultation.result.moreHref}>{t("retrievalMoreResults")}</Link> : null}
            </> : null}
          </div>
          {consultation?.error || consultation?.replayStatus ? <div className="consultant-links">
            <Link to={forumSearchPath(locale)}>{t("searchHeading")}</Link>
            <Link to={forumCategoryPath(locale, HELP_SOLUTIONS_CATEGORY_ID)}>{t("helpSolutionsHeading")}</Link>
          </div> : null}
        </div>
        <form className="consultant-question-form" onSubmit={event => { event.preventDefault(); void send(); }}>
          <label htmlFor={inputId}>{t("consultantQuestion")}</label>
          <textarea ref={input} id={inputId} dir="auto" rows={2} maxLength={CONSULTANT_MAX_QUESTION_LENGTH}
            autoComplete="off" value={consultation?.draft ?? ""}
            onChange={event => {
              if (!actor || !admitted) return;
              store.start(actor);
              store.setDraft(actor, event.currentTarget.value);
            }} />
          <button type="submit" disabled={!consultation?.draft.trim() || consultation.pending || loading}>
            {t("consultantSend")}
          </button>
        </form>
      </div>) : null}
    </dialog>
  </ConsultantEntryContext.Provider>;
}
