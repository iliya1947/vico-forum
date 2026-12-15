import { PUBLIC_FORUM_ORIGIN } from "./protected-auth-inputs.mjs";

export const workerName = "vico-forum";
export const workerId = "fb1d079c1e524b62bd3cff5d0f76f921";
export const releaseUuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=/^[a-f0-9]{32}$/, pin=/^[a-f0-9]{40}$/;
const obs={enabled:true,head_sampling_rate:1,redact_query_string:true};
const object=x=>x!==null && typeof x==="object" && !Array.isArray(x);
const empty=x=>Array.isArray(x)&&x.length===0;
const fail=code=>{throw Error(code);};
const idOk=x=>typeof x==="string"&&releaseUuid.test(x);
const idsEqual=(xs,ys)=>xs.length===ys.length&&xs.every(x=>ys.some(y=>x.version_id===y.version_id&&x.percentage===y.percentage));

/** Existing-worker release; no Worker create/update/delete or preview toggles. */
export function createActiveWorkerRelease({
  account, token, sha, baseline, deploymentId, candidate=null, held=null, request=fetch,
  readMain, checkBindings, verifyVersion=async()=>fail("NO_VERSION_VERIFIER"),
  smoke=async()=>fail("NO_PUBLIC_SMOKE"), recordStaged=async()=>{}, report=console.log,
  delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),
}) {
  if(!hex.test(account??"")||typeof token!=="string"||!token.trim()||/[\r\n]/.test(token)||
    !pin.test(sha??"")||!idOk(baseline)||(deploymentId!==null&&!idOk(deploymentId))||
    (candidate!==null&&(!idOk(candidate)||candidate===baseline))||
    (held!==null&&(!idOk(held)||held===baseline||candidate!==null))||
    typeof readMain!=="function"||typeof checkBindings!=="function")fail("RELEASE_CONTEXT_UNVERIFIED");

  const api="https://api.cloudflare.com/client/v4";
  const accountPath="/accounts/"+account;
  const workers=accountPath+"/workers/workers";
  const named=workers+"/"+workerName, exact=workers+"/"+workerId;
  const deployments=accountPath+"/workers/scripts/"+workerName+"/deployments";
  const zones="/zones?account.id="+account+"&page=1&per_page=50";
  const zoneMax=50;
  const activeOld=[{version_id:baseline,percentage:100}];
  const stagedWith=id=>[...activeOld,{version_id:id,percentage:0}];
  const expected=candidate!==null?stagedWith(candidate):held!==null?stagedWith(held):activeOld;
  let started=false, wrote=false, phase="context";

  async function apiCall(path,body) {
    const method=body===undefined?"GET":"POST";
    if(method==="POST"&&path!==deployments)fail("UNEXPECTED_RELEASE_WRITE");
    if(method==="GET"&&![named,exact,deployments,zones].includes(path))fail("UNEXPECTED_RELEASE_READ");
    const r=await request(api+path,{method,redirect:"error",
      signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      ...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(!r.ok)fail("RELEASE_HTTP_UNVERIFIED");
    const x=await r.json();
    if(!object(x)||x.success!==true||!empty(x.errors)||!Object.hasOwn(x,"result"))fail("RELEASE_ENVELOPE_UNVERIFIED");
    return x;
  }
  const get=async p=>(await apiCall(p)).result;
  async function requireMain() {
    if(await readMain()!==sha)fail("RELEASE_MAIN_MOVED");
  }
  async function verifyZeroZones() {
    const {result,result_info:i}=await apiCall(zones);
    if(!empty(result)||!object(i)||i.page!==1||!Number.isSafeInteger(i.per_page)||i.per_page<1||i.per_page>zoneMax||
       (Object.hasOwn(i,"count")&&i.count!==0)||
       (Object.hasOwn(i,"total_count")&&i.total_count!==0)||
       (Object.hasOwn(i,"total_pages")&&i.total_pages!==0&&i.total_pages!==1)||
       (!Object.hasOwn(i,"total_count")&&!Object.hasOwn(i,"total_pages")))fail("RELEASE_ZERO_ZONES_UNVERIFIED");
  }
  async function verifyIdentity() {
    const [a,b]=await Promise.all([get(named),get(exact)]);
    const valid=w=>w?.id===workerId&&w.name===workerName&&
      w.subdomain?.url===PUBLIC_FORUM_ORIGIN&&w.subdomain.enabled===true&&w.subdomain.previews_enabled===false&&
      Number.isFinite(Date.parse(w.deployed_on))&&
      (w.references?.domains===undefined||empty(w.references.domains))&&
      Object.entries(obs).every(([k,v])=>w.observability?.[k]===v);
    if(!valid(a)||!valid(b)||a.deployed_on!==b.deployed_on)fail("RELEASE_WORKER_IDENTITY_UNVERIFIED");
  }
  async function requireTraffic(id,versions) {
    const value=await get(deployments), list=value?.deployments;
    if(!Array.isArray(list)||list.length===0||
       list.some(row=>!idOk(row?.id)||!Number.isFinite(Date.parse(row.created_on)))||
       new Set(list.map(row=>row.id)).size!==list.length)fail("RELEASE_DEPLOYMENT_HISTORY_UNVERIFIED");
    // The provider's first row, not a locally sorted approximation, serves traffic.
    // Contradictory ordering (including a tie) cannot attest the active deployment.
    const times=list.map(row=>Date.parse(row.created_on));
    if(times.some((time,i)=>i>0&&time>=times[i-1]))fail("RELEASE_DEPLOYMENT_ORDER_UNVERIFIED");
    const [top]=list;
    if((id!==null&&top.id!==id)||!Array.isArray(top.versions)||
       top.versions.some(v=>!idOk(v?.version_id)||!Number.isFinite(v.percentage))||
       new Set(top.versions.map(v=>v.version_id)).size!==top.versions.length||!idsEqual(top.versions,versions))
      fail("RELEASE_ACTIVE_MAPPING_UNVERIFIED");
    return top.id;
  }
  async function preflight() {
    phase="main"; await requireMain();
    phase="zones"; await verifyZeroZones();
    phase="worker_identity"; await verifyIdentity();
    phase="active_traffic"; await requireTraffic(deploymentId,expected);
    phase="hyperdrive"; if(await checkBindings()!==true)fail("RELEASE_HYPERDRIVE_UNVERIFIED");
  }
  // Repeated just before each control-plane write. Exclusive deployment ownership
  // is still needed; Cloudflare deployment creation is not compare-and-swap.
  async function pinBeforeWrite() {
    await verifyZeroZones();
    await verifyIdentity();
    await requireTraffic(deploymentId,expected);
    await requireMain();
  }
  async function changeTraffic(versions) {
    wrote=true;
    const delivered=await apiCall(deployments,{strategy:"percentage",versions});
    const id=delivered.result?.id;
    if(!idOk(id)||id===deploymentId)fail("RELEASE_DEPLOY_RECEIPT_UNKNOWN");
    for(let n=0;n<3;n++){
      try { await requireTraffic(id,versions);return id; }
      catch { if(n===2)fail("RELEASE_DEPLOY_READBACK_UNKNOWN");await delay(1500*(n+1)); }
    }
  }
  const safeReport=(state)=>report("VICO_ACTIVE_RELEASE phase="+phase+" state="+state);
  async function reconcile() {
    // Only additional GETs: never resend, roll back or delete on an ambiguous receipt.
    if(wrote)await Promise.allSettled([get(exact),get(deployments)]);
    safeReport("HOLD_READBACK_NO_RETRY");
    return false;
  }
  return Object.freeze({
    async run(mode,{upload}={}){
      if(started||!["discover","probe","stage","promote"].includes(mode)||
         (mode==="discover")!==(deploymentId===null)||(mode==="discover"&&(candidate!==null||held!==null))||
         (mode==="stage"&&(candidate!==null||typeof upload!=="function"))||
         (mode==="promote"&&candidate===null))fail("INVALID_ACTIVE_RELEASE_MODE");
      started=true;
      try {
        if(mode==="discover"){
          phase="main"; await requireMain();
          phase="zones"; await verifyZeroZones();
          phase="worker_identity"; await verifyIdentity();
          phase="active_traffic"; const current=await requireTraffic(null,activeOld);
          phase="main"; await requireMain();
          report("VICO_ACTIVE_RELEASE current_a100_deployment="+current+" baseline_version="+baseline);
          return true;
        }
        await preflight();
        if(mode==="probe"){safeReport("PASS");return true;}
        if(mode==="stage"){
          phase="candidate_upload"; wrote=true;
          const receipt=await upload({
            workerId,
            assertMain:requireMain,
            assertState:async newId=>{
              await pinBeforeWrite();
              if(newId!==undefined&&newId!==null){
                if(!idOk(newId)||newId===baseline||newId===held)fail("RELEASE_CANDIDATE_ID_UNVERIFIED");
                await verifyVersion(newId);
              }
            }
          });
          const id=receipt?.id;
          if(receipt?.status!=="UPLOADED_ONLY"||receipt.sha!==sha||!idOk(id)||id===baseline||id===held)
            fail("RELEASE_CANDIDATE_RECEIPT_UNKNOWN");
          phase="candidate_readback"; await verifyVersion(id);
          report("VICO_ACTIVE_RELEASE candidate="+id);
          phase="stage_zero_percent"; await pinBeforeWrite();
          const staged=await changeTraffic(stagedWith(id));
          report("VICO_ACTIVE_RELEASE staging_deployment="+staged+" baseline="+baseline+" candidate="+id);
          phase="candidate_override_smoke";
          if(await smoke(id)!==true)fail("RELEASE_OVERRIDE_SMOKE_UNVERIFIED");
          // HTTP is not served-version proof. A human must match the exact B UUID
          // in provider Observability; the separate promote dispatch attests that.
          await requireTraffic(staged,stagedWith(id));
          await recordStaged({deployment:staged,candidate:id});
          safeReport("AWAITING_EXACT_VERSION_OPERATOR_PROOF");
          return true;
        }
        phase="candidate_readback"; await verifyVersion(candidate);
        phase="candidate_override_smoke";
        if(await smoke(candidate)!==true)fail("RELEASE_OVERRIDE_SMOKE_UNVERIFIED");
        phase="promote_candidate"; await pinBeforeWrite();
        const target=[{version_id:candidate,percentage:100}];
        const live=await changeTraffic(target);
        report("VICO_ACTIVE_RELEASE deployed="+live+" version="+candidate);
        phase="public_smoke";
        if(await smoke(null)!==true)fail("RELEASE_PUBLIC_SMOKE_UNVERIFIED");
        await verifyIdentity();
        await requireTraffic(live,target);
        safeReport("HTTPS_VERIFIED");
        return true;
      } catch {
        return reconcile();
      }
    }
  });
}
