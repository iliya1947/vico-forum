import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { randomUUID } from "node:crypto";
import { dispatchForumControl } from "../workers/forum-control-boundary.ts";
import { createSingleComplaintPlanning } from "../workers/forum-control-complaint-planning.mjs";
import { validateComplaintReadStandalone as validate } from "../app/forum-control/complaint-read-standalone.mjs";
import { createForumGitHubInboxTransport } from "../app/forum-control/github-inbox-transport.mjs";
import { createForumControlPublicationBridge } from "../app/forum-control/publication-proof-bridge.mjs";
import { createComplaintOrchestratorLedger } from "../app/forum-control/complaint-orchestrator-ledger.mjs";
import { createForumComplaintHttpOrchestrator } from "../app/forum-control/complaint-http-orchestrator.mjs";
import { createComplaintReleaseDependencies } from "../db/forum-control-complaint-release-dependencies.mjs";
import { createForumControlReadLedger } from "../db/forum-control-read-ledger.mjs";
import { createForumControlReadDelivery, readDeliveryReady, readDeliveryUncertain } from "../db/forum-control-read-delivery.mjs";
import { createForumControlReadReceiptPermit } from "../db/forum-control-read-receipt-permit.mjs";

// Exact dormant modules are statically imported. This file provides the
// synthetic DB, domain, caller auth, budget reservations and App fetch only.
// It neither installs a Worker nor opens a connection or uses credentials.
const origin = "https://forum.example.invalid";
const owner = Object.freeze({ grantId:"fixture-grant",userId:"fixture-owner",sessionId:"fixture-original-session" });
const sameScope = (a,b) => a?.grantId === b?.grantId && a?.userId === b?.userId && a?.sessionId === b?.sessionId;
const rows = new Map();
const answer = (...resultRows) => ({ rows:resultRows });
const view = row => ({ ...structuredClone(row), request_expired:false, request_live:true, request_expires:"140.000000",
  artifact_expired:row.artifact_id ? false : null, artifact_live:row.artifact_id ? true : null,
  artifact_expires:row.artifact_id ? "200.000000" : null });
let activeTransaction=false, currentScope, webhookScopeReads=0, claimSequence=0;
const db = {
  async query(sql, params) {
    assert.ok(activeTransaction, "Ledger requires its own transaction");
    const eligible = (row, allowed, state) => row && allowed.includes(row.tool) &&
      row.outcome_code === state && !row.accepted_at && !row.claim_stamp && !row.finished_at &&
      !row.request_comment_id && !row.receipt_comment_id && !row.outcome;
    if (sql.startsWith('select grant_id as "grantId"')) {
      assert.equal(currentScope, undefined, "Discovery must not acquire a row before native grant locks");
      assert.match(sql, /where id=\$1 and request_ref=\$2 and outcome_code=\$3/u);
      assert.ok(sql.includes("expires_at>clock_timestamp()"));
      const [requestId, ref, state, allowed] = params, row = rows.get(requestId);
      webhookScopeReads++;
      if (!eligible(row, allowed, state) || row.request_ref !== ref) return answer();
      return answer(structuredClone(row.scope));
    }
    assert.ok(currentScope, "Ledger requires current scope in its transaction");
    const [grantId, userId, sessionId, id, ...rest] = params;
    assert.ok(sameScope(currentScope, { grantId, userId, sessionId }));
    assert.match(sql, /grant_id(?:[=,]| )/u);
    assert.match(sql, /owner_id(?:[=,]| )/u);
    assert.match(sql, /session_id(?:[=,]| )/u);
    const row = sql.includes("and artifact_id=$4")
      ? [...rows.values()].find(entry => entry.artifact_id === id && sameScope(entry.scope, currentScope))
      : rows.get(id);
    if (sql.startsWith("insert")) {
      if (!row) rows.set(id, { scope: currentScope, id, request_ref: rest[0], receipt_ref: rest[1],
        digest: rest[2], tool: rest[3], input: JSON.parse(rest[4]), accepted_at: null,
        claim_stamp: null, finished_at: null, request_comment_id: null, receipt_comment_id: null,
        outcome: null, outcome_code: rest[5], result: null, artifact_id: null, artifact: null });
      return answer();
    }
    if (!row || !sameScope(row.scope, currentScope)) return answer();
    if (sql.includes("tool=any")) {
      assert.ok(sql.includes("started_at is null") && sql.includes("expires_at>clock_timestamp()"));
      const reserve = sql.startsWith("update forum_control_request set outcome_code=$9");
      const pinnedReceipt = sql.includes("receipt_ref=$6");
      const [ref, receiptOrState, stateOrAllowed, allowed, next] = rest;
      if (!eligible(row, pinnedReceipt ? allowed : stateOrAllowed, pinnedReceipt ? stateOrAllowed : receiptOrState) ||
          row.request_ref !== ref || (pinnedReceipt && row.receipt_ref !== receiptOrState)) return answer();
      if (reserve) {
        assert.equal(row.outcome_code, readDeliveryReady);
        assert.equal(next, readDeliveryUncertain);
        row.outcome_code = next;
      } else assert.ok(sql.startsWith("select id"));
      return answer({ id });
    }
    if (sql.startsWith("\nwith locked as materialized")) {
      assert.match(sql, /for update\s*\)\s*select id from locked\s*where expires_at>clock_timestamp\(\)/u);
      const [requestRef, receiptRef, digest, stamp, requestCommentId, resultStatus,
        code, resultJson, artifactJson, artifactId] = rest;
      return row.request_ref === requestRef && row.receipt_ref === receiptRef && row.digest === digest &&
        row.claim_stamp === stamp && row.request_comment_id === requestCommentId && row.receipt_comment_id === null &&
        row.accepted_at && row.finished_at && row.outcome === resultStatus && row.outcome_code === code &&
        row.artifact_id === artifactId && isDeepStrictEqual(row.result, JSON.parse(resultJson)) &&
        isDeepStrictEqual(row.artifact, JSON.parse(artifactJson)) ? answer({ id }) : answer();
    }
    if (sql.startsWith("select")) return answer(view(row));
    if (sql.includes("set accepted_at")) {
      assert.ok(sql.includes("outcome_code=$6"));
      if (row.accepted_at !== null || row.outcome_code !== rest[1]) return answer();
      row.accepted_at = true; row.claim_stamp = "claimed-" + ++claimSequence; row.request_comment_id = rest[0];
      return answer({ claim_stamp: row.claim_stamp });
    }
    if (sql.includes("set finished_at")) {
      if (row.claim_stamp !== rest[0] || row.finished_at !== null) return answer();
      Object.assign(row, { finished_at: true, outcome: rest[1], outcome_code: rest[2],
        result: JSON.parse(rest[3]), artifact_id: rest[4], artifact: JSON.parse(rest[5]) });
      return answer({ id });
    }
    if (sql.includes("set receipt_comment_id")) {
      if (!row.finished_at || row.receipt_comment_id !== null) return answer();
      row.receipt_comment_id = rest[0]; return answer({ id });
    }
    assert.fail("Unexpected ledger SQL");
  },
};

const keyPair = await crypto.subtle.generateKey({ name:"RSASSA-PKCS1-v1_5", modulusLength:2048,
  hash:"SHA-256", publicExponent:new Uint8Array([1,0,1]) }, false, ["sign","verify"]);
const secret="fixture-only-never-real-forum-webhook-signature";
const utf8=new TextEncoder();
const hmac=await crypto.subtle.importKey("raw",utf8.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
const appOrigin="https://api.github.com";
const repoPath="/repos/fixture-owner/fixture-inbox";
const issuePath=repoPath+"/issues/7";
const tokenPath="/app/installations/234/access_tokens";
const commentsPath=issuePath+"/comments";
const singleCommentPrefix=repoPath+"/issues/comments/";
const repo={id:123,private:true,visibility:"private",owner:{id:456}};
const issue={id:345,number:7,state:"open"};
const bot={id:567,type:"Bot"};
const permissions={issues:"write",metadata:"read"};
const traffic=[], comments=new Map(), posts=[];
let ingressCap=0, ingressUsed=0, ingressDenied=0, nativeAuthChecks=0,
  subrequestCap=1000, subrequestUsed=0, subrequestDenied=0, commentSequence=700,
  loseNextKind=null, issuedInstallationTokens=0;
async function fakeFetch(value,options) {
  // No pass-through or global fetch: all URLs, redirects, origins and bodies
  // below are synthetic and rejected if they leave the static App contract.
  assert.equal(activeTransaction,false);
  assert.equal(subrequestUsed,traffic.length+1,"A distinct budget unit must precede every synthetic fetch");
  const req=new Request(value,options), url=new URL(req.url);
  assert.equal(url.origin,appOrigin);
  assert.equal(url.search,"");
  assert.equal(req.redirect,"manual");
  assert.equal(options.signal instanceof AbortSignal,true);
  traffic.push([req.method,url.pathname]);
  const auth=req.headers.get("authorization");
  if (url.pathname===tokenPath && req.method==="POST") {
    issuedInstallationTokens++;
    assert.deepEqual(await req.json(),{repository_ids:[123],permissions:{issues:"write"}});
    const [header,claims,signature]=auth.slice(7).split(".");
    assert.deepEqual(JSON.parse(Buffer.from(header,"base64url")),{alg:"RS256",typ:"JWT"});
    assert.equal(JSON.parse(Buffer.from(claims,"base64url")).iss,"789");
    assert.equal(await crypto.subtle.verify("RSASSA-PKCS1-v1_5",keyPair.publicKey,
      Buffer.from(signature,"base64url"),utf8.encode(header+"."+claims)),true);
    return Response.json({ token:"fixture-installation-token",expires_at:new Date(Date.now()+3600000).toISOString(),
      permissions,repositories:[{id:123}] },{status:201});
  }
  assert.equal(auth,"Bearer fixture-installation-token");
  if (url.pathname===repoPath && req.method==="GET") return Response.json(repo);
  if (url.pathname===issuePath && req.method==="GET") return Response.json(issue);
  if (url.pathname===commentsPath && req.method==="POST") {
    const {body}=await req.json();
    const envelope=JSON.parse(body);
    assert.deepEqual(Object.keys(envelope),["version","kind","ref","requestId"]);
    assert(!body.includes("fixture-reasoning") && !body.includes("private-baseline"));
    const row=rows.get(envelope.requestId);
    assert(row);
    if (envelope.kind==="request") {
      assert.equal(row.outcome_code,readDeliveryUncertain,"Request POST needs committed reservation");
      assert.equal(envelope.ref,row.request_ref);
    } else {
      assert.equal(envelope.kind,"receipt");
      assert.equal(row.finished_at,true,"Receipt POST needs committed result");
      assert.equal(envelope.ref,row.receipt_ref);
    }
    assert(!posts.some(item=>item.envelope.kind===envelope.kind &&
      item.envelope.requestId===envelope.requestId),"An uncertain App POST must never repeat");
    const id=++commentSequence;
    const comment={id,body,user:bot,performed_via_github_app:{id:789},issue_url:appOrigin+issuePath};
    posts.push({id,envelope});
    comments.set(id,comment);
    if (loseNextKind===envelope.kind) {
      loseNextKind=null;
      throw new Error("Synthetic App accepted the POST but response was lost");
    }
    return Response.json(comment,{status:201});
  }
  if (url.pathname.startsWith(singleCommentPrefix) && req.method==="GET") {
    const suffix=url.pathname.slice(singleCommentPrefix.length);
    assert.match(suffix,/^[1-9][0-9]*$/u);
    const comment=comments.get(Number(suffix));
    return comment ? Response.json(comment) : new Response(null,{status:404});
  }
  assert.fail("Unexpected synthetic App call: "+req.method+" "+url.pathname);
}
const app=createForumGitHubInboxTransport({
  enabled:true, privateKey:keyPair.privateKey, webhookSecret:secret, fetcher:fakeFetch,
  binding:{ repositoryId:"123",repositoryOwnerId:"456",appId:"789",installationId:"234",
    botUserId:"567",inboxIssueId:"345",inboxNumber:7,owner:"fixture-owner",repository:"fixture-inbox" },
  async reserveSubrequest() {
    assert.equal(activeTransaction,false,"No App traffic while native transaction is held");
    if (subrequestUsed>=subrequestCap) { subrequestDenied++; return false; }
    subrequestUsed++; return true;
  },
});
const proof=createForumControlPublicationBridge(app);
async function transact(work) {
  assert.equal(activeTransaction,false);
  activeTransaction=true;
  const before=structuredClone(rows);
  try { return await work(db); }
  catch (error) {
    rows.clear(); for (const [key,value] of before) rows.set(key,value);
    throw error;
  } finally { activeTransaction=false; currentScope=undefined; }
}
let liveOwner=true;
async function lockGrant(connection,scope) {
  assert.equal(connection,db); assert(activeTransaction);
  if (!liveOwner || !sameScope(scope,owner)) return null;
  currentScope=owner;
  return currentScope;
}
const plan=createSingleComplaintPlanning(validate);
let planRuns=0, reprojections=0, version=1;
const currentBaseline=()=>({ caseId:"case",caseVersion:version,caseState:"open",targetId:"private-target",
  initialDecisionId:null,initialOutcome:null,priorityOverride:null,appeals:"[]",reasons:"private-baseline",
  recipientCount:2,settingsVersion:null,weights:null });
const inspect=async args=>({ args:{ caseId:args.caseId.trim(),reasoning:args.reasoning.trim(),outcome:args.outcome },
  baseline:currentBaseline() });
const project=async tool=>{
  assert.equal(tool,"list_complaint_cases");
  return { source:"web",coverage:"complete",observedAt:"2026-12-06T00:00:00.000Z",nextCursor:null,
    projection:{ total:0,page:1,hasMore:false,pageLimitReached:false,cases:[] } };
};
const ledgerDeps={ transact,lockGrant,validate,verifyPublication:proof.verifyPublication,
  async authorizeProjection() { assert.fail("Underlying ledger read must use verified-release facade"); } };
const rawLedger=createForumControlReadLedger(ledgerDeps);
const gate=createForumControlReadReceiptPermit({ transact,lockGrant,ledger:rawLedger });
const delivery=createForumControlReadDelivery({ transact,lockGrant,prepareRequestPublication:app.prepareRequestPublication,
  verifyPublication:proof.verifyPublication });
const taskDependencies=createComplaintReleaseDependencies({
  ...ledgerDeps, evidenceFor:proof.forReceiptReadback, assertOutsideTransaction:()=>!activeTransaction,
  assertOwningRelease:(connection,scope)=>connection===db && activeTransaction && sameScope(scope,currentScope),
  async reprojectCurrent(connection,scope,graph) {
    assert.equal(connection,db); assert(activeTransaction && sameScope(scope,currentScope)); reprojections++;
    // Synthetic constant-time replacement for the native same-client check;
    // comparison still uses the exact allowed planner and original artifact.
    const fresh=await plan({ version:1,tool:"read_task_status",requestId:randomUUID(),
      arguments:{ taskId:graph.prepare.artifact.taskId } },
    { ...scope,inspect, async artifact(id) {
      return id===graph.prepare.artifact.taskId ? graph.prepare.artifact : null;
    } });
    return fresh?.result?.status==="read-ok" && isDeepStrictEqual(fresh.result.task,graph.root.result.task);
  },
});
const ledger=createComplaintOrchestratorLedger({ ledger:gate.ledger, releaseOptions:{
  transact,lockGrant,validate,publicationBridge:proof,taskDependencies,
  assertOutsideTransaction:()=>!activeTransaction,
  async authorizeDirect(connection,scope,snapshot) {
    assert.equal(connection,db); assert(activeTransaction && sameScope(scope,currentScope));
    return snapshot.tool==="list_complaint_cases" || snapshot.tool==="inspect_decide_complaint";
  },
} });
const handler=createForumComplaintHttpOrchestrator({
  enabled:true,origin,delivery,proof,ledger,validate,
  async reserveIngress() {
    if (ingressUsed>=ingressCap) { ingressDenied++; return false; }
    ingressUsed++; return true;
  },
  async admitBearer(request) {
    nativeAuthChecks++;
    return liveOwner && request.headers.get("authorization")==="Bearer fixture-native-owner" ? owner : null;
  },
  async executePlanner(request,{scope,readArtifact}) {
    planRuns++;
    return plan(request,{...scope,inspect,project,artifact:readArtifact});
  },
  permitReceiptPreflight:gate.permitReceiptPreflight,permitReceiptPost:gate.permitReceiptPost,
  prepareReceiptPublication:app.prepareReceiptPublication,
});
const route=(name,body,headers={}) => new Request(origin+"/api/forum-control/"+name,{
  method:"POST",headers:{"Content-Type":"application/json",authorization:"Bearer fixture-native-owner",...headers},body:JSON.stringify(body),
});
const send = request => dispatchForumControl(request,{},handler);
const request = (tool,args,requestId=randomUUID()) => ({version:1,tool,requestId,arguments:args});
async function hook(requestId,sign=true) {
  const posted=posts.find(item=>item.envelope.kind==="request" && item.envelope.requestId===requestId);
  assert(posted);
  const body=JSON.stringify({ action:"created",repository:repo,issue,sender:bot,installation:{id:234},
    comment:comments.get(posted.id) });
  const mac=await crypto.subtle.sign("HMAC",hmac,utf8.encode(sign ? body : body+" "));
  return send(new Request(origin+"/api/forum-control/webhook", {
    method:"POST",body,headers:{
      "Content-Type":"application/json", "X-GitHub-Event":"issue_comment","X-GitHub-Delivery":randomUUID(),
      "X-Hub-Signature-256":"sha256="+Buffer.from(mac).toString("hex"),
    },
  }));
}
const statusReq = id => send(route("status",{requestId:id})).then(response=>response.json());
async function ingress(input) {
  const accepted=await send(route("request",input));
  assert.equal(accepted.status,200);
  const result=await accepted.json();
  assert.equal(result.status,"pending");
  assert.equal(result.requestId,input.requestId);
  return result;
}
function receiptId(id) {
  const row=rows.get(id);
  assert(row.receipt_comment_id);
  return row.receipt_comment_id;
}
const readbackPaths = after => traffic.slice(after).filter(([method,path])=>method==="GET" && path.startsWith(singleCommentPrefix))
  .map(([,path])=>path.slice(singleCommentPrefix.length));

const listing=request("list_complaint_cases",{});
assert.equal((await dispatchForumControl(route("request",listing),{})).status,404);
assert.equal((await send(route("request",listing))).status,429);
assert.equal(ingressDenied,1);
assert.equal(nativeAuthChecks,0);
assert.equal(subrequestUsed,0);
assert.equal(traffic.length,0);
ingressCap=1000;
const rejects=[
  request("read_complaint_review",{caseId:"case",extra:"denied"}),
  request("prepare_task",{mode:"bulk",targets:[{steps:[randomUUID()]}]}),
  request("decide_complaint",{}),
];
for(const item of rejects) assert.equal((await send(route("request",item))).status,400);
assert.equal(rows.size,0);
assert.equal(subrequestUsed,0);
assert.equal(validate("input","read_complaint_review",{caseId:"case"}),true);
assert.equal(validate("input","read_request_status",{requestId:listing.requestId}),true);

loseNextKind="request";
await ingress(listing);
assert.deepEqual(traffic,[["POST",tokenPath],["GET",repoPath],["GET",issuePath],["POST",commentsPath]]);
assert.equal(issuedInstallationTokens,1);
assert.equal(subrequestUsed,4);
const afterFirst=traffic.length;
await ingress(listing); // durable uncertain state: neither preflight nor POST runs again
assert.equal(traffic.length,afterFirst);
assert.equal(posts.length,1);
assert.equal((await statusReq(listing.requestId)).transport,"pending");
const noScope=webhookScopeReads;
assert.equal((await hook(listing.requestId,false)).status,403);
assert.equal(webhookScopeReads,noScope);
assert.equal(posts.length,1);
assert.equal(planRuns,0);
assert.equal((await hook(listing.requestId)).status,202);
assert.equal(planRuns,1);
assert.equal(posts.length,2);
const firstObserved=await statusReq(listing.requestId);
assert.equal(firstObserved.transport,"published");
assert(validate("output","read_request_status",firstObserved));
const afterListing=traffic.length;
assert.equal((await hook(listing.requestId)).status,202);
assert.equal(planRuns,1);
assert.equal(traffic.length,afterListing);

const inspectReq=request("inspect_decide_complaint",{caseId:"case",reasoning:"fixture-reasoning",outcome:"confirmed"});
await ingress(inspectReq);
assert.equal((await hook(inspectReq.requestId)).status,202);
const inspection=await statusReq(inspectReq.requestId);
assert.equal(inspection.transport,"published");
assert(!JSON.stringify(inspection).includes("private-baseline"));
const preparatory=request("prepare_task",{mode:"single",targets:[{steps:[inspection.receipt.inspection.inspectionId]}]});
await ingress(preparatory);
assert.equal((await hook(preparatory.requestId)).status,202);
const prepared=await statusReq(preparatory.requestId);
assert.equal(prepared.receipt.task.mode,"single");
const poll=request("read_task_status",{taskId:prepared.receipt.task.taskId});
await ingress(poll);
assert.equal((await hook(poll.requestId)).status,202);

const totalAtRoot=traffic.length, preRootReproject=reprojections, deniedBeforeRoot=subrequestDenied;
subrequestCap=subrequestUsed; // ingress still allowed, readback's first App call is not
const rootBlocked=await statusReq(poll.requestId);
assert.equal(rootBlocked.transport,"unavailable");
assert.equal(traffic.length,totalAtRoot);
assert.equal(subrequestDenied,deniedBeforeRoot+1);
assert.equal(reprojections,preRootReproject);
const afterRootStop=traffic.length, beforeDepStop=subrequestDenied;
subrequestCap=subrequestUsed+6; // warm: 3 for root + 3 for Prepare, then inspection is denied
const dependencyBlocked=await statusReq(poll.requestId);
assert.equal(dependencyBlocked.transport,"unavailable");
assert.equal(reprojections,preRootReproject);
assert.equal(subrequestDenied,beforeDepStop+1);
assert.equal(traffic.length-afterRootStop,6);
assert.deepEqual(readbackPaths(afterRootStop),[receiptId(poll.requestId),receiptId(preparatory.requestId)]);
subrequestCap=1000;
const beforeFresh=traffic.length;
const available=await statusReq(poll.requestId);
assert.equal(available.transport,"published");
assert.deepEqual(available.receipt.task,prepared.receipt.task);
assert.equal(traffic.length-beforeFresh,12);
assert.deepEqual(readbackPaths(beforeFresh),[
  receiptId(poll.requestId),receiptId(preparatory.requestId),receiptId(inspectReq.requestId),receiptId(poll.requestId),
]); // existing verified-release facade rechecks root independently
version++;
assert.equal((await statusReq(poll.requestId)).transport,"unavailable"); // old projection still requires native admission
version--;

const lostReceipt=request("list_complaint_cases",{});
await ingress(lostReceipt);
loseNextKind="receipt";
assert.equal((await hook(lostReceipt.requestId)).status,202);
assert.equal((await statusReq(lostReceipt.requestId)).transport,"pending");
const afterLoss=traffic.length, postsAfterLoss=posts.length;
assert.equal((await hook(lostReceipt.requestId)).status,202);
assert.equal((await statusReq(lostReceipt.requestId)).transport,"pending");
assert.equal(traffic.length,afterLoss);
assert.equal(posts.length,postsAfterLoss);

const remainingIngress=ingressUsed, remainingTraffic=traffic.length, oldAuthChecks=nativeAuthChecks;
ingressCap=ingressUsed;
assert.equal((await send(route("status",{requestId:poll.requestId}))).status,429);
assert.equal(ingressUsed,remainingIngress);
assert.equal(nativeAuthChecks,oldAuthChecks);
assert.equal(traffic.length,remainingTraffic);
assert.equal(issuedInstallationTokens,1);
assert.equal(subrequestUsed,traffic.length);
console.log("Dormant forum chain: static six-tool validation, real signed App transport and readback, independent counted ingress and App stops, lost request/receipt ACK without resend; synthetic auth/SQL/HTTP only.");
