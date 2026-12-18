import { AttentionNextPage } from "../forum/attention-next-page";
import {complaintStaffFeedback} from "./staff-feedback";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useFetcher, useLocation, useRevalidator } from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import { ForumShell } from "../forum/ui";
import { forumTopicPath, forumPostPath } from "../forum/paths";
import { COMPLAINT_REASONS } from "../../db/complaints-domain";
import type { ComplaintQueueCase, ComplaintQueuePage } from "./queue-contract";

export const complaintQueuePath=(locale:string)=>`/${encodeURIComponent(locale)}/attention?mode=complaints&group=group1`;
export const complaintReviewPath=(locale:string,id:string)=>`/${encodeURIComponent(locale)}/attention/complaints/${encodeURIComponent(id)}/review`;
export const complaintTriagePath=(locale:string,id:string)=>`/${encodeURIComponent(locale)}/attention/complaints/${encodeURIComponent(id)}`;

export function ComplaintCaseSummary({locale,item,openLink=true}:{locale:string;item:ComplaintQueueCase;openLink?:boolean}) {
  const {t}=useCommonTranslation();
  const number=new Intl.NumberFormat(locale);
  const date=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"});
  return <article className="attention-case complaint-case" data-case-id={item.id}>
    <div className="attention-case-heading"><strong>{t(item.kind==="post"?"complaintTargetPost":"complaintTargetTitle")}</strong>
      <span>{t("complaintCaseOpen")}</span><span>{t(`complaintPriority${item.priority}`)}</span></div>
    <Link to={item.postId ? forumPostPath(locale,item.topicId,item.postId) : forumTopicPath(locale,item.topicId)}>
      <bdi dir={item.topicDirection??"auto"} lang={item.topicLocale==="und"?undefined:item.topicLocale}>{item.topicTitle}</bdi>
    </Link>
    <p className="complaint-excerpt" dir={item.excerptDirection??"auto"} lang={item.sourceLocale==="und"?undefined:item.sourceLocale}>{item.excerpt}</p>
    <dl className="complaint-triage-metadata">
      <div><dt>{t("complaintReportCount")}</dt><dd>{number.format(item.reportCount)}</dd></div>
      <div><dt>{t("complaintFirstReport")}</dt><dd><time dateTime={item.firstReportedAt}>{date.format(new Date(item.firstReportedAt))} UTC</time></dd></div>
      <div><dt>{t("complaintLastReport")}</dt><dd><time dateTime={item.lastReportedAt}>{date.format(new Date(item.lastReportedAt))} UTC</time></dd></div>
      <div><dt>{t("complaintPriorityMode")}</dt><dd>{t(item.priorityOverride===null?"complaintPriorityAutomatic":"complaintPriorityManual")}</dd></div>
    </dl>
    <ul className="complaint-reason-summary">{COMPLAINT_REASONS.filter(reason=>item.reasons[reason]).map(reason=>
      <li key={reason}>{t(`complaintReason_${reason}`)}: {number.format(item.reasons[reason]!)}</li>)}</ul>
    <p className="complaint-activity" role="status">{t(item.activeElsewhere?"complaintActivityOther":"complaintActivityNone")}</p>
    {openLink&&<Link className="complaint-open-case" to={complaintReviewPath(locale,item.id)}>{t("complaintOpenCase")}</Link>}
  </article>;
}

export function ComplaintQueueList({locale,queue}:{locale:string;queue:ComplaintQueuePage}) {
  const {t}=useCommonTranslation();
  return <div className="complaint-queue">
    <p className="complaint-queue-total">{t("complaintQueueTotal",{total:new Intl.NumberFormat(locale).format(queue.total)})}</p>
    {queue.cases.length?<ul className="attention-case-list">{queue.cases.map(item=><li key={item.id}><ComplaintCaseSummary locale={locale} item={item}/></li>)}</ul>:
      <p>{t("complaintQueueEmpty")}</p>}
    <nav className="attention-case-pagination" aria-label={t("attentionCasePagination")}>
      {queue.page>0&&<Link to={complaintQueuePath(locale)+`&page=${queue.page-1}`}>{t("attentionCasePrevious")}</Link>}
      <AttentionNextPage page={queue.page} hasMore={queue.hasMore} link={next=>complaintQueuePath(locale)+`&page=${next}`}/>
      <Link to={complaintQueuePath(locale)}>{t("complaintQueueRefresh")}</Link>
    </nav>
  </div>;
}

export function ComplaintActivityBoundary({accountId,locale,caseId,active=true,children}:{
  accountId:string;locale:string;caseId:string;active?:boolean;children:ReactNode;
}) {
  const {t}=useCommonTranslation();
  const {pathname,search}=useLocation();
  const [denied,setDenied]=useState(false);
  if(denied)return <ForumShell locale={locale} variant="attention">
    <p role="alert">{t("profileSectionUnavailable")}</p>
    <a href={pathname+search}>{t("measuresRefresh")}</a>
  </ForumShell>;
  return <>{active?<ComplaintActivity accountId={accountId} locale={locale} caseId={caseId} onDenied={setDenied}/>:null}
    {children}</>;
}

function ComplaintActivity({accountId,locale,caseId,onDenied}:{
  accountId:string;locale:string;caseId:string;onDenied(denied:true):void;
}) {
  const {revalidate}=useRevalidator();
  useEffect(()=>{
    const url=complaintTriagePath(locale,caseId)+"/activity";
    let phase:"live"|"readback"|"denied"|"disposed"="live";
    let activePending=false,attempt=0;
    const send=(active:boolean)=>fetch(url,{method:"POST",credentials:"same-origin",keepalive:!active,
      headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({expectedUserId:accountId,active:String(active)})});
    const report=(active:boolean)=>{
      if(phase!=="live"||(active&&(activePending||document.visibilityState!=="visible")))return;
      // Attempt order governs presence and refresh, not admission to this mounted scope.
      const current=++attempt;
      activePending=active;
      void send(active).then(r=>{
        if(phase==="disposed"||phase==="denied")return;
        if(r.status===401||r.status===403||r.status===409){
          phase="denied";
          onDenied(true);
          return;
        }
        if(phase!=="live"||current!==attempt)return;
        // A 404 stops further lease requests while the canonical route rereads;
        // this effect can still receive an explicit refusal until it is disposed.
        if(r.status===404){phase="readback";void revalidate();return;}
        if(active&&r.ok)void revalidate();
      }).catch(()=>{/* Supplemental presence expires without renewal. */})
        .finally(()=>{if(current===attempt)activePending=false;});
    };
    const ping=()=>report(true);
    const visibility=()=>report(document.visibilityState==="visible");
    const timer=window.setInterval(ping,30_000);ping();document.addEventListener("visibilitychange",visibility);
    return()=>{
      const release=phase==="live";
      phase="disposed";
      window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);
      if(release)void send(false).catch(()=>{});
    };
  },[accountId,locale,caseId,onDenied,revalidate]);
  return null;
}

export function ComplaintTriageView({accountId,locale,item}:{accountId:string;locale:string;item:ComplaintQueueCase}) {
  const {t}=useCommonTranslation();
  const fetcher=useFetcher<{ok?:true;error?:"invalid"|"conflict"|"forbidden"|"notFound"|"unavailable"|"unauthenticated"}>();
  const nonce=useRef("");
  // A rejected POST retains the same operation even after an earlier successful command.
  useEffect(()=>{nonce.current="";},[item.version]);
  useEffect(()=>{if(fetcher.data?.ok)nonce.current="";},[fetcher.data?.ok]);
  return <ForumShell locale={locale} variant="attention"><section className="complaint-triage">
    <Link to={complaintQueuePath(locale)}>{t("complaintQueueHeading")}</Link>
    <h1>{t("complaintTriageHeading")}</h1>
    <Link to={complaintReviewPath(locale,item.id)}>{t("complaintOpenCase")}</Link>
    <ComplaintCaseSummary locale={locale} item={item} openLink={false}/>
    <fetcher.Form key={item.version} method="post" className="complaint-priority-form" onSubmit={event=>{
      const input=event.currentTarget.elements.namedItem("operationId") as HTMLInputElement;
      if(!nonce.current)nonce.current=crypto.randomUUID();
      input.value=nonce.current;
    }}>
      <input type="hidden" name="expectedUserId" value={accountId}/>
      <input type="hidden" name="operationId" defaultValue=""/>
      <input type="hidden" name="expectedVersion" value={item.version}/>
      <fieldset disabled={fetcher.state!=="idle"}>
        <label>{t("complaintPriorityLabel")}<select name="priority" defaultValue={item.priorityOverride??"auto"}
          onChange={()=>{if(fetcher.data?.ok)fetcher.reset();}}>
          <option value="auto">{t("complaintPriorityAutomatic")} ({t(`complaintPriority${item.automaticPriority}`)})</option>
          {([1,2,3] as const).map(priority=><option key={priority} value={priority}>{t(`complaintPriority${priority}`)}</option>)}
        </select></label><button type="submit">{t("complaintPrioritySave")}</button>
      </fieldset>
    </fetcher.Form>
    {fetcher.state==="idle"&&fetcher.data?.ok&&<p role="status">{t("complaintPrioritySaved")}</p>}
    {fetcher.state==="idle"&&fetcher.data?.error&&<p role="alert">{t(complaintStaffFeedback("priority",fetcher.data.error,"complaintTriageConflict"))}</p>}
    <p>{t("complaintTriageBoundary")}</p>
  </section></ForumShell>;
}
