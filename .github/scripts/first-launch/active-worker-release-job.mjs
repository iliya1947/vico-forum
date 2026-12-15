import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {appendFile,readFile,realpath} from "node:fs/promises";
import {resolve} from "node:path";
import {assertProtectedAuthInputs,PUBLIC_FORUM_ORIGIN} from "./protected-auth-inputs.mjs";
import {decodeDryRunPacket} from "./dry-run-packet.mjs";
import {snapshotViteAssets} from "./vite-static-snapshot.mjs";
import {createUploader} from "./combined-uploader.mjs";
import {makeFirstLaunchMetadata,firstLaunchAssetManifest,firstPublicationPackageContract} from "./first-launch-metadata.mjs";
import {verifyFirstPublicHyperdrive} from "./first-launch-cloudflare-preflight.mjs";
import {assertExactVersionHyperdrive} from "./public-route-guard.mjs";
import {assertVersionModules} from "./cloudflare-readback.mjs";
import {verifyPublicForum,exactPublicAssetVerifier} from "./publish-first-version.mjs";
import {readPublicationMain} from "./public-first-flow.mjs";
import {createActiveWorkerRelease,releaseUuid,workerId,workerName} from "./active-worker-release.mjs";

const e=process.env, repo="iliya1947/vico-forum", workflow=".github/workflows/active-worker-release.yml";
const sha=e.EXPECTED_SHA, mode=e.RELEASE_MODE, phase=process.argv[2], run=e.GITHUB_RUN_ID;
const baseline=e.BASELINE_VERSION_ID, deployment=e.EXPECTED_DEPLOYMENT_ID;
const candidate=e.CANDIDATE_VERSION_ID||null, held=e.HELD_VERSION_ID||null;
const confirm={stage:held===null?"stage-active-vico-forum":"replace-held-vico-forum",promote:"promote-active-vico-forum"};
const smokeScope="guest-root-locale-home-en-questions-reserved-css-js";
const pin=/^[a-f0-9]{40}$/, hex=/^[a-f0-9]{32}$/, runId=/^[1-9]\d*$/;
const fail=()=>{throw Error("ACTIVE_RELEASE_CONTEXT_UNVERIFIED");};
const okId=x=>typeof x==="string"&&releaseUuid.test(x);
const authHeader=t=>({Authorization:"Bearer "+t});
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const gitHead=root=>execFileSync("git",["-C",root,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
const exactObject=(a,b)=>a&&typeof a==="object"&&!Array.isArray(a)&&
  Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);

async function main(){
  const discover=mode==="discover"&&phase==="discover";
  if(e.GITHUB_ACTIONS!=="true"||e.GITHUB_REPOSITORY!==repo||e.GITHUB_REF!=="refs/heads/main"||
    e.GITHUB_WORKFLOW_REF!==repo+"/"+workflow+"@refs/heads/main"||e.GITHUB_RUN_ATTEMPT!=="1"||
    !pin.test(sha??"")||e.GITHUB_SHA!==sha||!runId.test(run??"")||!e.GITHUB_TOKEN||!okId(baseline))fail();
  if(discover){
    if(deployment||candidate!==null||held!==null||e.RELEASE_CONFIRMATION||e.OVERRIDE_ATTESTATION)fail();
  }else if(!Object.hasOwn(confirm,mode)||e.RELEASE_CONFIRMATION!==confirm[mode]||
    !["probe","reserve","write","receipt"].includes(phase)||(phase==="receipt"&&mode!=="stage")||!okId(deployment)||
    (mode==="stage"?candidate!==null||e.OVERRIDE_ATTESTATION||(held!==null&&(!okId(held)||held===baseline)):
      held!==null||!okId(candidate)||candidate===baseline||e.OVERRIDE_ATTESTATION!==candidate+"/observed-at-zero-en-ru-he-no-cpu")||
    e.DB_PREFLIGHT_SHA!==sha||e.DB_PREFLIGHT_RUN!==run)fail();
  const root=await realpath(process.cwd());
  if(gitHead(root)!==sha)fail();
  if(!discover&&phase!=="probe"&&(e.CF_PREFLIGHT_SHA!==sha||e.CF_PREFLIGHT_RUN!==run))fail();

  const prefix="stage6-active-release-vico-forum-";
  const stageTag=prefix+"stage-"+sha, receiptTag=prefix+"staged-"+sha, ownTag=prefix+mode+"-"+sha;
  const tagRef=name=>"/git/ref/tags/"+name;
  const allowedRefs=new Set(["/git/ref/heads/main",tagRef(stageTag),tagRef(receiptTag),tagRef(ownTag)]);
  const apiGh=async(path,body)=>{
    const method=body===undefined?"GET":"POST";
    if(discover&&(method!=="GET"||path!=="/git/ref/heads/main"))fail();
    if(method==="POST"?(!["reserve","receipt"].includes(phase)||!["/git/tags","/git/refs"].includes(path)):
       !(allowedRefs.has(path)||/^\/git\/tags\/[a-f0-9]{40}$/.test(path)||/^\/actions\/runs\/[1-9]\d*(?:\/jobs)?$/.test(path)))fail();
    return fetch("https://api.github.com/repos/"+repo+path,{method,redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{...authHeader(e.GITHUB_TOKEN),Accept:"application/vnd.github+json","Content-Type":"application/json"},
      ...(method==="POST"?{body:JSON.stringify(body)}:{})});
  };
  const gh=async path=>{const r=await apiGh(path);if(r.status!==200)fail();return r.json();};
  const readMain=()=>readPublicationMain(gh);
  if(await readMain()!==sha)fail();
  if(discover) return createActiveWorkerRelease({
    account:e.CLOUDFLARE_ACCOUNT_ID,token:e.CLOUDFLARE_API_TOKEN,sha,baseline,deploymentId:null,
    readMain,checkBindings:async()=>fail()
  }).run("discover");
  const getTag=async name=>{
    const ref=await gh(tagRef(name));
    if(ref.ref!=="refs/tags/"+name||ref.object?.type!=="tag"||!pin.test(ref.object.sha??""))fail();
    const tag=await gh("/git/tags/"+ref.object.sha);
    if(tag.sha!==ref.object.sha||tag.tag!==name||tag.object?.type!=="commit"||tag.object.sha!==sha)fail();
    return {id:tag.sha,claim:JSON.parse(tag.message)};
  };

  const createTag=async(name,claim)=>{
    if((await apiGh(tagRef(name))).status!==404||await readMain()!==sha)fail();
    const t=await apiGh("/git/tags",{tag:name,object:sha,type:"commit",message:JSON.stringify(claim)});
    if(t.status!==201)fail();
    const id=(await t.json()).sha;
    if(!pin.test(id??""))fail();
    if((await apiGh("/git/refs",{ref:"refs/tags/"+name,sha:id})).status!==201)fail();
    const found=await getTag(name);
    if(found.id!==id||!exactObject(found.claim,claim))fail();
    return id;
  };
  if(phase==="receipt"){
    const {id,claim:c}=await getTag(stageTag);
    const {STAGED_DEPLOYMENT_ID:staged,STAGED_CANDIDATE_ID:version}=e;
    if(!okId(staged)||staged===deployment||!okId(version)||version===baseline||version===held||
      !c||!["manifest","modules","package_contract"].every(k=>/^[a-f0-9]{64}$/.test(c[k]??""))||
      !exactObject(c,{mode:"stage",sha,run,workerId,baseline,deployment,candidate:null,held,stageTagId:null,stagedReceiptId:null,
        manifest:c.manifest,modules:c.modules,package_contract:c.package_contract}))fail();
    await createTag(receiptTag,{sha,run,workerId,stageTagId:id,baseline,deployment:staged,candidate:version,smokeScope});
    console.log("VICO_ACTIVE_RELEASE staged-receipt=confirmed");
    return true;
  }
  let proofs, dry, snap, config;
  if(phase!=="probe"){
    const configPath=resolve(root,"build/server/wrangler.json");
    config=JSON.parse(await readFile(configPath,"utf8"));
    dry=await decodeDryRunPacket(await readFile(process.argv[3]),config,sha);
    snap=await snapshotViteAssets({projectRoot:root,configPath,sha});
  }
  const raw=JSON.parse(await readFile(resolve(root,"wrangler.jsonc"),"utf8"));
  const hyperdrive=raw.hyperdrive.map(({binding,id})=>({name:binding,type:"hyperdrive",id}));
  if(phase!=="probe"){
    if(!hyperdrive.every(x=>dry.metadata.bindings.some(y=>y.name===x.name&&y.id===x.id&&y.type===x.type)))fail();
    proofs={manifest:snap.manifestDigest,modules:digest(dry.proof),
      package_contract:firstPublicationPackageContract({raw,config,dry,snapshot:snap})};
  }
  const checkStage=async ()=>{
    const {id,claim:c}=await getTag(stageTag);
    if(!c||!runId.test(c.run??"")||typeof c.run!=="string"||c.run===run||!okId(c.deployment)||
      (c.held!==null&&(!okId(c.held)||c.held===baseline||c.held===candidate))||
      !exactObject(c,{mode:"stage",sha,run:c.run,workerId,baseline,deployment:c.deployment,candidate:null,held:c.held,
        stageTagId:null,stagedReceiptId:null,...proofs}))fail();
    const staged=await getTag(receiptTag);
    if(!exactObject(staged.claim,{sha,run:c.run,workerId,stageTagId:id,baseline,deployment,candidate,smokeScope}))fail();
    const source=await gh("/actions/runs/"+c.run);
    if(String(source.id)!==c.run||source.path!==workflow||source.head_sha!==sha||source.head_branch!=="main"||
      source.head_repository?.full_name!==repo||source.event!=="workflow_dispatch"||source.run_attempt!==1||
      source.status!=="completed"||source.conclusion!=="success")fail();
    const jobs=await gh("/actions/runs/"+c.run+"/jobs");
    if(!Array.isArray(jobs?.jobs)||!Number.isSafeInteger(jobs.total_count)||jobs.jobs.length!==jobs.total_count||
      ["verify-db","verify-cf","reserve","write","receipt"].some(name=>
        jobs.jobs.filter(job=>job.name===name&&job.status==="completed"&&job.conclusion==="success").length!==1))fail();
    return {stageTagId:id,stagedReceiptId:staged.id};
  };
  let currentClaim, checkClaim;
  if(phase!=="probe"){
    const ancestry=mode==="promote"?await checkStage():{stageTagId:null,stagedReceiptId:null};
    currentClaim={mode,sha,run,workerId,baseline,deployment,candidate,held,...ancestry,...proofs};
    checkClaim=async()=>{
      const found=await getTag(ownTag);
      if(!exactObject(found.claim,currentClaim))fail();
      if(mode==="promote"&&((await getTag(stageTag)).id!==ancestry.stageTagId||
        (await getTag(receiptTag)).id!==ancestry.stagedReceiptId))fail();
    };
    if(phase==="reserve"){
      await createTag(ownTag,currentClaim);
      await checkClaim();
      console.log("VICO_ACTIVE_RELEASE reservation=confirmed");
      return true;
    }
    await checkClaim();
  }

  const account=e.CLOUDFLARE_ACCOUNT_ID,token=e.CLOUDFLARE_API_TOKEN;
  if(!hex.test(account??"")||typeof token!=="string"||!token.trim()||/[\r\n]/.test(token))fail();
  const cf="https://api.cloudflare.com/client/v4/accounts/"+account+"/workers";
  const expectedBindings={HYPERDRIVE:"hyperdrive",WEB_HYPERDRIVE:"hyperdrive",ASSETS:"assets",
    BETTER_AUTH_SECRET:"secret_text",GOOGLE_CLIENT_SECRET:"secret_text",
    BETTER_AUTH_URL:"plain_text",GOOGLE_CLIENT_ID:"plain_text"};
  async function verifyVersion(id){
    if(!okId(id)||id===baseline||!dry||!e.GOOGLE_CLIENT_ID)fail();
    const r=await fetch(cf+"/workers/"+workerId+"/versions/"+id+"?include=modules",{
      method:"GET",redirect:"error",signal:AbortSignal.timeout(15000),headers:authHeader(token)});
    if(r.status!==200)fail();
    const x=await r.json(), v=x?.result;
    if(x?.success!==true||!Array.isArray(x.errors)||x.errors.length!==0||v?.id!==id)fail();
    assertVersionModules(v,id,dry.proof);
    assertExactVersionHyperdrive(v,hyperdrive);
    if(v.annotations?.["workers/message"]!=="Stage 6 exact "+sha||
      v.has_preview===true||v.hasPreview===true||v.metadata?.has_preview===true||v.metadata?.hasPreview===true||
      !Array.isArray(v.bindings)||v.bindings.length!==Object.keys(expectedBindings).length||
      Object.entries(expectedBindings).some(([k,t])=>v.bindings.filter(b=>b?.name===k&&b.type===t).length!==1)||
      v.bindings.find(b=>b.name==="BETTER_AUTH_URL")?.text!==PUBLIC_FORUM_ORIGIN||
      v.bindings.find(b=>b.name==="GOOGLE_CLIENT_ID")?.text!==e.GOOGLE_CLIENT_ID)fail();
  }
  async function smoke(id){
    if(id!==null&&!okId(id)||!snap)fail();
    const publicFetch=(input,init={})=>{
      const url=new URL(input);
      if(url.origin!==PUBLIC_FORUM_ORIGIN||url.username||url.password||url.hash||init.method!=="GET"||
         !["manual","error"].includes(init.redirect))fail();
      const headers=new Headers(init.headers);
      if(headers.has("Authorization")||headers.has("Cookie")||headers.has("Cloudflare-Workers-Version-Overrides"))fail();
      if(id!==null)headers.set("Cloudflare-Workers-Version-Overrides",workerName+"=\""+id+"\"");
      return fetch(url,{...init,headers});
    };
    // Retries are read smoke only, for deployment propagation. Never resend a write.
    for(let i=0;i<3;i++){
      try{return await verifyPublicForum({fetchImpl:publicFetch,
        verifyHtmlAssets:exactPublicAssetVerifier({fetchImpl:publicFetch,manifest:snap.manifest,hashAsset:snap.hashAsset})});}
      catch{if(i<2)await new Promise(r=>setTimeout(r,1500*(i+1))); }
    }
    return false;
  }

  const checkPinnedMain=async()=>{if(checkClaim)await checkClaim();return readMain();};
  const release=createActiveWorkerRelease({account,token,sha,baseline,deploymentId:deployment,candidate,held,
    readMain:checkPinnedMain,checkBindings:async()=>{await verifyFirstPublicHyperdrive({account,token,bindings:hyperdrive});return true;},
    verifyVersion,smoke,recordStaged:async record=>{
      if(!e.GITHUB_OUTPUT||!okId(record.deployment)||!okId(record.candidate))fail();
      await appendFile(e.GITHUB_OUTPUT,"staged_deployment="+record.deployment+"\nstaged_candidate="+record.candidate+"\n");
    }});
  if(phase==="probe")return release.run("probe");
  if(mode==="promote")return release.run("promote");
  assertProtectedAuthInputs(e);
  const metadata=makeFirstLaunchMetadata(dry.metadata,config,e);
  const manifest=firstLaunchAssetManifest(snap.manifest);
  return release.run("stage",{upload:({assertState,assertMain})=>{
    const p="/client/v4/accounts/"+account+"/workers";
    const allowed=new Set([
      p+"/scripts/"+workerName+"/assets-upload-session",p+"/assets/upload?base64=true",
      p+"/workers/"+workerId+"/versions?deploy=false",
      ...Object.values(manifest).map(x=>p+"/assets/upload/"+x.hash)
    ]);
    const fetchImpl=(input,init)=>{
      const url=new URL(input);
      if(url.origin!=="https://api.cloudflare.com"||url.username||url.password||url.hash||
        init.method!=="POST"||!allowed.has(url.pathname+url.search))fail();
      return fetch(url,{...init,redirect:"error",signal:AbortSignal.timeout(120000)});
    };
    return createUploader({account,fetchImpl,readMain:async()=>{await assertMain();return sha;},
      apiToken:token,expectedSha:sha,artifact:{...snap,manifest,metadata,modules:dry.modules},
      hashAsset:snap.hashAsset,firstPublic:{workerId,assertState,
        report:label=>console.log("VICO_ACTIVE_RELEASE uploader="+label)}}).run();
  }});
}
try{if(!(await main()))process.exitCode=1;}
catch{console.error("VICO_ACTIVE_RELEASE protected-context-or-package-unverified; HOLD_NO_RETRY");process.exitCode=1;}
