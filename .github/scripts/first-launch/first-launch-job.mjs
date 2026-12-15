import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {decodeDryRunPacket} from './dry-run-packet.mjs';
import {snapshotViteAssets} from './vite-static-snapshot.mjs';
import {createUploader} from './combined-uploader.mjs';
import {makeFirstLaunchMetadata,firstLaunchAssetManifest} from './first-launch-metadata.mjs';
import {preflightCloudflare} from './first-launch-cloudflare-preflight.mjs';
import {publishFirstVersion, verifyPublicForum, assertActiveDeployment} from './publish-first-version.mjs';
import {assertExactVersionHyperdrive,openAndSmoke} from './public-route-guard.mjs';
import {assertVersionModules} from './cloudflare-readback.mjs';

const SHA=/^[a-f\d]{40}$/;
const ACCOUNT=/^[a-f\d]{32}$/;
const UUID=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const repo='iliya1947/vico-forum', name='vico-forum';
const fixedUrl='https://vico-forum.iliya1947a.workers.dev';
const fail=code=>{throw Error(code);};
const root=await realpath(process.cwd());
const configPath=resolve(root,'build/server/wrangler.json');
const sha=process.env.EXPECTED_SHA;
if(!SHA.test(sha??'')||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==sha)fail('WRONG_BUILD_SHA');
const filename=process.argv[2];
if(!filename) fail('DRY_RUN_PACKET_REQUIRED');
const config=JSON.parse(await readFile(configPath));
const dry=await decodeDryRunPacket(await readFile(filename),config,sha);
const snap=await snapshotViteAssets({projectRoot:root,configPath,sha});
if(process.argv[3]==='--local-only'){
  console.log(JSON.stringify({status:'PACKAGE_VERIFIED_LOCALLY',sha,modules:dry.proof.length,files:snap.files}));
} else {
  const e=process.env;
  const publicLaunch=e.UPLOAD_CONFIRMATION==='production-worker-first-public-launch-confirmed';
  if(e.GITHUB_ACTIONS!=='true'||e.GITHUB_REPOSITORY!==repo||e.GITHUB_REF!=='refs/heads/main'||e.GITHUB_SHA!==sha||e.GITHUB_RUN_ATTEMPT!=='1'||
    !/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??'')||!["production-worker-version-upload-confirmed","production-worker-first-public-launch-confirmed"].includes(e.UPLOAD_CONFIRMATION))
    fail('AUTHORIZED_FIRST_ATTEMPT_REQUIRED');
  if(e.DB_PREFLIGHT_SHA!==sha||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)fail('DB_PREFLIGHT_NOT_FOR_THIS_RUN');
  if(e.CF_PREFLIGHT_SHA!==sha||e.CF_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)throw Error('CF_PREFLIGHT_NOT_FOR_THIS_RUN');
  if(!ACCOUNT.test(e.CLOUDFLARE_ACCOUNT_ID??'')||!e.CLOUDFLARE_API_TOKEN||!e.GITHUB_TOKEN||
    e.BETTER_AUTH_URL!==fixedUrl||(e.BETTER_AUTH_SECRET?.length??0)<32||!e.GOOGLE_CLIENT_ID||!e.GOOGLE_CLIENT_SECRET)
    fail('PROTECTED_ENVIRONMENT_NOT_READY');
  const gh = async path => {
    const response=await fetch('https://api.github.com/repos/'+repo+path,{
      method:'GET',headers:{authorization:'Bearer '+e.GITHUB_TOKEN,accept:'application/vnd.github+json'},
      redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!response.ok)fail('GITHUB_READBACK_NOT_AVAILABLE');
    return response.json();
  };
  const readMain=async()=>(await gh('/git/ref/heads/main')).object?.sha;
  // A distinct GitHub job must create this one-shot annotated tag using a write token.
  // This uploader only has a read token and refuses an unverified reservation.
  const marker=(await gh('/git/ref/tags/stage6-first-upload-vico-forum')).object;
  if(marker?.type!=='tag'||!SHA.test(marker.sha??''))fail('CROSS_RUN_RESERVATION_REQUIRED');
  const tag=await gh('/git/tags/'+marker.sha);
  const lock=JSON.parse(tag.message);
  if(tag.tag!=='stage6-first-upload-vico-forum'||tag.object?.type!=='commit'||tag.object.sha!==sha||
     lock.sha!==sha||lock.worker!==name||String(lock.run)!==e.GITHUB_RUN_ID||lock.manifest!==snap.manifestDigest||
     lock.modules!==createHash('sha256').update(JSON.stringify(dry.proof)).digest('hex'))
    fail('CROSS_RUN_RESERVATION_MISMATCH');

  const account=e.CLOUDFLARE_ACCOUNT_ID;
  const stem='/client/v4/accounts/'+account+'/workers';
  const base=stem+'/scripts/'+name;
  const vget=stem+'/workers/'+name+'/versions/';
  const readOnly=new Set([base+'/subdomain',base+'/deployments']);
  let exactModuleReadbackPath;
  let promotionArmed=false;
  let publicRouteArmed=false;
  const writeOnly=new Set([base+'/assets-upload-session',stem+'/assets/upload?base64=true',base+'/versions?bindings_inherit=strict']);
  const fetchCf=(input,init)=>{
    const url=new URL(input), path=url.pathname+url.search;
    const legacyPrefix=base+'/versions/';
    const byId=(!url.search&&url.pathname.startsWith(legacyPrefix)&&UUID.test(url.pathname.slice(legacyPrefix.length)))||path===exactModuleReadbackPath;
    if(url.origin!=='https://api.cloudflare.com'||url.username||url.password||url.hash||
       !((init.method==='GET'&&(readOnly.has(path)||byId))||(init.method==='POST'&&(writeOnly.has(path)||(promotionArmed&&publicLaunch&&path===base+'/deployments')||(publicRouteArmed&&publicLaunch&&path===base+'/subdomain')))))
      fail('UNAPPROVED_CLOUDFLARE_REQUEST');
    return fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(120000)});
  };
  const manifest=firstLaunchAssetManifest(snap.manifest);
  const metadata=makeFirstLaunchMetadata(dry.metadata,config,e);
  const uploader=createUploader({account,apiToken:e.CLOUDFLARE_API_TOKEN,fetchImpl:fetchCf,readMain,expectedSha:sha,
    artifact:{...snap,manifest,metadata,modules:dry.modules},hashAsset:snap.hashAsset,publicLaunch});
  await preflightCloudflare({account,token:e.CLOUDFLARE_API_TOKEN,bindings:dry.metadata.bindings,publicLaunch,requireClosedPrimary:true});
  const result=await uploader.run();
  let response;
  try {
    exactModuleReadbackPath=vget+result.id+'?include=modules';
    response=await fetchCf('https://api.cloudflare.com'+exactModuleReadbackPath,{method:'GET',headers:{authorization:'Bearer '+e.CLOUDFLARE_API_TOKEN}});
    if(!response.ok)fail('FULL_VERSION_READBACK_NOT_AVAILABLE');
    const envelope=await response.json();
    if(envelope.success!==true)fail('FULL_VERSION_READBACK_NOT_AVAILABLE');
    assertVersionModules(envelope.result,result.id,dry.proof);
    assertExactVersionHyperdrive(envelope.result,dry.metadata.bindings.filter(x=>x.type==='hyperdrive'));
  } catch {
    console.log(JSON.stringify({status:'HOLD_VERIFY_EXISTING_VERSION_DO_NOT_RETRY',id:result.id,sha}));
    fail('VERIFY_EXISTING_VERSION_WITHOUT_REUPLOAD');
  }
  if (!publicLaunch) {
    console.log(JSON.stringify({...result,modules:dry.proof.length,files:snap.files,traffic:'unchanged'}));
  } else {
    if(await readMain()!==sha)fail('MAIN_MOVED_AFTER_UPLOAD_NO_PROMOTION');
    await preflightCloudflare({account,token:e.CLOUDFLARE_API_TOKEN,bindings:dry.metadata.bindings,publicLaunch,requireClosedPrimary:true});
    promotionArmed=true;
    try {
      const deployment=await publishFirstVersion({account,token:e.CLOUDFLARE_API_TOKEN,fetchImpl:fetchCf,
        priorDeploymentId:result.priorDeploymentId,priorVersionId:result.priorVersionId,versionId:result.id});
      promotionArmed=false;
      console.log(JSON.stringify({status:'PUBLIC_DEPLOYMENT_CONFIRMED',sha,id:result.id,deployment}));
      const subdomainUrl='https://api.cloudflare.com'+base+'/subdomain';
      const headers={authorization:'Bearer '+e.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
      const readRoute=async()=>{
        const reply=await fetchCf(subdomainUrl,{method:'GET',headers});
        const data=reply.ok&&await reply.json();
        if(data?.success!==true||data.result?.previews_enabled!==false||typeof data.result?.enabled!=='boolean')
          fail('VERSION_URL_READBACK_UNVERIFIED');
        return data.result.enabled;
      };
      await openAndSmoke({
        assertCurrentMain:async()=>{if(await readMain()!==sha)fail('MAIN_MOVED_BEFORE_PUBLIC_ROUTE');},
        assertActive:()=>assertActiveDeployment({account,token:e.CLOUDFLARE_API_TOKEN,fetchImpl:fetchCf,
          deploymentId:deployment,versionId:result.id}),
        readRoute,
        setRoute:async(enabled)=>{
          publicRouteArmed=true;
          try {
            const response=await fetchCf(subdomainUrl,{method:'POST',headers,body:JSON.stringify({enabled,previews_enabled:false})});
            const data=response.ok&&await response.json();
            if(data?.success!==true||data.result?.enabled!==enabled||data.result?.previews_enabled!==false)
              fail('PUBLIC_ROUTE_WRITE_RECEIPT_UNVERIFIED');
          } finally {publicRouteArmed=false;}
        },
        smoke:()=>verifyPublicForum({fetchImpl:fetch}),
      });
      console.log(JSON.stringify({status:'PUBLIC_HTTPS_VERIFIED',sha,id:result.id,url:fixedUrl+'/'}));
    } catch(error) {
      promotionArmed=false;
      console.log(JSON.stringify({status:'CHECK_EXISTING_DEPLOYMENT_DO_NOT_REPEAT',sha,id:result.id}));
      throw error;
    }
  }
}
