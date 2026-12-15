import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFile,realpath} from "node:fs/promises";
import {resolve} from "node:path";
import {assertProtectedAuthInputs} from "./protected-auth-inputs.mjs";
import {decodeDryRunPacket} from "./dry-run-packet.mjs";
import {snapshotViteAssets} from "./vite-static-snapshot.mjs";
import {createUploader} from "./combined-uploader.mjs";
import {makeFirstLaunchMetadata,firstLaunchAssetManifest,firstPublicationPackageContract} from "./first-launch-metadata.mjs";
import {verifyFirstPublicHyperdrive} from "./first-launch-cloudflare-preflight.mjs";
import {verifyPublicForum,exactPublicAssetVerifier} from "./publish-first-version.mjs";
import {publicFirstFlow,readPublicationMain} from "./public-first-flow.mjs";

const e=process.env, sha=e.EXPECTED_SHA, repo="iliya1947/vico-forum";
const packageSha="b90f17476fc068a4d7bf8db7ac4ad7eb31215b09";
const markerName="stage6-first-upload-vico-forum", originalTag="e734b752b3ee7f36979767a68e2f994359c424c2";
const originalRun="49608413264", workerId="fb1d079c1e524b62bd3cff5d0f76f921";
const recoveryName="stage6-first-upload-resume-vico-forum";
const mode=process.argv[2];
const pin=/^[a-f0-9]{40}$/;
const fail=()=>{throw Error("PROTECTED_RECOVERY_CONTEXT_FAILED");};
const currentGit=(dir)=>execFileSync("git",["-C",dir,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
async function main(){
  if(e.GITHUB_ACTIONS!=="true"||e.GITHUB_REPOSITORY!==repo||e.GITHUB_REF!=="refs/heads/main"||e.GITHUB_RUN_ATTEMPT!=="1"||
     !pin.test(sha??"")||sha!==e.GITHUB_SHA||!/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??"")||
     e.GITHUB_WORKFLOW_REF!==repo+"/.github/workflows/resume-first-forum.yml@refs/heads/main"||
     !e.GITHUB_TOKEN||e.DB_PREFLIGHT_SHA!==sha||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID||
     e.UPLOAD_CONFIRMATION!=="resume-first-real-forum-publication-confirmed"||
     !["probe","reserve","publish"].includes(mode))fail();
  const root=await realpath(process.cwd()), control=resolve(root,"../control");
  if(currentGit(root)!==packageSha||currentGit(control)!==sha)fail();
  const gh=async(path,body)=>{
    const method=body===undefined?"GET":"POST";
    const tags=new Set(["/git/ref/heads/main","/git/ref/tags/"+markerName,"/git/tags/"+originalTag,"/git/ref/tags/"+recoveryName,"/actions/runs/"+originalRun]);
    if(!(method==="GET"&&(tags.has(path)||/^\/git\/tags\/[a-f0-9]{40}$/.test(path)))&&
       !(method==="POST"&&mode==="reserve"&&["/git/tags","/git/refs"].includes(path)))fail();
    return fetch("https://api.github.com/repos/"+repo+path,{method,
      headers:{Authorization:"Bearer "+e.GITHUB_TOKEN,Accept:"application/vnd.github+json","Content-Type":"application/json"},
      ...(method==="POST"?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000)});
  };
  const get=async path=>{const r=await gh(path);if(r.status!==200)fail();return r.json();};
  const readMain=()=>readPublicationMain(get);
  if(await readMain()!==sha)fail();
  const raw=JSON.parse(await readFile(resolve(root,"wrangler.jsonc"),"utf8"));
  const hyperdrive=raw.hyperdrive.map(({binding,id})=>({name:binding,type:"hyperdrive",id}));
  const account=e.CLOUDFLARE_ACCOUNT_ID,token=e.CLOUDFLARE_API_TOKEN;
  let verifyHtmlAssets;
  const buildFlow=(readMain,envMode)=>publicFirstFlow({
    account,token,sha,packageSha,resumeWorkerId:workerId,googleClientId:e.GOOGLE_CLIENT_ID,
    expectedZones:"none",envMode,readMain,observability:raw.observability,
    checkBindings:async()=>{await verifyFirstPublicHyperdrive({account,token,bindings:hyperdrive});return true;},
    smoke:async()=>{
      for(let i=0;i<3;i++){
        try{return await verifyPublicForum({fetchImpl:fetch,verifyHtmlAssets});}
        catch{if(i===2)return false;await new Promise(r=>setTimeout(r,2000*(i+1)));}
      }
      return false;
    }
  });
  if(mode==="probe"){
    const ref=await get("/git/ref/tags/"+markerName);
    if(ref.ref!=="refs/tags/"+markerName||ref.object?.type!=="tag"||ref.object.sha!==originalTag)fail();
    return buildFlow(readMain,"resume-verify").run();
  }
  if(e.CF_PREFLIGHT_SHA!==sha||e.CF_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)fail();
  const configPath=resolve(root,"build/server/wrangler.json");
  const config=JSON.parse(await readFile(configPath));
  const dry=await decodeDryRunPacket(await readFile(process.argv[3]),config,packageSha);
  if(!hyperdrive.every(x=>dry.metadata.bindings.some(y=>y.name===x.name&&y.id===x.id&&y.type===x.type)))fail();
  const snap=await snapshotViteAssets({projectRoot:root,configPath,sha:packageSha});
  const proof={manifest:snap.manifestDigest,modules:createHash("sha256").update(JSON.stringify(dry.proof)).digest("hex"),
    package_contract:firstPublicationPackageContract({raw,config,dry,snapshot:snap})};
  const verifyOriginal=async()=>{
    const ref=await get("/git/ref/tags/"+markerName);
    if(ref.ref!=="refs/tags/"+markerName||ref.object?.type!=="tag"||ref.object.sha!==originalTag)fail();
    const tag=await get("/git/tags/"+originalTag), lock=JSON.parse(tag.message);
    if(tag.sha!==originalTag||tag.tag!==markerName||tag.object?.type!=="commit"||tag.object.sha!==packageSha||
      lock.sha!==packageSha||lock.worker!=="vico-forum"||String(lock.run)!==originalRun||
      Object.entries(proof).some(([k,v])=>lock[k]!==v))fail();
  };
  await verifyOriginal();
  const failedRun=await get("/actions/runs/"+originalRun);
  if(String(failedRun.id)!==originalRun||failedRun.head_sha!==packageSha||failedRun.head_branch!=="main"||
     failedRun.event!=="workflow_dispatch"||failedRun.workflow_id!==455161245||failedRun.run_attempt!==1||
     failedRun.status!=="completed"||failedRun.conclusion!=="failure"||failedRun.head_repository?.full_name!==repo)fail();
  const claim={sha,packageSha,originalTag,originalRun,workerId,run:e.GITHUB_RUN_ID,...proof};
  const verifyClaim=async()=>{
    const rr=await get("/git/ref/tags/"+recoveryName);
    if(rr.ref!=="refs/tags/"+recoveryName||rr.object?.type!=="tag"||!pin.test(rr.object.sha??""))fail();
    const rt=await get("/git/tags/"+rr.object.sha), rl=JSON.parse(rt.message);
    if(rt.sha!==rr.object.sha||rt.tag!==recoveryName||rt.object?.type!=="commit"||rt.object.sha!==sha||
      !rl||Object.keys(rl).length!==Object.keys(claim).length||Object.entries(claim).some(([k,v])=>rl[k]!==v))fail();
  };
  if(mode==="reserve"){
    if((await gh("/git/ref/tags/"+recoveryName)).status!==404||await readMain()!==sha)fail();
    const a=await gh("/git/tags",{tag:recoveryName,type:"commit",object:sha,message:JSON.stringify(claim)});
    if(a.status!==201)fail();
    const ref=(await a.json()).sha;
    if(!pin.test(ref??""))fail();
    if((await gh("/git/refs",{ref:"refs/tags/"+recoveryName,sha:ref})).status!==201)fail();
    await verifyClaim();
    console.log("FIRST_PUBLIC_WORKER_RECOVERY reservation=confirmed");
    return true;
  }
  await verifyClaim();
  assertProtectedAuthInputs(e);
  const readPinnedMain=async()=>{await verifyOriginal();await verifyClaim();return readMain();};
  const flow=buildFlow(readPinnedMain,"publish");
  verifyHtmlAssets=exactPublicAssetVerifier({fetchImpl:fetch,manifest:snap.manifest,hashAsset:snap.hashAsset});
  const metadata=makeFirstLaunchMetadata(dry.metadata,config,e);
  const manifest=firstLaunchAssetManifest(snap.manifest);
  return flow.run({proof:dry.proof,hyperdrive,
    upload:({workerId,assertState,assertMain})=>{
      const prefix="/client/v4/accounts/"+account+"/workers";
      const paths=new Set([prefix+"/scripts/vico-forum/assets-upload-session",
        prefix+"/assets/upload?base64=true",prefix+"/workers/"+workerId+"/versions?deploy=false"]);
      const allowedSingle=new Set(Object.values(manifest).map(x=>prefix+"/assets/upload/"+x.hash));
      const request=(input,init)=>{
        const u=new URL(input);
        if(u.origin!=="https://api.cloudflare.com"||u.username||u.password||u.hash||
           init.method!=="POST"||!(paths.has(u.pathname+u.search)||(!u.search&&allowedSingle.has(u.pathname))))fail();
        return fetch(u,{...init,redirect:"error",signal:AbortSignal.timeout(120000)}).catch(e=>{
          if(e?.name==="TimeoutError")console.error("FIRST_PUBLIC_WORKER transport=TIMEOUT result=hold action=readback-no-retry");
          throw e;
        });
      };
      return createUploader({account,fetchImpl:request,readMain:async()=>{await assertMain();return packageSha;},apiToken:token,expectedSha:packageSha,
        artifact:{...snap,manifest,metadata,modules:dry.modules},hashAsset:snap.hashAsset,firstPublic:{workerId,assertState,report:label=>console.log("FIRST_PUBLIC_WORKER_RECOVERY phase="+label)}}).run();
    }});
}
try{if(!(await main()))process.exitCode=1;}
catch{console.error("FIRST_PUBLIC_WORKER_RECOVERY protected-environment-or-package-unverified; HOLD");process.exitCode=1;}
