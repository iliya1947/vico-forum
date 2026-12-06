// Offline preparation only. No route, external client, credentials or sends
// without trusted native injection. PostgreSQL 0081 columns are sufficient.
export const readDeliveryReady = "read-delivery-ready-v1";
export const readDeliveryUncertain = "read-delivery-uncertain-v1";
export const forumControlLedgerTools = Object.freeze([
  "list_complaint_cases", "read_complaint_review", "inspect_decide_complaint", "prepare_task", "read_task_status",
]);

const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const commentId = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const field = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, names) => record(value) && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name));
const same = (left, right) => right?.grantId === left.grantId && right.userId === left.userId &&
  right.sessionId === left.sessionId;
function scopeOf(value) {
  if (!record(value) || ![value.grantId,value.userId,value.sessionId].every(field)) return null;
  return Object.freeze({ grantId:value.grantId, userId:value.userId, sessionId:value.sessionId });
}
const registration = value => exact(value, ["requestId","requestRef","receiptRef"]) &&
  [value.requestId,value.requestRef,value.receiptRef].every(uuid);
const publication = value => exact(value, ["requestId","ref","commentId"]) &&
  uuid(value.requestId) && uuid(value.ref) && commentId(value.commentId);
const scopeWhere = "grant_id=$1 and owner_id=$2 and session_id=$3";
const preclaimWhere = " and accepted_at is null and started_at is null and finished_at is null" +
  " and request_comment_id is null and receipt_comment_id is null and outcome is null" +
  " and expires_at>clock_timestamp()";
const outReady = Object.freeze({ state:"preflight-incomplete" }); // no request POST was started by this attempt
const outPending = Object.freeze({ state:"pending-or-unavailable" }); // no claims about transmission/result

/**
 * Trusted native inputs only. transact waits for definitive COMMIT before
 * resolving and rejects on uncertainty. lockGrant acquires the original live
 * native Owner/source-session/grant and exact client/resource locks on that
 * same connection. prepareRequestPublication is the pinned GitHub App's
 * preflight, never a POST of the request itself. Its once-invoked sender
 * makes one POST with redirects/retries disabled; no sender is returned to
 * callers. verifyPublication is the native proof bridge for the raw verified
 * webhook, not an interpretation of headers or an ACK.
 */
export function createForumControlReadDelivery({ transact, lockGrant, prepareRequestPublication, verifyPublication }) {
  if ([transact,lockGrant,prepareRequestPublication,verifyPublication].some(fn => typeof fn !== "function"))
    throw new TypeError("Complete native read delivery dependencies required");

  async function eligible(scope, ids, reserve) {
    return transact(async db => {
      if (!same(scope,await lockGrant(db,scope))) return false;
      const args = [scope.grantId,scope.userId,scope.sessionId,ids.requestId,ids.requestRef,ids.receiptRef,
        readDeliveryReady,forumControlLedgerTools];
      const where = " where " + scopeWhere + " and id=$4 and request_ref=$5 and receipt_ref=$6" +
        " and outcome_code=$7 and tool=any($8::text[])" + preclaimWhere;
      const result = reserve
        ? await db.query("update forum_control_request set outcome_code=$9" + where + " returning id",
          [...args,readDeliveryUncertain])
        : await db.query("select id from forum_control_request" + where, args);
      return result.rows.length === 1 && result.rows[0]?.id === ids.requestId;
    });
  }

  return Object.freeze({
    async postOnce(expected, metadata) {
      const scope = scopeOf(expected);
      if (!scope || !registration(metadata)) return outPending;
      const ids = Object.freeze({ ...metadata });
      const message = Object.freeze({ version:1, kind:"request", requestId:ids.requestId, ref:ids.requestRef });
      // Don't create preflight traffic for expired, unknown, already reserved,
      // or unlocked requests. The race is closed by the later atomic update.
      try { if (!await eligible(scope,ids,false)) return outPending; }
      catch { return outPending; }
      let send;
      try { send = await prepareRequestPublication(message); }
      catch { return outReady; }
      if (typeof send !== "function") return outReady;
      // Any transaction error, including a lost commit ACK, forbids external
      // transmission in this attempt. If it actually committed the uncertain
      // state stays burned; no code here ever resets it.
      try { if (!await eligible(scope,ids,true)) return outPending; }
      catch { return outPending; }
      try { await send(); }
      catch { /* no exception, absence, timeout, 4xx or malformed ACK permits retry */ }
      return outPending;
    },

    async resolveVerifiedWebhookScope(candidate, evidence) {
      if (!publication(candidate)) return null;
      const proof = Object.freeze({ kind:"request", requestId:candidate.requestId,
        ref:candidate.ref, commentId:candidate.commentId });
      if (await verifyPublication(proof,evidence) !== true) return null;
      return transact(async db => {
        // An unlocked exact lookup cannot authorize execution. Its only
        // purpose is discovering the already-stored native Owner/scope;
        // no OAuth identity from webhook JSON can ever select an actor.
        const initial = await db.query("select grant_id as \"grantId\", owner_id as \"userId\", session_id as \"sessionId\" " +
          "from forum_control_request where id=$1 and request_ref=$2 and outcome_code=$3" +
          " and tool=any($4::text[])" + preclaimWhere, [proof.requestId,proof.ref,readDeliveryUncertain,forumControlLedgerTools]);
        if (initial.rows.length !== 1) return null;
        const scope = scopeOf(initial.rows[0]);
        if (!scope || !same(scope,await lockGrant(db,scope))) return null;
        const current = await db.query("select id from forum_control_request where " + scopeWhere +
          " and id=$4 and request_ref=$5 and outcome_code=$6 and tool=any($7::text[])" + preclaimWhere,
          [scope.grantId,scope.userId,scope.sessionId,proof.requestId,proof.ref,readDeliveryUncertain,forumControlLedgerTools]);
        if (current.rows.length !== 1 || current.rows[0]?.id !== proof.requestId) return null;
        // The ledger still independently verifies the same proof, reloads
        // and locks the scope/row, checks reservation state, and claims once.
        return scope;
      });
    },
  });
}
