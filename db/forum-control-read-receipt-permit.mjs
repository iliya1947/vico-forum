// Dormant receipt authorization for a linear, no-recovery send path.
// This does not publish, mount a route, change schema, or recover lost ACKs.
import { ForumControlLedgerRejected } from "./forum-control-read-ledger.mjs";

const fields = ["grantId", "userId", "sessionId"];
const claimFields = ["requestId", "requestRef", "receiptRef", "digest", "stamp"];
const metaFields = claimFields.slice(0, 3);
const uuid = value => typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const field = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const comment = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const hex = value => typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, names) => record(value) && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name));
const sameScope = (left, right) => record(right) && fields.every(name => left[name] === right[name]);
const scopeOf = value => record(value) && fields.every(name => field(value[name]))
  ? Object.freeze(Object.fromEntries(fields.map(name => [name, value[name]]))) : null;
const validClaim = value => Object.isFrozen(value) && exact(value, claimFields) && metaFields.every(name => uuid(value[name])) &&
  hex(value.digest) && field(value.stamp);
const resultStates = new Set(["read-ok", "denied", "conflict", "stale", "unavailable"]);
const limit = 65536;
const denied = () => { throw new ForumControlLedgerRejected("unavailable"); };

// This query runs only after the native grant+session+user+resource check and
// locks, on the same owning transaction/Client. MATERIALIZED ensures the
// final clock predicates are evaluated after the row lock has been acquired.
const eligibleQuery = `
with locked as materialized (
  select id, expires_at, artifact_id, artifact_expires_at
    from forum_control_request
   where grant_id=$1 and owner_id=$2 and session_id=$3
     and id=$4 and request_ref=$5 and receipt_ref=$6 and digest=$7
     and started_at=$8::timestamptz and request_comment_id=$9
     and accepted_at is not null and finished_at is not null
     and receipt_comment_id is null and outcome=$10 and outcome_code=$11
     and result=$12::jsonb and artifact is not distinct from $13::jsonb
     and artifact_id is not distinct from $14::uuid
   for update
)
select id from locked
 where expires_at>clock_timestamp()
   and (artifact_id is null or artifact_expires_at>clock_timestamp())`;

function snapshot(result, artifact, id) {
  const savedResult = structuredClone(result);
  const savedArtifact = structuredClone(artifact);
  if (!record(savedResult) || savedResult.requestId !== id || !resultStates.has(savedResult.status) ||
      !field(savedResult.code) || (savedArtifact !== null && !record(savedArtifact))) return denied();
  const resultText = JSON.stringify(savedResult);
  const artifactText = savedArtifact === null ? null : JSON.stringify(savedArtifact);
  if (typeof resultText !== "string" || Buffer.byteLength(resultText, "utf8") > limit ||
      (artifactText !== null && Buffer.byteLength(artifactText, "utf8") > limit)) return denied();
  if (savedArtifact !== null && !["inspection", "task"].includes(savedArtifact.kind)) return denied();
  const artifactId = savedArtifact === null ? null : savedArtifact.kind === "inspection" ? savedArtifact.inspectionId : savedArtifact.taskId;
  if (artifactId !== null && !uuid(artifactId)) return denied();
  return { savedResult, savedArtifact, resultText, artifactText, artifactId,
    status: savedResult.status, code: savedResult.code };
}

/**
 * Supply the exact native read ledger and its native transact+lockGrant.
 * transact must await definitive COMMIT; lockGrant must accept only the exact
 * currently live Owner/bound OAuth client/resource/original source session
 * and acquire those locks on its supplied DB Client. No network under locks.
 * Use ONLY returned ledger's claim+finish and the two distinct gate methods.
 * A successful finish mints a private capability associated with the exact
 * opaque claim object, not its serialized fields; a duplicate (including
 * another process) cannot obtain another native claim or finish. Capability
 * vanishes on restart and burns before the final check, even on failure.
 * Caller invokes at most one already-prepared one-shot App sender after
 * permitReceiptPost resolves true. No reuse of its Boolean or late send.
 * A later retry/recovery path would need its own durable reservation design.
 */
export function createForumControlReadReceiptPermit({ transact, lockGrant, ledger }) {
  const methods = ["register", "claimVerifiedRequest", "finish", "recordVerifiedReceipt", "locate", "readVerified"];
  if (typeof transact !== "function" || typeof lockGrant !== "function" || !ledger ||
      methods.some(name => typeof ledger[name] !== "function")) {
    throw new TypeError("Exact native receipt permit dependencies are required");
  }
  const local = new WeakMap();

  async function eligible(state, claim) {
    try {
      const { scope, requestCommentId, payload: p } = state;
      return await transact(async db => {
        if (!sameScope(scope, await lockGrant(db, scope))) return false;
        const found = await db.query(eligibleQuery, [
          scope.grantId, scope.userId, scope.sessionId, claim.requestId, claim.requestRef, claim.receiptRef,
          claim.digest, claim.stamp, requestCommentId, p.status, p.code,
          p.resultText, p.artifactText, p.artifactId,
        ]);
        return found.rows.length === 1 && found.rows[0]?.id === claim.requestId;
      }) === true;
    } catch { return false; }
  }

  const admittedLedger = Object.freeze({
    register: ledger.register.bind(ledger),
    recordVerifiedReceipt: ledger.recordVerifiedReceipt.bind(ledger),
    locate: ledger.locate.bind(ledger),
    readVerified: ledger.readVerified.bind(ledger),
    async claimVerifiedRequest(expected, publication, evidence) {
      const scope = scopeOf(expected);
      if (!scope || !exact(publication, ["requestId", "ref", "commentId"]) ||
          !uuid(publication.requestId) || !uuid(publication.ref) || !comment(publication.commentId)) return denied();
      const proof = Object.freeze({ ...publication });
      const claimed = await ledger.claimVerifiedRequest(scope, proof, evidence);
      const claim = claimed?.claim;
      if (!validClaim(claim) || claim.requestId !== proof.requestId || claim.requestRef !== proof.ref ||
          claimed.request?.requestId !== claim.requestId || local.has(claim)) return denied();
      local.set(claim, { scope, phase: "claimed", requestCommentId: proof.commentId, payload: null });
      return claimed;
    },

    async finish(expected, claim, result, artifact = null) {
      const state = local.get(claim);
      if (!state || state.phase !== "claimed" || !sameScope(state.scope, expected)) return denied();
      state.phase = "burned";
      const p = snapshot(result, artifact, claim.requestId);
      // Never mint if the durable finish errors or COMMIT is unknown.
      const finished = await ledger.finish(state.scope, claim, p.savedResult, p.savedArtifact);
      if (!exact(finished, metaFields) || !metaFields.every(name => finished[name] === claim[name])) return denied();
      state.payload = p;
      state.phase = "finished";
      return finished;
    },
  });

  return Object.freeze({
    ledger: admittedLedger,
    async permitReceiptPreflight(expected, claim) {
      const state = local.get(claim);
      if (!state || state.phase !== "finished" || !sameScope(state.scope, expected)) return false;
      state.phase = "burned";
      if (!await eligible(state, claim)) return false;
      state.phase = "preflight-permitted";
      return true;
    },
    async permitReceiptPost(expected, claim) {
      const state = local.get(claim);
      if (!state || state.phase !== "preflight-permitted" || !sameScope(state.scope, expected)) return false;
      // Synchronous consume before the first await closes independent handles
      // on this same claim. A failed/uncertain gate is never tried again.
      state.phase = "burned";
      return eligible(state, claim);
    },
  });
}
