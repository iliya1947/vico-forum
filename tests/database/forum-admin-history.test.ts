import {RouterContextProvider} from "react-router";
import {authSessionContext} from "../../app/auth/request-context";
import {authorizationContext} from "../../app/authorization/request-context";
import {forumReaderContext,forumWriterContext} from "../../app/forum/request-context";
import {topicAction} from "../../app/forum/actions.server";
import {topicMoveWriterContext} from "../../app/forum/topic-move.server";
import {PostgresTopicMoveWriter,type TopicMovePreparation} from "../../db/topic-move";
import {PostgresForumStructureReader} from "../../db/forum-structure-reader";
import {createHyperdriveForumReader,createHyperdriveForumWriter} from "../../db/hyperdrive-forum";
import {createHyperdriveAuthorization} from "../../db/hyperdrive-authorization";
import {readFile,readdir} from "node:fs/promises";
import {drizzle} from "drizzle-orm/node-postgres";
import {Client,Pool} from "pg";
import {afterAll,beforeAll,describe,it,expect} from "vitest";
import {DrizzleForumRepository,ForumStateConflictError,ForumAuthorizationError,ForumEntityNotFoundError,applyTopicPin,type HelpSolutionModerationStatus,type HelpDuplicateAppealResolution,type HelpSignalKind,type HelpSignalResolution} from "../../db/forum-repository";
import {ForumService} from "../../db/forum-service";
import {HELP_SOLUTIONS_CATEGORY_ID,HELP_SOLUTIONS_SERVICE_SECTION_ID} from "../../db/forum-identifiers";
import {PostgresStructureWriter,readStructurePreparation,normalizeStructureInspectionArguments,StructureNotFoundError,StructureConflictError,type StructureOperation} from "../../db/forum-structure";
import {createCategoryAction,adminCategoryAction,adminSectionAction,forumStructureWriterContext} from "../../app/admin/structure-actions.server";
import {PostgresAdminHistoryReader,ADMIN_HISTORY_ORDER_LOCK_SQL} from "../../db/admin-history";
import {PostgresAuthorizationRepository} from "../../db/authorization-repository";
import {PostgresOverviewRequests,RequestIdConflict,TopicFlagWriteRejected} from "../../app/forum-control/request-store.server";
import {forumControlScopes} from "../../app/forum-control/write-tool-contract";
import {normalizeForumInspectionArguments} from "../../app/forum-control/forum-inspection-arguments.server";
import {createCanonicalReads} from "../../app/forum-control/canonical-reads.server";
import {createPreflight} from "../../app/forum-control/preflight.server";
import {canonicalJson,isReadTransportRequest,type ReadTransportRequest} from "../../app/forum-control/transport-wire.server";
import {sha256Text} from "../../app/localization/fingerprint";
import type {ForumControlOAuthConfig} from "../../app/forum-control/oauth-provider.server";
import type {ForumControlGrant} from "../../app/forum-control/delegation-admission.server";
import {isSolutionWriteTool,isLocaleWriteTool,isVisibilityWriteTool,isPostTargetWrite,isDuplicateWriteTool,isDuplicatePreparation,isSignalPreparation,signalDependencies,topicWriteTargetKind,parseAffectedSignals,type TopicFlagWriteRequest,type TopicFlagWriteTool} from "../../app/forum-control/pin-command.server";
import {forumStructureReadDependency,taskDependenciesConflict,type PreparedTarget,type PreparedStep} from "../../app/forum-control/prepared-task.server";


const url=process.env.DATABASE_URL!;
if(!url||!["127.0.0.1","localhost"].includes(new URL(url).hostname)||!new URL(url).pathname.endsWith("_test"))throw new Error("Disposable loopback *_test DB required");
const schema="forum_admin_history_test";
const client=new Client({connectionString:url,options:`-c search_path=${schema}`});
const pool=new Pool({connectionString:url,application_name:"forum-admin-history-producer",options:`-c search_path=${schema}`});
let clock=Date.now();
const repository=new DrizzleForumRepository(drizzle(pool),{cooldownMs:5000,now:()=>new Date(clock+=5001)});
const forum=new ForumService(repository);
const reader=new PostgresAdminHistoryReader(pool);
const events=async(id:string)=>(await reader.read(undefined,50)).events.filter(e=>e.change.targetId===id);
async function topic(id:string,authorId="author"){
 await forum.createTopicWithInitialPost({id,sectionId:HELP_SOLUTIONS_SERVICE_SECTION_ID,authorId,
  titleRevision:{id:`${id}-title`,originalContent:`Question ${id}`,sourceLocale:"en"},
  initialPost:{id:`${id}-first`,topicId:id,authorId,bodyRevision:{id:`${id}-body`,originalContent:"PRIVATE body",sourceLocale:"en"}}});
 await forum.createPost({id:`${id}-answer`,topicId:id,authorId:"other",bodyRevision:{id:`${id}-answer-body`,originalContent:"PRIVATE answer",sourceLocale:"en"}});
}
async function route(actorId:string,topicId:string,fields:Record<string,string>){
 const context=new RouterContextProvider();const now=new Date();
 context.set(authSessionContext,{user:{id:actorId,name:actorId,email:`${actorId}@test.invalid`,emailVerified:true,createdAt:now,updatedAt:now},session:{id:"test",token:"test",userId:actorId,expiresAt:new Date(now.getTime()+60000),createdAt:now,updatedAt:now}});
 context.set(authorizationContext,createHyperdriveAuthorization(url,()=>new Pool({connectionString:url,options:`-c search_path=${schema}`})));
 context.set(forumReaderContext,createHyperdriveForumReader(url,()=>new Client({connectionString:url,options:`-c search_path=${schema}`})));
 context.set(forumWriterContext,createHyperdriveForumWriter(url,()=>new Client({connectionString:url,options:`-c search_path=${schema}`})));
 context.set(topicMoveWriterContext,new PostgresTopicMoveWriter(pool,context.get(authorizationContext)));
 const body=new FormData();for(const [key,value] of Object.entries(fields))body.set(key,value);
 return topicAction({request:new Request(`https://forum.test/en/topics/${topicId}`,{method:"POST",headers:{Origin:"https://forum.test"},body}),params:{locale:"en",topicId},context});
}
beforeAll(async()=>{
 await client.connect();await client.query(`drop schema if exists ${schema} cascade;create schema ${schema}`);
 for(const f of(await readdir("drizzle")).filter(f=>/^\d{4}_.+\.sql$/.test(f)).sort())await client.query((await readFile(`drizzle/${f}`,"utf8")).replaceAll('"public".',`"${schema}".`));
 await client.query(`insert into "user"(id,name,email) values('manager','Manager עברית','private-manager@test.invalid'),('author','Author','private-author@test.invalid'),('other','Other','private-other@test.invalid');
 insert into authz_user_roles(user_id,role_id) values('manager','builtin-admin')`);
 await client.query(`insert into "user"(id,name,email) values('any-absent','Any absent','any-absent@test.invalid'),('any-denied','Any denied','any-denied@test.invalid'),('own-revoked','Own revoked','own-revoked@test.invalid');
 insert into authz_roles(id,slug,display_name) values('only-any','only-any','Only Any');
 insert into authz_role_permissions(role_id,permission_key) values('only-any','forum.solution.manageAny'),('only-any','forum.sourceLocale.correctAny');
 insert into authz_user_roles(user_id,role_id) values('any-absent','only-any'),('any-denied','only-any'),('own-revoked','builtin-admin');
 insert into authz_user_permission_overrides(user_id,permission_key,effect) values('any-denied','forum.solution.manageOwn','deny'),('any-denied','forum.sourceLocale.correctOwn','deny')`);
});
afterAll(async()=>{await pool.end();await client.query(`drop schema ${schema} cascade`);await client.end();});
describe("ordinary History from authoritative forum transactions",()=>{
 const scopedIntents=['markSolved','selectBestAnswer','correctTitleSourceLocale','correctPostSourceLocale'] as const;
 function scopeFields(intent:typeof scopedIntents[number],id:string,scope:string):Record<string,string>{
  return {intent,operationScope:scope,postId:intent==='selectBestAnswer'?`${id}-answer`:`${id}-first`,expectedRevisionId:intent==='correctPostSourceLocale'?`${id}-body`:`${id}-title`,sourceLocale:'he'};
 }
 it.each(['any-absent','any-denied','manager'].flatMap(actor=>scopedIntents.map(intent=>({actor,intent}))))('enforces scope for $actor / $intent with actual route and History',async({actor,intent})=>{
  const id=`c-${actor}-${intent}`;await topic(id,actor);
  const before=await repository.readTopicPage(id);
  const own=await route(actor,id,scopeFields(intent,id,'own'));
  if(actor==='manager')expect(own).toMatchObject({status:302});
  else{
   expect(own).toMatchObject({init:{status:403}});
   expect(await repository.readTopicPage(id)).toEqual(before);
  }
  expect(await events(id)).toHaveLength(0);expect(await events(`${id}-first`)).toHaveLength(0);
  const anyId=`${id}-admin`;await topic(anyId,actor);
  const admin=await route(actor,anyId,scopeFields(intent,anyId,'any'));
  expect(admin).toMatchObject({status:302});
  if(actor!=='manager'&&intent==='selectBestAnswer')expect((admin as Response).headers.get('Location')).not.toContain('solutionPrompt');
  const target=intent==='correctPostSourceLocale'?`${anyId}-first`:anyId;
  expect(await events(target)).toHaveLength(1);
 });
 it.each(scopedIntents)('denies an opened own $intent after Own revocation even with Any',async intent=>{
  await client.query("delete from authz_user_permission_overrides where user_id='own-revoked'");
  const id=`c-revoked-${intent}`;await topic(id,'own-revoked');
  const opened=scopeFields(intent,id,'own');const before=await repository.readTopicPage(id);
  const permission=intent.includes('SourceLocale')?'forum.sourceLocale.correctOwn':'forum.solution.manageOwn';
  await client.query("insert into authz_user_permission_overrides(user_id,permission_key,effect) values('own-revoked',$1,'deny')",[permission]);
  expect(await route('own-revoked',id,opened)).toMatchObject({init:{status:403}});
  expect(await repository.readTopicPage(id)).toEqual(before);
  expect(await events(id)).toHaveLength(0);expect(await events(`${id}-first`)).toHaveLength(0);
 });
 it("retains explicit own/admin route semantics and rejects forged own resources",async()=>{
  await topic("route-own","manager");await topic("route-admin","manager");await topic("route-foreign");
  expect(await route("manager","route-own",{intent:"markSolved",operationScope:"own"})).toMatchObject({status:302});
  expect(await events("route-own")).toHaveLength(0);
  expect(await route("manager","route-admin",{intent:"markSolved",operationScope:"any"})).toMatchObject({status:302});
  expect((await events("route-admin"))[0].change.action).toBe("topic.solved");
  expect(await route("manager","route-foreign",{intent:"markSolved",operationScope:"own"})).toMatchObject({init:{status:403}});
  expect(await route("author","route-foreign",{intent:"markSolved",operationScope:"any"})).toMatchObject({init:{status:403}});
  expect(await events("route-foreign")).toHaveLength(0);
 });
 it("keeps an opened own source operation own after an Any grant and checks revision identity",async()=>{
  await topic("route-source");
  const opened={intent:"correctTitleSourceLocale",operationScope:"own",expectedRevisionId:"route-source-title",sourceLocale:"he"};
  await client.query(`insert into authz_user_permission_overrides(user_id,permission_key,effect) values('author','forum.sourceLocale.correctAny','allow')`);
  expect(await route("author","route-source",opened)).toMatchObject({status:302});
  expect(await events("route-source")).toHaveLength(0);
  expect(await route("author","route-source",{...opened,sourceLocale:"ru"})).toMatchObject({init:{status:409}});
  const revision=(await repository.readTopicPage("route-source"))!.title.id;
  expect(await route("author","route-source",{...opened,expectedRevisionId:revision,operationScope:"any",sourceLocale:"ru"})).toMatchObject({status:302});
  expect((await events("route-source"))[0].change.action).toBe("topic.sourceLocaleCorrected");
 });
 it("rolls back pending-appeal removal with a failed append, then records its identity once",async()=>{
  await topic("pending-remove");await topic("pending-original");
  await forum.confirmHelpDuplicate("pending-remove","pending-original","manager");
  const relationship=(await repository.readTopicPage("pending-remove"))!.duplicateRelationshipId!;
  await forum.appealHelpDuplicate("pending-remove","author","PRIVATE removal appeal",relationship);
  const appeal=(await client.query("select id from forum_help_duplicate_appeals where relationship_id=$1",[relationship])).rows[0].id;
  const before=(await events("pending-remove")).length;
  await client.query(`create function reject_pending_history() returns trigger language plpgsql as $$begin raise exception 'synthetic append failure';end$$;create trigger reject_pending_history before insert on admin_history for each row execute function reject_pending_history()`);
  try{
   await expect(forum.removeHelpDuplicate("pending-remove","manager",relationship)).rejects.toThrow();
   expect((await client.query("select status from forum_help_duplicate_appeals where id=$1",[appeal])).rows[0].status).toBe("pending");
   expect((await repository.readTopicPage("pending-remove"))!.duplicateRelationshipId).toBe(relationship);
   expect(await events("pending-remove")).toHaveLength(before);
  }finally{await client.query("drop trigger reject_pending_history on admin_history;drop function reject_pending_history()");}
  await expect(forum.removeHelpDuplicate("pending-remove","manager","stale")).rejects.toBeInstanceOf(ForumStateConflictError);
  await forum.removeHelpDuplicate("pending-remove","manager",relationship);
  const after=await events("pending-remove");expect(after).toHaveLength(before+1);
  expect(after[0].change).toMatchObject({action:"help.duplicateRemoved",context:{relationshipId:relationship,originalTopicId:"pending-original",resolvedAppeal:{id:appeal,outcome:"accepted"}}});
  expect(JSON.stringify(after)).not.toContain("PRIVATE");
  await expect(forum.removeHelpDuplicate("pending-remove","manager",relationship)).rejects.toBeInstanceOf(ForumStateConflictError);
  expect(await events("pending-remove")).toHaveLength(before+1);
 });
 it("records only actual pin transitions with the unpin actor",async()=>{
  await topic("pins");
  await forum.pinTopic("pins","manager");await forum.pinTopic("pins","manager");
  await forum.unpinTopic("pins","other");await forum.unpinTopic("pins","other");
  expect((await events("pins")).map(e=>[e.change.action,e.actorId])).toEqual([["topic.unpinned","other"],["topic.pinned","manager"]]);
 });
 it("shares web pin history with a prepared transaction and rejects an ABA-stale baseline",async()=>{
  const id="prepared-pin-aba";
  await topic(id);
  const baseline=(await repository.readTopicFlagPreparation(id))!;
  expect(baseline).toMatchObject({topicId:id,isPinned:false,pinPosition:"0",titleRevisionId:id+"-title"});
  expect(await route("manager",id,{intent:"pinTopic"})).toMatchObject({status:302});
  expect(await route("manager",id,{intent:"unpinTopic"})).toMatchObject({status:302});
  const current=(await repository.readTopicFlagPreparation(id))!;
  expect(current.isPinned).toBe(false);
  expect(BigInt(current.pinPosition)>BigInt(baseline.pinPosition)).toBe(true);
  const input={topicId:id,actorId:"manager",isPinned:true};
  const admit=async()=>{};
  await expect(drizzle(pool).transaction(tx=>applyTopicPin(tx,input,undefined,{expected:baseline,admit})))
   .rejects.toBeInstanceOf(ForumStateConflictError);
  expect(await repository.readTopicFlagPreparation(id)).toEqual(current);
  expect(await events(id)).toHaveLength(2);
  const receipt=await drizzle(pool).transaction(tx=>applyTopicPin(tx,input,undefined,{expected:current,admit}));
  expect(receipt).toMatchObject({isPinned:true,changed:true,historyEventId:expect.any(String)});
  const appended=await client.query("select id,action,actor_id,target_id from admin_history where id=$1",[receipt.historyEventId]);
  expect(appended.rows).toEqual([{id:receipt.historyEventId,action:"topic.pinned",actor_id:"manager",target_id:id}]);
  const pinned=(await repository.readTopicFlagPreparation(id))!;
  expect(BigInt(pinned.pinPosition)>BigInt(current.pinPosition)).toBe(true);
  expect(await drizzle(pool).transaction(tx=>applyTopicPin(tx,input,undefined,{expected:pinned,admit})))
   .toEqual({isPinned:true,changed:false,historyEventId:null,version:pinned.pinPosition});
  expect(await repository.readTopicFlagPreparation(id)).toEqual(pinned);
  expect(await events(id)).toHaveLength(3);
  const unpinned=await drizzle(pool).transaction(tx=>applyTopicPin(tx,{...input,isPinned:false},undefined,{expected:pinned,admit}));
  expect(unpinned).toMatchObject({isPinned:false,changed:true,historyEventId:expect.any(String)});
  expect(await repository.readTopicPinState(id)).toBe(false);
  expect(await events(id)).toHaveLength(4);
 });
 it("does not change pins or History on denied admission, hidden targets or a failed receipt write",async()=>{
  const id="prepared-pin-rollback";
  await topic(id);
  const baseline=(await repository.readTopicFlagPreparation(id))!;
  const input={topicId:id,actorId:"manager",isPinned:true};
  const admit=async()=>{};
  await expect(drizzle(pool).transaction(tx=>applyTopicPin(tx,input,undefined,{
   expected:baseline,admit:async()=>{throw new ForumAuthorizationError("synthetic delegation denial");},
  }))).rejects.toBeInstanceOf(ForumAuthorizationError);
  await expect(drizzle(pool).transaction(async tx=>{
   const outcome=await applyTopicPin(tx,input,undefined,{expected:baseline,admit});
   expect(outcome.changed).toBe(true);
   // A caller-owned receipt must be saved before committing; failure rolls
   // back the native effect AND its canonical History in this transaction.
   throw new Error("synthetic receipt write failure");
  })).rejects.toThrow("synthetic receipt write failure");
  expect(await repository.readTopicFlagPreparation(id)).toEqual(baseline);
  expect(await events(id)).toHaveLength(0);
  await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=clock_timestamp() where id=$1",[id]);
  expect(await repository.readTopicFlagPreparation(id)).toBeUndefined();
  await expect(drizzle(pool).transaction(tx=>applyTopicPin(tx,input,undefined,{expected:baseline,admit})))
   .rejects.toBeInstanceOf(ForumEntityNotFoundError);
  expect(await repository.readTopicPinState(id)).toBe(false);
  expect(await events(id)).toHaveLength(0);
 });
 it("rolls back a domain change if the History insert fails and allows one real retry",async()=>{
  await topic("rollback");
  await client.query(`create function reject_forum_history() returns trigger language plpgsql as $$begin raise exception 'synthetic history failure';end$$;
   create trigger reject_forum_history before insert on admin_history for each row execute function reject_forum_history()`);
  try{
   await expect(forum.pinTopic("rollback","manager")).rejects.toThrow();
   expect((await repository.readTopicPage("rollback"))?.isPinned).toBe(false);
   expect(await events("rollback")).toHaveLength(0);
  }finally{await client.query("drop trigger reject_forum_history on admin_history;drop function reject_forum_history()");}
  await forum.pinTopic("rollback","manager");await forum.pinTopic("rollback","manager");
  expect(await events("rollback")).toHaveLength(1);
 });
 it("keeps own-only actions out of admin History even for a manager",async()=>{
  await topic("own","manager");
  await forum.selectBestAnswer("own","own-answer","manager","own");
  await forum.markTopicSolved("own","manager","own");
  await forum.correctTopicTitleSourceLocale({topicId:"own",expectedRevisionId:"own-title",sourceLocale:"he",actorId:"manager",scope:"own"});
  await forum.correctPostBodySourceLocale({topicId:"own",postId:"own-first",expectedRevisionId:"own-body",sourceLocale:"he",actorId:"manager",scope:"own"});
  expect(await events("own")).toHaveLength(0);expect(await events("own-first")).toHaveLength(0);
 });
 it("records administrative answer/solved changes, not retries or resource denial",async()=>{
  await topic("answer");
  await expect(forum.markTopicSolved("answer","other","own")).rejects.toBeInstanceOf(ForumAuthorizationError);
  await forum.selectBestAnswer("answer","answer-answer","manager","any");
  await forum.selectBestAnswer("answer","answer-answer","manager","any");
  await forum.markTopicSolved("answer","manager","any");
  await expect(forum.markTopicSolved("answer","manager","any")).rejects.toBeInstanceOf(ForumStateConflictError);
  expect((await events("answer")).map(e=>e.change.action)).toEqual(["topic.solved","topic.bestAnswerChanged"]);
 });
 it("retains validated outdated reasons and rejects stale answer identity",async()=>{
  await topic("moderation");await forum.selectBestAnswer("moderation","moderation-answer","author","own");await forum.markTopicSolved("moderation","author","own");
  expect(()=>forum.setHelpSolutionModeration("moderation","outdated"," ","manager","moderation-answer")).toThrow();
  await expect(forum.setHelpSolutionModeration("moderation","needs-review",null,"manager","wrong-answer")).rejects.toBeInstanceOf(ForumStateConflictError);
  await forum.setHelpSolutionModeration("moderation","outdated","Version no longer supported","manager","moderation-answer");
  await forum.setHelpSolutionModeration("moderation","outdated","Version no longer supported","manager","moderation-answer");
  await forum.setHelpSolutionModeration("moderation",null,null,"manager","moderation-answer");
  const history=await events("moderation");expect(history).toHaveLength(2);
  expect(history[1]).toMatchObject({reason:"Version no longer supported",change:{action:"help.solutionModerationChanged",context:{before:null,after:"outdated",postId:"moderation-answer"}}});
 });
 it("keeps duplicate/appeal identities and emits one event for accepted removal",async()=>{
  await topic("duplicate");await topic("original");
  await forum.confirmHelpDuplicate("duplicate","original","manager");
  const relationship=(await repository.readTopicPage("duplicate"))!.duplicateRelationshipId!;
  await expect(forum.removeHelpDuplicate("duplicate","manager","stale")).rejects.toBeInstanceOf(ForumStateConflictError);
  await client.query(`insert into forum_help_duplicate_appeals(id,relationship_id,appellant_user_id,explanation) values('appeal',$1,'author','PRIVATE appeal')`,[relationship]);
  await expect(forum.resolveHelpDuplicateAppeal("duplicate","manager","accepted","stale")).rejects.toBeInstanceOf(ForumStateConflictError);
  await forum.resolveHelpDuplicateAppeal("duplicate","manager","accepted","appeal");
  await expect(forum.resolveHelpDuplicateAppeal("duplicate","manager","accepted","appeal")).rejects.toBeInstanceOf(ForumStateConflictError);
  expect((await events("duplicate")).map(e=>e.change.action)).toEqual(["help.duplicateAppealResolved","help.duplicateConfirmed"]);
  await forum.confirmHelpDuplicate("duplicate","original","manager");
  await forum.removeHelpDuplicate("duplicate","manager",(await repository.readTopicPage("duplicate"))!.duplicateRelationshipId!);
  expect((await events("duplicate"))[0].change).toMatchObject({action:"help.duplicateRemoved"});
  expect(Object.keys((await events("duplicate"))[0].change.context).sort()).toEqual(["originalTopicId","relationshipId"]);
 });
 it("records signal review outcome and effect once, excluding private explanations",async()=>{
  await topic("signals");await forum.selectBestAnswer("signals","signals-answer","author","own");await forum.markTopicSolved("signals","author","own");
  await client.query(`insert into forum_help_signals(id,kind,topic_id,target_post_id,submitted_by_user_id,explanation) values
   ('signal-a','solution-outdated','signals','signals-answer','other','PRIVATE signal'),
   ('signal-b','needs-review','signals','signals-answer','author','PRIVATE rejection')`);
  await forum.resolveHelpSignal("signal-a","manager","accepted");
  await expect(forum.resolveHelpSignal("signal-a","manager","accepted")).rejects.toBeInstanceOf(ForumStateConflictError);
  // The accepted outdated effect supersedes pending needs-review. A fresh independent case can be rejected.
  await client.query(`insert into forum_help_signals(id,kind,topic_id,submitted_by_user_id,explanation) values('signal-c','needs-details','signals','other','PRIVATE rejection')`);
  await forum.resolveHelpSignal("signal-c","manager","rejected");
  await client.query(`insert into forum_help_signals(id,kind,topic_id,target_post_id,submitted_by_user_id,explanation) values('signal-d','solution-outdated','signals','signals-answer','other','PRIVATE stale')`);
  await forum.resolveHelpSignal("signal-d","manager","accepted");
  const history=await events("signals");expect(history).toHaveLength(3);
  expect(history.every(e=>e.change.action==="help.signalReviewed")).toBe(true);
  expect(history[2].change.context).toMatchObject({resolution:"accepted",effect:{action:"help.solutionModerationChanged",context:{after:"outdated"}}});
  expect(history[0].change.context).toMatchObject({resolution:"superseded"});
  expect(JSON.stringify(history)).not.toContain("PRIVATE");
 });
 it("uses revision CAS for source correction, with metadata-only History",async()=>{
  await topic("locale");
  await forum.correctTopicTitleSourceLocale({topicId:"locale",expectedRevisionId:"locale-title",sourceLocale:"he",actorId:"manager",scope:"any"});
  const current=(await repository.readTopicPage("locale"))!.title.id;
  await forum.correctTopicTitleSourceLocale({topicId:"locale",expectedRevisionId:current,sourceLocale:"he",actorId:"manager",scope:"any"});
  await expect(forum.correctTopicTitleSourceLocale({topicId:"locale",expectedRevisionId:"locale-title",sourceLocale:"ru",actorId:"manager",scope:"any"})).rejects.toBeInstanceOf(ForumStateConflictError);
  await forum.correctPostBodySourceLocale({topicId:"locale",postId:"locale-answer",expectedRevisionId:"locale-answer-body",sourceLocale:"ru",actorId:"manager",scope:"any"});
  expect(await events("locale")).toHaveLength(1);expect(await events("locale-answer")).toHaveLength(1);
  expect((await events("locale-answer"))[0].change).toMatchObject({targetType:"post",context:{topicId:"locale",before:"en",after:"ru"}});
  expect(JSON.stringify(await events("locale-answer"))).not.toContain("PRIVATE");
 });
 it("serializes identity allocation across forum and authorization commits",async()=>{
  await topic("order");
  const blocker=await pool.connect();
  const pending:Promise<unknown>[]=[];
  const waitForProducers=async(expected:number)=>{
   for(let n=0;n<200;n++){
    const result=await client.query(`select count(*)::int n from pg_stat_activity where application_name='forum-admin-history-producer' and wait_event='advisory'`);
    if(result.rows[0].n===expected)return;
    await new Promise(resolve=>setTimeout(resolve,10));
   }
   throw new Error(`Expected ${expected} actual producers waiting on shared History order lock`);
  };
  try{
   await blocker.query("begin");await blocker.query(ADMIN_HISTORY_ORDER_LOCK_SQL);
   pending.push(forum.pinTopic("order","manager"));
   await waitForProducers(1);
   // The forum writer retains manager NKU; another active actor reaches History concurrently.
   const auth=new PostgresAuthorizationRepository(pool,"other");
   pending.push(auth.createCustomRole("other",{id:"ordered-role",slug:"ordered-role",displayName:"Ordered"}));
   await waitForProducers(2);
   await blocker.query(`insert into admin_history(id,actor_id,actor_label,action,target_type,target_id,target_label,context) values(gen_random_uuid(),'manager','Manager','role.created','role','order-role','Order','{"slug":"order-role"}')`);
   const beforeCommit=await reader.read(undefined,1);
   await blocker.query("commit");await Promise.all(pending);
   const history=(await reader.read(undefined,3)).events;
   expect(history.map(e=>e.change.action)).toEqual(["role.created","topic.pinned","role.created"]);
   expect(beforeCommit.next).not.toBeNull();
   const older=await reader.read(beforeCommit.next!,50);
   expect(older.events.some(e=>["order","ordered-role","order-role"].includes(e.change.targetId))).toBe(false);
  }finally{await blocker.query("rollback");blocker.release();await Promise.allSettled(pending);}
 });
});


describe("Stage D durable single-step pin receipts on the native transaction",()=>{
 const config:ForumControlOAuthConfig={
  ownerUserId:"manager",issuer:"http://localhost:5173/api/auth",clientId:"stage-d-client",
  resource:"http://localhost:8765/mcp",repositoryId:"123",redirectUri:"http://localhost:8765/callback",
  loginPage:"http://localhost:5173/login",consentPage:"http://localhost:5173/consent",
 };
 const scopes=[forumControlScopes.read,forumControlScopes.write];
 const store=new PostgresOverviewRequests(client,config);
 const open=()=>new Client({connectionString:url,options:`-c search_path=${schema}`});
 beforeAll(async()=>{
  await client.query("insert into oauth_client(id,client_id,redirect_uris,disabled,skip_consent,subject_type,require_pkce) values('stage-d-client',$1,$2,false,false,'public',true)",[config.clientId,[config.redirectUri]]);
  await client.query("insert into oauth_resource(id,identifier,name,disabled) values('stage-d-resource',$1,'Stage D fixture',false)",[config.resource]);
  await client.query("insert into oauth_client_resource(id,client_id,resource_id) values('stage-d-link',$1,$2)",[config.clientId,config.resource]);
 });
 // Native storage fixtures exercise the server-owned admission and writer;
 // the connected browser suite separately proves real provider issuance/HMAC.
 async function grant(allowed:readonly string[]=scopes):Promise<ForumControlGrant>{
  const id=crypto.randomUUID(),sessionId=crypto.randomUUID();
  await client.query("insert into session(id,user_id,token,expires_at,updated_at) values($1,$2,$3,timezone('UTC',clock_timestamp())+interval '1 hour',timezone('UTC',clock_timestamp()))",
   [sessionId,config.ownerUserId,crypto.randomUUID()]);
  await client.query("insert into forum_control_grant(id,user_id,session_id,client_id,issuer,resource,repository_id,scopes,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,timezone('UTC',clock_timestamp()))",
   [id,config.ownerUserId,sessionId,config.clientId,config.issuer,config.resource,config.repositoryId,allowed]);
  return {id,userId:config.ownerUserId,sessionId,clientId:config.clientId,issuer:config.issuer,
   resource:config.resource,repositoryId:config.repositoryId,scopes:allowed,revokedAt:null};
 }
 function delivery(row:{id:string;requestRef:string}){
  return {deliveryId:crypto.randomUUID(),commentId:"42",envelope:{
   version:1 as const,kind:"request" as const,requestId:row.id,ref:row.requestRef}};
 }
 async function preparation(actor:ForumControlGrant,topicId:string,tool:TopicFlagWriteTool="pin_topic",publish=true,postId=topicId+"-answer",sourceLocale="he",reason="moderation reason",status:HelpSolutionModerationStatus|null="needs-review",outdatedReason:string|null=null){
  const baseline=(tool==="set_help_solution_moderation"?await repository.readHelpModerationPreparation(topicId,status)
   :isVisibilityWriteTool(tool)?await repository.readVisibilityPreparation(topicId,isPostTargetWrite(tool)?postId:null)
   :isLocaleWriteTool(tool)?await repository.readSourceLocalePreparation(topicId,tool==="correct_post_locale"?postId:null)
   :isSolutionWriteTool(tool)?await repository.readTopicSolutionPreparation(topicId,tool==="set_best_answer"?postId:null):await repository.readTopicFlagPreparation(topicId))!;
  const taskId=crypto.randomUUID(),inspectionId=crypto.randomUUID();
  const targets=[{targetIndex:0,steps:[{
   inspectionId,op:tool,args:normalizeForumInspectionArguments(tool,{topicId,...(tool==="set_best_answer"||isPostTargetWrite(tool)?{postId}:{}),...(isLocaleWriteTool(tool)?{sourceLocale}:{}),...(isVisibilityWriteTool(tool)?{reason}:{}),...(tool==="set_help_solution_moderation"?{status,outdatedReason}:{})}),summary:"Prepared topic operation",observedAt:new Date().toISOString(),
   target:{kind:isPostTargetWrite(tool)?"post":"topic",id:isPostTargetWrite(tool)?postId:topicId},preconditions:Object.entries(baseline).map(([name,value])=>({name,value})),
   consequences:[],dependencies:["topic:"+topicId,...("affectedSignalIds" in baseline?parseAffectedSignals(baseline.affectedSignalIds)!.map(id=>"help-signal:"+id):[])],
  }]}];
  const digest=await sha256Text(canonicalJson({version:1,grantId:actor.id,mode:"single",targets}));
  const manifest={taskId,digest,mode:"single",targets};
  const req:ReadTransportRequest={version:1,tool:"prepare_task",requestId:crypto.randomUUID(),
   arguments:{mode:"single",targets:[{steps:[inspectionId]}]}};
  const row=await store.register(req,actor);
  expect(await store.accept(delivery(row))).not.toBeNull();
  expect(await store.claim(row.id)).not.toBeNull();
  expect(await store.completeOverview(row.id,async()=>({status:"read-ok",result:manifest,
   artifact:{id:taskId,data:manifest}}))).not.toBeNull();
  if(publish)expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
  const request:TopicFlagWriteRequest={version:1,tool,requestId:crypto.randomUUID(),
   arguments:{taskId,targetIndex:0,stepIndex:0}};
  return {request,row};
 }
 async function claimed(actor:ForumControlGrant,topicId:string,tool:TopicFlagWriteTool="pin_topic",postId=topicId+"-answer",sourceLocale="he",reason="moderation reason",status:HelpSolutionModerationStatus|null="needs-review",outdatedReason:string|null=null){
  const {request}=await preparation(actor,topicId,tool,true,postId,sourceLocale,reason,status,outdatedReason);
  const row=await store.registerWrite(request,actor);
  expect(await store.accept(delivery(row))).not.toBeNull();
  const claim=await store.claim(row.id);
  if(!claim)throw new Error("Expected one durable claimant");
  return {request,row,claim};
 }
 async function multi(actor:ForumControlGrant,mode:"single"|"compound"|"bulk",
  groups:readonly (readonly {topicId:string;op:TopicFlagWriteTool;postId?:string;sourceLocale?:string;reason?:string;status?:HelpSolutionModerationStatus|null;outdatedReason?:string|null;originalTopicId?:string;appealId?:string;signalId?:string;resolution?:HelpDuplicateAppealResolution}[])[]){
  const taskId=crypto.randomUUID(),targets:PreparedTarget[]=[];
  for(const [targetIndex,group] of groups.entries()){
   const steps:PreparedStep[]=[];
   for(const {topicId,op,postId=topicId+"-answer",sourceLocale="he",reason="moderation reason",status="needs-review",outdatedReason=null,originalTopicId,appealId,signalId,resolution} of group){
    const baseline=(op==="resolve_help_signal"?await repository.readHelpSignalPreparation(topicId,signalId!,resolution!)
     :isDuplicateWriteTool(op)?await repository.readHelpDuplicatePreparation(op,topicId,originalTopicId??null,appealId??null)
     :op==="set_help_solution_moderation"?await repository.readHelpModerationPreparation(topicId,status)
     :isVisibilityWriteTool(op)?await repository.readVisibilityPreparation(topicId,isPostTargetWrite(op)?postId:null)
     :isLocaleWriteTool(op)?await repository.readSourceLocalePreparation(topicId,op==="correct_post_locale"?postId:null)
     :isSolutionWriteTool(op)?await repository.readTopicSolutionPreparation(topicId,op==="set_best_answer"?postId:null):await repository.readTopicFlagPreparation(topicId))!;
    const dependencies=isSignalPreparation(baseline)?signalDependencies(baseline):["topic:"+topicId,...(isDuplicatePreparation(baseline)?["topic:"+baseline.originalTopicId]:[]),
     ...("affectedSignalIds" in baseline?parseAffectedSignals(baseline.affectedSignalIds)!.map(id=>"help-signal:"+id):[])];
    const after=steps.flatMap((previous,index)=>previous.dependencies.some(key=>dependencies.includes(key))?[index]:[]);
    steps.push({inspectionId:crypto.randomUUID(),op,args:normalizeForumInspectionArguments(op,{topicId,...(op==="set_best_answer"||isPostTargetWrite(op)?{postId}:{}),...(isLocaleWriteTool(op)?{sourceLocale}:{}),...(isVisibilityWriteTool(op)?{reason}:{}),...(op==="set_help_solution_moderation"?{status,outdatedReason}:{}),...(op==="confirm_help_duplicate"?{originalTopicId}:{}),...(op==="resolve_help_duplicate_appeal"?{appealId,resolution}:{}),...(op==="resolve_help_signal"?{signalId,resolution}:{})}),summary:"Prepared operation",observedAt:new Date().toISOString(),
     target:{kind:topicWriteTargetKind(op),id:op==="resolve_help_signal"?signalId!:op==="resolve_help_duplicate_appeal"?appealId!:isPostTargetWrite(op)?postId:topicId},preconditions:Object.entries(baseline).map(([name,value])=>({name,value})),
     consequences:[],dependencies,...(after.length?{after}:{})});
   }
   targets.push({targetIndex,steps});
  }
  const digest=await sha256Text(canonicalJson({version:1,grantId:actor.id,mode,targets}));
  const manifest={taskId,digest,mode,targets};
  const row=await store.register({version:1,tool:"prepare_task",requestId:crypto.randomUUID(),
   arguments:{mode,targets:targets.map(group=>({steps:group.steps.map(step=>step.inspectionId)}))}},actor);
  expect(await store.accept(delivery(row))).not.toBeNull();
  expect(await store.claim(row.id)).not.toBeNull();
  expect(await store.completeOverview(row.id,async()=>({status:"read-ok",result:manifest,artifact:{id:taskId,data:manifest}}))).not.toBeNull();
  expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
  return {row,manifest,request:(targetIndex:number,stepIndex:number):TopicFlagWriteRequest=>({
   version:1,tool:groups[targetIndex][stepIndex].op,requestId:crypto.randomUUID(),arguments:{taskId,targetIndex,stepIndex}})};
 }
 async function admitStep(actor:ForumControlGrant,request:TopicFlagWriteRequest){
  const row=await store.registerWrite(request,actor);
  expect(await store.accept(delivery(row))).not.toBeNull();
  const claim=await store.claim(row.id);
  if(!claim)throw new Error("Expected a durable step claim");
  return {row,claim};
 }
 async function history(id:string){
  return (await client.query<{id:string;action:string}>("select id,action from admin_history where target_type='topic' and target_id=$1 and action in ('topic.pinned','topic.unpinned') order by position",[id])).rows;
 }
 async function state(id:string){
  return (await client.query("select started_at,finished_at,outcome,result,input from forum_control_request where id=$1",[id])).rows[0];
 }
 it("deduplicates new transport IDs, requires a published immutable task, and records actual effect plus receipt once",async()=>{
  const id="stage-d-durable-pin";await topic(id);
  const actor=await grant(),foreign=await grant(),readOnly=await grant([forumControlScopes.read]);
  const {request,row:prep}=await preparation(actor,id,"pin_topic",false);
  await expect(store.registerWrite(request,actor)).rejects.toThrow();
  expect(await store.recordReceiptPublication(prep.id,actor,prep.receiptRef,"43")).not.toBeNull();
  await expect(store.registerWrite(request,readOnly)).rejects.toThrow();
  await expect(store.registerWrite(request,foreign)).rejects.toThrow();
  await expect(store.registerWrite({...request,tool:"unpin_topic"},actor)).rejects.toBeInstanceOf(TopicFlagWriteRejected);
  await expect(store.registerWrite({...request,arguments:{...request.arguments,stepIndex:1}},actor)).rejects.toThrow();
  const row=await store.registerWrite(request,actor);
  expect(row).toMatchObject({commandId:request.arguments.taskId,taskId:request.arguments.taskId,targetIndex:0,stepIndex:0});
  await expect(client.query("insert into forum_control_request(id,request_ref,receipt_ref,grant_id,owner_id,session_id,digest,created_at,expires_at,tool,command_id,task_id,target_index,step_index) "+
   "select $2,$3,$4,grant_id,owner_id,session_id,digest,created_at,expires_at,tool,$5,task_id,target_index,step_index from forum_control_request where id=$1",
   [row.id,crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()])).rejects.toMatchObject({code:"23505",constraint:"forum_control_request_task_step_unique"});
  expect(await store.claim(row.id)).toBeNull();
  expect(await store.registerWrite(request,actor)).toMatchObject({id:row.id,expiresAt:row.expiresAt,requestRef:row.requestRef});
  const alias={...request,requestId:crypto.randomUUID()};
  expect(await store.registerWrite(alias,actor)).toMatchObject({id:row.id,commandId:row.commandId,expiresAt:row.expiresAt});
  const aliasRow=(await client.query("select replay_of,request_ref,command_id,task_id,target_index,step_index from forum_control_request where id=$1",[alias.requestId])).rows[0];
  expect(aliasRow).toMatchObject({replay_of:row.id,command_id:null,task_id:null,target_index:null,step_index:null});
  expect(await store.accept(delivery({id:alias.requestId,requestRef:aliasRow.request_ref}))).toBeNull();
  expect(await store.claim(alias.requestId)).toBeNull();
  await expect(store.registerWrite({...alias,tool:"unpin_topic"},actor)).rejects.toBeInstanceOf(RequestIdConflict);
  expect(await store.inspect(alias.requestId,actor)).toMatchObject({id:row.id});
  expect(await store.inspect(row.id,foreign)).toBeNull();
  expect(await store.accept(delivery(row))).not.toBeNull();
  expect(await store.accept(delivery(row))).not.toBeNull();
  const competing=open();await competing.connect();
  let claims:Awaited<ReturnType<PostgresOverviewRequests["claim"]>>[];
  try{claims=await Promise.all([store.claim(row.id),new PostgresOverviewRequests(competing,config).claim(row.id)]);}
  finally{await competing.end();}
  const claim=claims.find(value=>value!==null);
  expect(claims.filter(Boolean)).toHaveLength(1);
  if(!claim)throw new Error("No durable claim");
  expect(await store.completeTopicFlag(claim,client)).toMatchObject({outcome:"committed",commandId:row.commandId});
  expect(await store.completeTopicFlag(claim,client)).toBeNull();
  expect(await store.claim(row.id)).toBeNull();
  expect(await store.readPublishedWrite(row.id,actor,row.receiptRef,"44")).toBeNull();
  expect(await repository.readTopicPinState(id)).toBe(true);
  const actual=await history(id);
  expect(actual).toHaveLength(1);
  expect(actual[0].action).toBe("topic.pinned");
  const receipt={requestId:row.id,taskId:row.taskId,commandId:row.commandId,op:"pin_topic",
   target:{kind:"topic",id},status:"committed",code:"topic-pin-changed",changed:true,eventId:actual[0].id,version:(await repository.readTopicFlagPreparation(id))!.pinPosition};
  expect(await state(row.id)).toMatchObject({outcome:"committed",result:receipt,input:null});
  expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(alias.requestId,actor,row.receiptRef,"44")).toEqual(receipt);
  await client.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1",[row.id]);
  // Registration prunes ordinary expired payloads, but not a minimal write receipt.
  await store.register({version:1,tool:"read_admin_overview",requestId:crypto.randomUUID(),arguments:{}},actor);
  expect(await store.inspectTaskProgress(request.arguments.taskId,actor)).toMatchObject({mode:"single",steps:[{row:{outcome:"committed",expired:true}}]});
  expect(await store.readPublishedWrite(row.id,actor,row.receiptRef,"44")).toEqual(receipt);
  // A new live binding can reconcile only a finished receipt, never dispatch the old task.
  expect(await store.inspect(row.id,foreign,true)).toMatchObject({id:row.id,outcome:"committed"});
  expect(await store.readPublishedWrite(row.id,foreign,row.receiptRef,"44")).toEqual(receipt);
  expect(await store.readArtifact(request.arguments.taskId,foreign)).toBeNull();
  await expect(store.registerWrite({...request,requestId:crypto.randomUUID()},foreign)).rejects.toThrow();
  const noop=await claimed(actor,id);
  expect(await store.completeTopicFlag(noop.claim,client)).toMatchObject({outcome:"committed",code:"topic-pin-already-set"});
  expect((await state(noop.row.id)).result).toMatchObject({changed:false});
  expect((await state(noop.row.id)).result).not.toHaveProperty("eventId");
  expect(await history(id)).toHaveLength(1);
  const unpin=await claimed(actor,id,"unpin_topic");
  expect(await store.completeTopicFlag(unpin.claim,client)).toMatchObject({outcome:"committed"});
  expect(await repository.readTopicPinState(id)).toBe(false);
  expect((await history(id)).map(event=>event.action)).toEqual(["topic.pinned","topic.unpinned"]);
 });
 it.each([false,true])("executes the exact causal Pin/Unpin pair including first-step no-op (initially pinned=%s)",async initiallyPinned=>{
  const id="stage-e-causal-"+String(initiallyPinned);await topic(id);
  if(initiallyPinned)await forum.pinTopic(id,"manager");
  const actor=await grant(),before=(await repository.readTopicFlagPreparation(id))!;
  const task=await multi(actor,"compound",[[{topicId:id,op:"pin_topic"},{topicId:id,op:"unpin_topic"}]]);
  const first=task.request(0,0),second=task.request(0,1);
  await expect(store.registerWrite(second,actor)).rejects.toMatchObject({status:"conflict",code:"previous-step-pending"});
  const a=await admitStep(actor,first);
  await expect(store.registerWrite(second,actor)).rejects.toMatchObject({status:"conflict",code:"previous-step-pending"});
  expect(await store.completeTopicFlag(a.claim,client)).toMatchObject({outcome:"committed"});
  const after=(await repository.readTopicFlagPreparation(id))!;
  expect((await state(a.row.id)).result).toMatchObject({changed:!initiallyPinned,version:after.pinPosition});
  if(initiallyPinned)expect(after.pinPosition).toBe(before.pinPosition);
  expect(await store.registerWrite({...first,requestId:crypto.randomUUID()},actor)).toMatchObject({id:a.row.id,commandId:a.row.commandId});
  await expect(store.registerWrite({...second,requestId:first.requestId},actor)).rejects.toBeInstanceOf(RequestIdConflict);
  const b=await admitStep(actor,second);
  expect(b.row.commandId).not.toBe(a.row.commandId);
  expect(b.row.taskId).toBe(a.row.taskId);
  expect(await store.completeTopicFlag(b.claim,client)).toMatchObject({outcome:"committed"});
  const final=(await repository.readTopicFlagPreparation(id))!;
  expect(final.isPinned).toBe(false);
  expect(BigInt(final.pinPosition)>BigInt(after.pinPosition)).toBe(true);
  expect((await state(b.row.id)).result).toMatchObject({changed:true,version:final.pinPosition,taskId:task.manifest.taskId});
  expect(await store.registerWrite({...second,requestId:crypto.randomUUID()},actor)).toMatchObject({id:b.row.id,commandId:b.row.commandId});
  expect(await store.claim(b.row.id)).toBeNull();
  expect((await history(id)).map(event=>event.action)).toEqual(["topic.pinned","topic.unpinned"]);
 });
 it("rejects external ABA after a committed predecessor and preserves prior receipts",async()=>{
  const id="stage-e-causal-aba";await topic(id);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"pin_topic"},{topicId:id,op:"unpin_topic"}]]);
  const a=await admitStep(actor,task.request(0,0));
  expect(await store.completeTopicFlag(a.claim,client)).toMatchObject({outcome:"committed"});
  const saved=await state(a.row.id);
  const b=await admitStep(actor,task.request(0,1));
  await forum.unpinTopic(id,"manager");await forum.pinTopic(id,"manager");
  expect(await store.completeTopicFlag(b.claim,client)).toMatchObject({outcome:"stale",code:"topic-pin-baseline-changed"});
  expect(await state(a.row.id)).toEqual(saved);
  expect(await repository.readTopicPinState(id)).toBe(true);
  expect((await history(id)).map(event=>event.action)).toEqual(["topic.pinned","topic.unpinned","topic.pinned"]);
 });
 it("stops only the failed ordered group and continues the next fixed independent bulk goal",async()=>{
  const a="stage-e-partial-a",b="stage-e-partial-b",c="stage-e-partial-c";
  await topic(a);await topic(b);await topic(c);
  const actor=await grant(),task=await multi(actor,"bulk",[
   [{topicId:a,op:"pin_topic"},{topicId:b,op:"pin_topic"},{topicId:a,op:"unpin_topic"}],
   [{topicId:c,op:"pin_topic"}]]);
  const first=await admitStep(actor,task.request(0,0));
  await expect(store.registerWrite(task.request(1,0),actor)).rejects.toMatchObject({status:"conflict"});
  expect(await store.completeTopicFlag(first.claim,client)).toMatchObject({outcome:"committed"});
  const second=await admitStep(actor,task.request(0,1));
  await forum.pinTopic(b,"manager");await forum.unpinTopic(b,"manager");
  expect(await store.completeTopicFlag(second.claim,client)).toMatchObject({outcome:"stale"});
  const skipped=task.request(0,2);
  await expect(store.registerWrite(skipped,actor)).rejects.toMatchObject({status:"skipped",code:"previous-step-failed"});
  const independent=await admitStep(actor,task.request(1,0));
  expect(await store.completeTopicFlag(independent.claim,client)).toMatchObject({outcome:"committed"});
  const counts=await client.query("select target_index,step_index,outcome from forum_control_request where task_id=$1 order by target_index,step_index",[task.manifest.taskId]);
  expect(counts.rows).toEqual([{target_index:0,step_index:0,outcome:"committed"},{target_index:0,step_index:1,outcome:"stale"},{target_index:1,step_index:0,outcome:"committed"}]);
  expect(await repository.readTopicPinState(a)).toBe(true);
  expect(await repository.readTopicPinState(b)).toBe(false);
  expect(await repository.readTopicPinState(c)).toBe(true);
  expect(await history(a)).toHaveLength(1);
  expect(await history(b)).toHaveLength(2);
  expect(await history(c)).toHaveLength(1);
  const progress=await store.inspectTaskProgress(task.manifest.taskId,actor);
  expect(progress).toMatchObject({mode:"bulk",coverage:"manifest",digest:task.manifest.digest});
  expect(progress?.steps.map(step=>[step.targetIndex,step.stepIndex,step.skipped,step.row?.outcome??null])).toEqual([
   [0,0,false,"committed"],[0,1,false,"stale"],[0,2,true,null],[1,0,false,"committed"]]);
  const rebound=await grant();
  const retained=await store.inspectTaskProgress(task.manifest.taskId,rebound);
  expect(retained).toMatchObject({mode:"bulk",coverage:"receipts-only"});
  expect(retained?.steps.map(step=>[step.targetIndex,step.stepIndex,step.row?.outcome])).toEqual([[0,0,"committed"],[0,1,"stale"],[1,0,"committed"]]);
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second' where id=$1",[task.row.id]);
  expect(await store.inspectTaskProgress(task.manifest.taskId,actor)).toEqual(retained);
  expect((await client.query("select target_index,step_index,outcome from forum_control_request where task_id=$1 order by target_index,step_index",[task.manifest.taskId])).rows).toEqual(counts.rows);
 });
 it("retains distinct attempted targets for negative bulk receipts after expiry and rebind",async()=>{
  const ids=["stage-e-negative-a","stage-e-negative-b"];
  for(const id of ids)await topic(id);
  const actor=await grant(),task=await multi(actor,"bulk",ids.map(topicId=>[{topicId,op:"pin_topic" as const}]));
  const requests:TopicFlagWriteRequest[]=[];
  for(const [index,id] of ids.entries()){
   const request=task.request(index,0);requests.push(request);
   const write=await admitStep(actor,request);
   if(index===0){
    await forum.pinTopic(id,"manager");await forum.unpinTopic(id,"manager");
    expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"stale"});
   }else{
    await client.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.row.id]);
    await store.register({version:1,tool:"read_admin_overview",requestId:crypto.randomUUID(),arguments:{}},actor);
    expect((await state(write.row.id)).input).toEqual({attemptedTarget:{kind:"topic",id}});
    expect(await store.reconcileExpiredWrite(write.row.id,actor)).toMatchObject({outcome:"not-committed"});
   }
   expect((await state(write.row.id)).input).toBeNull();
   expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,String(44+index))).not.toBeNull();
  }
  const historyBefore=await Promise.all(ids.map(history));
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second',expires_at=clock_timestamp()-interval '1 second' where id=$1",[task.row.id]);
  await store.register({version:1,tool:"read_admin_overview",requestId:crypto.randomUUID(),arguments:{}},actor);
  expect(await store.readArtifact(task.manifest.taskId,actor)).toBeNull();
  const rebound=await grant();
  for(const current of [actor,rebound]){
   const progress=await store.inspectTaskProgress(task.manifest.taskId,current);
   expect(progress).toMatchObject({coverage:"receipts-only",mode:"bulk"});
   expect(progress?.steps.map(s=>[s.targetIndex,s.stepIndex,s.op,s.row?.outcome])).toEqual([
    [0,0,"pin_topic","stale"],[1,0,"pin_topic","not-committed"]]);
   for(const step of progress!.steps){
    const row=step.row!;
    const receipt=await store.readPublishedWrite(row.id,current,row.receiptRef,row.receiptCommentId!);
    expect(receipt).toEqual({requestId:row.id,taskId:task.manifest.taskId,commandId:row.commandId,
     op:"pin_topic",status:row.outcome,code:row.code,attemptedTarget:{kind:"topic",id:ids[step.targetIndex]}});
   }
  }
  for(const [index,request] of requests.entries()){
   expect(await store.registerWrite({...request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:request.requestId,outcome:index?"not-committed":"stale"});
   await expect(store.registerWrite({...request,requestId:crypto.randomUUID()},rebound)).rejects.toThrow();
  }
  expect(await Promise.all(ids.map(history))).toEqual(historyBefore);
  expect(await Promise.all(ids.map(id=>repository.readTopicPinState(id)))).toEqual([false,false]);
 });
 it("retains the task digest after the first commit and rejects adding or replacing a later target",async()=>{
  const a="stage-e-immutable-a",b="stage-e-immutable-b",c="stage-e-immutable-c";
  await topic(a);await topic(b);await topic(c);
  const actor=await grant(),task=await multi(actor,"bulk",[[{topicId:a,op:"pin_topic"}],[{topicId:b,op:"pin_topic"}]]);
  const first=await admitStep(actor,task.request(0,0));
  expect(await store.completeTopicFlag(first.claim,client)).toMatchObject({outcome:"committed"});
  const replacement=await multi(actor,"bulk",[[{topicId:a,op:"pin_topic"}],[{topicId:c,op:"pin_topic"}]]);
  const altered={...replacement.manifest,taskId:task.manifest.taskId};
  await client.query("update forum_control_request set artifact=$2::jsonb where id=$1",[task.row.id,JSON.stringify(altered)]);
  await expect(store.registerWrite(task.request(1,0),actor)).rejects.toMatchObject({status:"conflict",code:"task-manifest-changed"});
  expect(await repository.readTopicPinState(b)).toBe(false);
  expect(await repository.readTopicPinState(c)).toBe(false);
  expect(await history(a)).toHaveLength(1);
 });
 it("blocks a dependent step after an ambiguous COMMIT and allows an independent bulk target without retry",async()=>{
  const a="stage-e-unknown-a",b="stage-e-unknown-b";
  await topic(a);await topic(b);
  const actor=await grant(),task=await multi(actor,"bulk",[
   [{topicId:a,op:"pin_topic"},{topicId:a,op:"unpin_topic"}],[{topicId:b,op:"pin_topic"}]]);
  const first=await admitStep(actor,task.request(0,0));
  const worker=open();await worker.connect();
  const native=worker.query.bind(worker);
  worker.query=((...args:unknown[])=>{
   if(args[0]==="COMMIT")return Promise.reject(new Error("synthetic lost COMMIT acknowledgement"));
   return Reflect.apply(native,worker,args);
  }) as typeof worker.query;
  try{
   await expect(new PostgresOverviewRequests(worker,config).completeTopicFlag(first.claim,worker)).rejects.toMatchObject({code:"commit-uncertain"});
  }finally{await worker.end();}
  await store.noteUncertain(first.claim);
  expect(await store.inspect(first.row.id,actor)).toMatchObject({outcome:null,code:"write-unconfirmed",attempt:1});
  await expect(store.registerWrite(task.request(0,1),actor)).rejects.toMatchObject({status:"skipped",code:"previous-step-failed"});
  const independent=await admitStep(actor,task.request(1,0));
  expect(await store.completeTopicFlag(independent.claim,client)).toMatchObject({outcome:"committed"});
  expect(await store.claim(first.row.id)).toBeNull();
  expect(await repository.readTopicPinState(a)).toBe(false);
  expect(await history(a)).toEqual([]);
  expect(await repository.readTopicPinState(b)).toBe(true);
  expect(await history(b)).toHaveLength(1);
  expect(await state(first.row.id)).toMatchObject({outcome:null,finished_at:null,result:null});
  const progress=await store.inspectTaskProgress(task.manifest.taskId,actor);
  expect(progress?.steps.map(step=>[step.skipped,step.row?.code??null])).toEqual([[false,"write-unconfirmed"],[true,null],[false,"topic-pin-changed"]]);
  const rebound=await grant();
  expect((await store.inspectTaskProgress(task.manifest.taskId,rebound))?.steps.map(step=>[step.targetIndex,step.stepIndex])).toEqual([[1,0]]);
  await client.query("update forum_control_grant set revoked_at=timezone('UTC',clock_timestamp()) where id=$1",[actor.id]);
  await expect(store.inspectTaskProgress(task.manifest.taskId,actor)).rejects.toThrow();
 });
 it("shares native closure versions and History between the web route and the connected command",async()=>{
  const web="stage-f-closure-web",connected="stage-f-closure-connected";await topic(web);await topic(connected);
  const actor=await grant();
  const flagHistory=async(id:string)=>(await client.query("select action,actor_id,context from admin_history where target_type='topic' and target_id=$1 order by position",[id])).rows;
  for(const [op,intent,wanted] of [["close_topic","closeTopic",true],["close_topic","closeTopic",true],["reopen_topic","reopenTopic",false]] as const){
   const base=(await repository.readTopicFlagPreparation(web))!;
   const write=await claimed(actor,connected,op);
   const expectedChanged=base.isClosed!==wanted;
   expect(await route("manager",web,{intent,editorActorId:"manager",expectedClosureVersion:String(base.closureVersion)})).toMatchObject({status:302});
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const webState=(await repository.readTopicFlagPreparation(web))!,actual=(await repository.readTopicFlagPreparation(connected))!;
   expect([actual.isClosed,actual.closureVersion]).toEqual([webState.isClosed,webState.closureVersion]);
   const receipt=(await state(write.row.id)).result;
   expect(receipt).toMatchObject({changed:expectedChanged,version:String(webState.closureVersion),target:{kind:"topic",id:connected}});
   if(expectedChanged){
    expect((await client.query("select action,target_id from admin_history where id=$1",[receipt.eventId])).rows)
     .toEqual([{action:wanted?"topic.closed":"topic.reopened",target_id:connected}]);
   }else expect(receipt).not.toHaveProperty("eventId");
   expect(await flagHistory(connected)).toEqual(await flagHistory(web));
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  }
  expect(await flagHistory(connected)).toHaveLength(2);
 });
 it("executes mixed pin and closure causal steps on the exact joint snapshot",async()=>{
  const id="stage-f-mixed-flags";await topic(id);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"pin_topic"},{topicId:id,op:"close_topic"},{topicId:id,op:"unpin_topic"},{topicId:id,op:"reopen_topic"}]]);
  const ids=new Set<string>();
  for(let index=0;index<4;index++){
   const write=await admitStep(actor,task.request(0,index));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   expect(receipt.changed).toBe(true);ids.add(receipt.eventId);
  }
  const final=(await repository.readTopicFlagPreparation(id))!;
  expect(final).toMatchObject({isPinned:false,isClosed:false,closureVersion:2});
  const rows=(await client.query("select id,action from admin_history where target_id=$1 order by position",[id])).rows;
  expect(rows.map(x=>x.action)).toEqual(["topic.pinned","topic.closed","topic.unpinned","topic.reopened"]);
  expect(new Set(rows.map(x=>x.id))).toEqual(ids);
 });
 it("rejects closure ABA and hidden targets before effects and rolls back closure on receipt failure",async()=>{
  const id="stage-f-closure-stale";await topic(id);
  const actor=await grant(),write=await claimed(actor,id,"close_topic");
  await forum.setTopicClosed({topicId:id,actorId:"manager",isClosed:true,expectedClosureVersion:0});
  await forum.setTopicClosed({topicId:id,actorId:"manager",isClosed:false,expectedClosureVersion:1});
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"stale",code:"topic-closure-baseline-changed"});
  const before=(await repository.readTopicFlagPreparation(id))!;
  const rollback=await claimed(actor,id,"close_topic");
  await client.query("create function reject_f_closure_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_closure_receipt before update on forum_control_request for each row execute function reject_f_closure_receipt()");
  try{
   expect(await store.completeTopicFlag(rollback.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readTopicFlagPreparation(id)).toEqual(before);
  }finally{await client.query("drop trigger reject_f_closure_receipt on forum_control_request;drop function reject_f_closure_receipt()");}
  const hidden=await claimed(actor,id,"close_topic");
  await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=clock_timestamp() where id=$1",[id]);
  expect(await store.completeTopicFlag(hidden.claim,client)).toMatchObject({outcome:"denied"});
  expect((await client.query("select is_closed,closure_version from forum_topics where id=$1",[id])).rows[0]).toEqual({is_closed:false,closure_version:2});
  expect((await client.query("select action from admin_history where target_id=$1 order by position",[id])).rows).toEqual([{action:"topic.closed"},{action:"topic.reopened"}]);
 });
 it("keeps the connected Help solution boundary exact at 100 and rejects 101 before dispatch",async()=>{
  const actor=await grant(),scoped=new URL(url);
  scoped.searchParams.set("options","-c search_path="+schema);
  const secret="c09-local-help-boundary";
  const plan=createPreflight(createCanonicalReads({connectionString:scoped.href,ownerUserId:actor.userId,cursorSecret:secret}),secret);
  const planRequest=async(tool:string,args:Record<string,unknown>)=>{
   const req:ReadTransportRequest={version:1,tool,requestId:crypto.randomUUID(),arguments:args};
   const row=await store.register(req,actor);
   expect(await store.accept(delivery(row))).not.toBeNull();
   expect(await store.claim(row.id)).not.toBeNull();
   const context=await store.readClaimed(row.id);
   if(!context)throw Error("Missing claimed C09 planning request");
   const outcome=await plan(context.request,context.grant,store.readArtifact.bind(store));
   expect((await store.completeOverview(row.id,async()=>outcome))?.outcome).toBe(outcome.status);
   expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
   return {row,outcome};
  };
  const users=Array.from({length:101},(_,i)=>`c09-help-submit-${i}`);
  await client.query("insert into \"user\"(id,name,email) select id,id,id||'@test.invalid' from unnest($1::text[]) as seeds(id)",[users]);
  const seed=async(id:string,count:number)=>{
   const original=id+"-original",control=id+"-unaffected";
   await topic(id);await topic(original);
   const ids=Array.from({length:count},(_,i)=>`${id}-duplicate-${String(i).padStart(3,"0")}`);
   await client.query("insert into forum_help_signals(id,kind,topic_id,proposed_original_topic_id,submitted_by_user_id) "+
    "select seed.id,'duplicate',$2,$3,seed.submitter from unnest($1::text[],$4::text[]) as seed(id,submitter)",
    [ids,id,original,users.slice(0,count)]);
   await client.query("insert into forum_help_signals(id,kind,topic_id,submitted_by_user_id,explanation) values($1,'needs-details',$2,$3,'synthetic unrelated pending signal')",[control,id,users[0]]);
   return {id,ids,control};
  };
  const snapshot=async(id:string)=>({
   topic:(await client.query("select is_solved,solution_version,best_answer_post_id from forum_topics where id=$1",[id])).rows[0],
   signals:(await client.query("select id,status,resolved_by_user_id,resolved_at from forum_help_signals where topic_id=$1 order by id",[id])).rows,
   history:(await client.query("select id,action from admin_history where target_type='topic' and target_id=$1 order by position",[id])).rows,
   notifications:(await client.query("select id,kind from forum_reply_notifications where topic_id=$1 order by id",[id])).rows,
  });
  const atLimit=await seed("c09-help-at-limit",100),overLimit=await seed("c09-help-over-limit",101);
  const before=await snapshot(atLimit.id),beforeOver=await snapshot(overLimit.id);
  expect(before.signals.filter(row=>row.status==="pending")).toHaveLength(101);
  expect(beforeOver.signals.filter(row=>row.status==="pending")).toHaveLength(102);
  const inspect=await planRequest("inspect_set_topic_solved",{topicId:atLimit.id});
  if(inspect.outcome.status!=="read-ok"||!inspect.outcome.artifact)throw Error("Expected native 100-signal inspection");
  expect(inspect.outcome.result).toMatchObject({target:{kind:"topic",id:atLimit.id},
   preconditions:expect.arrayContaining([{name:"affectedSignalIds",value:JSON.stringify(atLimit.ids)}])});
  const prepared=await planRequest("prepare_task",{mode:"single",targets:[{steps:[inspect.outcome.artifact.id]}]});
  if(prepared.outcome.status!=="read-ok"||!prepared.outcome.artifact)throw Error("Expected native 100-signal preparation");
  const write=await admitStep(actor,{version:1,tool:"set_topic_solved",requestId:crypto.randomUUID(),
   arguments:{taskId:prepared.outcome.artifact.id,targetIndex:0,stepIndex:0}});
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  const receipt=await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44");
  expect(receipt).toMatchObject({status:"committed",target:{kind:"topic",id:atLimit.id},changed:true,version:"1",supersededSignalIds:atLimit.ids});
  const after=await snapshot(atLimit.id);
  expect(after.topic).toEqual({...before.topic,is_solved:true,solution_version:1});
  const terminal=after.signals.filter(row=>row.status==="superseded");
  expect(terminal.map(row=>row.id)).toEqual(atLimit.ids);
  expect(terminal.every(row=>row.resolved_by_user_id===actor.userId&&row.resolved_at instanceof Date)).toBe(true);
  expect(after.signals.find(row=>row.id===atLimit.control)).toEqual(before.signals.find(row=>row.id===atLimit.control));
  expect(after.history).toEqual([{id:receipt?.eventId,action:"topic.solved"}]);
  expect(after.notifications).toEqual(before.notifications);
  const refused=await planRequest("inspect_set_topic_solved",{topicId:overLimit.id});
  expect(refused.outcome).toEqual({status:"conflict",code:"help-signal-set-too-large"});
  expect(await store.readPublished(refused.row.id,actor,refused.row.receiptRef,"43",async()=>true))
   .toEqual({status:"conflict",code:"help-signal-set-too-large"});
  expect((await client.query("select id from forum_control_request where grant_id=$1 and command_id is not null order by id",[actor.id])).rows)
   .toEqual([{id:write.row.id}]);
  expect(await snapshot(overLimit.id)).toEqual(beforeOver);
 });

 it("shares administrative solution semantics with the actual web route and preserves own history boundaries",async()=>{
  const web="stage-f-solution-web",connected="stage-f-solution-connected";
  await topic(web);await topic(connected);
  const actor=await grant();
  const notifications=async()=> (await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id in ($1,$2) order by id",[web,connected])).rows;
  const beforeNotifications=await notifications();
  for(const [op,intent,changed,version] of [
   ["set_best_answer","selectBestAnswer",true,"1"],["set_best_answer","selectBestAnswer",false,"1"],
   ["set_topic_solved","markSolved",true,"2"],
  ] as const){
   const write=await claimed(actor,connected,op);
   expect(await route("manager",web,{intent,operationScope:"any",postId:web+"-answer"})).toMatchObject({status:302});
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const actual=(await repository.readTopicFlagPreparation(connected))!,expected=(await repository.readTopicFlagPreparation(web))!;
   expect([actual.isSolved,actual.solutionVersion,actual.bestAnswerPostId===connected+"-answer"])
    .toEqual([expected.isSolved,expected.solutionVersion,expected.bestAnswerPostId===web+"-answer"]);
   const receipt=(await state(write.row.id)).result;
   expect(receipt).toMatchObject({changed,version,target:{kind:"topic",id:connected},supersededSignalIds:[]});
   if(changed)expect((await client.query("select action,target_id from admin_history where id=$1",[receipt.eventId])).rows)
    .toEqual([{action:op==="set_topic_solved"?"topic.solved":"topic.bestAnswerChanged",target_id:connected}]);
   else expect(receipt).not.toHaveProperty("eventId");
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  }
  expect((await events(connected)).map(e=>e.change.action)).toEqual((await events(web)).map(e=>e.change.action));
  expect((await events(connected)).map(e=>e.change.action)).toEqual(["topic.solved","topic.bestAnswerChanged"]);
  const already=await claimed(actor,connected,"set_topic_solved");
  expect(await store.completeTopicFlag(already.claim,client)).toMatchObject({outcome:"stale"});
  expect(await events(connected)).toHaveLength(2);
  expect(await notifications()).toEqual(beforeNotifications);
 });
 it("executes best answer, solved and flags causally without superseding an unprepared signal",async()=>{
  const id="stage-f-solution-causal",original=id+"-original";await topic(id);await topic(original);
  const actor=await grant();
  const signal=await forum.createHelpSignal({kind:"duplicate",topicId:id,actorId:"other",proposedOriginalTopicId:original});
  const task=await multi(actor,"compound",[[{topicId:id,op:"set_best_answer"},{topicId:id,op:"set_topic_solved"},{topicId:id,op:"close_topic"}]]);
  const versions=[];
  for(let index=0;index<3;index++){
   const write=await admitStep(actor,task.request(0,index));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   if(index<2)expect(receipt.supersededSignalIds).toEqual(index===0?[signal.id]:[]);
   versions.push(receipt.version);
  }
  expect(versions).toEqual(["1","2","1"]);
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({isSolved:true,bestAnswerPostId:id+"-answer",isClosed:true,solutionVersion:2});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("superseded");
  expect((await events(id)).map(e=>e.change.action)).toEqual(["topic.closed","topic.solved","topic.bestAnswerChanged"]);
 });
 it("rejects an author-owned best-answer ABA without fabricating administrative History",async()=>{
  const id="stage-f-solution-own-aba";await topic(id);
  const other=id+"-other-answer";
  await forum.createPost({id:other,topicId:id,authorId:"other",bodyRevision:{id:other+"-revision",originalContent:"second answer",sourceLocale:"en"}});
  await forum.selectBestAnswer(id,id+"-answer","author","own");
  const actor=await grant(),write=await claimed(actor,id,"set_topic_solved");
  await forum.selectBestAnswer(id,other,"author","own");
  await forum.selectBestAnswer(id,id+"-answer","author","own");
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({bestAnswerPostId:id+"-answer",solutionVersion:3,isSolved:false});
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"stale",code:"topic-solution-baseline-changed"});
  expect(await events(id)).toEqual([]);
 });
 it("refuses a newly arrived Help terminal effect and admits it only in a new preparation",async()=>{
  const id="stage-f-solution-signal-stale",original=id+"-original";await topic(id);await topic(original);
  const actor=await grant(),first=await claimed(actor,id,"set_best_answer");
  const signal=await forum.createHelpSignal({kind:"duplicate",topicId:id,actorId:"other",proposedOriginalTopicId:original});
  expect(await store.completeTopicFlag(first.claim,client)).toMatchObject({outcome:"stale"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({bestAnswerPostId:null,solutionVersion:0});
  expect(await events(id)).toEqual([]);
  const fresh=await claimed(actor,id,"set_best_answer");
  expect(await store.completeTopicFlag(fresh.claim,client)).toMatchObject({outcome:"committed"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("superseded");
  expect(await events(id)).toHaveLength(1);
 });
 it("preserves the exact replaced Help answer and rolls back signal, solution version and History with receipt failure",async()=>{
  const id="stage-f-solution-replacement";await topic(id);
  const alternative=id+"-alternative";
  await forum.createPost({id:alternative,topicId:id,authorId:"other",bodyRevision:{id:alternative+"-revision",originalContent:"alternative",sourceLocale:"en"}});
  await forum.selectBestAnswer(id,id+"-answer","author","own");
  await forum.markTopicSolved(id,"author","own");
  const signal=await forum.createHelpSignal({kind:"solution-outdated",topicId:id,actorId:"author",explanation:"stale solution"});
  const actor=await grant(),write=await claimed(actor,id,"set_best_answer",alternative);
  await client.query("create function reject_f_solution_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_solution_receipt before update on forum_control_request for each row execute function reject_f_solution_receipt()");
  try{
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readTopicFlagPreparation(id)).toMatchObject({bestAnswerPostId:id+"-answer",solutionVersion:2});
   expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
   expect((await repository.readPost(id+"-answer"))?.solutionModerationStatus).toBeNull();
   expect(await events(id)).toEqual([]);
  }finally{await client.query("drop trigger reject_f_solution_receipt on forum_control_request;drop function reject_f_solution_receipt()");}
  const fresh=await claimed(actor,id,"set_best_answer",alternative);
  expect(await store.completeTopicFlag(fresh.claim,client)).toMatchObject({outcome:"committed"});
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({bestAnswerPostId:alternative,solutionVersion:3});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("superseded");
  expect(await repository.readPost(id+"-answer")).toMatchObject({solutionModerationStatus:"outdated",solutionOutdatedReasonKind:"best-answer-replaced"});
  expect((await events(id))[0].change).toMatchObject({action:"topic.bestAnswerChanged",context:{before:id+"-answer",after:alternative}});
 });

 it.each(["correct_topic_title_locale","correct_post_locale"] as const)("shares actual web locale correction, revision CAS and History: %s",async op=>{
  const web="stage-f-locale-web-"+op,connected="stage-f-locale-connected-"+op;
  await topic(web);await topic(connected);
  const actor=await grant(),post=op==="correct_post_locale",webTarget=post?web+"-answer":web,target=post?connected+"-answer":connected;
  const read=(id:string)=>repository.readSourceLocalePreparation(id,post?id+"-answer":null);
  const revision=async(id:string)=>post?(await repository.readPost(id+"-answer"))!.body:(await repository.readTopic(id))!.title;
  const revisions=async(id:string)=>(await client.query(post
   ?"select id,original_content,source_locale from forum_post_revisions where post_id=$1"
   :"select id,original_content,source_locale from forum_topic_title_revisions where topic_id=$1",[post?id+"-answer":id])).rows;
  const historyFor=async(id:string)=>(await client.query("select id,action,actor_id,context from admin_history where target_id=$1 order by position",[id])).rows;
  const notifications=async()=>(await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id in ($1,$2) order by id",[web,connected])).rows;
  const beforeNotifications=await notifications();
  const original=await revision(connected);
  const translationTable=post?"forum_post_body_translations":"forum_topic_title_translations",key=post?"post_id":"topic_id";
  // Both identifiers are chosen from the fixed schema names above.
  await client.query("insert into "+translationTable+"("+key+",revision_id,target_locale,source_locale,translated_content,origin) values($1,$2,'de','en','historical translation','persistent_manual')",[target,original.id]);
  const translations=async()=>(await client.query("select revision_id,target_locale,source_locale,translated_content from "+translationTable+" where "+key+"=$1",[target])).rows;
  const retained=await translations();
  for(const locale of ["he","he","ru"]){
   const expected=(await read(web))!,baseline=(await read(connected))!,changed=baseline.sourceLocale!==locale;
   const write=await claimed(actor,connected,op,connected+"-answer",locale);
   expect(await route("manager",web,{intent:post?"correctPostSourceLocale":"correctTitleSourceLocale",operationScope:"any",
    ...(post?{postId:web+"-answer"}:{}),expectedRevisionId:expected.revisionId,sourceLocale:locale})).toMatchObject({status:302});
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const actual=(await read(connected))!,webActual=(await read(web))!,receipt=(await state(write.row.id)).result;
   expect(actual.sourceLocale).toBe(webActual.sourceLocale);
   expect(actual.sourceLocale).toBe(locale);
   expect(actual.revisionId===baseline.revisionId).toBe(!changed);
   expect(webActual.revisionId===expected.revisionId).toBe(!changed);
   expect(receipt).toMatchObject({changed,revisionId:actual.revisionId,target:{kind:post?"post":"topic",id:target}});
   expect(receipt).not.toHaveProperty("version");
   expect((await revision(connected)).originalContent).toBe(original.originalContent);
   expect((await revision(web)).originalContent).toBe(post?"PRIVATE answer":"Question "+web);
   if(changed){
    const h=(await historyFor(target)).at(-1),w=(await historyFor(webTarget)).at(-1);
    expect(h).toMatchObject({id:receipt.eventId,action:post?"post.sourceLocaleCorrected":"topic.sourceLocaleCorrected",actor_id:"manager",
     context:{before:baseline.sourceLocale,after:locale,previousRevisionId:baseline.revisionId,revisionId:actual.revisionId,...(post?{topicId:connected}:{})}});
    expect(w).toMatchObject({action:h.action,actor_id:h.actor_id,context:{before:expected.sourceLocale,after:locale,
     previousRevisionId:expected.revisionId,revisionId:webActual.revisionId,...(post?{topicId:web}:{})}});
   }else expect(receipt).not.toHaveProperty("eventId");
   expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
   expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  }
  expect(await historyFor(target)).toHaveLength(2);
  expect(await historyFor(webTarget)).toHaveLength(2);
  const all=await revisions(connected);
  expect(all).toHaveLength(3);
  expect(all).toContainEqual({id:original.id,original_content:original.originalContent,source_locale:original.sourceLocale});
  expect(await translations()).toEqual(retained);
  expect(retained).toEqual([{revision_id:original.id,target_locale:"de",source_locale:"en",translated_content:"historical translation"}]);
  expect(await notifications()).toEqual(beforeNotifications);
 });
 it("advances real title/post revisions causally across flag and best-answer steps",async()=>{
  const id="stage-f-locale-causal";await topic(id);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"correct_topic_title_locale",sourceLocale:"he"},
   {topicId:id,op:"correct_post_locale",sourceLocale:"ru"},{topicId:id,op:"set_best_answer"},
   {topicId:id,op:"correct_post_locale",sourceLocale:"he"},{topicId:id,op:"correct_topic_title_locale",sourceLocale:"ru"},
   {topicId:id,op:"close_topic"}]]);
  const receiptIds:string[]=[];
  for(let i=0;i<6;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   expect(receipt.changed).toBe(true);
   if(i===0||i===1||i===3||i===4)expect(receipt.revisionId).toBeTruthy();
   receiptIds.push(receipt.eventId);
  }
  const title=(await repository.readSourceLocalePreparation(id,null))!,post=(await repository.readSourceLocalePreparation(id,id+"-answer"))!;
  expect(title).toMatchObject({sourceLocale:"ru",isClosed:true,bestAnswerPostId:id+"-answer"});
  expect(post.sourceLocale).toBe("he");
  const actual=(await client.query("select id,action from admin_history where target_id in ($1,$2) order by position",[id,id+"-answer"])).rows;
  expect(actual.map(x=>x.id)).toEqual(receiptIds);
  expect(actual.map(x=>x.action)).toEqual(["topic.sourceLocaleCorrected","post.sourceLocaleCorrected","topic.bestAnswerChanged",
   "post.sourceLocaleCorrected","topic.sourceLocaleCorrected","topic.closed"]);
 });
 it("rejects stale own revisions, foreign and hidden posts, and rolls back immutable revision with receipt failure",async()=>{
  const id="stage-f-locale-stale",other=id+"-other";await topic(id);await topic(other);
  const actor=await grant();
  expect(await repository.readSourceLocalePreparation(id,other+"-answer")).toBeUndefined();
  const stale=await claimed(actor,id,"correct_post_locale");
  await forum.correctPostBodySourceLocale({topicId:id,postId:id+"-answer",expectedRevisionId:id+"-answer-body",sourceLocale:"ru",actorId:"other",scope:"own"});
  const changed=(await repository.readSourceLocalePreparation(id,id+"-answer"))!;
  await forum.correctPostBodySourceLocale({topicId:id,postId:id+"-answer",expectedRevisionId:changed.revisionId,sourceLocale:"en",actorId:"other",scope:"own"});
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"source-locale-baseline-changed"});
  const baseline=(await repository.readSourceLocalePreparation(id,id+"-answer"))!;
  const before=await client.query("select id from forum_post_revisions where post_id=$1 order by id",[id+"-answer"]);
  const rollback=await claimed(actor,id,"correct_post_locale");
  await client.query("create function reject_f_locale_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_locale_receipt before update on forum_control_request for each row execute function reject_f_locale_receipt()");
  try{
   expect(await store.completeTopicFlag(rollback.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readSourceLocalePreparation(id,id+"-answer")).toEqual(baseline);
   expect((await client.query("select id from forum_post_revisions where post_id=$1 order by id",[id+"-answer"])).rows).toEqual(before.rows);
  }finally{await client.query("drop trigger reject_f_locale_receipt on forum_control_request;drop function reject_f_locale_receipt()");}
  const hidden=await claimed(actor,id,"correct_post_locale");
  await client.query("update forum_posts set is_hidden=true,visibility_version=1,visibility_changed_at=clock_timestamp() where id=$1",[id+"-answer"]);
  expect(await repository.readSourceLocalePreparation(id,id+"-answer")).toBeUndefined();
  expect(await store.completeTopicFlag(hidden.claim,client)).toMatchObject({outcome:"denied"});
  expect((await client.query("select id from admin_history where target_id in ($1,$2)",[id,id+"-answer"])).rows).toEqual([]);
  const titleStale=await claimed(actor,other,"correct_topic_title_locale");
  await forum.correctTopicTitleSourceLocale({topicId:other,expectedRevisionId:other+"-title",sourceLocale:"ru",actorId:"author",scope:"own"});
  const title=(await repository.readSourceLocalePreparation(other,null))!;
  await forum.correctTopicTitleSourceLocale({topicId:other,expectedRevisionId:title.revisionId,sourceLocale:"en",actorId:"author",scope:"own"});
  expect(await store.completeTopicFlag(titleStale.claim,client)).toMatchObject({outcome:"stale",code:"source-locale-baseline-changed"});
  const titleHidden=await claimed(actor,other,"correct_topic_title_locale");
  await client.query("update forum_topics set is_hidden=true,visibility_version=1,visibility_changed_at=clock_timestamp() where id=$1",[other]);
  expect(await repository.readSourceLocalePreparation(other,null)).toBeUndefined();
  expect(await store.completeTopicFlag(titleHidden.claim,client)).toMatchObject({outcome:"denied"});
  expect((await client.query("select id from admin_history where target_id=$1",[other])).rows).toEqual([]);
 });

 it.each([false,true])("matches canonical web visibility, neutral History, and exact no-op versions (post=%s)",async post=>{
  const web="stage-f-visibility-web-"+post,connected="stage-f-visibility-connected-"+post;
  await topic(web);await topic(connected);
  const actor=await grant(),target=post?connected+"-answer":connected,webTarget=post?web+"-answer":web;
  const read=(id:string)=>repository.readVisibilityPreparation(id,post?id+"-answer":null);
  const historyFor=async(id:string)=>(await client.query("select id,action,actor_id,target_type,target_id,target_label,reason,context from admin_history where target_id=$1 order by position",[id])).rows;
  const preserved=async(id:string)=>(await client.query("select current_title_revision_id,is_solved,best_answer_post_id,solution_version from forum_topics where id=$1",[id])).rows;
  const notifications=async()=>(await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id in ($1,$2) order by id",[web,connected])).rows;
  const beforeNotifications=await notifications(),before=await preserved(connected);
  for(const hidden of [true,true,false,false]){
   const baseline=(await read(connected))!,webBase=(await read(web))!;
   const changed=baseline.targetHidden!==hidden;
   const op=post?(hidden?"hide_post":"restore_post"):(hidden?"hide_topic":"restore_topic");
   const reason=hidden?" moderation hide ":" moderation restore ";
   const write=await claimed(actor,connected,op,connected+"-answer","he",reason);
   const response=await route("manager",web,{intent:post?"setPostVisibility":"setTopicVisibility",editorActorId:"manager",
    hidden:String(hidden),expectedVisibilityVersion:String(webBase.targetVisibilityVersion),expectedRevisionId:webBase.targetRevisionId,
    reason,...(post?{postId:web+"-answer"}:{})});
   expect(response).toMatchObject({data:{operation:"contentVisibility",ok:true,hidden,changed}});
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const actual=(await read(connected))!,webActual=(await read(web))!,receipt=(await state(write.row.id)).result;
   expect(actual.targetHidden).toBe(hidden);expect(actual.targetHidden).toBe(webActual.targetHidden);
   expect(actual.targetRevisionId).toBe(baseline.targetRevisionId);
   expect(actual.targetVisibilityVersion).toBe(baseline.targetVisibilityVersion+(changed?1:0));
   expect(actual.targetVisibilityVersion).toBe(webActual.targetVisibilityVersion);
   expect(receipt).toMatchObject({changed,version:String(actual.targetVisibilityVersion),target:{kind:post?"post":"topic",id:target}});
   if(changed){
    const h=(await historyFor(target)).at(-1),w=(await historyFor(webTarget)).at(-1);
    const action=(post?"post":"topic")+(hidden?".hidden":".restored");
    expect(h).toMatchObject({id:receipt.eventId,action,actor_id:"manager",target_type:post?"post":"topic",target_id:target,reason:reason.trim(),
     context:{topicId:connected,...(post?{postId:target}:{}),before:!hidden,after:hidden,previousVersion:baseline.targetVisibilityVersion,
      version:actual.targetVisibilityVersion,observedRevisionId:baseline.targetRevisionId}});
    expect(w).toMatchObject({action,reason:reason.trim(),context:{topicId:web,...(post?{postId:webTarget}:{}),before:!hidden,after:hidden,
     previousVersion:webBase.targetVisibilityVersion,version:webActual.targetVisibilityVersion,observedRevisionId:webBase.targetRevisionId}});
    expect(h.target_label).not.toContain("Question");expect(h.target_label).not.toContain("PRIVATE");
   }else expect(receipt).not.toHaveProperty("eventId");
   expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
   expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  }
  expect(await historyFor(target)).toHaveLength(2);expect(await historyFor(webTarget)).toHaveLength(2);
  expect(await preserved(connected)).toEqual(before);
  expect(await notifications()).toEqual(beforeNotifications);
 });
 it("causally advances exact revision and visibility versions without restoring individually hidden posts with the topic",async()=>{
  const id="stage-f-visibility-causal";await topic(id);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"correct_topic_title_locale"},
   {topicId:id,op:"correct_post_locale"},{topicId:id,op:"hide_post"},{topicId:id,op:"hide_topic"},
   {topicId:id,op:"restore_topic"},{topicId:id,op:"restore_post"},{topicId:id,op:"set_best_answer"},
   {topicId:id,op:"close_topic"}]]);
  const versionReceipts:string[]=[];
  for(let i=0;i<8;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   expect(receipt.changed).toBe(true);
   if(i>=2)versionReceipts.push(receipt.version);
   if(i===3)expect(await repository.readTopicPage(id)).toBeUndefined();
   if(i===4){
    const restored=(await repository.readVisibilityPreparation(id,id+"-answer"))!;
    expect(restored).toMatchObject({topicHidden:false,targetHidden:true,targetVisibilityVersion:1,visibilityVersion:2});
    expect((await repository.readTopicPage(id))?.posts.find(p=>p.id===id+"-answer")).toMatchObject({kind:"hidden"});
   }
  }
  expect(versionReceipts).toEqual(["1","1","2","2","1","1"]);
  expect(await repository.readVisibilityPreparation(id,id+"-answer")).toMatchObject({topicHidden:false,targetHidden:false,
   targetVisibilityVersion:2,visibilityVersion:2,bestAnswerPostId:id+"-answer",isClosed:true});
  expect(await repository.readSourceLocalePreparation(id,id+"-answer")).toMatchObject({sourceLocale:"he"});
 });
 it("permits restoring a post while its topic remains hidden, and denies ordinary writes on still-hidden targets",async()=>{
  const id="stage-f-visibility-hidden";await topic(id);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"hide_topic"},
   {topicId:id,op:"hide_post"},{topicId:id,op:"restore_post"},{topicId:id,op:"close_topic"}]]);
  for(let i=0;i<3;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  }
  expect(await repository.readVisibilityPreparation(id,id+"-answer")).toMatchObject({topicHidden:true,targetHidden:false,targetVisibilityVersion:2});
  expect(await repository.readTopicPage(id)).toBeUndefined();
  const blocked=await admitStep(actor,task.request(0,3));
  expect(await store.completeTopicFlag(blocked.claim,client)).toMatchObject({outcome:"denied"});
  expect(await repository.readVisibilityPreparation(id,null)).toMatchObject({isClosed:false,topicHidden:true});
 });
 it("rejects visibility ABA, stale revision, foreign post and rolls back neutral History with the receipt",async()=>{
  const id="stage-f-visibility-stale",other=id+"-other";await topic(id);await topic(other);
  const actor=await grant();
  expect(await repository.readVisibilityPreparation(id,other+"-answer")).toBeUndefined();
  const stale=await claimed(actor,id,"hide_post");
  for(const hidden of [true,false]){
   const before=(await repository.readVisibilityPreparation(id,id+"-answer"))!;
   await forum.setPostVisibility({topicId:id,postId:id+"-answer",actorId:"manager",hidden,reason:"external",
    expectedVisibilityVersion:before.targetVisibilityVersion,expectedRevisionId:before.targetRevisionId});
  }
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"visibility-baseline-changed"});
  const revisionStale=await claimed(actor,other,"hide_topic");
  await forum.correctTopicTitleSourceLocale({topicId:other,actorId:"author",scope:"own",expectedRevisionId:other+"-title",sourceLocale:"he"});
  expect(await store.completeTopicFlag(revisionStale.claim,client)).toMatchObject({outcome:"stale",code:"visibility-baseline-changed"});
  const before=(await repository.readVisibilityPreparation(id,id+"-answer"))!;
  const historyBefore=(await client.query("select id from admin_history where target_id=$1 order by position",[id+"-answer"])).rows;
  const rollback=await claimed(actor,id,"hide_post"),topicRollback=await claimed(actor,other,"hide_topic");
  const topicBefore=(await repository.readVisibilityPreparation(other,null))!;
  const topicHistoryBefore=(await client.query("select id from admin_history where target_id=$1 order by position",[other])).rows;
  await client.query("create function reject_f_visibility_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_visibility_receipt before update on forum_control_request for each row execute function reject_f_visibility_receipt()");
  try{
   expect(await store.completeTopicFlag(rollback.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readVisibilityPreparation(id,id+"-answer")).toEqual(before);
   expect((await client.query("select id from admin_history where target_id=$1 order by position",[id+"-answer"])).rows).toEqual(historyBefore);
   expect(await store.completeTopicFlag(topicRollback.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readVisibilityPreparation(other,null)).toEqual(topicBefore);
   expect((await client.query("select id from admin_history where target_id=$1 order by position",[other])).rows).toEqual(topicHistoryBefore);
  }finally{await client.query("drop trigger reject_f_visibility_receipt on forum_control_request;drop function reject_f_visibility_receipt()");}
 });

 async function solvedHelp(id:string){
  await topic(id);
  await forum.selectBestAnswer(id,id+"-answer","author","own");
  await forum.markTopicSolved(id,"author","own");
 }
 it("shares canonical Help moderation and exact terminal signal effects with web",async()=>{
  const web="stage-f-mod-web",connected="stage-f-mod-connected";
  await solvedHelp(web);await solvedHelp(connected);
  const actor=await grant();
  const notifications=async()=>(await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id in ($1,$2) order by id",[web,connected])).rows;
  const beforeNotifications=await notifications();
  const makeSignals=async(id:string)=>[
   await forum.createHelpSignal({kind:"needs-review",topicId:id,actorId:"author",explanation:"PRIVATE review"}),
   await forum.createHelpSignal({kind:"solution-outdated",topicId:id,actorId:"other",explanation:"PRIVATE outdated"}),
  ];
  const [webSignals,signals]=[await makeSignals(web),await makeSignals(connected)];
  for(const [status,outdatedReason,intent,changed,affected] of [
   ["needs-review",null,"markSolutionNeedsReview",true,[signals[0].id]],
   ["needs-review",null,"markSolutionNeedsReview",false,[]],
   ["outdated","  Unsupported   release  ","markSolutionOutdated",true,[signals[1].id]],
   ["outdated","Unsupported release","markSolutionOutdated",false,[]],
   [null,null,"clearSolutionModeration",true,[]],
  ] as const){
   const baseline=(await repository.readHelpModerationPreparation(connected,status))!;
   const write=await claimed(actor,connected,"set_help_solution_moderation",connected+"-answer","he","unused",status,outdatedReason);
   expect(await route("manager",web,{intent,expectedBestAnswerPostId:web+"-answer",...(outdatedReason?{outdatedReason}:{})})).toMatchObject({status:302});
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   const actual=(await repository.readHelpModerationPreparation(connected,status))!,expected=(await repository.readHelpModerationPreparation(web,status))!;
   expect(actual.moderationStatus).toBe(expected.moderationStatus);expect(actual.moderationReason).toBe(expected.moderationReason);
   expect(actual.answerRevisionId).toBe(baseline.answerRevisionId);
   expect(actual.solutionVersion).toBe(baseline.solutionVersion);
   expect(receipt).toMatchObject({changed,version:actual.moderationPosition,target:{kind:"topic",id:connected},supersededSignalIds:affected});
   expect(actual.affectedSignalIds).toBe("[]");
   if(changed){
    expect(BigInt(receipt.version)).toBeGreaterThan(BigInt(baseline.moderationPosition));
    expect((await client.query("select id,action,reason,context from admin_history where id=$1",[receipt.eventId])).rows[0]).toMatchObject({
     action:"help.solutionModerationChanged",reason:status==="outdated"?"Unsupported release":null,
     context:{postId:connected+"-answer",before:baseline.moderationStatus,after:status}});
   }else {expect(receipt).not.toHaveProperty("eventId");expect(receipt.version).toBe(baseline.moderationPosition);}
   for(const [index,signal] of signals.entries())expect((await repository.readHelpSignal(signal.id))?.status)
    .toBe((await repository.readHelpSignal(webSignals[index].id))?.status);
   expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
   expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  }
  expect((await events(connected)).map(e=>e.change.action)).toEqual(["help.solutionModerationChanged","help.solutionModerationChanged","help.solutionModerationChanged"]);
  expect(await notifications()).toEqual(beforeNotifications);
 });
 it("keeps original History semantics for a terminal-only moderation effect",async()=>{
  const id="stage-f-mod-terminal-only";await solvedHelp(id);
  await forum.setHelpSolutionModeration(id,"needs-review",null,"manager",id+"-answer");
  // Seed a retained pending case at an already matching moderation state to
  // exercise the original writer's terminal-only branch, not a new submission path.
  const signalId=id+"-signal";
  await client.query("insert into forum_help_signals(id,kind,topic_id,target_post_id,submitted_by_user_id,explanation) values($1,'needs-review',$2,$3,'other','PRIVATE retained signal')",
   [signalId,id,id+"-answer"]);
  const before=(await repository.readHelpModerationPreparation(id,"needs-review"))!,actor=await grant();
  const write=await claimed(actor,id,"set_help_solution_moderation");
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  const receipt=(await state(write.row.id)).result;
  expect(receipt).toMatchObject({changed:true,version:before.moderationPosition,supersededSignalIds:[signalId]});
  expect(receipt).not.toHaveProperty("eventId");
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  expect((await repository.readHelpSignal(signalId))?.status).toBe("superseded");
  expect(await events(id)).toHaveLength(1);
 });
 it("causally advances moderation state, exact pending sets and native answer revision",async()=>{
  const id="stage-f-mod-causal";await solvedHelp(id);
  const needs=await forum.createHelpSignal({kind:"needs-review",topicId:id,actorId:"author",explanation:"review"});
  const outdated=await forum.createHelpSignal({kind:"solution-outdated",topicId:id,actorId:"other",explanation:"outdated"});
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"correct_post_locale"},
   {topicId:id,op:"set_help_solution_moderation",status:"needs-review"},
   {topicId:id,op:"set_help_solution_moderation",status:"outdated",outdatedReason:"New reason"},
   {topicId:id,op:"set_help_solution_moderation",status:null},{topicId:id,op:"close_topic"}]]);
  for(let i=0;i<5;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const receipt=(await state(write.row.id)).result;
   expect(receipt.changed).toBe(true);
   if(i===1||i===2||i===3)expect(receipt.supersededSignalIds).toEqual(i===1?[needs.id]:i===2?[outdated.id]:[]);
  }
  expect(await repository.readHelpModerationPreparation(id,null)).toMatchObject({moderationStatus:null,moderationReason:null,isClosed:true});
  expect(await repository.readSourceLocalePreparation(id,id+"-answer")).toMatchObject({sourceLocale:"he"});
  expect((await repository.readHelpSignal(needs.id))?.status).toBe("superseded");
  expect((await repository.readHelpSignal(outdated.id))?.status).toBe("superseded");
 });
 it("rejects new terminal effects, moderation ABA and hidden answers; rolls back signal and History with receipt failure",async()=>{
  const id="stage-f-mod-stale";await solvedHelp(id);
  const actor=await grant(),stale=await claimed(actor,id,"set_help_solution_moderation");
  const signal=await forum.createHelpSignal({kind:"needs-review",topicId:id,actorId:"other",explanation:"late signal"});
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"help-moderation-baseline-changed"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
  const before=(await repository.readHelpModerationPreparation(id,"needs-review"))!;
  const rollback=await claimed(actor,id,"set_help_solution_moderation");
  await client.query("create function reject_f_mod_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_mod_receipt before update on forum_control_request for each row execute function reject_f_mod_receipt()");
  try{
   expect(await store.completeTopicFlag(rollback.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readHelpModerationPreparation(id,"needs-review")).toEqual(before);
   expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
   expect(await events(id)).toEqual([]);
  }finally{await client.query("drop trigger reject_f_mod_receipt on forum_control_request;drop function reject_f_mod_receipt()");}
  const aba=await claimed(actor,id,"set_help_solution_moderation",id+"-answer","he","unused",null);
  await forum.setHelpSolutionModeration(id,"outdated","Old reason","manager",id+"-answer");
  await forum.setHelpSolutionModeration(id,null,null,"manager",id+"-answer");
  expect(await store.completeTopicFlag(aba.claim,client)).toMatchObject({outcome:"stale",code:"help-moderation-baseline-changed"});
  const hidden=await claimed(actor,id,"set_help_solution_moderation");
  await forum.setPostVisibility({topicId:id,postId:id+"-answer",actorId:"manager",hidden:true,expectedRevisionId:id+"-answer-body",expectedVisibilityVersion:0,reason:"hidden"});
  expect(await repository.readHelpModerationPreparation(id,"needs-review")).toBeUndefined();
  expect(await store.completeTopicFlag(hidden.claim,client)).toMatchObject({outcome:"denied"});
 });

 async function duplicateClaim(actor:ForumControlGrant,topicId:string,op:"confirm_help_duplicate"|"remove_help_duplicate"|"resolve_help_duplicate_appeal",
  args:{originalTopicId?:string;appealId?:string;resolution?:HelpDuplicateAppealResolution}={}){
  const task=await multi(actor,"single",[[{topicId,op,...args}]]);
  const request=task.request(0,0);
  return {...await admitStep(actor,request),request};
 }
 async function duplicateRelationship(topicId:string,originalId:string,withAppeal=false){
  await topic(topicId);await topic(originalId);
  await forum.confirmHelpDuplicate(topicId,originalId,"manager");
  const relationshipId=(await repository.readTopicPage(topicId))!.duplicateRelationshipId!;
  if(withAppeal)await forum.appealHelpDuplicate(topicId,"author","PRIVATE duplicate appeal",relationshipId);
  return {relationshipId,appealId:(await repository.readPendingHelpDuplicateAppeal(topicId))?.id??null};
 }
 async function duplicateHistory(id:string){
  return (await client.query("select id,position::text,action,context,reason from admin_history where target_id=$1 and action like 'help.duplicate%' order by position",[id])).rows;
 }
 async function duplicateState(id:string){
  return (await client.query("select id,original_topic_id,removed_at is not null as removed from forum_help_duplicate_relationships where duplicate_topic_id=$1 order by confirmed_at,id",[id])).rows;
 }
 async function appealState(id:string){
  return (await client.query("select status from forum_help_duplicate_appeals where id=$1",[id])).rows[0]?.status;
 }
 async function finishDuplicate(actor:ForumControlGrant,write:Awaited<ReturnType<typeof duplicateClaim>>){
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  const receipt=(await state(write.row.id)).result;
  expect(receipt.changed).toBe(true);
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  return receipt;
 }
 it("confirms and removes exact Help relationships with native web parity and terminal signal/appeal identity",async()=>{
  const web="stage-f-dup-web",connected="stage-f-dup-connected";
  const setup=async(id:string)=>{
   await topic(id);await topic(id+"-original");await topic(id+"-third");
   return [
    await forum.createHelpSignal({kind:"duplicate",topicId:id,actorId:"author",proposedOriginalTopicId:id+"-original"}),
    await forum.createHelpSignal({kind:"duplicate",topicId:id+"-original",actorId:"other",proposedOriginalTopicId:id+"-third"}),
    await forum.createHelpSignal({kind:"duplicate",topicId:id+"-third",actorId:"author",proposedOriginalTopicId:id}),
   ];
  };
  const webSignals=await setup(web),signals=await setup(connected),actor=await grant();
  const notifications=async()=>(await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id=any($1::text[]) order by id",
   [[web,connected,web+"-original",connected+"-original",web+"-third",connected+"-third"]])).rows;
  const beforeNotifications=await notifications();
  const confirm=await duplicateClaim(actor,connected,"confirm_help_duplicate",{originalTopicId:connected+"-original"});
  expect(await route("manager",web,{intent:"confirmHelpDuplicate",originalTopicId:web+"-original"})).toMatchObject({status:302});
  const first=await finishDuplicate(actor,confirm);
  const relationship=(await duplicateState(connected))[0],webRelationship=(await duplicateState(web))[0];
  expect(relationship).toMatchObject({id:first.relationshipId,original_topic_id:connected+"-original",removed:false});
  expect(webRelationship).toMatchObject({original_topic_id:web+"-original",removed:false});
  expect(first).toMatchObject({target:{kind:"topic",id:connected},appealId:null,appealOutcome:null,supersededSignalIds:signals.map(s=>s.id).sort()});
  for(const [i,signal] of signals.entries()){
   expect((await repository.readHelpSignal(signal.id))?.status).toBe("superseded");
   expect((await repository.readHelpSignal(webSignals[i].id))?.status).toBe("superseded");
  }
  expect((await duplicateHistory(connected))[0]).toMatchObject({id:first.eventId,position:first.version,action:"help.duplicateConfirmed",context:{relationshipId:first.relationshipId,originalTopicId:connected+"-original"}});
  const stale=await duplicateClaim(actor,connected,"remove_help_duplicate");
  await forum.appealHelpDuplicate(connected,"author","PRIVATE newly arrived appeal",relationship.id);
  await forum.appealHelpDuplicate(web,"author","PRIVATE equivalent appeal",webRelationship.id);
  const appealId=(await repository.readPendingHelpDuplicateAppeal(connected))!.id,webAppealId=(await repository.readPendingHelpDuplicateAppeal(web))!.id;
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"help-duplicate-baseline-changed"});
  expect(await appealState(appealId)).toBe("pending");
  expect((await duplicateState(connected))[0].removed).toBe(false);
  const remove=await duplicateClaim(actor,connected,"remove_help_duplicate");
  expect(await route("manager",web,{intent:"removeHelpDuplicate",expectedRelationshipId:webRelationship.id})).toMatchObject({status:302});
  const second=await finishDuplicate(actor,remove);
  expect(second).toMatchObject({relationshipId:relationship.id,appealId,appealOutcome:"accepted",supersededSignalIds:[],target:{kind:"topic",id:connected}});
  expect(await appealState(appealId)).toBe("accepted");expect(await appealState(webAppealId)).toBe("accepted");
  expect((await duplicateState(connected))[0].removed).toBe(true);expect((await duplicateState(web))[0].removed).toBe(true);
  const actual=await duplicateHistory(connected),expected=await duplicateHistory(web);
  expect(actual.map(x=>x.action)).toEqual(expected.map(x=>x.action));
  expect(actual[1]).toMatchObject({id:second.eventId,position:second.version,action:"help.duplicateRemoved",context:{
   relationshipId:relationship.id,originalTopicId:connected+"-original",resolvedAppeal:{id:appealId,outcome:"accepted"}}});
  expect(expected[1].context).toEqual({relationshipId:webRelationship.id,originalTopicId:web+"-original",resolvedAppeal:{id:webAppealId,outcome:"accepted"}});
  expect(JSON.stringify(actual)).not.toContain("PRIVATE");
  expect(await notifications()).toEqual(beforeNotifications);
 });
 it.each(["accepted","rejected"] as const)("shares exact %s appeal lifecycle with the actual web route, including hidden topic",async resolution=>{
  const web="stage-f-appeal-web-"+resolution,connected="stage-f-appeal-connected-"+resolution;
  const w=await duplicateRelationship(web,web+"-original",true),c=await duplicateRelationship(connected,connected+"-original",true);
  for(const id of [web,connected]){
   await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:true,reason:"moderation",expectedVisibilityVersion:0,expectedRevisionId:id+"-title"});
   await forum.setTopicVisibility({topicId:id+"-original",actorId:"manager",hidden:true,reason:"moderation",expectedVisibilityVersion:0,expectedRevisionId:id+"-original-title"});
   expect(await repository.readHelpDuplicatePreparation("remove_help_duplicate",id,null,null)).toBeUndefined();
  }
  const actor=await grant();
  const scoped=new URL(url);scoped.searchParams.set("options","-c search_path="+schema);
  const reads=createCanonicalReads({connectionString:scoped.href,ownerUserId:actor.userId,cursorSecret:"r3-help-fixture"});
  const attention=await reads.read("read_attention_signals",{group:"appeals"},actor);
  if(attention.status!=="read-ok")throw new Error("Expected native Help Attention");
  const projection=attention.result.projection as {cases:{id:string;topicId:string;topicTitle:string;topicUnavailable:boolean}[]};
  expect(projection.cases).toEqual(expect.arrayContaining([
   expect.objectContaining({id:c.appealId,topicId:connected,topicTitle:"",topicUnavailable:true}),
   expect.objectContaining({id:w.appealId,topicId:web,topicTitle:"",topicUnavailable:true})]));
  expect(JSON.stringify(projection)).not.toContain("Question "+connected);
  const write=await duplicateClaim(actor,connected,"resolve_help_duplicate_appeal",{appealId:c.appealId!,resolution});
  expect(await route("manager",web,{intent:resolution==="accepted"?"acceptHelpDuplicateAppeal":"rejectHelpDuplicateAppeal",expectedAppealId:w.appealId!})).toMatchObject({status:302});
  const receipt=await finishDuplicate(actor,write);
  expect(receipt).toMatchObject({target:{kind:"help-duplicate-appeal",id:c.appealId},relationshipId:c.relationshipId,appealId:c.appealId,appealOutcome:resolution,supersededSignalIds:[]});
  expect(await appealState(c.appealId!)).toBe(resolution);expect(await appealState(w.appealId!)).toBe(resolution);
  expect((await duplicateState(connected))[0].removed).toBe(resolution==="accepted");
  expect((await duplicateState(web))[0].removed).toBe(resolution==="accepted");
  const actual=await duplicateHistory(connected),expected=await duplicateHistory(web);
  expect(actual.map(x=>x.action)).toEqual(expected.map(x=>x.action));
  expect(actual[1]).toMatchObject({id:receipt.eventId,position:receipt.version,action:"help.duplicateAppealResolved",
   context:{relationshipId:c.relationshipId,originalTopicId:connected+"-original",appealId:c.appealId,resolution}});
  expect(await repository.readTopicPage(connected)).toBeUndefined();
  expect(await repository.readHelpDuplicatePreparation("resolve_help_duplicate_appeal",connected,null,c.appealId)).toBeUndefined();
 });
 it("causally combines original pin, duplicate confirmation and primary closure; rejects an unexplained changed appeal effect",async()=>{
  const id="stage-f-dup-causal",original=id+"-original";await topic(id);await topic(original);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:original,op:"pin_topic"},
   {topicId:id,op:"confirm_help_duplicate",originalTopicId:original},{topicId:id,op:"close_topic"}]]);
  for(let i=0;i<3;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  }
  const relation=(await duplicateState(id))[0];
  expect(relation).toMatchObject({original_topic_id:original,removed:false});
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({isClosed:true});
  await forum.appealHelpDuplicate(id,"author","PRIVATE appeal",relation.id);
  const appealId=(await repository.readPendingHelpDuplicateAppeal(id))!.id;
  const task2=await multi(actor,"compound",[[{topicId:id,op:"resolve_help_duplicate_appeal",appealId,resolution:"rejected"},
   {topicId:id,op:"remove_help_duplicate"}]]);
  const review=await admitStep(actor,task2.request(0,0));
  expect(await store.completeTopicFlag(review.claim,client)).toMatchObject({outcome:"committed"});
  const remove=await admitStep(actor,task2.request(0,1));
  expect(await store.completeTopicFlag(remove.claim,client)).toMatchObject({outcome:"stale",code:"causal-duplicate-effect-requires-preparation"});
  expect(await appealState(appealId)).toBe("rejected");
  expect((await duplicateState(id))[0].removed).toBe(false);
  const fresh=await duplicateClaim(actor,id,"remove_help_duplicate");
  expect(await route("manager",original,{intent:"unpinTopic"})).toMatchObject({status:302});
  const removed=await finishDuplicate(actor,fresh);
  expect(removed).toMatchObject({appealId:null,appealOutcome:null,relationshipId:relation.id,supersededSignalIds:[]});
 });
 it("advances a duplicate original's own committed title revision and visibility ABA without a live rebase",async()=>{
  const id="stage-f-dup-original-causal",original=id+"-original";await topic(id);await topic(original);
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:original,op:"correct_topic_title_locale"},
   {topicId:original,op:"hide_topic"},{topicId:original,op:"restore_topic"},
   {topicId:id,op:"confirm_help_duplicate",originalTopicId:original}]]);
  for(let i=0;i<4;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  }
  expect(await repository.readSourceLocalePreparation(original,null)).toMatchObject({sourceLocale:"he",visibilityVersion:2});
  expect((await duplicateState(id))[0]).toMatchObject({original_topic_id:original,removed:false});
 });
 it("serializes overlapping third-topic terminal signal effects in a compound goal",async()=>{
  const a="stage-f-dup-overlap-a",b=a+"-root",c="stage-f-dup-overlap-c",d=c+"-root";
  for(const id of [a,b,c,d])await topic(id);
  const signal=await forum.createHelpSignal({kind:"duplicate",topicId:c,actorId:"other",proposedOriginalTopicId:a});
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:a,op:"confirm_help_duplicate",originalTopicId:b},
   {topicId:c,op:"confirm_help_duplicate",originalTopicId:d}]]);
  expect(task.manifest.targets[0].steps[1].after).toEqual([0]);
  for(let i=0;i<2;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   expect((await state(write.row.id)).result.supersededSignalIds).toEqual(i===0?[signal.id]:[]);
  }
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("superseded");
  expect((await duplicateState(a))[0]).toMatchObject({original_topic_id:b,removed:false});
  expect((await duplicateState(c))[0]).toMatchObject({original_topic_id:d,removed:false});
 });
 it("rejects changed signal scope and duplicate relationship ABA, and preserves all native effects on receipt rollback",async()=>{
  const id="stage-f-dup-stale",original=id+"-original";await topic(id);await topic(original);
  const actor=await grant();
  const stale=await duplicateClaim(actor,id,"confirm_help_duplicate",{originalTopicId:original});
  const signal=await forum.createHelpSignal({kind:"duplicate",topicId:id,actorId:"other",proposedOriginalTopicId:original});
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"help-duplicate-baseline-changed"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
  expect(await duplicateState(id)).toEqual([]);
  const confirm=await duplicateClaim(actor,id,"confirm_help_duplicate",{originalTopicId:original});
  await forum.confirmHelpDuplicate(id,original,"manager");
  await forum.removeHelpDuplicate(id,"manager",(await duplicateState(id))[0].id);
  expect(await store.completeTopicFlag(confirm.claim,client)).toMatchObject({outcome:"stale",code:"help-duplicate-baseline-changed"});
  const rootAba="stage-f-dup-root-aba",rootOriginal=rootAba+"-original",rootOther=rootAba+"-other";
  for(const target of [rootAba,rootOriginal,rootOther])await topic(target);
  const rootClaim=await duplicateClaim(actor,rootAba,"confirm_help_duplicate",{originalTopicId:rootOriginal});
  await forum.confirmHelpDuplicate(rootOriginal,rootOther,"manager");
  await forum.removeHelpDuplicate(rootOriginal,"manager",(await duplicateState(rootOriginal))[0].id);
  expect(await store.completeTopicFlag(rootClaim.claim,client)).toMatchObject({outcome:"stale",code:"help-duplicate-baseline-changed"});
  expect(await duplicateState(rootAba)).toEqual([]);
  const other="stage-f-dup-rollback",otherOriginal=other+"-original";await topic(other);await topic(otherOriginal);
  const otherSignal=await forum.createHelpSignal({kind:"duplicate",topicId:other,actorId:"author",proposedOriginalTopicId:otherOriginal});
  const rollbackConfirm=await duplicateClaim(actor,other,"confirm_help_duplicate",{originalTopicId:otherOriginal});
  const removeId="stage-f-dup-rollback-remove",resolveId="stage-f-dup-rollback-resolve";
  const removeCase=await duplicateRelationship(removeId,removeId+"-original",true),resolveCase=await duplicateRelationship(resolveId,resolveId+"-original",true);
  const rollbackRemove=await duplicateClaim(actor,removeId,"remove_help_duplicate");
  const rollbackResolve=await duplicateClaim(actor,resolveId,"resolve_help_duplicate_appeal",{appealId:resolveCase.appealId!,resolution:"accepted"});
  await client.query("create function reject_f_duplicate_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_duplicate_receipt before update on forum_control_request for each row execute function reject_f_duplicate_receipt()");
  try{
   for(const write of [rollbackConfirm,rollbackRemove,rollbackResolve])
    expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await duplicateState(other)).toEqual([]);expect(await duplicateHistory(other)).toEqual([]);
   expect((await repository.readHelpSignal(otherSignal.id))?.status).toBe("pending");
   expect(await appealState(removeCase.appealId!)).toBe("pending");expect(await appealState(resolveCase.appealId!)).toBe("pending");
   for(const target of [removeId,resolveId]){
    expect((await duplicateState(target))[0].removed).toBe(false);
    expect(await duplicateHistory(target)).toHaveLength(1);
   }
  }finally{await client.query("drop trigger reject_f_duplicate_receipt on forum_control_request;drop function reject_f_duplicate_receipt()");}
 });

 async function signalClaim(actor:ForumControlGrant,topicId:string,signalId:string,resolution:HelpSignalResolution){
  const task=await multi(actor,"single",[[{topicId,op:"resolve_help_signal",signalId,resolution}]]);
  const request=task.request(0,0);
  return {...await admitStep(actor,request),request,task};
 }
 async function signalHistory(topicId:string){
  return (await client.query("select id,position::text,action,context,reason from admin_history where target_id=$1 and action='help.signalReviewed' order by position",[topicId])).rows;
 }
 async function nativeSignal(kind:HelpSignalKind,topicId:string,actorId:string,original?:string){
  clock=Math.max(clock,Date.now()+6000);
  return forum.createHelpSignal({kind,topicId,actorId,explanation:"PRIVATE signal explanation",...(original?{proposedOriginalTopicId:original}:{})});
 }
 async function retainedSignal(id:string,kind:HelpSignalKind,topicId:string,actorId:string,original:string|null=null,post:string|null=null){
  await client.query("insert into forum_help_signals(id,kind,topic_id,target_post_id,proposed_original_topic_id,submitted_by_user_id,explanation) values($1,$2,$3,$4,$5,$6,'PRIVATE retained signal')",
   [id,kind,topicId,post,original,actorId]);
  return id;
 }
 async function finishSignal(actor:ForumControlGrant,write:Awaited<ReturnType<typeof signalClaim>>){
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  const receipt=(await state(write.row.id)).result;
  expect(receipt.changed).toBe(true);
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  return receipt;
 }
 it.each((["needs-details","needs-review","solution-outdated","duplicate"] as const).flatMap(kind=>
  (["accepted","rejected"] as const).map(resolution=>({kind,resolution}))))("matches the web route for $kind/$resolution, exact signal sets and actual History",async({kind,resolution})=>{
  const setup=async(id:string)=>{
   if(kind==="needs-review"||kind==="solution-outdated")await solvedHelp(id);else await topic(id);
   if(kind==="duplicate"){await topic(id+"-original");await topic(id+"-third");}
   const current=await nativeSignal(kind,id,"author",kind==="duplicate"?id+"-original":undefined);
   const sibling=await nativeSignal(kind,id,"other",kind==="duplicate"?id+"-original":undefined);
   const extra=kind==="needs-review"||kind==="solution-outdated"
    ?await nativeSignal(kind==="needs-review"?"solution-outdated":"needs-review",id,"other")
    :kind==="duplicate"?await nativeSignal("duplicate",id+"-third","other",id):undefined;
   return {current,others:[sibling,...(extra?[extra]:[])]};
  };
  const id="stage-f-signal-"+kind+"-"+resolution,web=id+"-web";
  const connected=await setup(id),expected=await setup(web),actor=await grant();
  const notifications=async()=>(await client.query("select id,topic_id,kind from forum_reply_notifications where topic_id=any($1::text[]) order by id",[[id,web,id+"-original",web+"-original",id+"-third",web+"-third"]])).rows;
  const before=await notifications();
  const baseline=(await repository.readHelpSignalPreparation(id,connected.current.id,resolution))!;
  const affected=resolution==="rejected"?[]:connected.others.filter(s=>kind!=="needs-review"||s.kind==="needs-review").map(s=>s.id).sort();
  expect(JSON.parse(baseline.affectedSignalIds)).toEqual(affected);
  const write=await signalClaim(actor,id,connected.current.id,resolution);
  expect(await route("manager",web,{intent:resolution==="accepted"?"acceptHelpSignal":"rejectHelpSignal",signalId:expected.current.id})).toMatchObject({status:302});
  const receipt=await finishSignal(actor,write);
  const effect=resolution==="rejected"?"none":kind==="solution-outdated"?"outdated":kind;
  expect(receipt).toMatchObject({target:{kind:"help-signal",id:connected.current.id},signalKind:kind,signalOutcome:resolution,signalEffect:effect,supersededSignalIds:affected});
  expect(await repository.readHelpSignal(connected.current.id)).toMatchObject({status:resolution});
  for(const [i,sibling] of connected.others.entries()){
   const status=affected.includes(sibling.id)?"superseded":"pending";
   expect(await repository.readHelpSignal(sibling.id)).toMatchObject({status});
   expect(await repository.readHelpSignal(expected.others[i].id)).toMatchObject({status});
  }
  const actualTopic=(await repository.readTopicPage(id))!,webTopic=(await repository.readTopicPage(web))!;
  expect(actualTopic.needsDetails).toBe(webTopic.needsDetails);
  expect(actualTopic.needsDetails).toBe(effect==="needs-details");
  const answer=actualTopic.posts.find(p=>p.id===id+"-answer"),webAnswer=webTopic.posts.find(p=>p.id===web+"-answer");
  if(!answer||answer.kind==="hidden"||!webAnswer||webAnswer.kind==="hidden")throw new Error("Expected visible answers");
  expect(answer.solutionModerationStatus).toBe(webAnswer.solutionModerationStatus);
  expect(answer.solutionOutdatedReason).toBe(webAnswer.solutionOutdatedReason);
  expect(answer.solutionModerationStatus).toBe(effect==="needs-review"||effect==="outdated"?effect:null);
  expect(answer.solutionOutdatedReason).toBe(effect==="outdated"?"PRIVATE signal explanation":null);
  expect(actualTopic.duplicateOf?.id??null).toBe(effect==="duplicate"?id+"-original":null);
  expect(webTopic.duplicateOf?.id??null).toBe(effect==="duplicate"?web+"-original":null);
  expect(receipt.relationshipId).toBe(actualTopic.duplicateRelationshipId??null);
  const actualHistory=await signalHistory(id),webHistory=await signalHistory(web);
  expect(actualHistory).toHaveLength(1);expect(webHistory).toHaveLength(1);
  expect(actualHistory[0]).toMatchObject({id:receipt.eventId,position:receipt.version,action:"help.signalReviewed",context:{signalId:connected.current.id,kind,resolution}});
  expect(webHistory[0].context.resolution).toBe(resolution);
  expect(actualHistory[0].context.effect?.action??null).toBe(webHistory[0].context.effect?.action??null);
  if(effect==="duplicate")expect(actualHistory[0].context.effect.context).toEqual({relationshipId:receipt.relationshipId,originalTopicId:id+"-original"});
  if(effect==="outdated"||effect==="needs-review")expect(actualHistory[0].context.effect.context).toEqual({postId:id+"-answer",before:null,after:effect});
  if(effect==="needs-details")expect(actualHistory[0].context.effect.context).toEqual({before:false,after:true});
  expect(JSON.stringify(actualHistory)).not.toContain("PRIVATE");
  expect(JSON.stringify(receipt)).not.toContain("PRIVATE");
  expect(await notifications()).toEqual(before);
  expect(await repository.readHelpSignalPreparation(id,connected.current.id,resolution)).toBeUndefined();
  // The retained minimal receipt re-admits its canonical kind after the private task expires.
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.task.row.id]);
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  expect(await store.inspectTaskProgress(write.task.manifest.taskId,actor)).toMatchObject({coverage:"receipts-only"});
 });
 it("preserves the canonical superseded outcome and exact narrower duplicate scope when the proposed original is already a duplicate",async()=>{
  const setup=async(id:string)=>{
   for(const target of [id,id+"-original",id+"-root",id+"-other"])await topic(target);
   await forum.confirmHelpDuplicate(id+"-original",id+"-root","manager");
   const selected=await retainedSignal(id+"-signal","duplicate",id,"author",id+"-original");
   const sibling=await retainedSignal(id+"-sibling","duplicate",id,"other",id+"-original");
   const unaffected=await retainedSignal(id+"-unaffected","duplicate",id,"author",id+"-other");
   return {selected,sibling,unaffected};
  };
  const id="stage-f-signal-superseded",web=id+"-web",a=await setup(id),w=await setup(web),actor=await grant();
  const baseline=(await repository.readHelpSignalPreparation(id,a.selected,"accepted"))!;
  expect(baseline).toMatchObject({signalOutcome:"superseded",signalEffect:"none",affectedSignalIds:JSON.stringify([a.selected,a.sibling].sort())});
  const write=await signalClaim(actor,id,a.selected,"accepted");
  expect(await route("manager",web,{intent:"acceptHelpSignal",signalId:w.selected})).toMatchObject({status:302});
  const receipt=await finishSignal(actor,write);
  expect(receipt).toMatchObject({signalOutcome:"superseded",signalEffect:"none",relationshipId:null,supersededSignalIds:[a.selected,a.sibling].sort()});
  for(const [actual,expected,status] of [[a.selected,w.selected,"superseded"],[a.sibling,w.sibling,"superseded"],[a.unaffected,w.unaffected,"pending"]]){
   expect(await repository.readHelpSignal(actual)).toMatchObject({status});expect(await repository.readHelpSignal(expected)).toMatchObject({status});
  }
  expect(await duplicateState(id)).toEqual([]);
  expect((await signalHistory(id))[0]).toMatchObject({id:receipt.eventId,context:{resolution:"superseded"}});
  expect((await signalHistory(id))[0].context).not.toHaveProperty("effect");
 });
 it.each(["needs-details","needs-review","solution-outdated"] as const)("keeps the native already-applied %s superseded branch",async kind=>{
  const id="stage-f-signal-stale-label-"+kind,web=id+"-web";
  const setup=async(topicId:string)=>{
   if(kind==="needs-details"){
    await topic(topicId);
    const first=await nativeSignal(kind,topicId,"author");await forum.resolveHelpSignal(first.id,"manager","accepted");
   }else{
    await solvedHelp(topicId);
    await forum.setHelpSolutionModeration(topicId,kind==="needs-review"?"needs-review":"outdated",kind==="solution-outdated"?"Old reason":null,"manager",topicId+"-answer");
   }
   const selected=await retainedSignal(topicId+"-selected",kind,topicId,"other",null,kind==="needs-details"?null:topicId+"-answer");
   const sibling=await retainedSignal(topicId+"-sibling",kind,topicId,"author",null,kind==="needs-details"?null:topicId+"-answer");
   return {selected,sibling};
  };
  const a=await setup(id),w=await setup(web),actor=await grant(),write=await signalClaim(actor,id,a.selected,"accepted");
  expect(await route("manager",web,{intent:"acceptHelpSignal",signalId:w.selected})).toMatchObject({status:302});
  const receipt=await finishSignal(actor,write);
  expect(receipt).toMatchObject({signalOutcome:"superseded",signalEffect:"none",supersededSignalIds:kind==="needs-details"?[a.selected]:[a.selected,a.sibling].sort()});
  expect((await repository.readHelpSignal(a.sibling))?.status).toBe((await repository.readHelpSignal(w.sibling))?.status);
 });
 it("causally combines exact locale, two solution signal reviews, explicit moderation clear and closure",async()=>{
  const id="stage-f-signal-causal";await solvedHelp(id);
  const needs=await nativeSignal("needs-review",id,"author"),outdated=await nativeSignal("solution-outdated",id,"other");
  const actor=await grant(),task=await multi(actor,"compound",[[{topicId:id,op:"correct_post_locale"},
   {topicId:id,op:"resolve_help_signal",signalId:needs.id,resolution:"accepted"},
   {topicId:id,op:"resolve_help_signal",signalId:outdated.id,resolution:"accepted"},
   {topicId:id,op:"set_help_solution_moderation",status:null},{topicId:id,op:"close_topic"}]]);
  for(let i=0;i<5;i++){
   const write=await admitStep(actor,task.request(0,i));
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
   const result=(await state(write.row.id)).result;
   if(i===1||i===2)expect(result).toMatchObject({signalOutcome:"accepted",signalEffect:i===1?"needs-review":"outdated",supersededSignalIds:[]});
  }
  expect(await repository.readHelpModerationPreparation(id,null)).toMatchObject({moderationStatus:null,moderationReason:null,isClosed:true});
  expect(await repository.readSourceLocalePreparation(id,id+"-answer")).toMatchObject({sourceLocale:"he"});
 });
 it("fails stale before changed terminal scope, refuses hidden and foreign dependencies, and retains negative receipt kind",async()=>{
  const id="stage-f-signal-changed",foreign=id+"-foreign";await topic(id);await topic(foreign);
  const first=await nativeSignal("needs-details",id,"author"),actor=await grant();
  expect(await repository.readHelpSignalPreparation(foreign,first.id,"accepted")).toBeUndefined();
  const stale=await signalClaim(actor,id,first.id,"accepted");
  const second=await nativeSignal("needs-details",id,"other");
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"help-signal-baseline-changed"});
  expect((await state(stale.row.id)).result).toMatchObject({signalKind:"needs-details",status:"stale"});
  expect(await store.recordReceiptPublication(stale.row.id,actor,stale.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(stale.row.id,actor,stale.row.receiptRef,"44")).toMatchObject({status:"stale"});
  expect(await store.readPublishedWrite(stale.row.id,actor,stale.row.receiptRef,"44")).not.toHaveProperty("signalKind");
  expect(await repository.readTopicPage(id)).toMatchObject({needsDetails:false});
  expect((await repository.readHelpSignal(first.id))?.status).toBe("pending");
  expect((await repository.readHelpSignal(second.id))?.status).toBe("pending");
  const hidden=await signalClaim(actor,id,first.id,"rejected");
  await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:true,reason:"hidden",expectedVisibilityVersion:0,expectedRevisionId:id+"-title"});
  expect(await repository.readHelpSignalPreparation(id,first.id,"rejected")).toBeUndefined();
  expect(await store.completeTopicFlag(hidden.claim,client)).toMatchObject({outcome:"denied"});
  expect((await repository.readHelpSignal(first.id))?.status).toBe("pending");
  expect(await signalHistory(id)).toEqual([]);
 });
 it("uses the old selected-answer superseded branch and denies hidden answer/original dependencies",async()=>{
  const id="stage-f-signal-old-answer";await solvedHelp(id);
  await forum.createPost({id:id+"-replacement",topicId:id,authorId:"other",bodyRevision:{id:id+"-replacement-body",originalContent:"replacement",sourceLocale:"en"}});
  await forum.selectBestAnswer(id,id+"-replacement","author","own");
  const old=await retainedSignal(id+"-old","needs-review",id,"author",null,id+"-answer");
  const sibling=await retainedSignal(id+"-sibling","solution-outdated",id,"other",null,id+"-answer");
  const current=await nativeSignal("needs-review",id,"other"),actor=await grant();
  const write=await signalClaim(actor,id,old,"accepted"),receipt=await finishSignal(actor,write);
  expect(receipt).toMatchObject({signalOutcome:"superseded",signalEffect:"none",supersededSignalIds:[old,sibling].sort()});
  expect((await repository.readHelpSignal(current.id))?.status).toBe("pending");
  const hiddenAnswer=await signalClaim(actor,id,current.id,"accepted");
  await forum.setPostVisibility({topicId:id,postId:id+"-replacement",actorId:"manager",hidden:true,
   expectedRevisionId:id+"-replacement-body",expectedVisibilityVersion:0,reason:"hidden answer"});
  expect(await repository.readHelpSignalPreparation(id,current.id,"accepted")).toBeUndefined();
  expect(await store.completeTopicFlag(hiddenAnswer.claim,client)).toMatchObject({outcome:"denied"});
  const duplicate=id+"-duplicate",original=id+"-original";await topic(duplicate);await topic(original);
  const signal=await nativeSignal("duplicate",duplicate,"author",original);
  const hiddenOriginal=await signalClaim(actor,duplicate,signal.id,"rejected");
  await forum.setTopicVisibility({topicId:original,actorId:"manager",hidden:true,expectedRevisionId:original+"-title",expectedVisibilityVersion:0,reason:"hidden original"});
  expect(await repository.readHelpSignalPreparation(duplicate,signal.id,"rejected")).toBeUndefined();
  expect(await store.completeTopicFlag(hiddenOriginal.claim,client)).toMatchObject({outcome:"denied"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
  expect(await signalHistory(duplicate)).toEqual([]);
 });
 it("retains only attempted identity and canonical kind when an unresolved signal command expires, and reconciles without dispatch",async()=>{
  const id="stage-f-signal-expired";await topic(id);
  const signal=await nativeSignal("needs-details",id,"author"),actor=await grant();
  const write=await signalClaim(actor,id,signal.id,"accepted");
  await client.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.row.id]);
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.task.row.id]);
  await store.register({version:1,tool:"read_admin_overview",requestId:crypto.randomUUID(),arguments:{}},actor);
  expect((await state(write.row.id)).input).toEqual({signalKind:"needs-details",attemptedTarget:{kind:"help-signal",id:signal.id}});
  expect(await store.reconcileExpiredWrite(write.row.id,actor)).toMatchObject({outcome:"not-committed",code:"expired-attempt-closed"});
  expect((await state(write.row.id)).result).toMatchObject({status:"not-committed",signalKind:"needs-details"});
  expect((await state(write.row.id)).input).toBeNull();
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toMatchObject({status:"not-committed",attemptedTarget:{kind:"help-signal",id:signal.id}});
  expect(await store.inspectTaskProgress(write.task.manifest.taskId,actor)).toMatchObject({coverage:"receipts-only"});
  expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
  expect(await signalHistory(id)).toEqual([]);
 });
 it("rolls back accepted Help signal effects, all terminal siblings and History when receipt persistence fails",async()=>{
  const id="stage-f-signal-rollback";await solvedHelp(id);
  const current=await nativeSignal("solution-outdated",id,"author"),sibling=await nativeSignal("needs-review",id,"other");
  const actor=await grant(),write=await signalClaim(actor,id,current.id,"accepted");
  const before=await repository.readHelpSignalPreparation(id,current.id,"accepted");
  await client.query("create function reject_f_signal_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_signal_receipt before update on forum_control_request for each row execute function reject_f_signal_receipt()");
  try{
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readHelpSignalPreparation(id,current.id,"accepted")).toEqual(before);
   for(const signal of [current,sibling])expect((await repository.readHelpSignal(signal.id))?.status).toBe("pending");
   expect(await signalHistory(id)).toEqual([]);
  }finally{await client.query("drop trigger reject_f_signal_receipt on forum_control_request;drop function reject_f_signal_receipt()");}
 });

 const structureAuthorization=createHyperdriveAuthorization(url,()=>new Pool({connectionString:url,options:`-c search_path=${schema}`}));
 const structureWriter=new PostgresStructureWriter(pool,structureAuthorization);
 const moveReader=new PostgresForumStructureReader(pool,structureAuthorization,"manager");
 const moveWriter=new PostgresTopicMoveWriter(pool,structureAuthorization,"manager");
 async function structureVersion():Promise<string>{
  return (await client.query("select version::text from forum_structure_state where id=1")).rows[0].version;
 }
 async function structureWeb(op:StructureOperation,args:Record<string,string>,actorId="manager"){
  const context=new RouterContextProvider(),now=new Date();
  context.set(authSessionContext,{user:{id:actorId,name:actorId,email:actorId+"@test.invalid",emailVerified:true,createdAt:now,updatedAt:now},session:{id:"test",token:"test",userId:actorId,expiresAt:new Date(now.getTime()+60000),createdAt:now,updatedAt:now}});
  context.set(authorizationContext,structureAuthorization);context.set(forumStructureWriterContext,structureWriter);
  const intents={create_category:"createCategory",rename_category:"renameCategory",reorder_category:"reorderCategory",create_section:"createSection",rename_section:"renameSection",reorder_section:"reorderSection",reparent_section:"moveSection"} as const;
  const body=new FormData();body.set("intent",intents[op]);body.set("editorActorId",actorId);body.set("expectedStructureVersion",await structureVersion());
  for(const key of ["name","direction","targetCategoryId"])if(args[key]!==undefined)body.set(key,args[key]);
  if(op==="reparent_section")body.set("expectedCategoryId",(await readStructurePreparation(client,actorId,op,args)).parentCategoryId!);
  const request=new Request("https://forum.test/en/admin/forum",{method:"POST",headers:{Origin:"https://forum.test"},body});
  const response=op==="create_category"?await createCategoryAction({request,context}):
   args.categoryId?await adminCategoryAction({request,context,params:{categoryId:args.categoryId}}):
    await adminSectionAction({request,context,params:{sectionId:args.sectionId}});
  return response;
 }
 async function structureTask(actor:ForumControlGrant,ops:{op:StructureOperation;args:Record<string,string>}[]){
  const taskId=crypto.randomUUID(),steps:PreparedStep[]=[];
  for(const [index,{op,args}] of ops.entries()){
   const baseline=await readStructurePreparation(client,actor.userId,op,args);
   steps.push({inspectionId:crypto.randomUUID(),op,args:normalizeStructureInspectionArguments(op,args),summary:op,observedAt:new Date().toISOString(),
    target:{kind:op.endsWith("category")?"category":"section",id:baseline.resourceId},
    preconditions:Object.entries(baseline).map(([name,value])=>({name,value})),consequences:[],dependencies:["forum-structure"],
    ...(index?{after:Array.from({length:index},(_,i)=>i)}:{})});
  }
  const mode=ops.length===1?"single":"compound",targets=[{targetIndex:0,steps}];
  const digest=await sha256Text(canonicalJson({version:1,grantId:actor.id,mode,targets})),manifest={taskId,mode,targets,digest};
  const row=await store.register({version:1,tool:"prepare_task",requestId:crypto.randomUUID(),arguments:{mode,targets:[{steps:steps.map(s=>s.inspectionId)}]}},actor);
  expect(await store.accept(delivery(row))).not.toBeNull();expect(await store.claim(row.id)).not.toBeNull();
  expect(await store.completeOverview(row.id,async()=>({status:"read-ok",result:manifest,artifact:{id:taskId,data:manifest}}))).not.toBeNull();
  expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
  return {row,manifest,request:(i=0):TopicFlagWriteRequest=>({version:1,tool:ops[i].op,requestId:crypto.randomUUID(),arguments:{taskId,targetIndex:0,stepIndex:i}})};
 }
 async function structureCommand(actor:ForumControlGrant,op:StructureOperation,args:Record<string,string>){
  const task=await structureTask(actor,[{op,args}]),request=task.request(),write=await admitStep(actor,request);
  return {...write,task,request};
 }
 async function finishStructure(actor:ForumControlGrant,write:Awaited<ReturnType<typeof admitStep>>){
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  const receipt=(await state(write.row.id)).result;
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  if(receipt.changed){
   const event=(await client.query("select id,action,target_id,context from admin_history where id=$1",[receipt.eventId])).rows[0];
   expect(event).toMatchObject({id:receipt.eventId,target_id:receipt.target.id,context:{version:receipt.version,after:{sortPosition:receipt.sortPosition}}});
   if(receipt.neighborId)expect(event.context).toMatchObject({neighborId:receipt.neighborId,neighborAfterPosition:receipt.neighborPosition});
  }else expect(receipt).not.toHaveProperty("eventId");
  return receipt;
 }
 async function createFixtureCategory(name:string){
  return (await structureWriter.createCategory("manager",{name,expectedStructureVersion:await structureVersion()})).value;
 }
 async function createFixtureSection(categoryId:string,name:string){
  return (await structureWriter.createSection("manager",categoryId,{name,expectedStructureVersion:await structureVersion()})).value;
 }
 it("connects all seven ordinary structure operations with native web parity, exact IDs, positions, versions and History",async()=>{
  const actor=await grant();
  const connected=async(op:StructureOperation,args:Record<string,string>)=>{
   const write=await structureCommand(actor,op,args),receipt=await finishStructure(actor,write);
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
   return receipt;
  };
  const runWeb=async(op:StructureOperation,args:Record<string,string>)=>{
   const response=await structureWeb(op,args);
   expect(response.data).toMatchObject({ok:true});
   if(!("ok" in response.data)||!response.data.ok)throw new Error("Web structure command denied");
   return {value:"category" in response.data?response.data.category:response.data.value,
    version:response.data.structureVersion,changed:response.data.changed};
  };
  const a=await connected("create_category",{name:"  Stage F connected  "}),b=await runWeb("create_category",{name:"  Stage F web  "});
  expect(a).toMatchObject({target:{kind:"category"},changed:true,parentCategoryId:null});
  expect(b.value.name).toBe("Stage F web");expect(BigInt(b.version)).toBe(BigInt(a.version)+1n);
  const id=a.target.id,web=b.value.id;
  const row=(await client.query("select name,sort_position::text from forum_categories where id=$1",[id])).rows[0];
  expect(row).toEqual({name:"Stage F connected",sort_position:a.sortPosition});
  const renamed=await connected("rename_category",{categoryId:id,name:"Renamed"});
  expect(await runWeb("rename_category",{categoryId:web,name:"Renamed"})).toMatchObject({value:{name:"Renamed"},changed:true});
  expect(renamed.changed).toBe(true);
  const reorder=await connected("reorder_category",{categoryId:id,direction:"down"});
  expect(reorder).toMatchObject({changed:true,neighborId:web,sortPosition:b.value.sortPosition,neighborPosition:a.sortPosition});
  const webReorder=await runWeb("reorder_category",{categoryId:web,direction:"down"});
  expect(webReorder.value.sortPosition).toBe(reorder.sortPosition);
  const s=await connected("create_section",{categoryId:id,name:"Section"}),w=await runWeb("create_section",{categoryId:web,name:"Section"});
  expect(s).toMatchObject({target:{kind:"section"},parentCategoryId:id,sortPosition:w.value.sortPosition});
  const sId=s.target.id,wId=w.value.id;
  await createFixtureSection(id,"Sibling");await createFixtureSection(web,"Sibling");
  const sr=await connected("rename_section",{sectionId:sId,name:"Section renamed"});
  expect(sr.changed).toBe(true);expect(await runWeb("rename_section",{sectionId:wId,name:"Section renamed"})).toMatchObject({value:{name:"Section renamed"}});
  const ordered=await connected("reorder_section",{sectionId:sId,direction:"down"});
  expect(await runWeb("reorder_section",{sectionId:wId,direction:"down"})).toMatchObject({value:{sortPosition:ordered.sortPosition},changed:true});
  const dest=await createFixtureCategory("Destination"),webDest=await createFixtureCategory("Web destination");
  for(const [sectionId,topicId] of [[sId,"stage-f-structure-content"],[wId,"stage-f-structure-web-content"]]){
   await forum.createTopicWithInitialPost({id:topicId,sectionId,authorId:"author",
    titleRevision:{id:topicId+"-title",originalContent:"Structure retained question",sourceLocale:"en"},
    initialPost:{id:topicId+"-first",topicId,authorId:"author",bodyRevision:{id:topicId+"-body",originalContent:"Structure retained body",sourceLocale:"en"}}});
   await forum.createPost({id:topicId+"-answer",topicId,authorId:"other",bodyRevision:{id:topicId+"-answer-body",originalContent:"Retained answer",sourceLocale:"en"}});
  }
  const contentIds=["stage-f-structure-content","stage-f-structure-web-content"];
  const retained=async()=>({
   topics:(await client.query("select to_jsonb(t) value from forum_topics t where id=any($1::text[]) order by id",[contentIds])).rows,
   posts:(await client.query("select to_jsonb(p) value from forum_posts p where topic_id=any($1::text[]) order by id",[contentIds])).rows,
   notifications:(await client.query("select to_jsonb(n) value from forum_reply_notifications n where topic_id=any($1::text[]) order by id",[contentIds])).rows,
   moves:(await client.query("select id from admin_history where action='topic.moved' and target_id=any($1::text[])",[contentIds])).rows,
  });
  const beforeMove=await retained();
  const moved=await connected("reparent_section",{sectionId:sId,targetCategoryId:dest.id});
  expect(await runWeb("reparent_section",{sectionId:wId,targetCategoryId:webDest.id})).toMatchObject({value:{categoryId:webDest.id,sortPosition:moved.sortPosition},changed:true});
  expect(moved).toMatchObject({target:{id:sId},parentCategoryId:dest.id,changed:true});
  expect(await retained()).toEqual(beforeMove);
  const version=await structureVersion();
  const beforeNoop=(await client.query("select count(*)::text count from admin_history")).rows[0].count;
  for(const [op,args] of [
   ["rename_category",{categoryId:id,name:"Renamed"}],["reorder_category",{categoryId:webDest.id,direction:"down"}],
   ["rename_section",{sectionId:sId,name:"Section renamed"}],["reorder_section",{sectionId:sId,direction:"up"}],
   ["reparent_section",{sectionId:sId,targetCategoryId:dest.id}],
  ] as [StructureOperation,Record<string,string>][]) {
   expect(await connected(op,args)).toMatchObject({changed:false,version});
  }
  expect(await structureVersion()).toBe(version);
  expect((await client.query("select count(*)::text count from admin_history")).rows[0].count).toBe(beforeNoop);
 });
 it("uses actual structure receipts to advance independent facts and append positions within a compound goal",async()=>{
  const category=await createFixtureCategory("Compound"),section=await createFixtureSection(category.id,"First");
  const actor=await grant(),task=await structureTask(actor,[
   {op:"rename_category",args:{categoryId:category.id,name:"Compound renamed"}},
   {op:"create_section",args:{categoryId:category.id,name:"Second"}},
   {op:"create_section",args:{categoryId:category.id,name:"Third"}},
   {op:"rename_section",args:{sectionId:section.id,name:"First renamed"}},
  ]);
  let version=BigInt(await structureVersion());
  for(let i=0;i<4;i++){
   const receipt=await finishStructure(actor,await admitStep(actor,task.request(i)));
   expect(BigInt(receipt.version)).toBe(++version);
   if(i===1||i===2)expect(receipt.sortPosition).toBe(String(i));
  }
  expect((await client.query("select name,sort_position::text from forum_sections where category_id=$1 order by sort_position",[category.id])).rows)
   .toEqual([{name:"First renamed",sort_position:"0"},{name:"Second",sort_position:"1"},{name:"Third",sort_position:"2"}]);
 });
 it("refuses unapproved neighbor changes, global structure ABA, reserved containers and stale reparent",async()=>{
  const a=await createFixtureCategory("ABA"),b=await createFixtureCategory("Other"),actor=await grant();
  const failedCreate=await structureCommand(actor,"create_category",{name:"Never created"});
  await structureWriter.renameCategory("manager",b.id,{name:"New baseline",expectedStructureVersion:await structureVersion()});
  expect(await store.completeTopicFlag(failedCreate.claim,client)).toMatchObject({outcome:"stale"});
  expect(await store.recordReceiptPublication(failedCreate.row.id,actor,failedCreate.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(failedCreate.row.id,actor,failedCreate.row.receiptRef,"44")).toMatchObject({
   status:"stale",attemptedTarget:{kind:"category-collection",id:"ordinary-categories"}});
  await structureWriter.renameCategory("manager",b.id,{name:"Other",expectedStructureVersion:await structureVersion()});
  const stale=await structureCommand(actor,"rename_category",{categoryId:a.id,name:"Never"});
  await structureWriter.renameCategory("manager",b.id,{name:"Changed",expectedStructureVersion:await structureVersion()});
  await structureWriter.renameCategory("manager",b.id,{name:"Other",expectedStructureVersion:await structureVersion()});
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"structure-stale"});
  expect((await client.query("select name from forum_categories where id=$1",[a.id])).rows[0].name).toBe("ABA");
  const task=await structureTask(actor,[{op:"create_category",args:{name:"New neighbor"}},{op:"reorder_category",args:{categoryId:b.id,direction:"down"}}]);
  expect(await finishStructure(actor,await admitStep(actor,task.request(0)))).toMatchObject({changed:true});
  expect(await store.completeTopicFlag((await admitStep(actor,task.request(1))).claim,client)).toMatchObject({outcome:"stale"});
  const s=await createFixtureSection(a.id,"Existing"),move=await structureCommand(actor,"reparent_section",{sectionId:s.id,targetCategoryId:b.id});
  await structureWriter.moveSection("manager",s.id,{expectedCategoryId:a.id,targetCategoryId:b.id,expectedStructureVersion:await structureVersion()});
  expect(await store.completeTopicFlag(move.claim,client)).toMatchObject({outcome:"stale"});
  await expect(readStructurePreparation(client,"manager","rename_category",{categoryId:HELP_SOLUTIONS_CATEGORY_ID,name:"Forbidden"})).rejects.toBeInstanceOf(StructureNotFoundError);
  await expect(readStructurePreparation(client,"manager","rename_section",{sectionId:HELP_SOLUTIONS_SERVICE_SECTION_ID,name:"Forbidden"})).rejects.toBeInstanceOf(StructureNotFoundError);
  await expect(readStructurePreparation(client,"manager","reparent_section",{sectionId:s.id,targetCategoryId:HELP_SOLUTIONS_CATEGORY_ID})).rejects.toBeInstanceOf(StructureConflictError);
  expect((await structureWeb("rename_category",{categoryId:a.id,name:"Denied"},"other")).data).toMatchObject({error:"forbidden"});
  await client.query(`insert into "user"(id,name,email) values('structure-move-only','Move only','move-only@test.invalid'); insert into authz_roles(id,slug,display_name) values('structure-move-only','structure-move-only','Move only'); insert into authz_role_permissions(role_id,permission_key) values('structure-move-only','forum.topic.move'); insert into authz_user_roles(user_id,role_id) values('structure-move-only','structure-move-only')`);
  expect((await structureWeb("rename_section",{sectionId:s.id,name:"Denied"},"structure-move-only")).data).toMatchObject({error:"forbidden"});
 });
 it("rolls back structure mutation, native version and History together with a failed durable receipt",async()=>{
  const category=await createFixtureCategory("Rollback"),actor=await grant(),write=await structureCommand(actor,"create_section",{categoryId:category.id,name:"Never created"});
  const version=await structureVersion();
  await client.query("create function reject_f_structure_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_structure_receipt before update on forum_control_request for each row execute function reject_f_structure_receipt()");
  try{
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await structureVersion()).toBe(version);
   expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
   expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toMatchObject({
    status:"unavailable",attemptedTarget:{kind:"category",id:category.id}});
   expect((await client.query("select id from forum_sections where category_id=$1",[category.id])).rows).toEqual([]);
   expect((await client.query("select id from admin_history where action='section.created' and context->'after'->>'categoryId'=$1",[category.id])).rows).toEqual([]);
  }finally{await client.query("drop trigger reject_f_structure_receipt on forum_control_request;drop function reject_f_structure_receipt()");}
 });

 async function ordinaryTopic(id:string,sectionId:string){
  await forum.createTopicWithInitialPost({id,sectionId,authorId:"author",
   titleRevision:{id:id+"-title",originalContent:"PRIVATE move title",sourceLocale:"en"},
   initialPost:{id:id+"-first",topicId:id,authorId:"author",bodyRevision:{id:id+"-body",originalContent:"PRIVATE move body",sourceLocale:"en"}}});
  await forum.createPost({id:id+"-answer",topicId:id,authorId:"other",bodyRevision:{id:id+"-answer-body",originalContent:"PRIVATE move reply",sourceLocale:"en"}});
 }
 async function moveFixture(prefix:string){
  const a=await createFixtureCategory(prefix+" A"),b=await createFixtureCategory(prefix+" B");
  const from=await createFixtureSection(a.id,"Source"),to=await createFixtureSection(b.id,"Destination"),third=await createFixtureSection(b.id,"Third");
  return {a,b,from,to,third};
 }
 async function moveTask(actor:ForumControlGrant,ops:{op:TopicFlagWriteTool;args:Record<string,string>}[]){
  const taskId=crypto.randomUUID(),steps:PreparedStep[]=[];
  for(const {op,args} of ops){
   const topicId=args.topicId;
   const baseline=op==="move_topic"?await moveReader.prepareMove(actor.userId,topicId,args.targetSectionId):
    op==="reparent_section"?await readStructurePreparation(client,actor.userId,op,args):
    isVisibilityWriteTool(op)?await repository.readVisibilityPreparation(topicId,null):await repository.readTopicFlagPreparation(topicId);
   if(!baseline)throw new Error("Missing Move fixture preparation");
   const dependencies=op==="move_topic"?["topic:"+topicId,forumStructureReadDependency]:op==="reparent_section"?["forum-structure"]:["topic:"+topicId];
   const after=steps.flatMap((prior,index)=>taskDependenciesConflict(prior.dependencies,dependencies)?[index]:[]);
   steps.push({inspectionId:crypto.randomUUID(),op,args,summary:op,observedAt:new Date().toISOString(),
    target:{kind:op==="reparent_section"?"section":"topic",id:op==="reparent_section"?args.sectionId:topicId},
    preconditions:Object.entries(baseline).map(([name,value])=>({name,value})),dependencies,consequences:[],...(after.length?{after}:{})});
  }
  const mode=ops.length===1?"single":"compound",targets=[{targetIndex:0,steps}];
  const digest=await sha256Text(canonicalJson({version:1,grantId:actor.id,mode,targets})),manifest={taskId,mode,targets,digest};
  const row=await store.register({version:1,tool:"prepare_task",requestId:crypto.randomUUID(),arguments:{mode,targets:[{steps:steps.map(s=>s.inspectionId)}]}},actor);
  expect(await store.accept(delivery(row))).not.toBeNull();expect(await store.claim(row.id)).not.toBeNull();
  expect(await store.completeOverview(row.id,async()=>({status:"read-ok",result:manifest,artifact:{id:taskId,data:manifest}}))).not.toBeNull();
  expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
  return {row,manifest,request:(i=0):TopicFlagWriteRequest=>({version:1,tool:ops[i].op,requestId:crypto.randomUUID(),arguments:{taskId,targetIndex:0,stepIndex:i}})};
 }
 async function moveClaim(actor:ForumControlGrant,topicId:string,targetSectionId:string){
  const task=await moveTask(actor,[{op:"move_topic",args:{topicId,targetSectionId}}]),request=task.request();
  return {...await admitStep(actor,request),task,request};
 }
 const moveInput=(p:TopicMovePreparation)=>({expectedSectionId:p.oldSectionId,targetSectionId:p.targetSectionId,
  expectedStructureVersion:p.structureVersion,expectedLocationVersion:p.locationVersion});
 async function moveWeb(actorId:string,topicId:string,p:TopicMovePreparation){
  return route(actorId,topicId,{intent:"moveTopic",editorActorId:actorId,...moveInput(p)});
 }
 async function finishMove(actor:ForumControlGrant,write:Awaited<ReturnType<typeof admitStep>>){
  expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"committed"});
  const {moveVisibility,...receipt}=(await state(write.row.id)).result;
  expect(typeof moveVisibility).toBe("boolean");
  expect(await store.recordReceiptPublication(write.row.id,actor,write.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  return receipt;
 }
 async function moveHistory(id:string){
  return (await client.query("select id,context,target_label from admin_history where action='topic.moved' and target_id=$1 order by position",[id])).rows;
 }
 it.each([false,true])("moves ordinary topic with native web parity and preserved content, hidden=%s",async hidden=>{
  const {a,b,from,to}=await moveFixture("Move parity "+hidden),id="stage-f-move-"+hidden,web=id+"-web";
  await ordinaryTopic(id,from.id);await ordinaryTopic(web,from.id);
  if(hidden)for(const topicId of [id,web])await forum.setTopicVisibility({topicId,actorId:"manager",hidden:true,
   reason:"PRIVATE move reason",expectedVisibilityVersion:0,expectedRevisionId:topicId+"-title"});
  const ids=[id,web],retained=async()=>({
   topics:(await client.query("select to_jsonb(t)-'section_id'-'location_version' value from forum_topics t where id=any($1::text[]) order by id",[ids])).rows,
   posts:(await client.query("select to_jsonb(p) value from forum_posts p where topic_id=any($1::text[]) order by id",[ids])).rows,
   notifications:(await client.query("select to_jsonb(n) value from forum_reply_notifications n where topic_id=any($1::text[]) order by id",[ids])).rows,
  });
  const before=await retained(),actor=await grant(),write=await moveClaim(actor,id,to.id);
  const webBaseline=(await moveReader.prepareMove("manager",web,to.id))!;
  expect(await moveWeb("manager",web,webBaseline)).toMatchObject({data:{ok:true,changed:true,currentSectionId:to.id,locationVersion:"1"}});
  const receipt=await finishMove(actor,write);
  expect(receipt).toMatchObject({target:{kind:"topic",id},changed:true,version:"1",structureVersion:webBaseline.structureVersion,
   oldSectionId:from.id,currentSectionId:to.id,oldCategoryId:a.id,targetCategoryId:b.id,visibilityVersion:hidden?1:0,isHidden:hidden});
  expect(await retained()).toEqual(before);
  expect(await structureVersion()).toBe(webBaseline.structureVersion);
  const events=await moveHistory(id),webEvents=await moveHistory(web);
  expect(events).toHaveLength(1);expect(webEvents).toHaveLength(1);
  expect(events[0]).toMatchObject({id:receipt.eventId,target_label:"topic:"+id,context:{previousVersion:"0",version:"1",before:{sectionId:from.id,categoryId:a.id},after:{sectionId:to.id,categoryId:b.id}}});
  expect(events[0].context).toEqual(webEvents[0].context);
  expect(JSON.stringify(events)).not.toContain("PRIVATE");
  expect(JSON.stringify(receipt)).not.toContain("PRIVATE");
  expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
  const noOp=await finishMove(actor,await moveClaim(actor,id,to.id));
  expect(noOp).toMatchObject({changed:false,version:"1",structureVersion:receipt.structureVersion});
  expect(noOp).not.toHaveProperty("eventId");expect(await moveHistory(id)).toEqual(events);
  expect((await moveReader.prepareMove("manager",id,to.id))?.isHidden).toBe(hidden);
  if(hidden)expect(await repository.readTopicPage(id)).toBeUndefined();
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.task.row.id]);
  expect(await store.readPublishedWrite(write.row.id,actor,write.row.receiptRef,"44")).toEqual(receipt);
  expect(await store.inspectTaskProgress(write.task.manifest.taskId,actor)).toMatchObject({coverage:"receipts-only"});
 });
 it("supports explicit reparent, Move, closure and repeated Move causal effects without live rebase",async()=>{
  const {a,from,to,third}=await moveFixture("Move compound"),id="stage-f-move-causal";await ordinaryTopic(id,from.id);
  const actor=await grant(),task=await moveTask(actor,[
   {op:"reparent_section",args:{sectionId:to.id,targetCategoryId:a.id}},
   {op:"move_topic",args:{topicId:id,targetSectionId:to.id}},
   {op:"close_topic",args:{topicId:id}},
   {op:"move_topic",args:{topicId:id,targetSectionId:third.id}},
  ]);
  const reparent=await finishStructure(actor,await admitStep(actor,task.request(0)));
  const first=await finishMove(actor,await admitStep(actor,task.request(1)));
  expect(first).toMatchObject({version:"1",structureVersion:reparent.version,targetCategoryId:a.id});
  expect(await store.completeTopicFlag((await admitStep(actor,task.request(2))).claim,client)).toMatchObject({outcome:"committed"});
  const second=await finishMove(actor,await admitStep(actor,task.request(3)));
  expect(second).toMatchObject({version:"2",oldSectionId:to.id,oldCategoryId:a.id,currentSectionId:third.id,structureVersion:reparent.version});
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({isClosed:true,sectionId:third.id,locationVersion:"2"});
  const hide=await moveTask(actor,[{op:"hide_topic",args:{topicId:id,reason:"Hide before Move"}},
   {op:"move_topic",args:{topicId:id,targetSectionId:from.id}},{op:"restore_topic",args:{topicId:id,reason:"Restore after Move"}}]);
  expect(await store.completeTopicFlag((await admitStep(actor,hide.request(0))).claim,client)).toMatchObject({outcome:"committed"});
  const hidden=await finishMove(actor,await admitStep(actor,hide.request(1)));
  expect(hidden).toMatchObject({isHidden:true,visibilityVersion:1,version:"3",currentSectionId:from.id});
  expect(await store.completeTopicFlag((await admitStep(actor,hide.request(2))).claim,client)).toMatchObject({outcome:"committed"});
  expect(await repository.readTopicFlagPreparation(id)).toMatchObject({sectionId:from.id,locationVersion:"3",visibilityVersion:2});
 });
 it("rejects external location ABA, visibility ABA and structure ABA, reserved Help and hidden Move-only access",async()=>{
  const {a,from,to}=await moveFixture("Move stale"),id="stage-f-move-stale";await ordinaryTopic(id,from.id);
  const actor=await grant();
  const stale=await moveClaim(actor,id,to.id);
  await moveWriter.moveTopic("manager",id,moveInput((await moveReader.prepareMove("manager",id,to.id))!));
  await moveWriter.moveTopic("manager",id,moveInput((await moveReader.prepareMove("manager",id,from.id))!));
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale"});
  const vis=await moveClaim(actor,id,to.id);
  await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:true,reason:"Hide",expectedVisibilityVersion:0,expectedRevisionId:id+"-title"});
  await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:false,reason:"Restore",expectedVisibilityVersion:1,expectedRevisionId:id+"-title"});
  expect(await store.completeTopicFlag(vis.claim,client)).toMatchObject({outcome:"stale"});
  const str=await moveClaim(actor,id,to.id);
  await structureWriter.renameCategory("manager",a.id,{name:"ABA changed",expectedStructureVersion:await structureVersion()});
  await structureWriter.renameCategory("manager",a.id,{name:"Move stale A",expectedStructureVersion:await structureVersion()});
  expect(await store.completeTopicFlag(str.claim,client)).toMatchObject({outcome:"stale"});
  await expect(moveReader.prepareMove("manager",id,HELP_SOLUTIONS_SERVICE_SECTION_ID)).rejects.toBeInstanceOf(StructureConflictError);
  const help="stage-f-move-reserved";await topic(help);
  expect(await moveReader.prepareMove("manager",help,to.id)).toBeUndefined();
  await client.query(`insert into "user"(id,name,email) values('move-boundary','Move boundary','move-boundary@test.invalid');
   insert into authz_roles(id,slug,display_name) values('move-boundary','move-boundary','Move boundary');
   insert into authz_role_permissions(role_id,permission_key) values('move-boundary','forum.topic.move');
   insert into authz_user_roles(user_id,role_id) values('move-boundary','move-boundary')`);
  const visible=(await moveReader.prepareMove("move-boundary",id,to.id))!;
  expect(visible.isHidden).toBe(false);
  await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:true,reason:"PRIVATE hidden",expectedVisibilityVersion:2,expectedRevisionId:id+"-title"});
  expect(await moveReader.prepareMove("move-boundary",id,to.id)).toBeUndefined();
  expect(await moveWeb("move-boundary",id,visible)).toMatchObject({init:{status:404}});
  expect(await moveHistory(id)).toHaveLength(2);
 });
 it("rolls back Move, location version and History with receipt failure and retains only hidden admission on expiry",async()=>{
  const {from,to}=await moveFixture("Move rollback"),id="stage-f-move-rollback";await ordinaryTopic(id,from.id);
  const actor=await grant(),write=await moveClaim(actor,id,to.id),before=await moveReader.prepareMove("manager",id,to.id);
  await client.query("create function reject_f_move_receipt() returns trigger language plpgsql as $fault$begin if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new; end;$fault$; create trigger reject_f_move_receipt before update on forum_control_request for each row execute function reject_f_move_receipt()");
  try{
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await moveReader.prepareMove("manager",id,to.id)).toEqual(before);expect(await moveHistory(id)).toEqual([]);
  }finally{await client.query("drop trigger reject_f_move_receipt on forum_control_request;drop function reject_f_move_receipt()");}
  await forum.setTopicVisibility({topicId:id,actorId:"manager",hidden:true,reason:"Hide",expectedVisibilityVersion:0,expectedRevisionId:id+"-title"});
  const expired=await moveClaim(actor,id,to.id);
  await client.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1",[expired.row.id]);
  await client.query("update forum_control_request set artifact_expires_at=clock_timestamp()-interval '1 second' where id=$1",[expired.task.row.id]);
  await store.register({version:1,tool:"read_admin_overview",requestId:crypto.randomUUID(),arguments:{}},actor);
  expect((await state(expired.row.id)).input).toEqual({moveVisibility:true,attemptedTarget:{kind:"topic",id}});
  expect(await store.reconcileExpiredWrite(expired.row.id,actor)).toMatchObject({outcome:"not-committed"});
  expect((await state(expired.row.id)).result).toMatchObject({moveVisibility:true,status:"not-committed"});
  expect(await store.recordReceiptPublication(expired.row.id,actor,expired.row.receiptRef,"44")).not.toBeNull();
  const negative=await store.readPublishedWrite(expired.row.id,actor,expired.row.receiptRef,"44");
  expect(negative).toMatchObject({status:"not-committed",attemptedTarget:{kind:"topic",id}});
  expect(negative).not.toHaveProperty("moveVisibility");
  expect(await moveHistory(id)).toEqual([]);
 });
 it("records stale and revoked claims without any new domain effect",async()=>{
  const id="stage-d-stale";await topic(id);
  const actor=await grant();const stale=await claimed(actor,id);
  await forum.pinTopic(id,"manager");await forum.unpinTopic(id,"manager");
  expect(await store.completeTopicFlag(stale.claim,client)).toMatchObject({outcome:"stale",code:"topic-pin-baseline-changed"});
  expect(await history(id)).toHaveLength(2);
  const denied=await claimed(actor,id);
  await client.query("update forum_control_grant set revoked_at=timezone('UTC',clock_timestamp()) where id=$1",[actor.id]);
  expect(await store.completeTopicFlag(denied.claim,client)).toMatchObject({outcome:"denied"});
  expect(await history(id)).toHaveLength(2);
  expect(await repository.readTopicPinState(id)).toBe(false);
  await expect(store.claim(denied.row.id)).rejects.toThrow();
  await expect(store.inspect(denied.row.id,actor)).rejects.toThrow();
  const rebound=await grant();
  expect(await store.inspect(denied.row.id,rebound,true)).toMatchObject({outcome:"denied"});
  expect(await store.recordReceiptPublication(denied.row.id,rebound,denied.row.receiptRef,"44")).not.toBeNull();
  expect(await store.readPublishedWrite(denied.row.id,rebound,denied.row.receiptRef,"44")).toEqual({
   requestId:denied.row.id,taskId:denied.row.taskId,commandId:denied.row.commandId,op:"pin_topic",
   status:"denied",code:"write-admission-denied",attemptedTarget:{kind:"topic",id}});
  await expect(store.readPublishedWrite(denied.row.id,actor,denied.row.receiptRef,"44")).rejects.toThrow();
 });
 it("rejects replacement of the registered manifest even with a freshly valid digest",async()=>{
  const id="stage-d-manifest-original",replacement="stage-d-manifest-replacement";
  await topic(id);await topic(replacement);
  const actor=await grant();const first=await preparation(actor,id),second=await preparation(actor,replacement);
  const row=await store.registerWrite(first.request,actor);
  expect(await store.accept(delivery(row))).not.toBeNull();
  const claim=await store.claim(row.id);
  if(!claim)throw new Error("Expected one durable claim");
  expect(claim.attempt).toBe(1);
  const other=(await client.query("select artifact from forum_control_request where id=$1",[second.row.id])).rows[0].artifact;
  // A synthetic storage fault replaces the immutable task with another
  // otherwise valid same-grant manifest under the original taskId.
  other.taskId=first.request.arguments.taskId;
  await client.query("update forum_control_request set artifact=$2::jsonb where id=$1",[first.row.id,JSON.stringify(other)]);
  expect(await store.completeTopicFlag(claim,client)).toMatchObject({outcome:"stale",code:"prepared-step-unavailable"});
  expect(await repository.readTopicPinState(id)).toBe(false);
  expect(await repository.readTopicPinState(replacement)).toBe(false);
  expect(await history(id)).toEqual([]);
  expect(await history(replacement)).toEqual([]);
 });
 it.each(["history","receipt"] as const)("rolls back native pin and History if the %s boundary fails",async fault=>{
  const id="stage-d-failure-"+fault;await topic(id);
  const actor=await grant();const write=await claimed(actor,id);
  const table=fault==="history"?"admin_history":"forum_control_request";
  const operation=fault==="history"?"insert":"update";
  const body=fault==="history"?"raise exception 'synthetic History failure';":
   "if new.outcome='committed' and old.outcome is distinct from new.outcome then raise exception 'synthetic receipt failure'; end if; return new;";
  await client.query(`create function reject_d_effect() returns trigger language plpgsql as $$begin ${body}end$$;
   create trigger reject_d_effect before ${operation} on ${table} for each row execute function reject_d_effect()`);
  try{
   expect(await store.completeTopicFlag(write.claim,client)).toMatchObject({outcome:"unavailable",code:"write-rolled-back"});
   expect(await repository.readTopicPinState(id)).toBe(false);
   expect(await history(id)).toEqual([]);
   expect(await state(write.row.id)).toMatchObject({outcome:"unavailable",input:null});
   expect((await state(write.row.id)).result).not.toHaveProperty("changed");
   expect(await store.claim(write.row.id)).toBeNull();
   expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"unavailable"});
  }finally{await client.query(`drop trigger reject_d_effect on ${table};drop function reject_d_effect()`);}
 });
 it.each([true,false])("never retries or invents a rollback after ambiguous COMMIT (server committed=%s)",async serverCommitted=>{
  const id="stage-d-unknown-"+String(serverCommitted);await topic(id);
  const actor=await grant();const write=await claimed(actor,id);
  const worker=open();await worker.connect();
  const native=worker.query.bind(worker);
  // Fault is isolated to this request-local connection. If COMMIT is sent,
  // the database acknowledges it before the simulated lost acknowledgement.
  worker.query=((...args:unknown[])=>{
   if(args[0]==="COMMIT")return (async()=>{
    if(serverCommitted)await native("COMMIT");
    throw new Error("synthetic lost COMMIT acknowledgement");
   })();
   return Reflect.apply(native,worker,args);
  }) as typeof worker.query;
  try{
   await expect(new PostgresOverviewRequests(worker,config).completeTopicFlag(write.claim,worker))
    .rejects.toMatchObject({code:"commit-uncertain"});
  }finally{await worker.end();}
  expect(await store.claim(write.row.id)).toBeNull();
  expect(await store.registerWrite({...write.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id});
  expect(await repository.readTopicPinState(id)).toBe(serverCommitted);
  expect(await history(id)).toHaveLength(serverCommitted?1:0);
  const saved=await state(write.row.id);
  expect(saved.started_at).toBeInstanceOf(Date);
  if(serverCommitted)expect(saved).toMatchObject({outcome:"committed",result:{changed:true}});
  else expect(saved).toMatchObject({finished_at:null,outcome:null,result:null});
  await store.noteUncertain(write.claim);
  const observed=await store.inspect(write.row.id,actor);
  expect(observed?.code).toBe(serverCommitted?"topic-pin-changed":"write-unconfirmed");
  expect(observed?.outcome).toBe(serverCommitted?"committed":null);
  await client.query("update forum_control_request set expires_at=clock_timestamp()-interval '1 second' where id=$1",[write.row.id]);
  const reconciled=await store.reconcileExpiredWrite(write.row.id,actor);
  expect(reconciled).toMatchObject({outcome:serverCommitted?"committed":"not-committed"});
  expect(await store.completeTopicFlag(write.claim,client)).toBeNull();
  expect(await store.claim(write.row.id)).toBeNull();
  expect(await repository.readTopicPinState(id)).toBe(serverCommitted);
  expect(await history(id)).toHaveLength(serverCommitted?1:0);
 });
 it("preserves long native structure identities from real preflight through positive and negative published receipts",async()=>{
  const actor=await grant(),scoped=new URL(url);
  scoped.searchParams.set("options","-c search_path="+schema);
  const reads=createCanonicalReads({connectionString:scoped.href,ownerUserId:actor.userId,cursorSecret:"r5-structure-identities"});
  const plan=createPreflight(reads,"r5-structure-identities");
  const planRequest=async(tool:string,args:Record<string,unknown>)=>{
   const request:ReadTransportRequest={version:1,tool,requestId:crypto.randomUUID(),arguments:args};
   const row=await store.register(request,actor);
   expect(await store.accept(delivery(row))).not.toBeNull();expect(await store.claim(row.id)).not.toBeNull();
   const context=await store.readClaimed(row.id);if(!context)throw Error("Missing claimed planning request");
   const outcome=await plan(context.request,context.grant,store.readArtifact.bind(store));
   expect((await store.completeOverview(row.id,async()=>outcome))?.outcome).toBe(outcome.status);
   expect(await store.recordReceiptPublication(row.id,actor,row.receiptRef,"43")).not.toBeNull();
   return outcome;
  };
  const prepare=async(op:StructureOperation,args:Record<string,string>)=>{
   const inspection=await planRequest("inspect_"+op,args);
   if(inspection.status!=="read-ok"||!inspection.artifact)throw Error("Expected valid native inspection");
   const prepared=await planRequest("prepare_task",{mode:"single",targets:[{steps:[inspection.artifact.id]}]});
   if(prepared.status!=="read-ok"||!prepared.artifact)throw Error("Expected valid native preparation");
   const request:TopicFlagWriteRequest={version:1,tool:op,requestId:crypto.randomUUID(),
    arguments:{taskId:prepared.artifact.id,targetIndex:0,stepIndex:0}};
   return {inspection,prepared,request};
  };
  // Repeated scalars deliberately keep legacy text IDs compressible in the
  // existing PostgreSQL btree indexes; no schema or native writer change.
  const ids=["a".repeat(2048),"😀".repeat(1025),"🚀".repeat(2048)];
  const longParent="p".repeat(2049),shortSection="r5-long-parent-child";
  for(const id of [...ids,longParent])await client.query(
   "insert into forum_categories(id,name,sort_position) select $1,$2,coalesce(max(sort_position),-1)+1 from forum_categories where id<>$3",
   [id,"Legacy structure",HELP_SOLUTIONS_CATEGORY_ID]);
  await client.query("insert into forum_sections(id,category_id,name,sort_position) values($1,$2,$3,0)",[shortSection,longParent,"Child"]);
  for(const id of ids){
   const initial=await prepare("rename_category",{categoryId:id,name:"Renamed legacy structure"});
   expect(initial.inspection.result).toMatchObject({target:{kind:"category",id},args:{categoryId:id}});
   expect(initial.prepared.result).toMatchObject({targets:[{steps:[{target:{kind:"category",id},args:{categoryId:id}}]}]});
   const write=await admitStep(actor,initial.request);
   expect((await state(write.row.id)).input).toMatchObject({attemptedTarget:{kind:"category",id}});
   expect(await finishStructure(actor,write)).toMatchObject({target:{kind:"category",id},changed:true});
   expect(await store.registerWrite({...initial.request,requestId:crypto.randomUUID()},actor)).toMatchObject({id:write.row.id,outcome:"committed"});
   const stale=await prepare("rename_category",{categoryId:id,name:"Never committed"});
   const admitted=await admitStep(actor,stale.request);
   await structureWriter.renameCategory("manager",id,{name:"Native change",expectedStructureVersion:await structureVersion()});
   expect(await store.completeTopicFlag(admitted.claim,client)).toMatchObject({outcome:"stale",code:"structure-stale"});
   expect(await store.recordReceiptPublication(admitted.row.id,actor,admitted.row.receiptRef,"44")).not.toBeNull();
   expect(await store.readPublishedWrite(admitted.row.id,actor,admitted.row.receiptRef,"44")).toMatchObject({
    status:"stale",attemptedTarget:{kind:"category",id}});
   expect((await client.query("select name from forum_categories where id=$1",[id])).rows[0].name).toBe("Native change");
  }
  // Valid section ID with a native parent outside the model boundary must
  // fail before issuing a ready inspection/preparation, not at registration.
  expect((await readStructurePreparation(client,actor.userId,"rename_section",{sectionId:shortSection,name:"New child"})).parentCategoryId).toBe(longParent);
  const rejected=await planRequest("inspect_rename_section",{sectionId:shortSection,name:"New child"});
  expect(rejected).toMatchObject({status:"conflict",code:"structure-identity-out-of-range"});
  expect(rejected).not.toHaveProperty("artifact");
  for(const id of [longParent,"😀".repeat(2049)])expect(isReadTransportRequest({
   version:1,tool:"inspect_rename_category",requestId:crypto.randomUUID(),arguments:{categoryId:id,name:"New"}})).toBe(false);
 });

});
