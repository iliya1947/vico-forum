import { pathToFileURL } from "node:url";

const NAME = "vico-forum";
const SUBDOMAIN = "iliya1947a";
const ORIGIN = "https://vico-forum.iliya1947a.workers.dev";
const MODULE = "closed-worker.mjs";
const SOURCE = 'export default { fetch() { return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } }); } };\n';
const BASE64 = Buffer.from(SOURCE).toString("base64");
const TAG = "vico-first-closed-initializer";
const hex = /^[a-f0-9]{32}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const zero = (xs) => Array.isArray(xs) && xs.length === 0;
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

export async function initializeClosedWorker({ env = process.env, request = fetch, report = console.log } = {}) {
  let stage = "CONTEXT";
  let writes = false;
  let reconcile;
  try {
    const { GITHUB_REPOSITORY, GITHUB_REF, GITHUB_SHA, GITHUB_RUN_ATTEMPT, EXPECTED_SHA,
      INITIALIZER_CONFIRMATION, INITIALIZER_MODE, EXPECTED_ZONE_IDS, CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = env;
    const mode = INITIALIZER_MODE || "verify-only";
    if (!["verify-only", "initialize"].includes(mode)) throw Error("HOLD");
    if (GITHUB_REPOSITORY !== "iliya1947/vico-forum" || GITHUB_REF !== "refs/heads/main" ||
        !/^[a-f0-9]{40}$/.test(EXPECTED_SHA ?? "") || GITHUB_SHA !== EXPECTED_SHA ||
        GITHUB_RUN_ATTEMPT !== "1" || (mode === "initialize" && INITIALIZER_CONFIRMATION !== "first-closed-worker-single-operator") ||
        !hex.test(account ?? "") || typeof token !== "string" || !token.trim()) throw Error("HOLD");

    const expectedZones = EXPECTED_ZONE_IDS === "none" ? [] : (EXPECTED_ZONE_IDS ?? "").split(",");
    if (expectedZones.some(z => !hex.test(z)) || new Set(expectedZones).size !== expectedZones.length)
      throw Error("HOLD");

    const root = "https://api.cloudflare.com/client/v4";
    const acct = "/accounts/" + account;
    const workers = acct + "/workers/workers";
    const script = acct + "/workers/scripts/" + NAME;
    const deployments = script + "/deployments";
    const call = async (p, body) => {
      if (body !== undefined) writes = true;
      const response = await request(root + p, {
        method: body === undefined ? "GET" : "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        redirect: "error", signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) stage += "_ACCESS_DENIED";
        throw Error("HOLD");
      }
      const json = await response.json();
      if (json?.success !== true || !zero(json.errors) || !Object.hasOwn(json, "result")) throw Error("HOLD");
      return json;
    };
    const get = async p => (await call(p)).result;
    const list = async (p, params = "") => {
      const out = [];
      for (let page = 1; page <= 100; page++) {
        const { result, result_info: info } = await call(p + "?" + params + "page=" + page + "&per_page=100");
        if (!Array.isArray(result)) throw Error("HOLD");
        out.push(...result);
        if (info !== undefined) {
          if (!plain(info) || info.page !== page || info.count !== result.length ||
              !Number.isInteger(info.total_count) || info.total_count < out.length) throw Error("HOLD");
          if (out.length === info.total_count) return out;
          if (!result.length) throw Error("HOLD");
        } else if (!result.length) return out;
      }
      throw Error("HOLD");
    };

    const inventory = async () => {
      stage = "ACCOUNT_SUBDOMAIN";
      if ((await get(acct + "/workers/subdomain"))?.subdomain !== SUBDOMAIN) throw Error("HOLD");
      stage = "ZONE_READ";
      const zones = await list("/zones", "account.id=" + account + "&");
      const visited = new Set();
      for (const zone of zones) {
        if (!hex.test(zone?.id ?? "") || zone.account?.id !== account || visited.has(zone.id)) throw Error("HOLD");
        visited.add(zone.id);
        stage = "WORKERS_ROUTES_READ";
        // The routes API is zonal and returns its complete array (no pagination inputs).
        const routes = await get("/zones/" + zone.id + "/workers/routes");
        if (!Array.isArray(routes) || routes.some(r => !plain(r) ||
            !(r.script === null || r.script === undefined || typeof r.script === "string") ||
            r.script === NAME)) throw Error("HOLD");
        stage = "ZONE_READ";
      }
      if (visited.size !== expectedZones.length || expectedZones.some(id => !visited.has(id))) throw Error("HOLD");
      stage = "WORKER_DOMAINS_READ";
      const domains = await list(acct + "/workers/domains");
      if (domains.some(d => typeof d?.service !== "string" || d.service === NAME)) throw Error("HOLD");
    };

    let workerId;
    let versionId;
    const versions = () => workers + "/" + workerId + "/versions";
    const readWorker = () => get(workers + "/" + NAME);
    reconcile = async () => {
      const observed = await readWorker();
      if (observed?.name !== NAME || !hex.test(observed.id ?? "") ||
          (workerId !== undefined && workerId !== observed.id)) return;
      await Promise.allSettled([get(workers + "/" + observed.id + "/versions"), get(deployments)]);
    };
    const closed = result => plain(result) && result.name === NAME && hex.test(result.id ?? "") &&
      result.subdomain?.url === ORIGIN && result.subdomain?.enabled === false &&
      result.subdomain?.previews_enabled === false && zero(result.references?.domains);
    const verifyClosed = async () => {
      const byName = await readWorker(), byId = await get(workers + "/" + workerId);
      if (!closed(byName) || !closed(byId) || byName.id !== workerId || byId.id !== workerId ||
          byName.deployed_on !== byId.deployed_on) throw Error("HOLD");
      return byId;
    };
    const noDeployment = async () => {
      if (!zero((await get(deployments))?.deployments)) throw Error("HOLD");
    };
    const verifyVersion = async () => {
      const version = await get(versions() + "/" + versionId + "?include=modules");
      const module = version?.modules?.[0];
      if (version?.id !== versionId || version?.main_module !== MODULE ||
          version?.annotations?.["workers/tag"] !== TAG || !zero(version.bindings ?? (plain(version.env) ? Object.keys(version.env) : undefined)) ||
          (version.env !== undefined && (!plain(version.env) || Object.keys(version.env).length !== 0)) ||
          version?.assets != null || version?.modules?.length !== 1 ||
          module?.name !== MODULE || module?.content_type !== "application/javascript+module" ||
          module?.content_base64 !== BASE64) throw Error("HOLD");
    };

    await inventory();
    stage = "WORKER_ABSENCE";
    const workersFound = await list(workers);
    if (workersFound.some(w => typeof w?.name !== "string" || w.name === NAME)) throw Error("HOLD");

    if (mode === "verify-only") {
      report("CLOSED_WORKER_INITIALIZER mode=verify-only result=passed");
      return true;
    }
    stage = "CREATE_CLOSED_WORKER";
    const created = (await call(workers, { name: NAME, subdomain: { enabled: false, previews_enabled: false } })).result;
    if (!closed(created) || created.deployed_on !== null) throw Error("HOLD");
    workerId = created.id;

    await inventory();
    stage = "CHECK_EMPTY_WORKER";
    if ((await verifyClosed()).deployed_on !== null || !zero(await list(versions()))) throw Error("HOLD");
    await noDeployment();

    stage = "UPLOAD_UNBOUND_VERSION";
    const added = (await call(versions() + "?deploy=false", {
      compatibility_date: "2026-09-09", main_module: MODULE,
      annotations: { "workers/tag": TAG }, bindings: [],
      modules: [{ name: MODULE, content_type: "application/javascript+module", content_base64: BASE64 }],
    })).result;
    if (!uuid.test(added?.id ?? "")) throw Error("HOLD");
    versionId = added.id;

    await inventory();
    stage = "VERIFY_UNBOUND_VERSION";
    if ((await verifyClosed()).deployed_on !== null) throw Error("HOLD");
    await noDeployment();
    await verifyVersion();
    const listed = await list(versions());
    if (listed.length !== 1 || listed[0]?.id !== versionId) throw Error("HOLD");

    stage = "DEPLOY_CLOSED_VERSION";
    const deployed = (await call(deployments, {
      strategy: "percentage", versions: [{ version_id: versionId, percentage: 100 }],
    })).result;
    if (!uuid.test(deployed?.id ?? "")) throw Error("HOLD");

    await inventory();
    stage = "VERIFY_CLOSED_DEPLOYMENT";
    const checked = await verifyClosed();
    if (typeof checked.deployed_on !== "string" || !Number.isFinite(Date.parse(checked.deployed_on))) throw Error("HOLD");
    await verifyVersion();
    const current = (await get(deployments))?.deployments;
    if (!Array.isArray(current) || current.length !== 1 || current[0]?.id !== deployed.id ||
        current[0]?.versions?.length !== 1 || current[0].versions[0]?.version_id !== versionId ||
        current[0].versions[0]?.percentage !== 100) throw Error("HOLD");

    report("CLOSED_WORKER_INITIALIZER result=passed");
    return true;
  } catch {
    const failed = stage;
    if (writes && reconcile) {
      try { await reconcile(); } catch { /* Ambiguous state remains HOLD. */ }
    }
    report("CLOSED_WORKER_INITIALIZER stage=" + failed + " result=hold action=no-retry");
    return false;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!(await initializeClosedWorker())) process.exitCode = 1;
}
