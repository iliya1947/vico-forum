import assert from "node:assert/strict";
import test from "node:test";
import { initializeClosedWorker } from "./initialize-closed-worker.mjs";
const account = "a".repeat(32), workerId = "b".repeat(32), zone = "c".repeat(32);
const versionId = "d15d21ce-37f1-4cbc-9a81-afa2903b19e7", deployId = "e15d21ce-37f1-4cbc-9a81-afa2903b19e7";
const name = "vico-forum", sha = "1".repeat(40);
function harness(options = {}) {
  const calls = [], messages = [];
  let worker, version, deploy;
  const env = {
    GITHUB_REPOSITORY:"iliya1947/vico-forum", GITHUB_REF:"refs/heads/main",
    GITHUB_SHA:sha, EXPECTED_SHA:sha, GITHUB_RUN_ATTEMPT:"1",
    INITIALIZER_MODE:"initialize", INITIALIZER_CONFIRMATION:"first-closed-worker-single-operator", EXPECTED_ZONE_IDS:zone,
    CLOUDFLARE_ACCOUNT_ID:account, CLOUDFLARE_API_TOKEN:"SYNTHETIC",
    ...options.env,
  };
  const json = (result, info) => Response.json({success:true, errors:[], result, ...(info ? {result_info:info} : {})});
  const page = rows => json(rows,{page:1,count:rows.length,total_count:rows.length});
  const request = async (raw, {method, body}) => {
    const u = new URL(raw), p = u.pathname.replace("/client/v4",""), value = body && JSON.parse(body);
    calls.push([method,p,value]);
    if (p.endsWith("/workers/subdomain")) return json({subdomain:options.subdomain ?? "iliya1947a"});
    if (p === "/zones") {
      assert.equal(u.searchParams.get("account.id"),account);
      return page(options.noZones ? [] : [{id:zone,account:{id:account}}]);
    }
    if (p.endsWith("/workers/routes")) return options.denied ? new Response("",{status:403}) : json(options.route ? [{script:name}] : []);
    if (p.endsWith("/workers/domains")) return page(options.domain ? [{service:name}] : []);
    if (p.endsWith("/workers/workers") && method === "GET") return page(options.exists ? [{name}] : []);
    if (p.endsWith("/workers/workers") && method === "POST") {
      assert.deepEqual(value,{name,subdomain:{enabled:false,previews_enabled:false}});
      worker = {id:workerId,name,deployed_on:null,references:{domains:[]},
        subdomain:{url:"https://vico-forum.iliya1947a.workers.dev",enabled:false,previews_enabled:false}};
      if (options.createTimeout) throw Error("SYNTHETIC");
      return json(worker);
    }
    if (p.endsWith("/workers/workers/"+name)) return json({...worker,...options.observed});
    if (p.endsWith("/workers/workers/"+workerId)) return json(worker);
    if (p.endsWith("/"+workerId+"/versions") && method === "GET") return page(version ? [version] : options.extraVersion ? [{id:versionId}] : []);
    if (p.endsWith("/"+workerId+"/versions") && method === "POST") {
      assert.equal(u.searchParams.get("deploy"),"false");
      assert.deepEqual(value.bindings,[]);
      assert.equal(value.assets,undefined);
      version = { ...value,id:versionId };
      if (options.uploadBadReceipt) return json({});
      return json(version);
    }
    if (p.endsWith("/versions/"+versionId)) return json(options.changedModule ? {...version,modules:[]} : version);
    if (p.endsWith("/workers/scripts/"+name+"/deployments") && method === "GET")
      return json({deployments:deploy ? [{...deploy,...options.active}] : options.priorDeployment ? [{}] : []});
    if (p.endsWith("/workers/scripts/"+name+"/deployments") && method === "POST") {
      assert.deepEqual(value,{strategy:"percentage",versions:[{version_id:versionId,percentage:100}]});
      deploy = {id:deployId,versions:value.versions};
      worker.deployed_on = "2026-12-15T13:00:00Z";
      if (options.deployTimeout) throw Error("SYNTHETIC");
      return json(deploy);
    }
    throw new Error("unexpected request");
  };
  return {calls,messages,run:()=>initializeClosedWorker({env,request,report:s=>messages.push(s)})};
}
const writes = h => h.calls.filter(c=>c[0]==="POST");
test("closes at creation, uploads by immutable ID and deploys 100% by name", async () => {
  const h=harness(); assert.equal(await h.run(),true);
  assert.equal(writes(h).length,3);
  assert.ok(h.calls.every(c=>c[0]==="GET"||c[0]==="POST"));
  const source=Buffer.from(writes(h)[1][2].modules[0].content_base64,"base64").toString();
  const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
  const response=worker.fetch(); assert.equal(response.status,503); assert.equal(response.headers.get("cache-control"),"no-store");
});
for (const [label, opts, writesExpected, stage] of [
  ["wrong exact SHA",{env:{EXPECTED_SHA:"2".repeat(40)}},0,"CONTEXT"],
  ["unexpected account subdomain",{subdomain:"other"},0,"ACCOUNT_SUBDOMAIN"],
  ["incomplete zone inventory",{noZones:true},0,"ZONE_READ"],
  ["route read forbidden",{denied:true},0,"WORKERS_ROUTES_READ_ACCESS_DENIED"],
  ["attached zone route",{route:true},0,"WORKERS_ROUTES_READ"],
  ["attached custom domain",{domain:true},0,"WORKER_DOMAINS_READ"],
  ["Worker already exists",{exists:true},0,"WORKER_ABSENCE"],
  ["unknown create outcome",{createTimeout:true},1,"CREATE_CLOSED_WORKER"],
  ["wrong Worker ID",{observed:{id:"e".repeat(32)}},1,"CHECK_EMPTY_WORKER"],
  ["either flag not proven",{observed:{subdomain:{enabled:false}}},1,"CHECK_EMPTY_WORKER"],
  ["preexisting version",{extraVersion:true},1,"CHECK_EMPTY_WORKER"],
  ["preexisting deployment",{priorDeployment:true},1,"CHECK_EMPTY_WORKER"],
  ["upload receipt missing",{uploadBadReceipt:true},2,"UPLOAD_UNBOUND_VERSION"],
  ["module readback differs",{changedModule:true},2,"VERIFY_UNBOUND_VERSION"],
  ["unknown deployment outcome",{deployTimeout:true},3,"DEPLOY_CLOSED_VERSION"],
  ["wrong active version",{active:{versions:[{version_id:"other",percentage:100}]}},3,"VERIFY_CLOSED_DEPLOYMENT"],
]) test(label, async () => {
  const h=harness(opts); assert.equal(await h.run(),false);
  assert.equal(writes(h).length,writesExpected);
  assert.deepEqual(h.messages,["CLOSED_WORKER_INITIALIZER stage="+stage+" result=hold action=no-retry"]);
  if(writesExpected) assert.equal(h.calls.at(-1)[0],"GET");
});

test("default verify-only proves inventory and absence without writes", async () => {
  const h=harness({env:{INITIALIZER_MODE:undefined,INITIALIZER_CONFIRMATION:undefined}});
  assert.equal(await h.run(),true);
  assert.equal(writes(h).length,0);
  assert.deepEqual(h.messages,["CLOSED_WORKER_INITIALIZER mode=verify-only result=passed"]);
});
test("initialize without confirmation makes no requests", async () => {
  const h=harness({env:{INITIALIZER_CONFIRMATION:undefined}});
  assert.equal(await h.run(),false); assert.equal(h.calls.length,0);
});
