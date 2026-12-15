import assert from "node:assert/strict";
import test from "node:test";
import {createActiveWorkerRelease,workerId} from "./active-worker-release.mjs";

const origin="https://vico-forum.iliya1947a.workers.dev";
const account="1".repeat(32), sha="a".repeat(40);
const a="00000000-0000-4000-8000-000000000001";
const b="00000000-0000-4000-8000-000000000002";
const heldVersion="00000000-0000-4000-8000-000000000003";
const old="00000000-0000-4000-8000-000000000010";
const staged="00000000-0000-4000-8000-000000000011";
const newer="00000000-0000-4000-8000-000000000012";
const traffic=(version_id,percentage)=>({version_id,percentage});
const A=[traffic(a,100)], Z=[traffic(a,100),traffic(b,0)], B=[traffic(b,100)];
const times={
  [old]:"2026-12-15T16:00:00.000Z",[staged]:"2026-12-15T16:01:00.000Z",[newer]:"2026-12-15T16:02:00.000Z",
};

function fixture({mode="stage",fault,overrideMeta,wrongCandidate=false,held=null,heldTraffic=null}={}){
  let active=mode==="promote"||fault==="foreign-stage"?staged:old;
  let versions=heldTraffic??(mode==="promote"||fault==="foreign-stage"?Z:fault==="wrong-baseline"?B:A);
  let mainReads=0;
  const calls=[],reports=[],smokeCalls=[],published=[];
  const getWorkers=()=>({
    id:workerId,name:"vico-forum",deployed_on:times[active],
    subdomain:{url:origin,enabled:true,previews_enabled:fault==="open-preview"},
    references:{domains:[]},observability:{enabled:true,head_sampling_rate:1,redact_query_string:true}
  });
  const response=(result,extras={})=>Response.json({success:true,errors:[],result,...extras});
  const request=async(raw,init)=>{
    const u=new URL(raw), p=u.pathname.replace("/client/v4","");
    assert.equal(u.origin,"https://api.cloudflare.com");
    assert.equal(init.redirect,"error");
    assert.equal(init.headers.Authorization,"Bearer fixture");
    calls.push([init.method,p,u.search]);
    const worker="/accounts/"+account+"/workers";
    if(p==="/zones"){
      assert.equal(u.searchParams.get("account.id"),account);
      assert.equal(u.searchParams.get("page"),"1");
      assert.equal(u.searchParams.get("per_page"),"50");
      return response(fault==="zone-present"?[{id:"0".repeat(32)}]:[],{
        result_info:overrideMeta??{count:0,total_count:0,total_pages:1,page:1,per_page:50}
      });
    }
    if(p===worker+"/workers/vico-forum"||p===worker+"/workers/"+workerId)return response(getWorkers());
    assert.equal(p,worker+"/scripts/vico-forum/deployments");
    assert.equal(u.search,"");
    if(init.method==="GET"){
      if(fault==="first-b-but-later-a-newer")return response({deployments:[
        {id:newer,created_on:"2026-12-15T15:59:00.000Z",versions:B},
        {id:old,created_on:times[old],versions:A},
      ]});
      const vv=wrongCandidate&&active===staged?[traffic(a,100),traffic(newer,0)]:versions;
      return response({deployments:[{id:active,created_on:times[active],versions:vv},
        ...(fault==="ambiguous-deployment"?[{id:newer,created_on:times[active],versions:A}]:[])]});
    }
    assert.equal(init.method,"POST");
    const d=JSON.parse(init.body);
    assert.equal(d.strategy,"percentage");
    published.push(d.versions);
    if(fault==="bad-write")return Response.json({success:false,result:null,errors:[{code:1}]},{status:400});
    if(fault==="unknown-write")throw Error("socket lost");
    active=mode==="promote"?newer:staged;
    versions=d.versions;
    return response({id:active});
  };
  const release=createActiveWorkerRelease({
    account,token:"fixture",sha,baseline:a,deploymentId:mode==="discover"?null:mode==="promote"?staged:old,
    candidate:mode==="promote"?b:null,held,request,
    readMain:async()=>{ mainReads++;return fault==="main-drift"&&mainReads>=2?"f".repeat(40):sha; },
    checkBindings:async()=>{assert.notEqual(mode,"discover");return fault!=="binding";},
    verifyVersion:async id=>{assert.equal(id,b);if(fault==="unverified-module")throw Error("bad module");},
    smoke:async id=>{smokeCalls.push(id);return !(fault==="smoke-failed"||fault==="public-failed"&&id===null);},
    recordStaged:async r=>reports.push(r),report:m=>reports.push(m),delay:async()=>undefined,
  });
  const upload=async({assertState,assertMain})=>{
    await assertState();await assertMain();
    const uploaded=fault==="reused-held-version"?held:b;
    await assertState(uploaded);
    return {status:"UPLOADED_ONLY",id:uploaded,sha};
  };
  return {run:()=>release.run(mode,{upload}),calls,reports,smokeCalls,published};
}

test("stage creates exactly one A100/B0 deployment and records the exact staged receipt",async()=>{
  const f=fixture();
  assert.equal(await f.run(),true);
  assert.deepEqual(f.published,[Z]);
  assert.deepEqual(f.smokeCalls,[b]);
  assert.ok(f.reports.some(r=>r?.candidate===b&&r?.deployment===staged));
  assert.match(f.reports.at(-1),/AWAITING_EXACT_VERSION_OPERATOR_PROOF/);
});
test("promote smokes candidate before one B100 write, then verifies unpinned public",async()=>{
  const f=fixture({mode:"promote"});
  assert.equal(await f.run(),true);
  assert.deepEqual(f.published,[B]);
  assert.deepEqual(f.smokeCalls,[b,null]);
  assert.match(f.reports.at(-1),/HTTPS_VERIFIED/);
});
test("probe is read-only",async()=>{
  const f=fixture({mode:"probe"});
  assert.equal(await f.run(),true);
  assert.ok(f.calls.length>0&&f.calls.every(c=>c[0]==="GET"));
});
for(const fault of ["main-drift","open-preview","zone-present","binding","unverified-module"]){
  test(fault+" prevents all traffic writes",async()=>{
    const f=fixture({fault});
    assert.equal(await f.run(),false);
    assert.deepEqual(f.published,[]);
  });
}
test("partial or contradictory zone inventory holds before a write",async()=>{
  const f=fixture({overrideMeta:{page:1,per_page:50,count:0,total_count:2,total_pages:1}});
  assert.equal(await f.run(),false);
  assert.deepEqual(f.published,[]);
});
for(const fault of ["bad-write","unknown-write"]){
  test(fault+" is readback-only, no second POST or fallback fraction",async()=>{
    const f=fixture({fault});
    assert.equal(await f.run(),false);
    assert.deepEqual(f.published,[Z]);
    assert.equal(f.calls.filter(c=>c[0]==="POST").length,1);
    assert.deepEqual(f.smokeCalls,[]);
  });
}
test("promote refuses a different staged candidate even with a 0 percent mapping",async()=>{
  const f=fixture({mode:"promote",wrongCandidate:true});
  assert.equal(await f.run(),false);
  assert.deepEqual(f.published,[]);
});
test("failed B0 smoke keeps normal A traffic and records no staging receipt",async()=>{
  const f=fixture({fault:"smoke-failed"});
  assert.equal(await f.run(),false);
  assert.deepEqual(f.published,[Z]);
  assert.ok(!f.reports.some(r=>r?.candidate===b));
});
test("failed post-promotion smoke stops without an automatic rollback",async()=>{
  const f=fixture({mode:"promote",fault:"public-failed"});
  assert.equal(await f.run(),false);
  assert.deepEqual(f.published,[B]);
  assert.deepEqual(f.smokeCalls,[b,null]);
});

test("discover reports exact sole A100 with protection and no other effects",async()=>{
  const f=fixture({mode:"discover"});
  assert.equal(await f.run(),true);
  assert.deepEqual(f.reports,["VICO_ACTIVE_RELEASE current_a100_deployment="+old+" baseline_version="+a]);
  assert.ok(f.calls.every(c=>c[0]==="GET"));
  assert.deepEqual(f.published,[]);
  assert.deepEqual(f.smokeCalls,[]);
});
for(const fault of ["foreign-stage","wrong-baseline","ambiguous-deployment","open-preview","zone-present","main-drift"]){
  test("discover holds on "+fault+" and reports no deployment UUID",async()=>{
    const f=fixture({mode:"discover",fault});
    assert.equal(await f.run(),false);
    assert.doesNotMatch(f.reports.join("\n"),/current_a100_deployment=/);
    assert.ok(f.calls.every(c=>c[0]==="GET"));
    assert.deepEqual(f.published,[]);
  });
}

for(const mode of ["discover","stage"]){
  test(mode+" cannot substitute a newer later A row for the serving B first row",async()=>{
    const f=fixture({mode,fault:"first-b-but-later-a-newer"});
    assert.equal(await f.run(),false);
    assert.doesNotMatch(f.reports.join("\n"),/current_a100_deployment=/);
    assert.ok(f.calls.every(c=>c[0]==="GET"));
    assert.deepEqual(f.published,[]);
  });
}

test("an exact held 0 percent candidate can be replaced without changing A100", async()=>{
  const f=fixture({held:heldVersion,heldTraffic:[traffic(a,100),traffic(heldVersion,0)]});
  assert.equal(await f.run(),true);
  assert.deepEqual(f.published,[Z]);
  assert.deepEqual(f.smokeCalls,[b]);
  assert.ok(f.reports.some(r=>r?.candidate===b&&r?.deployment===staged));
});
for(const [label,heldTraffic,fault] of [
  ["old version differs", Z, undefined],
  ["old version serves traffic", [traffic(a,99),traffic(heldVersion,1)], undefined],
  ["unexpected third version", [traffic(a,100),traffic(heldVersion,0),traffic(b,0)], undefined],
  ["upload returned the old version", [traffic(a,100),traffic(heldVersion,0)], "reused-held-version"],
]){
  test("restaging rejects "+label, async()=>{
    const f=fixture({held:heldVersion,heldTraffic,fault});
    assert.equal(await f.run(),false);
    assert.deepEqual(f.published,[]);
    assert.deepEqual(f.smokeCalls,[]);
  });
}
