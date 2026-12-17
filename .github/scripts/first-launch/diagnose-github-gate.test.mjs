import assert from "node:assert/strict";
import test from "node:test";
import { diagnose } from "./diagnose-github-gate.mjs";
const self="10",sha="a".repeat(40),other="b".repeat(40);
const ref=observed=>({ref:"refs/heads/main",object:{type:"commit",sha:observed}});
const check=async(o={})=>{
  let refs=0,calls=0;
  const rows=await diagnose({expectedSha:sha,ownRunId:self,token:"SYNTHETIC",request:async(raw,init)=>{
    const u=new URL(raw);
    assert.equal(u.origin,"https://api.github.com");
    assert.equal(init.method,"GET");
    assert.equal(init.redirect,"error");
    calls++;
    if(u.pathname.endsWith("/git/ref/heads/main")) {
      refs++;
      return Response.json(ref(refs===1?o.first??sha:o.last??sha));
    }
    const status=u.searchParams.get("status");
    assert.equal(u.searchParams.get("per_page"),"100");
    if(status==="queued"){
      if(o.http)return Response.json({message:"DO NOT PRINT"}, {status:o.http});
      if(o.broken)return new Response("DO NOT PRINT");
      if(o.network)throw Error("DO NOT PRINT");
      if(o.total!==undefined||o.runs!==undefined)return Response.json({total_count:o.total??o.runs.length,workflow_runs:o.runs??[]});
    }
    return Response.json({total_count:0,workflow_runs:[]});
  }});
  assert.equal(JSON.stringify(rows).includes("DO NOT PRINT"),false);
  return {rows,calls};
};
test("live main matches, self excluded and other CI does not block",async()=>{
  const a=await check({runs:[{id:10,path:".github/workflows/first-real-forum.yml"},{id:20,path:".github/workflows/ci.yml"}]});
  assert.equal(a.calls,7);assert.equal(a.rows.filter(r=>r.code==="QUEUE_CLEAR").length,5);
});
test("initial main mismatch stops before queue",async()=>{
  const a=await check({first:other});assert.equal(a.calls,1);assert.equal(a.rows[0].code,"MAIN_BEFORE_SHA_MISMATCH");
});
test("late main mismatch is separate",async()=>assert.equal((await check({last:other})).rows.at(-1).code,"MAIN_AFTER_SHA_MISMATCH"));
for(const [label,opts,code] of [
  ["HTTP access",{http:403},"QUEUE_HTTP_403"],
  ["HTTP unsupported query",{http:422},"QUEUE_HTTP_422"],
  ["network",{network:true},"QUEUE_TRANSPORT_FAILED"],
  ["decode",{broken:true},"QUEUE_INVALID_JSON"],
  ["incomplete",{total:101,runs:[]},"QUEUE_INCOMPLETE_PAGE"],
  ["malformed run",{runs:[{id:"21"}]},"QUEUE_RUN_SHAPE_INVALID"],
  ["competing public workflow",{runs:[{id:21,path:".github/workflows/first-real-forum.yml@main"}]},"QUEUE_COMPETING_ROLLOUT"]
]) test(label,async()=>{const a=await check(opts);assert.equal(a.rows.find(r=>r.status==="queued").code,code);});
