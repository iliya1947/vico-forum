import { expect, it } from "vitest";
import { loader as home } from "../../routes/home";
import { action as upload } from "../../routes/attachment-upload";
import { loader as download } from "../../routes/attachment-download";
import { forumReaderContext } from "../../forum/request-context";
import { forumAttachmentStoreContext, privateAttachmentBucketContext } from "../../forum/attachment-request-context";
import { P0_ATTACHMENT_ID } from "../p0/attachment-fixture";
import { P0_TOPIC_ID } from "../p0/fixture";
import { createP2RawBaseline } from "./raw-baseline";
import { userMeasureContext } from "../../measures/request-context";
import { loader as ownList } from "../../routes/account-measures";
import { loader as ownDetail } from "../../routes/account-measure";
import { createP2AuthSessionFlow } from "./session-context";
const origin="https://vico.test";
const seed=()=>createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
const operation="11111111-1111-4111-8111-111111111111";
const asset="22222222-2222-4222-8222-222222222222";
const contextKey="topic:"+P0_TOPIC_ID+":reply";
const uploadRequest=(signal?:AbortSignal)=>new Request(origin+"/api/attachments",{
  method:"POST",signal,headers:{Origin:origin,"Content-Type":"text/plain",
    "X-Vico-Editor-Context":encodeURIComponent(contextKey),"X-Vico-Operation-Id":operation,
    "X-Vico-Attachment-Id":asset,"X-Vico-Attachment-Name":"notes.txt","X-Vico-Attachment-Size":"5"},body:"hello",
});
it("projects empty content through the real home loader without mutating the seed",async()=>{
  const base=seed(),before=JSON.stringify(base);
  const flow=createP2AuthSessionFlow(base,"owner","existing",undefined,"baseline",{empty:true});
  const request=new Request(origin+"/en");
  await flow.runRequest(request,async({context})=>{
    const result=await home({params:{locale:"en"},context});
    expect(result.data.categories).toHaveLength(base.categories.length);
    expect(result.data.categories.every(row=>row.topicCount===0&&row.messageCount===0)).toBe(true);
    expect(await context.get(forumReaderContext).readTopicPage(P0_TOPIC_ID)).toBeUndefined();
  });
  expect(JSON.stringify(base)).toBe(before);
  const fresh=createP2AuthSessionFlow(base,"owner");
  expect(await fresh.runRequest(request,async({context})=>context.get(forumReaderContext).readTopicPage(P0_TOPIC_ID))).toBeDefined();
});
it.each(["bucket-unavailable","storage-unavailable"] as const)("uses original attachment 503 paths for %s",async attachments=>{
  const flow=createP2AuthSessionFlow(seed(),"member","existing",undefined,"baseline",{attachments});
  const request=uploadRequest();
  await flow.runRequest(request,async({context})=>{
    if(attachments==="bucket-unavailable")expect(context.get(privateAttachmentBucketContext)).toBeNull();
    expect((await upload({request,context})).status).toBe(503);
  });
  const req=new Request(origin+"/api/attachments/file/"+P0_ATTACHMENT_ID+"?post=p0-first-post");
  expect((await flow.runRequest(req,async({context})=>download({request:req,params:{attachmentId:P0_ATTACHMENT_ID},context}))).status).toBe(503);
});
it("delays the actual upload admission; aborted work and fresh controller cannot inherit draft bytes",async()=>{
  const base=seed(),flow=createP2AuthSessionFlow(base,"member","existing",undefined,"baseline",{attachments:"delayed-upload"});
  const controller=new AbortController(),request=uploadRequest(controller.signal);
  const scope=await flow.createRequestContext(request);
  const store=scope.context.get(forumAttachmentStoreContext),actor=base.actorIds.member;
  const pending=store.admitUpload(actor,contextKey,operation,asset);
  controller.abort();
  await expect(pending).rejects.toMatchObject({name:"AbortError"});
  expect(await store.listDraftAttachments(actor,contextKey,operation)).toEqual([]);
  await scope.finalize();
  const success=uploadRequest();
  expect((await flow.runRequest(success,async({context})=>upload({request:success,context}))).status).toBe(201);
  const fresh=createP2AuthSessionFlow(base,"member");
  expect(await fresh.runRequest(new Request(origin+"/en"),async({context})=>
    context.get(forumAttachmentStoreContext).listDraftAttachments(actor,contextKey,operation))).toEqual([]);
});

it("uses shared raw measures for the selectable active/expired profile without modifying baseline",async()=>{
  const base=seed(),before=JSON.stringify(base),member=base.actorIds.member;
  const flow=createP2AuthSessionFlow(base,"member","existing",undefined,"baseline",{measures:"active-and-expired"});
  const request=new Request(origin+"/en/account/measures");
  await flow.runRequest(request,async({context})=>{
    const result=await ownList({context,params:{locale:"en"}});
    expect(result.data.measures.map(row=>row.status)).toEqual(["active","expired"]);
    const expired=result.data.measures.find(row=>row.status==="expired")!;
    const detail=await ownDetail({context,params:{locale:"en",measureId:expired.id}});
    expect(detail.data.measure).toMatchObject({pendingAppeal:false,usedAppeals:1,appeals:[{status:"moot"}]});
    expect(await context.get(userMeasureContext).activeRestrictions(member)).toEqual(["profile.edit"]);
  });
  expect(JSON.stringify(base)).toBe(before);
  const fresh=createP2AuthSessionFlow(base,"member");
  expect((await fresh.runRequest(request,({context})=>ownList({context,params:{locale:"en"} }))).data.measures).toEqual([]);
});
