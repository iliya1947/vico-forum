import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {publicFirstFlow} from "./public-first-flow.mjs";
import {createUploader} from "./combined-uploader.mjs";
import {verifyPublicForum,exactPublicAssetVerifier} from "./publish-first-version.mjs";
const wid="a".repeat(32), acct="d".repeat(32), sha="b".repeat(40), source="c".repeat(40), origin="https://vico-forum.iliya1947a.workers.dev";
const vid="a12ea8b8-30a2-4fb8-9b43-6643a2ea04fc",did="a12ea8b8-30a2-4fb8-9b43-6643a2ea04fd";
const model={enabled:true,head_sampling_rate:1,redact_query_string:true};
const hyperdrive=[{name:"HYPERDRIVE",type:"hyperdrive",id:"e".repeat(32)},{name:"WEB_HYPERDRIVE",type:"hyperdrive",id:"f".repeat(32)}];
const bindings=[...hyperdrive,{name:"BETTER_AUTH_SECRET",type:"secret_text",text:"fixture-secret"},
 {name:"GOOGLE_CLIENT_SECRET",type:"secret_text",text:"fixture-secret"},{name:"BETTER_AUTH_URL",type:"plain_text",text:origin},
 {name:"GOOGLE_CLIENT_ID",type:"plain_text",text:"fixture-client"}];
const data=new Map([["/assets/app.css",Buffer.from("body{color:#123}")],["/assets/app.js",Buffer.from("export{}")]]);
const hashAsset=(p,b)=>createHash("sha256").update(p).update(b).digest("hex").slice(0,32);
const manifest=Object.fromEntries([...data].map(([p,b])=>[p,{size:b.length,hash:hashAsset(p,b),mime:p.endsWith(".css")?"text/css":"text/javascript"}]));
const main=Buffer.from("export default {fetch:()=>new Response('fixture')}");
const proof=[{name:"index.js",type:"application/javascript+module",bytes:main.length,sha256:createHash("sha256").update(main).digest("hex")}];
const artifact={sha:source,manifest,metadata:{main_module:"index.js",bindings},modules:[{name:"index.js",data:new Blob([main],{type:"application/javascript+module"})}],
  listAssetPaths:()=>[...data.keys()],readAsset:p=>data.get(p)};
const assetSession="testsession."+Buffer.from(JSON.stringify({wrangler_single_asset_uploads:false})).toString("base64url")+".fixture";
const complete="completed.fixture.jwt";
async function run(fault){
 let versionBody=null,deployment=false, observed=[],messages=[],betweenReads=false,drift=false;
 const ok=(result,status=200,page)=>{
   return new Response(JSON.stringify({success:true,errors:[],messages:[],result,...(page?{result_info:page}:{})}),{status});
 };
 const fake=async(url,options)=>{
   assert.equal(options.redirect,"error");
   const u=new URL(url), p=u.pathname;
   assert.equal(u.origin,"https://api.cloudflare.com");
   observed.push({method:options.method,path:p.split("/").at(-1)});
   if(options.method==="POST"){
     if(p.endsWith("/assets-upload-session")){
       assert.deepEqual(Object.keys(JSON.parse(options.body).manifest),[...data.keys()]);
       return ok({jwt:assetSession,buckets:[Object.values(manifest).map(x=>x.hash)]},201);
     }
     if(p.endsWith("/assets/upload")){
       assert.equal(options.headers.Authorization,"Bearer "+assetSession);
       assert.equal(u.search,"?base64=true");
       assert.equal([...options.body.entries()].length,2);
       if(fault==="bad-assets")return ok({},202);
       return ok({jwt:complete},201);
     }
     if(p.endsWith("/versions")){
       assert.ok(p.endsWith("/"+wid+"/versions"));assert.equal(u.search,"?deploy=false");
       versionBody=JSON.parse(options.body);assert.equal(versionBody.assets.jwt,complete);
       assert.equal(versionBody.annotations["workers/message"],"Stage 6 exact "+source);
       return ok({id:vid},201);
     }
     if(p.endsWith("/deployments")){
       assert.deepEqual(JSON.parse(options.body),{strategy:"percentage",versions:[{version_id:vid,percentage:100}]});
       deployment=true;return ok({id:did},201);
     }
     throw Error("unexpected POST");
   }
   if(p.endsWith("/zones"))return ok([],200,{page:1,per_page:50,total_count:0,total_pages:1});
   if(p.endsWith("/workers/subdomain"))return ok({subdomain:"iliya1947a"});
   if(p.endsWith("/workers/workers/"+wid)||p.endsWith("/workers/workers/vico-forum"))return ok({name:"vico-forum",id:wid,
     deployed_on:deployment?"2026-12-15T18:20:00Z":null,subdomain:{url:origin,enabled:true,previews_enabled:false},observability:model});
   if(p.endsWith("/versions")){
     const response={success:true,errors:fault==="version-real-error"?[{code:10007}]:null,messages:null,
       result:versionBody?[{id:vid}]:[],result_info:{page:1,per_page:100,count:versionBody?1:0,total_count:fault==="version-incomplete"?1:(versionBody?1:0)}};
     return new Response(JSON.stringify(response),{status:200});
   }
   if(p.endsWith("/versions/"+vid))return ok({id:vid,...versionBody,
     modules:fault==="bad-module"?[{...versionBody.modules[0],content_base64:Buffer.from("changed").toString("base64")}]:versionBody.modules});
   if(p.endsWith("/deployments")){
     if(fault==="main-drift"&&betweenReads&&!versionBody)drift=true;
     return ok({deployments:deployment?[{id:did,versions:[{version_id:vid,percentage:100}]}]:[]});
   }
   throw Error("unexpected GET");
 };
 const fakePublic=async(url)=>{
   assert.ok(deployment);
   const u=new URL(url);assert.equal(u.origin,origin);
   if(u.pathname==="/")return new Response(null,{status:302,headers:{location:"/en"}});
   if(data.has(u.pathname))return new Response(data.get(u.pathname),{headers:{"content-type":manifest[u.pathname].mime}});
   assert.ok(["/en","/en/categories/help-solutions","/en/sign-in"].includes(u.pathname), "only canonical public routes");
   const view=u.pathname==="/en/categories/help-solutions"?'<div class="help-solutions-page"><h1>Help &amp; solutions</h1></div>':
     u.pathname==="/en/sign-in"?"<h1 id=credential-heading>Sign in to Vico Forum</h1>":"<h1>Vico Forum</h1>";
   return new Response('<title>Vico Forum</title><main>'+view+'<link href="/assets/app.css"><script src="/assets/app.js"></script></main>',{headers:{"content-type":"text/html"}});
 };
 const flow=publicFirstFlow({account:acct,token:"account-fixture",sha,packageSha:source,resumeWorkerId:wid,googleClientId:"fixture-client",expectedZones:"none",
   request:fake,readMain:async()=>drift?source:sha,checkBindings:async()=>true,envMode:"publish",observability:model,report:m=>messages.push(m),
   smoke:()=>verifyPublicForum({fetchImpl:fakePublic,verifyHtmlAssets:exactPublicAssetVerifier({fetchImpl:fakePublic,manifest,hashAsset})})});
 const result=await flow.run({proof,hyperdrive,upload:({workerId,assertState,assertMain})=>{betweenReads=true;return createUploader({
   account:acct,apiToken:"account-fixture",artifact,fetchImpl:fake,expectedSha:source,
   readMain:async()=>{await assertMain();return source;},
   hashAsset,firstPublic:{workerId,assertState}}).run();}});
 const writes=observed.filter(x=>x.method==="POST").map(x=>x.path);
 return {result,writes,messages};
}
for(const fault of ["none","bad-assets","bad-module","version-real-error","version-incomplete","main-drift"]){
 const r=await run(fault);
 assert.equal(r.result,fault==="none",JSON.stringify(r));
 assert.deepEqual(r.writes,fault==="none"?["assets-upload-session","upload","versions","deployments"]:
   fault==="bad-assets"?["assets-upload-session","upload"]:fault==="bad-module"?["assets-upload-session","upload","versions"]:[]);
 console.log(fault,"PASS",r.writes.join(" -> "));
}
