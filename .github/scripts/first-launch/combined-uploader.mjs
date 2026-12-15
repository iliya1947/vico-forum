const api = "https://api.cloudflare.com/client/v4";
const worker = "vico-forum";
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const SHA = /^[a-f0-9]{40}$/;
const HASH = /^[a-f0-9]{32}$/;
const hold = reason => { throw Error(reason); };
const checkedString = x => typeof x === "string" && x.length > 0 && !/[\r\n]/.test(x);
const obj = x => x !== null && typeof x === "object" && !Array.isArray(x);

// Offline integration candidate: no CLI, workflow or production entry point.
// Trust boundary: a locked runner and its vetted artifact builder, not its callers' assertions.
export function createUploader({account, fetchImpl, readMain, apiToken, expectedSha, artifact, hashAsset, firstPublic}) {
  if (!HASH.test(account ?? "") || !SHA.test(expectedSha ?? "") || !checkedString(apiToken) ||
      typeof fetchImpl !== "function" || typeof readMain !== "function" || typeof hashAsset !== "function" ||
      artifact?.sha !== expectedSha || !obj(artifact?.manifest) || !obj(artifact?.metadata) ||
      !Array.isArray(artifact?.modules) || artifact.modules.length === 0)
    hold("UNVERIFIED_BUILD_OR_TARGET");
  if (firstPublic != null && (!HASH.test(firstPublic.workerId ?? "") || typeof firstPublic.assertState !== "function"))
    hold("FIRST_PUBLIC_WORKER_PROOF_REQUIRED");
  const prefix = "/accounts/" + account + "/workers";
  const script = prefix + "/scripts/" + worker;
  const assets = prefix + "/assets/upload?base64=true";
  const versionCreate = firstPublic
    ? prefix + "/workers/" + firstPublic.workerId + "/versions?deploy=false"
    : script + "/versions?bindings_inherit=strict";
  const manifest = Object.create(null), byHash = new Map();
  const originalMetadata = structuredClone(artifact.metadata);
  for (const [path, item] of Object.entries(artifact.manifest)) {
    // eslint-disable-next-line no-control-regex -- Reject the exact ASCII control range and backslash in manifest paths.
    if (!path.startsWith("/") || /[\\\x00-\x1f]/.test(path) || path.split("/").slice(1).some(p=>!p||p==="."||p==="..") || path.split("/").includes("_worker.js") || !HASH.test(item?.hash ?? "") ||
        !Number.isSafeInteger(item?.size) || item.size < 0) hold("BAD_ASSET_MANIFEST");
    manifest[path] = {hash:item.hash,size:item.size};
    const entry = byHash.get(item.hash);
    if (entry && entry.size !== item.size) hold("ASSET_MANIFEST_CONFLICT");
    if (item.mime!=null && !checkedString(item.mime)) hold("BAD_ASSET_MIME");
    byHash.set(item.hash, {path,size:item.size,mime:item.mime});
  }
  if (!byHash.size || typeof artifact.readAsset !== "function" || typeof artifact.listAssetPaths !== "function") hold("EMPTY_ASSET_MANIFEST");
  if (!checkedString(originalMetadata.main_module) ||
      !Array.isArray(originalMetadata.bindings) || "migrations" in originalMetadata || "exports" in originalMetadata ||
      originalMetadata.annotations?.["workers/alias"] != null)
    hold("UNVERIFIED_WORKER_METADATA");
  const names = new Set();
  const modules = artifact.modules.map(m => {
    if (!checkedString(m?.name) || m.name==="metadata" || names.has(m.name) || !(m.data instanceof Blob))
      hold("BAD_MODULE");
    names.add(m.name);
    return {name:m.name,data:m.data};
  });
  if (!names.has(originalMetadata.main_module)) hold("MISSING_MAIN_MODULE");
  let started = false;
  let attemptedVersion = false;
  const phase = label=>firstPublic?.report?.(label);

  async function envelope(method,path,token,body,headers={},exactStatus) {
    const response = await fetchImpl(api+path,{method,redirect:"error",headers:{...headers,Authorization:"Bearer "+token},body});
    if (!response?.ok) hold("PROVIDER_HTTP_NOT_OK");
    if (exactStatus!==undefined && response.status!==exactStatus) hold("UNVERIFIED_HTTP_COMPLETION_STATUS");
    const value = await response.json();
    if (value?.success !== true || !obj(value?.result)) hold("PROVIDER_ENVELOPE_NOT_CONFIRMED");
    return value.result;
  }
  async function snapshot() {
    const state = await envelope("GET",script+"/subdomain",apiToken);
    if (state.previews_enabled !== false) hold("VERSION_URL_STATE_UNKNOWN_OR_OPEN");
    if (state.enabled!==false) hold("PRIMARY_HTTPS_ROUTE_NOT_CONFIRMED");
    const {deployments} = await envelope("GET",script+"/deployments",apiToken);
    if (!Array.isArray(deployments) || !deployments.length) hold("DEPLOYMENT_STATE_UNKNOWN");
    const sorted = [...deployments];
    if (sorted.some(d=>!UUID.test(d?.id??"")||!Number.isFinite(Date.parse(d?.created_on)))) hold("BAD_DEPLOYMENT_RECORD");
    sorted.sort((a,b)=>Date.parse(b.created_on)-Date.parse(a.created_on));
    const top = sorted[0];
    if ((sorted[1] && Date.parse(sorted[1].created_on)===Date.parse(top.created_on)) ||
        top.versions?.length!==1 || top.versions[0].percentage!==100 || !UUID.test(top.versions[0].version_id??""))
      hold("CANNOT_PROVE_CURRENT_TRAFFIC");
    return JSON.stringify([state.enabled,state.previews_enabled??null,top.id.toLowerCase(),top.versions[0].version_id.toLowerCase()]);
  }
  async function stageAssets(cache) {
    phase("asset_session");
    const session = await envelope("POST",script+"/assets-upload-session",apiToken,JSON.stringify({manifest}),{"Content-Type":"application/json"});
    if (!checkedString(session.jwt) || !Array.isArray(session.buckets)) hold("UNVERIFIED_ASSET_SESSION");
    const all = new Set();
    for (const bucket of session.buckets) {
      if (!Array.isArray(bucket) || !bucket.length) hold("MALFORMED_ASSET_BATCH");
      for (const hash of bucket) {
        if (!byHash.has(hash) || all.has(hash)) hold("UNEXPECTED_ASSET_HASH");
        all.add(hash);
      }
    }
    if (!all.size) { phase("asset_completion_confirmed"); return session.jwt; } // no missing files
    let mode;
    try { mode=JSON.parse(Buffer.from(session.jwt.split(".")[1],"base64url").toString()); } catch { hold("UNKNOWN_ASSET_UPLOAD_PROFILE"); }
    if (!obj(mode) || (mode.wrangler_single_asset_uploads!=null && mode.wrangler_single_asset_uploads!==false &&
        !(firstPublic && mode.wrangler_single_asset_uploads===true)))
      hold("UNSUPPORTED_ASSET_UPLOAD_PROFILE");
    // Wrangler 4.130.0 sends raw bytes to the per-hash endpoint in this mode.
    // Keep our serial, no-retry protocol and require the final completion receipt.
    phase("asset_parts");
    if (firstPublic && mode.wrangler_single_asset_uploads===true) {
      const hashes=[...all];
      for (const [i,hash] of hashes.entries()) {
        const entry=byHash.get(hash);
        const last=i===hashes.length-1;
        const receipt=await envelope("POST",prefix+"/assets/upload/"+hash,session.jwt,
          cache.get(entry.path),{"Content-Type":entry.mime??"application/null"},last?201:undefined);
        if (!last && receipt.jwt!=null) hold("UNEXPECTED_EARLY_ASSET_COMPLETION");
        if (last) {
          if(!checkedString(receipt.jwt))hold("ASSET_COMPLETION_NOT_CONFIRMED");
          phase("asset_completion_confirmed");
          return receipt.jwt;
        }
      }
    }
    let completion;
    for (let i=0;i<session.buckets.length;i++) {
      const form = new FormData();
      for (const hash of session.buckets[i]) {
        const entry=byHash.get(hash);
        const data=cache.get(entry.path);
        form.append(hash,new Blob([data.toString("base64")],{type:entry.mime??"application/null"}),hash);
      }
      const result=await envelope("POST",assets,session.jwt,form,{},i+1===session.buckets.length?201:undefined);
      if (i+1===session.buckets.length) completion=result.jwt;
      else if (result.jwt!=null) hold("UNEXPECTED_EARLY_ASSET_COMPLETION");
    }
    if (!checkedString(completion)) hold("ASSET_COMPLETION_NOT_CONFIRMED");
    phase("asset_completion_confirmed");
    return completion;
  }
  return Object.freeze({async run() {
    if(started) hold("DO_NOT_REPEAT_UPLOAD_RUN");
    started=true;
    const paths=await artifact.listAssetPaths();
    if(!Array.isArray(paths)||paths.length!==Object.keys(manifest).length||new Set(paths).size!==paths.length||paths.some(p=>!Object.hasOwn(manifest,p))) hold("ASSET_SET_NOT_VERIFIED");
    const cache=new Map();
    for(const path of paths){
      const raw=await artifact.readAsset(path);
      if(!Buffer.isBuffer(raw)) hold("ASSET_BYTES_NOT_VERIFIED");
      const bytes=Buffer.from(raw), item=manifest[path];
      if(bytes.length!==item.size||await hashAsset(path,bytes)!==item.hash) hold("ASSET_BYTES_NOT_VERIFIED");
      cache.set(path,bytes);
    }
    if(await readMain()!==expectedSha) hold("MAIN_MOVED");
    const before=firstPublic ? await firstPublic.assertState() : await snapshot();
    const completion=await stageAssets(cache);
    if(firstPublic) await firstPublic.assertState();
    else if(await snapshot()!==before) hold("PRE_UPLOAD_STATE_CHANGED");
    if(await readMain()!==expectedSha) hold("PRE_UPLOAD_STATE_CHANGED");
    const form=new FormData();
    const metadata={...originalMetadata, annotations:{...originalMetadata.annotations,"workers/message":"Stage 6 exact "+expectedSha},
      assets:{...originalMetadata.assets,jwt:completion}};
    form.append("metadata",JSON.stringify(metadata));
    for(const mod of modules) form.append(mod.name,mod.data,mod.name);
    if(attemptedVersion) hold("DO_NOT_REPEAT_VERSION_POST");
    attemptedVersion=true;
    try {
      if(firstPublic){
        // Official Direct Upload: assets session remains name-scoped, version targets immutable Worker ID.
        const body = {...metadata};
        delete body.keep_bindings; // The native Worker-ID endpoint takes explicit bindings, not inheritance.
        if (body.bindings.some(x=>x?.name==="ASSETS")) hold("DUPLICATE_ASSET_BINDING");
        body.bindings=[...body.bindings,{name:"ASSETS",type:"assets"}];
        body.modules=await Promise.all(modules.map(async mod=>{
          if(!checkedString(mod.data.type)) hold("MODULE_CONTENT_TYPE_UNVERIFIED");
          return {name:mod.name,content_type:mod.data.type,content_base64:Buffer.from(await mod.data.arrayBuffer()).toString("base64")};
        }));
        await firstPublic.assertState();
        phase("version_request");
        const written=await envelope("POST",versionCreate,apiToken,JSON.stringify(body),{"Content-Type":"application/json"});
        if(!UUID.test(written.id??"")||written.has_preview===true||written.hasPreview===true||written.metadata?.has_preview===true||written.metadata?.hasPreview===true)
          hold("UNEXPECTED_VERSION_RECEIPT");
        phase("version_receipt_confirmed");
        await firstPublic.assertState(written.id);
        return {status:"UPLOADED_ONLY",id:written.id,sha:expectedSha};
      }
      const written=await envelope("POST",versionCreate,apiToken,form);
      if(!UUID.test(written.id??"")||written.metadata?.has_preview!==false||JSON.parse(before)[3]===written.id.toLowerCase())
        hold("UNEXPECTED_VERSION_RECEIPT");
      const actual=await envelope("GET",script+"/versions/"+written.id.toLowerCase(),apiToken);
      if(actual.id?.toLowerCase()!==written.id.toLowerCase() ||
        actual.annotations?.["workers/message"]!=="Stage 6 exact "+expectedSha ||
        await snapshot()!==before) hold("VERSION_READBACK_NOT_VERIFIED");
      return {status:"UPLOADED_ONLY",id:written.id.toLowerCase(),sha:expectedSha,priorDeploymentId:JSON.parse(before)[2],priorVersionId:JSON.parse(before)[3]};
    } catch {
      hold("VERSION_OUTCOME_UNVERIFIED_RECONCILE_WITHOUT_RETRY");
    }
  }});
}
