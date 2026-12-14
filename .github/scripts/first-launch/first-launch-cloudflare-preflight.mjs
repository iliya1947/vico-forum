import {FIRST_LAUNCH_NEON_SHA256,hostDigest} from './first-launch-db-target.mjs';
const isoHost=/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/;
const fingerprint=/^[0-9a-f]{32}$/;
const roles={HYPERDRIVE:"vico_forum_runtime",WEB_HYPERDRIVE:"vico_forum_web"};
const worker="vico-forum";

const directHost = hostname => hostname.replace(/^([^.]+)-pooler\./, "$1.");

export async function preflightCloudflare({account,token,expectedHostSha256=FIRST_LAUNCH_NEON_SHA256,bindings,publicLaunch=false,fetchImpl=fetch}) {
  if(!fingerprint.test(account??"")||typeof token!=="string"||!token||/[\r\n]/.test(token)||!/^[a-f0-9]{64}$/.test(expectedHostSha256)||!Array.isArray(bindings)||bindings.length!==2||
    Object.keys(roles).some(name=>bindings.filter(x=>x?.name===name&&x.type==="hyperdrive"&&fingerprint.test(x.id??"")).length!==1)||
    new Set(bindings.map(x=>x.id)).size!==2) throw Error("CLOUDFLARE_PREFLIGHT_INPUT_INVALID");
  const api="https://api.cloudflare.com/client/v4/accounts/"+account;
  const allowed=new Set(["/workers/scripts/"+worker+"/subdomain",...bindings.map(x=>"/hyperdrive/configs/"+x.id)]);
  const read=async path=>{
    if(!allowed.has(path))throw Error("CLOUDFLARE_PREFLIGHT_PATH_REJECTED");
    const r=await fetchImpl(api+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(12000),headers:{Authorization:"Bearer "+token}});
    if(!r.ok)throw Error(path.startsWith("/hyperdrive/")?"HYPERDRIVE_READ_NOT_AUTHORIZED_OR_UNAVAILABLE":"VERSION_URL_STATE_UNAVAILABLE");
    const x=await r.json();
    if(x?.success!==true||!x.result||typeof x.result!=="object")throw Error("CLOUDFLARE_PREFLIGHT_INVALID_RESPONSE");
    return x.result;
  };
  const state=await read("/workers/scripts/"+worker+"/subdomain");
  if(!publicLaunch&&state.previews_enabled!==false)throw Error("VERSION_URL_NOT_CONFIRMED_DISABLED");
  if(publicLaunch&&state.enabled!==true)throw Error("PRIMARY_HTTPS_ROUTE_NOT_ENABLED");
  for(const b of bindings){
    const cfg=await read("/hyperdrive/configs/"+b.id),o=cfg.origin;
    if(cfg.id!==b.id||!o||!isoHost.test(o.host??"")||hostDigest(directHost(o.host))!==expectedHostSha256||o.database!=="vico_forum"||o.user!==roles[b.name]||
       !["postgres","postgresql"].includes(o.scheme)||(o.port!=null&&o.port!==5432)||o.service_id)
      throw Error("HYPERDRIVE_WRONG_ORIGIN_OR_ROLE_"+b.name);
    if(b.name==="WEB_HYPERDRIVE"&&cfg.caching?.disabled!==true)throw Error("WEB_HYPERDRIVE_CACHE_NOT_CONFIRMED_DISABLED");
  }
  return Object.freeze({status:"CLOUDFLARE_READ_ONLY_PREFLIGHT_PASSED",versionUrls:typeof state.previews_enabled==="boolean"?state.previews_enabled:"default_or_unknown",verifiedBindings:2});
}

