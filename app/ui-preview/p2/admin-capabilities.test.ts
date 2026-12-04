import { describe, expect, it } from "vitest";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";
import { forumReaderForRequest } from "../../forum/request-context";
import { authorizationForRequest } from "../../authorization/request-context";
import { userMeasureContext } from "../../measures/request-context";
import { adminForumContext } from "../../admin/forum.server";
import { hiddenQueueContext } from "../../admin/visibility-queue.server";
import { forumStructureWriterContext } from "../../admin/structure-actions.server";
import { loader as adminForum, action as createCategory } from "../../routes/admin-forum";
import { loader as adminCategory, action as categoryAction } from "../../routes/admin-category";
import { loader as adminSection, action as sectionAdminAction } from "../../routes/admin-section";
import { loader as destinations } from "../../routes/admin-forum-destinations";
import { loader as moveContext } from "../../routes/admin-topic-move";
import { loader as adminHistory } from "../../routes/admin-history";
import { loader as adminUsers } from "../../routes/admin-users";
import { loader as hiddenQueue } from "../../routes/admin-forum-content";
import { loader as inspect } from "../../routes/admin-forum-inspect";
import { loader as hiddenAttachment } from "../../routes/admin-forum-hidden-attachment";
import { action as upload } from "../../routes/attachment-upload";
import { loader as publicAttachment } from "../../routes/attachment-download";
import { loader as managerMeasures, action as measureCreate } from "../../routes/admin-measures";
import { loader as managerMeasure, action as measureAction } from "../../routes/admin-measure";
import { loader as ownMeasures } from "../../routes/account-measures";
import { loader as ownMeasure, action as appealAction } from "../../routes/account-measure";
import { topicAction, sectionAction } from "../../forum/actions.server";
import { action as authAction } from "../../routes/auth-api";
import { P0_TOPIC_ID } from "../p0/fixture";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";

const origin = "https://vico.test";
const locale = "en";
const seed = () => createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
function setup(actor: PreviewActor, base = seed()) {
  const flow = createP2AuthSessionFlow(base, actor);
  const context = async (request = new Request(origin)) => (await flow.createRequestContext(request)).context;
  const reader = async () => forumReaderForRequest(await context());
  const form = (fields: Record<string, string>) => new Request(origin + "/en/admin", {
    method: "POST", headers: { Origin: origin }, body: new URLSearchParams(fields),
  });
  const args = async (fields: Record<string, string>) => {
    const request = form(fields);
    return { request, context: await context(request) };
  };
  const get = async (path = "/en/admin") => {
    const request = new Request(origin + path);
    return { request, context: await context(request), params: { locale } };
  };
  async function auth(path: string, body: object = {}) {
    const request = new Request(origin + "/api/auth/" + path, { method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return authAction({ request, context: await context(request) });
  }
  async function switchTo(id: string) {
    const user = base.users.find(row => row.identity.id === id)!;
    expect((await auth("sign-out")).status).toBe(200);
    expect((await auth("sign-in/email", { email: user.identity.email, password: user.credentialPassword })).status).toBe(200);
  }
  return { base, context, reader, args, get, auth, switchTo };
}

describe("P2 B11 production administrative routes over shared state", () => {
  it("creates, renames, reorders and moves structure and topics with versioned history", async () => {
    const f = setup("owner"), actor = f.base.ownerUserId;
    const before = JSON.stringify(f.base);
    const initial = await adminForum(await f.get());
    expect(initial.data.page.structureVersion).toBe("0");
    const command = (intent: string, version: number, fields: Record<string,string> = {}) =>
      f.args({ intent, editorActorId: actor, expectedStructureVersion: String(version), ...fields });
    const created = (await createCategory(await command("createCategory",0,{name:"Preview category"}))).data;
    expect(created).toMatchObject({ok:true,structureVersion:"1"});
    if (!("category" in created)) throw new Error("category creation failed");
    const categoryId = created.category.id;
    const cat = async (intent: string, version: number, fields: Record<string,string>) =>
      categoryAction({ ...await command(intent,version,fields), params:{categoryId} });
    expect(await cat("renameCategory",1,{name:"Renamed preview"})).toMatchObject({data:{ok:true,structureVersion:"2"}});
    expect(await cat("reorderCategory",2,{direction:"up"})).toMatchObject({data:{ok:true,structureVersion:"3"}});
    expect(await cat("createSection",3,{name:"First preview section"})).toMatchObject({data:{ok:true,structureVersion:"4"}});
    const category = await adminCategory({...await f.get(),params:{locale,categoryId}});
    const sectionId = category.data.sections.items[0]!.id;
    const sec = async (intent: string, version: number, fields: Record<string,string>) =>
      sectionAdminAction({...await command(intent,version,fields),params:{sectionId}});
    expect(await sec("renameSection",4,{name:"Renamed section"})).toMatchObject({data:{ok:true,structureVersion:"5"}});
    expect(await cat("createSection",5,{name:"Second preview section"})).toMatchObject({data:{ok:true,structureVersion:"6"}});
    expect(await sec("reorderSection",6,{direction:"down"})).toMatchObject({data:{ok:true,structureVersion:"7"}});
    expect(await sec("moveSection",7,{expectedCategoryId:categoryId,targetCategoryId:"projects-category"})).toMatchObject({data:{ok:true,structureVersion:"8"}});
    expect(await sec("renameSection",7,{name:"Stale"})).toMatchObject({init:{status:409}});
    const destinationPage = (await destinations(await f.get("/en/admin/destinations?kind=sections&parent=projects-category"))).data;
    if (!("items" in destinationPage)) throw new Error("destination read failed: " + destinationPage.error);
    expect(destinationPage.items)
      .toContainEqual({id:sectionId,name:"Renamed section",category:{id:"projects-category",name:"Projects"}});
    const move = (await moveContext({...await f.get(),params:{topicId:P0_TOPIC_ID}})).data;
    expect(move).toMatchObject({locationVersion:"0",structureVersion:"8",currentSection:{id:"sample-section"}});
    const fields = {intent:"moveTopic",editorActorId:actor,expectedStructureVersion:"8",expectedSectionId:"sample-section",targetSectionId:sectionId,expectedLocationVersion:"0"};
    const moveTopic = async (input: Record<string,string>) => topicAction({...await f.args(input),params:{locale,topicId:P0_TOPIC_ID}});
    expect(await moveTopic({...fields,targetSectionId:HELP_SOLUTIONS_SERVICE_SECTION_ID})).toMatchObject({init:{status:409}});
    expect(await moveTopic(fields)).toMatchObject({data:{ok:true,locationVersion:"1",structureVersion:"8"}});
    expect(await moveTopic(fields)).toMatchObject({init:{status:409}});
    expect((await adminSection({...await f.get(),params:{locale,sectionId}})).data.topics.items.map(row=>row.id)).toContain(P0_TOPIC_ID);
    expect((await (await f.reader()).readCategory("projects-category"))?.sections.find(row=>row.id===sectionId)?.topicCount).toBe(1);
    const history = (await adminHistory(await f.get())).data.page.events;
    expect(history.map(row=>row.change.action)).toEqual(expect.arrayContaining(["category.created","category.renamed","category.reordered","section.created","section.renamed","section.reordered","section.moved","topic.moved"]));
    expect((await adminUsers(await f.get())).data.page.items.find(row=>row.id===f.base.actorIds.inactive)).toMatchObject({identityKind:"deleted",image:null});
    expect(JSON.stringify(f.base)).toBe(before);
    const reset = setup("owner",f.base);
    expect((await adminForum(await reset.get())).data.page.structureVersion).toBe("0");
    expect((await (await reset.reader()).readTopicPage(P0_TOPIC_ID))?.section.id).toBe("sample-section");
    const stale = await f.context();
    await f.auth("sign-out");
    await expect(stale.get(adminForumContext).listCategories({search:""})).rejects.toMatchObject({status:401});
    await expect(stale.get(forumStructureWriterContext).createCategory(actor,{name:"Forged",expectedStructureVersion:"8"})).rejects.toThrow();
  });

  it("keeps hidden data and attachment access private through hide, inspect and restore", async () => {
    const f = setup("moderator"), actor = f.base.actorIds.moderator;
    const postId = "p0-first-post", attachmentId = f.base.attachments[0]!.id;
    const fields = {intent:"setPostVisibility",editorActorId:actor,postId,hidden:"true",expectedVisibilityVersion:"0",expectedRevisionId:"p0-post-body-revision",reason:"Preview hide"};
    const change = async (input: Record<string,string>) => topicAction({...await f.args(input),params:{locale,topicId:P0_TOPIC_ID}});
    expect(await change(fields)).toMatchObject({data:{ok:true}});
    const queue = (await hiddenQueue(await f.get("/en/admin/content?kind=post"))).data.page;
    expect(queue.items).toContainEqual(expect.objectContaining({id:postId,topicId:P0_TOPIC_ID,visibilityVersion:1}));
    const detail = (await inspect({...await f.get("/en/admin/inspect?postId="+postId+"&revisions=1"),params:{locale,topicId:P0_TOPIC_ID}})).data;
    expect(detail.inspection).toMatchObject({isHidden:true,lastEvent:{action:"post.hidden",reason:"Preview hide"}});
    expect(detail.revisions?.items[0]).toMatchObject({id:"p0-post-body-revision",originalContent:expect.any(String)});
    const params = {topicId:P0_TOPIC_ID,postId,attachmentId};
    const privateFile = async () => hiddenAttachment({...await f.get("/en/admin/attachment?view=inline"),params});
    const publicFile = async () => publicAttachment({...await f.get("/api/attachments/file/"+attachmentId+"?post="+postId+"&view=inline"),params:{attachmentId}});
    expect((await privateFile()).status).toBe(200);
    expect((await publicFile()).status).toBe(404);
    const stale = await f.context();
    await f.switchTo(f.base.actorIds.member);
    expect((await privateFile()).status).toBe(403);
    await expect(hiddenQueue(await f.get("/en/admin/content?kind=post"))).rejects.toMatchObject({status:403});
    await expect(stale.get(hiddenQueueContext).list(actor,{kind:"post"})).rejects.toThrow();
    await f.switchTo(actor);
    expect(await change({...fields,hidden:"false",expectedVisibilityVersion:"1",reason:"Restore"})).toMatchObject({data:{ok:true}});
    expect((await hiddenQueue(await f.get("/en/admin/content?kind=post"))).data.page.items).toEqual([]);
    expect((await publicFile()).status).toBe(200);
    expect((await privateFile()).status).toBe(404);
  });

  it("uses actual measure and appeal actions and enforces current restrictions on publication", async () => {
    const base = seed(), moderator = base.actorIds.moderator, member = base.actorIds.member;
    const f = setup("moderator",{...base,overrides:[...base.overrides,
      {userId:moderator,permission:"admin.users.blocks.manage",effect:"allow"},
      {userId:moderator,permission:"admin.users.blocks.managePrivileged",effect:"allow"}]});
    const measureId = crypto.randomUUID(), appealId = crypto.randomUUID();
    const create = {intent:"create",measureId,targetId:member,reason:"Preview restriction",expiresAt:"",restriction:"topics.create"};
    const result = await measureCreate({...await f.args(create),params:{locale}});
    expect(result).toMatchObject({status:302});
    expect(await measureCreate({...await f.args({...create,measureId:crypto.randomUUID(),targetId:base.ownerUserId}),params:{locale}})).toMatchObject({init:{status:403}});
    const stale = await f.context();
    await f.switchTo(member);
    await expect(stale.get(userMeasureContext).adminTarget(moderator,member)).rejects.toThrow();
    const own = (await ownMeasures({params:{locale},context:await f.context()})).data.measures;
    expect(own).toContainEqual(expect.objectContaining({id:measureId,version:1,restrictions:["topics.create"]}));
    const publish = async () => sectionAction({...await f.args({title:"Measure preview",body:"Publication",tags:"",editorActorId:member,editorOperationId:crypto.randomUUID(),editorAttachmentIds:"[]"}),params:{locale,sectionId:"sample-section"}});
    expect(await publish()).toMatchObject({init:{status:403}});
    expect(await appealAction({...await f.args({intent:"appeal",appealId,body:"Please reconsider"}),params:{locale,measureId}})).toMatchObject({data:{ok:true,ordinal:1}});
    await f.switchTo(moderator);
    expect((await managerMeasures(await f.get())).data.pendingAppeals?.appeals.map(row=>row.id)).toContain(appealId);
    const review = {intent:"review",operationId:crypto.randomUUID(),expectedVersion:"1",appealId,outcome:"accepted",explanation:"Change restriction",remedy:"change",restriction:"replies.create",expiresAt:""};
    const manage = async (fields:Record<string,string>) => measureAction({...await f.args(fields),params:{locale,measureId}});
    expect(await manage(review)).toMatchObject({data:{ok:true}});
    expect((await managerMeasure({params:{locale,measureId},context:await f.context()})).data.measure).toMatchObject({version:2,restrictions:["replies.create"]});
    await f.switchTo(member);
    expect((await ownMeasure({params:{locale,measureId},context:await f.context()})).data.measure.appeals[0]).toMatchObject({status:"accepted",remedy:"change"});
    expect(await publish()).toMatchObject({status:302});
    await f.switchTo(moderator);
    expect(await manage({intent:"change",operationId:crypto.randomUUID(),expectedVersion:"2",reason:"Change again",restriction:"topics.create",expiresAt:""})).toMatchObject({data:{ok:true}});
    expect(await manage({intent:"lift",operationId:crypto.randomUUID(),expectedVersion:"3",reason:"Lift"})).toMatchObject({data:{ok:true}});
    await f.switchTo(member);
    expect((await ownMeasure({params:{locale,measureId},context:await f.context()})).data.measure).toMatchObject({status:"lifted",version:4});
    expect(await (await f.context()).get(userMeasureContext).activeRestrictions(member)).toEqual([]);
  });

  it("rejects guest and inactive administrative requests without changing baseline", async () => {
    for (const actor of ["guest", "inactive"] as const) {
      const f = setup(actor);
      const before = JSON.stringify(f.base);
      await expect(adminForum(await f.get())).rejects.toMatchObject({status:401});
      await expect(ownMeasures({params:{locale},context:await f.context()})).rejects.toMatchObject({status:401});
      expect(await createCategory(await f.args({intent:"createCategory",editorActorId:f.base.ownerUserId,expectedStructureVersion:"0",name:"Forbidden"}))).toMatchObject({init:{status:401}});
      expect(JSON.stringify(f.base)).toBe(before);
    }
  });

  it("enforces a newly issued upload restriction through the real attachment action", async () => {
    const f = setup("owner"), member = f.base.actorIds.member;
    expect(await measureCreate({...await f.args({intent:"create",measureId:crypto.randomUUID(),targetId:member,reason:"Limit uploads",expiresAt:"",restriction:"attachments.upload"}),params:{locale}})).toMatchObject({status:302});
    await f.switchTo(member);
    const body = "preview attachment";
    const request = new Request(origin + "/api/attachments", { method:"POST", headers:{
      Origin:origin, "Content-Type":"text/plain",
      "X-Vico-Editor-Context":encodeURIComponent("section:sample-section:new"),
      "X-Vico-Operation-Id":crypto.randomUUID(), "X-Vico-Attachment-Id":crypto.randomUUID(),
      "X-Vico-Attachment-Name":"notes.txt", "X-Vico-Attachment-Size":String(new TextEncoder().encode(body).length),
    }, body });
    expect((await upload({request,context:await f.context(request)})).status).toBe(403);
  });

  it("filters only effective administrative permissions, retaining raw authority and Owner immunity", async () => {
    const f = setup("owner"), moderator = f.base.actorIds.moderator;
    const raw = await authorizationForRequest(await f.context()).forUser(moderator).resolve();
    expect(raw.effectivePermissions).toContain("forum.topic.move");
    expect(await measureCreate({...await f.args({intent:"create",measureId:crypto.randomUUID(),targetId:moderator,reason:"Limit administration",expiresAt:"",restriction:"admin.forum"}),params:{locale}})).toMatchObject({status:302});
    expect(await authorizationForRequest(await f.context()).forUser(f.base.ownerUserId).has("forum.topic.move")).toBe(true);
    await f.switchTo(moderator);
    const resolver = authorizationForRequest(await f.context()).forUser(moderator);
    expect(await resolver.has("forum.topic.move")).toBe(false);
    expect((await resolver.resolve()).grants).toEqual(raw.grants);
    expect((await resolver.resolve()).effectivePermissions).not.toContain("forum.topic.move");
    await expect(moveContext({...await f.get(),params:{topicId:P0_TOPIC_ID}})).rejects.toMatchObject({status:403});
  });
});
