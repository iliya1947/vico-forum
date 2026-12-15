import {createHash} from "node:crypto";

const fixedUrl='https://vico-forum.iliya1947a.workers.dev';
const own=(o,k)=>Object.hasOwn(o,k);

const OBSERVABILITY = Object.freeze({enabled:true,head_sampling_rate:1,redact_query_string:true});
export function firstPublicationObservability(config) {
  const obs=config?.observability;
  if(!obs||Object.keys(obs).length!==Object.keys(OBSERVABILITY).length||
     Object.entries(OBSERVABILITY).some(([key,value])=>obs[key]!==value))
    throw Error("FIRST_PUBLIC_OBSERVABILITY_UNVERIFIED");
  return {...OBSERVABILITY};
}

export function assertFirstLaunchAssetConfig(config) {
  const options=config?.assets;
  if(options?.directory!=='../client'||Object.keys(options).some(k=>!['directory','html_handling','not_found_handling','run_worker_first'].includes(k)))
    throw Error("UNVERIFIED_ASSET_OPTIONS");
  const assets={};
  for(const k of ['html_handling','not_found_handling','run_worker_first'])if(own(options,k))assets[k]=options[k];
  return assets;
}

export function makeFirstLaunchMetadata(verified,config,e) {
  const assets=assertFirstLaunchAssetConfig(config);
  if(e.BETTER_AUTH_URL!==fixedUrl||(e.BETTER_AUTH_SECRET?.length??0)<32||
     !e.GOOGLE_CLIENT_ID||!e.GOOGLE_CLIENT_SECRET)throw Error('UNVERIFIED_PRODUCTION_BINDINGS');
  return {...verified,bindings:[...verified.bindings,
    {name:'BETTER_AUTH_URL',type:'plain_text',text:e.BETTER_AUTH_URL},
    {name:'GOOGLE_CLIENT_ID',type:'plain_text',text:e.GOOGLE_CLIENT_ID},
    {name:'BETTER_AUTH_SECRET',type:'secret_text',text:e.BETTER_AUTH_SECRET},
    {name:'GOOGLE_CLIENT_SECRET',type:'secret_text',text:e.GOOGLE_CLIENT_SECRET}],assets:{config:assets}};
}

export function firstLaunchAssetManifest(manifest) {
  // Source of truth: Wrangler 4.130.0 getContentType (adds charset to text/*).
  const mime=Object.freeze({js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp'});
  return Object.fromEntries(Object.entries(manifest).map(([p,v])=>{
    const type=mime[p.split('.').at(-1).toLowerCase()];
    if(typeof type!=='string')throw Error('ASSET_TYPE_NOT_REVIEWED');
    return [p,{...v,mime:type}];
  }));
}


// Hash only verified deploy inputs, not the runner-specific generated config paths.
export function firstPublicationPackageContract({raw,config,dry,snapshot}) {
  const obs=firstPublicationObservability(config);
  firstPublicationObservability(raw);
  const declared=raw.hyperdrive;
  if(!Array.isArray(declared)||declared.length!==2||new Set(declared.map(x=>x.binding)).size!==2||
     !declared.every(x=>dry.metadata.bindings.some(y=>x.binding===y.name&&x.id===y.id&&y.type==="hyperdrive")))
    throw Error("FIRST_PUBLIC_CONFIG_MISMATCH");
  const assetOptions=assertFirstLaunchAssetConfig(config);
  firstLaunchAssetManifest(snapshot.manifest);
  return createHash("sha256").update(JSON.stringify([dry.metadata,assetOptions,obs])).digest("hex");
}
