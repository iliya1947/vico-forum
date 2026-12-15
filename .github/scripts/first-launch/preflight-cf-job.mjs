import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {assertProtectedAuthInputs} from './protected-auth-inputs.mjs';
import {preflightCloudflare} from './first-launch-cloudflare-preflight.mjs';

const e=process.env,sha=e.EXPECTED_SHA;
if(e.GITHUB_ACTIONS!=='true'||e.GITHUB_REPOSITORY!=='iliya1947/vico-forum'||e.GITHUB_REF!=='refs/heads/main'||
   e.GITHUB_RUN_ATTEMPT!=='1'||!["production-worker-version-upload-confirmed","production-worker-first-public-launch-confirmed"].includes(e.UPLOAD_CONFIRMATION)||
   !/^[a-f\d]{40}$/.test(sha??'')||e.GITHUB_SHA!==sha||e.DB_PREFLIGHT_SHA!==sha||
   !/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??'')||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID||
   execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==sha||!e.GITHUB_OUTPUT)
   throw Error('CLOUDFLARE_PREFLIGHT_CONTEXT_NOT_VERIFIED');
assertProtectedAuthInputs(e);
const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
if(config.name!=='vico-forum'||!Array.isArray(config.hyperdrive))throw Error('WRONG_WORKER_CONFIGURATION');
const bindings=config.hyperdrive.map(({binding,id})=>({name:binding,id,type:'hyperdrive'}));
const publicLaunch=e.UPLOAD_CONFIRMATION==='production-worker-first-public-launch-confirmed';
const result=await preflightCloudflare({account:e.CLOUDFLARE_ACCOUNT_ID,token:e.CLOUDFLARE_API_TOKEN,
  bindings,publicLaunch,requireClosedPrimary:true,allowDisableVersionUrls:false});
appendFileSync(e.GITHUB_OUTPUT,'sha='+sha+'\nrun_id='+e.GITHUB_RUN_ID+'\n');
console.log(JSON.stringify(result));
