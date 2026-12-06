import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createForumControlReadLedger, ForumControlLedgerRejected } from "../db/forum-control-read-ledger.mjs";

// Synthetic PostgreSQL adapter/clock. No provider, external service, migration
// or real database. Every exercised statement must include the exact scope.
const rows = new Map();
const seenSql = new Set();
const scope = Object.freeze({ grantId: "g-active", userId: "u-owner", sessionId: "s-original" });
const sibling = Object.freeze({ ...scope, sessionId: "s-replacement" });
const uuid = n => n.toString(16).padStart(8, "0") + "-0000-4000-8000-000000000000";
const req = (id, tool = "inspect_decide_complaint", args = { a: 1, b: ["x"] }) =>
  ({ version: 1, tool, requestId: uuid(id), arguments: args });
const startTime = 1_000_000, neverLeak = "synthetic-private-baseline";
let now = startTime;
let revoked = false, allowProjection = true, advanceDuringProjection = false, proofHook;
let currentLock, claimCount = 0, lastProjection, transaction = 0;
const permissions = new Set([scope.grantId + scope.sessionId, sibling.grantId + sibling.sessionId]);
const proofSet = new Map();
const denied = async (promise, kind) => assert.rejects(promise, e => e instanceof ForumControlLedgerRejected && e.kind === kind);
const same = (a, b) => a.grantId === b.grantId && a.userId === b.userId && a.sessionId === b.sessionId;
const state = row => ({ ...structuredClone(row), request_expired: row.expires <= now,
  artifact_expired: row.artifactExpires === null ? null : row.artifactExpires <= now });
const answer = (...resultRows) => ({ rows: resultRows });
const db = {
  async query(sql, args) {
    assert(transaction && currentLock, "native grant lock is required first");
    const [g,u,s,id,...rest] = args;
    assert(same(currentLock, { grantId:g, userId:u, sessionId:s }));
    assert(/grant_id[\s=,]/u.test(sql) && /owner_id[\s=,]/u.test(sql) && /session_id[\s=,]/u.test(sql));
    const row = sql.includes("and artifact_id=$4")
      ? [...rows.values()].find(e => e.artifact_id === id && same(e, currentLock))
      : rows.get(id);
    if (sql.startsWith("insert")) {
      seenSql.add("registration");
      assert(sql.includes("on conflict (id) do nothing") && sql.includes("interval '5 minutes'"));
      if (!row) rows.set(id, { ...currentLock, id, request_ref:rest[0], receipt_ref:rest[1],
        digest:rest[2],tool:rest[3], input:JSON.parse(rest[4]), expires:now + 300_000, artifactExpires:null,
        accepted_at:null, claim_stamp:null, finished_at:null, request_comment_id:null, receipt_comment_id:null,
        outcome:null, outcome_code:null, result:null, artifact_id:null, artifact:null });
      return answer();
    }
    if (!row || !same(currentLock,row)) return answer();
    if (sql.startsWith("select")) {
      seenSql.add(sql.includes("for update") ? "row-lock" : "read");
      return answer(state(row));
    }
    assert(sql.includes("expires_at>clock_timestamp()"));
    if (row.expires <= now) return answer();
    if (sql.includes("set accepted_at")) {
      seenSql.add("claimed");
      assert(sql.includes("accepted_at is null") && sql.includes("started_at is null"));
      if (row.accepted_at || row.claim_stamp) return answer();
      row.accepted_at = now;
      row.claim_stamp = "2026-01-01 00:00:00.00000" + ++claimCount + "+00";
      row.request_comment_id = rest[0];
      return answer({claim_stamp:row.claim_stamp});
    }
    if (sql.includes("set finished_at")) {
      seenSql.add("finished");
      assert(sql.includes("started_at=$5::timestamptz") && sql.includes("finished_at is null") &&
        sql.includes("interval '24 hours'"));
      const [stamp, outcome, outcome_code, result, artifact_id, artifact] = rest;
      if (stamp !== row.claim_stamp || row.finished_at) return answer();
      if (artifact_id && [...rows.values()].some(e => e.artifact_id === artifact_id))
        throw new Error("synthetic unique artifact constraint");
      Object.assign(row, { finished_at:now, outcome, outcome_code, result:JSON.parse(result),
        artifact_id, artifact:JSON.parse(artifact), artifactExpires:artifact_id ? now+86_400_000 : null });
      return answer({id});
    }
    if (sql.includes("set receipt_comment_id")) {
      seenSql.add("receipt-recorded");
      assert(sql.includes("finished_at is not null") && sql.includes("receipt_comment_id is null"));
      if (!row.finished_at || row.receipt_comment_id !== null) return answer();
      row.receipt_comment_id = rest[0];
      return answer({id});
    }
    assert.fail("Unexpected or unsafe SQL operation");
  },
};
let tail = Promise.resolve();
const ledger = createForumControlReadLedger({
  transact(work) {
    const next = tail.then(async () => {
      assert.equal(transaction,0);
      transaction++;
      const before = structuredClone(rows);
      try { return await work(db); }
      catch (error) {
        rows.clear(); for (const [key,row] of before) rows.set(key,row);
        throw error;
      } finally { transaction--; currentLock = undefined; }
    });
    tail = next.catch(() => {});
    return next;
  },
  async lockGrant(_db, expected) {
    assert.equal(_db,db);
    assert.equal(transaction,1);
    if (!revoked && permissions.has(expected.grantId + expected.sessionId)) {
      currentLock = structuredClone(expected);
      return currentLock;
    }
    return null;
  },
  async verifyPublication(tuple, nonce) {
    assert.equal(transaction,0, "external verification must not use transaction-held domain locks");
    proofHook?.();
    const issued = proofSet.get(nonce);
    return issued !== undefined && ["requestId","kind","ref","commentId"].every(key => tuple[key] === issued[key]);
  },
  validate(direction, tool, value) {
    if (direction === "input") return value !== null && typeof value === "object";
    return value.requestId?.length === 36 && ["read-ok","unavailable","denied","stale","conflict"].includes(value.status);
  },
  async authorizeProjection(_db, foundScope, snap) {
    assert(same(foundScope, scope));
    assert.equal(transaction,1); assert(currentLock);
    lastProjection = structuredClone(snap);
    if (advanceDuringProjection) now += 10;
    return allowProjection;
  },
});
function trusted(publication, kind, nonce) {
  proofSet.set(nonce, { ...publication, kind });
  return publication;
}

const original = req(1);
const [first,replay] = await Promise.all([ledger.register(scope, original),
  ledger.register(scope, req(1, original.tool, { b:["x"], a:1 }))]);
assert.deepEqual(first,replay);
assert.equal(rows.size,1);
const exactDigest = createHash("sha256").update('{"arguments":{"a":1,"b":["x"]},"requestId":"' +
  original.requestId + '","tool":"inspect_decide_complaint","version":1}').digest("hex");
assert.equal(rows.get(original.requestId).digest,exactDigest);
await denied(ledger.register(scope, req(1, original.tool,{a:99})), "conflict");
await denied(ledger.register(sibling, original), "denied");
await denied(ledger.register(scope, req(90,"decide_complaint")), "invalid-request");
await denied(ledger.register(scope, req(90, original.tool, {a:"€".repeat(22_000)})), "invalid-request");
assert.deepEqual(await ledger.locate(scope, first.requestId),{ state:"pending" });
assert.deepEqual(await ledger.locate(sibling, first.requestId),{ state:"unavailable" });
assert.equal(rows.size,1);

const requestProof = trusted({ requestId:first.requestId,ref:first.requestRef,commentId:"101" }, "request","native-request");
await denied(ledger.claimVerifiedRequest(scope, requestProof, "mere-ack"),"unverified");
const wrong = trusted({...requestProof, ref:first.receiptRef}, "request", "wrong-ref");
await denied(ledger.claimVerifiedRequest(scope,wrong,"wrong-ref"),"unavailable");
const receipts = await Promise.allSettled([
  ledger.claimVerifiedRequest(scope,requestProof,"native-request"),
  ledger.claimVerifiedRequest(scope,requestProof,"native-request"),
]);
assert.equal(receipts.filter(res => res.status==="fulfilled").length,1);
assert.equal(claimCount,1);
const {request,claim} = receipts.find(res => res.status==="fulfilled").value;
assert.deepEqual(request, original);
const artifact = { kind:"inspection",inspectionId:uuid(2),baseline:neverLeak };
const read = { requestId:first.requestId,status:"read-ok",code:"inspection",inspection:{inspectionId:uuid(2)} };
await denied(ledger.finish(scope,{...claim,stamp:"different"},read,artifact),"unavailable");
await denied(ledger.finish(scope,claim,read,{...artifact,inspectionId:uuid(3)}),"invalid-artifact");
assert.equal(rows.get(first.requestId).finished_at,null);
await ledger.finish(scope,claim,read,artifact);
assert.deepEqual(await ledger.locate(scope,first.requestId),{ state:"pending" });
assert.deepEqual(await ledger.locate(scope,artifact.inspectionId,"artifact"),{ state:"pending" });
await denied(ledger.finish(scope,claim,read,artifact),"unavailable");

const receiptProof=trusted({requestId:first.requestId,ref:first.receiptRef,commentId:"102"},"receipt","native-receipt");
await denied(ledger.readVerified(scope,receiptProof,"native-receipt"),"unavailable");
await denied(ledger.recordVerifiedReceipt(scope,receiptProof,"ack"),"unverified");
await ledger.recordVerifiedReceipt(scope,receiptProof,"native-receipt");
await ledger.recordVerifiedReceipt(scope,receiptProof,"native-receipt"); // same verified publication idempotent
const anotherReceipt=trusted({...receiptProof,commentId:"103"},"receipt","different");
await denied(ledger.recordVerifiedReceipt(scope,anotherReceipt,"different"),"conflict");
assert.deepEqual(await ledger.locate(scope,first.requestId),{state:"receipt-observed",publication:receiptProof});
assert.deepEqual(await ledger.readVerified(scope,receiptProof,"native-receipt"),read);
assert.equal(lastProjection.artifact,undefined);
await denied(ledger.readVerified(scope,receiptProof,"ack",artifact.inspectionId),"unverified");
await denied(ledger.readVerified(sibling,receiptProof,"native-receipt",artifact.inspectionId),"unavailable");
const internal = await ledger.readVerified(scope,receiptProof,"native-receipt",artifact.inspectionId);
assert.equal(lastProjection.artifact.baseline,neverLeak);
assert.equal(internal.baseline,neverLeak);
internal.baseline="changed";
assert.equal(rows.get(first.requestId).artifact.baseline,neverLeak);
allowProjection=false;
await denied(ledger.readVerified(scope,receiptProof,"native-receipt"),"denied");
allowProjection=true;
proofHook=()=>{ revoked=true; };
await denied(ledger.readVerified(scope,receiptProof,"native-receipt"),"denied");
proofHook=undefined;
revoked=false;
const raw = rows.get(first.requestId);
raw.input.a=2;
await denied(ledger.readVerified(scope,receiptProof,"native-receipt"),"unavailable");
rows.get(first.requestId).input.a=1;
const originalExp = rows.get(first.requestId).expires;
now=originalExp-5;
advanceDuringProjection=true;
await denied(ledger.readVerified(scope,receiptProof,"native-receipt"),"expired");
advanceDuringProjection=false;
now=originalExp;
await denied(ledger.register(scope,original),"expired");
assert.deepEqual(await ledger.locate(scope,first.requestId),{state:"unavailable"});
assert.deepEqual(await ledger.readVerified(scope,receiptProof,"native-receipt",artifact.inspectionId),artifact);
now=startTime+86_400_001;
await denied(ledger.readVerified(scope,receiptProof,"native-receipt",artifact.inspectionId),"unavailable");
assert.deepEqual(await ledger.locate(scope,artifact.inspectionId,"artifact"),{state:"unavailable"});
assert.equal(rows.get(first.requestId).result.code,"inspection");
assert.deepEqual([...seenSql].sort(),["claimed","finished","read","receipt-recorded","registration","row-lock"]);
console.log("Read-only ledger: scoped replay/digest, proof-only single claim, immutable finish, fresh native receipt/projection, and DB-clock expiry; synthetic PostgreSQL only.");
