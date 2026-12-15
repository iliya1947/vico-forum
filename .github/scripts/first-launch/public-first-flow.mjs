import { assertVersionModules } from "./cloudflare-readback.mjs";
import { firstPublicationObservability } from "./first-launch-metadata.mjs";
import { assertExactVersionHyperdrive } from "./public-route-guard.mjs";

const NAME = "vico-forum";
const SUBDOMAIN = "iliya1947a";
const ORIGIN = "https://vico-forum.iliya1947a.workers.dev";
const hex = /^[a-f0-9]{32}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const zero = (xs) => Array.isArray(xs) && xs.length === 0;
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

export async function readPublicationMain(get) {
  const ref=await get("/git/ref/heads/main");
  if(ref?.ref!=="refs/heads/main"||ref.object?.type!=="commit"||!/^[a-f0-9]{40}$/.test(ref.object.sha??""))
    throw Error("GITHUB_MAIN_REF_UNVERIFIED");
  return ref.object.sha;
}

export function publicFirstFlow({ account, token, expectedZones, request = fetch, readMain,
  checkBindings, smoke, sha, googleClientId, envMode = "verify", report = console.log, observability }) {
  if (!hex.test(account ?? "") || typeof token !== "string" || !token.trim() || /[\r\n]/.test(token) ||
      !/^[a-f0-9]{40}$/.test(sha ?? "") || !["verify","publish"].includes(envMode) ||
      typeof readMain !== "function" || typeof checkBindings !== "function" ||
      typeof smoke !== "function" || typeof googleClientId !== "string" || !googleClientId) throw Error("INVALID_PUBLIC_FIRST_CONTEXT");
  const zonesExpected = expectedZones === "none" ? [] : (expectedZones ?? "").split(",");
  if (zonesExpected.some(z => !hex.test(z)) || new Set(zonesExpected).size !== zonesExpected.length)
    throw Error("EXPECTED_ZONE_INVENTORY_REQUIRED");

  const obs = envMode==="publish" ? firstPublicationObservability({observability}) : null;
  const observable = w=>obs===null||Object.entries(obs).every(([key,value])=>w?.observability?.[key]===value);
  const root = "https://api.cloudflare.com/client/v4";
  const acct = "/accounts/" + account;
  const workers = acct + "/workers/workers";
  const script = acct + "/workers/scripts/" + NAME;
  const deployments = script + "/deployments";
  const domainsList = acct + "/workers/domains?service=" + NAME;
  let workerId, versionId, deploymentId;
  let stage = "PREFLIGHT";
  let wrote = false, used = false, domainsLog, collectInventoryEvidence = false;
  const diagnosticPaths = Object.freeze([
    ["DOMAINS_UNFILTERED",acct + "/workers/domains","service"],
    ["WORKERS_FIRST_PAGE",workers + "?page=1&per_page=100","name"],
  ]);
  const ownShape = (x,key) => {
    if(!Object.hasOwn(x,key)) return "MISSING";
    if(x[key]===null) return "NULL";
    if(Array.isArray(x[key])) return x[key].length ? "NONEMPTY_ARRAY" : "EMPTY_ARRAY";
    return "OTHER";
  };
  const metadataNumber = (info, key, test) => !Object.hasOwn(info,key) ? "MISSING" :
    !Number.isSafeInteger(info[key]) || info[key]<0 ? "OTHER" : test(info[key]);
  const countVsRows = (x) => metadataNumber(plain(x.result_info)?x.result_info:{}, "count",
    v=>!Array.isArray(x.result)?"UNVERIFIED":v===x.result.length?"MATCH":"MISMATCH");
  const inventoryEvidence = (x, nameKey) => {
    const rows = Array.isArray(x.result) ? x.result : null;
    const info = plain(x.result_info) ? x.result_info : {};
    const number = (key,test) => metadataNumber(info,key,test);
    const membership = !rows || rows.some(r=>!plain(r)||typeof r[nameKey]!=="string"||
      !r[nameKey]||typeof r.id!=="string"||!r.id)||new Set(rows.map(r=>r.id)).size!==rows.length ?
        "UNVERIFIED" : rows.some(r=>r[nameKey]===NAME) ? "OBSERVED" : "NOT_OBSERVED";
    return " errors_shape="+ownShape(x,"errors")+" result_shape="+ownShape(x,"result")+
      " page="+number("page",v=>v===1?"FIRST":"OTHER_PAGE")+
      " count_vs_rows="+countVsRows(x)+
      " total_vs_rows="+number("total_count",v=>!rows?"UNVERIFIED":v===rows.length?"MATCH":v>rows.length?"MORE":"LESS")+
      " pages="+number("total_pages",v=>v<=1?"AT_MOST_ONE":"MULTIPLE")+" target="+membership;
  };
  async function observeInventory([label,path,nameKey]) {
    const prefix = "FIRST_PUBLIC_WORKER_INVENTORY endpoint="+label;
    let r,x;
    try {
      r=await request(root+path,{method:"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        redirect:"error",signal:AbortSignal.timeout(15000)});
    } catch { return prefix+" outcome=TRANSPORT_FAILURE"; }
    const status=Number.isInteger(r.status)&&r.status>=100&&r.status<=599?r.status:"unknown";
    try { x=await r.json(); } catch { return prefix+" http="+status+" outcome=NON_JSON"; }
    if(!r.ok || !plain(x) || !Object.hasOwn(x,"success") || x.success!==true)
      return prefix+" http="+status+" outcome=UNVERIFIED";
    return prefix+" http="+status+" outcome=OBSERVED"+inventoryEvidence(x,nameKey);
  }
  async function call(path, payload) {
    if (payload !== undefined) wrote = true;
    const domainsRequest = path === domainsList && payload === undefined;
    let r;
    try { r = await request(root + path, { method: payload === undefined ? "GET" : "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      redirect: "error", signal: AbortSignal.timeout(15000) });
    } catch (e) {
      const timeout = e?.name === "TimeoutError";
      if (timeout) stage += "_TIMEOUT";
      if (domainsRequest) domainsLog="FIRST_PUBLIC_WORKER_DOMAINS http=unknown cf_codes=none envelope="+
        (timeout?"TRANSPORT_TIMEOUT":"TRANSPORT_FAILURE")+" pagination=UNKNOWN";
      throw Error("CF_TRANSPORT_UNVERIFIED");
    }
    let x;
    if (domainsRequest) {
      let decoded = false;
      try { x = await r.json(); decoded = true; } catch { /* Report shape, never raw data. */ }
      const status = Number.isInteger(r.status) && r.status >= 100 && r.status <= 599 ? r.status : "unknown";
      const codes = Array.isArray(x?.errors) ? [...new Set(x.errors.slice(0, 8).map(e=>e?.code)
        .filter(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999999))].join(",") || "none" : "none";
      const shape = !decoded ? "NON_JSON" : !plain(x) ? "NOT_OBJECT" : x.success !== true ? "SUCCESS_NOT_TRUE" :
        !Array.isArray(x.errors) ? "ERRORS_NOT_ARRAY" : x.errors.length ? "PROVIDER_ERRORS" :
        !Object.hasOwn(x,"result") ? "RESULT_MISSING" : !Array.isArray(x.result) ? "RESULT_NOT_ARRAY" :
        x.result.length ? "NONEMPTY_ARRAY" : "EMPTY_ARRAY";
      const info = x?.result_info;
      const pagination = !Object.hasOwn(x ?? {}, "result_info") ? "ABSENT" : !plain(info) ? "UNRECOGNIZED" :
        (Number.isSafeInteger(info.page) && info.page > 1) || (Number.isSafeInteger(info.total_pages) && info.total_pages > 1) ||
        (Array.isArray(x?.result) && ["count","total_count"].some(k=>Number.isSafeInteger(info[k])&&info[k]!==x.result.length)) ?
          "CONTRADICTORY_OR_PARTIAL" : "PRESENT";
      domainsLog="FIRST_PUBLIC_WORKER_DOMAINS http="+status+" cf_codes="+codes+" envelope="+shape+" pagination="+pagination;
      collectInventoryEvidence = envMode==="verify" && status===200 && shape==="ERRORS_NOT_ARRAY" &&
        Object.hasOwn(x,"errors") && x.errors===null;
      if(collectInventoryEvidence)
        domainsLog+=" scoped_count_vs_rows="+countVsRows(x);
      // Keep the checks intact; identify independent field shapes without printing values.
      if (shape === "ERRORS_NOT_ARRAY") {
        const fieldShape = (key) => {
          if (!Object.hasOwn(x,key)) return "MISSING";
          if (x[key] === null) return "NULL";
          if (Array.isArray(x[key])) return x[key].length ? "NONEMPTY_ARRAY" : "EMPTY_ARRAY";
          return "OTHER";
        };
        domainsLog+=" errors_shape="+fieldShape("errors")+" result_shape="+fieldShape("result");
      }
    }
    if (!r.ok) {
      if (r.status === 401 || r.status === 403) stage += "_ACCESS_DENIED";
      throw Error("CF_READ_OR_RECEIPT_UNVERIFIED");
    }
    if (!domainsRequest) x = await r.json();
    if (x?.success !== true || !zero(x.errors) || !Object.hasOwn(x,"result")) throw Error("CF_ENVELOPE_UNVERIFIED");
    return x;
  }
  const get = async p => (await call(p)).result;
  // Workers/versions: per_page <= 100; Zones: <= 50. All use page, not cursor.
  const list = async (p,{limit=100,filter=""}={}) => {
    const rows=[], seen=new Set();
    let total, pages, pageSize;
    for(let page=1;page<=100;page++){
      const {result,result_info:info}=await call(p+"?"+filter+"page="+page+"&per_page="+limit);
      if(!Array.isArray(result)||!plain(info)||info.page!==page||
         !Number.isInteger(info.per_page)||info.per_page<1||info.per_page>limit||
         (pageSize!==undefined&&pageSize!==info.per_page)||result.length>info.per_page||
         (info.count!==undefined&&info.count!==result.length)||
         (info.total_count!==undefined&&(!Number.isInteger(info.total_count)||info.total_count<0))||
         (info.total_pages!==undefined&&(!Number.isInteger(info.total_pages)||info.total_pages<0))||
         (info.total_count===undefined&&info.total_pages===undefined)) throw Error("CF_PAGINATION_UNVERIFIED");
      if(page>1&&(total!==info.total_count||pages!==info.total_pages)) throw Error("CF_PAGINATION_CHANGED");
      total=info.total_count; pages=info.total_pages; pageSize=info.per_page;
      if(total!==undefined&&pages!==undefined&&pages!==Math.ceil(total/pageSize)&&
         !(total===0&&pages===1)) throw Error("CF_PAGINATION_INCONSISTENT");
      for(const item of result){
        if(typeof item?.id!=="string"||!item.id||seen.has(item.id)) throw Error("CF_LIST_ITEM_UNVERIFIED_OR_DUPLICATE");
        seen.add(item.id); rows.push(item);
      }
      const end=(total!==undefined&&rows.length===total)||(pages!==undefined&&page>=pages);
      if(end){
        if((total!==undefined&&rows.length!==total)||(pages!==undefined&&page<pages)||
           (pages===0&&rows.length!==0)) throw Error("CF_PAGINATION_INCOMPLETE");
        return rows;
      }
      if(result.length!==pageSize||total!==undefined&&rows.length>total) throw Error("CF_PAGINATION_INCOMPLETE");
    }
    throw Error("CF_PAGINATION_LIMIT");
  };
  async function inventory(){
    stage="ACCOUNT_SUBDOMAIN";
    if((await get(acct+"/workers/subdomain"))?.subdomain!==SUBDOMAIN) throw Error("WRONG_SUBDOMAIN");
    stage="ZONE_READ";
    const zones=await list("/zones",{limit:50,filter:"account.id="+account+"&"});
    if(zones.length!==zonesExpected.length||new Set(zones.map(z=>z?.id)).size!==zones.length||
       zones.some(z=>!zonesExpected.includes(z?.id)||z.account?.id!==account)) throw Error("ZONE_SCOPE_INCOMPLETE");
    stage="WORKERS_ROUTES_READ";
    for(const {id} of zones){
      const routes=await get("/zones/"+id+"/workers/routes");
      if(!Array.isArray(routes)||routes.some(r=>!plain(r)||typeof r.pattern!=="string"||
        (r.script!=null&&typeof r.script!=="string")||r.script===NAME)) throw Error("WORKER_ROUTE_UNVERIFIED_OR_PRESENT");
    }
    stage="WORKER_DOMAINS_READ";
    // Domains SDK uses SinglePage; the REST envelope may still include result_info.
    const domains=await get(domainsList);
    if(!zero(domains))
      throw Error("WORKER_DOMAIN_UNVERIFIED_OR_PRESENT");
  }

  const readNamed=()=>get(workers+"/"+NAME);
  const versions=()=>workers+"/"+workerId+"/versions";
  const shape=w=>w?.name===NAME&&hex.test(w.id??"")&&w.subdomain?.url===ORIGIN&&
    w.subdomain?.enabled===true&&w.subdomain?.previews_enabled===false&&
    (w.references?.domains===undefined||zero(w.references.domains));

  async function verifyState(expectedVersion = null, expectedDeployment = null) {
    const a=await readNamed(), b=await get(workers+"/"+workerId);
    if(!shape(a)||!shape(b)||!observable(a)||!observable(b)||a.id!==workerId||b.id!==workerId||a.deployed_on!==b.deployed_on||
       (expectedDeployment===null ? b.deployed_on!==null : !Number.isFinite(Date.parse(b.deployed_on))))
      throw Error("WORKER_ID_FLAGS_OR_TRAFFIC_NOT_VERIFIED");
    const ids=await list(versions());
    if(expectedVersion===null ? !zero(ids) : ids.length!==1||ids[0]?.id!==expectedVersion)
      throw Error("VERSION_SET_NOT_VERIFIED");
    const rows=(await get(deployments))?.deployments;
    if(expectedDeployment===null ? !zero(rows) :
      !Array.isArray(rows)||rows.length!==1||rows[0]?.id!==expectedDeployment||rows[0]?.versions?.length!==1||
      rows[0].versions[0]?.version_id!==expectedVersion||rows[0].versions[0]?.percentage!==100)
      throw Error("DEPLOYMENT_SET_NOT_VERIFIED");
  }

  async function requireMain() {
    let observed;
    try { observed=await readMain(); }
    catch {
      stage="GITHUB_MAIN_READ_UNVERIFIED";
      throw Error("GITHUB_MAIN_READ_UNVERIFIED");
    }
    if(observed!==sha){
      stage="GITHUB_MAIN_DRIFT";
      throw Error("GITHUB_MAIN_DRIFT");
    }
  }

  async function check() {
    stage="GITHUB_MAIN";
    await requireMain();
    await inventory();
    stage="HYPERDRIVE_READ";
    if(await checkBindings()!==true) throw Error("HYPERDRIVE_NOT_VERIFIED");
    stage="WORKER_ABSENCE";
    if((await list(workers)).some(w=>typeof w?.name!=="string"||w.name===NAME))
      throw Error("WORKER_EXISTS_OR_UNVERIFIED");
  }

  return Object.freeze({ async run({ upload, proof, hyperdrive } = {}) {
    if(used) throw Error("DO_NOT_REPEAT");
    used=true;
    try{
      await check();
      if(envMode==="verify"){report("FIRST_PUBLIC_WORKER result=verify-only-passed");return true;}
      if(typeof upload!=="function"||!Array.isArray(proof)||!proof.length||hyperdrive?.length!==2)
        throw Error("EXACT_PACKAGE_REQUIRED");
      stage="GITHUB_PRE_CREATE";
      await requireMain();
      stage="CREATE_EMPTY_WORKER";
      const created=(await call(workers,{name:NAME,observability:obs,subdomain:{enabled:true,previews_enabled:false}})).result;
      if(!shape(created)||created.deployed_on!==null) throw Error("CREATE_RECEIPT_UNKNOWN");
      workerId=created.id;

      stage="VERIFY_EMPTY_WORKER";
      await verifyState();
      stage="UPLOAD_FIRST_VERSION";
      const receipt=await upload({ workerId, assertMain:requireMain, assertState:async (id=null)=>{
        await requireMain();
        await verifyState(id);
      }});
      if(!uuid.test(receipt?.id??"")) throw Error("VERSION_RECEIPT_UNKNOWN");
      versionId=receipt.id;

      await inventory();
      stage="VERIFY_VERSION_AND_BINDINGS";
      if(await checkBindings()!==true) throw Error("HYPERDRIVE_NOT_VERIFIED");
      const details=await get(versions()+"/"+versionId+"?include=modules");
      assertVersionModules(details,versionId,proof);
      assertExactVersionHyperdrive(details,hyperdrive);
      const exactNames = {
        HYPERDRIVE:"hyperdrive", WEB_HYPERDRIVE:"hyperdrive", ASSETS:"assets",
        BETTER_AUTH_SECRET:"secret_text", GOOGLE_CLIENT_SECRET:"secret_text",
        BETTER_AUTH_URL:"plain_text", GOOGLE_CLIENT_ID:"plain_text",
      };
      if(details.bindings.length!==Object.keys(exactNames).length||
         Object.entries(exactNames).some(([name,type])=>details.bindings.filter(b=>b?.name===name&&b.type===type).length!==1)||
         details.bindings.find(b=>b.name==="BETTER_AUTH_URL")?.text!==ORIGIN||
         details.bindings.find(b=>b.name==="GOOGLE_CLIENT_ID")?.text!==googleClientId)
        throw Error("PUBLIC_AUTH_OR_ASSET_BINDINGS_NOT_VERIFIED");
      if(details.annotations?.["workers/message"]!=="Stage 6 exact "+sha||
         details.hasPreview===true||details.has_preview===true||details.metadata?.hasPreview===true||details.metadata?.has_preview===true)
        throw Error("VERSION_PROVENANCE_OR_PREVIEW_UNVERIFIED");
      stage="CHECK_BEFORE_FIRST_DEPLOYMENT";
      await requireMain();
      await verifyState(versionId);
      stage="DEPLOY_FIRST_VERSION";
      const deployed=(await call(deployments,{strategy:"percentage",versions:[{version_id:versionId,percentage:100}]})).result;
      if(!uuid.test(deployed?.id??"")) throw Error("DEPLOYMENT_RECEIPT_UNKNOWN");
      deploymentId=deployed.id;
      stage="ACTIVE_DEPLOYMENT_READBACK";
      await verifyState(versionId,deploymentId);
      stage="PUBLIC_FORUM_SMOKE";
      if(await smoke()!==true) throw Error("PUBLIC_SMOKE_FAILED");
      await verifyState(versionId,deploymentId);
      report("FIRST_PUBLIC_WORKER result=public-https-verified");
      return true;
    }catch{
      const failed=stage;
      if(wrote){
        try{
          const w=await readNamed();
          if(shape(w)&&(!workerId||w.id===workerId)){
            workerId=w.id;
            await Promise.allSettled([get(versions()),get(deployments)]);
          }
        }catch{ /* Nothing is safe to retry. */ }
      }
      report("FIRST_PUBLIC_WORKER stage="+failed+" result=hold action=readback-no-retry");
      if(collectInventoryEvidence && failed==="WORKER_DOMAINS_READ" && !wrote){
        const evidence = await Promise.allSettled([...diagnosticPaths.map(observeInventory),
          Promise.resolve().then(checkBindings)]);
        const binding = evidence.pop();
        for(const [index,item] of evidence.entries())
          report(item.status==="fulfilled"?item.value:
            "FIRST_PUBLIC_WORKER_INVENTORY endpoint="+diagnosticPaths[index][0]+" outcome=UNVERIFIED");
        report("FIRST_PUBLIC_WORKER_INVENTORY endpoint=HYPERDRIVE_BINDINGS outcome="+
          (binding.status==="fulfilled"&&binding.value===true?"VERIFIED":"UNVERIFIED"));
      }
      return false;
    } finally {
      if (domainsLog) report(domainsLog);
    }
  }});
}
