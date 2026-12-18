import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumShell } from "../forum/ui";
import { authClientActions, emailAuthClientActions, type AuthClientActions, type EmailAuthActions } from "./auth-client";
import { LocaleNavigationProvider, useLocaleNavigation } from "../localization/locale-navigation";
import { credentialLocaleSearch, credentialPagePath, verificationPagePath, verificationReturnPath, type CredentialMode } from "./credential-path";

type CredentialProps = {
  locale: string;
  mode: CredentialMode;
  returnTo: string;
  registrationFlags?: { googleRegistrationEnabled: boolean; emailRegistrationEnabled: boolean } | null;
  callbackError?: "email-closed" | "google-closed" | "authentication" | null;
  emailActions?: EmailAuthActions;
  googleActions?: AuthClientActions;
};

// A committed callback entry can report once for its form. Keep its identity
// through history traversal and form remounts within this document.
type CallbackHistory = { seen: Set<string>; current: string | null };
const callbackHistory: Record<CredentialMode, WeakMap<Document, CallbackHistory>> = {
  "sign-in": new WeakMap(),
  "sign-up": new WeakMap(),
};

export function CredentialView(props: CredentialProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { locales, onLocaleChange } = useLocaleNavigation();
  // Only our language switch continues the current landing. An incoming
  // callback has its own history key, even with the same error and URL.
  const origin = location.state?.credentialCallbackEntry;
  const entry = typeof origin === "string" ? origin : location.key;
  function changeLocale(locale: string) {
    void navigate({
      pathname: location.pathname.replace(/^\/[^/]+/, "/" + encodeURIComponent(locale)),
      search: credentialLocaleSearch(props.locale, locale, location.search),
    }, { state: { credentialCallbackEntry: entry } });
  }
  return <LocaleNavigationProvider locales={locales} onLocaleChange={onLocaleChange ?? changeLocale}>
    <CredentialForm {...props} entry={entry} />
  </LocaleNavigationProvider>;
}

function CredentialForm({
  locale, mode, returnTo, registrationFlags, callbackError, entry,
  emailActions = emailAuthClientActions, googleActions = authClientActions,
}: CredentialProps & { entry: string }) {
  const { t } = useCommonTranslation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [hydrated, setHydrated] = useState(false);
  const inFlight = useRef<symbol | null>(null);
  useEffect(() => { setHydrated(true); }, []);
  useLayoutEffect(() => () => { inFlight.current = null; }, []);
  const [method, setMethod] = useState<"email" | "google" | null>(null);
  const pending = method !== null;
  const history = typeof document === "undefined" ? undefined : callbackHistory[mode].get(document);
  const callbackVisible = !history?.seen.has(entry) || history.current === entry;
  const [error, setError] = useState<"email" | "google" | "email-closed" | "rate-limited" | "unavailable" | null>(null);
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  useLayoutEffect(() => {
    if (!callbackError) return;
    let history = callbackHistory[mode].get(document);
    if (!history) {
      history = { seen: new Set(), current: null };
      callbackHistory[mode].set(document, history);
    }
    if (history.seen.has(entry)) return;
    history.seen.add(entry);
    history.current = entry;
    inFlight.current = null;
    setMethod(null);
    setError(null);
    setAwaitingVerification(false);
  }, [callbackError, entry, mode]);

  const registration = mode === "sign-up";
  const registrationUnavailable = registration && registrationFlags === null;
  const emailAllowed = !registration || registrationFlags?.emailRegistrationEnabled === true;
  const googleAllowed = !registration || registrationFlags?.googleRegistrationEnabled === true;

  const localErrors = {
    "email-closed": "authEmailRegistrationClosed",
    google: "authError",
    email: registration ? "authRegisterFailure" : "authEmailFailure",
    "rate-limited": "authVerificationRateLimited",
    unavailable: registration ? "authRegistrationUnavailable" : "authEmailSignInUnavailable",
  } as const;
  const callbackErrors = {
    "google-closed": "authGoogleRegistrationClosed",
    "email-closed": "authEmailRegistrationClosed",
    authentication: "authError",
  } as const;
  const feedback = error ? localErrors[error]
    : callbackVisible && callbackError && (!registrationUnavailable || callbackError === "authentication")
      ? callbackErrors[callbackError] : null;

  function begin(method: "email" | "google") {
    const attempt = Symbol();
    inFlight.current = attempt;
    // Starting from a clean URL also supersedes earlier callback landings.
    const history = callbackHistory[mode].get(document);
    if (history) history.current = null;
    setError(null);
    setMethod(method);
    return attempt;
  }

  function finish(attempt: symbol) {
    if (inFlight.current !== attempt) return;
    inFlight.current = null;
    setMethod(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || inFlight.current || !emailAllowed) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if ((registration && !name) || !email || password.length < 8 || password.length > 128) {
      setError("email");
      return;
    }
    const attempt = begin("email");
    try {
      const succeeded = registration
        ? await emailActions.signUpWithEmail(name, email, password, verificationReturnPath(locale, returnTo))
        : await emailActions.signInWithEmail(email, password);
      if (inFlight.current !== attempt) return;
      if (succeeded === "closed") { setError("email-closed"); return; }
      if (succeeded === "rate-limited" || succeeded === "unavailable") { setError(succeeded); return; }
      if (succeeded === true) {
        if (registration) { setAwaitingVerification(true); return; }
        await navigate(returnTo, { replace: true });
        void revalidator.revalidate();
        return;
      }
      setError("email");
    } catch {
      if (inFlight.current === attempt) setError("email");
    } finally {
      finish(attempt);
    }
  }

  async function googleSignIn() {
    if (!hydrated || inFlight.current || !googleAllowed) return;
    const attempt = begin("google");
    try {
      await googleActions.signInWithGoogle(returnTo, {
        onSuccess() { /* Better Auth handles the provider redirect. */ },
        onError() { if (inFlight.current === attempt) setError("google"); },
      }, credentialPagePath(locale, mode, returnTo));
    } catch {
      if (inFlight.current === attempt) setError("google");
    } finally {
      finish(attempt);
    }
  }

  if (registration && awaitingVerification) return (
    <ForumShell locale={locale}>
      <section className="credential-page" aria-labelledby="credential-heading">
        <h1 id="credential-heading">{t("authVerificationPending")}</h1>
        <p role="status" className="credential-hint">{t("authVerificationPendingBody")}</p>
        <div className="credential-alternatives">
          <Link to={verificationPagePath(locale, "resend-verification", returnTo)}>{t("authVerificationResend")}</Link>
          <Link to={credentialPagePath(locale, "sign-in", verificationReturnPath(locale, returnTo))}>{t("authVerificationSignIn")}</Link>
        </div>
      </section>
    </ForumShell>
  );

  return (
    <ForumShell locale={locale}>
      <section className="credential-page" aria-labelledby="credential-heading">
        <h1 id="credential-heading">{t(registration ? "authRegisterHeading" : "authEmailHeading")}</h1>
        {registrationUnavailable && feedback !== "authRegistrationUnavailable" ? <p className="credential-hint" role="status">{t("authRegistrationUnavailable")}</p> : null}
        {registration && !registrationUnavailable && !emailAllowed && feedback !== "authEmailRegistrationClosed" ? <p className="credential-hint" role="status">{t("authEmailRegistrationClosed")}</p> : null}
        {emailAllowed || googleAllowed ? <noscript><p className="credential-hint">{t("authCredentialsNeedJavaScript")}</p></noscript> : null}
        {emailAllowed ? <form method="post" className="credential-form" onSubmit={submit}>
          {registration ? (
            <label>{t("authEmailName")}
              <input name="name" type="text" autoComplete="name" required maxLength={100} dir="auto" disabled={!hydrated || pending} />
            </label>
          ) : null}
          <label>{t("authEmailAddress")}
            <input name="email" type="email" autoComplete="email" dir="ltr" required maxLength={320} disabled={!hydrated || pending} />
          </label>
          <label>{t("authEmailPassword")}
            <input name="password" type="password" autoComplete={registration ? "new-password" : "current-password"}
              required minLength={8} maxLength={128} disabled={!hydrated || pending} />
          </label>
          {registration ? <p className="credential-hint">{t("authEmailPasswordHint")}</p> : null}
          <button className="auth-action auth-sign-in credential-submit" type="submit" disabled={!hydrated || pending}>
            {method === "email" ? t("authPending") : t(registration ? "authRegisterSubmit" : "authEmailSubmit")}
          </button>
        </form> : null}
        {registration && !registrationUnavailable && !googleAllowed && feedback !== "authGoogleRegistrationClosed" ? <p className="credential-hint">{t("authGoogleRegistrationClosed")}</p> : null}
        {feedback ? <p role="alert" className="auth-feedback credential-error">{t(feedback)}</p> : null}
        <div className="credential-alternatives">
          {googleAllowed ? <button type="button" className="auth-action credential-google" onClick={googleSignIn} disabled={!hydrated || pending}>
            {t(method === "google" ? "authPending" : "authGoogleOption")}
          </button> : null}
          <Link to={credentialPagePath(locale, registration ? "sign-in" : "sign-up", returnTo)}>
            {t(registration ? "authSwitchToSignIn" : "authSwitchToRegister")}
          </Link>
        </div>
        <Link to={verificationPagePath(locale, "resend-verification", returnTo)}>{t("authVerificationResend")}</Link>
        {!registration ? <Link to={`/${encodeURIComponent(locale)}/forgot-password?returnTo=${encodeURIComponent(verificationReturnPath(locale, returnTo))}`}>
          {t("authCredentialForgot")}
        </Link> : null}
        {emailAllowed && registration ? <p className="credential-hint">{t("authVerificationRequired")}</p> : null}
        <p className="credential-hint">{t("authLinkGoogleHint")}</p>
      </section>
    </ForumShell>
  );
}
