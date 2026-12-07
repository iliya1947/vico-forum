import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createComplaintVerifiedRelease, ComplaintVerifiedReleaseUnavailable } from "../app/forum-control/complaint-verified-release.mjs";
import { createComplaintOrchestratorLedger } from "../app/forum-control/complaint-orchestrator-ledger.mjs";

const [plannerFile,bridgeFile,catalogFile,ajvFile,coordinatorFile,adapterFile,domainFile,tsFile,directFile] = process.argv.slice(2);
if (!directFile || process.argv.length !== 11) throw new Error(
  "Usage: node check-complaint-orchestrator-ledger.mjs PLANNER_MJS BRIDGE_MJS CATALOG_MJS AJV_ENTRY COORDINATOR_MJS NATIVE_ADAPTER_TS COMPLAINT_DOMAIN_TS TYPESCRIPT_ENTRY DIRECT_AUTH_TS");
const modules = await Promise.all([plannerFile,bridgeFile,catalogFile,ajvFile,coordinatorFile].map(f => import(pathToFileURL(f).href)));
const [{createSingleComplaintPlanning},{createForumControlPublicationBridge},{listToolsForScopes},{default:Ajv},{createComplaintReleaseDependencies}] = modules;
const ts = createRequire(import.meta.url)(tsFile);
function loadTS(path, imports = {}) {
  const js = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", js)(name => {
    assert.ok(Object.hasOwn(imports, name), "Unexpected runtime dependency " + name);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}
const schema = new Map(listToolsForScopes(["forum.control.read"]).map(t => [t.name,t]));
const ajv = new Ajv({ schemaId:"auto" });
const validate = (direction,name,value) => ajv.validate(schema.get(name)[direction+"Schema"],value);
const planner = createSingleComplaintPlanning(validate);

const canonical = value => Array.isArray(value) ? "["+value.map(canonical).join(",")+"]" :
  value !== null && typeof value === "object" ? "{"+Object.keys(value).sort().map(k => JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}" :
  JSON.stringify(value);
const digest = value => createHash("sha256").update(canonical(value)).digest("hex");
const eq = (a,b) => canonical(a) === canonical(b);
const id = n => n.toString(16).padStart(8,"0")+"-1234-4000-8000-000000000000";
const scope = Object.freeze({ grantId:"g",userId:"u",sessionId:"s" });
const other = Object.freeze({ ...scope,sessionId:"different" });
const request = (n,tool,args) => ({version:1,tool,requestId:id(n),arguments:args});
const rows = new Map(), published = new Map(), observations = [];
let version=4, pgNow=100, clock=1000, inTx=false, locked=false, revoke=false, revokeDuring=false,
  expireDuring=false, permit=true, reprojections=0, queryCount=0, nativeReads=0, isolation="repeatable read", lastGraph=null, verifyHook=null, directCalls=0;
const syntheticNative = () => ({ caseId:"case",caseVersion:version,caseState:"open",targetId:"private-target",
  initialDecisionId:null,initialOutcome:null,priorityOverride:null,appeals:"[]",reasons:'["spam"]',
  recipientCount:2,settingsVersion:null,weights:null });
const ctx = { ...scope, async inspect(args) { return { args: { caseId: args.caseId.trim(), outcome: args.outcome, reasoning: args.reasoning.trim() },baseline:syntheticNative() }; }, async artifact(aid) {
  return [...rows.values()].find(r => r.artifact_id===aid)?.artifact ?? null;
} };

async function retain(req,n) {
  const outcome = await planner(req,ctx);
  assert.equal(outcome.result.status,"read-ok");
  const {result,artifact} = outcome;
  const row = { scope, id:req.requestId, receipt_ref:id(n+100),receipt_comment_id:String(n+999),tool:req.tool,input:req.arguments,
    digest:digest(req), outcome:result.status,outcome_code:result.code,result,artifact,artifact_id:artifact?.inspectionId??artifact?.taskId??null,
    request_expires:"140.000000",artifact_expires:artifact?"200.000000":null, finalized:true };
  rows.set(row.id,row);
  published.set(row.receipt_comment_id,{ version:1,kind:"receipt",requestId:row.id,ref:row.receipt_ref });
  return row;
}
const inspect = await retain(request(1,"inspect_decide_complaint",{caseId:" case ",reasoning:"  private-reasoning  ",outcome:"confirmed"}),1);
const prep = await retain(request(2,"prepare_task",{mode:"single",targets:[{steps:[inspect.artifact_id]}]}),2);
const status = await retain(request(3,"read_task_status",{taskId:prep.artifact_id}),3);
const publication = row => ({ requestId:row.id,ref:row.receipt_ref,commentId:row.receipt_comment_id });
function snap(row,artifact=false) { return { tool:row.tool,
  request:{version:1,tool:row.tool,requestId:row.id,arguments:structuredClone(row.input)},result:structuredClone(row.result),
  ...(artifact ? { artifact:structuredClone(row.artifact) } : {}) }; }

const db = { async query(sql,args) {
  assert(inTx && locked, "Must acquire current native locks first");
  if (sql === "show transaction_isolation") return { rows:[{ transaction_isolation:isolation }] };
  if (sql.startsWith("select c.id")) {
    assert.deepEqual(args,["case"]);
    nativeReads++;
    return { rows:[{ id:"case", version, state:"open", target_id:"private-target",
      initial_decision_id:null, priority_override:null, has_appeals:false, recipient_count:2, reasons:["spam"] }] };
  }
  assert(sql.startsWith("select ") && sql.includes("from forum_control_request") &&
    sql.includes("grant_id=$1 and owner_id=$2 and session_id=$3") && sql.includes("clock_timestamp()"));
  queryCount++;
  const [grantId,userId,sessionId,needle,artifactId] = args;
  const all=[...rows.values()].filter(row => row.finalized && typeof row.receipt_comment_id==="string" &&
    eq(row.scope,{grantId,userId,sessionId}) && (sql.includes("artifact_id=$4") ? row.artifact_id===needle : row.id===needle) &&
    (artifactId===undefined || row.artifact_id===artifactId && Number(row.artifact_expires)>pgNow));
  return { rows:all.map(row => ({ ...structuredClone(row), accepted_at:true, finished_at:true,
    request_expired:Number(row.request_expires)<=pgNow,
    artifact_expired:row.artifact_expires===null ? null : Number(row.artifact_expires)<=pgNow,
    request_live:Number(row.request_expires)>pgNow,
    artifact_live:row.artifact_expires===null ? null : Number(row.artifact_expires)>pgNow })) };
} };
async function transact(work) {
  assert.equal(inTx,false);
  inTx=true;
  try { return await work(db); }
  finally { inTx=false;locked=false; }
}
const native = loadTS(adapterFile, {
  "../../db/hyperdrive-authorization": {}, "../../db/hyperdrive-complaint-queue": {},
  "../../db/hyperdrive-complaint-review": {}, "../../db/complaints-domain": loadTS(domainFile),
  "../../db/authorization-repository": { async effectivePermission(connection,user,permission,owner) {
    assert.equal(connection,db); assert.equal(user,scope.userId); assert.equal(owner,scope.userId);
    assert.equal(permission,"forum.complaint.review"); assert(inTx && locked);
    return permit;
  } },
  "../../db/postgres-deadlines": { createWebClient() { assert.fail("Unexpected new connection"); } },
  "../../db/user-measure-admin-forum": {}, "../localization/registry": {},
  "./delegation-admission.server": {}, "./delegation-store.server": {}, "./oauth-read-scope": {},
});
const { createNativeComplaintTaskReprojector } = loadTS(
  new URL("../app/forum-control/complaint-task-reprojection.server.ts", import.meta.url), {
    "./complaint-native-read.server":native,
    "../authorization/owner":{ isBoundOwner(actor,configured) { return actor===scope.userId && configured===scope.userId; } },
  });
const reproject = createNativeComplaintTaskReprojector({ client:db, lifecycle:{
  assertConnection(connection) { assert.equal(connection,db); },
  ownsCurrentWork() { return inTx && locked; },
}, ownerUserId:scope.userId, planner });
const bridge = createForumControlPublicationBridge({
  async verifyRequestWebhook() { assert.fail("No webhooks in this retained receipt test"); },
  async verifyComment(cid,envelope) {
    assert.equal(inTx,false,"App readback must be outside native locks");
    observations.push([cid,structuredClone(envelope)]);
    verifyHook?.(cid,envelope);
    return published.has(cid) && eq(published.get(cid),envelope);
  },
});
const coordinator = createComplaintReleaseDependencies({
  transact, now:()=>clock,
  async lockGrant(connection,who) {
    assert.equal(connection,db);
    assert(inTx);
    if (revoke) return null;
    locked=true;
    return who;
  },
  async assertOwningRelease(connection,who) { return connection===db && inTx && eq(who,scope); },
  assertOutsideTransaction:()=>!inTx, verifyPublication:bridge.verifyPublication, evidenceFor:bridge.forReceiptReadback,
  validate,
  async reprojectCurrent(connection,who,content) {
    assert.equal(connection,db); assert(inTx && locked && eq(who,scope));
    reprojections++;
    lastGraph=structuredClone(content);
    const checked=await reproject(connection,who,content);
    if (expireDuring) pgNow=201;
    if (revokeDuring) revoke=true;
    return checked;
  },
});
const discover = (row,aid=null,who=scope) => coordinator.discover(who,publication(row),aid);
const verify = plan => coordinator.verifyOutsideTransaction(plan.plan);
const authorize = (row,tok,aid=null,snapshot=snap(row,aid!==null),who=scope) =>
  transact(client=>coordinator.authorizeRelease(client,who,publication(row),aid,snapshot,tok));
const preparedPlan = await discover(prep);
assert.deepEqual(preparedPlan.coordinates.map(x=>x.role),["root","inspection"]);
assert.deepEqual(preparedPlan.coordinates[1].publication,publication(inspect));
assert.deepEqual(preparedPlan.coordinates.map(x=>x.expiresEpoch),["140.000000","200.000000"]);
assert.equal(observations.length,0);
assert.equal(Object.getPrototypeOf(preparedPlan.plan),null);
assert(!JSON.stringify(preparedPlan).includes("private-"),"No protected payload in coordinates");
assert.equal(await verify({plan:{...preparedPlan.plan}}),null);
const one = await verify(preparedPlan);
assert.equal(observations.length,2);
assert.equal(await verify(preparedPlan),null,"single-use proof plan");
assert.equal(await authorize(prep,one),true);
assert.equal(await authorize(prep,one),false,"single-use attestation");
assert.equal(reprojections,1);

const statusPlan = await discover(status);
assert.deepEqual(statusPlan.coordinates.map(x=>x.role),["root","prepare","inspection"]);
assert.deepEqual(statusPlan.coordinates.map(x=>x.publication),[publication(status),publication(prep),publication(inspect)]);
assert(!JSON.stringify(statusPlan).includes("private-"));
assert.equal(await authorize(status,await verify(statusPlan)),true);

const staleBridge = await discover(status);
const savedComment = published.get(inspect.receipt_comment_id);
published.set(inspect.receipt_comment_id,{ ...savedComment,ref:randomUUID() });
assert.equal(await verify(staleBridge),null);
published.set(inspect.receipt_comment_id,savedComment);

const inside=await discover(status), before=observations.length;
assert.equal(await transact(()=>verify(inside)),null);
assert.equal(observations.length,before);
assert.equal(await discover(status,null,other),null);
const replacementScope=await verify(await discover(status));
assert.equal(await authorize(status,replacementScope,null,snap(status),other),false);
const forbidden=await verify(await discover(status));
permit=false;
assert.equal(await authorize(status,forbidden),false);
permit=true;
const versionChanged=await verify(await discover(status));
version++;
assert.equal(await authorize(status,versionChanged),false);
version--;

const changed = await verify(await discover(status));
const formerTime = prep.artifact_expires;
prep.artifact_expires="201.000000"; // graph presently live, but an exact identity field changed
const reproBefore = reprojections;
assert.equal(await authorize(status,changed),false);
assert.equal(reprojections,reproBefore);
prep.artifact_expires=formerTime;

const expiredInside=await verify(await discover(status));
expireDuring=true;
assert.equal(await authorize(status,expiredInside),false);
expireDuring=false;
pgNow=100;
const revokedInside=await verify(await discover(status));
revokeDuring=true;
assert.equal(await authorize(status,revokedInside),false);
revoke=false;
revokeDuring=false;

// An artifact can validly outlive its original request, unlike a result-only root.
pgNow=150;
assert.equal(await discover(prep),null);
const taskArtifact=await discover(prep,prep.artifact_id);
assert.deepEqual(taskArtifact.coordinates.map(x=>x.expiresEpoch),["200.000000","200.000000"]);
assert.equal(await authorize(prep,await verify(taskArtifact),prep.artifact_id),true);
pgNow=100;
const wrongMode=await verify(await discover(prep,prep.artifact_id));
assert.equal(await authorize(prep,wrongMode),false);

const stalePlan=await discover(status);
clock+=15_001;
assert.equal(await verify(stalePlan),null);
const expiredAttestation=await verify(await discover(status));
clock+=15_001;
assert.equal(await authorize(status,expiredAttestation),false);

const oldInput=prep.input;
prep.input={mode:"single",targets:[{steps:[prep.artifact_id]}]}; // cyclic pointer
prep.digest=digest(snap(prep).request);
assert.equal(await discover(status),null);
prep.input=oldInput;prep.digest=digest(snap(prep).request);
const oldComment=prep.receipt_comment_id;
prep.receipt_comment_id=inspect.receipt_comment_id; // duplicate receipt
assert.equal(await discover(status),null);
prep.receipt_comment_id=oldComment;
const formerResult=prep.result;
prep.result={...prep.result,task:{...prep.result.task,digest:"0".repeat(64)}};
assert.equal(await discover(prep),null);
prep.result=formerResult;
const malicious={...snap(status),result:{...status.result,code:"inspection"}};
const exactRoot=await verify(await discover(status));
assert.equal(await authorize(status,exactRoot,null,malicious),false);
const formerScope=inspect.scope; inspect.scope=other;
assert.equal(await discover(status),null);
inspect.scope=formerScope;
const weak = await verify(await discover(status));
const beforeNative = nativeReads;
isolation="read committed";
assert.equal(await authorize(status,weak),false);
assert.equal(nativeReads,beforeNative);
isolation="serializable";
assert.equal(await authorize(status,await verify(await discover(status))),true);
isolation="repeatable read";
assert.equal(await reproject({},scope,lastGraph),false);
assert.equal(await reproject(db,scope,lastGraph),false);
assert.equal(await transact(async client => {
  locked=true;
  const changed=structuredClone(lastGraph);
  changed.inspection.result.inspection.summary="stored text differs from canonical wording";
  return reproject(client,scope,changed);
}),false);
assert.equal(await transact(async client => {
  locked=true;
  const changed=structuredClone(lastGraph);
  changed.prepare.artifact.digest="a".repeat(64);
  changed.prepare.result.task.digest=changed.prepare.artifact.digest;
  changed.root.result.task.digest=changed.prepare.artifact.digest;
  return reproject(client,scope,changed);
}),false);
const beforeBroken=queryCount; revoke=true;
assert.equal(await discover(status),null);
assert.equal(queryCount,beforeBroken);
assert(nativeReads>=6);
revoke=false;
const { createComplaintReleaseAuthorization } = loadTS(directFile,{
  "drizzle-orm/node-postgres": { drizzle() { assert.fail("No queue/review path in this proof"); } },
  "../../db/authorization-repository": { async effectivePermission(client,who,permission,owner) {
    assert.equal(client,db); assert.equal(who,scope.userId); assert.equal(owner,who);
    assert.equal(permission,"forum.complaint.review"); assert(inTx && locked);
    return permit;
  } },
  "../../db/complaints-domain":loadTS(domainFile), "../../db/complaint-queue-read":{}, "../../db/complaint-review-read":{},
  "../localization/registry":{},
  "./delegation-admission.server": { async requireLockedForumControlGrant(connection,lifecycle,binding,grantId,identity,load,required) {
    assert.equal(connection,db); assert.equal(lifecycle.ownsCurrentWork(),true);
    assert.equal(binding.ownerUserId,scope.userId); assert.equal(grantId,scope.grantId);
    assert.equal(required,"forum.control.read");
    if (identity.userId!==scope.userId || identity.sessionId!==scope.sessionId || revoke) throw new Error("Changed source session");
    assert.equal(await load(connection,grantId),true);
  } },
  "./delegation-store.server": { async loadForumControlGrant(connection,key,forUpdate) {
    assert.equal(connection,db); assert.equal(key,scope.grantId); assert.equal(forUpdate,true);
    return true;
  }, async requireRegisteredClientResource(connection,_,forShare) {
    assert.equal(connection,db); assert.equal(forShare,true);
  } },
  "./oauth-read-scope":{forumControlReadScope:"forum.control.read"},
  "./complaint-native-read.server":native,
});
const direct = createComplaintReleaseAuthorization({ client:db, lifecycle:{
  assertConnection(connection) { assert.equal(connection,db); },
  ownsCurrentWork() { return inTx && locked; },
}, binding:{ ownerUserId:scope.userId } });
const releaseOptions = {
  transact, validate,
  async lockGrant(connection,who) {
    assert.equal(connection,db); assert.equal(inTx,true);
    if (revoke || !eq(who,scope)) return null;
    locked=true;
    return who;
  },
  publicationBridge:bridge, taskDependencies:coordinator, assertOutsideTransaction:()=>!inTx,
  async authorizeDirect(connection,who,snapshot) {
    directCalls++;
    assert.ok(snapshot.tool==="inspect_decide_complaint" || snapshot.result.status!=="read-ok");
    return direct(connection,who,snapshot);
  },
};
const release = createComplaintVerifiedRelease(releaseOptions);
const read = (row,aid=null,who=scope) => release.readVerified(who,publication(row),aid);
const deniedRelease = fun => assert.rejects(fun,error=>error instanceof ComplaintVerifiedReleaseUnavailable && error.message==="Complaint receipt unavailable");
const firstReadback=observations.length;
assert.deepEqual(await read(prep),prep.result);
assert.deepEqual(observations.slice(firstReadback).map(x=>x[0]),[prep.receipt_comment_id,inspect.receipt_comment_id,prep.receipt_comment_id]);
assert.deepEqual(await read(status),status.result);
assert.equal(directCalls,0);
assert.deepEqual(await read(inspect),inspect.result);
assert.deepEqual(await read(inspect,inspect.artifact_id),inspect.artifact);
assert.equal(directCalls,2);
pgNow=150;
assert.deepEqual(await read(prep,prep.artifact_id),prep.artifact);
await deniedRelease(()=>read(prep));
pgNow=100;

const validProof=published.get(inspect.receipt_comment_id);
published.delete(inspect.receipt_comment_id);
await deniedRelease(()=>read(status));
assert.equal(directCalls,2,"Missing upstream proof cannot fallback to direct");
published.set(inspect.receipt_comment_id,validProof);
await deniedRelease(()=>read(status,null,other));
await deniedRelease(()=>read(status,prep.artifact_id));
await deniedRelease(()=>read(prep,inspect.artifact_id));
const beforeProof=observations.length;
await transact(()=>deniedRelease(()=>read(status)));
assert.equal(observations.length,beforeProof);
permit=false;
await deniedRelease(()=>read(status));
permit=true;
version++;
await deniedRelease(()=>read(status));
version--;

// Deposit invalid graph state so discovery returns null, but status remains a
// positive verified root. That branch must not be given to the direct guard.
const prior=prep.artifact;
prep.artifact={...prior,step:{...prior.step,baseline:{...prior.step.baseline,caseVersion:999}}};
await deniedRelease(()=>read(status));
assert.equal(directCalls,2);
prep.artifact=prior;

// Exact positive proof preflight succeeds; primary root readback then sees
// a changed row whose status would be allowed on a normal direct negative.
const oldOutcome=status.outcome,oldCode=status.outcome_code,oldStatusResult=status.result;
let rootChecks=0;
verifyHook=(cid)=>{
  if (cid===status.receipt_comment_id && ++rootChecks===2) {
    status.outcome="stale";status.outcome_code="inspection-changed";
    status.result={requestId:status.id,status:"stale",code:"inspection-changed"};
  }
};
await deniedRelease(()=>read(status));
assert.equal(rootChecks,2);
assert.equal(directCalls,2,"No downgrade after attestation");
verifyHook=null;
assert.deepEqual(await read(status),status.result,"an independently verified closed negative may use direct");
assert.equal(directCalls,3);
status.outcome=oldOutcome;status.outcome_code=oldCode;status.result=oldStatusResult;
// Exact orchestration signature: 3 status args or 4 for an internal artifact.
// A poisonous precomputed value must not be read, retained or repurposed.
const untouched = new Proxy(Object.create(null), {
  get() { assert.fail("Precomputed evidence was read"); },
  ownKeys() { assert.fail("Precomputed evidence was copied"); },
  getPrototypeOf() { assert.fail("Precomputed evidence was inspected"); },
});
let rawReads = 0;
const oldOps = ["register","claimVerifiedRequest","finish","recordVerifiedReceipt","locate"];
const rawLedger = Object.freeze(Object.defineProperty(
  Object.fromEntries(oldOps.map(name => [name, function(...args) {
    assert.equal(this,rawLedger);
    return {name,args};
  }])), "readVerified", {
  enumerable:true,
  get() { rawReads++; assert.fail("Unsafe underlying readVerified must not be read"); },
}));
const facade = createComplaintOrchestratorLedger({ ledger:rawLedger, releaseOptions });
assert.equal(Object.isFrozen(facade),true);
assert.deepEqual(Object.keys(facade),[...oldOps,"readVerified"]);
for (const name of oldOps) assert.deepEqual(await facade[name](scope,prep),{ name,args:[scope,prep] });
const beforeFacade=observations.length;
assert.deepEqual(await facade.readVerified(scope,publication(status),untouched),status.result);
assert.equal(observations.length,beforeFacade+4,"Fresh dependencies plus independent primary receipt");
assert.deepEqual(await facade.readVerified(scope,publication(prep),untouched,prep.artifact_id),prep.artifact);
assert.deepEqual(await facade.readVerified(scope,publication(inspect),untouched,inspect.artifact_id),inspect.artifact);
assert.deepEqual(await facade.readVerified(scope,publication(inspect),untouched,null),inspect.result);
const beforeBadMode=observations.length;
await deniedRelease(()=>facade.readVerified(scope,publication(prep)));
await deniedRelease(()=>facade.readVerified(scope,publication(prep),untouched,undefined));
await deniedRelease(()=>facade.readVerified(scope,publication(prep),untouched,untouched));
await deniedRelease(()=>facade.readVerified(scope,publication(prep),untouched,prep.artifact_id,"unexpected fifth slot"));
assert.equal(observations.length,beforeBadMode,"Bad signatures do not trigger App readback");
await deniedRelease(()=>facade.readVerified(scope,publication(status),untouched,prep.artifact_id));
await deniedRelease(()=>facade.readVerified(other,publication(status),untouched));
const oldMarker=bridge.forReceiptReadback(publication(inspect));
const good=published.get(inspect.receipt_comment_id);
published.delete(inspect.receipt_comment_id);
await deniedRelease(()=>facade.readVerified(scope,publication(status),oldMarker));
published.set(inspect.receipt_comment_id,good);
version++;
await deniedRelease(()=>facade.readVerified(scope,publication(status),untouched));
version--;
assert.equal(rawReads,0);
console.log("Four-slot release facade forwards native bookkeeping only, ignores caller evidence, preserves internal artifact mode and binds fresh root/dependency proof without any raw read or fallback; synthetic PG/App only.");
