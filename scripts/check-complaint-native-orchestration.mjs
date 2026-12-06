import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { createUnMountedComplaintNativeOrchestration } from "../app/forum-control/complaint-native-orchestration.mjs";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

// Test-only orchestration. Never install this as a Worker handler. Native
// bearer introspection, persistence, private App/webhook proof, least privilege,
// production scheduling, and real projection rechecks remain Stage 6 work.
const [privateRoot, boundaryFile, plannerFile, nativeFile, ledgerFile,
  deliveryFile, bridgeFile, domainFile, ajvFile, tsFile, directFile] = process.argv.slice(2);
if (!directFile || process.argv.length !== 13) throw new Error(
  "Usage: node check-complaint-native-orchestration.mjs PRIVATE_ROOT WORKER_TS PLANNER_MJS " +
  "NATIVE_TS LEDGER_MJS DELIVERY_MJS PROOF_BRIDGE_MJS DOMAIN_TS AJV_ENTRY TYPESCRIPT_ENTRY DIRECT_AUTH_TS");
const asModule = path => import(pathToFileURL(path).href);
const [{ createReadMcpHttpHandler }, { complaintsFirstReadProfile }, { listToolsForScopes },
  { createSingleComplaintPlanning, PlanningError }, { createForumControlReadLedger, ForumControlLedgerRejected },
  { createForumControlReadDelivery, readDeliveryReady, readDeliveryUncertain },
  { createForumControlPublicationBridge }, { default: Ajv }] = await Promise.all([
  asModule(privateRoot + "/src/mcp/read-http.mjs"), asModule(privateRoot + "/src/mcp/read-profile.mjs"),
  asModule(privateRoot + "/src/catalog/list-tools.mjs"), asModule(plannerFile), asModule(ledgerFile),
  asModule(deliveryFile), asModule(bridgeFile), asModule(ajvFile),
]);
const typescript = createRequire(import.meta.url)(tsFile);
function loadTypescript(file, dependencies = {}) {
  const js = typescript.transpileModule(readFileSync(file, "utf8"), { compilerOptions: {
    module: typescript.ModuleKind.CommonJS, target: typescript.ScriptTarget.ES2022,
  } }).outputText;
  const module = { exports: {} };
  function require(name) {
    assert.ok(Object.hasOwn(dependencies, name), "Unexpected injected dependency: " + name);
    return dependencies[name];
  }
  new Function("require", "module", "exports", js)(require, module, module.exports);
  return module.exports;
}
const { dispatchForumControl } = loadTypescript(boundaryFile);
const domain = loadTypescript(domainFile);
const schema = new Map(listToolsForScopes(["forum.control.read"]).map(tool => [tool.name, tool]));
const ajv = new Ajv({ schemaId: "auto", verbose: false });
const validate = (direction, name, value) => ajv.validate(schema.get(name)[direction + "Schema"], value);
const plan = createSingleComplaintPlanning(validate);

class AdmissionDenied extends Error {}
const owner = Object.freeze({ id: "grant-owner", userId: "owner", sessionId: "original-session", revokedAt: null });
const other = Object.freeze({ id: "grant-other", userId: "owner", sessionId: "second-session", revokedAt: null });
const scope = grant => ({ grantId: grant.id, userId: grant.userId, sessionId: grant.sessionId });
const sameScope = (a, b) => a.grantId === b.grantId && a.userId === b.userId && a.sessionId === b.sessionId;
const grants = new Map([owner, other].map(g => [g.id, g]));
let revoked = false, canReadCurrentProjection = true, nativeReads = 0, baselineReads = 0, caseVersion = 3;
const queuePage = () => ({ page:0, total:1, hasMore:false, cases:[{ id:"case", kind:"post", version:caseVersion,
  state:"open",topicTitle:"Synthetic topic",topicLocale:"en",sourceLocale:"en",excerpt:"Synthetic report",privateField:"not-for-model" }] });
const locale = class { find() { return { locale: { direction: "ltr" } }; } };
const native = loadTypescript(nativeFile, {
  "../../db/hyperdrive-authorization": { createHyperdriveAuthorization() { return "native-auth"; } },
  "../../db/user-measure-admin-forum": { withForumAdministrativeRestrictions(auth) {
    assert.equal(auth, "native-auth"); return "restricted";
  } },
  "../../db/hyperdrive-complaint-queue": { createHyperdriveComplaintQueue(_, auth) {
    assert.equal(auth, "restricted");
    return { async readQueue(user, page) {
      assert.equal(user, owner.userId); assert.equal(page, 0);
      nativeReads++;
      return queuePage();
    }};
  }},
  "../../db/hyperdrive-complaint-review": { createHyperdriveComplaintReview() { assert.fail("No review in this chain"); } },
  "../../db/complaints-domain": domain,
  "../../db/authorization-repository": { async effectivePermission(_, user, permission) {
    return !revoked && user === owner.userId && permission === "forum.complaint.review";
  } },
  "../../db/postgres-deadlines": { createWebClient() { assert.fail("No native network"); }, bestEffortDiscardClient() {} },
  "../localization/registry": { InMemoryLocaleRegistry: locale },
  "./delegation-admission.server": { ForumControlDenied: AdmissionDenied,
    async requireLiveForumControlGrant(_, _config, grant, required) {
      if (revoked || !grants.has(grant.id) || required !== "forum.control.read") throw new AdmissionDenied();
    } },
  "./delegation-store.server": {
    async loadForumControlGrant(_, id) { return grants.get(id) ?? null; },
    async requireRegisteredClientResource() { if (revoked) throw new AdmissionDenied(); },
  },
  "./oauth-read-scope": { forumControlReadScope: "forum.control.read" },
});
const reader = native.createNativeComplaintPlanningReaders({
  // The injected client accepts only this sentinel; never uses it as a URL.
  connectionString: "synthetic-only", binding: { ownerUserId: owner.userId },
  fault: (status, code) => new PlanningError(status, code),
  clientFactory(value) {
    assert.equal(value, "synthetic-only");
    let inSnapshot = false;
    return {
      async connect() {},
      async query(query, params) {
        if (query === "begin transaction isolation level repeatable read read only") {
          assert.equal(inSnapshot, false); inSnapshot = true; return { rows: [] };
        }
        if (query === "commit" || query === "rollback") {
          assert.equal(inSnapshot, true); inSnapshot = false; return { rows: [] };
        }
        assert.match(query, /^select c\.id/u);
        assert.equal(inSnapshot, true);
        assert.deepEqual(params, ["case"]);
        baselineReads++;
        return { rows: [{ id: "case", version: caseVersion, state: "open", target_id: "private-target-id",
          initial_decision_id: null, priority_override: null, has_appeals: false, recipient_count: 2,
          reasons: ["spam"] }] };
      },
    };
  },
});

let activeTransaction = false, currentScope, commentSequence = 100, claimSequence = 0;
let webhookScopeReads = 0, postAttempts = 0, preflightAttempts = 0, loseNextPostAck = false;
const rows = new Map(), requestEvents = new Map(), receipts = new Map(), trustedWebhooks = new WeakMap();
const answer = (...resultRows) => ({ rows: resultRows });
const view = row => ({ ...structuredClone(row), request_expires:"140.000000",
  artifact_expires:row.artifact_id ? "200.000000" : null, request_live:true,
  artifact_live:row.artifact_id ? true : null, request_expired:false, artifact_expired:row.artifact_id ? false : null });
const db = {
  async query(sql, params) {
    assert.ok(activeTransaction, "Ledger requires its own transaction");
    if (sql === "show transaction_isolation") return answer({transaction_isolation:"repeatable read"});
    if (sql.startsWith("select c.id")) {
      assert.ok(currentScope && sameScope(currentScope,scope(owner)));
      assert.deepEqual(params,["case"]);
      baselineReads++;
      return answer({ id:"case", version:caseVersion, state:"open", target_id:"private-target-id",
        initial_decision_id:null, priority_override:null,has_appeals:false,recipient_count:2,reasons:["spam"] });
    }
    const eligible = (row, allowed, state) => row && allowed.includes(row.tool) &&
      row.outcome_code === state && !row.accepted_at && !row.claim_stamp && !row.finished_at &&
      !row.request_comment_id && !row.receipt_comment_id && !row.outcome;
    if (sql.startsWith('select grant_id as "grantId"')) {
      assert.equal(currentScope, undefined, "Discovery must not acquire a row before native grant locks");
      assert.match(sql, /where id=\$1 and request_ref=\$2 and outcome_code=\$3/u);
      assert.ok(sql.includes("expires_at>clock_timestamp()"));
      const [requestId, ref, state, allowed] = params, row = rows.get(requestId);
      webhookScopeReads++;
      if (!eligible(row, allowed, state) || row.request_ref !== ref) return answer();
      return answer(structuredClone(row.scope));
    }
    assert.ok(currentScope, "Ledger requires current scope in its transaction");
    const [grantId, userId, sessionId, id, ...rest] = params;
    assert.ok(sameScope(currentScope, { grantId, userId, sessionId }));
    assert.match(sql, /grant_id(?:[=,]| )/u);
    assert.match(sql, /owner_id(?:[=,]| )/u);
    assert.match(sql, /session_id(?:[=,]| )/u);
    const row = sql.includes("and artifact_id=$4")
      ? [...rows.values()].find(entry => entry.artifact_id === id && sameScope(entry.scope, currentScope))
      : rows.get(id);
    if (sql.startsWith("insert")) {
      if (!row) rows.set(id, { scope: currentScope, id, request_ref: rest[0], receipt_ref: rest[1],
        digest: rest[2], tool: rest[3], input: JSON.parse(rest[4]), accepted_at: null,
        claim_stamp: null, finished_at: null, request_comment_id: null, receipt_comment_id: null,
        outcome: null, outcome_code: rest[5], result: null, artifact_id: null, artifact: null });
      return answer();
    }
    if (!row || !sameScope(row.scope, currentScope)) return answer();
    if (sql.startsWith("select artifact,result")) {
      assert(sql.includes("artifact_expires_at>clock_timestamp()") && sql.includes("receipt_comment_id is not null"));
      return rest[0]===row.artifact_id && row.tool==="inspect_decide_complaint" && row.receipt_comment_id
        ? answer({artifact:structuredClone(row.artifact),result:structuredClone(row.result)}) : answer();
    }
    if (sql.includes("tool=any")) {
      assert.ok(sql.includes("started_at is null") && sql.includes("expires_at>clock_timestamp()"));
      const reserve = sql.startsWith("update forum_control_request set outcome_code=$9");
      const pinnedReceipt = sql.includes("receipt_ref=$6");
      const [ref, receiptOrState, stateOrAllowed, allowed, next] = rest;
      if (!eligible(row, pinnedReceipt ? allowed : stateOrAllowed, pinnedReceipt ? stateOrAllowed : receiptOrState) ||
          row.request_ref !== ref || (pinnedReceipt && row.receipt_ref !== receiptOrState)) return answer();
      if (reserve) {
        assert.equal(row.outcome_code, readDeliveryReady);
        assert.equal(next, readDeliveryUncertain);
        row.outcome_code = next;
      } else assert.ok(sql.startsWith("select id"));
      return answer({ id });
    }
    if (sql.startsWith("\nwith locked as materialized")) {
      assert.match(sql, /for update\s*\)\s*select id from locked\s*where expires_at>clock_timestamp\(\)/u);
      const [requestRef, receiptRef, digest, stamp, requestCommentId, resultStatus,
        code, resultJson, artifactJson, artifactId] = rest;
      return row.request_ref === requestRef && row.receipt_ref === receiptRef && row.digest === digest &&
        row.claim_stamp === stamp && row.request_comment_id === requestCommentId && row.receipt_comment_id === null &&
        row.accepted_at && row.finished_at && row.outcome === resultStatus && row.outcome_code === code &&
        row.artifact_id === artifactId && isDeepStrictEqual(row.result, JSON.parse(resultJson)) &&
        isDeepStrictEqual(row.artifact, JSON.parse(artifactJson)) ? answer({ id }) : answer();
    }
    if (sql.startsWith("select")) return answer(view(row));
    if (sql.includes("set accepted_at")) {
      assert.ok(sql.includes("outcome_code=$6"));
      if (row.accepted_at !== null || row.outcome_code !== rest[1]) return answer();
      row.accepted_at = true; row.claim_stamp = "claimed-" + ++claimSequence; row.request_comment_id = rest[0];
      return answer({ claim_stamp: row.claim_stamp });
    }
    if (sql.includes("set finished_at")) {
      if (row.claim_stamp !== rest[0] || row.finished_at !== null) return answer();
      Object.assign(row, { finished_at: true, outcome: rest[1], outcome_code: rest[2],
        result: JSON.parse(rest[3]), artifact_id: rest[4], artifact: JSON.parse(rest[5]) });
      return answer({ id });
    }
    if (sql.includes("set receipt_comment_id")) {
      if (!row.finished_at || row.receipt_comment_id !== null) return answer();
      row.receipt_comment_id = rest[0]; return answer({ id });
    }
    assert.fail("Unexpected ledger SQL");
  },
};
const proof = createForumControlPublicationBridge({
  async verifyRequestWebhook(request) {
    assert.equal(activeTransaction, false);
    // Exact same Request instance is trusted only in this local harness.
    // This is not real signing, App installation or repository verification.
    return trustedWebhooks.get(request) ?? null;
  },
  async verifyComment(id, envelope) {
    assert.equal(activeTransaction, false, "An external readback may not hold domain locks");
    const observed = receipts.get(id);
    if (observed === undefined) return false;
    return Object.keys(envelope).every(k => envelope[k] === observed[k]);
  },
});
const ledgerDeps = {
  async transact(work) {
    assert.equal(activeTransaction, false);
    activeTransaction = true;
    const before = structuredClone(rows);
    try { return await work(db); }
    catch (error) {
      rows.clear(); for (const [key, value] of before) rows.set(key, value);
      throw error;
    } finally { activeTransaction = false; currentScope = undefined; }
  },
  async lockGrant(_, expected) {
    if (revoked || !grants.has(expected.grantId) || !sameScope(expected, scope(grants.get(expected.grantId)))) return null;
    currentScope = structuredClone(expected);
    return currentScope;
  },
  verifyPublication: proof.verifyPublication,
  validate,
  async authorizeProjection(_, identity, snapshot) {
    assert.ok(activeTransaction && sameScope(currentScope, identity));
    assert.equal(snapshot.result.requestId, snapshot.request.requestId);
    // Fixture substitutes a current native projection decision. A real
    // implementation must re-query exact read fields under the same DB lock
    // and compare the immutable result, not accept a Boolean from the caller.
    return canReadCurrentProjection && !revoked;
  },
};
async function prepareRequestPublication(envelope) {
    assert.equal(activeTransaction, false);
    assert.deepEqual(Object.keys(envelope).sort(), ["kind", "ref", "requestId", "version"]);
    assert.equal(envelope.version, 1); assert.equal(envelope.kind, "request");
    preflightAttempts++;
    return async () => {
      assert.equal(activeTransaction, false, "No request POST before the reservation has committed");
      assert.equal(rows.get(envelope.requestId)?.outcome_code, readDeliveryUncertain);
      postAttempts++;
      assert.equal(requestEvents.has(envelope.requestId), false, "Request POST must never repeat");
      const event = { deliveryId: randomUUID(), commentId: String(++commentSequence), envelope };
      requestEvents.set(envelope.requestId, event);
      if (loseNextPostAck) {
        loseNextPostAck = false;
        throw new Error("Synthetic POST accepted by App transport but acknowledgment lost");
      }
      return { status: 201, commentId: event.commentId }; // transport acknowledgment is not proof
    };
}
const fixtureDiscoveryLedger = createForumControlReadDelivery({ ...ledgerDeps, prepareRequestPublication });
const origin = "https://forum.example.invalid";
const endpoint = "https://mcp.example.invalid/mcp";
const statusPending = requestId => ({ requestId, transport: "pending", status: "pending", code: "delivery-pending" });
const statusUnavailable = requestId => ({ requestId, transport: "unavailable", status: "unavailable",
  code: "receipt-unavailable" });
const freshBearer = request => {
  if (revoked) return null;
  if (request.headers.get("authorization") === "Bearer fixture-native-owner") return owner;
  if (request.headers.get("authorization") === "Bearer fixture-native-other") return other;
  return null;
};
let loseNextReceiptAck = false, revokeDuringReceiptPreflight = false, receiptAttempts = 0;
const { createNativeComplaintTaskReprojector } = loadTypescript(
  new URL("../app/forum-control/complaint-task-reprojection.server.ts",import.meta.url), {
    "./complaint-native-read.server":native, "../authorization/owner":{ isBoundOwner(a,b){return a===owner.userId && b===owner.userId;} },
  });
const guardLife = { assertConnection(connection){assert.equal(connection,db);}, ownsCurrentWork(){return activeTransaction;} };
const reproject = createNativeComplaintTaskReprojector({client:db,lifecycle:guardLife,ownerUserId:owner.userId,planner:plan});
const { createComplaintReleaseAuthorization } = loadTypescript(directFile, {
  "drizzle-orm/node-postgres": { drizzle(client) { assert.equal(client,db); return db; } },
  "../../db/authorization-repository": { async effectivePermission(connection,actor,permission,boundOwner) {
    assert.equal(connection,db); assert.equal(actor,owner.userId); assert.equal(boundOwner,owner.userId);
    return !revoked && canReadCurrentProjection && permission==="forum.complaint.review";
  } },
  "../../db/complaints-domain": domain,
  "../../db/complaint-queue-read": { async readComplaintQueue(connection,actor,pg) {
    assert.equal(connection,db); assert.equal(actor,owner.userId); assert.equal(pg,0); return queuePage();
  }},
  "../../db/complaint-review-read": {},
  "../localization/registry": {InMemoryLocaleRegistry:locale},
  "./delegation-admission.server": { async requireLockedForumControlGrant(connection,lifecycle,binding,id,original,load,required) {
    assert.equal(connection,db);assert(lifecycle.ownsCurrentWork()); assert.equal(binding.ownerUserId,owner.userId);
    assert.equal(required,"forum.control.read");
    if (revoked || id!==currentScope.grantId || original.userId!==currentScope.userId || original.sessionId!==currentScope.sessionId)
      throw new AdmissionDenied();
    assert.equal((await load(connection,id)).id,id);
  }},
  "./delegation-store.server": { async loadForumControlGrant(connection,id,lock) {
    assert.equal(connection,db);assert.equal(lock,true);return grants.get(id);
  },async requireRegisteredClientResource(connection,_binding,lock) {
    assert.equal(connection,db);assert.equal(lock,true);
  }},
  "./oauth-read-scope": {forumControlReadScope:"forum.control.read"},
  "./complaint-native-read.server": native,
});
const direct = createComplaintReleaseAuthorization({client:db,lifecycle:guardLife,binding:{ownerUserId:owner.userId}});
let ordinaryHosts = 0, ordinaryTransactions = 0, discoveredTransactions = 0, budgetLimit = false, admissionCalls = 0;
const site = createUnMountedComplaintNativeOrchestration({
  enabled: true, origin, proof, validate, prepareRequestPublication,
  reserveIngress() { assert.equal(activeTransaction,false); return !budgetLimit; }, // real budget not installed
  admitNativeBearer(request) {
    assert.equal(activeTransaction,false); admissionCalls++;
    const grant = freshBearer(request);
    return grant ? scope(grant) : null;
  },
  webhookDiscovery: { async discover(publication,evidence) {
    assert.equal(activeTransaction,false);
    // Test substitute for proven native proof-first discovery. Its real
    // implementation is independently tested, not replaced at runtime.
    const found = await fixtureDiscoveryLedger.resolveVerifiedWebhookScope(publication,evidence);
    if (!found) return null;
    let used=false;
    return Object.freeze({scope:found,publication,evidence,
      transact(work) { discoveredTransactions++; return ledgerDeps.transact(work); },
      async lockForClaim(connection, expected) {
        if (used || !sameScope(found,expected)) return null;
        used=true; return ledgerDeps.lockGrant(connection,expected);
      },
    });
  }},
  createNativeHost(fixedScope) {
    ordinaryHosts++;
    return {
      transact(work) { ordinaryTransactions++; return ledgerDeps.transact(work); },
      async lockGrant(connection, expected) {
        assert(sameScope(fixedScope,expected));
        return ledgerDeps.lockGrant(connection,expected);
      },
      assertOutsideTransaction() { return !activeTransaction; },
      assertOwningRelease(connection,expected) {
        return connection===db && activeTransaction && sameScope(fixedScope,expected) &&
          sameScope(currentScope,expected);
      },
      authorizeProjection: direct,
      async reprojectCurrent(connection,expected,graph) {
        assert(sameScope(fixedScope,expected));
        return reproject(connection,expected,graph);
      },
    };
  },
  async loadNativeGrant(connection,id,lock) {
    assert.equal(connection,db); assert(activeTransaction && currentScope.grantId===id && lock===true);
    return grants.get(id) ?? null;
  },
  executeNativePlanner(admitted, { scope: identity, grant, readArtifact }) {
    assert.equal(activeTransaction,false);
    assert(Object.isFrozen(grant)); assert(sameScope(identity,scope(grant)));
    return plan(admitted, { ...reader(grant), artifact: readArtifact });
  },
  async prepareReceiptPublication(envelope) {
    assert.equal(activeTransaction, false);
    assert.equal(envelope.kind, "receipt");
    assert.equal(rows.get(envelope.requestId)?.finished_at, true);
    if (revokeDuringReceiptPreflight) { revokeDuringReceiptPreflight = false; revoked = true; }
    return async () => {
      assert.equal(activeTransaction, false);
      assert.ok(![...receipts.values()].some(x => x.requestId === envelope.requestId));
      receiptAttempts++;
      const commentId = String(++commentSequence);
      receipts.set(commentId, envelope);
      if (loseNextReceiptAck) {
        loseNextReceiptAck = false;
        throw new Error("Unknown receipt delivery");
      }
      return commentId;
    };
  },
});
const siteRequest = (route, input, headers = {}) => new Request(origin + "/api/forum-control/" + route, {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(input),
});
const fetchForum = request => dispatchForumControl(request, {}, site);
const mcp = createReadMcpHttpHandler({
  enabled: true, endpoint, forumOrigin: origin, readProfile: complaintsFirstReadProfile, fetchForum,
  authorize(request) {
    const raw = request.headers.get("authorization");
    if (raw !== "Bearer fixture-host-owner" && raw !== "Bearer fixture-host-other") return null;
    return { scopes: new Set(["forum.control.read"]),
      forumBearer: raw === "Bearer fixture-host-owner" ? "fixture-native-owner" : "fixture-native-other" };
  },
  validate: (spec, value) => ajv.validate(spec, value),
});
let id = 0;
async function rpc(method, params, actor = "owner") {
  const response = await mcp(new Request(endpoint, { method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer fixture-host-" + actor },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) }));
  assert.equal(response.status, 200);
  const output = await response.json();
  assert.equal(output.id, id);
  return output;
}
const tool = (name, args, actor) => rpc("tools/call", { name, arguments: args }, actor);
const bodyOf = result => result.result.structuredContent;
const status = (requestId, actor) => tool("read_request_status", { requestId }, actor).then(bodyOf);
async function executeWebhook(requestId, allowed = true) {
  const ev = requestEvents.get(requestId);
  assert.ok(ev);
  const request = siteRequest("webhook", ev);
  if (allowed) trustedWebhooks.set(request, ev);
  return fetchForum(request);
}
const base = siteRequest("request", {});
const disabled = createUnMountedComplaintNativeOrchestration();
assert.equal((await disabled("request",base)).status,404);
const defaultRoute = await dispatchForumControl(base, {});
assert.equal(defaultRoute.status, 404);
assert.equal(defaultRoute.headers.get("cache-control"), "private, no-store");
assert.equal((await fetchForum(siteRequest("request", {}))).status, 401);
budgetLimit=true;
const authBefore=admissionCalls, hostsBefore=ordinaryHosts;
const deniedByBudget=await fetchForum(siteRequest("request", {}, {authorization:"Bearer fixture-native-owner"}));
assert.equal(deniedByBudget.status,429);
assert.equal(admissionCalls,authBefore); assert.equal(ordinaryHosts,hostsBefore);
budgetLimit=false;
const available = await rpc("tools/list", {});
assert.deepEqual(available.result.tools.map(t => t.name), complaintsFirstReadProfile.toolNames);
assert.equal((await tool("decide_complaint", {})).error.code, -32602);
assert.equal(rows.size, 0);

// Exercise the real one-shot reservation with a positive external effect
// whose acknowledgment is lost. The same canonical wire request cannot
// emit another POST, and only raw authenticated webhook proof can claim it.
loseNextPostAck = true;
const list = bodyOf(await tool("list_complaint_cases", {}));
assert.equal(list.status, "pending"); assert.equal(nativeReads, 0);
assert.equal(postAttempts, 1); assert.equal(preflightAttempts, 1);
assert.equal(rows.get(list.requestId).outcome_code, readDeliveryUncertain);
const replay = await fetchForum(siteRequest("request", {
  version: 1, tool: "list_complaint_cases", requestId: list.requestId, arguments: {},
}, { authorization: "Bearer fixture-native-owner" }));
assert.equal(replay.status, 200);
assert.deepEqual(await replay.json(), list);
assert.equal(postAttempts, 1); assert.equal(preflightAttempts, 1);
assert.deepEqual(await status(list.requestId), statusPending(list.requestId));
assert.equal((await status(list.requestId, "other")).status, "unavailable");
const discoveryBeforeProof = webhookScopeReads;
const notProof = requestEvents.get(list.requestId);
assert.equal(await fixtureDiscoveryLedger.resolveVerifiedWebhookScope({
  requestId: list.requestId, ref: notProof.envelope.ref, commentId: notProof.commentId,
}, { status: 201, commentId: notProof.commentId }), null);
assert.equal((await executeWebhook(list.requestId, false)).status, 403);
assert.equal(webhookScopeReads, discoveryBeforeProof);
assert.equal(nativeReads, 0);
revoked = true;
assert.equal((await executeWebhook(list.requestId)).status, 202);
assert.equal(nativeReads, 0);
revoked = false;
assert.equal((await executeWebhook(list.requestId)).status, 202);
assert.equal(nativeReads, 1);
assert.equal((await executeWebhook(list.requestId)).status, 202);
assert.equal(nativeReads, 1);
assert.equal(receiptAttempts, 1);
const listPublication = { commentId: rows.get(list.requestId).receipt_comment_id };
let observed = await status(list.requestId);
assert.equal(observed.transport, "published");
assert.equal(observed.receipt.result.projection.cases[0].topicTitle, "Synthetic topic");
assert.ok(!JSON.stringify(observed).includes("not-for-model"));
const genuine = receipts.get(listPublication.commentId);
receipts.set(listPublication.commentId, { ...genuine, ref: randomUUID() });
assert.deepEqual(await status(list.requestId), statusUnavailable(list.requestId));
receipts.set(listPublication.commentId, genuine);
canReadCurrentProjection = false;
assert.deepEqual(await status(list.requestId), statusUnavailable(list.requestId));
canReadCurrentProjection = true;

const inspection = bodyOf(await tool("inspect_decide_complaint", { caseId: "case", reasoning: "Evidence", outcome: "confirmed" }));
assert.equal(inspection.status, "pending");
assert.equal((await executeWebhook(inspection.requestId)).status, 202);
observed = await status(inspection.requestId);
const inspectionId = observed.receipt.inspection.inspectionId;
assert.ok(!JSON.stringify(observed).includes("private-target-id"));
assert.ok(!Object.hasOwn(observed.receipt, "baseline"));

const prepare = bodyOf(await tool("prepare_task", { mode: "single", targets: [{ steps: [inspectionId] }] }));
assert.equal((await executeWebhook(prepare.requestId)).status, 202);
const prepared = (await status(prepare.requestId)).receipt.task;
assert.equal(prepared.mode, "single");
assert.equal(prepared.targets[0].steps[0].op, "decide_complaint");
assert(baselineReads >= 3, "Native inspection, preparation, and release reproject the pinned baseline");

const readTask = bodyOf(await tool("read_task_status", { taskId: prepared.taskId }));
assert.equal((await executeWebhook(readTask.requestId)).status, 202);
assert.deepEqual((await status(readTask.requestId)).receipt.task, prepared);
caseVersion++;
const changed = bodyOf(await tool("read_task_status", { taskId: prepared.taskId }));
assert.equal((await executeWebhook(changed.requestId)).status, 202);
const stale = await status(changed.requestId);
assert.equal(stale.receipt.status, "unavailable"); // Current artifact release is refused before planning can consume it.
assert.equal(Object.hasOwn(stale.receipt, "task"), false);
const uncertain = bodyOf(await tool("list_complaint_cases", {}));
loseNextReceiptAck = true;
const beforeReceipt = receiptAttempts;
assert.equal((await executeWebhook(uncertain.requestId)).status, 202);
assert.equal(receiptAttempts, beforeReceipt + 1);
assert.deepEqual(await status(uncertain.requestId), statusPending(uncertain.requestId));
assert.equal((await executeWebhook(uncertain.requestId)).status, 202);
assert.equal(receiptAttempts, beforeReceipt + 1);
const lostGrant = bodyOf(await tool("list_complaint_cases", {}));
revokeDuringReceiptPreflight = true;
const beforeLostGrant = receiptAttempts;
assert.equal((await executeWebhook(lostGrant.requestId)).status, 202);
assert.equal(revoked, true);
assert.equal(receiptAttempts, beforeLostGrant);
revoked = false;
assert.deepEqual(await status(lostGrant.requestId), statusPending(lostGrant.requestId));
assert.equal((await executeWebhook(lostGrant.requestId)).status, 202);
assert.equal(receiptAttempts, beforeLostGrant);
revoked = true;
assert.equal((await tool("read_request_status", { requestId: prepare.requestId })).result.isError, true);
assert(discoveredTransactions>0 && ordinaryTransactions>discoveredTransactions);
console.log("Exact unmounted native orchestration passed: per-invocation budget/bearer, isolated one-shot claim/receipt, native grant hydration, same-transaction prepared task proof and no resend after uncertain ACK; synthetic PG/App only.");
