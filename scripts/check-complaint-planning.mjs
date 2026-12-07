import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

// Focused planning-core check with synthetic domain/ledger observations.
// Supply the pinned catalog module and a local Ajv v6 entry point explicitly.
if (process.argv.length !== 4) throw new Error("Usage: node check-complaint-planning.mjs CATALOG_MODULE AJV_MODULE");
const [{ createSingleComplaintPlanning }, { listToolsForScopes }, { default: Ajv }] = await Promise.all([
  import(process.env.PLANNER_SPECIFIER || "../workers/forum-control-complaint-planning.mjs"),
  import(pathToFileURL(process.argv[2]).href),
  import(pathToFileURL(process.argv[3]).href),
]);
const inspectionTool = "inspect_decide_complaint";
const catalog=new Map(listToolsForScopes(["forum.control.read"]).map(tool=>[tool.name,tool]));
const ajv=new Ajv({schemaId:"auto",verbose:false}); const check=new Map();
function validate(direction,tool,value){
  const k=direction+"/"+tool;
  if(!check.has(k)) check.set(k,ajv.compile(catalog.get(tool)[direction+"Schema"]));
  return check.get(k)(value);
}
const run=createSingleComplaintPlanning(validate);
const grantId="one", holder="owner", sessionId="session";
let version=4;let inspected=0;const stored=new Map();
const fresh = () => ({
  caseId:"case", caseVersion:version, caseState:"open", targetId:"target",
  initialDecisionId:null, initialOutcome:null, priorityOverride:null, appeals:"[]",
  reasons:'["spam"]', recipientCount:2, settingsVersion:null, weights:null,
});
function ctx(identity=grantId) { return {
  grantId:identity, userId: holder, sessionId,
  async inspect(args){ ++inspected; return {args:{caseId:args.caseId.trim(),outcome:args.outcome,reasoning:args.reasoning.trim()},baseline:fresh()}; },
  async project(tool){ assert.equal(tool,"list_complaint_cases");
    return {source:"combined",coverage:"complete",observedAt:new Date().toISOString(),nextCursor:null,
      projection:{total:0,page:1,hasMore:false,pageLimitReached:false,cases:[]}}; },
  async artifact(id){ const x=stored.get(id);return x?.identity===identity ? structuredClone(x.value) : null; },
}; }
const request=(tool,args,c=ctx()) => run({version:1,tool,arguments:args,requestId:randomUUID()},c);
const r=await request("list_complaint_cases",{page:1});
assert.equal(r.result.status,"read-ok");
const i=await request(inspectionTool,{caseId:"case", reasoning:" reason ", outcome:"confirmed"});
assert.equal(i.result.status,"read-ok");
assert.equal(i.result.inspection.args.reasoning,"reason");
assert.equal(i.result.inspection.preconditions.some(p=>p.name==="targetId"),false);
const iid=i.artifact.inspectionId;
stored.set(iid,{identity:grantId,value:i.artifact});
const prepArgs={mode:"single",targets:[{steps:[iid]}]};
const p=await request("prepare_task",prepArgs);
assert.equal(p.result.status,"read-ok");
assert.equal(p.result.task.nextCursor,null);
assert.deepEqual(p.result.task.targets[0].steps[0],i.result.inspection);
const tid=p.artifact.taskId;
stored.set(tid,{identity:grantId,value:p.artifact});
const status=await request("read_task_status",{taskId:tid});
assert.deepEqual(status.result.task,p.result.task);
assert.equal(status.artifact,null);
const wrong=await request("read_task_status",{taskId:tid},ctx("wrong"));
assert.equal(wrong.result.status,"denied");assert.equal(Object.hasOwn(wrong.result,"task"),false);
version++;
assert.equal((await request("read_task_status",{taskId:tid})).result.status,"stale");
assert.equal((await request("prepare_task",prepArgs)).result.status,"stale");
version--;
stored.get(tid).value.digest="0".repeat(64);
assert.equal((await request("read_task_status",{taskId:tid})).result.status,"unavailable");
assert.equal((await request("prepare_task",{mode:"bulk",inspectionIds:[iid],targetStarts:[]})).result.code,"unsupported-planning-mode");
assert.equal((await request("assign_user_role",{})),null);
assert.equal((await request("read_task_status",{taskId:tid},null)).result.status,"denied");
assert.equal(inspected,6);
console.log("single-complaint catalog, synthetic native projection/inspection, immutable prepare/status, stale baseline, unrelated grant, tampering, bulk and write rejection passed");
