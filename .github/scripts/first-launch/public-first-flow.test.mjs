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
    if(p.endsWith("/workers/subdomain"))return json({subdomain:o.wrongAccount?"other":"iliya1947a"});
    if(p==="/zones"){assert.equal(u.searchParams.get("per_page"),"50");return page(o.droppedZone?[]:[{id:zone,account:{id:account}}],50,o.badMetadata?{total_count:2}:{});}
    if(p.endsWith("/workers/routes"))return o.denied?new Response("",{status:403}):json(o.hasRoute?[{script:"vico-forum",pattern:"example.org/*"}]:[]);
    if(p.endsWith("/workers/domains")){assert.equal(u.search,"?service=vico-forum");return json(o.hasDomain?[{service:"vico-forum"}]:[]);}
    if(p.endsWith("/workers/workers")&&method==="GET"){
      if(o.workerPage2){
        const pageNumber=Number(u.searchParams.get("page"));
        return page(pageNumber===1?Array.from({length:100},(_,i)=>({id:String(i),name:"other-"+i})):[{id:worker,name:"vico-forum"}],
          100,{page:pageNumber,total_count:101,total_pages:2});
      }
      return page(o.exists?[{name:"vico-forum",id:worker}]:[]);
    }
    if(p.endsWith("/workers/workers")&&method==="POST"){
      assert.deepEqual(b,{name:"vico-forum",subdomain:{enabled:true,previews_enabled:false}});
      w={id:worker,name:"vico-forum",deployed_on:null,subdomain:{url:host,...b.subdomain},references:{domains:[]}};
      if(o.unknownCreate)throw Error("SYNTHETIC");
      return json(w);
    }
    if(p.endsWith("/workers/workers/vico-forum"))return json(o.workerDrift?{...w,id:"0".repeat(32)}:w);
    if(p.endsWith("/workers/workers/"+worker))return json(w);
    if(p.endsWith("/versions")&&method==="GET")return page(v?[v]:o.alreadyVersion?[{id:version}]:[]);
    if(p.endsWith("/assets-upload-session")){
      assert.deepEqual(b,{manifest:{"/fixture.js":{hash:"f".repeat(32),size:1}}});
      return json({jwt:"SYNTHETIC_ASSET_JWT",buckets:[]});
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
    checkBindings:async()=>!o.badBinding,smoke:async()=>{smokeCalls++;return !o.badSmoke;},report:s=>reports.push(s)});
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
  assert.deepEqual(h.reports,["FIRST_PUBLIC_WORKER result=public-https-verified"]);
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
  assert.deepEqual(h.reports,["FIRST_PUBLIC_WORKER result=verify-only-passed"]);
});
