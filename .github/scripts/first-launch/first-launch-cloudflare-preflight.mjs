import {FIRST_LAUNCH_NEON_SHA256,hostDigest} from './first-launch-db-target.mjs';
const isoHost=/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/;
const fingerprint=/^[0-9a-f]{32}$/;
const roles={HYPERDRIVE:"vico_forum_runtime",WEB_HYPERDRIVE:"vico_forum_web"};
const worker="vico-forum";

const directHost = hostname => hostname.replace(/^([^.]+)-pooler\./, "$1.");

export async function preflightCloudflare({account,token,expectedHostSha256=FIRST_LAUNCH_NEON_SHA256,bindings,publicLaunch=false,requireClosedPrimary=false,allowDisableVersionUrls=false,confirmMainBeforeWrite,fetchImpl=fetch}) {
  if(!fingerprint.test(account??"")||typeof token!=="string"||!token||/[\r\n]/.test(token)||!/^[a-f0-9]{64}$/.test(expectedHostSha256)||!Array.isArray(bindings)||bindings.length!==2||
    Object.keys(roles).some(name=>bindings.filter(x=>x?.name===name&&x.type==="hyperdrive"&&fingerprint.test(x.id??"")).length!==1)||
    new Set(bindings.map(x=>x.id)).size!==2) throw Error("CLOUDFLARE_PREFLIGHT_INPUT_INVALID");
  const api="https://api.cloudflare.com/client/v4/accounts/"+account;
  const allowed=new Set(["/workers/scripts/"+worker+"/subdomain",...bindings.map(x=>"/hyperdrive/configs/"+x.id)]);
  const read=async (path,label)=>{
    if(!allowed.has(path))throw Error("CLOUDFLARE_PREFLIGHT_PATH_REJECTED");
    let r;
    try{
      r=await fetchImpl(api+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+token}});
    }catch(e){
      // eslint-disable-next-line preserve-caught-error -- Only the normalized category is safe to expose; transport causes may carry credentials.
      throw Error(label+"_READ_"+(e?.name==="TimeoutError"?"TIMEOUT":"NETWORK_ERROR"));
    }
    const x=await r.json().catch(()=>null);
    if(!r.ok||x?.success!==true||!x.result||typeof x.result!=="object"){
      const http=Number.isInteger(r.status)&&r.status>=100&&r.status<=599?String(r.status):"UNKNOWN";
      const codes=Array.isArray(x?.errors)?x.errors.slice(0,8).map(err=>err?.code).filter(code=>Number.isInteger(code)&&code>0&&code<=999999):[];
      throw Error(label+"_READ_FAILED_HTTP_"+http+(codes.length?"_CF_"+codes.join("_"):""));
    }
    return x.result;
  };
  const subdomain="/workers/scripts/"+worker+"/subdomain";
  let state=await read(subdomain,"VERSION_URL");
  if(allowDisableVersionUrls&&!publicLaunch)throw Error("UNAUTHORIZED_VERSION_URL_CHANGE");
  if(requireClosedPrimary ? state.enabled!==false : publicLaunch&&state.enabled!==true)throw Error("PRIMARY_HTTPS_ROUTE_STATE_UNEXPECTED");
  if(state.previews_enabled!==false&&!allowDisableVersionUrls)throw Error("VERSION_URL_NOT_CONFIRMED_DISABLED");
  await checkHyperdrive(bindings,read,expectedHostSha256);
  let changedVersionUrls=false;
  if(state.previews_enabled!==false){
    // This is an explicit public-launch-only change. Do not alter the primary route or any other Worker.
    if(!allowDisableVersionUrls || !publicLaunch || state.enabled!==true ||
      (state.previews_enabled!==undefined&&state.previews_enabled!==null&&state.previews_enabled!==true))
      throw Error("VERSION_URL_STATE_UNEXPECTED");
    if(typeof confirmMainBeforeWrite!=='function'||await confirmMainBeforeWrite()!==true)throw Error('MAIN_MOVED_BEFORE_VERSION_URL_UPDATE');
    let reply,receipt;
    try {
      reply=await fetchImpl(api+subdomain,{method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({enabled:true,previews_enabled:false})});
      receipt=reply.ok&&await reply.json();
    }catch{throw Error("VERSION_URL_UPDATE_RESULT_UNVERIFIED_DO_NOT_RETRY");}
    if(receipt?.success!==true||receipt.result?.enabled!==true||receipt.result?.previews_enabled!==false)
      throw Error("VERSION_URL_UPDATE_NOT_CONFIRMED");
    state=await read(subdomain,"VERSION_URL");
    if(state.enabled!==true||state.previews_enabled!==false)throw Error("VERSION_URL_READBACK_NOT_CONFIRMED");
    changedVersionUrls=true;
  }
  return Object.freeze({status:"CLOUDFLARE_PREFLIGHT_PASSED",versionUrls:false,changedVersionUrls,verifiedBindings:2});
}


async function checkHyperdrive(bindings,read,expectedHostSha256) {
  const results=await Promise.allSettled(bindings.map(b=>read("/hyperdrive/configs/"+b.id,b.name)));
  const failures=results.filter(x=>x.status==="rejected");
  if(failures.length)throw Error(failures.map(x=>x.reason.message).join("; "));
  for(const [index,b] of bindings.entries()){
    const cfg=results[index].value,o=cfg.origin;
    if(cfg.id!==b.id||!o||!isoHost.test(o.host??"")||hostDigest(directHost(o.host))!==expectedHostSha256||o.database!=="vico_forum"||o.user!==roles[b.name]||
       !["postgres","postgresql"].includes(o.scheme)||(o.port!=null&&o.port!==5432)||o.service_id)
      throw Error("HYPERDRIVE_WRONG_ORIGIN_OR_ROLE_"+b.name);
    if(b.name==="WEB_HYPERDRIVE"&&cfg.caching?.disabled!==true)throw Error("WEB_HYPERDRIVE_CACHE_NOT_CONFIRMED_DISABLED");
  }

}

export function verifyFirstPublicHyperdrive({account,token,bindings,fetchImpl=fetch}) {
  if(!fingerprint.test(account??"")||typeof token!=="string"||!token||/[\r\n]/.test(token)||
    !Array.isArray(bindings)||bindings.length!==2||
    Object.keys(roles).some(name=>bindings.filter(x=>x?.name===name&&x.type==="hyperdrive"&&fingerprint.test(x.id??"")).length!==1)||
    new Set(bindings.map(x=>x.id)).size!==2) throw Error("CLOUDFLARE_PREFLIGHT_INPUT_INVALID");
  return checkHyperdrive(bindings,async (path,label)=>{
    const reply=await fetchImpl("https://api.cloudflare.com/client/v4/accounts/"+account+path,{
      method:"GET",headers:{Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(12000)});
    const x=reply.ok&&await reply.json();
    if(x?.success!==true||!x.result||!Array.isArray(x.errors)||x.errors.length) throw Error(label+"_HYPERDRIVE_READ_UNVERIFIED");
    return x.result;
  },FIRST_LAUNCH_NEON_SHA256);
}
