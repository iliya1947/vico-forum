import { useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigationType, useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import type { ProfileOwnerData } from "./sections";
import { HistoryEntry } from "../super-admin/history-entry";
import { forumProfilePath } from "../forum/paths";
import { OwnerLifecycleControl } from "./lifecycle-control";

function utc(value: string, locale: string) {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "medium", timeZone: "UTC",
  }).format(parsed) : value;
}

export function SectionUnavailable({ id, label }: { id: string; label: string }) {
  const { t } = useCommonTranslation();
  const revalidator = useRevalidator();
  return <section id={id} className="profile-card" aria-labelledby={id + "-heading"}>
    <h2 id={id + "-heading"}>{label}</h2>
    <p role="status">{t("profileSectionUnavailable")}</p>
    <button type="button" onClick={() => revalidator.revalidate()}
      disabled={revalidator.state !== "idle"}>{t("profileSectionRefresh")}</button>
  </section>;
}

export function OwnerProfileSections({ locale, targetId, owner }: {
  locale: string; targetId: string; owner: ProfileOwnerData;
}) {
  const { t } = useCommonTranslation();
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousLocationKey = useRef(location.key);
  const sessionsHeading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (navigationType === "PUSH" && location.key !== previousLocationKey.current
      && location.state?.sessionsFirstPageFrom === previousLocationKey.current) {
      sessionsHeading.current?.focus({ preventScroll: true });
    }
    previousLocationKey.current = location.key;
  }, [location.key, location.state, navigationType]);
  const base = forumProfilePath(locale, targetId);
  const page = (key: "sessionsBefore" | "historyBefore", cursor: string | null) => {
    const params = new URLSearchParams(location.search);
    if (cursor === null) params.delete(key);
    else params.set(key, cursor);
    params.delete("edit");
    params.delete("saved");
    return base + (params.size ? "?" + params.toString() : "") + "#" + (key === "sessionsBefore" ? "owner-sessions" : "owner-history");
  };
  const account = owner.account.status === "ready" ? owner.account.value : null;
  return <>
    {owner.account.status === "unavailable" ?
      <SectionUnavailable id="owner-account" label={t("profileOwnerPrivate")} /> :
      <section id="owner-account" className="profile-card" aria-labelledby="owner-account-heading"
        key={owner.viewerId + ":" + targetId}>
        <h2 id="owner-account-heading">{t("profileOwnerPrivate")}</h2>
        <dl>
          <div id="owner-lifecycle"><dt>{t("ownerLifecycleState")}</dt>
            <dd>{t(account!.lifecycle.status === "active" ? "ownerLifecycleActive" : "ownerLifecycleDeactivated")}</dd></div>
          {account!.lifecycle.status === "deactivated" ? <>
            <div><dt>{t("ownerLifecycleDeactivatedAt")}</dt><dd>
              <time dateTime={account!.lifecycle.deactivatedAt}>{utc(account!.lifecycle.deactivatedAt, locale)} · <bdi>{account!.lifecycle.deactivatedAt}</bdi></time>
            </dd></div>
            <div><dt>{t("ownerLifecycleDeactivatedBy")}</dt><dd><bdi>{account!.lifecycle.deactivatedByUserId}</bdi></dd></div>
            <div><dt>{t("superAdminHistoryRetainUntil")}</dt><dd>
              <time dateTime={account!.lifecycle.retainAtLeastUntil}>{utc(account!.lifecycle.retainAtLeastUntil, locale)} · <bdi>{account!.lifecycle.retainAtLeastUntil}</bdi></time>
            </dd></div>
          </> : null}
          <div><dt>{t("profileOwnerEmail")}</dt><dd><bdi dir="auto">{account!.email}</bdi></dd></div>
          <div><dt>{t("profileOwnerEmailVerified")}</dt><dd>{t(account!.emailVerified ? "superAdminHistoryYes" : "superAdminHistoryNo")}</dd></div>
          <div><dt>{t("profileJoined")}</dt><dd><time dateTime={account!.createdAt}>{utc(account!.createdAt, locale)}</time></dd></div>
          <div><dt>{t("profileOwnerAccountUpdatedAt")}</dt><dd><time dateTime={account!.updatedAt}>{utc(account!.updatedAt, locale)}</time></dd></div>
          <div><dt>{t("profileOwnerMethods")}</dt><dd>{
            account!.linkedMethods.length
              ? account!.linkedMethods.map(method => <span key={method}>{t(method === "password" ?
                "profileOwnerAuthPassword" : "profileOwnerAuthGoogle")}{" "}</span>)
              : t("profileOwnerNone")
          }</dd></div>
        </dl>
        <OwnerLifecycleControl locale={locale} viewerId={owner.viewerId} account={account!}/>
        <section id="owner-sessions" aria-labelledby="owner-sessions-heading">
          <h3 id="owner-sessions-heading" ref={sessionsHeading} tabIndex={-1}>{t("settingsSecuritySessions")}</h3>
          <p>{t("profileOwnerSessionsNote")}</p>
          <p>{t("superAdminSa02ActiveSessions")}: {new Intl.NumberFormat(locale).format(BigInt(account!.sessionCounts.active))}
            {" · "}{t("superAdminSa02ExpiredSessions")}: {new Intl.NumberFormat(locale).format(BigInt(account!.sessionCounts.expiredRetained))}</p>
          {account!.sessions.length ? <ol className="admin-forum-objects">{account!.sessions.map(session =>
            <li key={session.id}>
              <p><bdi>{session.id}</bdi> {session.current ? t("profileOwnerSessionCurrent") : null}
                {" · "}{t(session.status === "active" ? "superAdminSa02ActiveSessions" : "superAdminSa02ExpiredSessions")}</p>
              <dl>
                <div><dt>{t("profileOwnerSessionCreated")}</dt><dd><time dateTime={session.createdAt}>{utc(session.createdAt, locale)}</time></dd></div>
                <div><dt>{t("profileOwnerSessionExpires")}</dt><dd><time dateTime={session.expiresAt}>{utc(session.expiresAt, locale)}</time></dd></div>
                <div><dt>{t("profileOwnerSessionDevice")}</dt><dd><bdi dir="auto">{session.deviceLabel ?? t("sessionDeviceNotRecorded")}</bdi></dd></div>
                <div><dt>{t("profileOwnerSessionIp")}</dt><dd><bdi>{session.recordedIp ?? t("superAdminHistoryUnknown")}</bdi></dd></div>
              </dl>
            </li>)}</ol> : BigInt(account!.sessionCounts.active) > 0n || BigInt(account!.sessionCounts.expiredRetained) > 0n ? <>
            <p>{t("forumDiscoveryEmptyPage")}</p>
            <Link to={page("sessionsBefore", null)} state={{ sessionsFirstPageFrom: location.key }}>{t("forumDiscoveryFirstPage")}</Link>
          </> : <p>{t("profileOwnerNone")}</p>}
          {account!.nextSessionsCursor ?
            <Link to={page("sessionsBefore", account!.nextSessionsCursor)}>{t("profileOwnerOlderSessions")}</Link> : null}
        </section>
      </section>}
    {owner.history.status === "unavailable" ?
      <SectionUnavailable id="owner-history" label={t("superAdminHistory")} /> :
      <section id="owner-history" className="profile-card" aria-labelledby="owner-history-heading"
        key={owner.viewerId + ":" + targetId + ":history"}>
        <h2 id="owner-history-heading">{t("superAdminHistory")}</h2>
        <p>{t("profileOwnerHistoryNote")}</p>
        {owner.history.value.coverage?.filter(item=>BigInt(item.count)>0n).map(item=>
          <p role="status" key={item.reason}>{t("profileOwnerAppealTerminalCoverage")}{" "}
            <bdi>{new Intl.NumberFormat(locale).format(BigInt(item.count))}</bdi></p>)}
        {owner.history.value.entries.length ?
          <ol className="super-admin-history-list">{owner.history.value.entries.map(entry =>
            <HistoryEntry key={entry.origin + ":" + entry.id} entry={entry} locale={locale}/>)}</ol> :
          <p>{t("superAdminNoHistory")}</p>}
        {owner.history.value.next ?
          <Link to={page("historyBefore", owner.history.value.next)}>{t("profileOwnerOlderEvents")}</Link> : null}
      </section>}
  </>;
}
