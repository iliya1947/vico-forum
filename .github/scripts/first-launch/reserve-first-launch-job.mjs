import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {decodeDryRunPacket} from './dry-run-packet.mjs';
import {firstPublicationPackageContract} from './first-launch-metadata.mjs';
import {snapshotViteAssets} from './vite-static-snapshot.mjs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const e=process.env, sha=e.EXPECTED_SHA;
const repo='iliya1947/vico-forum', tagName='stage6-first-upload-vico-forum';
const validSha=v=>/^[a-f\d]{40}$/.test(v??'');
const reject=code=>{throw Error(code);};
if(e.GITHUB_ACTIONS!=='true'||e.GITHUB_REPOSITORY!==repo||e.GITHUB_REF!=='refs/heads/main'||e.GITHUB_RUN_ATTEMPT!=='1'||!validSha(sha)||
   sha!==e.GITHUB_SHA||!e.GITHUB_TOKEN||!/^[1-9]\d*$/.test(e.GITHUB_RUN_ID??'')||
   !["production-worker-version-upload-confirmed","production-worker-first-public-launch-confirmed","first-real-forum-publication-confirmed"].includes(e.UPLOAD_CONFIRMATION)||
   execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==sha)reject('UNAUTHORIZED_RESERVATION');
if(e.DB_PREFLIGHT_SHA!==sha||e.DB_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)reject('DB_PREFLIGHT_NOT_FOR_THIS_RUN');
  if(e.CF_PREFLIGHT_SHA!==sha||e.CF_PREFLIGHT_RUN!==e.GITHUB_RUN_ID)throw Error('CF_PREFLIGHT_NOT_FOR_THIS_RUN');
const root=process.cwd(), configPath=resolve(root,'build/server/wrangler.json');
const snap=await snapshotViteAssets({projectRoot:root,configPath,sha});
const config=JSON.parse(await readFile(configPath));
const dry=await decodeDryRunPacket(await readFile(process.argv[2]),config,sha);
let packageProof={};
if(e.UPLOAD_CONFIRMATION==="first-real-forum-publication-confirmed"){
  const raw=JSON.parse(await readFile(resolve(root,"wrangler.jsonc")));
  packageProof={package_contract:firstPublicationPackageContract({raw,config,dry,snapshot:snap})};
}
const modules=createHash('sha256').update(JSON.stringify(dry.proof)).digest('hex');
const paths=new Set(['GET /git/ref/heads/main','GET /git/ref/tags/'+tagName,'POST /git/tags','POST /git/refs']);
async function request(method,path,payload){
  if(!paths.has(method+' '+path))reject('UNAPPROVED_RESERVATION_REQUEST');
  return fetch('https://api.github.com/repos/'+repo+path,{method,
    headers:{authorization:'Bearer '+e.GITHUB_TOKEN,accept:'application/vnd.github+json','content-type':'application/json'},
    body:payload==null?undefined:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(15000)});
}
try {
  const m=await request('GET','/git/ref/heads/main');
  if(m.status!==200||(await m.json()).object?.sha!==sha)reject('MAIN_MOVED');
  const existing=await request('GET','/git/ref/tags/'+tagName);
  if(existing.status!==404)reject('RESERVATION_NOT_EMPTY');
  const created=await request('POST','/git/tags',{tag:tagName,object:sha,type:'commit',
    message:JSON.stringify({sha,run:e.GITHUB_RUN_ID,worker:'vico-forum',manifest:snap.manifestDigest,modules,...packageProof})});
  if(created.status!==201)reject('TAG_OBJECT_NOT_CONFIRMED');
  const id=(await created.json()).sha;
  if(!validSha(id))reject('TAG_OBJECT_NOT_CONFIRMED');
  const write=await request('POST','/git/refs',{ref:'refs/tags/'+tagName,sha:id});
  if(write.status!==201)reject('RESERVATION_CREATE_NOT_CONFIRMED');
  const observed=await request('GET','/git/ref/tags/'+tagName);
  if(observed.status!==200||(await observed.json()).object?.sha!==id)reject('RESERVATION_READBACK_FAILED');
  console.log(JSON.stringify({status:'RESERVED_ONCE',sha,manifest:snap.manifestDigest,modules}));
} catch {
  reject('RESERVATION_UNVERIFIED_DO_NOT_CHANGE_OR_RETRY');
}
