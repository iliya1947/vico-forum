import { describe, expect, it } from "vitest";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { action as authAction } from "../../routes/auth-api";
import { action as submitComplaint } from "../../routes/complaint-submit";
import { loader as attention } from "../../routes/attention";
import { loader as triage, action as priority } from "../../routes/complaint-triage";
import { loader as prioritySettings, action as saveSettings } from "../../routes/complaint-priority-settings";
import { action as activity } from "../../routes/complaint-activity";
import { loader as review, action as reviewAction } from "../../routes/complaint-review";
import { loader as reviewContext } from "../../routes/complaint-review-context";
import { loader as reviewEvidence } from "../../routes/complaint-review-evidence";
import { loader as history } from "../../routes/complaint-history";
import { loader as result, action as appeal } from "../../routes/complaint-result";
import { loader as appealReview, action as resolveAppeal } from "../../routes/complaint-appeal-review";
import { loader as appealContext } from "../../routes/complaint-appeal-context";
import { loader as appealEvidence } from "../../routes/complaint-appeal-evidence";
import { loader as notifications, action as openNotification } from "../../routes/notifications";
import { action as upload } from "../../routes/attachment-upload";
import { loader as download } from "../../routes/attachment-download";
import { action as issueMeasure } from "../../routes/admin-measures";
import { loader as adminHistory } from "../../routes/admin-history";
import { sectionAction, topicAction } from "../../forum/actions.server";
import { forumReaderForRequest } from "../../forum/request-context";
import { complaintSubmissionContext } from "../../complaints/request-context";
import { complaintQueueContext } from "../../complaints/queue-context";
import { complaintReviewContext } from "../../complaints/review-context";
import { complaintAppealContext } from "../../complaints/appeal-context";
import { DEFAULT_COMPLAINT_REASON_PRIORITY } from "../../complaints/queue-contract";
import { AccountMissingError } from "../../../db/account-state-errors";
import { P0_TOPIC_ID } from "../p0/fixture";

const origin = "https://vico.test";
const locale = "en";
type TestParams = { locale?: string; topicId?: string; sectionId?: string; postId?: string; caseId?: string; appealId?: string; attachmentId?: string };
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
function setup(actor: PreviewActor, base = seed()) {
  const flow = createP2AuthSessionFlow(base,actor);
  const context = async (request = new Request(origin + "/en")) => (await flow.createRequestContext(request)).context;
  async function get(path: string, params: TestParams = {}) {
    const request = new Request(origin + path);
    return {request,url:new URL(request.url),params:{locale,...params},context:await context(request)};
  }
  async function post(path: string, fields: Record<string,string>, params: TestParams = {}, from = origin) {
    const request = new Request(origin + path,{method:"POST",headers:{Origin:from},body:new URLSearchParams(fields)});
    return {request,params:{locale,...params},context:await context(request)};
  }
  async function auth(path: string, body: object = {}) {
    const request = new Request(origin + "/api/auth/" + path,{method:"POST",
      headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
    return authAction({request,context:await context(request)});
  }
  async function switchTo(id: string) {
    const user=base.users.find(row=>row.identity.id===id)!;
    expect((await auth("sign-out")).status).toBe(200);
    expect((await auth("sign-in/email",{email:user.identity.email,password:user.credentialPassword})).status).toBe(200);
  }
  const queue = async (group: "group1"|"group2"|"group3", index=0) =>
    attention(await get("/en/attention?mode=complaints&group="+group+"&page="+index));
  return {base,context,get,post,auth,switchTo,queue};
}

describe("P2 B12 original Complaint routes over one controller", () => {
  it("runs submission through triage, review, retained evidence, initial decision and participant appeals", async () => {
    const base=seed(),member=base.actorIds.member,moderator=base.actorIds.moderator;
    const f=setup("member",{...base,overrides:[...base.overrides,
      {userId:moderator,permission:"forum.complaint.priority.manage",effect:"allow"}]});
    const before=JSON.stringify(f.base),operation=crypto.randomUUID(),asset=crypto.randomUUID();
    const payload="Retained complaint evidence";
    const request=new Request(origin+"/api/attachments",{method:"POST",headers:{
      Origin:origin,"Content-Type":"text/plain","X-Vico-Editor-Context":encodeURIComponent("section:sample-section:new"),
      "X-Vico-Operation-Id":operation,"X-Vico-Attachment-Id":asset,
      "X-Vico-Attachment-Name":"evidence.txt","X-Vico-Attachment-Size":String(new TextEncoder().encode(payload).length),
    },body:payload});
    expect((await upload({request,context:await f.context(request)})).status).toBe(201);
    const publication=await sectionAction(await f.post("/en/sections/sample-section",{title:"Complaint lifecycle",
      body:"Original complaint source",tags:"",editorActorId:member,editorOperationId:operation,editorAttachmentIds:JSON.stringify([asset])},{sectionId:"sample-section"}));
    if(!(publication instanceof Response)||publication.status!==302)throw new Error("topic publication failed");
    const topicId=new URL(publication.headers.get("Location")!,origin).pathname.split("/").at(-1)!;
    const topic=await forumReaderForRequest(await f.context()).readTopicPage(topicId);
    const post=topic?.posts[0];
    if(!post||post.kind==="hidden")throw new Error("published source missing");
    const postId=post.id,revisionId=post.body.id;
    await f.switchTo(moderator);
    const fields={kind:"post",postId,revisionId,reason:"spam",explanation:"Review original source",operationId:crypto.randomUUID()};
    const report=(input:Record<string,string>,from=origin)=>f.post("/en/topics/"+topicId+"/complaints",input,{topicId},from).then(submitComplaint);
    expect(await report(fields)).toMatchObject({data:{ok:true,operationId:fields.operationId}});
    expect(await report(fields)).toMatchObject({data:{ok:true}});
    expect(await report({...fields,operationId:crypto.randomUUID()})).toMatchObject({data:{ok:true}});
    expect(await report({...fields,operationId:crypto.randomUUID(),reason:"other"})).toMatchObject({init:{status:409}});
    expect(await report({...fields,operationId:crypto.randomUUID()},"https://foreign.invalid")).toMatchObject({init:{status:403}});
    const row=(await f.queue("group1")).complaintQueue?.cases.find(item=>item.topicId===topicId);
    if(!row)throw new Error("new complaint case missing from Attention");
    expect(row).toMatchObject({version:1,reportCount:1,priority:1,excerpt:"Original complaint source"});
    const caseId=row.id,params={caseId};
    const casePath="/en/attention/complaints/"+caseId;
    const readReview=async()=> (await review(await f.get(casePath+"/review",params))).data.item;
    const initial=await readReview();
    expect(initial.reported.revisionId).toBe(revisionId);
    expect(Date.parse(initial.reports.items[0]!.createdAt)).toBeGreaterThanOrEqual(Date.parse(initial.reported.createdAt));
    expect(initial.reports.items[0]).not.toHaveProperty("reporter");
    expect(initial.evidence.items).toEqual([{id:asset,fileName:"evidence.txt",byteSize:payload.length,detectedType:"text"}]);
    expect((await triage(await f.get(casePath,params))).item.version).toBe(1);
    const weights={...DEFAULT_COMPLAINT_REASON_PRIORITY,spam:3};
    const savedFields={expectedVersion:"1",...Object.fromEntries(Object.entries(weights).map(([key,value])=>[key,String(value)]))};
    expect((await prioritySettings(await f.get("/en/attention/complaints/settings"))).data.settings.version).toBe(1);
    expect(await saveSettings(await f.post("/en/attention/complaints/settings",savedFields))).toMatchObject({data:{ok:true}});
    expect(await saveSettings(await f.post("/en/attention/complaints/settings",savedFields))).toMatchObject({init:{status:409}});
    expect((await readReview()).automaticPriority).toBe(3);
    const priorityFields={expectedVersion:"1",priority:"2",operationId:crypto.randomUUID()};
    expect(await priority(await f.post(casePath,priorityFields,params))).toMatchObject({data:{ok:true}});
    expect(await priority(await f.post(casePath,priorityFields,params))).toMatchObject({data:{ok:true}});
    expect(await priority(await f.post(casePath,{...priorityFields,priority:"1"},params))).toMatchObject({init:{status:409}});
    expect((await readReview()).priority).toBe(2);
    expect((await activity(await f.post(casePath+"/activity",{active:"true"},params))).status).toBe(204);
    expect((await activity(await f.post(casePath+"/activity",{active:"true"},params))).status).toBe(204);
    const stale=await f.context();
    await f.switchTo(member);
    await expect(stale.get(complaintReviewContext).read(moderator,caseId,{reports:0,notes:0,context:0,evidence:0})).rejects.toBeInstanceOf(AccountMissingError);
    await expect(review(await f.get(casePath+"/review",params))).rejects.toMatchObject({status:403});
    await expect(result(await f.get("/en/complaints/"+caseId+"/result",params))).rejects.toMatchObject({status:404});
    const edit=await topicAction(await f.post("/en/topics/"+topicId,{intent:"editPost",postId,expectedRevisionId:revisionId,
      body:"Edited current source",editorActorId:member,editorOperationId:crypto.randomUUID(),editorAttachmentIds:"[]",
      editorRetainedAttachmentIds:"[]"},{topicId}));
    expect(edit).toMatchObject({status:302});
    expect((await download(await f.get("/api/attachments/file/"+asset+"?post="+postId,{attachmentId:asset}))).status).toBe(404);
    await f.switchTo(moderator);
    expect(await report(fields)).toMatchObject({data:{ok:true}});
    expect(await report({...fields,operationId:crypto.randomUUID()})).toMatchObject({init:{status:409}});
    const changed=await readReview();
    expect(changed.reported.originalContent).toBe("Original complaint source");
    expect(changed.current.originalContent).toBe("Edited current source");
    expect((await reviewContext(await f.get(casePath+"/context/"+postId,{...params,postId}))).data.source.originalContent).toBe("Edited current source");
    await expect(reviewContext(await f.get(casePath+"/context/p0-first-post",{...params,postId:"p0-first-post"}))).rejects.toMatchObject({status:404});
    const file=await reviewEvidence(await f.get(casePath+"/evidence/"+asset,{...params,attachmentId:asset}));
    expect(file.status).toBe(200);
    expect(file.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(await file.text()).toBe(payload);
    await expect(reviewEvidence(await f.get(casePath+"/evidence/"+f.base.attachments[0]!.id,{...params,attachmentId:f.base.attachments[0]!.id}))).rejects.toMatchObject({status:404});
    const noteFields={intent:"note",operationId:crypto.randomUUID(),body:"Private reviewer note"};
    expect(await reviewAction(await f.post(casePath+"/review",noteFields,params))).toMatchObject({data:{ok:true}});
    expect(await reviewAction(await f.post(casePath+"/review",noteFields,params))).toMatchObject({data:{ok:true}});
    const reviewed=await readReview();
    expect(reviewed.notes.total).toBe(1);
    expect(reviewed.version).toBe(3);
    const decisionFields={intent:"decision",operationId:crypto.randomUUID(),expectedVersion:String(reviewed.version),
      outcome:"confirmed",reasoning:"Public reasoning"};
    expect(await reviewAction(await f.post(casePath+"/review",{...decisionFields,expectedVersion:"2"},params))).toMatchObject({init:{status:409}});
    expect(await reviewAction(await f.post(casePath+"/review",decisionFields,params))).toMatchObject({data:{ok:true}});
    expect(await reviewAction(await f.post(casePath+"/review",decisionFields,params))).toMatchObject({data:{ok:true}});
    expect((await f.queue("group1")).complaintQueue?.cases.some(item=>item.id===caseId)).toBe(false);
    expect((await f.queue("group3")).complaintHistory?.cases.find(item=>item.id===caseId)).toMatchObject({outcome:"confirmed"});
    const timeline=(await history(await f.get(casePath+"/history",params))).timeline;
    expect(timeline.events.map(item=>item.kind)).toEqual(["submitted","priority-changed","review-started","noted","decided"]);
    expect(timeline.events[0]?.reporterId).toBeNull();
    expect(timeline.events[0]?.moderatorName).toBeNull();
    await f.switchTo(member);
    const resultPath="/en/complaints/"+caseId+"/result";
    const own=(await result(await f.get(resultPath,params))).result;
    expect(own).toMatchObject({outcome:"confirmed",canAppeal:true,affectedAuthor:true,reporter:false});
    expect(own).not.toHaveProperty("notes");
    const inbox=await notifications(await f.get("/en/notifications"));
    const notices=inbox.notifications.filter(item=>item.caseId===caseId&&item.kind==="complaint-decision");
    expect(notices).toHaveLength(1);
    const opened=await openNotification(await f.post("/en/notifications",{intent:"open",notificationId:notices[0]!.id}));
    if(!(opened instanceof Response))throw new Error("notification redirect missing");
    expect(opened.headers.get("Location")).toBe(resultPath);
    const appealFields={intent:"appeal",decisionId:own.decisionId,operationId:crypto.randomUUID(),argument:"Participant argument"};
    expect(await appeal(await f.post(resultPath,appealFields,params))).toMatchObject({ok:true});
    expect(await appeal(await f.post(resultPath,appealFields,params))).toMatchObject({ok:true});
    expect(await appeal(await f.post(resultPath,{...appealFields,operationId:crypto.randomUUID()},params))).toMatchObject({init:{status:409}});
    const appealId=(await result(await f.get(resultPath,params))).result.appeals[0]!.id;
    await f.switchTo(moderator);
    expect((await f.queue("group2")).complaintAppeals?.appeals.find(item=>item.id===appealId)).toMatchObject({caseId,ownInitialDecision:true});
    const appealParams={caseId,appealId},appealPath=casePath+"/appeals/"+appealId;
    const appealPage=(await appealReview(await f.get(appealPath,appealParams))).data.result;
    expect(appealPage.appeal).toMatchObject({argument:"Participant argument",status:"pending"});
    expect(appealPage.appeal).not.toHaveProperty("appellant");
    expect((await appealContext(await f.get(appealPath+"/context/"+postId,{...appealParams,postId}))).data.source.originalContent).toBe("Edited current source");
    expect(await (await appealEvidence(await f.get(appealPath+"/evidence/"+asset,{...appealParams,attachmentId:asset}))).text()).toBe(payload);
    await expect(appealContext(await f.get(casePath+"/appeals/foreign-appeal/context/"+postId,{...appealParams,appealId:"foreign-appeal",postId}))).rejects.toMatchObject({status:404});
    const resolveFields={intent:"resolve",operationId:crypto.randomUUID(),outcome:"overturned",reasoning:"Appeal accepted"};
    expect(await resolveAppeal(await f.post(appealPath,resolveFields,appealParams))).toMatchObject({data:{ok:true}});
    expect(await resolveAppeal(await f.post(appealPath,resolveFields,appealParams))).toMatchObject({data:{ok:true}});
    expect((await f.queue("group2")).complaintAppeals?.appeals.some(item=>item.id===appealId)).toBe(false);
    expect((await result(await f.get(resultPath,params))).result).toMatchObject({initialOutcome:"confirmed",effectiveOutcome:"not-confirmed",
      reporter:true,canAppeal:true,appeals:[{id:appealId,ownArgument:null,outcome:"overturned"}]});
    await f.switchTo(member);
    const final=(await result(await f.get(resultPath,params))).result;
    expect(final).toMatchObject({initialOutcome:"confirmed",effectiveOutcome:"not-confirmed",canAppeal:false,
      appeals:[{id:appealId,ownArgument:"Participant argument",outcome:"overturned"}]});
    expect((await notifications(await f.get("/en/notifications"))).notifications.filter(item=>item.kind==="complaint-appeal-result"&&item.caseId===caseId))
      .toEqual([expect.objectContaining({appealId,actorName:null,topicId:null,postId:null})]);
    expect(JSON.stringify(f.base)).toBe(before);
    const reset=setup("moderator",f.base);
    expect((await reset.queue("group1")).complaintQueue?.cases.some(item=>item.id===caseId)).toBe(false);
    await expect(review(await reset.get(casePath+"/review",params))).rejects.toMatchObject({status:404});
  });

  it("groups independent reporters and links a same-revision successor without moving prior receipts",async()=>{
    const f=setup("moderator"),member=f.base.actorIds.member,moderator=f.base.actorIds.moderator;
    const topicId="preview-review-topic",caseId="preview-case-open";
    const fields={kind:"topic-title",revisionId:"review-title-revision",reason:"spam",explanation:"Additional report",operationId:crypto.randomUUID()};
    const submit=(input:Record<string,string>)=>f.post("/en/topics/"+topicId+"/complaints",input,{topicId}).then(submitComplaint);
    expect(await submit(fields)).toMatchObject({data:{ok:true}});
    const casePath="/en/attention/complaints/"+caseId;
    const initial=(await review(await f.get(casePath+"/review",{caseId}))).data.item;
    expect(initial).toMatchObject({id:caseId,version:2,independentReporterCount:2});
    expect(await reviewAction(await f.post(casePath+"/review",{intent:"decision",operationId:crypto.randomUUID(),
      expectedVersion:"2",outcome:"not-confirmed",reasoning:"Initial review complete"},{caseId}))).toMatchObject({data:{ok:true}});
    await f.switchTo(member);
    expect(await submit({...fields,operationId:crypto.randomUUID()})).toMatchObject({data:{ok:true}});
    await f.switchTo(moderator);
    const successor=(await f.queue("group1")).complaintQueue?.cases.find(row=>row.topicId===topicId);
    if(!successor)throw new Error("successor case missing");
    expect(successor.id).not.toBe(caseId);
    const successorPath="/en/attention/complaints/"+successor.id+"/review";
    expect((await review(await f.get(successorPath,{caseId:successor.id}))).data.item).toMatchObject({
      previousCaseId:caseId,targetId:initial.targetId,version:1,independentReporterCount:1});
    expect(await submit({...fields,operationId:crypto.randomUUID()})).toMatchObject({data:{ok:true}});
    expect((await review(await f.get(successorPath,{caseId:successor.id}))).data.item.reports.total).toBe(1);
    const resultPath="/en/complaints/"+caseId+"/result",own=(await result(await f.get(resultPath,{caseId}))).result;
    expect(own).toMatchObject({reporter:true,eligibleSide:"reporter",canAppeal:true});
    for(let ordinal=1;ordinal<=3;ordinal++){
      const submitted=await appeal(await f.post(resultPath,{intent:"appeal",decisionId:own.decisionId,
        operationId:crypto.randomUUID(),argument:"Appeal "+ordinal},{caseId}));
      expect(submitted).toMatchObject({ok:true});
      const a=(await result(await f.get(resultPath,{caseId}))).result.appeals.at(-1)!;
      expect(a.ordinal).toBe(ordinal);
      expect(await resolveAppeal(await f.post(casePath+"/appeals/"+a.id,{intent:"resolve",operationId:crypto.randomUUID(),
        outcome:"upheld",reasoning:"Original decision upheld"},{caseId,appealId:a.id}))).toMatchObject({data:{ok:true}});
    }
    expect((await result(await f.get(resultPath,{caseId}))).result).toMatchObject({used:3,remaining:0,pending:false,canAppeal:false});
    expect(await appeal(await f.post(resultPath,{intent:"appeal",decisionId:own.decisionId,
      operationId:crypto.randomUUID(),argument:"Fourth attempt"},{caseId}))).toMatchObject({init:{status:409}});
  });

  it("allows appeal-only reviewers without granting ordinary Case review",async()=>{
    const base=seed(),member=base.actorIds.member;
    const f=setup("member",{...base,overrides:[...base.overrides,
      {userId:member,permission:"forum.complaint.appeal.review",effect:"allow"}]});
    const caseId="preview-case-resolved",appealId="preview-case-appeal",casePath="/en/attention/complaints/"+caseId;
    expect((await f.queue("group2")).complaintAppeals?.appeals.map(row=>row.id)).toContain(appealId);
    await expect(f.queue("group1")).rejects.toMatchObject({status:403});
    await expect(review(await f.get(casePath+"/review",{caseId}))).rejects.toMatchObject({status:403});
    const path=casePath+"/appeals/"+appealId;
    expect((await appealReview(await f.get(path,{caseId,appealId}))).data.result.appeal).not.toHaveProperty("appellant");
    expect((await appealEvidence(await f.get(path+"/evidence/"+base.attachments[0]!.id,{caseId,appealId,attachmentId:base.attachments[0]!.id}))).status).toBe(200);
  });

  it("uses independent reviewer identity, membership and pagination boundaries",async()=>{
    const f=setup("owner");
    const id="preview-case-resolved",params={caseId:id},casePath="/en/attention/complaints/"+id;
    const before=(await adminHistory(await f.get("/en/admin/history"))).data.page.events;
    const original=(await review(await f.get(casePath+"/review",params))).data.item;
    expect(original.reports.items[0]?.reporter?.id).toBe(f.base.actorIds.member);
    expect(original.evidence.items[0]?.id).toBe(f.base.attachments[0]!.id);
    const empty=(await review(await f.get(casePath+"/review?reports=10&notes=10&evidence=10&context=10",params))).data.item;
    expect(empty.reports).toMatchObject({items:[],total:1,page:10,hasMore:false});
    expect(empty.evidence).toMatchObject({items:[],total:1,page:10,hasMore:false});
    expect((await f.queue("group3",10)).complaintHistory).toMatchObject({cases:[],total:1,page:10,hasMore:false});
    const pending=(await appealReview(await f.get(casePath+"/appeals/preview-case-appeal",{...params,appealId:"preview-case-appeal"}))).data.result;
    expect(pending.appeal.appellant?.id).toBe(f.base.topics.find(row=>row.id===P0_TOPIC_ID)!.authorId);
    expect(await reviewAction(await f.post(casePath+"/review",{intent:"note",operationId:crypto.randomUUID(),body:"After decision"},params))).toMatchObject({data:{ok:true}});
    expect((await adminHistory(await f.get("/en/admin/history"))).data.page.events).toEqual(before);
    await expect(result(await f.get("/en/complaints/"+id+"/result",params))).rejects.toMatchObject({status:404});
  });

  it("honors current Measures without blocking duplicate submission or independent participant rights",async()=>{
    const f=setup("owner"),member=f.base.actorIds.member,moderator=f.base.actorIds.moderator;
    const measures=await issueMeasure(await f.post("/en/admin/measures",{intent:"create",measureId:crypto.randomUUID(),targetId:member,
      reason:"Limit new reports",expiresAt:"",restriction:"complaints.submit"}));
    expect(measures).toMatchObject({status:302});
    expect(await issueMeasure(await f.post("/en/admin/measures",{intent:"create",measureId:crypto.randomUUID(),targetId:moderator,
      reason:"Limit complaints review",expiresAt:"",restriction:"admin.complaints"}))).toMatchObject({status:302});
    await f.switchTo(member);
    const duplicate={kind:"post",postId:"p0-first-post",revisionId:"p0-post-body-revision",reason:"spam",
      explanation:"Synthetic report evidence",operationId:crypto.randomUUID()};
    expect(await submitComplaint(await f.post("/en/topics/"+P0_TOPIC_ID+"/complaints",duplicate,{topicId:P0_TOPIC_ID}))).toMatchObject({data:{ok:true}});
    const fresh={kind:"topic-title",revisionId:"p0-topic-title-revision",reason:"spam",explanation:"",operationId:crypto.randomUUID()};
    expect(await submitComplaint(await f.post("/en/topics/"+P0_TOPIC_ID+"/complaints",fresh,{topicId:P0_TOPIC_ID}))).toMatchObject({init:{status:403}});
    expect((await result(await f.get("/en/complaints/preview-case-resolved/result",{caseId:"preview-case-resolved"}))).result.reporter).toBe(true);
    await f.switchTo(moderator);
    await expect(f.queue("group1")).rejects.toMatchObject({status:403});
    await expect(f.queue("group2")).rejects.toMatchObject({status:403});
    await expect(review(await f.get("/en/attention/complaints/preview-case-open/review",{caseId:"preview-case-open"}))).rejects.toMatchObject({status:403});
  });

  it("rejects unauthenticated and forged actors on all four capabilities",async()=>{
    for(const actor of ["guest","inactive"] as const){
      const f=setup(actor),ctx=await f.context(),forged=f.base.actorIds.moderator;
      expect(await submitComplaint(await f.post("/en/topics/"+P0_TOPIC_ID+"/complaints",{kind:"topic-title",
        revisionId:"p0-topic-title-revision",reason:"spam",operationId:crypto.randomUUID()},{topicId:P0_TOPIC_ID}))).toMatchObject({init:{status:401}});
      await expect(f.queue("group1")).rejects.toMatchObject({status:401});
      await expect(result(await f.get("/en/complaints/preview-case-resolved/result",{caseId:"preview-case-resolved"}))).rejects.toMatchObject({status:401});
      await expect(ctx.get(complaintSubmissionContext).submit(forged,{target:{kind:"topic-title",topicId:P0_TOPIC_ID,revisionId:"p0-topic-title-revision"},
        reason:"spam",explanation:null,operationId:crypto.randomUUID()})).rejects.toBeInstanceOf(AccountMissingError);
      await expect(ctx.get(complaintQueueContext).readQueue(forged,0)).rejects.toBeInstanceOf(AccountMissingError);
      await expect(ctx.get(complaintReviewContext).read(forged,"preview-case-open",{reports:0,notes:0,evidence:0,context:0})).rejects.toBeInstanceOf(AccountMissingError);
      await expect(ctx.get(complaintAppealContext).pendingQueue(forged,0)).rejects.toBeInstanceOf(AccountMissingError);
    }
  });
});
