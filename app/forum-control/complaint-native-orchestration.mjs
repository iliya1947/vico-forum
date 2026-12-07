// Dormant factory only; never mounted/imported by the default Worker here.
// All authorization, provider bindings, drivers and budgets are injected from
// reviewed native composition. Nothing is discovered from HTTP body/env.
import { createComplaintInvocationScope } from "./complaint-invocation-scope.mjs";
import { createForumComplaintHttpOrchestrator } from "./complaint-http-orchestrator.mjs";
import { createComplaintOrchestratorLedger } from "./complaint-orchestrator-ledger.mjs";
import { createForumControlReadReceiptPermit } from "../../db/forum-control-read-receipt-permit.mjs";
import { createForumControlReadLedger, ForumControlLedgerRejected } from "../../db/forum-control-read-ledger.mjs";
import { createForumControlReadDelivery } from "../../db/forum-control-read-delivery.mjs";
import { createComplaintReleaseDependencies } from "../../db/forum-control-complaint-release-dependencies.mjs";

const routes = new Set(["request", "status", "webhook"]);
const sameScope = (a, b) => b?.grantId === a.grantId && b.userId === a.userId && b.sessionId === a.sessionId;
const hasMethods = (object, names) => object && names.every(name => typeof object[name] === "function");
const denied = () => { throw new ForumControlLedgerRejected("denied"); };
const blank = status => new Response(null, { status, headers: {
  "cache-control": "private, no-store", "referrer-policy": "no-referrer",
} });

/**
 * admitNativeBearer is the configured native introspection+DB admission;
 * webhookDiscovery is the exact proof-first opaque scope discovery lane.
 * createNativeHost must build a fresh scope-pinned native ledger host with
 * the pinned pure task planner. loadNativeGrant is the reviewed native
 * persisted grant query, not introspection/model input. executeNativePlanner
 * takes (wire, {scope, grant, readArtifact}) and may only build the bounded
 * read/inspection/preparation result. It is not handed SQL or a DB connection.
 * The callback must use the supplied full native grant, the native complaint
 * readers, and the same exact static, nonmutating pinned schemas as validate.
 * App preflight functions return one-shot senders with their native budgets.
 * This factory configures no OAuth client, secret, ACL, App or actual mount.
 */
export function createUnMountedComplaintNativeOrchestration({
  enabled = false, origin, reserveIngress, admitNativeBearer, webhookDiscovery, proof, validate,
  createNativeHost, loadNativeGrant, executeNativePlanner, prepareRequestPublication, prepareReceiptPublication,
  inputTimeoutMs = 3000,
} = {}) {
  if (enabled === false) return createForumComplaintHttpOrchestrator();
  if (enabled !== true || typeof origin !== "string" ||
      [reserveIngress, admitNativeBearer, validate, createNativeHost, loadNativeGrant, executeNativePlanner,
        prepareRequestPublication, prepareReceiptPublication].some(fn => typeof fn !== "function") ||
      !hasMethods(webhookDiscovery, ["discover"]) ||
      !hasMethods(proof, ["fromRequestWebhook", "forReceiptReadback", "verifyPublication"]))
    throw new TypeError("Incomplete native Complaint HTTP composition");
  const pinnedOrigin = new URL(origin);
  if (pinnedOrigin.protocol !== "https:" || pinnedOrigin.origin !== origin ||
      !Number.isSafeInteger(inputTimeoutMs) || inputTimeoutMs < 1 || inputTimeoutMs > 8000)
    throw new TypeError("Invalid native Complaint HTTP binding");

  return async function handle(route, request) {
    if (!routes.has(route) || !(request instanceof Request) ||
        request.url !== origin + "/api/forum-control/" + route) return blank(404);
    if (request.method !== "POST") return blank(405);
    let activeNative = false, bound = null, closed = false;
    function outside() {
      return !closed && !activeNative && (!bound || bound.host.assertOutsideTransaction() === true);
    }
    const guardTransact = transact => async work => {
      if (!outside()) return denied();
      activeNative = true;
      try { return await transact(work); }
      finally { activeNative = false; }
    };
    const verifyPublication = async (tuple, evidence) =>
      outside() && await proof.verifyPublication(tuple, evidence) === true;
    const onceOutside = preflight => async envelope => {
      if (!outside()) return denied();
      const send = await preflight(envelope);
      if (typeof send !== "function") return null;
      let spent = false;
      return async () => {
        if (spent || !outside()) return denied();
        spent = true;
        return send();
      };
    };
    function current(scope) {
      if (!bound || closed || !sameScope(bound.scope, scope)) return denied();
      return bound;
    }

    const invocation = createComplaintInvocationScope({
      route, request, reserveIngress, admitNativeBearer, createClaimLedger: createForumControlReadLedger,
      verifyPublication, validate, assertOutsideTransaction: outside,
      async discoverWebhook(publication, evidence) {
        if (!outside()) return null;
        // Discovery's native implementation authenticates proof before its
        // own read transaction; no other per-request host is available yet.
        const found = await webhookDiscovery.discover(publication, evidence);
        if (!found || !outside()) return null;
        return Object.freeze({ scope: found.scope, publication: found.publication, evidence: found.evidence,
          transact: guardTransact(found.transact.bind(found)), lockForClaim: found.lockForClaim.bind(found) });
      },
      createOrdinaryHost(scope) {
        if (bound || !outside()) return denied();
        const host = createNativeHost(scope);
        if (!hasMethods(host, ["transact", "lockGrant", "assertOwningRelease", "assertOutsideTransaction",
          "authorizeProjection", "reprojectCurrent"])) return denied();
        const transact = guardTransact(host.transact.bind(host)), lockGrant = host.lockGrant.bind(host);
        const proofForRelease = {
          verifyPublication, forReceiptReadback: proof.forReceiptReadback.bind(proof),
        };
        // A raw ordinary ledger is never allowed to release projections.
        const ordinary = createForumControlReadLedger({
          transact, lockGrant, verifyPublication, validate, authorizeProjection: () => false,
        });
        const delivery = createForumControlReadDelivery({
          transact, lockGrant, verifyPublication, prepareRequestPublication: onceOutside(prepareRequestPublication),
        });
        const taskDependencies = createComplaintReleaseDependencies({
          transact, lockGrant, verifyPublication, evidenceFor: proofForRelease.forReceiptReadback, validate,
          assertOwningRelease: host.assertOwningRelease.bind(host), assertOutsideTransaction: outside,
          reprojectCurrent: host.reprojectCurrent.bind(host),
        });
        const withVerifiedRelease = createComplaintOrchestratorLedger({
          ledger: invocation.ledger,
          releaseOptions: { transact, lockGrant, validate, publicationBridge: proofForRelease, taskDependencies,
            authorizeDirect: host.authorizeProjection.bind(host), assertOutsideTransaction: outside },
        });
        const permit = createForumControlReadReceiptPermit({ transact, lockGrant, ledger: withVerifiedRelease });
        bound = Object.freeze({ scope, host, transact, lockGrant, permit });
        return Object.freeze({ ledger: ordinary, postOnce: delivery.postOnce });
      },
    });

    try {
      const ledger = Object.freeze(Object.fromEntries([
        "register", "claimVerifiedRequest", "finish", "recordVerifiedReceipt", "locate", "readVerified",
      ].map(name => [name, (scope, ...args) => current(scope).permit.ledger[name](scope, ...args)])));
      const handler = createForumComplaintHttpOrchestrator({
        enabled: true, origin, inputTimeoutMs, ledger, validate,
        reserveIngress: invocation.reserveIngress, admitBearer: invocation.admitBearer, delivery: invocation.delivery,
        proof: Object.freeze({
          async fromRequestWebhook(raw) { return outside() ? proof.fromRequestWebhook(raw) : null; },
          forReceiptReadback: proof.forReceiptReadback.bind(proof),
        }),
        permitReceiptPreflight: (scope, claim) => current(scope).permit.permitReceiptPreflight(scope, claim),
        permitReceiptPost: (scope, claim) => current(scope).permit.permitReceiptPost(scope, claim),
        prepareReceiptPublication: onceOutside(prepareReceiptPublication),
        async executePlanner(wire, { scope, readArtifact }) {
          if (route !== "webhook" || !outside() || typeof readArtifact !== "function") return denied();
          const fixed = current(scope);
          const grant = await fixed.transact(async db => {
            if (!sameScope(fixed.scope, await fixed.lockGrant(db, fixed.scope))) return denied();
            const row = await loadNativeGrant(db, fixed.scope.grantId, true);
            if (!row || row.id !== fixed.scope.grantId || row.userId !== fixed.scope.userId ||
                row.sessionId !== fixed.scope.sessionId || row.revokedAt !== null) return denied();
            return Object.freeze(structuredClone(row));
          });
          if (!outside() || current(scope) !== fixed) return denied();
          return executeNativePlanner(wire, Object.freeze({
            scope: fixed.scope, grant,
            async readArtifact(id) {
              if (!outside() || current(scope) !== fixed) return denied();
              return readArtifact(id);
            },
          }));
        },
      });
      return await handler(route, request);
    } catch {
      return blank(503);
    } finally {
      invocation.close();
      closed = true;
      bound = null;
    }
  };
}
