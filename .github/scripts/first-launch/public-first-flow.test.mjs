import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { publicFirstFlow, readPublicationMain } from "./public-first-flow.mjs";
import { createUploader } from "./combined-uploader.mjs";
import { verifyPublicForum } from "./publish-first-version.mjs";

const account="a".repeat(32),worker="b".repeat(32),zone="c".repeat(32),sha="1".repeat(40);
const version="7c6ae832-ab20-4496-9364-9f106b2cbc5f", deployment="288e44ce-ef8f-4f0a-b591-2bf4116c2098";
const host="https://vico-forum.iliya1947a.workers.dev";
const obs={enabled:true,head_sampling_rate:1,redact_query_string:true};
const moduleCode="export default {fetch(){return new Response('fixture')}};";
const proof=[{name:"index.js",type:"application/javascript+module",bytes:Buffer.byteLength(moduleCode),
  sha256:createHash("sha256").update(moduleCode).digest("hex")}];
const hyperdrive=[{name:"HYPERDRIVE",type:"hyperdrive",id:"d".repeat(32)},{name:"WEB_HYPERDRIVE",type:"hyperdrive",id:"e".repeat(32)}];
const simulatedFiles={"/fixture.js":{hash:"f".repeat(32),size:1,mime:"text/javascript; charset=utf-8"}};
const auth=[{name:"BETTER_AUTH_SECRET",type:"secret_text",text:"SYNTHETIC_BETTER"},
  {name:"GOOGLE_CLIENT_SECRET",type:"secret_text",text:"SYNTHETIC_GOOGLE"},
  {name:"BETTER_AUTH_URL",type:"plain_text",text:host},{name:"GOOGLE_CLIENT_ID",type:"plain_text",text:"SYNTHETIC_CLIENT"}];

function harness(o={}){
  const calls=[],reports=[];
  let w,v,depl, smokeCalls=0, mainReads=0, inspectedVersion=false;
  const json=(result,info)=>Response.json({success:true,errors:[],result,...(info?{result_info:info}:{})});
  const page=(result,size=100,overrides={})=>json(result,{page:1,per_page:size,count:result.length,total_count:result.length,total_pages:result.length?1:0,...overrides});
  const request=async (raw,{method,body})=>{
    const u=new URL(raw), p=u.pathname.replace("/client/v4","");
    const b=typeof body==="string"?JSON.parse(body):undefined;
    calls.push({method,p,q:u.search,b});
    if(p.endsWith("/workers/subdomain")){if(o.timeout)throw new DOMException("fixture","TimeoutError");return json({subdomain:o.wrongAccount?"other":"iliya1947a"});}
    if(p==="/zones"){assert.equal(u.searchParams.get("per_page"),"50");return page(o.droppedZone?[]:[{id:zone,account:{id:account}}],50,o.badMetadata?{total_count:2}:{});}
    if(p.endsWith("/workers/routes"))return o.denied?new Response("",{status:403}):json(o.hasRoute?[{script:"vico-forum",pattern:"example.org/*"}]:[]);
    if(p.endsWith("/workers/domains")){
      if(u.search===""){if(o.domainEvidence)return o.domainEvidence();return page([]);}
      assert.equal(u.search,"?service=vico-forum");if(o.domainReply)return o.domainReply();return json(o.hasDomain?[{service:"vico-forum"}]:[]);
    }
    if(p.endsWith("/workers/workers")&&method==="GET"){
      if(o.workerEvidence)return o.workerEvidence();
      if(o.workerPage2){
        const pageNumber=Number(u.searchParams.get("page"));
        return page(pageNumber===1?Array.from({length:100},(_,i)=>({id:String(i),name:"other-"+i})):[{id:worker,name:"vico-forum"}],
          100,{page:pageNumber,total_count:101,total_pages:2});
      }
      return page(o.exists?[{name:"vico-forum",id:worker}]:[]);
    }
    if(p.endsWith("/workers/workers")&&method==="POST"){
      assert.deepEqual(b,{name:"vico-forum",observability:obs,subdomain:{enabled:true,previews_enabled:false}});
      w={id:worker,name:"vico-forum",deployed_on:null,observability:o.badObservability?{...obs,redact_query_string:false}:obs,subdomain:{url:host,...b.subdomain},references:{domains:[]}};
      if(o.unknownCreate)throw Error("SYNTHETIC");
      return json(w);
    }
    if(p.endsWith("/workers/workers/vico-forum"))return json(o.workerDrift?{...w,id:"0".repeat(32)}:w);
    if(p.endsWith("/workers/workers/"+worker))return json(w);
    if(p.endsWith("/versions")&&method==="GET")return page(v?[v]:o.alreadyVersion?[{id:version}]:[]);
    if(p.endsWith("/assets-upload-session")){
      assert.deepEqual(b,{manifest:{"/fixture.js":{hash:"f".repeat(32),size:1}}});
      return o.singleAsset?json({jwt:"synthetic."+Buffer.from(JSON.stringify({wrangler_single_asset_uploads:true})).toString("base64url")+".fixture",buckets:[["f".repeat(32)]]}):
        json({jwt:"SYNTHETIC_ASSET_JWT",buckets:[]});
    }
    if(p.endsWith("/workers/assets/upload/"+"f".repeat(32))){
      assert.equal(method,"POST");assert.equal(u.search,"");assert.ok(Buffer.isBuffer(body));assert.equal(body.toString(),"A");
      return Response.json({success:true,result:{jwt:"SYNTHETIC_ASSET_JWT"}},{status:201});
    }
    if(p.endsWith("/"+worker+"/versions")&&method==="POST"){
      assert.equal(u.search,"?deploy=false");
      assert.equal(b.keep_bindings,undefined);
      assert.deepEqual(b.bindings,[...hyperdrive,...auth,{name:"ASSETS",type:"assets"}]);
      assert.equal(b.assets.jwt,"SYNTHETIC_ASSET_JWT");
      v={...b,id:version,bindings:b.bindings.map(x=>x.type==="secret_text"?{name:x.name,type:x.type}:x)};
      if(o.unknownVersion)throw Error("SYNTHETIC");
      return json(v);
    }
    if(p.endsWith("/versions/"+version)){inspectedVersion=true;return json(o.badVersion?{...v,modules:[]}:v);}
    if(p.endsWith("/deployments")&&method==="GET")return json({deployments:depl?[o.wrongActive?{...depl,versions:[{version_id:"other",percentage:100}]}:depl]:o.alreadyDeployment?[{}]:[]});
    if(p.endsWith("/deployments")&&method==="POST"){
      assert.deepEqual(b,{strategy:"percentage",versions:[{version_id:version,percentage:100}]});
      depl={...b,id:deployment}; w.deployed_on="2026-12-15T13:00:00Z";
      if(o.unknownDeploy)throw Error("SYNTHETIC");
      return json(depl);
    }
    throw Error("Unexpected mock request");
  };
  const flow=publicFirstFlow({account,token:"SYNTHETIC_TOKEN",expectedZones:zone,request,sha,googleClientId:"SYNTHETIC_CLIENT",envMode:o.verify?"verify":"publish",
    readMain:async()=>{if(o.mainUnavailable)throw Error("SYNTHETIC"); return ++mainReads===(o.driftAt??-1)||o.driftAfterReadback&&inspectedVersion?"2".repeat(40):sha;},
    observability:obs,checkBindings:async()=>!o.badBinding,smoke:async()=>{smokeCalls++;return !o.badSmoke;},report:s=>reports.push(s)});
  const run=()=>flow.run({proof,hyperdrive,upload:({workerId,assertState})=>createUploader({account,fetchImpl:request,
    readMain:async()=>sha,apiToken:"SYNTHETIC_TOKEN",expectedSha:sha,hashAsset:async()=>"f".repeat(32),
    artifact:{sha,manifest:simulatedFiles,metadata:{main_module:"index.js",keep_bindings:["secret_text","secret_key"],
      bindings:[...hyperdrive,...auth],assets:{config:{}}},
      modules:[{name:"index.js",data:new Blob([moduleCode],{type:"application/javascript+module"})}],
      listAssetPaths:async()=>["/fixture.js"],readAsset:async()=>Buffer.from("A")},firstPublic:{workerId,assertState}}).run()});
  return {calls,reports,run,smokeCalls:()=>smokeCalls};
}
const posts=h=>h.calls.filter(c=>c.method==="POST");
test("first version is the real package, publishes only after byte and binding proof",async()=>{
  const h=harness();assert.equal(await h.run(),true);assert.equal(h.smokeCalls(),1);
  assert.deepEqual(posts(h).map(x=>x.p.split("/").at(-1)),["workers","assets-upload-session","versions","deployments"]);
  assert.deepEqual(h.reports,["FIRST_PUBLIC_WORKER result=public-https-verified",
    "FIRST_PUBLIC_WORKER_DOMAINS http=200 cf_codes=none envelope=EMPTY_ARRAY pagination=ABSENT"]);
  await assert.rejects(h.run,/DO_NOT_REPEAT/);
});
test("read-only preflight executes no writes",async()=>{const h=harness({verify:true});assert.equal(await h.run(),true);assert.equal(posts(h).length,0);});
for(const [name, opts, writes, stage] of [
  ["wrong account",{wrongAccount:true},0,"ACCOUNT_SUBDOMAIN"],
  ["partial zone list",{droppedZone:true},0,"ZONE_READ"],
  ["contradictory pagination",{badMetadata:true},0,"ZONE_READ"],
  ["missing route permission",{denied:true},0,"WORKERS_ROUTES_READ_ACCESS_DENIED"],
  ["foreign zone route",{hasRoute:true},0,"WORKERS_ROUTES_READ"],
  ["custom domain already attached",{hasDomain:true},0,"WORKER_DOMAINS_READ"],
  ["wrong Hyperdrive",{badBinding:true},0,"HYPERDRIVE_READ"],
  ["main ref read failed",{mainUnavailable:true},0,"GITHUB_MAIN_READ_UNVERIFIED"],
  ["existing Worker",{exists:true},0,"WORKER_ABSENCE"],
  ["existing Worker on second page",{workerPage2:true},0,"WORKER_ABSENCE"],
  ["main drift before create",{driftAt:2},0,"GITHUB_MAIN_DRIFT"],
  ["main drift before upload",{driftAt:3},1,"GITHUB_MAIN_DRIFT"],
  ["main drift before deployment",{driftAfterReadback:true},3,"GITHUB_MAIN_DRIFT"],
  ["unknown create",{unknownCreate:true},1,"CREATE_EMPTY_WORKER"],
  ["Worker ID changed",{workerDrift:true},1,"VERIFY_EMPTY_WORKER"],
  ["unexpected prior version",{alreadyVersion:true},1,"VERIFY_EMPTY_WORKER"],
  ["unexpected prior deployment",{alreadyDeployment:true},1,"VERIFY_EMPTY_WORKER"],
  ["unknown version receipt",{unknownVersion:true},3,"UPLOAD_FIRST_VERSION"],
  ["version bytes missing",{badVersion:true},3,"VERIFY_VERSION_AND_BINDINGS"],
  ["unknown deployment receipt",{unknownDeploy:true},4,"DEPLOY_FIRST_VERSION"],
  ["active version different",{wrongActive:true},4,"ACTIVE_DEPLOYMENT_READBACK"],
  ["HTTPS smoke failed",{badSmoke:true},4,"PUBLIC_FORUM_SMOKE"],
]) test(name,async()=>{const h=harness(opts);assert.equal(await h.run(),false);assert.equal(posts(h).length,writes);
  assert.equal(h.reports[0],"FIRST_PUBLIC_WORKER stage="+stage+" result=hold action=readback-no-retry");
  if(writes) assert.equal(h.calls.at(-1).method,"GET");
});
test("HTTP 200 placeholder is not readiness",async()=>{
  await assert.rejects(verifyPublicForum({fetchImpl:async()=>new Response("<title>Hello World</title>",{headers:{"Content-Type":"text/html"}})}),/CONTENT_NOT_CONFIRMED/);
});

test("main reader uses only the exact ref and rejects an invalid response",async()=>{
  const calls=[];
  assert.equal(await readPublicationMain(async p=>{calls.push(p);return {ref:"refs/heads/main",object:{type:"commit",sha}};}),sha);
  assert.deepEqual(calls,["/git/ref/heads/main"]);
  await assert.rejects(readPublicationMain(async()=>({ref:"refs/heads/other",object:{type:"commit",sha}})),/REF_UNVERIFIED/);
});
test("first-public job contains no Actions queue API and needs no actions scope",()=>{
  const here=new URL("./public-first-job.mjs",import.meta.url);
  const yml=new URL("../../workflows/first-real-forum.yml",import.meta.url);
  assert.doesNotMatch(readFileSync(here,"utf8"),/\/actions\/runs|checkMainAndQueue/);
  const y=readFileSync(yml,"utf8");
  assert.doesNotMatch(y,/actions: read/);
  assert.match(y,/group: production-worker-rollout\s+cancel-in-progress: false/);
});

test("manual verify-only ignores a supplied upload, reads inventory and makes zero writes",async()=>{
  const h=harness({verify:true});
  assert.equal(await h.run(),true);
  assert.equal(h.smokeCalls(),0);
  assert.ok(h.calls.some(c=>c.p.endsWith("/workers/subdomain")));
  assert.ok(h.calls.some(c=>c.p==="/zones"));
  assert.ok(h.calls.some(c=>c.p.endsWith("/workers/workers")));
  assert.ok(h.calls.every(c=>c.method==="GET"));
  assert.deepEqual(h.reports,["FIRST_PUBLIC_WORKER result=verify-only-passed",
    "FIRST_PUBLIC_WORKER_DOMAINS http=200 cf_codes=none envelope=EMPTY_ARRAY pagination=ABSENT"]);
});

test("first launch supports Wrangler single-asset raw bytes without calling bulk upload",async()=>{
  const h=harness({singleAsset:true});assert.equal(await h.run(),true);
  assert.equal(posts(h).filter(c=>c.p.includes("/workers/assets/upload/")).length,1);
  assert.equal(posts(h).some(c=>c.p.endsWith("/workers/assets/upload")),false);
});
test("observability mismatch after create holds before any asset or version write",async()=>{
  const h=harness({badObservability:true});assert.equal(await h.run(),false);assert.equal(posts(h).length,1);
  assert.match(h.reports[0],/stage=VERIFY_EMPTY_WORKER result=hold/);
});
test("transport timeout is reported without provider details or retry",async()=>{
  const h=harness({timeout:true});assert.equal(await h.run(),false);assert.equal(h.calls.length,1);
  assert.match(h.reports[0],/stage=ACCOUNT_SUBDOMAIN_TIMEOUT result=hold action=readback-no-retry/);
});

test("domains diagnostic distinguishes provider HTTP rejection without logging private strings",async()=>{
  const h=harness({verify:true,domainReply:()=>Response.json({success:false,errors:[
    {code:7003,message:"PRIVATE_TOKEN_AND_HOST"}, {code:"PRIVATE_NOT_A_NUMBER"}],result:null},{status:404,headers:{"x-test":"PRIVATE_HEADER"}})});
  assert.equal(await h.run(),false);assert.equal(posts(h).length,0);
  assert.match(h.reports[0],/stage=WORKER_DOMAINS_READ result=hold/);
  assert.deepEqual(h.reports.slice(1),["FIRST_PUBLIC_WORKER_DOMAINS http=404 cf_codes=7003 envelope=SUCCESS_NOT_TRUE pagination=ABSENT"]);
});
test("domains diagnostic distinguishes invalid JSON and unexpected successful shape",async()=>{
  for(const [domainReply,shape] of [
    [()=>new Response("PRIVATE_HTML",{status:502}),"NON_JSON"],
    [()=>Response.json({success:true,errors:[],result:{hostname:"PRIVATE_HOST"}}),"RESULT_NOT_ARRAY"]
  ]){
    const h=harness({verify:true,domainReply});assert.equal(await h.run(),false);assert.equal(posts(h).length,0);
    assert.match(h.reports[1],new RegExp("envelope="+shape));assert.doesNotMatch(h.reports.join("\n"),/PRIVATE/);
  }
});
test("domains diagnostic identifies partial metadata without changing existing decision",async()=>{
  const h=harness({verify:true,domainReply:()=>Response.json({success:true,errors:[],result:[],
    result_info:{page:1,count:0,total_count:2,total_pages:2}})});
  assert.equal(await h.run(),true);assert.equal(posts(h).length,0);
  assert.match(h.reports[1],/envelope=EMPTY_ARRAY pagination=CONTRADICTORY_OR_PARTIAL/);
});

test("unexpected domain error field reports independent shapes and stays read-only",async()=>{
  for(const [fields, errorsShape, resultShape, pagination] of [
    [{result:[]},"MISSING","EMPTY_ARRAY","ABSENT"],
    [{errors:null,result:[],result_info:{page:1,total_count:0}},"NULL","EMPTY_ARRAY","PRESENT"],
    [{errors:"PRIVATE_ERR",result:[{hostname:"PRIVATE_HOST"}]},"OTHER","NONEMPTY_ARRAY","ABSENT"],
    [{errors:{message:"PRIVATE_ERR"},result:{hostname:"PRIVATE_HOST"}},"OTHER","OTHER","ABSENT"],
    [{errors:null,result:null},"NULL","NULL","ABSENT"],
    [{errors:null},"NULL","MISSING","ABSENT"],
    [{errors:null,result:[],result_info:{page:1,total_count:1,total_pages:2}},"NULL","EMPTY_ARRAY","CONTRADICTORY_OR_PARTIAL"]
  ]){
    const h=harness({verify:true,domainReply:()=>Response.json({success:true,...fields})});
    assert.equal(await h.run(),false);
    assert.ok(h.calls.every(c=>c.method==="GET"));
    assert.match(h.reports[0],/stage=WORKER_DOMAINS_READ result=hold/);
    const log=h.reports.at(-1);
    const count = fields.result_info?.count === undefined ? "MISSING" : "MATCH";
    const scope = errorsShape==="NULL" ? " scoped_count_vs_rows="+count : "";
    assert.equal(log,"FIRST_PUBLIC_WORKER_DOMAINS http=200 cf_codes=none envelope=ERRORS_NOT_ARRAY pagination="+pagination+scope+" errors_shape="+errorsShape+" result_shape="+resultShape);
    assert.doesNotMatch(h.reports.join("\n"),/PRIVATE/);
  }
});

test("null Domains HOLD observes both inventories independently without adopting either as PASS",async()=>{
  const domainReply=()=>Response.json({success:true,errors:null,result:[],result_info:{count:0}});
  const h=harness({verify:true,domainReply,domainEvidence:()=>{throw Error("PRIVATE_DOMAINS");},
    workerEvidence:()=>Response.json({success:true,errors:null,result:[{id:"PRIVATE_WORKER_ID",name:"vico-forum",message:"PRIVATE_MESSAGE"}],
      result_info:{page:1,count:1,total_count:2,total_pages:2}})});
  assert.equal(await h.run(),false);
  assert.ok(h.calls.every(c=>c.method==="GET"));
  assert.equal(h.calls.filter(c=>c.p.endsWith("/workers/domains")).length,2);
  assert.deepEqual(h.calls.filter(c=>c.p.endsWith("/workers/workers")).map(c=>c.q),["?page=1&per_page=100"]);
  assert.match(h.reports[0],/stage=WORKER_DOMAINS_READ result=hold/);
  assert.match(h.reports[1],/endpoint=DOMAINS_UNFILTERED outcome=TRANSPORT_FAILURE$/);
  assert.match(h.reports[2],/endpoint=WORKERS_FIRST_PAGE http=200 outcome=OBSERVED errors_shape=NULL result_shape=NONEMPTY_ARRAY page=FIRST count_vs_rows=MATCH total_vs_rows=MORE pages=MULTIPLE target=OBSERVED$/);
  assert.equal(h.reports[3],"FIRST_PUBLIC_WORKER_INVENTORY endpoint=HYPERDRIVE_BINDINGS outcome=VERIFIED");
  assert.doesNotMatch(h.reports.join("\n"),/PRIVATE|vico-forum|verify-only-passed/);
  const p=harness({domainReply});
  assert.equal(await p.run(),false);
  assert.ok(p.calls.every(c=>c.method==="GET"));
  assert.equal(p.calls.filter(c=>c.p.endsWith("/workers/domains")).length,1);
  assert.equal(p.calls.some(c=>c.p.endsWith("/workers/workers")),false);
  assert.doesNotMatch(p.reports.join("\n"),/FIRST_PUBLIC_WORKER_INVENTORY/);
});