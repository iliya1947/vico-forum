const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const origin='https://vico-forum.iliya1947a.workers.dev';
function stop(code){throw Error(code);}
function latest(result){
  const d=result?.deployments;
  if(!Array.isArray(d)||!d.length||d.some(x=>!uuid.test(x?.id??'')||!Number.isFinite(Date.parse(x?.created_on))))stop('ACTIVE_DEPLOYMENT_UNVERIFIED');
  const [top,second]=[...d].sort((a,b)=>Date.parse(b.created_on)-Date.parse(a.created_on));
  const v=top.versions;
  if(second&&Date.parse(top.created_on)===Date.parse(second.created_on)||!Array.isArray(v)||v.length!==1||v[0].percentage!==100||!uuid.test(v[0]?.version_id??''))stop('ACTIVE_DEPLOYMENT_UNVERIFIED');
  return {id:top.id.toLowerCase(),version:v[0].version_id.toLowerCase()};
}
export async function assertActiveDeployment({account,token,fetchImpl,deploymentId,versionId}){
  if(!/^[a-f0-9]{32}$/i.test(account??'')||typeof token!=='string'||!token||
    !uuid.test(deploymentId??'')||!uuid.test(versionId??''))stop('INVALID_ACTIVE_DEPLOYMENT_TARGET');
  const url='https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/vico-forum/deployments';
  const r=await fetchImpl(url,{method:'GET',headers:{authorization:'Bearer '+token},redirect:'error'});
  const x=r.ok&&await r.json();
  if(x?.success!==true)stop('DEPLOYMENT_GET_FAILED');
  const active=latest(x.result);
  if(active.id!==deploymentId.toLowerCase()||active.version!==versionId.toLowerCase())stop('ACTIVE_DEPLOYMENT_CHANGED');
  return active;
}
export async function publishFirstVersion({account,token,fetchImpl,priorDeploymentId,priorVersionId,versionId}){
  if(!/^[a-f0-9]{32}$/i.test(account??'')||typeof token!=='string'||!token||
    [priorDeploymentId,priorVersionId,versionId].some(v=>!uuid.test(v??''))||priorVersionId.toLowerCase()===versionId.toLowerCase())stop('INVALID_PROMOTION_TARGET');
  const url='https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/vico-forum/deployments';
  const headers={authorization:'Bearer '+token,'content-type':'application/json'};
  const get=async()=>{
    const r=await fetchImpl(url,{method:'GET',headers,redirect:'error'});
    const x=r.ok&&await r.json();
    if(x?.success!==true)stop('DEPLOYMENT_GET_FAILED');
    return latest(x.result);
  };
  const before=await get();
  if(before.id!==priorDeploymentId.toLowerCase()||before.version!==priorVersionId.toLowerCase())stop('DEPLOYMENT_CHANGED_BEFORE_PROMOTION');
  let receipt;
  try{
    const m=await fetchImpl(url,{method:'POST',headers,redirect:'error',body:JSON.stringify({strategy:'percentage',versions:[{version_id:versionId,percentage:100}]})});
    const x=m.ok&&await m.json();
    if(x?.success!==true||!uuid.test(x.result?.id??''))stop('NO_DEPLOYMENT_RECEIPT');
    receipt=x.result.id.toLowerCase();
  }catch{stop('PROMOTION_RESULT_UNKNOWN_CHECK_CLOUDFLARE_DO_NOT_RETRY');}
  for(let n=0;n<3;n++){
    try{const d=await get();if(d.id===receipt&&d.version===versionId.toLowerCase())return receipt;}catch{ /* A later GET may still prove the exact deployment. */ }
    if(n<2)await new Promise(resolve=>setTimeout(resolve,1000));
  }
  stop('PROMOTION_READBACK_NOT_CONFIRMED_DO_NOT_RETRY');
}
export async function verifyPublicForum({fetchImpl,verifyHtmlAssets}){
  const read=path=>fetchImpl(origin+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{accept:'text/html','accept-language':'en','cache-control':'no-cache'}});
  const isPublicLocale=/^\/(?:[a-z]{2,3}(?:-[a-zA-Z0-9]+)*)\/?$/;
  const isRedirect=s=>[301,302,303,307,308].includes(s);
  const assertHtml=async (r,screen='forum')=>{
    if(r.status!==200||!(r.headers.get('content-type')??'').toLowerCase().startsWith('text/html'))stop('PUBLIC_FORUM_PAGE_FAILED');
    const body=await r.text();
    if(!/Vico Forum/i.test(body)||!/<(?:main|nav)(?:\s|>)/i.test(body)||
       /<title>[^<]*(?:server error|internal error)[^<]*<\/title>/i.test(body)||
       (screen==='questions'&&!(/class=["']help-solutions-page["']/.test(body)&&/<h1(?:\s[^>]*)?>\s*Help\s*(?:&|&amp;)\s*solutions\s*<\/h1>/i.test(body)))||
       (screen!=='sign-in'&&/<title>[^<]*sign in[^<]*<\/title>/i.test(body))||
       (screen==='sign-in'&&!/<h1(?:\s[^>]*)?>\s*Sign in to Vico Forum\s*<\/h1>/i.test(body)))
      stop('PUBLIC_FORUM_CONTENT_NOT_CONFIRMED');
    if(verifyHtmlAssets) await verifyHtmlAssets(body);
  };
  const seen=new Set(['/']);
  let response=await read('/');
  while(isRedirect(response.status)){
    if(seen.size>=4)stop('PRIMARY_FORUM_TOO_MANY_REDIRECTS');
    const raw=response.headers.get('location');
    if(!raw)stop('PRIMARY_FORUM_REDIRECT_NOT_PUBLIC_LOCALE');
    const next=raw.startsWith(origin+'/')?raw.slice(origin.length):raw;
    if(!isPublicLocale.test(next)||seen.has(next))stop('PRIMARY_FORUM_REDIRECT_NOT_PUBLIC_LOCALE');
    seen.add(next);
    response=await read(next);
  }
  await assertHtml(response);
  if(!seen.has('/en')&&!seen.has('/en/'))await assertHtml(await read('/en'));
  // The Questions storage section is intentionally private to the public category view.
  await assertHtml(await read('/en/categories/help-solutions'),'questions');
  await assertHtml(await read('/en/sign-in'),'sign-in');
  return true;
}

export function exactPublicAssetVerifier({fetchImpl,manifest,hashAsset}){
  const seen=new Set();
  return async body=>{
    // Only files referenced by this document and present in the reserved build may be read.
    const referenced=[...body.matchAll(/["'](\/assets\/[a-zA-Z0-9_./-]+\.(?:css|js))["']/g)]
      .map(x=>x[1]).filter(p=>Object.hasOwn(manifest,p));
    const css=referenced.find(p=>p.endsWith(".css")), js=referenced.find(p=>p.endsWith(".js"));
    if(!css||!js)stop("PUBLIC_ASSET_REFERENCES_NOT_CONFIRMED");
    for(const path of [css,js]){
      if(seen.has(path))continue;
      const r=await fetchImpl(origin+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(10000)});
      const mime=(r.headers.get("content-type")??"").split(";")[0].trim().toLowerCase();
      if(r.status!==200||(path===css?mime!=="text/css":!["text/javascript","application/javascript"].includes(mime)))
        stop("PUBLIC_ASSET_RESPONSE_NOT_CONFIRMED");
      const b=Buffer.from(await r.arrayBuffer());
      if(b.length!==manifest[path].size||hashAsset(path,b)!==manifest[path].hash)
        stop("PUBLIC_ASSET_BYTES_NOT_CONFIRMED");
      seen.add(path);
    }
  };
}
