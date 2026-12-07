import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createComplaintReleaseDependencies } from "../db/forum-control-complaint-release-dependencies.mjs";

const [plannerFile,bridgeFile,catalogFile,ajvFile] = process.argv.slice(2);
if (!ajvFile || process.argv.length !== 6) throw new Error(
  "Usage: node check-complaint-release-dependencies.mjs PLANNER_MJS BRIDGE_MJS CATALOG_MJS AJV_ENTRY");
const modules = await Promise.all([plannerFile,bridgeFile,catalogFile,ajvFile].map(f => import(pathToFileURL(f).href)));
const [{createSingleComplaintPlanning},{createForumControlPublicationBridge},{listToolsForScopes},{default:Ajv}] = modules;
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
  expireDuring=false, permit=true, reprojections=0, queryCount=0;
const syntheticNative = () => ({ caseId:"case",caseVersion:version,caseState:"open",targetId:"private-target",
  initialDecisionId:null,initialOutcome:null,priorityOverride:null,appeals:"[]",reasons:"private-baseline",
  recipientCount:2,settingsVersion:null,weights:null });
const ctx = { ...scope, async inspect(args) { return { args,baseline:syntheticNative() }; }, async artifact(aid) {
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
const inspect = await retain(request(1,"inspect_decide_complaint",{caseId:"case",reasoning:"private-reasoning",outcome:"confirmed"}),1);
const prep = await retain(request(2,"prepare_task",{mode:"single",targets:[{steps:[inspect.artifact_id]}]}),2);
const status = await retain(request(3,"read_task_status",{taskId:prep.artifact_id}),3);
const publication = row => ({ requestId:row.id,ref:row.receipt_ref,commentId:row.receipt_comment_id });
function snap(row,artifact=false) { return { tool:row.tool,
  request:{version:1,tool:row.tool,requestId:row.id,arguments:structuredClone(row.input)},result:structuredClone(row.result),
  ...(artifact ? { artifact:structuredClone(row.artifact) } : {}) }; }

const db = { async query(sql,args) {
  assert(inTx && locked, "Must acquire current native locks first");
  assert(sql.includes("grant_id=$1 and owner_id=$2 and session_id=$3") &&
    sql.includes("receipt_comment_id is not null") && sql.includes("clock_timestamp()"));
  queryCount++;
  const [grantId,userId,sessionId,needle] = args;
  const all=[...rows.values()].filter(row => row.finalized && typeof row.receipt_comment_id==="string" &&
    eq(row.scope,{grantId,userId,sessionId}) && (sql.includes("artifact_id=$4") ? row.artifact_id===needle : row.id===needle));
  return { rows:all.map(row => ({ ...structuredClone(row), request_live:Number(row.request_expires)>pgNow,
    artifact_live:row.artifact_expires===null ? null : Number(row.artifact_expires)>pgNow })) };
} };
async function transact(work) {
  assert.equal(inTx,false);
  inTx=true;
  try { return await work(db); }
  finally { inTx=false;locked=false; }
}
const bridge = createForumControlPublicationBridge({
  async verifyRequestWebhook() { assert.fail("No webhooks in this retained receipt test"); },
  async verifyComment(cid,envelope) {
    assert.equal(inTx,false,"App readback must be outside native locks");
    observations.push([cid,structuredClone(envelope)]);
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
    const expected = content.inspection.artifact;
    if (!permit || !eq(expected.baseline,syntheticNative())) return false;
    const checked = await planner(request(4,"read_task_status",{taskId:content.prepare.artifact.taskId}),{
      ...who, async inspect(args) { assert(inTx); return { args,baseline:syntheticNative() }; },
      async artifact(aid) {
        assert(inTx);
        return aid===content.prepare.artifact.taskId ? content.prepare.artifact : null;
      },
    });
    if (expireDuring) pgNow=201;
    if (revokeDuring) revoke=true;
    return checked.result.status==="read-ok" && eq(checked.result.task,content.root.result.task);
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
const beforeBroken=queryCount; revoke=true;
assert.equal(await discover(status),null);
assert.equal(queryCount,beforeBroken);
assert(reprojections >= 5);
console.log("Positive Prepare/Status: bounded authenticated dependency coordinates, exact fresh receipt readback outside native transaction, one-shot structural/TTL recheck and same-transaction projection; synthetic SQL/transport only.");
