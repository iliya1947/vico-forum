import {
  createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ReactNode,
} from "react";
import { Link, useLocation, useMatches, useNavigation, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { useHeaderAuthUser, type HeaderAuthUser } from "../auth/auth-controls";
import { credentialPagePath, credentialReturnPath, safeForumReturnPath } from "../auth/credential-path";
import { forumCategoryPath, forumSearchPath } from "../forum/paths";
import { HELP_SOLUTIONS_CATEGORY_ID } from "../../db/forum-identifiers";
import type { TextDirection } from "../localization/locale";
import { CONSULTANT_MAX_QUESTION_LENGTH, type ConsultantPage } from "./contract";
import { requestConsultant } from "./client";
import { createConsultantStore } from "./session-store";

interface EntryContext {
  panelId: string;
  opened: boolean;
  open(page: ConsultantPage | undefined, trigger: HTMLElement): void;
}
const ConsultantEntryContext = createContext<EntryContext | null>(null);

/** Context entry is deliberately optional outside the actual forum layout
 * (isolated route tests and static UI previews do not create a consultation). */
export function ConsultantEntry({ page }: { page: ConsultantPage }) {
  const entry = useContext(ConsultantEntryContext);
  const { t } = useTranslation("common");
  if (!entry) return null;
  return <button type="button" className="consultant-context-entry" aria-haspopup="dialog"
    aria-controls={entry.panelId} aria-expanded={entry.opened}
    onClick={event => entry.open(page, event.currentTarget)}>{t("consultantTitle")}</button>;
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

function guestReturn(locale: string, location: ReturnType<typeof useLocation>): string {
  // Reuse native redirect validation, but don't reproduce auth-page queries or
  // a Consultant transcript inside a credential URL.
  const root = "/" + encodeURIComponent(locale);
  if (location.pathname === root + "/sign-in" || location.pathname === root + "/sign-up") {
    return credentialReturnPath(locale, new URLSearchParams(location.search).get("returnTo"));
  }
  return safeForumReturnPath(locale, location.pathname, location.search, location.hash);
}

interface ConsultantProviderProps {
  children: ReactNode;
  locale: string;
  direction: TextDirection;
  loaderUser: HeaderAuthUser | null;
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

function ConsultantProvider({ children, locale, direction, loaderUser }: ConsultantProviderProps) {
  const { t, i18n } = useTranslation("common");
  const headerUser = useHeaderAuthUser();
  // During loader/header reconciliation don't trust either identity alone.
  const actor = loaderUser?.id && loaderUser.id === headerUser?.id ? loaderUser.id : null;
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [store] = useState(() => createConsultantStore());
  const session = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [opened, setOpened] = useState(false);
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
  const observation = useRef({ actor, locale, key: location.key, loaderUser, headerUser, loading });
  const consultation = actor && session.actor === actor && !session.revoked ? session.consultation : null;
  const admitted = !!actor && session.actor === actor && !session.revoked;
  const hasConsultation = !!session.consultation;

  useLayoutEffect(() => {
    const previous = observation.current;
    const pageChanged = previous.key !== location.key || previous.locale !== locale;
    const identityChanged = previous.actor !== actor;
    const authorizationChanged = previous.loaderUser !== loaderUser || previous.headerUser !== headerUser;
    observation.current = { actor, locale, key: location.key, loaderUser, headerUser, loading };
    store.observeActor(actor);
    if (!identityChanged && (pageChanged || authorizationChanged || loading && !previous.loading)) {
      store.invalidateObservation(pageChanged);
    }
  }, [actor, locale, location.key, loaderUser, headerUser, loading, store]);

  useEffect(() => {
    if (!actor || !hasConsultation) return;
    // A background tab may miss an account/permission change in another tab.
    // Drop old results before returning to it and ask the existing router for
    // a fresh canonical identity; this never invokes the Consultant API.
    const onVisibility = () => {
      store.invalidateObservation(false);
      if (document.visibilityState === "visible") void revalidator.revalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [actor, hasConsultation, revalidator.revalidate, store]);

  // Full-document transitions, including a possible browser back-forward
  // cache restore, must not turn the tab store into persistent history.
  useEffect(() => {
    const onPageHide = () => { store.end(); setOpened(false); };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void revalidator.revalidate();
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [revalidator.revalidate, store]);

  // No active request or private text survives a genuine shell unmount.
  useEffect(() => () => store.reset(null), [store]);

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
    if (opened && dialog.current && (narrow || document.activeElement === document.body)
      && !dialog.current.contains(document.activeElement)) {
      (input.current ?? closeButton.current)?.focus({ preventScroll: true });
    }
  }, [opened, admitted, narrow, location.key]);

  function open(page: ConsultantPage | undefined, trigger: HTMLElement) {
    if (!opened || !dialog.current?.contains(document.activeElement)) returnFocus.current = trigger;
    if (actor) store.start(actor, page);
    setOpened(true);
    if (opened) (input.current ?? closeButton.current)?.focus({ preventScroll: true });
  }
  function close() { setOpened(false); }
  function finish() { store.end(); close(); }

  async function send() {
    if (!actor || !admitted || !opened || loading) return;
    const pending = store.prepare(actor);
    if (!pending) return;
    const outcome = await requestConsultant(locale, pending.actor, pending.request, pending.signal,
      key => i18n.exists(key, { ns: "common" }));
    if (outcome.kind === "result") {
      if (!store.append(pending, outcome.result)) store.fail(pending, "unavailable");
    } else if (outcome.kind === "revoked") {
      if (store.revoke(pending)) void revalidator.revalidate();
    } else {
      store.fail(pending, outcome.kind);
    }
  }

  const returnTo = guestReturn(locale, location);
  return <ConsultantEntryContext.Provider value={{ panelId, opened, open }}>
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
        if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); close(); }
      }}>
      <header className="consultant-panel-header">
        <h2 id={titleId}>{t("consultantTitle")}</h2>
        <button ref={closeButton} type="button" onClick={close}>{t("consultantClose")}</button>
        {admitted && consultation ? <button type="button" onClick={finish}>{t("consultantFinish")}</button> : null}
      </header>
      {opened ? (!admitted ? <div className="consultant-panel-body">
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
            {consultation?.error ? <p role="status">{t(consultation.error === "invalid" ? "consultantInvalid"
              : consultation.error === "changed" ? "consultantChanged" : "consultantUnavailable")}</p> : null}
            {consultation?.result ? <>
              <p>{t(consultation.result.kind === "fallback" ? "consultantFallback" : "consultantResult")}</p>
              <ul className="consultant-cards">
                {consultation.result.cards.map((card, index) => <li key={card.feature + ":" + index}>
                  <Link to={card.href}>{t(card.labelKey)}{card.resourceLabel ? <>: <bdi dir="auto">{card.resourceLabel}</bdi></> : null}</Link>
                  <p>{t(card.instructionKey)}</p>
                </li>)}
              </ul>
            </> : null}
          </div>
          {consultation?.error ? <div className="consultant-links">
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
