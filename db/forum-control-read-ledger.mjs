// Dormant read/planning ledger backed by only reference schema 0080/0081.
// No SQL migrations, network client, command executor, or Worker mount.
import { createHash, randomUUID } from "node:crypto";

import { forumControlLedgerTools, readDeliveryReady, readDeliveryUncertain } from "./forum-control-read-delivery.mjs";
export { forumControlLedgerTools };
const tools = new Set(forumControlLedgerTools);
const states = new Set(["read-ok", "denied", "conflict", "stale", "unavailable"]);
const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const field = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const commentId = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value);
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, names) => record(value) && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name));
const fits = (text, bound = 65_536) => Buffer.byteLength(text, "utf8") <= bound;
const sha = value => createHash("sha256").update(value).digest("hex");

function canonical(value, depth = 0) {
  if (depth > 32) throw new TypeError("Non-canonical ledger data");
  if (Array.isArray(value)) {
    if (Object.keys(value).length !== value.length) throw new TypeError("Non-canonical ledger array");
    return "[" + Array.from(value, item => canonical(item, depth + 1)).join(",") + "]";
  }
  if (record(value)) return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key], depth + 1)).join(",") + "}";
  if (value === null || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) return JSON.stringify(value);
  throw new TypeError("Non-canonical ledger data");
}

export class ForumControlLedgerRejected extends Error {
  constructor(kind) {
    super("Forum control ledger " + kind);
    this.name = "ForumControlLedgerRejected";
    this.kind = kind;
  }
}
const reject = kind => { throw new ForumControlLedgerRejected(kind); };
function digest(request) {
  const json = canonical(request);
  if (!fits(json)) reject("invalid-request");
  return sha(json);
}

const fields = "id, request_ref, receipt_ref, tool, input, digest, " +
  "expires_at<=clock_timestamp() as request_expired, artifact_expires_at<=clock_timestamp() as artifact_expired, " +
  "accepted_at, started_at::text as claim_stamp, finished_at, request_comment_id, receipt_comment_id, " +
  "outcome, outcome_code, result, artifact_id, artifact";
const scopeSql = "grant_id=$1 and owner_id=$2 and session_id=$3";
const restrict = (scope, id) => [scope.grantId, scope.userId, scope.sessionId, id];
function scopedRow(db, scope, id, forUpdate = false) {
  // Call after native identity/grant locks. Reads don't need to lock the ledger row.
  return db.query("select " + fields + " from forum_control_request where " + scopeSql +
    " and id=$4" + (forUpdate ? " for update" : ""), restrict(scope, id)).then(result => result.rows[0] ?? null);
}
const sameScope = (left, right) => right?.grantId === left.grantId &&
  right.userId === left.userId && right.sessionId === left.sessionId;
const meta = row => Object.freeze({ requestId: row.id, requestRef: row.request_ref, receiptRef: row.receipt_ref });
function boundPublication(publication, kind) {
  if (!exact(publication, ["requestId", "ref", "commentId"]) || !uuid(publication.requestId) ||
      !uuid(publication.ref) || !commentId(publication.commentId)) return null;
  return Object.freeze({ kind, requestId: publication.requestId, ref: publication.ref, commentId: publication.commentId });
}

/**
 * All dependencies and scope arguments belong to native forum composition,
 * never to a model payload. transact(work) runs work(db) on one native owned
 * PostgreSQL transaction. lockGrant(db, expected) must delegate to the
 * currently live native Owner/session/grant and exact client/resource checks
 * in that transaction; native lock order stays outside this module.
 *
 * verifyPublication(proof, evidence) independently authenticates the exact
 * allowed App/installation/repository/issue/envelope/comment association
 * (including webhook signature or fresh App observation, as applicable).
 * Returning true must not be inferred from an ACK or caller-supplied fields.
 * It runs outside the DB transaction; the verified tuple is checked again
 * against the row under current authorization. No default proof verifier.
 *
 * validate(direction, tool, value) is the synchronous, nonmutating pinned
 * read/planning schema check.
 * authorizeProjection(db, scope, snapshot) must recheck the exact protected
 * native projection or artifact, fail closed, and perform no external IO.
 * Native rate budget, bounded retention cleanup, projection reader, and
 * provenance composition are
 * intentionally separate release gates. This version exposes no write plan
 * consumption interface: the artifact stays on the forum server.
 */
export function createForumControlReadLedger({ transact, lockGrant, verifyPublication,
  validate, authorizeProjection }) {
  if ([transact, lockGrant, verifyPublication, validate, authorizeProjection].some(fn => typeof fn !== "function"))
    throw new TypeError("Complete forum ledger dependencies are required");

  function withGrant(expected, work) {
    if (!record(expected) || ![expected.grantId, expected.userId, expected.sessionId].every(field)) return reject("denied");
    // Snapshot the host-provided identity once; predicates cannot switch scope
    // because a caller later mutates the supplied object.
    const scope = Object.freeze({ grantId: expected.grantId, userId: expected.userId, sessionId: expected.sessionId });
    return transact(async db => {
      const current = await lockGrant(db, scope);
      if (!sameScope(scope, current)) return reject("denied");
      return work(db, scope);
    });
  }

  function savedRequest(row) {
    const request = { version: 1, tool: row.tool, requestId: row.id, arguments: row.input };
    if (!tools.has(row.tool) || !record(row.input) || digest(request) !== row.digest ||
        validate("input", row.tool, request.arguments) !== true) return reject("unavailable");
    return request;
  }

  function output(row, result, artifact) {
    if (!record(result) || result.requestId !== row.id || !states.has(result.status) ||
        typeof result.code !== "string" || !/^[a-z0-9-]{1,80}$/u.test(result.code) ||
        validate("output", row.tool, result) !== true) return reject("invalid-result");
    const resultJson = canonical(result);
    if (!fits(resultJson)) return reject("invalid-result");
    let artifactJson = null, artifactId = null;
    if (artifact !== null) {
      if (result.status !== "read-ok" || !record(artifact)) return reject("invalid-artifact");
      if (row.tool === "inspect_decide_complaint" && artifact.kind === "inspection" &&
          artifact.inspectionId === result.inspection?.inspectionId) artifactId = artifact.inspectionId;
      if (row.tool === "prepare_task" && artifact.kind === "task" &&
          artifact.taskId === result.task?.taskId && /^[0-9a-f]{64}$/u.test(artifact.digest) &&
          artifact.digest === result.task?.digest) artifactId = artifact.taskId;
      if (!uuid(artifactId)) return reject("invalid-artifact");
      artifactJson = canonical(artifact);
      if (!fits(artifactJson)) return reject("invalid-artifact");
    } else if (result.status === "read-ok" &&
        (row.tool === "inspect_decide_complaint" || row.tool === "prepare_task")) return reject("invalid-artifact");
    return { resultJson, artifactJson, artifactId };
  }

  function retained(row) {
    savedRequest(row);
    if (!row.finished_at || !record(row.result) || row.result.status !== row.outcome ||
        row.result.code !== row.outcome_code || !states.has(row.outcome) ||
        row.result.requestId !== row.id || !fits(canonical(row.result)) ||
        validate("output", row.tool, row.result) !== true) return reject("unavailable");
  }

  async function prove(publication, evidence, kind) {
    const tuple = boundPublication(publication, kind);
    if (!tuple || await verifyPublication(tuple, evidence) !== true) return reject("unverified");
    return tuple;
  }

  return Object.freeze({
    async register(expected, request) {
      if (!exact(request, ["version","tool","requestId","arguments"]) || request.version !== 1 ||
          !tools.has(request.tool) || !uuid(request.requestId) || !record(request.arguments)) return reject("invalid-request");
      const digestValue = digest(request);
      const input = canonical(request.arguments);
      if (validate("input", request.tool, request.arguments) !== true) return reject("invalid-request");
      const { requestId, tool } = request;
      return withGrant(expected, async (db, scope) => {
        await db.query("insert into forum_control_request(id, request_ref, receipt_ref, grant_id, owner_id, session_id, digest, " +
          "created_at, expires_at, tool, input, outcome_code) select $4, $5, $6, $1, $2, $3, $7, t, t+interval '5 minutes', $8, $9::jsonb, $10 " +
          "from (select clock_timestamp() t) time on conflict (id) do nothing",
          [...restrict(scope, requestId), randomUUID(), randomUUID(), digestValue, tool, input, readDeliveryReady]);
        const row = await scopedRow(db, scope, requestId, true);
        if (!row) return reject("denied");
        if (row.digest !== digestValue || row.tool !== tool) return reject("conflict");
        if (row.request_expired) return reject("expired");
        savedRequest(row);
        return meta(row);
      });
    },

    async claimVerifiedRequest(expected, publication, evidence) {
      const proof = await prove(publication, evidence, "request");
      return withGrant(expected, async (db, scope) => {
        const row = await scopedRow(db, scope, proof.requestId, true);
        if (!row || row.request_ref !== proof.ref || row.request_expired || row.claim_stamp || row.outcome_code !== readDeliveryUncertain ||
            row.accepted_at || row.finished_at || row.outcome !== null || row.request_comment_id !== null ||
            row.receipt_comment_id !== null) return reject("unavailable");
        const request = savedRequest(row);
        const result = await db.query("update forum_control_request set accepted_at=clock_timestamp(), " +
          "request_comment_id=$5, started_at=clock_timestamp() where " + scopeSql +
          " and id=$4 and accepted_at is null and started_at is null and outcome_code=$6 and expires_at>clock_timestamp() " +
          "returning started_at::text as claim_stamp", [...restrict(scope, row.id), proof.commentId, readDeliveryUncertain]);
        if (result.rows.length !== 1 || !field(result.rows[0]?.claim_stamp)) return reject("unavailable");
        return { request, claim: Object.freeze({ ...meta(row), digest: row.digest, stamp: result.rows[0].claim_stamp }) };
      });
    },

    async finish(expected, claim, result, artifact = null) {
      if (!record(claim) || !uuid(claim.requestId) || !uuid(claim.requestRef) || !uuid(claim.receiptRef) ||
          !field(claim.stamp) || !/^[0-9a-f]{64}$/u.test(claim.digest)) return reject("invalid-claim");
      return withGrant(expected, async (db, scope) => {
        const row = await scopedRow(db, scope, claim.requestId, true);
        if (!row || row.request_expired || row.finished_at || !row.accepted_at || !row.request_comment_id ||
            row.claim_stamp !== claim.stamp || row.digest !== claim.digest || row.request_ref !== claim.requestRef ||
            row.receipt_ref !== claim.receiptRef) return reject("unavailable");
        savedRequest(row);
        const { resultJson, artifactJson, artifactId } = output(row, result, artifact);
        const saved = await db.query("update forum_control_request set finished_at=clock_timestamp(), outcome=$6, " +
          "outcome_code=$7, result=$8::jsonb, artifact_id=$9::uuid, artifact=$10::jsonb, " +
          "artifact_expires_at=case when $9::uuid is null then null else clock_timestamp()+interval '24 hours' end " +
          "where " + scopeSql + " and id=$4 and started_at=$5::timestamptz and finished_at is null and " +
          "expires_at>clock_timestamp() returning id",
          [...restrict(scope, row.id), claim.stamp, result.status, result.code, resultJson, artifactId, artifactJson]);
        if (saved.rows.length !== 1) return reject("unavailable");
        // Finished is not published: this only gives opaque receipt identity
        // to the trusted publisher, never a model-visible outcome.
        return meta(row);
      });
    },

    async recordVerifiedReceipt(expected, publication, evidence) {
      const proof = await prove(publication, evidence, "receipt");
      return withGrant(expected, async (db, scope) => {
        const row = await scopedRow(db, scope, proof.requestId, true);
        if (!row || row.request_expired || !row.finished_at || row.receipt_ref !== proof.ref)
          return reject("unavailable");
        if (row.receipt_comment_id === proof.commentId) return meta(row);
        if (row.receipt_comment_id !== null) return reject("conflict");
        retained(row);
        const saved = await db.query("update forum_control_request set receipt_comment_id=$5 " +
          "where " + scopeSql + " and id=$4 and finished_at is not null and receipt_comment_id is null " +
          "and expires_at>clock_timestamp() returning id", [...restrict(scope, row.id), proof.commentId]);
        if (saved.rows.length !== 1) return reject("unavailable");
        return meta(row);
      });
    },

    // Trusted bridge can locate the expected opaque tuple to perform fresh
    // provenance verification. Do not return this method's values to MCP.
    async locate(expected, id, kind = "request") {
      if (!uuid(id) || !["request", "artifact"].includes(kind)) return reject("invalid-request");
      return withGrant(expected, async (db, scope) => {
        const row = kind === "request" ? await scopedRow(db, scope, id)
          : (await db.query("select " + fields + " from forum_control_request where " + scopeSql +
            " and artifact_id=$4", restrict(scope, id))).rows[0] ?? null;
        if (!row || (kind === "request" ? row.request_expired : row.artifact_expired !== false))
          return { state: "unavailable" };
        if (!row.finished_at || !row.receipt_comment_id) return { state: "pending" };
        return { state: "receipt-observed", publication: {
          requestId: row.id, ref: row.receipt_ref, commentId: row.receipt_comment_id,
        } };
      });
    },

    async readVerified(expected, publication, evidence, artifactId = null) {
      if (artifactId !== null && !uuid(artifactId)) return reject("invalid-request");
      const proof = await prove(publication, evidence, "receipt");
      return withGrant(expected, async (db, scope) => {
        const row = await scopedRow(db, scope, proof.requestId);
        if (!row || row.receipt_ref !== proof.ref || row.receipt_comment_id !== proof.commentId ||
            (artifactId === null ? row.request_expired : row.artifact_id !== artifactId || row.artifact_expired !== false))
          return reject("unavailable");
        retained(row);
        if (artifactId !== null) {
          const checked = output(row, row.result, row.artifact);
          if (checked.artifactId !== artifactId) return reject("unavailable");
        }
        const snapshot = { tool: row.tool, request: savedRequest(row), result: structuredClone(row.result),
          ...(artifactId !== null ? { artifact: structuredClone(row.artifact) } : {}) };
        if (await authorizeProjection(db, scope, snapshot) !== true) return reject("denied");
        // Recheck time after projection checks; the native identity lock is
        // still held. Never release a projection which expired meanwhile.
        const timing = (await db.query("select expires_at<=clock_timestamp() as request_expired, " +
          "artifact_expires_at<=clock_timestamp() as artifact_expired from forum_control_request where " + scopeSql +
          " and id=$4", restrict(scope, row.id))).rows[0];
        if (!timing || (artifactId === null ? timing.request_expired !== false : timing.artifact_expired !== false))
          return reject("expired");
        return structuredClone(artifactId === null ? row.result : row.artifact);
      });
    },
  });
}
