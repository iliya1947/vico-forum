import { useAdministrativeRouting } from "../administrative-routing/provider";
import { Link } from "react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AdminHistoryEvent, AdminHistoryPage, AdminHistoryChange, UserMeasureHistoryChange, UserMeasureHistoryState } from "../../db/admin-history";

import { actionLabels } from "./history-labels";
import {StructureHistoryDetails} from "./structure-history";
import type { AdminAccess } from "./access";
type ForumLinkAccess = Pick<AdminAccess, "canReadForum">;
function StructuralTarget({change,locale,access}:{change:AdminHistoryChange;locale:string;access?:ForumLinkAccess}){
  const routing=useAdministrativeRouting();
  const path=!access?.canReadForum?null:change.targetType==="category"?routing.admin.category(locale,change.targetId)
    :change.targetType==="section"?routing.admin.section(locale,change.targetId)
    :change.action==="topic.moved"?routing.admin.topic(locale,change.targetId):null;
  return path?<Link to={path}><bdi>{change.targetLabel}</bdi></Link>:<bdi>{change.targetLabel}</bdi>;
}
function ModerationDetails({context}: {context:{postId:string;before:string|null;after:string|null}}) {
  const {t}=useTranslation("common");
  const status=(value:string|null)=>t(value==="outdated"?"helpSolutionOutdated":value==="needs-review"?"helpSolutionNeedsReview":"historyNoValue");
  return <p><code dir="ltr">{context.postId}</code>{" · "}{status(context.before)} → {status(context.after)}</p>;
}
/** The internal History reader has already checked admin.history.read. Only stored
 * before/after state is displayed; operational fingerprints stay internal. */
function MeasureHistoryDetails({change,locale}: {change:UserMeasureHistoryChange;locale:string}) {
  const {t}=useTranslation("common");
  const {before,after,appealId,outcome,remedy}=change.context;
  const date=(value:string|null)=>{
    if(!value)return t("measuresPermanent");
    return <time dateTime={value}>{
      new Intl.DateTimeFormat(locale,{
        year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"UTC",
      }).format(new Date(value))
    } UTC</time>;
  };
  const restrictions=(items:readonly string[]|null)=>items
    ? items.length ? items.map((item,index)=><span key={item}>{index>0?", ":null}<code dir="ltr">{item}</code></span>)
      : t("historyNoValue")
    : t("historyNoValue");
  const previous=(render:(state:UserMeasureHistoryState)=>ReactNode)=>
    before?render(before):t("historyNoValue");
  const compare=(left:ReactNode,right:ReactNode)=>
    <>{left} <span aria-hidden="true">→</span> {right}</>;
  const restrictionsChanged=!before || before.restrictions.join("\u0000")!==after.restrictions.join("\u0000");
  return <>
    {change.action==="measure.appealResolved" && <p>
      {t("measuresAppeals")}: <code dir="ltr">{appealId}</code>{" · "}
      {t(outcome==="accepted"?"historyAccepted":"historyRejected")}
      {remedy ? <>{" · "}{t("measuresRemedy")}: {t(remedy==="lift"?"measuresLift":"measuresChange")}</>:null}
    </p>}
    {(!before || before.version!==after.version) && <dl className="admin-measure-history-change">
      <dt>{t("measuresVersion")}</dt>
      <dd>{compare(previous(value=>value.version),after.version)}</dd>
      {restrictionsChanged && <>
        <dt>{t("measuresRestrictions")}</dt>
        <dd>{compare(restrictions(before?.restrictions??null),restrictions(after.restrictions))}</dd>
      </>}
      {(!before || before.expiresAt!==after.expiresAt) && <>
        <dt>{t("measuresExpires")}</dt>
        <dd>{compare(previous(value=>date(value.expiresAt)),date(after.expiresAt))}</dd>
      </>}
      {(!before || before.lifted!==after.lifted) && <>
        <dt>{t("measuresStatus")}</dt>
        <dd>{compare(previous(value=>t(value.lifted?"measuresStatusLifted":"measuresStatusActive")),
          t(after.lifted?"measuresStatusLifted":"measuresStatusActive"))}</dd>
      </>}
    </dl>}
  </>;
}
function ChangeDetails({change,locale}: {change: AdminHistoryChange;locale:string}) {
  const {t} = useTranslation("common");
  switch (change.action) {
    case "category.created": case "category.renamed": case "category.reordered":
    case "section.created": case "section.renamed": case "section.moved": case "section.reordered":
    case "topic.moved": return <StructureHistoryDetails change={change}/>;
    case "settings.registrationChanged": {
      const { before, after } = change.context;
      const status = (enabled: boolean) => t(enabled ? "historyRegistrationEnabled" : "historyRegistrationDisabled");
      return <dl>
        <dt>{t("historyRegistrationGoogle")}</dt>
        <dd>{status(before.googleRegistrationEnabled)} → {status(after.googleRegistrationEnabled)}</dd>
        <dt>{t("historyRegistrationEmail")}</dt>
        <dd>{status(before.emailRegistrationEnabled)} → {status(after.emailRegistrationEnabled)}</dd>
      </dl>;
    }
    case "measure.created": case "measure.changed": case "measure.lifted":
    case "measure.appealResolved": return <MeasureHistoryDetails change={change} locale={locale}/>;
    case "help.signalReviewed": {
      const effect=change.context.effect;
      return <>
        <p><code dir="ltr">{change.context.signalId}</code>{" · "}{t(change.context.resolution === "accepted" ? "historyAccepted" : change.context.resolution === "rejected" ? "historyRejected" : "historySuperseded")}</p>
        {effect ? <p>{t(effect.action==="help.needsDetailsChanged"?"helpSolutionsFilterNeedsDetails":actionLabels[effect.action])}</p> : null}
        {effect?.action==="help.solutionModerationChanged" ? <ModerationDetails context={effect.context}/> : null}
        {effect?.action==="help.duplicateConfirmed" ? <p><code dir="ltr">{effect.context.originalTopicId}</code>{" · "}<code dir="ltr">{effect.context.relationshipId}</code></p> : null}
      </>;
    }
    case "topic.hidden": case "topic.restored": case "post.hidden": case "post.restored":
      return <p>{t("measuresVersion")}: {change.context.previousVersion} → {change.context.version}
        {" · "}<code dir="ltr">{change.context.observedRevisionId}</code></p>;
    case "topic.pinned": case "topic.unpinned": case "topic.solved": return null;
    case "topic.bestAnswerChanged": return <p><code dir="ltr">{change.context.before ?? t("historyNoValue")}</code> → <code dir="ltr">{change.context.after}</code></p>;
    case "help.solutionModerationChanged": return <ModerationDetails context={change.context}/>;
    case "help.duplicateRemoved": return <>
      <p><code dir="ltr">{change.context.originalTopicId}</code>{" · "}<code dir="ltr">{change.context.relationshipId}</code></p>
      {change.context.resolvedAppeal ? <p>{t("historyDuplicateAppealResolved")}{" · "}{t("historyAccepted")}{" · "}<code dir="ltr">{change.context.resolvedAppeal.id}</code></p> : null}
    </>;
    case "help.duplicateConfirmed": return <p><code dir="ltr">{change.context.originalTopicId}</code>{" · "}<code dir="ltr">{change.context.relationshipId}</code></p>;
    case "help.duplicateAppealResolved": return <p>{t(change.context.resolution === "accepted" ? "historyAccepted" : "historyRejected")}{" · "}<code dir="ltr">{change.context.appealId}</code></p>;
    case "topic.sourceLocaleCorrected": case "post.sourceLocaleCorrected": return <p><code dir="ltr">{change.context.before}</code> → <code dir="ltr">{change.context.after}</code></p>;
    case "role.created": case "role.deleted": return <code dir="ltr">{change.context.slug}</code>;
    case "role.renamed": return <p><bdi>{change.context.before}</bdi> → <bdi>{change.context.after}</bdi></p>;
    case "role.grantsChanged": return <dl>
      <dt>{t("historyAdded")}</dt><dd>{change.context.added.map(key => <code key={key} dir="ltr">{key} </code>)}</dd>
      <dt>{t("historyRemoved")}</dt><dd>{change.context.removed.map(key => <code key={key} dir="ltr">{key} </code>)}</dd>
    </dl>;
    case "user.roleAssigned": return <p>
      <bdi>{change.context.before?.name ?? t("historyDefaultRole")}</bdi> → <bdi>{change.context.after.name}</bdi>
    </p>;
    case "user.overrideChanged": return <p><code dir="ltr">{change.context.permission}</code>{" · "}
      {t(`historyEffect_${change.context.before ?? "inherit"}`)} → {t(`historyEffect_${change.context.after ?? "inherit"}`)}
    </p>;
  }
}
export function HistoryEvents({events,locale,access}: {events: AdminHistoryEvent[]; locale: string; access?: ForumLinkAccess}) {
  const {t} = useTranslation("common");
  const date = new Intl.DateTimeFormat(locale, {year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"UTC",timeZoneName:"short"});
  return events.length ? <ol className="admin-history-events">{events.map(event => <li key={event.id}>
    <h3>{t(actionLabels[event.change.action])}</h3>
    <time dateTime={event.at}>{date.format(new Date(event.at))}</time>
    <p>{t("historyActor")}: <bdi>{event.actorLabel}</bdi> <code dir="ltr">{event.actorId}</code></p>
    <p>{t("historyTarget")}: <StructuralTarget change={event.change} locale={locale} access={access}/> <code dir="ltr">{event.change.targetId}</code></p>
    <ChangeDetails change={event.change} locale={locale} />
    {event.reason ? <p>{t("historyReason")}: <bdi>{event.reason}</bdi></p> : null}
  </li>)}</ol> : <p>{t("historyEmpty")}</p>;
}
export function RecentHistory({recent,locale,access}: {recent: AdminHistoryPage | null; locale: string; access?: ForumLinkAccess}) {
  const {t} = useTranslation("common");
  const routing = useAdministrativeRouting();
  return <section aria-labelledby="admin-recent-heading">
    <h2 id="admin-recent-heading">{t("historyRecent")}</h2>
    {recent ? <HistoryEvents events={recent.events} locale={locale} access={access}/> : <p role="status">{t("historyUnavailable")}</p>}
    <Link to={routing.admin.history(locale)}>{t("historyViewAll")}</Link>
  </section>;
}
