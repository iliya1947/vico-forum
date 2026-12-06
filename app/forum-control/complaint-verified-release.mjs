// Dormant conversation-free receipt release composition, not a mounted route.
// It neither processes requests nor runs effects/commands. The caller must
// already authenticate a current native bearer and supply its exact scope;
// provider credentials, authentication and deployment do not belong here.
import { createForumControlReadLedger } from "../../db/forum-control-read-ledger.mjs";

const prepared = "prepare_task", status = "read_task_status", inspect = "inspect_decide_complaint";
const tools = new Set(["list_complaint_cases", "read_complaint_review", inspect, prepared, status]);
const record = value => value !== null && typeof value === "object" &&
  Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every(k => Object.hasOwn(value, k));
const identity = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const comment = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const sameScope = (a, b) => b?.grantId === a.grantId && b.userId === a.userId && b.sessionId === a.sessionId;

export class ComplaintVerifiedReleaseUnavailable extends Error {
  constructor() {
    super("Complaint receipt unavailable");
    this.name = "ComplaintVerifiedReleaseUnavailable";
  }
}
const unavailable = () => { throw new ComplaintVerifiedReleaseUnavailable(); };

/**
 * Trusted dependencies only. transact/lockGrant must be the exact native
 * Client/transaction/scope used by both authorizers, with strong isolation on
 * release. assertOutsideTransaction must fail closed if the calling async
 * context or that client already holds a native transaction.
 * publicationBridge does fresh native App readback. taskDependencies is the
 * same createComplaintReleaseDependencies instance used for discovery,
 * verification and authorization. authorizeDirect is the pinned native
 * direct release guard, not a policy or model callback.
 *
 * Usage: after fresh bearer verification + authorized opaque locate, call
 * readVerified(scope, located.publication, optionalArtifactId). Do not return
 * artifact mode to MCP: private artifacts are only for an admitted server
 * planner. This composition creates no Workflows, retries, writes or routes.
 */
export function createComplaintVerifiedRelease({ transact, lockGrant, validate,
  publicationBridge, taskDependencies, authorizeDirect, assertOutsideTransaction }) {
  if ([transact, lockGrant, validate, authorizeDirect, assertOutsideTransaction,
    publicationBridge?.verifyPublication, publicationBridge?.forReceiptReadback,
    taskDependencies?.discover, taskDependencies?.verifyOutsideTransaction, taskDependencies?.authorizeRelease]
    .some(value => typeof value !== "function")) throw new TypeError("Incomplete native Complaint release dependencies");

  return Object.freeze({
    async readVerified(expected, coordinates, artifactId = null) {
      if (!exact(expected, ["grantId", "userId", "sessionId"]) ||
          ![expected.grantId, expected.userId, expected.sessionId].every(identity) ||
          !exact(coordinates, ["requestId", "ref", "commentId"]) ||
          !uuid(coordinates.requestId) || !uuid(coordinates.ref) || !comment(coordinates.commentId) ||
          (artifactId !== null && !uuid(artifactId))) return unavailable();
      const scope = Object.freeze({ grantId: expected.grantId, userId: expected.userId, sessionId: expected.sessionId });
      const publication = Object.freeze({ requestId: coordinates.requestId, ref: coordinates.ref, commentId: coordinates.commentId });
      try {
        if (await assertOutsideTransaction() !== true) return unavailable();
        const discovered = await taskDependencies.discover(scope, publication, artifactId);
        if (await assertOutsideTransaction() !== true) return unavailable();
        const attestation = discovered === null ? null : await taskDependencies.verifyOutsideTransaction(discovered.plan);
        if ((discovered !== null && attestation === null) || await assertOutsideTransaction() !== true)
          return unavailable();

        let attempted = false, allowed = false;
        // One closure for a single immutable release attempt. The existing
        // ledger independently verifies the primary receipt before entering
        // the transaction. Do not share this authorizer across requests.
        const ledger = createForumControlReadLedger({
          transact, lockGrant, validate,
          async verifyPublication(tuple, evidence) {
            return await assertOutsideTransaction() === true &&
              await publicationBridge.verifyPublication(tuple, evidence) === true;
          },
          async authorizeProjection(db, lockedScope, snapshot) {
            if (attempted) return false;
            attempted = true;
            if (await assertOutsideTransaction() !== false || !sameScope(scope, lockedScope) ||
                !record(snapshot) || !tools.has(snapshot.tool) || !record(snapshot.request) ||
                snapshot.request.requestId !== publication.requestId || snapshot.request.tool !== snapshot.tool ||
                !record(snapshot.result) || snapshot.result.requestId !== publication.requestId ||
                Object.hasOwn(snapshot, "artifact") !== (artifactId !== null)) return false;
            const positiveTask = snapshot.result.status === "read-ok" &&
              (snapshot.tool === prepared || snapshot.tool === status);
            if (artifactId !== null) {
              if (!record(snapshot.artifact) || snapshot.result.status !== "read-ok" ||
                  (snapshot.tool === prepared ? snapshot.artifact.kind !== "task" || snapshot.artifact.taskId !== artifactId :
                    snapshot.tool === inspect ? snapshot.artifact.kind !== "inspection" || snapshot.artifact.inspectionId !== artifactId :
                      true)) return false;
            }
            if (positiveTask) {
              if (attestation === null) return false;
              allowed = await taskDependencies.authorizeRelease(db, scope, publication, artifactId, snapshot, attestation) === true;
            } else {
              // A discovered positive task cannot be downgraded to the direct
              // guard after a race. No fallback even if direct allows it.
              if (attestation !== null) return false;
              allowed = await authorizeDirect(db, scope, snapshot) === true;
            }
            return allowed;
          },
        });
        const rootEvidence = publicationBridge.forReceiptReadback(publication);
        const result = await ledger.readVerified(scope, publication, rootEvidence, artifactId);
        if (!attempted || !allowed || await assertOutsideTransaction() !== true) return unavailable();
        return result;
      } catch {
        // Never disclose protected coordinates, SQL details, provider errors,
        // or why another grant's result was refused.
        return unavailable();
      }
    },
  });
}
