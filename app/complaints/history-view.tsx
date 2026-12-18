import { AttentionNextPage } from "../forum/attention-next-page";
import { Link } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumShell } from "../forum/ui";
import type { ComplaintResolvedHistoryPage,ComplaintTimelinePage,ComplaintTimelineEvent } from "../../db/complaint-history-read";
import { complaintReviewPath } from "./queue-view";
const historyPath=(locale:string,id:string)=>`/${encodeURIComponent(locale)}/attention/complaints/${encodeURIComponent(id)}/history`;
export function ComplaintResolvedHistoryList({locale,history}:{locale:string;history:ComplaintResolvedHistoryPage}){
 const {t}=useCommonTranslation();
 return <div className="complaint-history">
  <p>{t("complaintHistoryTotal",{total:history.total})}</p>
  <ul className="attention-case-list">{history.cases.map(item=><li key={item.id}>
   <article className="attention-case complaint-case">
    <p>{t(item.kind==="post"?"complaintTargetPost":"complaintTargetTitle")}</p>
    <p dir={item.sourceDirection??"auto"} lang={item.sourceLocale==="und"?undefined:item.sourceLocale}>{item.text}</p>
    <p>{item.outcome==="confirmed"?t("complaintReviewConfirmed"):t("complaintReviewNotConfirmed")}
    {" · "}<time dateTime={new Date(item.resolvedAt).toISOString()}>{new Date(item.resolvedAt).toLocaleString(locale,{timeZone:"UTC"})}</time></p>
    <p>{t("complaintReportCount")}: {item.independentReporterCount}</p>
    <Link to={historyPath(locale,item.id)}>{t("complaintHistoryHeading")}</Link>
    {" · "}<Link to={complaintReviewPath(locale,item.id)}>{t("complaintOpenCase")}</Link>
   </article>
  </li>)}</ul>
  {(history.page>0||history.hasMore)&&<nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
   {history.page>0?<Link to={`?mode=complaints&group=group3&page=${history.page-1}`}>{t("attentionCasePrevious")}</Link>:null}
   <AttentionNextPage page={history.page} hasMore={history.hasMore} link={next=>`?mode=complaints&group=group3&page=${next}`}/>
  </nav>}
 </div>;
}
function historicalPriorityLabel(priority:ComplaintTimelineEvent["priorityOverride"]){
 if(priority===null)return "complaintPriorityAutomatic";
 if(priority===1||priority===2||priority===3)return `complaintPriority${priority}` as const;
 throw new Error("Invalid historical complaint priority");
}
export function ComplaintTimelineEventItem({event}:{event:ComplaintTimelineEvent}){
 const {t}=useCommonTranslation();
 const label=event.kind==="submitted"?t("complaintReviewReports"):
 event.kind==="noted"?t("complaintReviewNotes"):
 event.kind==="decided"?t("complaintReviewDecision"):
 event.kind==="priority-changed"?t("complaintPriorityLabel"):
 event.kind==="appealed"?t("complaintHistoryAppealSubmitted"):
 event.kind==="appeal-resolved"?t("complaintHistoryAppealResolved"):
 t("complaintHistoryReviewStarted");
 return <li><article className="attention-case">
  <strong>{label}</strong>{" · "}<time dateTime={new Date(event.createdAt).toISOString()}>{new Date(event.createdAt).toISOString()}</time>
  {event.moderatorName?<p>{event.moderatorName}</p>:null}
  {event.reason?<p>{t(("complaintReason_"+event.reason) as "complaintReason_spam")}</p>:null}
  {event.explanation?<p dir="auto">{event.explanation}</p>:null}
  {event.reporterName?<p>{event.reporterName} ({event.reporterId})</p>:null}
  {event.noteBody?<p dir="auto">{event.noteBody}</p>:null}
  {event.decisionOutcome?<p>{event.decisionOutcome==="confirmed"?t("complaintReviewConfirmed"):t("complaintReviewNotConfirmed")}</p>:null}
  {event.reasoning?<p dir="auto">{event.reasoning}</p>:null}
  {event.kind==="priority-changed"?<p>{t(historicalPriorityLabel(event.priorityOverride))}</p>:null}
  {(event.kind==="appealed"||event.kind==="appeal-resolved")&&
    (event.appealSide==="author"||event.appealSide==="reporter")&&event.appealOrdinal!==null?
    <p>{t(event.appealSide==="author"?"complaintHistoryAppealSideAuthor":"complaintHistoryAppealSideReporter")}
      {" · "}{t("complaintHistoryAppealOrdinal",{number:event.appealOrdinal})}</p>:null}
  {event.appealArgument?<p dir="auto">{event.appealArgument}</p>:null}
  {event.appellantName?<p>{event.appellantName} ({event.appellantId})</p>:null}
  {event.kind==="appeal-resolved"&&event.appealOutcome?
    <p>{event.appealOutcome==="upheld"?t("complaintHistoryAppealUpheld"):
      event.appealOutcome==="overturned"?t("complaintHistoryAppealOverturned"):event.appealOutcome}</p>:null}
  {event.appealReasoning&&event.kind==="appeal-resolved"?<p dir="auto">{event.appealReasoning}</p>:null}
 </article></li>;
}
export function ComplaintTimelineView({locale,timeline}:{locale:string;timeline:ComplaintTimelinePage}){
 const {t}=useCommonTranslation();
 return <ForumShell locale={locale} variant="attention"><section className="complaint-review">
  <Link to={`/${encodeURIComponent(locale)}/attention?mode=complaints&group=group3`}>{t("complaintHistoryHeading")}</Link>
  <h1>{t("complaintHistoryHeading")}</h1>
  <p>{timeline.outcome==="confirmed"?t("complaintReviewConfirmed"):t("complaintReviewNotConfirmed")}</p>
  <p>{t("complaintHistoryCoverageNotice")}</p>
  <Link to={complaintReviewPath(locale,timeline.caseId)}>{t("complaintOpenCase")}</Link>
  <ul>{timeline.events.map(event=><ComplaintTimelineEventItem key={event.id} event={event}/>)}</ul>
  <nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
   {timeline.page>0?<Link to={`?page=${timeline.page-1}`}>{t("attentionCasePrevious")}</Link>:null}
   <span>{timeline.total}</span>
   <AttentionNextPage page={timeline.page} hasMore={timeline.hasMore} link={next=>`?page=${next}`}/>
  </nav>
 </section></ForumShell>;
}
