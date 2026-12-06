import { AccountMissingError } from "../../../db/account-state-errors";
import type { AuthorizationCapability } from "../../../db/authorization-service";
import { ComplaintsService, type ComplaintsRepositoryPort } from "../../../db/complaints-service";
import { ComplaintConflictError, ComplaintForbiddenError, ComplaintNotFoundError, ComplaintRateLimitError,
  type ComplaintTarget } from "../../../db/complaints-domain";
import { ComplaintStorageUnavailableError } from "../../../db/complaint-storage-error";
import { deriveAppealPolicy } from "../../../db/complaint-appeal-policy";
import type { ComplaintSubmission } from "../../complaints/request-context";
import type { ComplaintQueue } from "../../complaints/queue-context";
import type { ComplaintReview } from "../../complaints/review-context";
import type { ComplaintAppeal, ParticipantAppealResult } from "../../complaints/appeal-context";
import { DEFAULT_COMPLAINT_REASON_PRIORITY, COMPLAINT_ACTIVITY_SECONDS, COMPLAINT_QUEUE_PAGE_SIZE,
  type ComplaintPriority, type ComplaintPrioritySettings, type ComplaintQueueCase } from "../../complaints/queue-contract";
import { COMPLAINT_CONTEXT_PAGE_SIZE, COMPLAINT_REVIEW_PAGE_SIZE,
  type ReviewCase, type ReviewPages, type ReviewSource, type ReviewFullPost } from "../../complaints/review-contract";
import type { ComplaintTimelineEvent, ComplaintTimelinePage } from "../../../db/complaint-history-read";
import type { AppealReviewPage, AppealReviewSummary, PendingAppealsPage } from "../../../db/complaint-appeal-read";
import type { ForumAttachmentMetadata } from "../../../db/forum-attachments";
import type { PreviewRawDomainFacts, PreviewRawComplaintCase, PreviewRawComplaintAppeal } from "./domain-facts";
import type { P2ForumState } from "./forum-state";
import type { PreviewAdmission } from "./structure-state";

type Report = Omit<PreviewRawDomainFacts["complaintReports"][number], "explanation"> & { explanation: string | null };
type Note = PreviewRawDomainFacts["complaintNotes"][number];
type Decision = PreviewRawDomainFacts["complaintDecisions"][number];
type Appeal = PreviewRawComplaintAppeal & { reasoning: string | null; resolvedAt: Date | null; reviewerId: string | null };
type Case = Omit<PreviewRawComplaintCase, "state" | "version" | "initialDecisionId"> & {
  state: "open" | "resolved"; version: number; initialDecisionId: string | null;
  targetId: string; previousCaseId: string | null; createdAt: Date; priorityOverride: ComplaintPriority | null;
};
type Event = { id: string; caseId: string; actorId: string | null; kind: ComplaintTimelineEvent["kind"];
  createdAt: Date; entityId: string | null; priorityOverride: number | null };
const missing = (message: string): never => { throw new ComplaintNotFoundError(message); };
const conflict = (message: string): never => { throw new ComplaintConflictError(message); };
const cmp = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const ascending = (a: { createdAt: Date; id: string }, b: { createdAt: Date; id: string }) =>
  a.createdAt.getTime() - b.createdAt.getTime() || cmp(a.id, b.id);
const excerpt = (text: string, length: number) => Array.from(text).slice(0, length).join("");
const page = <T>(rows: T[], index: number, size: number) => ({
  items: rows.slice(index * size, (index + 1) * size), total: rows.length,
  page: index, hasMore: rows.length > (index + 1) * size,
});
type ComplaintOperation = "submit" | "settings" | "priority" | "activity" | "note" | "decision" | "appeal" | "resolve";
/** Fixed representative result selected by the preview environment, not by form input. */
export type P2ComplaintFault =
  | { operation: ComplaintOperation; outcome: "conflict" | "unavailable" }
  | { operation: "submit"; outcome: "rate-limited" };

/** Controller-local facts shared by the four real application capabilities.
 * No SQL, external storage, durable audit or production transaction simulation. */
export function createP2ComplaintsState(forum: P2ForumState, fault?: P2ComplaintFault) {
  const raw = forum.baseline.domains;
  const reports: Report[] = raw.complaintReports.map(row => ({ ...row }));
  const notes: Note[] = raw.complaintNotes.map(row => ({ ...row }));
  const decisions: Decision[] = raw.complaintDecisions.map(row => ({ ...row }));
  const appeals: Appeal[] = raw.complaintAppeals.map(row => ({ ...row, reasoning: null, resolvedAt: null, reviewerId: null }));
  const evidence = new Map<string, ForumAttachmentMetadata[]>();
  const cases: Case[] = raw.complaintCases.map(row => {
    const targetId = "preview-target:" + row.id;
    const captured = raw.complaintEvidence.filter(item => item.caseId === row.id)
      .map(item => forum.attachments.publishedAttachments(row.target.kind === "post" ? row.target.postId : "")
        .find(file => file.id === item.attachmentId) ?? missing("fixture evidence missing"));
    evidence.set(targetId, captured);
    return { ...row, target: { ...row.target }, targetId, previousCaseId: null, priorityOverride: null,
      createdAt: reports.filter(report => report.caseId === row.id).sort(ascending)[0]!.createdAt };
  });
  const events: Event[] = raw.complaintHistory.map(row => {
    const kind = row.event === "decision" ? "decided" : row.event === "appeal-submitted" ? "appealed" : row.event;
    const entity = kind === "submitted" ? reports.find(item => item.caseId === row.caseId && item.reporterId === row.actorId)
      : kind === "decided" ? decisions.find(item => item.caseId === row.caseId)
      : kind === "appealed" ? appeals.find(item => item.caseId === row.caseId && item.appellantId === row.actorId) : undefined;
    return { id: row.id, caseId: row.caseId, actorId: row.actorId, kind, createdAt: row.occurredAt,
      entityId: entity?.id ?? null, priorityOverride: null };
  });
  const activity = new Map(raw.complaintActivity.map(row => [JSON.stringify([row.caseId,row.reviewerId]), { ...row }]));
  // Complaint events and the revisions they reference use one controller clock.
  const { clock, now } = forum;
  let settings: ComplaintPrioritySettings = { version: 1, weights: { ...DEFAULT_COMPLAINT_REASON_PRIORITY } };
  const findCase = (id: string) => cases.find(row => row.id === id) ?? missing("case not found");
  const ownReports = (c: Case) => reports.filter(row => row.caseId === c.id).sort(ascending);
  const ownNotes = (c: Case) => notes.filter(row => row.caseId === c.id).sort(ascending);
  const ownAppeals = (c: Case) => appeals.filter(row => row.caseId === c.id).sort((a,b) => a.ordinal-b.ordinal);
  // Project report/note/decision/appeal facts together with explicit transient
  // priority and activity events, which cannot be reconstructed from current state.
  function ownEvents(c: Case): Event[] {
    const rows = events.filter(row => row.caseId === c.id);
    const project = (kind: Event["kind"], entityId: string, actorId: string | null, createdAt: Date) => {
      if (!rows.some(row => row.kind === kind && row.entityId === entityId)) {
        rows.push({id:"preview-history:"+kind+":"+entityId,caseId:c.id,actorId,kind,createdAt,entityId,priorityOverride:null});
      }
    };
    for (const row of ownReports(c)) project("submitted",row.id,row.reporterId,row.createdAt);
    for (const row of ownNotes(c)) project("noted",row.id,row.authorId,row.createdAt);
    const d = decision(c);
    if (d) project("decided",d.id,d.reviewerId,d.createdAt);
    for (const row of ownAppeals(c)) {
      project("appealed",row.id,row.appellantId,row.createdAt);
      if (row.resolvedAt) project("appeal-resolved",row.id,row.reviewerId,row.resolvedAt);
    }
    return rows.sort(ascending);
  }
  const decision = (c: Case) => decisions.find(row => row.id === c.initialDecisionId && row.caseId === c.id);
  const resolved = (c: Case) => decision(c) ?? missing("resolved case not found");
  const person = (id: string) => ({ id, name: forum.user(id)?.identity.name ?? missing("account not found") });
  const revision = (id: string) => forum.revisions.get(id) ?? missing("revision not found");
  function source(id: string): ReviewSource {
    const row = revision(id);
    return { revisionId: row.id, originalContent: row.originalContent, sourceLocale: row.sourceLocale, createdAt: row.createdAt.toISOString() };
  }
  function content(t: ComplaintTarget) {
    const topic = forum.topics.get(t.topicId) ?? missing("target topic not found");
    const post = t.kind === "post" ? forum.posts.get(t.postId) : undefined;
    if (t.kind === "post" && (!post || post.topicId !== topic.id)) return missing("target post not found");
    return { topic, post, authorId: post?.authorId ?? topic.authorId, revisionId: post?.bodyRevisionId ?? topic.titleRevisionId };
  }
  const activeElsewhere = (c: Case, actor: string) => [...activity.values()].some(row =>
    row.caseId === c.id && row.reviewerId !== actor && row.expiresAt > clock());
  function priorities(c: Case) {
    const automaticPriority = ownReports(c).reduce<ComplaintPriority>((max,row) =>
      settings.weights[row.reason] > max ? settings.weights[row.reason] : max, 1);
    return { automaticPriority, priorityOverride: c.priorityOverride, priority: c.priorityOverride ?? automaticPriority };
  }
  function queueCase(c: Case, actor: string): ComplaintQueueCase {
    if (c.state !== "open") return missing("open case not found");
    const list = ownReports(c), reported = source(c.target.revisionId), { topic } = content(c.target);
    const reasons: ComplaintQueueCase["reasons"] = {};
    for (const row of list) reasons[row.reason] = (reasons[row.reason] ?? 0) + 1;
    return { id:c.id,version:c.version,state:"open",kind:c.target.kind,topicId:topic.id,
      postId:c.target.kind==="post"?c.target.postId:null,revisionId:reported.revisionId,
      topicTitle:excerpt(topic.title,200),topicLocale:topic.sourceLocale,excerpt:excerpt(reported.originalContent,240),
      sourceLocale:reported.sourceLocale,reasons,reportCount:list.length,firstReportedAt:list[0]!.createdAt.toISOString(),
      lastReportedAt:list.at(-1)!.createdAt.toISOString(),...priorities(c),activeElsewhere:activeElsewhere(c,actor) };
  }
  function review(c: Case, actor: string, pages: ReviewPages, permissions: ReviewCase["permissions"], help: boolean): ReviewCase {
    const {topic,post,revisionId} = content(c.target), title = source(topic.titleRevisionId);
    const list = ownReports(c), d = decision(c), duplicate = forum.duplicates.get(topic.id);
    const best = topic.bestAnswerPostId ? forum.posts.get(topic.bestAnswerPostId) : undefined;
    return { id:c.id,targetId:c.targetId,previousCaseId:c.previousCaseId,state:c.state,version:c.version,
      kind:c.target.kind,topicId:topic.id,postId:post?.id??null,activeElsewhere:activeElsewhere(c,actor),
      reported:source(c.target.revisionId),current:source(revisionId),currentTopicTitle:title,targetPresent:true,
      ...priorities(c),independentReporterCount:new Set(list.map(row=>row.reporterId)).size,
      reports:page(list.map(row=>({id:row.id,reason:row.reason,explanation:row.explanation,createdAt:row.createdAt.toISOString(),
        ...(permissions.identity?{reporter:person(row.reporterId)}:{})})),pages.reports,COMPLAINT_REVIEW_PAGE_SIZE),
      notes:page(ownNotes(c).map(row=>({id:row.id,body:row.body,author:person(row.authorId),createdAt:row.createdAt.toISOString()})),pages.notes,COMPLAINT_REVIEW_PAGE_SIZE),
      evidence:page([...(evidence.get(c.targetId)??[])].sort((a,b)=>cmp(a.id,b.id))
        .map(({id,fileName,byteSize,detectedType})=>({id,fileName,byteSize,detectedType})),pages.evidence,COMPLAINT_REVIEW_PAGE_SIZE),
      context:page(forum.thread(topic.id).map((row,i)=>({id:row.id,number:i+1,author:person(row.authorId),
        createdAt:row.createdAt.toISOString(),excerpt:excerpt(row.body,1000),truncated:Array.from(row.body).length>1000,sourceLocale:row.sourceLocale})),pages.context,COMPLAINT_CONTEXT_PAGE_SIZE),
      topic:{id:topic.id,title,authorId:topic.authorId,sectionId:topic.sectionId,isPinned:topic.isPinned,isSolved:topic.isSolved,
        bestAnswerPostId:topic.bestAnswerPostId,duplicateRelationshipId:duplicate?.id??null,
        duplicateOf:duplicate?{id:duplicate.originalId}:null,bestAnswer:best?{id:best.id,solutionModerationStatus:best.solutionModerationStatus,solutionOutdatedReason:best.solutionOutdatedReason}:null,
        pendingHelpDuplicateAppeal:help&&duplicate?.appeal?{id:duplicate.appeal.id}:null},
      decision:d?{id:d.id,outcome:d.outcome,reasoning:d.reasoning,createdAt:d.createdAt.toISOString(),reviewerName:person(d.reviewerId).name}:null,
      permissions };
  }
  function context(c: Case, postId: string): ReviewFullPost {
    const thread=forum.thread(c.target.topicId), index=thread.findIndex(row=>row.id===postId);
    if(index<0)return missing("post does not belong to case topic");
    const post=thread[index]!;
    return {id:post.id,topicId:post.topicId,number:index+1,source:source(post.bodyRevisionId),author:person(post.authorId)};
  }
  function evidenceObject(c: Case, id: string) {
    const row=evidence.get(c.targetId)?.find(item=>item.id===id)??missing("evidence does not belong to case");
    return {objectKey:row.objectKey,fileName:row.fileName,byteSize:row.byteSize};
  }
  function timeline(c: Case, index: number, identity: boolean): ComplaintTimelinePage {
    const d=resolved(c);
    const result=page(ownEvents(c).map((event):ComplaintTimelineEvent=>{
      const r=reports.find(row=>row.id===event.entityId&&row.caseId===c.id);
      const n=notes.find(row=>row.id===event.entityId&&row.caseId===c.id);
      const dec=event.kind==="decided"?d:undefined;
      const a=appeals.find(row=>row.id===event.entityId&&row.caseId===c.id);
      return {id:event.id,kind:event.kind,createdAt:new Date(event.createdAt),
        moderatorName:event.actorId&&event.kind!=="submitted"&&event.kind!=="appealed"?person(event.actorId).name:null,
        reason:r?.reason??null,explanation:r?.explanation??null,noteBody:n?.body??null,
        decisionOutcome:dec?.outcome??null,reasoning:dec?.reasoning??null,priorityOverride:event.priorityOverride,
        appealArgument:a?.argument??null,appealSide:a?.side??null,appealOrdinal:a?.ordinal??null,
        appealOutcome:event.kind==="appeal-resolved"?a?.outcome??null:null,
        appealReasoning:event.kind==="appeal-resolved"?a?.reasoning??null:null,
        reporterId:identity?r?.reporterId??null:null,reporterName:identity&&r?person(r.reporterId).name:null,
        appellantId:identity?a?.appellantId??null:null,appellantName:identity&&a?person(a.appellantId).name:null };
    }),index,50);
    return {caseId:c.id,outcome:d.outcome,resolvedAt:new Date(d.createdAt),events:result.items,page:index,total:result.total,hasMore:result.hasMore};
  }
  function participantMembership(c: Case, actor: string) {
    return {
      affectedAuthor: content(c.target).authorId === actor,
      reporter: ownReports(c).some(row => row.reporterId === actor),
    };
  }
  function isParticipant(caseId: string, actor: string): boolean {
    const c = cases.find(row => row.id === caseId);
    if (!c) return false;
    const { affectedAuthor, reporter } = participantMembership(c, actor);
    return affectedAuthor || reporter;
  }
  function participant(c: Case, actor: string): ParticipantAppealResult {
    const { affectedAuthor, reporter } = participantMembership(c, actor);
    if(!affectedAuthor&&!reporter)return missing("result not found");
    const d=resolved(c),list=ownAppeals(c),policy=deriveAppealPolicy(d.outcome,list);
    return {caseId:c.id,decisionId:d.id,outcome:d.outcome,reasoning:d.reasoning,decidedAt:new Date(d.createdAt),
      affectedAuthor,reporter,...policy,canAppeal:!policy.pending&&policy.remaining>0&&(policy.eligibleSide==="author"?affectedAuthor:reporter),
      appeals:list.map(row=>({id:row.id,ordinal:row.ordinal,side:row.side,status:row.status,outcome:row.outcome,
        reasoning:row.reasoning,resolvedAt:row.resolvedAt?new Date(row.resolvedAt):null,ownArgument:row.appellantId===actor?row.argument:null}))};
  }
  function appealReview(c: Case, actor: string, id: string, pages: ReviewPages, permissions: ReviewCase["permissions"]): AppealReviewPage {
    const d=resolved(c),list=ownAppeals(c),policy=deriveAppealPolicy(d.outcome,list);
    const items=list.map((row):AppealReviewSummary=>({id:row.id,caseId:c.id,decisionId:d.id,ordinal:row.ordinal,
      side:row.side,argument:row.argument,status:row.status,outcome:row.outcome,reasoning:row.reasoning,
      createdAt:new Date(row.createdAt),resolvedAt:row.resolvedAt?new Date(row.resolvedAt):null,
      initialOutcome:policy.initialOutcome,effectiveOutcome:policy.effectiveOutcome,ownInitialDecision:d.reviewerId===actor,
      ...(permissions.identity?{appellant:person(row.appellantId)}:{})}));
    const selected=items.find(row=>row.id===id)??missing("appeal not found in Case");
    return {appeal:selected,appeals:items,caseReview:review(c,actor,pages,permissions,false)};
  }
  function simulatedResult(operation: ComplaintOperation) {
    if (fault?.operation !== operation) return;
    if (fault.outcome === "conflict") conflict("preview conflict");
    if (fault.outcome === "rate-limited") throw new ComplaintRateLimitError(60_000);
    throw new ComplaintStorageUnavailableError("preview complaint storage unavailable");
  }

  // One local inbox row per distinct participant. This is transient UI state,
  // not proof of transactional delivery.
  function previewResultNotice(c: Case, kind: "complaint-decision" | "complaint-appeal-result", at: Date, appealId: string | null = null) {
    for (const recipientId of new Set([content(c.target).authorId,...ownReports(c).map(row=>row.reporterId)])) {
      const id = crypto.randomUUID();
      forum.notifications.set(id,{id,recipientId,actorId:null,kind,
        topicId:null,postId:null,caseId:c.id,createdAt:at,readAt:null,appealId});
    }
  }
  function recordTriage(c:Case,actorId:string,kind:"priority-changed"|"review-started",priorityOverride:number|null=null) {
    events.push({id:crypto.randomUUID(),caseId:c.id,actorId,kind,createdAt:now(),entityId:null,priorityOverride});
  }
  const sameUnit=(left:ComplaintTarget,right:ComplaintTarget)=>left.topicId===right.topicId
    && (left.kind==="post"?right.kind==="post"&&left.postId===right.postId:right.kind==="topic-title");

  function forRequest(authorization: AuthorizationCapability, admit: PreviewAdmission, requestActor: string | null) {
    function guard() {
      if (requestActor === null) throw new AccountMissingError();
      admit(requestActor);
    }
    const repository: ComplaintsRepositoryPort = {
      async readPrioritySettings(){guard();return {version:settings.version,weights:{...settings.weights}};},
      async savePrioritySettings(actor,input){guard();
        admit(actor,"admin.complaints");
        if(settings.version!==input.expectedVersion)conflict("priority settings changed");
        simulatedResult("settings");
        settings={version:settings.version+1,weights:{...input.weights}};
      },
      async readQueue(actor,index){guard();
        const result=page(cases.filter(c=>c.state==="open").map(c=>queueCase(c,actor)).sort((a,b)=>
          b.priority-a.priority||cmp(a.firstReportedAt,b.firstReportedAt)||cmp(a.id,b.id)),index,COMPLAINT_QUEUE_PAGE_SIZE);
        return {cases:result.items,total:result.total,page:index,hasMore:result.hasMore};
      },
      async readTriage(actor,id){guard();return queueCase(findCase(id),actor);},
      async readResolvedHistory(index){guard();
        const result=page(cases.filter(c=>c.state==="resolved").map(c=>{
          const d=resolved(c),r=source(c.target.revisionId);
          return {id:c.id,kind:c.target.kind,text:excerpt(r.originalContent,500),sourceLocale:r.sourceLocale,
            resolvedAt:new Date(d.createdAt),outcome:d.outcome,independentReporterCount:new Set(ownReports(c).map(row=>row.reporterId)).size};
        }).sort((a,b)=>b.resolvedAt.getTime()-a.resolvedAt.getTime()||cmp(b.id,a.id)),index,25);
        return {cases:result.items,total:result.total,page:index,hasMore:result.hasMore};
      },
      async readHistoryTimeline(id,index,identity){guard();return timeline(findCase(id),index,identity);},
      async changePriority(actor,input){guard();
        admit(actor,"admin.complaints");
        const c=findCase(input.caseId);
        if(c.state!=="open"||c.version!==input.expectedVersion)conflict("case changed");
        simulatedResult("priority");
        c.priorityOverride=input.priority as ComplaintPriority|null;
        c.version++;
        recordTriage(c,actor,"priority-changed",c.priorityOverride);
      },
      async activity(actor,id,active){guard();
        admit(actor,"admin.complaints");
        const c=findCase(id);
        if(c.state!=="open")return missing("open case not found");
        simulatedResult("activity");
        const key=JSON.stringify([id,actor]);
        const previous=activity.get(key),at=clock();
        if(active&&(!previous||previous.expiresAt<=at))recordTriage(c,actor,"review-started");
        // The live reader ignores expired rows; Owner monitoring still counts them.
        const expiresAt=new Date(at.getTime()+(active?COMPLAINT_ACTIVITY_SECONDS*1000:0));
        activity.set(key,{caseId:id,reviewerId:actor,expiresAt});
      },
      async submit(actor,input){guard();
        admit(actor,"complaints.submit");
        const current=content(input.target);
        // The source reference must describe this content; the fixture never
        // silently substitutes another revision for the one the UI reported.
        if(current.revisionId!==input.target.revisionId)conflict("reported revision changed");
        const unit=cases.filter(row=>sameUnit(row.target,input.target));
        const exact=unit.filter(row=>row.target.revisionId===input.target.revisionId);
        const duplicate=reports.find(row=>row.reporterId===actor&&exact.some(c=>c.id===row.caseId));
        if(duplicate){
          if(duplicate.reason!==input.reason||duplicate.explanation!==input.explanation)conflict("report already submitted");
          return {complaintId:duplicate.id,caseId:duplicate.caseId};
        }
        simulatedResult("submit");
        const at=now(),id=crypto.randomUUID();
        let c=exact.find(row=>row.state==="open");
        if(c)c.version++;
        else{
          const previous=exact.filter(row=>row.state==="resolved").sort((a,b)=>
            resolved(b).createdAt.getTime()-resolved(a).createdAt.getTime()||ascending(b,a))[0]
            ?? unit.sort((a,b)=>ascending(b,a))[0];
          const caseId=crypto.randomUUID();
          c={id:caseId,target:{...input.target},targetId:exact[0]?.targetId??"preview-target:"+caseId,
            previousCaseId:previous?.id??null,createdAt:at,state:"open",version:1,initialDecisionId:null,priorityOverride:null};
          cases.push(c);
          if(!evidence.has(c.targetId))evidence.set(c.targetId,current.post?forum.attachments.publishedAttachments(current.post.id):[]);
        }
        reports.push({id,caseId:c.id,reporterId:actor,reason:input.reason,explanation:input.explanation,createdAt:at});
        return {complaintId:id,caseId:c.id};
      },
      async addNote(actor,input){guard();
        admit(actor,"admin.complaints");
        const c=findCase(input.caseId);
        simulatedResult("note");
        const id=crypto.randomUUID();
        notes.push({id,caseId:c.id,authorId:actor,body:input.body,createdAt:now()});
        c.version++;
        return id;
      },
      async decide(actor,input){guard();
        admit(actor,"admin.complaints");
        const c=findCase(input.caseId);
        if(c.state!=="open"||c.version!==input.expectedVersion)return conflict("case changed");
        simulatedResult("decision");
        const id=crypto.randomUUID(),at=now();
        decisions.push({id,caseId:c.id,reviewerId:actor,outcome:input.outcome,reasoning:input.reasoning,createdAt:at});
        c.initialDecisionId=id;c.state="resolved";c.version++;
        previewResultNotice(c,"complaint-decision",at);
        return id;
      },
      async appeal(actor,input){guard();
        const c=findCase(input.caseId);
        // Keep cases outside the actor's own result concealed in preview.
        const {affectedAuthor,reporter}=participantMembership(c,actor);
        if(!affectedAuthor&&!reporter)return missing("result not found");
        if(c.state!=="resolved"||c.initialDecisionId!==input.decisionId)return conflict("decision changed");
        const d=decision(c);
        if(!d)return conflict("initial decision unavailable");
        const policy=deriveAppealPolicy(d.outcome,ownAppeals(c).filter(row=>row.decisionId===d.id));
        if(policy.pending||policy.remaining===0)return conflict("appeal not eligible");
        if(!(policy.eligibleSide==="author"?affectedAuthor:reporter))
          throw new ComplaintForbiddenError("not a participant in this direction");
        simulatedResult("appeal");
        const id=crypto.randomUUID();
        appeals.push({id,caseId:c.id,decisionId:d.id,appellantId:actor,side:policy.eligibleSide,
          ordinal:policy.used+1,argument:input.argument,status:"pending",outcome:null,createdAt:now(),
          reasoning:null,resolvedAt:null,reviewerId:null});
        return id;
      },
      async resolveAppeal(actor,input){guard();
        admit(actor,"admin.complaints");
        const c=findCase(input.caseId);
        if(c.state!=="resolved"||!c.initialDecisionId)return conflict("case not resolved");
        const index=appeals.findIndex(row=>row.id===input.appealId&&row.caseId===c.id
          &&row.decisionId===c.initialDecisionId&&row.status==="pending");
        if(index<0)return conflict("appeal is not the expected pending appeal");
        const a=appeals[index]!;
        simulatedResult("resolve");
        const at=now();
        appeals[index]={...a,status:"resolved",outcome:input.outcome,reasoning:input.reasoning,resolvedAt:at,reviewerId:actor};
        previewResultNotice(c,"complaint-appeal-result",at,a.id);
        return a.id;
      },
      async readOwnResult(actor,id){guard();return participant(findCase(id),actor);},
      async readReview(actor,id,pages,permissions,help){guard();return review(findCase(id),actor,pages,permissions,help);},
      async readReviewContext(id,postId){guard();return context(findCase(id),postId);},
      async readReviewEvidence(id,attachmentId){guard();return evidenceObject(findCase(id),attachmentId);},
      async readAppealQueue(actor,index):Promise<PendingAppealsPage>{guard();
        const result=page(appeals.filter(row=>row.status==="pending").map(row=>{
          const c=findCase(row.caseId),d=resolved(c),r=source(c.target.revisionId),p=deriveAppealPolicy(d.outcome,ownAppeals(c));
          return {id:row.id,caseId:c.id,ordinal:row.ordinal,createdAt:new Date(row.createdAt),kind:c.target.kind,
            excerpt:excerpt(r.originalContent,500),sourceLocale:r.sourceLocale,initialOutcome:p.initialOutcome,
            effectiveOutcome:p.effectiveOutcome,ownInitialDecision:d.reviewerId===actor};
        }).sort((a,b)=>Number(a.ownInitialDecision)-Number(b.ownInitialDecision)||ascending(a,b)),index,25);
        return {appeals:result.items,total:result.total,page:index,hasMore:result.hasMore};
      },
      async readAppealCaseForReviewer(actor,id,appealId,identity,pages,permissions){guard();
        return appealReview(findCase(id),actor,appealId,pages,{...permissions,identity});
      },
      // Legacy application service read, not a separate route or persisted view.
      async readCase(id,identity,pages){guard();
        const c=findCase(id),current=content(c.target),d=decision(c);
        const slice=<T>(rows:T[],index:number,size:number)=>{const p=page(rows,index,size);return {items:p.items,hasMore:p.hasMore};};
        return {id:c.id,targetId:c.targetId,state:c.state,version:c.version,initialDecisionId:c.initialDecisionId,
          previousCaseId:c.previousCaseId,priorityOverride:c.priorityOverride,kind:c.target.kind,topicId:c.target.topicId,
          postId:current.post?.id??null,reportedContent:source(c.target.revisionId).originalContent,
          currentContent:source(current.revisionId).originalContent,affectedAuthorId:current.authorId,
          reports:slice(ownReports(c).map(row=>({id:row.id,reason:row.reason,explanation:row.explanation,createdAt:new Date(row.createdAt),
            ...(identity?{reporter:person(row.reporterId)}:{})})),pages.reports,50),
          notes:slice(ownNotes(c).map(row=>({id:row.id,body:row.body,authorId:row.authorId,createdAt:new Date(row.createdAt)})),pages.notes,50),
          events:slice(ownEvents(c).map(row=>({id:row.id,kind:row.kind,createdAt:new Date(row.createdAt)})),pages.events,50),
          appeals:ownAppeals(c).map(row=>({id:row.id,decisionId:row.decisionId,side:row.side,argument:row.argument,ordinal:row.ordinal,
            status:row.status,outcome:row.outcome,reasoning:row.reasoning,createdAt:new Date(row.createdAt),resolvedAt:row.resolvedAt?new Date(row.resolvedAt):null,
            ...(identity?{appellant:person(row.appellantId)}:{})})),
          decision:d?{id:d.id,outcome:d.outcome,reasoning:d.reasoning,createdAt:new Date(d.createdAt)}:null,
          independentReporterCount:new Set(ownReports(c).map(row=>row.reporterId)).size,
          evidence:slice((evidence.get(c.targetId)??[]).map(({id,fileName,byteSize,detectedType})=>({id,fileName,byteSize,detectedType})),0,100)};
      },
    };
    const service=new ComplaintsService(repository,authorization);
    async function run<T>(actor:string,operation:()=>Promise<T>):Promise<T>{admit(actor);return operation();}
    const submission: ComplaintSubmission = {async submit(actor,input){await run(actor,()=>service.submit(actor,input));}};
    const queue: ComplaintQueue = {
      readPrioritySettings:actor=>run(actor,()=>service.readPrioritySettings(actor)),
      savePrioritySettings:(actor,input)=>run(actor,()=>service.savePrioritySettings(actor,input)),
      readQueue:(actor,index)=>run(actor,()=>service.readQueue(actor,index)),
      readTriage:(actor,id)=>run(actor,()=>service.readTriage(actor,id)),
      readResolvedHistory:(actor,index)=>run(actor,()=>service.readResolvedHistory(actor,index)),
      readHistoryTimeline:(actor,id,index)=>run(actor,()=>service.readHistoryTimeline(actor,id,index)),
      changePriority:(actor,input)=>run(actor,()=>service.changePriority(actor,input)),
      activity:(actor,id,active)=>run(actor,()=>service.activity(actor,id,active)),
    };
    const reviewCapability: ComplaintReview = {
      read:(actor,id,pages)=>run(actor,()=>service.readReview(actor,id,pages)),
      context:(actor,id,postId)=>run(actor,()=>service.readReviewContext(actor,id,postId)),
      evidence:(actor,id,attachmentId)=>run(actor,()=>service.readReviewEvidence(actor,id,attachmentId)),
      ownResult:(actor,id)=>run(actor,()=>service.readOwnResult(actor,id)),
      addNote:(actor,input)=>run(actor,()=>service.addNote(actor,input)),
      decide:(actor,input)=>run(actor,()=>service.decide(actor,input)),
    };
    const appealCapability: ComplaintAppeal = {
      ownResult:(actor,id)=>run(actor,()=>service.readOwnResult(actor,id)),
      submit:(actor,input)=>run(actor,()=>service.appeal(actor,input)),
      pendingQueue:(actor,index)=>run(actor,()=>service.readAppealQueue(actor,index)),
      review:(actor,id,appealId,pages)=>run(actor,()=>service.readAppealCaseForReviewer(actor,id,appealId,pages)),
      resolve:(actor,input)=>run(actor,()=>service.resolveAppeal(actor,input)),
      context:(actor,id,appealId,postId)=>run(actor,()=>service.readAppealContext(actor,id,appealId,postId)),
      evidence:(actor,id,appealId,attachmentId)=>run(actor,()=>service.readAppealEvidence(actor,id,appealId,attachmentId)),
    };
    return {submission,queue,review:reviewCapability,appeal:appealCapability};
  }
  const monitoring = () => ({
    cases, reports, notes, decisions, appeals, activity: [...activity.values()], settings,
    priorities, events: cases.flatMap(ownEvents), evidence: [...evidence.values()].flat(),
  });
  return {forRequest, isParticipant, monitoring};
}
