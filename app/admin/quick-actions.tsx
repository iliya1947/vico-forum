import {useEffect,useRef,useState,type ReactNode} from "react";
import {Form,Link,useFetcher,useLocation,useMatches,useRevalidator} from "react-router";
import { useCommonTranslation } from "../localization/common-translation-context";
import type {ForumTopicPage,ForumVisibleThreadPost,ForumHiddenThreadPost} from "../../db/forum-repository";
import {useOwnerSnapshot} from "../super-admin/owner-snapshot";
type QuickPost =
  | Pick<ForumVisibleThreadPost,"kind"|"id"|"solutionModerationStatus"|"solutionOutdatedReason">
  | Pick<ForumHiddenThreadPost,"kind"|"id">;
type QuickTopic=Pick<ForumTopicPage,"id"|"isPinned"|"isSolved"|"duplicateRelationshipId"|"bestAnswerPostId"|"title"> &
  Partial<Pick<ForumTopicPage,"visibilityVersion">> &
  Partial<Pick<ForumTopicPage,"isClosed"|"closureVersion">> & {
  duplicateOf:{id:string;title?:string;unavailable?:boolean}|null;
  section:Pick<ForumTopicPage["section"],"id">;
  posts:QuickPost[];
  bestAnswerHidden?:boolean;
};
import type {UiKey} from "../localization/catalog";
import {HELP_SOLUTIONS_SERVICE_SECTION_ID} from "../../db/forum-identifiers";
import {forumTopicPath} from "../forum/paths";
import {VisibilityHideForm} from "./visibility-hide-form";
import {TopicMoveControl} from "../forum/topic-move-control";

export interface TopicQuickActionInput {
  topic:QuickTopic;
  postCandidates?:ReadonlyArray<{id:string;number:number}>;
  canManagePin:boolean;
  canManageClosure?:boolean;
  canManageVisibility?:boolean;
  canMoveTopic?:boolean;
  actorId?:string|null;
  canManageAnySolution:boolean;
  canManageHelpDuplicate:boolean;
  /** Protected views may show a topic that cannot accept ordinary duplicate changes. */
  ordinaryHelpDuplicateActionsAvailable?:boolean;
  canCorrectAnySourceLocale:boolean;
  canModerateHelpSolution:boolean;
  pendingDuplicateAppeal?:{id:string}|null;
}
type TopicIntent = "closeTopic" | "reopenTopic" | "pinTopic" | "unpinTopic" | "markSolved" | "selectBestAnswer" | "removeHelpDuplicate" | "acceptHelpDuplicateAppeal" | "rejectHelpDuplicateAppeal" | "confirmHelpDuplicate" | "correctTitleSourceLocale" | "markSolutionNeedsReview" | "markSolutionOutdated" | "clearSolutionModeration";
export interface TopicQuickActionDescriptor {
  key:string;
  intent:TopicIntent;
  label:UiKey<"common">;
  fields:Readonly<Record<string,string>>;
  postNumber?:number;
}
function bestAnswerReplacementUnavailable(topic: QuickTopic) {
  return topic.bestAnswerHidden === true
    || topic.posts.some(post => post.id === topic.bestAnswerPostId && post.kind === "hidden");
}

/** Presentation only: consumes server-resolved capabilities and current object state. */
export function topicQuickActionDescriptors(input:TopicQuickActionInput):TopicQuickActionDescriptor[]{
  const {topic,pendingDuplicateAppeal}=input;
  const actions:TopicQuickActionDescriptor[]=[];
  const add=(intent:TopicIntent,label:UiKey<"common">,fields:Record<string,string>={})=>actions.push({key:intent,intent,label,fields:{...(intent==="markSolved"||intent==="correctTitleSourceLocale"?{operationScope:"any"}:{}),...fields}});
  if(input.canManagePin)add(topic.isPinned?"unpinTopic":"pinTopic",topic.isPinned?"unpinTopic":"pinTopic");
  if(input.canManageClosure&&input.actorId&&typeof topic.isClosed==="boolean"
    &&typeof topic.closureVersion==="number"&&Number.isInteger(topic.closureVersion)){
    add(topic.isClosed?"reopenTopic":"closeTopic",topic.isClosed?"topicReopen":"topicClose",{
      expectedClosureVersion:String(topic.closureVersion),editorActorId:input.actorId,
    });
  }
  if(input.canManageAnySolution&&!topic.isSolved&&!topic.duplicateOf)add("markSolved","markSolved");
  if(input.canManageAnySolution&&!topic.duplicateOf&&!bestAnswerReplacementUnavailable(topic))(input.postCandidates??topic.posts.slice(1).flatMap((post,index)=>post.kind==="hidden"?[]:[{id:post.id,number:index+2}])).forEach(post=>{
    if(post.id!==topic.bestAnswerPostId&&post.number>1)actions.push({key:`selectBestAnswer:${post.id}`,intent:"selectBestAnswer",label:"postNumber",fields:{postId:post.id,operationScope:"any"},postNumber:post.number});
  });
  if(input.canManageHelpDuplicate&&topic.section.id===HELP_SOLUTIONS_SERVICE_SECTION_ID){
    const ordinary=input.ordinaryHelpDuplicateActionsAvailable!==false;
    if(topic.duplicateOf){
      if(ordinary&&topic.duplicateOf.id&&!topic.duplicateOf.unavailable&&topic.duplicateRelationshipId)
        add("removeHelpDuplicate","helpDuplicateRemove",{expectedRelationshipId:topic.duplicateRelationshipId});
      if(pendingDuplicateAppeal){
        add("acceptHelpDuplicateAppeal","helpDuplicateAppealAccept",{expectedAppealId:pendingDuplicateAppeal.id});
        add("rejectHelpDuplicateAppeal","helpDuplicateAppealReject",{expectedAppealId:pendingDuplicateAppeal.id});
      }
    }else if(ordinary&&!topic.isSolved&&!topic.bestAnswerPostId)add("confirmHelpDuplicate","helpDuplicateConfirm");
  }
  if(input.canCorrectAnySourceLocale)add("correctTitleSourceLocale","sourceLocaleCorrectionSubmit",{expectedRevisionId:topic.title.id});
  const best=topic.posts.find((p):p is Extract<QuickPost,{kind?:"visible"}> =>p.kind!=="hidden"&&p.id===topic.bestAnswerPostId);
  if(input.canModerateHelpSolution&&topic.section.id===HELP_SOLUTIONS_SERVICE_SECTION_ID&&topic.isSolved&&best
    &&!bestAnswerReplacementUnavailable(topic)){
    const fields={expectedBestAnswerPostId:topic.bestAnswerPostId??""};
    if(best?.solutionModerationStatus!=="needs-review")add("markSolutionNeedsReview","helpSolutionMarkNeedsReview",fields);
    add("markSolutionOutdated","helpSolutionMarkOutdated",fields);
    if(best?.solutionModerationStatus)add("clearSolutionModeration","helpSolutionClearModeration",fields);
  }
  return actions;
}

export function QuickActions({children}: {children:ReactNode}){
  const {t}=useCommonTranslation();
  return <details className="topic-admin-tools"><summary>{t("quickActions")}</summary><div className="topic-admin-panel">{children}</div></details>;
}

/** All consumers submit existing intents to the canonical topic endpoint, never an admin-only API. */

function TopicQuickActionForm({locale,topic,action,best,inline,actorId}:{locale:string;topic:QuickTopic;actorId:string;
 action:TopicQuickActionDescriptor;best:Extract<QuickPost,{kind?:"visible"}>|undefined;inline:boolean}){
 const {t}=useCommonTranslation();
 const fetcher=useFetcher<{ok?:boolean;error?:string}>();
 const titleSubmitLatch=useRef(false);
 const [titleSubmitted,setTitleSubmitted]=useState(false);
 const {pathname,search,hash}=useLocation();
 const titled=action.intent==="correctTitleSourceLocale";
 const pending=inline&&fetcher.state!=="idle";
 const result=inline&&!pending?fetcher.data:undefined;
 const titleConflict=titled&&titleSubmitted&&result?.error==="conflict";
 const titleDefiniteFailure=result?.error==="invalid"||result?.error==="forbidden"
   ||result?.error==="unauthenticated"||result?.error==="notFound"||result?.error==="origin";
 const titleUnconfirmed=titled&&titleSubmitted&&!pending&&!titleConflict
   &&result?.ok!==true&&!titleDefiniteFailure;
 const titleBlocked=titleConflict||titleUnconfirmed;
 useEffect(()=>{
   if(titled&&titleSubmitted&&!pending&&(result?.ok===true||titleDefiniteFailure))
     titleSubmitLatch.current=false;
 },[titled,titleSubmitted,pending,result,titleDefiniteFailure]);
 const FormComponent=inline?fetcher.Form:Form;
 return <div>
  <FormComponent method="post" action={forumTopicPath(locale,topic.id)}
    aria-busy={pending} onSubmit={event=>{
      if(event.defaultPrevented)return;
      if(pending||titleBlocked||(inline&&titled&&titleSubmitLatch.current)){event.preventDefault();return;}
      if(inline&&titled){titleSubmitLatch.current=true;setTitleSubmitted(true);}
    }}
    className={`topic-admin-form ${action.intent==="pinTopic"||action.intent==="unpinTopic"?"pin-topic-form":""} ${action.intent==="correctTitleSourceLocale"?"source-locale-form":""}`}>
   <input type="hidden" name="intent" value={action.intent}/>
   {inline?<input type="hidden" name="inlineQuickAction" value="1"/>:null}
   <input type="hidden" name="editorActorId" value={actorId}/>
   {Object.entries(action.fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
   {action.intent==="selectBestAnswer"?<span>{t("selectBestAnswer")}: </span>:null}
   {action.intent==="confirmHelpDuplicate"?<label>{t("helpDuplicateOriginalIdLabel")}<input name="originalTopicId" required autoComplete="off"/></label>:null}
   {action.intent==="correctTitleSourceLocale"?<>
     <p>{t("sourceLocaleCurrent",{locale:topic.title.sourceLocale})}</p>
     <label>{t("sourceLocaleCorrectionInput")}<input key={topic.title.id} name="sourceLocale" required readOnly={pending||titleBlocked} defaultValue={topic.title.sourceLocale==="und"?"":topic.title.sourceLocale} autoComplete="off"/></label>
   </>:null}
   {action.intent==="markSolutionOutdated"?<label>{t("helpSolutionOutdatedReasonInput")}<textarea name="outdatedReason" required maxLength={1000} rows={3} defaultValue={best?.solutionOutdatedReason??""}/></label>:null}
   <button type="submit" disabled={pending||titleBlocked}>
     {t(action.label,action.postNumber?{number:action.postNumber}:{})}
   </button>
  </FormComponent>
  {result?.ok?<p role="status">{t("complaintReviewActionSaved")}</p>:null}
  {titleConflict||titleUnconfirmed?<div>
    <p role="alert">{t(titleConflict?"titleSourceReadConflict":"titleSourceReadUnconfirmed")}</p>
    {/* A separate GET leaves every draft and the blocked command in this tab untouched. */}
    <Link to={{pathname,search,hash}} target="_blank" rel="noopener noreferrer">
      {t("titleSourceReadNewTab")}
    </Link>
  </div>:result?.error?<p role="alert">{t("complaintReviewActionFailed")}</p>:null}
 </div>;
}
type ClosureResponse={ok?:boolean;error?:string};

/** Closure fetchers have their own actor/topic/grant/version lifetime; 409 and denial refresh once. */
function TopicClosureQuickActionForm({locale,topic,action}:{
 locale:string;topic:QuickTopic;action:TopicQuickActionDescriptor;
}){
 const {t}=useCommonTranslation();
 const fetcher=useFetcher<ClosureResponse>();
 const revalidator=useRevalidator();
 const refreshed=useRef<unknown>(null);
 useEffect(()=>{
  if(fetcher.state!=="idle"||!fetcher.data?.error||refreshed.current===fetcher.data)return;
  if(!["conflict","forbidden","unauthenticated"].includes(fetcher.data.error))return;
  refreshed.current=fetcher.data;
  void revalidator.revalidate();
 },[fetcher.state,fetcher.data,revalidator]);
 const errorKey=fetcher.data?.error==="conflict"?"topicClosureConflict"
  :fetcher.data?.error==="forbidden"||fetcher.data?.error==="unauthenticated"?"topicClosureDenied"
  :"topicClosureFailed";
 return <div>
  <fetcher.Form method="post" action={forumTopicPath(locale,topic.id)}
   className="topic-admin-form topic-closure-form" aria-busy={fetcher.state!=="idle"}>
   <input type="hidden" name="intent" value={action.intent}/>
   <input type="hidden" name="inlineQuickAction" value="1"/>
   {Object.entries(action.fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
   <button type="submit" disabled={fetcher.state!=="idle"}>{t(action.label)}</button>
  </fetcher.Form>
  {fetcher.state==="idle"&&fetcher.data?.ok?<p role="status">{t("topicClosureSaved")}</p>:null}
  {fetcher.state==="idle"&&fetcher.data?.error?<p role="alert">{t(errorKey)}</p>:null}
 </div>;
}

/** All forms retain the existing canonical topic action; closure uses an isolated inline fetcher. */
export function TopicQuickActions({locale,inline=false,actorId,...input}:TopicQuickActionInput&{locale:string;inline?:boolean;actorId:string|null}){
 const {t}=useCommonTranslation();
 const loaderData=useMatches().at(-1)?.loaderData;
 const snapshot=loaderData&&typeof loaderData==="object"?loaderData:input.topic;
 // Wait for the header to catch up with a fresh load, but never re-trust a
 // snapshot that has already lost its account match.
 const validSnapshot=useOwnerSnapshot(snapshot,actorId??undefined);
 if(!actorId||!validSnapshot)return null;
 const {topic}=input;
 const actions=topicQuickActionDescriptors({...input,actorId});
 const best=topic.posts.find((p):p is Extract<QuickPost,{kind?:"visible"}> =>p.kind!=="hidden"&&p.id===topic.bestAnswerPostId);
 const canHide = input.canManageVisibility && actorId && typeof topic.visibilityVersion==="number"
  && Number.isInteger(topic.visibilityVersion) && topic.visibilityVersion>=0
  && topic.visibilityVersion<=2_147_483_647;
 const canMove=Boolean(input.canMoveTopic&&actorId&&topic.section.id!==HELP_SOLUTIONS_SERVICE_SECTION_ID);
 const replacementUnavailable=input.canManageAnySolution&&!topic.duplicateOf&&bestAnswerReplacementUnavailable(topic);
 const duplicateOriginalUnavailable=Boolean(input.canManageHelpDuplicate
   &&topic.section.id===HELP_SOLUTIONS_SERVICE_SECTION_ID
   &&topic.duplicateOf&&(topic.duplicateOf.unavailable||!topic.duplicateOf.id));
 if(!actions.length&&!canHide&&!canMove&&!replacementUnavailable&&!duplicateOriginalUnavailable)return null;
 return <QuickActions>
  {replacementUnavailable?<p>{t("bestAnswerReplacementUnavailable")}</p>:null}
  {duplicateOriginalUnavailable?<p>{t("helpDuplicateOriginalUnavailable")}</p>:null}
  {canMove?<TopicMoveControl
   key={JSON.stringify([locale,topic.id,actorId])} locale={locale} topicId={topic.id} actorId={actorId!}/>:null}
  {canHide?<VisibilityHideForm
   key={JSON.stringify([locale,topic.id,actorId,topic.visibilityVersion,topic.title.id])}
   locale={locale} topicId={topic.id} actorId={actorId!} revisionId={topic.title.id}
   visibilityVersion={topic.visibilityVersion!}/>:null}{actions.map(action=>
  action.intent==="closeTopic"||action.intent==="reopenTopic"
   ? <TopicClosureQuickActionForm
      key={JSON.stringify([locale,topic.id,actorId,input.canManageClosure,topic.closureVersion])}
      locale={locale} topic={topic} action={action}/>
   : <TopicQuickActionForm
      key={JSON.stringify([actorId,topic.id,action.key,
        action.fields.expectedBestAnswerPostId,action.fields.expectedRelationshipId,action.fields.expectedAppealId,
        ...(action.intent==="markSolutionOutdated"
          ? [best?.id,best?.solutionModerationStatus,best?.solutionOutdatedReason] : [])])}
      locale={locale} topic={topic} action={action} best={best} inline={inline} actorId={actorId}/>
 )}</QuickActions>;
}
