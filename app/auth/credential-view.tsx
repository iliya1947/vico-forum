import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useRevalidator } from "react-router";
import { useTranslation } from "react-i18next";
import { ForumShell } from "../forum/ui";
import { authClientActions, emailAuthClientActions, type AuthClientActions, type EmailAuthActions } from "./auth-client";
import { credentialPagePath, verificationPagePath, verificationReturnPath, type CredentialMode } from "./credential-path";

export function CredentialView({
  locale, mode, returnTo, registrationFlags, callbackError, emailActions = emailAuthClientActions, googleActions = authClientActions,
}: {
  locale: string;
  mode: CredentialMode;
  returnTo: string;
  registrationFlags?: { googleRegistrationEnabled: boolean; emailRegistrationEnabled: boolean } | null;
  callbackError?: "email-closed" | "google-closed" | "authentication" | null;
  emailActions?: EmailAuthActions;
  googleActions?: AuthClientActions;
}) {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const emailFormDisabled = !hydrated || pending;
  useEffect(() => { setHydrated(true); }, []);
  const [error, setError] = useState<"email" | "google" | "email-closed" | "rate-limited" | "unavailable" | null>(null);
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  const registration = mode === "sign-up";
  const registrationUnavailable = registration && registrationFlags === null;
  const emailAllowed = !registration || registrationFlags?.emailRegistrationEnabled === true;
  const googleAllowed = !registration || registrationFlags?.googleRegistrationEnabled === true;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emailFormDisabled || !emailAllowed) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if ((registration && !name) || !email || password.length < 8 || password.length > 128) {
      setError("email");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const succeeded = registration
        ? await emailActions.signUpWithEmail(name, email, password, verificationReturnPath(locale, returnTo))
        : await emailActions.signInWithEmail(email, password);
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
      setError("email");
    } finally {
      setPending(false);
    }
  }

  async function googleSignIn() {
    if (pending || !googleAllowed) return;
    setPending(true);
    setError(null);
    try {
      await googleActions.signInWithGoogle(returnTo, {
        onSuccess() { /* Better Auth handles the provider redirect. */ },
        onError() { setError("google"); },
      }, credentialPagePath(locale, mode, returnTo));
    } catch {
      setError("google");
    } finally {
      setPending(false);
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
        {registrationUnavailable ? <p className="credential-hint" role="status">{t("authRegistrationUnavailable")}</p> : null}
        {registration && !registrationUnavailable && !emailAllowed ? <p className="credential-hint" role="status">{t("authEmailRegistrationClosed")}</p> : null}
        {emailAllowed ? <form method="post" className="credential-form" onSubmit={submit} aria-busy={emailFormDisabled}>
          {registration ? (
            <label>{t("authEmailName")}
              <input name="name" type="text" autoComplete="name" required maxLength={100} dir="auto" disabled={emailFormDisabled} />
            </label>
          ) : null}
          <label>{t("authEmailAddress")}
            <input name="email" type="email" autoComplete="email" dir="ltr" required maxLength={320} disabled={emailFormDisabled} />
          </label>
          <label>{t("authEmailPassword")}
            <input name="password" type="password" autoComplete={registration ? "new-password" : "current-password"}
              required minLength={8} maxLength={128} disabled={emailFormDisabled} />
          </label>
          {registration ? <p className="credential-hint">{t("authEmailPasswordHint")}</p> : null}
          <button className="auth-action auth-sign-in credential-submit" type="submit" disabled={emailFormDisabled}>
            {emailFormDisabled ? t("authPending") : t(registration ? "authRegisterSubmit" : "authEmailSubmit")}
          </button>
        </form> : null}
        {registration && !registrationUnavailable && !googleAllowed ? <p className="credential-hint">{t("authGoogleRegistrationClosed")}</p> : null}
        {callbackError && (!registrationUnavailable || callbackError === "authentication") ? <p role="alert" className="auth-feedback credential-error">
          {t(callbackError === "google-closed" ? "authGoogleRegistrationClosed"
            : callbackError === "email-closed" ? "authEmailRegistrationClosed" : "authError")}
        </p> : null}
        {error ? <p role="alert" className="auth-feedback credential-error">
          {t(error === "email-closed" ? "authEmailRegistrationClosed" : error === "google" ? "authError" : error === "rate-limited" ? "authVerificationRateLimited" : error === "unavailable" ? (registration ? "authRegistrationUnavailable" : "authEmailSignInUnavailable") : registration ? "authRegisterFailure" : "authEmailFailure")}
        </p> : null}
        <div className="credential-alternatives">
          {googleAllowed ? <button type="button" className="auth-action credential-google" onClick={googleSignIn} disabled={pending}>
            {t("authGoogleOption")}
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
