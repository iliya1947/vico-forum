const fixedUrl='https://vico-forum.iliya1947a.workers.dev';
const own=(o,k)=>Object.hasOwn(o,k);

export function makeFirstLaunchMetadata(verified,config,e) {
  if(config.assets.directory!=='../client'||Object.keys(config.assets).some(k=>!['directory','html_handling','not_found_handling','run_worker_first'].includes(k))||
     e.BETTER_AUTH_URL!==fixedUrl||(e.BETTER_AUTH_SECRET?.length??0)<32||
     !e.GOOGLE_CLIENT_ID||!e.GOOGLE_CLIENT_SECRET)throw Error('UNVERIFIED_PRODUCTION_BINDINGS');
  const assets={};
  for(const k of ['html_handling','not_found_handling','run_worker_first'])if(own(config.assets,k))assets[k]=config.assets[k];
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
