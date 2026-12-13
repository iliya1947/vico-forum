import {ComplaintActivityBoundary,complaintReviewPath} from "../complaints/queue-view";
import {useHeaderAuthSessionStamp} from "../auth/auth-controls";
import {useReviewReread,type ReviewSnapshot} from "../complaints/use-review-reread";
import {useTranslation} from "react-i18next";
import {useOwnerSnapshot} from "../super-admin/owner-snapshot";
import {data,useLoaderData,useLocation,type RouterContextProvider,type ShouldRevalidateFunctionArgs} from "react-router";
import {readReviewSnapshot} from "../complaints/review-snapshot.server";
import {complaintReviewContext} from "../complaints/review-context";
import {reviewHeaders} from "../complaints/review.server";
import {complaintReviewer,complaintCommandFailure,requireComplaintViewAccount} from "../complaints/queue.server";
import {complaintId,ComplaintInputError} from "../../db/complaints-domain";
import {requireSameOrigin} from "../forum/mutations.server";
import {ComplaintReviewView} from "../complaints/review-view";
import {ForumShell,ForumRouteError} from "../forum/ui";

export function headers(){return reviewHeaders;}
export function shouldRevalidate(args:ShouldRevalidateFunctionArgs){
 const {currentUrl,nextUrl,formMethod,formAction,formData,actionStatus,actionResult,defaultShouldRevalidate}=args;
 const intent=formData?.get("intent");
 const target=formAction?new URL(formAction,currentUrl):null;
 // Only the two staff commands from this same Review page arrange their
 // supplemental GET below. Leave navigation and unrelated actions to Router.
 if(formMethod?.toUpperCase()==="POST"&&currentUrl.href===nextUrl.href&&target?.origin===currentUrl.origin
    &&target.pathname===currentUrl.pathname&&target.search===currentUrl.search&&(intent==="decision"||intent==="note")){
  if(actionResult?.ok===true&&actionResult.intent===intent&&actionResult.operationId===formData?.get("operationId"))return false;
  if(intent==="decision"&&actionStatus===409&&actionResult?.error==="conflict")return false;
 }
 if(actionStatus===409&&intent==="decision")return true;
 return defaultShouldRevalidate;
}
export async function loader(args:Parameters<typeof readReviewSnapshot>[0]){
 return data(await readReviewSnapshot(args),{headers:reviewHeaders});
}
export async function action({request,params,context}:{request:Request;params:{caseId?:string};context:RouterContextProvider}){
 try{
  if(request.method!=="POST")throw new Response("Method Not Allowed",{status:405,headers:reviewHeaders});
  const actor=await complaintReviewer(context);
  if(!requireSameOrigin(request))throw new Response("Forbidden",{status:403,headers:reviewHeaders});
  if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded"))throw new ComplaintInputError();
  if(!request.body)throw new ComplaintInputError();
  const reader=request.body.getReader();const chunks:Uint8Array[]=[];let size=0;
  try{
    while(true){const p=await reader.read();if(p.done)break;size+=p.value.byteLength;
      if(size>262144){await reader.cancel();throw new ComplaintInputError();}chunks.push(p.value);}
  }finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let pos=0;for(const part of chunks){bytes.set(part,pos);pos+=part.length;}
  let form:URLSearchParams;
  try{form=new URLSearchParams(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{throw new ComplaintInputError();}
  const intent=form.get("intent");
  const allowed=intent==="note"?["intent","operationId","expectedUserId","body"]:intent==="decision"?
    ["intent","operationId","expectedUserId","expectedVersion","outcome","reasoning"]:[];
  if(!allowed.length||[...form.keys()].some(k=>!allowed.includes(k)||form.getAll(k).length!==1)||allowed.some(k=>!form.has(k)))throw new ComplaintInputError();
  requireComplaintViewAccount(form,actor);
  const caseId=complaintId(params.caseId),operationId=complaintId(form.get("operationId"));
  const review=context.get(complaintReviewContext);
  if(intent==="note"){
    await review.addNote(actor,{caseId,operationId,body:form.get("body")!});
  }else{
    const expected=form.get("expectedVersion")!;
    if(!/^[1-9]\d{0,9}$/.test(expected)||Number(expected)>2147483647)throw new ComplaintInputError();
    const outcome=form.get("outcome");
    if(outcome!=="confirmed"&&outcome!=="not-confirmed")throw new ComplaintInputError();
    await review.decide(actor,{caseId,operationId,expectedVersion:Number(expected),outcome,reasoning:form.get("reasoning")!});
  }
  return data({ok:true as const,intent,operationId},{headers:reviewHeaders});
 }catch(error){return complaintCommandFailure(error);}
}
function MountedReview({snapshot}:{snapshot:ReviewSnapshot}){
 const {pathname,search}=useLocation(), {t}=useTranslation("common");
 const {accountId,locale,item:initial}=snapshot;
 const {read,reread,begin,deny,canWrite}=useReviewReread(snapshot,complaintReviewPath(locale,initial.id)+"/snapshot"+search);
 if(read.kind==="denied")return <ForumShell locale={locale} variant="attention"><p role="alert">{t("profileSectionUnavailable")}</p><a href={pathname+search}>{t("measuresRefresh")}</a></ForumShell>;
 const item=read.kind==="admitted"?read.item:null;
 return <ComplaintActivityBoundary accountId={accountId} locale={locale} caseId={initial.id}
   active={(item?.state??initial.state)==="open"} onReviewRead={reread} onReviewDenied={deny}>
  <ComplaintReviewView accountId={accountId} locale={locale} item={item} caseId={initial.id} initialVersion={initial.version}
    refresh={reread} beginReadFence={begin} canWrite={canWrite}/>
 </ComplaintActivityBoundary>;
}
export default function ComplaintReviewRoute(){
 const data=useLoaderData<typeof loader>();
 const stamp=useHeaderAuthSessionStamp(), admitted=useOwnerSnapshot(data,data.accountId);
 if(!admitted||!stamp||stamp!==data.sessionStamp)return null;
 return <MountedReview key={JSON.stringify([data.accountId,stamp,data.item.id])} snapshot={data}/>;
}
export const ErrorBoundary=ForumRouteError;
