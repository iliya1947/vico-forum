import {CommandNotice,useComplaintCommand} from "./use-complaint-command";
import { AttentionNextPage } from "../forum/attention-next-page";
import {useEffect,useRef,useState} from "react";
import {Link,useFetcher} from "react-router";
import {complaintStaffFeedback} from "./staff-feedback";
import {useTranslation} from "react-i18next";
import {ForumShell} from "../forum/ui";
import {TopicQuickActions} from "../admin/quick-actions";
import {complaintQueuePath,complaintReviewPath,complaintTriagePath} from "./queue-view";
import type {ReviewCase,ReviewPages,ReviewPage,ReviewContextPost,ReviewSource,ReviewFullPost} from "./review-contract";

const reviewUrl=(locale:string,id:string)=>complaintReviewPath(locale,id);
const moment=(value:string)=>new Date(value).toISOString().replace("T"," ").slice(0,19)+" UTC";
function OriginalText({source}:{source:ReviewSource}){
 return <div className="complaint-review-source" lang={source.sourceLocale==="und"?undefined:source.sourceLocale}
  dir={source.direction??"auto"}><pre>{source.originalContent}</pre><small>{source.sourceLocale} · {moment(source.createdAt)}</small></div>;
}
function PageLinks<T>({locale,id,kind,value,pages}:{locale:string;id:string;kind:keyof ReviewPages;
 value:ReviewPage<T>;pages:ReviewPages}){
 const {t}=useTranslation("common");
 const link=(n:number)=>{
  const next={...pages,[kind]:n},query=new URLSearchParams();
  for(const [k,v] of Object.entries(next))if(v!==0)query.set(k,String(v));
  return reviewUrl(locale,id)+(query.size?"?"+query:"");
 };
 return <nav className="complaint-review-pagination" aria-label={t("attentionCasePagination")}>
  <span>{value.total} · {value.page+1}</span>
  {value.page>0?<Link to={link(value.page-1)}>{t("attentionCasePrevious")}</Link>:null}
  <AttentionNextPage page={value.page} hasMore={value.hasMore} link={link}/>
 </nav>;
}
function ExpandPost({locale,id,post}:{locale:string;id:string;post:ReviewContextPost}){
 const {t}=useTranslation("common");
 const fetcher=useFetcher<ReviewFullPost>();
 const path="/"+encodeURIComponent(locale)+"/attention/complaints/"+encodeURIComponent(id)+"/context/"+encodeURIComponent(post.id);
 return <li className="complaint-context-post">
  <strong>#{post.number} · {post.author.name}</strong> <time dateTime={post.createdAt}>{moment(post.createdAt)}</time>
  <p dir={post.direction??"auto"} lang={post.sourceLocale==="und"?undefined:post.sourceLocale}>{post.excerpt}{post.truncated?"…":""}</p>
  <button type="button" onClick={()=>fetcher.load(path)} disabled={fetcher.state!=="idle"}>{t("complaintReviewExpand")}</button>
  {fetcher.data?.source?<OriginalText source={fetcher.data.source}/>:null}
 </li>;
}
function CaseQuickActions({item,locale,accountId}:{item:ReviewCase;locale:string;accountId:string}){
 const p=item.permissions,q=item.topic;
 const ordinary=q.ordinaryTopicActionsAvailable===true;
 const posts:Array<{id:string;solutionModerationStatus:"needs-review"|"outdated"|null;solutionOutdatedReason:string|null}>=
  item.context.items.map(x=>x.id===q.bestAnswer?.id?q.bestAnswer:
    ({id:x.id,solutionModerationStatus:null,solutionOutdatedReason:null}));
 if(q.bestAnswer&&!posts.some(x=>x.id===q.bestAnswer!.id))posts.push(q.bestAnswer);
 return <TopicQuickActions locale={locale} actorId={accountId} inline
  topic={{id:q.id,isPinned:q.isPinned,isSolved:q.isSolved,bestAnswerPostId:q.bestAnswerPostId,
   bestAnswerHidden:q.bestAnswerHidden,
   duplicateOf:q.duplicateOf,duplicateRelationshipId:q.duplicateRelationshipId,
   title:{id:q.title.revisionId,originalContent:q.title.originalContent,sourceLocale:q.title.sourceLocale},
   section:{id:q.sectionId},posts}}
  postCandidates={item.context.items.filter(x=>x.eligibleForBestAnswer===true).map(x=>({id:x.id,number:x.number}))}
  canManagePin={ordinary&&p.pin} canManageAnySolution={ordinary&&p.solution} canManageHelpDuplicate={p.duplicate}
  ordinaryHelpDuplicateActionsAvailable={ordinary}
  canCorrectAnySourceLocale={ordinary&&p.sourceLocale} canModerateHelpSolution={ordinary&&p.solutionModeration}
  pendingDuplicateAppeal={q.pendingHelpDuplicateAppeal}/>;
}
export function ComplaintReviewView({accountId,locale,item,caseId,initialVersion,refresh,beginReadFence,canWrite}:{
 accountId:string;locale:string;item:ReviewCase|null;caseId:string;initialVersion:number;refresh:()=>void;beginReadFence:()=>()=>void;canWrite:()=>boolean;
}){
 const {t}=useTranslation("common");
 const scope=JSON.stringify([accountId,caseId]);
 const read={admitted:item!==null,begin:beginReadFence,canWrite};
 const note=useComplaintCommand(scope,"staff","note",true,read);
 const [noteDraft,setNoteDraft]=useState("");
 const [reasoning,setReasoning]=useState("");
 const [outcome,setOutcome]=useState<"confirmed"|"not-confirmed">("confirmed");
 const [reviewedVersion,setReviewedVersion]=useState(initialVersion);
 const decision=useComplaintCommand(scope,"staff","decision",!item?.decision,read);
 const noteEditGeneration=useRef(0);
 const noteSent=useRef<{operationId:string;generation:number}|null>(null);
 useEffect(()=>{
  const sent=noteSent.current;
  if(sent&&note.acknowledged===sent.operationId){
   noteSent.current=null;
   if(sent.generation===noteEditGeneration.current)setNoteDraft("");
  }
 },[note.acknowledged]);
 // Only the initiating action's typed result schedules the replacement for
 // Router's automatic Review read. A later independent GET never clears drafts
 // or acknowledges either operation.
 const previousTrigger=useRef<{note?:string;decision?:string;conflict?:string}>({});
 useEffect(()=>{
  const next={note:note.acknowledged,decision:decision.acknowledged,conflict:decision.conflictAttempt};
  const previous=previousTrigger.current;previousTrigger.current=next;
  if((next.note&&next.note!==previous.note)||(next.decision&&next.decision!==previous.decision)||
    (next.conflict&&next.conflict!==previous.conflict))refresh();
 },[note.acknowledged,decision.acknowledged,decision.conflictAttempt,refresh]);
 const pages:ReviewPages|null=item?{reports:item.reports.page,notes:item.notes.page,evidence:item.evidence.page,context:item.context.page}:null;
 const stale=item!==null&&item.version!==reviewedVersion;
 return <ForumShell locale={locale} variant="attention">
 <section className="complaint-review">
  <nav><Link to={complaintQueuePath(locale)}>{t("complaintQueueHeading")}</Link></nav>
  <h1>{t("complaintReviewHeading")}</h1>
  {!item?<p role="alert">{t("profileSectionUnavailable")} <button type="button" onClick={refresh}>{t("measuresRefresh")}</button></p>:null}
  {item&&pages?<>{item.previousCaseId?<Link to={reviewUrl(locale,item.previousCaseId)}>{t("complaintReviewPrevious")}</Link>:null}
  <p>{item.state==="resolved"?t("complaintReviewResolved"):t("complaintCaseOpen")} · {t(("complaintPriority"+item.priority) as "complaintPriority1")} · {t("complaintReportCount")}: {item.independentReporterCount}</p>
  {item.state==="open"?<><Link to={complaintTriagePath(locale,item.id)}>{t("complaintPriorityLabel")}</Link>
    <p className="complaint-activity" role="status">{t(item.activeElsewhere?"complaintActivityOther":"complaintActivityNone")}</p></>:null}
  <section>
   <h2>{t("complaintReviewEvidence")}</h2>
   <p>{t(item.kind==="post"?"complaintTargetPost":"complaintTargetTitle")}</p>
   <h3>{t("complaintReviewReported")}</h3><OriginalText source={item.reported}/>
   <h3>{t("complaintReviewCurrent")}</h3><OriginalText source={item.current}/>
   <h3>{t("complaintReviewTopicTitle")}</h3><OriginalText source={item.currentTopicTitle}/>
  </section>
  <section>
   <h2>{t("complaintReviewReports")}</h2>
   <ul>{item.reports.items.map(r=><li key={r.id}>
    <strong>{t(("complaintReason_"+r.reason) as "complaintReason_spam")}</strong> · <time dateTime={r.createdAt}>{moment(r.createdAt)}</time>
    {r.reporter?<span> · {r.reporter.name} ({r.reporter.id})</span>:null}
    {r.explanation?<p dir="auto">{r.explanation}</p>:null}
   </li>)}</ul>
   <PageLinks locale={locale} id={item.id} kind="reports" pages={pages} value={item.reports}/>
  </section>
  <section>
   <h2>{t("complaintReviewAttachments")}</h2>
   <ul>{item.evidence.items.map(a=><li key={a.id}>
    <a href={"/"+encodeURIComponent(locale)+"/attention/complaints/"+encodeURIComponent(item.id)+"/evidence/"+encodeURIComponent(a.id)}>
     {a.fileName}</a> · {a.byteSize}
   </li>)}</ul>
   <PageLinks locale={locale} id={item.id} kind="evidence" pages={pages} value={item.evidence}/>
  </section>
  <section>
   <h2>{t("complaintReviewContext")}</h2>
   <ul>{item.context.items.map(post=><ExpandPost key={post.id} locale={locale} id={item.id} post={post}/>)}</ul>
   <PageLinks locale={locale} id={item.id} kind="context" pages={pages} value={item.context}/>
  </section>
  <CaseQuickActions locale={locale} item={item} accountId={accountId}/></>:null}
  <section hidden={!item}>
   <h2>{t("complaintReviewNotes")}</h2>
   {item&&pages?<><ul>{item.notes.items.map(n=><li key={n.id}><strong>{n.author.name}</strong> · <time dateTime={n.createdAt}>{moment(n.createdAt)}</time><p dir="auto">{n.body}</p></li>)}</ul>
   <PageLinks locale={locale} id={item.id} kind="notes" pages={pages} value={item.notes}/></>:null}
   <note.Form method="post" onSubmit={event=>{
    const operationId=note.submit(event);
    if(operationId)noteSent.current={operationId,generation:noteEditGeneration.current};
   }}>
    <input type="hidden" name="expectedUserId" value={accountId}/>
    <input type="hidden" name="intent" value="note"/>
    <label>{t("complaintReviewNoteInput")}<textarea required rows={4} name="body" readOnly={!item||!note.ready} value={noteDraft} onChange={e=>{noteEditGeneration.current++;setNoteDraft(e.currentTarget.value);}}/></label>
    <button type="submit" disabled={!item||!note.ready||note.busy||note.held}>{t("complaintReviewNoteSave")}</button>
    <CommandNotice command={note}/>
   </note.Form>
   {!note.busy&&!note.notSent&&note.acknowledged?<p role="status">{t("complaintReviewNoteSaved")}</p>:null}
   {!note.busy&&note.error?<p role="alert">{t(complaintStaffFeedback("note",note.error,"complaintStaffNoteConflict"))}</p>:null}
  </section>
  <section hidden={!item}>
   <h2>{t("complaintReviewDecision")}</h2>
   {item?.decision?<article><strong>{item.decision.outcome==="confirmed"?t("complaintReviewConfirmed"):t("complaintReviewNotConfirmed")}</strong>
     <p dir="auto">{item.decision.reasoning}</p><p>{item.decision.reviewerName} · {moment(item.decision.createdAt)}</p></article>
    :<decision.Form method="post" onSubmit={event=>decision.submit(event,Boolean(item)&&!stale)}>
      <input type="hidden" name="expectedUserId" value={accountId}/>
      <input type="hidden" name="intent" value="decision"/>
      <input type="hidden" name="expectedVersion" value={reviewedVersion}/>
      <label>{t("complaintReviewOutcome")}<select name="outcome" disabled={!item||!decision.ready} value={outcome} onChange={e=>setOutcome(e.currentTarget.value as "confirmed"|"not-confirmed")}>
       <option value="confirmed">{t("complaintReviewConfirmed")}</option>
       <option value="not-confirmed">{t("complaintReviewNotConfirmed")}</option>
      </select></label>
      <p>{t("complaintResultPublicReasoningNotice")}</p>
      <label>{t("complaintReviewReasoning")}<textarea required name="reasoning" readOnly={!item||!decision.ready} rows={5} value={reasoning} onChange={e=>setReasoning(e.currentTarget.value)}/></label>
      {stale&&item?<p role="alert">{t("complaintReviewChanged")} <button type="button" disabled={!item||!decision.ready||decision.busy||decision.held} onClick={()=>{
       if(decision.acceptRefreshedBaseline())setReviewedVersion(item.version);
      }}>{t("complaintReviewAcceptChanges")}</button></p>:null}
      <button type="submit" disabled={!item||!decision.ready||stale||decision.busy||decision.held}>{t("complaintReviewResolve")}</button>
     </decision.Form>}
   <CommandNotice command={decision}/>
   {!decision.busy&&decision.error&&!(stale&&decision.error==="conflict")?
    <p role="alert">{t(complaintStaffFeedback("decision",decision.error,"complaintReviewChanged"))}
     {decision.error==="conflict"&&item&&!item.decision?<button type="button" onClick={refresh}>{t("measuresRefresh")}</button>:null}
    </p>:null}
  </section>
 </section></ForumShell>;
}
