import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createForumControlReadLedger, ForumControlLedgerRejected } from "../db/forum-control-read-ledger.mjs";
import { createForumControlReadReceiptPermit } from "../db/forum-control-read-receipt-permit.mjs";
import { createComplaintInvocationScope } from "../app/forum-control/complaint-invocation-scope.mjs";

const uuid = n => n.toString(16).padStart(8,"0") + "-aaaa-4444-8888-0123456789ab";
const A = Object.freeze({ grantId: "grant-A", userId: "owner", sessionId: "source-A" });
const B = Object.freeze({ grantId: "grant-B", userId: "owner", sessionId: "source-B" });
const ids = Object.freeze({ requestId:uuid(1),requestRef:uuid(2),receiptRef:uuid(3) });
const requestProof = Object.freeze({ requestId:ids.requestId,ref:ids.requestRef,commentId:"101" });
const receiptProof = Object.freeze({ requestId:ids.requestId,ref:ids.receiptRef,commentId:"102" });
const requestMarker = Object.freeze(Object.create(null)), receiptMarker = Object.freeze(Object.create(null));
const wire = Object.freeze({ version:1,tool:"list_complaint_cases",requestId:ids.requestId,arguments:{} });
const canonical = value => "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + JSON.stringify(value[key])).join(",") + "}";
const digest = createHash("sha256").update(canonical(wire)).digest("hex");
const raw = route => new Request("https://forum.example.invalid/api/forum-control/" + route, { method:"POST" });
const isDenied = error => error instanceof ForumControlLedgerRejected && error.kind === "denied";

function harness(route, overrides={}) {
  const calls = [];
  const incoming = raw(route);
  let claimDbActive=false, ordinaryDbActive=false, wantedScope = A, row = null, savedClaim = null;
  const discoverDb={
    async query(sql,args) {
      assert(claimDbActive && !ordinaryDbActive);
      assert.deepEqual(args.slice(0,4),[A.grantId,A.userId,A.sessionId,ids.requestId]);
      if (sql.startsWith("select id,")) {
        assert(sql.includes("for update"));
        return {rows:[{id:ids.requestId,request_ref:ids.requestRef,receipt_ref:ids.receiptRef,tool:wire.tool,
          input:wire.arguments,digest,request_expired:false,claim_stamp:null,accepted_at:null,finished_at:null,
          outcome_code:"read-delivery-uncertain-v1",outcome:null,request_comment_id:null,receipt_comment_id:null}]};
      }
      assert(sql.startsWith("update forum_control_request set accepted_at"));
      assert.deepEqual(args.slice(4),["101","read-delivery-uncertain-v1"]);
      assert.equal(row,null);
      row = "claimed";
      return { rows:[{claim_stamp:"2026-01-01 00:00:00+00"}] };
    },
  };
  const ordinaryDb = {
    async query(sql,args) {
      assert(ordinaryDbActive && !claimDbActive);
      assert(sql.includes("finished_at is not null") && sql.includes("for update"));
      assert.deepEqual(args.slice(0,3),[A.grantId,A.userId,A.sessionId]);
      return { rows:row==="finished" ? [{id:ids.requestId}] : [] };
    },
  };
  const ordinaryTransact = async work => {
    assert(!claimDbActive && !ordinaryDbActive);
    ordinaryDbActive=true;
    try { return await work(ordinaryDb); }
    finally { ordinaryDbActive=false; }
  };
  const ordinaryLock = async (connection,scope) => {
    assert.equal(connection,ordinaryDb); assert(ordinaryDbActive);
    assert.deepEqual(scope,A); return scope;
  };
  const defaults = {
    route, request:incoming,
    async reserveIngress(actualRoute) { assert.equal(actualRoute,route); calls.push("budget"); return true; },
    async admitNativeBearer(request) { assert.equal(request,incoming); calls.push("bearer"); return wantedScope; },
    async discoverWebhook(candidate,evidence) {
      assert(!claimDbActive && !ordinaryDbActive);
      assert.deepEqual(candidate, requestProof); assert.equal(evidence,requestMarker); calls.push("discover");
      let used=false;
      return Object.freeze({ scope:A,publication:requestProof,evidence:requestMarker,
        async transact(work) {
          assert(!claimDbActive && !ordinaryDbActive); calls.push("claim-transact");
          claimDbActive=true;
          try { return await work(discoverDb); }
          finally { claimDbActive=false; }
        },
        async lockForClaim(connection,scope) {
          assert.equal(connection,discoverDb); assert(claimDbActive); assert.equal(used,false);
          used=true; calls.push("claim-lock"); assert.deepEqual(scope,A); return A;
        },
      });
    },
    createOrdinaryHost(scope) {
      assert.deepEqual(scope,wantedScope); assert(Object.isFrozen(scope)); calls.push(["ordinary",scope.grantId]);
      return { ledger:{
        async register(expected,input) { assert.equal(expected,scope); assert.deepEqual(input,wire); calls.push("register"); return ids; },
        async locate(expected,id,mode) { assert.equal(expected,scope); calls.push(["locate",id,mode,scope.grantId]); return { state:"unavailable" }; },
        async finish(expected,original) { assert.equal(expected,scope); assert.equal(original,savedClaim);
          assert.equal(row,"claimed"); row="finished"; calls.push("finish"); return ids;
        },
        async recordVerifiedReceipt(expected,value,evidence) { assert.equal(expected,scope);
          assert.deepEqual(value,receiptProof); assert.equal(evidence,receiptMarker); calls.push("record"); return ids;
        },
        get claimVerifiedRequest() { assert.fail("Ordinary host must never claim"); },
        get readVerified() { assert.fail("Raw release must never enter this seam"); },
      }, async postOnce(expected,value) { assert.equal(expected,scope); assert.deepEqual(value,ids); calls.push("post"); return {state:"pending-or-unavailable"}; }};
    },
    createClaimLedger(options) {
      const native = createForumControlReadLedger(options);
      return { async claimVerifiedRequest(...args) {
        await assert.rejects(options.transact(async()=>assert.fail("Transact before proof")), isDenied);
        const v=await native.claimVerifiedRequest(...args);
        savedClaim=v.claim; return v;
      }};
    },
    async verifyPublication(tuple,evidence) {
      assert(!claimDbActive && !ordinaryDbActive);
      assert.deepEqual(tuple,{kind:"request",...requestProof});
      assert.equal(evidence,requestMarker); calls.push("proof"); return true;
    },
    validate(_direction,tool,args) { assert.equal(tool,wire.tool); assert.deepEqual(args,{}); return true; },
    assertOutsideTransaction:()=>!claimDbActive&&!ordinaryDbActive,
  };
  const invocation=createComplaintInvocationScope({...defaults,...overrides});
  return { invocation,calls,incoming,ordinaryTransact,ordinaryLock,
    setWantedScope(scope) { wantedScope=scope; }};
}
const blocked=harness("request",{ reserveIngress:()=>false });
assert.equal(await blocked.invocation.reserveIngress("request"),false);
assert.equal(await blocked.invocation.admitBearer(blocked.incoming),null);
await assert.rejects(blocked.invocation.ledger.register(A,wire),isDenied);
assert.deepEqual(blocked.calls,[]);

const requester=harness("request");
assert.equal(await requester.invocation.admitBearer(requester.incoming),null);
assert.equal(await requester.invocation.reserveIngress("request"),true);
assert.equal(await requester.invocation.admitBearer(raw("request")),null);
assert.deepEqual(await requester.invocation.admitBearer(requester.incoming),A);
assert.equal(await requester.invocation.admitBearer(requester.incoming),null);
await assert.rejects(requester.invocation.ledger.register(B,wire),isDenied);
assert.deepEqual(await requester.invocation.ledger.register(A,wire),ids);
await assert.rejects(requester.invocation.delivery.postOnce(A,{...ids,requestRef:uuid(50)}),isDenied);
await requester.invocation.delivery.postOnce(A,ids);
await assert.rejects(requester.invocation.delivery.postOnce(A,ids),isDenied);
assert.deepEqual(requester.calls,["budget","bearer",["ordinary",A.grantId],"register","post"]);

const reader=harness("status");
reader.setWantedScope(B);
await reader.invocation.reserveIngress("status");
assert.deepEqual(await reader.invocation.admitBearer(reader.incoming),B);
await assert.rejects(reader.invocation.ledger.locate(A,ids.requestId),isDenied);
assert.deepEqual(await reader.invocation.ledger.locate(B,ids.requestId),{state:"unavailable"});
await assert.rejects(reader.invocation.ledger.locate(B,ids.requestId,"artifact"),isDenied);
assert.equal(await reader.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker),null);
reader.invocation.close();
await assert.rejects(reader.invocation.ledger.locate(B,ids.requestId),isDenied);
assert.deepEqual(reader.calls,["budget","bearer",["ordinary",B.grantId],["locate",ids.requestId,"request",B.grantId]]);
assert.deepEqual(requester.calls,["budget","bearer",["ordinary",A.grantId],"register","post"]);

const forged=harness("webhook",{ async discoverWebhook(_,evidence) {
  return {scope:A,publication:{...requestProof,ref:uuid(66)},evidence,
    async transact(){assert.fail("Mismatched discovery transaction");}, async lockForClaim(){assert.fail("Mismatched discovery lock");}};
}});
await forged.invocation.reserveIngress("webhook");
assert.equal(await forged.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker),null);
assert.deepEqual(forged.calls,["budget"]);
const unsigned=harness("webhook");
await unsigned.invocation.reserveIngress("webhook");
assert.equal(await unsigned.invocation.delivery.resolveVerifiedWebhookScope(requestProof,{verified:true}),null);
assert.deepEqual(unsigned.calls,["budget"]);

const web=harness("webhook");
const narrow=web.invocation.ledger;
assert.equal(Object.isFrozen(narrow),true);
assert.equal(Object.hasOwn(narrow,"readVerified"),false);
await web.invocation.reserveIngress("webhook");
assert.equal(await web.invocation.admitBearer(web.incoming),null);
assert.deepEqual(await web.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker),A);
assert.equal(await web.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker),null);
await assert.rejects(narrow.locate(A,ids.requestId,"artifact"),isDenied);
await assert.rejects(narrow.claimVerifiedRequest(B,requestProof,requestMarker),isDenied);
await assert.rejects(narrow.claimVerifiedRequest(A,requestProof,receiptMarker),isDenied);
await assert.rejects(narrow.claimVerifiedRequest(A,receiptProof,requestMarker),isDenied);
const permit=createForumControlReadReceiptPermit({transact:web.ordinaryTransact,lockGrant:web.ordinaryLock,
  ledger:{...narrow,readVerified(){assert.fail("Release is not configured in this fixture");}}});
const selected = await permit.ledger.claimVerifiedRequest(A,requestProof,requestMarker);
assert.deepEqual(selected.request,wire);
await assert.rejects(permit.ledger.claimVerifiedRequest(A,requestProof,requestMarker),isDenied);
const cloned = Object.freeze({...selected.claim});
await assert.rejects(permit.ledger.finish(A,cloned,{requestId:ids.requestId,status:"denied",code:"resource-unavailable"}));
await assert.rejects(narrow.finish(A,cloned,{requestId:ids.requestId,status:"denied",code:"resource-unavailable"}),isDenied);
await permit.ledger.locate(A,uuid(91),"artifact");
await permit.ledger.finish(A,selected.claim,{requestId:ids.requestId,status:"denied",code:"resource-unavailable"});
assert.equal(await permit.permitReceiptPreflight(A,cloned),false);
assert.equal(await permit.permitReceiptPreflight(A,selected.claim),true);
assert.equal(await permit.permitReceiptPost(A,selected.claim),true);
assert.equal(await permit.permitReceiptPost(A,selected.claim),false);
await assert.rejects(permit.ledger.recordVerifiedReceipt(A,receiptProof,requestMarker),isDenied);
await permit.ledger.recordVerifiedReceipt(A,receiptProof,receiptMarker);
await assert.rejects(permit.ledger.recordVerifiedReceipt(A,receiptProof,receiptMarker),isDenied);
assert.deepEqual(web.calls,["budget","discover",["ordinary",A.grantId],"proof","claim-transact","claim-lock",
  ["locate",uuid(91),"artifact",A.grantId],"finish","record"]);

const fake=harness("webhook",{ createClaimLedger() { return { async claimVerifiedRequest() {
  return {request:wire,claim:Object.freeze({...ids,digest,stamp:"fabricated"})};
}}}});
await fake.invocation.reserveIngress("webhook");
await fake.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker);
await assert.rejects(fake.invocation.ledger.claimVerifiedRequest(A,requestProof,requestMarker),isDenied);
await assert.rejects(fake.invocation.ledger.claimVerifiedRequest(A,requestProof,requestMarker),isDenied);
await assert.rejects(fake.invocation.ledger.finish(A,Object.freeze({...ids,digest,stamp:"fabricated"}),{}),isDenied);
assert.deepEqual(fake.calls,["budget","discover",["ordinary",A.grantId]]);

let letOwnerAIn, reachedDeferredA;
const deferredA = new Promise(resolve => { reachedDeferredA=resolve; });
const concurrentA = harness("status",{ async admitNativeBearer() { reachedDeferredA();
  return new Promise(resolve => { letOwnerAIn=()=>resolve(A); });
}});
await concurrentA.invocation.reserveIngress("status");
const stillBinding=concurrentA.invocation.admitBearer(concurrentA.incoming);
await deferredA;
const concurrentB=harness("status");
concurrentB.setWantedScope(B);
await concurrentB.invocation.reserveIngress("status");
assert.deepEqual(await concurrentB.invocation.admitBearer(concurrentB.incoming),B);
await assert.rejects(concurrentA.invocation.ledger.locate(B,ids.requestId),isDenied);
await assert.rejects(concurrentB.invocation.ledger.locate(A,ids.requestId),isDenied);
letOwnerAIn();
assert.deepEqual(await stillBinding,A);
assert.deepEqual(await concurrentA.invocation.ledger.locate(A,ids.requestId),{state:"unavailable"});
assert.deepEqual(await concurrentB.invocation.ledger.locate(B,ids.requestId),{state:"unavailable"});

const revokedProof=harness("webhook",{ async verifyPublication(){return false;} });
await revokedProof.invocation.reserveIngress("webhook");
await revokedProof.invocation.delivery.resolveVerifiedWebhookScope(requestProof,requestMarker);
await assert.rejects(revokedProof.invocation.ledger.claimVerifiedRequest(A,requestProof,requestMarker), e=>e.kind==="unverified");
await assert.rejects(revokedProof.invocation.ledger.claimVerifiedRequest(A,requestProof,requestMarker),isDenied);
assert.deepEqual(revokedProof.calls,["budget","discover",["ordinary",A.grantId]]);

let releaseBudget;
const held=harness("status",{ reserveIngress:()=>new Promise(resolve=>{ releaseBudget=resolve; }) });
const pending=held.invocation.reserveIngress("status");
await assert.rejects(held.invocation.reserveIngress("status"),isDenied);
assert.equal(await held.invocation.admitBearer(held.incoming),null);
held.invocation.close(); releaseBudget(true);
await assert.rejects(pending,isDenied);
assert.equal(await held.invocation.admitBearer(held.incoming),null);
console.log("Dormant invocation scope: one budget and fixed native identity, proof-only discovered claim ledger, ordinary scoped operations, original claim identity through actual one-shot receipt permit; synthetic only.");
