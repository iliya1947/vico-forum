import { useAdministrativeRouting } from "../administrative-routing/provider";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumShell, Breadcrumbs } from "../forum/ui";
import {
  superAdminPath, superAdminMonitoringPath, superAdminSystemPath, superAdminEventLogPath,
  superAdminInfrastructurePath, superAdminMonitorHistoryPath, superAdminAccountsPath, superAdminSecurityPath,
} from "./paths";
import type { SystemOverview, SystemMonitorState, OwnerTimelinePage } from "../../db/owner-system-monitoring";
import type { SystemMonitorKey } from "../../db/owner-system-history";
import type { OwnerHistoryPage } from "../../db/owner-sa02-history";
import { HistoryEntry } from "./history-entry";
import { useOwnerSnapshot } from "./owner-snapshot";
import { NATIVE_AREAS } from "../../db/owner-monitor-catalog";
import { nativeAreaLabels } from "./native-labels";

const keys: Record<SystemMonitorKey, "superAdminRuntime" | "superAdminDatabase" | "superAdminRequests"> = {
  "system.runtime": "superAdminRuntime",
  "system.dependencies": "superAdminDatabase",
  "system.requests": "superAdminRequests",
};

/** One Owner-only shell, reused across routes; a visible link never grants access. */
export function SuperAdminShell({ locale, current, children }: {
  locale: string;
  current: "overview" | "monitoring" | "events" | "infrastructure";
  children: ReactNode;
}) {
  const { t } = useCommonTranslation();
  const routing = useAdministrativeRouting();
  const entries = [
    { id: "overview", href: superAdminPath(locale,routing), label: t("superAdminOverview") },
    { id: "monitoring", href: superAdminMonitoringPath(locale,routing), label: t("superAdminMonitoring") },
    { id: "events", href: superAdminEventLogPath(locale,undefined,routing), label: t("superAdminEvents") },
    { id: "infrastructure", href: superAdminInfrastructurePath(locale,routing), label: t("superAdminInfrastructure") },
  ];
  return <ForumShell locale={locale} variant="admin">
    <div className="admin-panel super-admin-panel">
      <Breadcrumbs locale={locale} items={[{ label: t("superAdminTitle") }]} />
      <header className="admin-panel-heading">
        <p className="eyebrow">{t("superAdminOwnerOnly")}</p>
        <h1>{t("superAdminTitle")}</h1>
      </header>
      <nav className="admin-panel-nav" aria-label={t("superAdminNavigation")}>
        {entries.map(entry => <Link key={entry.id} to={entry.href}
          aria-current={current === entry.id ? "page" : undefined}>{entry.label}</Link>)}
      </nav>
      {children}
    </div>
  </ForumShell>;
}
function monitorText(state: SystemMonitorState, locale: string) {
  if (state.key === "system.runtime") return [
    { label: "superAdminRuntimeState" as const, value: state.values.state },
    { label: "superAdminRuntimeMode" as const, value: state.values.build },
  ];
  if (state.key === "system.dependencies") return [
    { label: "superAdminDatabaseState" as const, value: state.values.state },
    { label: "superAdminDatabaseVersion" as const, value: state.values.version },
  ];
  return [
    { label: "superAdminFailuresRecorded" as const, value: new Intl.NumberFormat(locale).format(Number(state.values.count)) },
  ];
}
export function SystemMonitorCards({locale,system}: {locale:string;system:SystemOverview}) {
  const {t} = useCommonTranslation();
  const routing = useAdministrativeRouting();
  return <div className="super-admin-monitors" data-monitor-count={system.monitors.length}>
    {system.monitors.map(state=><article className="super-admin-monitor" key={state.key}>
      <h3>{t(keys[state.key])}</h3>
      <dl>{monitorText(state,locale).map(row=><div key={row.label}>
        <dt>{t(row.label)}</dt><dd dir="auto">{row.value==="serving" ? t("superAdminStateServing")
          : row.value==="available" ? t("superAdminStateAvailable")
          : row.value==="limited-coverage" ? t("superAdminStateLimitedCoverage")
          : String(row.value)}</dd>
      </div>)}</dl>
      <p className="super-admin-freshness">{t("superAdminObservedAt")}:
        <time dateTime={system.observedAt}>{formatTime(system.observedAt,locale)}</time>
      </p>
      <p className="super-admin-freshness">{t("superAdminCoverage")}:
        {state.coverageFrom ? <time dateTime={state.coverageFrom}>{formatTime(state.coverageFrom,locale)}</time>
          : t("superAdminNotRecorded")}
      </p>
      <nav aria-label={t("superAdminMonitorActions")}>
        <Link to={superAdminMonitorHistoryPath(locale,state.key,undefined,routing)}>{t("superAdminHistory")}</Link>
        <span aria-hidden="true"> · </span>
        <Link to={superAdminSystemPath(locale,routing)}>{t("superAdminRefresh")}</Link>
      </nav>
    </article>)}
  </div>;
}
export function formatTime(value: string,locale:string) {
  return new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"medium",timeZone:"UTC"}).format(new Date(value));
}
export function Timeline({ page, locale, path,viewerId }: {page:OwnerTimelinePage|OwnerHistoryPage;locale:string;path:(before?:string)=>string;viewerId?:string}) {
  const {t} = useCommonTranslation();
  const visible=useOwnerSnapshot(page,viewerId);
  if(!visible)return null;
  return <section aria-labelledby="super-admin-timeline-heading">
    <h2 id="super-admin-timeline-heading">{t("superAdminHistory")}</h2>
    <p>{t("superAdminTimelineCoverage")}</p><p>{t("sa08Utc")}</p>
    {"coverage" in page?page.coverage?.filter(c=>BigInt(c.count)>0n).map(c=><p role="status" key={c.reason}>{t("sa06CoverageWarning")} <bdi>{new Intl.NumberFormat(locale).format(BigInt(c.count))}</bdi></p>):null}
    {page.entries.length === 0 ? <p className="empty-state">{t("superAdminNoHistory")}</p>
      : <ol className="super-admin-timeline">{page.entries.map(entry=>
        <HistoryEntry key={entry.origin+":"+entry.id} entry={entry} locale={locale}/>)}</ol>}
    <nav aria-label={t("historyPaging")} className="admin-history-paging">
      <Link to={path()}>{t("historyNewest")}</Link>
      {page.next ? <Link to={path(page.next)}>{t("historyOlder")}</Link> : null}
    </nav>
  </section>;
}
export function SuperAdminMonitoringIndex({locale}: {locale:string}) {
  const {t}=useCommonTranslation();
  const routing = useAdministrativeRouting();
  return <SuperAdminShell locale={locale} current="monitoring">
    <section aria-labelledby="super-admin-monitoring-heading" className="admin-overview">
      <h2 id="super-admin-monitoring-heading">{t("superAdminMonitoring")}</h2>
      <Link className="admin-destination" to={superAdminSystemPath(locale,routing)}>{t("superAdminSystem")}</Link>
      <Link className="admin-destination" to={superAdminAccountsPath(locale,routing)}>{t("superAdminAreaAccounts")}</Link>
      <Link className="admin-destination" to={superAdminSecurityPath(locale,routing)}>{t("superAdminAreaSecurity")}</Link>
      <Link className="admin-destination" to={routing.superAdmin.background(locale)}>{t("superAdminAreaBackground")}</Link>
      <Link className="admin-destination" to={routing.superAdmin.localization(locale)}>{t("superAdminAreaLocalization")}</Link>
      <Link className="admin-destination" to={routing.superAdmin.integrations(locale)}>{t("superAdminAreaIntegrations")}</Link>
      <Link className="admin-destination" to={routing.superAdmin.data(locale)}>{t("superAdminAreaData")}</Link>
      <Link className="admin-destination" to={routing.superAdmin.files(locale)}>{t("superAdminAreaFiles")}</Link>
      {NATIVE_AREAS.map(area=><Link key={area} className="admin-destination" to={routing.superAdmin.nativeArea(locale,area)}>{t(nativeAreaLabels[area])}</Link>)}
      <p>{t("sa07IInfrastructureNote")}</p>
      <ul className="super-admin-pending-areas">
        <li><bdi>{t("superAdminInfrastructure")}</bdi> <span>{t("superAdminStage6")}</span></li>
      </ul>
    </section>
  </SuperAdminShell>;
}
