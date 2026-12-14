import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {preflightCloudflare} from './first-launch-cloudflare-preflight.mjs';

const e=process.env,sha=e.EXPECTED_SHA;
if(e.GITHUB_ACTIONS!=='true'||e.GITHUB_REPOSITORY!=='iliya1947/vico-forum'||e.GITHUB_REF!=='refs/heads/main'||
   e.GITHUB_RUN_ATTEMPT!=='1'||!["production-worker-version-upload-confirmed","production-worker-first-public-launch-confirmed"].includes(e.UPLOAD_CONFIRMATION)||
   !/^[a-f\d]{40}$/.test(sha??'')||e.GITHUB_SHA!==sha||e.DB_PREFLIGHT_SHA!==sha||
   !/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??'')||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID||
   execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==sha||!e.GITHUB_OUTPUT)
   throw Error('CLOUDFLARE_PREFLIGHT_CONTEXT_NOT_VERIFIED');
const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
if(config.name!=='vico-forum'||!Array.isArray(config.hyperdrive))throw Error('WRONG_WORKER_CONFIGURATION');
const bindings=config.hyperdrive.map(({binding,id})=>({name:binding,id,type:'hyperdrive'}));
const publicLaunch=e.UPLOAD_CONFIRMATION==='production-worker-first-public-launch-confirmed';
const confirmMainBeforeWrite=async()=>{
  if(!e.GITHUB_TOKEN)throw Error('GITHUB_READ_TOKEN_MISSING');
  const res=await fetch('https://api.github.com/repos/iliya1947/vico-forum/git/ref/heads/main',{
    method:'GET',redirect:'error',headers:{authorization:'Bearer '+e.GITHUB_TOKEN,accept:'application/vnd.github+json'},signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('CANNOT_CONFIRM_CURRENT_MAIN');
  const data=await res.json();
  return data?.ref==='refs/heads/main'&&data.object?.type==='commit'&&data.object?.sha===sha;
};
const result=await preflightCloudflare({account:e.CLOUDFLARE_ACCOUNT_ID,token:e.CLOUDFLARE_API_TOKEN,
  bindings,publicLaunch,allowDisableVersionUrls:publicLaunch,confirmMainBeforeWrite});
appendFileSync(e.GITHUB_OUTPUT,'sha='+sha+'\nrun_id='+e.GITHUB_RUN_ID+'\n');
console.log(JSON.stringify(result));
