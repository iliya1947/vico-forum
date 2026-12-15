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
import {verifyPublicForum} from "./publish-first-version.mjs";
import {publicFirstFlow,readPublicationMain} from "./public-first-flow.mjs";

const e=process.env, sha=e.EXPECTED_SHA, repo="iliya1947/vico-forum";
const markerName="stage6-first-upload-vico-forum";
const mode=process.argv[2];
const fail=()=>{throw Error("PROTECTED_FIRST_PUBLIC_CONTEXT_FAILED");};
const pin=/^[a-f0-9]{40}$/;
const publishConfirmed = e.FIRST_PUBLICATION_MODE === "publish" &&
  e.UPLOAD_CONFIRMATION === "first-real-forum-publication-confirmed";
const verifyOnly = e.FIRST_PUBLICATION_MODE === "verify-only" && !e.UPLOAD_CONFIRMATION;
async function main(){
  if(e.GITHUB_ACTIONS!=="true"||e.GITHUB_REPOSITORY!==repo||e.GITHUB_REF!=="refs/heads/main"||e.GITHUB_RUN_ATTEMPT!=="1"||
     !pin.test(sha??"")||sha!==e.GITHUB_SHA||!/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??"")||
     !e.GITHUB_TOKEN||
     e.DB_PREFLIGHT_SHA!==sha||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID||
     !((mode==="verify"&&(verifyOnly||publishConfirmed))||(mode==="publish"&&publishConfirmed))||
     execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()!==sha)fail();
  assertProtectedAuthInputs(e);
  const gh=async path=>{
    const response=await fetch("https://api.github.com/repos/"+repo+path,{method:"GET",
      headers:{Authorization:"Bearer "+e.GITHUB_TOKEN,Accept:"application/vnd.github+json"},
      redirect:"error",signal:AbortSignal.timeout(12000)});
    if(!response.ok)fail();
    return response.json();
  };
  const readMain=()=>readPublicationMain(gh);

  const root=await realpath(process.cwd());
  const raw=JSON.parse(await readFile(resolve(root,"wrangler.jsonc"),"utf8"));
  const hyperdrive=raw.hyperdrive.map(({binding,id})=>({name:binding,type:"hyperdrive",id}));
  const account=e.CLOUDFLARE_ACCOUNT_ID,token=e.CLOUDFLARE_API_TOKEN;
  const flow=publicFirstFlow({account,token,sha,googleClientId:e.GOOGLE_CLIENT_ID,expectedZones:e.EXPECTED_ZONE_IDS,envMode:mode,readMain,observability:raw.observability,
    checkBindings:async()=>{await verifyFirstPublicHyperdrive({account,token,bindings:hyperdrive});return true;},
    smoke:()=>verifyPublicForum({fetchImpl:fetch})});
  if(mode==="verify"){
    if(!(await flow.run()))return false;
    return true;
  }

  if(e.CF_PREFLIGHT_SHA!==sha||e.CF_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)fail();
  const configPath=resolve(root,"build/server/wrangler.json");
  const config=JSON.parse(await readFile(configPath));
  const dry=await decodeDryRunPacket(await readFile(process.argv[3]),config,sha);
  if(!hyperdrive.every(x=>dry.metadata.bindings.some(y=>y.name===x.name&&y.id===x.id&&y.type===x.type)))fail();
  const snap=await snapshotViteAssets({projectRoot:root,configPath,sha});
  const marker=(await gh("/git/ref/tags/"+markerName)).object;
  if(marker?.type!=="tag"||!pin.test(marker.sha??""))fail();
  const tag=await gh("/git/tags/"+marker.sha), lock=JSON.parse(tag.message);
  if(tag.tag!==markerName||tag.object?.type!=="commit"||tag.object.sha!==sha||
     lock.sha!==sha||lock.worker!=="vico-forum"||String(lock.run)!==e.GITHUB_RUN_ID||lock.manifest!==snap.manifestDigest||
     lock.package_contract!==firstPublicationPackageContract({raw,config,dry,snapshot:snap})||
     lock.modules!==createHash("sha256").update(JSON.stringify(dry.proof)).digest("hex"))fail();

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
      return createUploader({account,fetchImpl:request,readMain:async()=>{await assertMain();return sha;},apiToken:token,expectedSha:sha,
        artifact:{...snap,manifest,metadata,modules:dry.modules},hashAsset:snap.hashAsset,firstPublic:{workerId,assertState}}).run();
    }});
}
try{if(!(await main()))process.exitCode=1;}
catch{console.error("FIRST_PUBLIC_WORKER protected-environment-or-package-unverified; HOLD");process.exitCode=1;}
