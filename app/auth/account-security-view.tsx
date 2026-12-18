import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { settingsAccountPath } from "../settings/paths";
import { takeCredentialProof } from "./credential-recovery-client";
import { accountCommandRefusal, type AccountCommand, type AccountCommandRefusal } from "./account-command-refusal";

export function AccountLifecycleView({ locale, userId, sessionId, email, verified, enabled, googleAccountId, canUnlinkGoogle,
  pending }: {
  locale: string; userId: string; sessionId: string; email: string; verified: boolean; enabled: boolean;
  googleAccountId?: string; canUnlinkGoogle?: boolean; pending?: { phase: "old-address" | "new-address"; expiresAt: string } | null;
}) {
  const { t } = useCommonTranslation();
  const revalidator = useRevalidator();
  const proof = useRef<string | null | undefined>(undefined);
  const busy = useRef(false);
  const needsFreshRead = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pendingRequest, setPendingRequest] = useState(false);
  const [result, setResult] = useState<"ok" | "google-disconnected" | "rate-limited" | "unconfirmed" | AccountCommandRefusal | null>(null);
  useEffect(() => {
    const capture = () => {
      const candidate = takeCredentialProof("email-change");
      if (candidate || proof.current === undefined) proof.current = candidate;
      setConfirming(!!proof.current && enabled);
    };
    capture();
    setHydrated(true);
    window.addEventListener("hashchange", capture);
    return () => window.removeEventListener("hashchange", capture);
  }, [enabled]);

  async function command(endpoint: AccountCommand, body: Record<string, string>) {
    if (busy.current || needsFreshRead.current || !enabled) return;
    busy.current = true;
    setPendingRequest(true);
    setResult(null);
    try {
      const response = await fetch("/api/auth/" + endpoint, {
        method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json", "x-vico-account-user": userId, "x-vico-account-session": sessionId },
        body: JSON.stringify(body),
      });
      if (response.status === 429) {
        setResult("rate-limited");
      } else {
        const value: unknown = await response.json();
        if (response.ok && value && typeof value === "object" && "status" in value && value.status === true) {
          setResult(endpoint === "unlink-account" ? "google-disconnected" : "ok");
          void revalidator.revalidate();
        } else {
          const refusal = accountCommandRefusal(endpoint, response.status, value);
          // A missing/changed session proves this command was refused, not
          // that the currently displayed actor can issue another command.
          needsFreshRead.current = refusal !== "unlink-refused";
          setResult(refusal ?? "unconfirmed");
        }
      }
    } catch {
      needsFreshRead.current = true;
      setResult("unconfirmed");
    }
    busy.current = false;
    setPendingRequest(false);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newEmail = String(new FormData(event.currentTarget).get("newEmail") ?? "");
    void command("change-email", { newEmail, callbackURL: `/${encodeURIComponent(locale)}` });
  }
  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proof.current || busy.current || needsFreshRead.current) return;
    const token = proof.current;
    proof.current = null;
    setConfirming(false);
    void command("confirm-email-change", { token, callbackURL: `/${encodeURIComponent(locale)}` });
  }
  const needsCheck = result === "temporarily-unavailable" || result === "unconfirmed" || result === "session-required" || result === "account-changed";
  const disabled = !hydrated || !enabled || pendingRequest || needsCheck;
  return <section className="settings-account-section" aria-labelledby="account-email-heading">
    <h3 id="account-email-heading">{t("authAccountEmail")}</h3>
    <p><bdi>{email}</bdi> · {t(verified ? "authAccountVerified" : "authAccountUnverified")}</p>
    {pending ? <p role="status">{t(pending.phase === "old-address" ? "authAccountOldPending" : "authAccountNewPending")}
      {" "}<time dateTime={pending.expiresAt}>{new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }).format(new Date(pending.expiresAt))}</time></p> : null}
    {result ? <p role={result === "ok" || result === "google-disconnected" ? "status" : "alert"}>
      {t(result === "google-disconnected" ? "authAccountGoogleDisconnected"
        : result === "ok" ? "authAccountRequestDone" : result === "rate-limited" ? "authVerificationRateLimited"
        : result === "temporarily-unavailable" ? "settingsSecurityUnavailable"
        : result === "unconfirmed" ? "authAccountOutcomeUnconfirmed" : result === "session-required" ? "settingsSecurityUnauthenticated"
        : result === "account-changed" ? "settingsLocaleConflict" : "authAccountConflict")}
      {needsCheck ? <>{" "}
        <a href={settingsAccountPath(locale)}>{t("authAccountCheckCurrent")}</a>
      </> : null}
    </p> : null}
    {confirming ? <form method="post" onSubmit={confirm}>
      <button type="submit" disabled={disabled}>{t("authAccountConfirmEmail")}</button>
    </form> : <form method="post" onSubmit={submit} className="settings-email-form">
      <label>{t("authAccountNewEmail")}<input name="newEmail" type="email" autoComplete="email" maxLength={254} required dir="ltr" disabled={disabled} /></label>
      <button type="submit" disabled={disabled}>{t("authAccountChangeEmail")}</button>
    </form>}
    {googleAccountId && canUnlinkGoogle === true
      ? <form method="post" onSubmit={event => { event.preventDefault(); void command("unlink-account", { accountId: googleAccountId }); }}>
        <button type="submit" disabled={disabled}>{t("authAccountUnlinkGoogle")}</button>
      </form>
      : googleAccountId && enabled ? <p>{t(canUnlinkGoogle === false ? "authAccountUnlinkLastMethod"
        : "settingsSecurityUnavailable")}</p> : null}
  </section>;
}
