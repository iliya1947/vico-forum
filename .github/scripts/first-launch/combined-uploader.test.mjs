import test from "node:test";
import assert from "node:assert/strict";
import { createUploader } from "./combined-uploader.mjs";
const sha="a".repeat(40);
const priorId="8d44bf36-3717-426e-889e-bc12c237118e", priorVersion="4096f13e-af1b-4173-8b82-3ad0331fa72c";
const version="0280c44c-c693-46d0-96af-89712a2cdb62";
function fixture({preview=false,message="Stage 6 exact "+sha}={}){
  const seen=[];
  const fetchImpl=async(raw,{method})=>{
    const p=new URL(raw).pathname;
    seen.push([method,p]);
    const ok=result=>Response.json({success:true,result});
    if(p.endsWith("/subdomain"))return ok({enabled:false,previews_enabled:false});
    if(p.endsWith("/deployments"))return ok({deployments:[{id:priorId,created_on:"2026-12-15T13:00:00Z",versions:[{version_id:priorVersion,percentage:100}]}]});
    if(p.endsWith("/assets-upload-session"))return ok({jwt:"SYNTHETIC",buckets:[]});
    if(p.endsWith("/versions")&&method==="POST")return ok({id:version,metadata:preview===null?{}:{has_preview:preview}});
    if(p.endsWith("/versions/"+version))return ok({id:version,annotations:message===null?{}:{"workers/message":message}});
    throw Error("unexpected request");
  };
  const module=new Blob(["sample"],{type:"application/javascript+module"});
  const run=createUploader({account:"b".repeat(32),apiToken:"SYNTHETIC",expectedSha:sha,fetchImpl,
    readMain:async()=>sha,hashAsset:async()=>"c".repeat(32),artifact:{
      sha,manifest:{"/asset.js":{hash:"c".repeat(32),size:1}},metadata:{main_module:"index.js",bindings:[]},
      modules:[{name:"index.js",data:module}],listAssetPaths:async()=>["/asset.js"],readAsset:async()=>Buffer.from("A"),
    }}).run;
  return {seen,run};
}
test("legacy missing preview flag blocks the existing uploader",async()=>{
  const h=fixture({preview:null});await assert.rejects(h.run(),/VERIFY_WITHOUT_RETRY|RECONCILE_WITHOUT_RETRY/);
  assert.equal(h.seen.filter(([m,p])=>m==="POST"&&p.endsWith("/versions")).length,1);
  assert.ok(!h.seen.some(([,p])=>p.endsWith("/versions/"+version)));
});
test("legacy missing exact provenance blocks the existing uploader",async()=>{
  const h=fixture({message:null});await assert.rejects(h.run(),/VERIFY_WITHOUT_RETRY|RECONCILE_WITHOUT_RETRY/);
  assert.equal(h.seen.filter(([m,p])=>m==="POST"&&p.endsWith("/versions")).length,1);
  assert.ok(h.seen.some(([,p])=>p.endsWith("/versions/"+version)));
});
test("legacy accepts explicit preview=false and exact provenance",async()=>{
  assert.equal((await fixture().run()).id,version);
});
