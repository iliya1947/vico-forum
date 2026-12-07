// Focused adversarial check; no PostgreSQL instance, network, or mounted Worker.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createForumControlReadReceiptPermit } from "../db/forum-control-read-receipt-permit.mjs";
import { ForumControlLedgerRejected } from "../db/forum-control-read-ledger.mjs";

const owner = Object.freeze({ grantId: "native-grant", userId: "owner", sessionId: "original-session" });
const altered = { ...owner, sessionId: "unbound-session" };
const rows = new Map();
const now = 750;
let transaction = false, lockedScope = null, lockFailure = false, dbFailure = false, lostGateCommit = false;
let claims = 0, finishes = 0, selects = 0, failFinish = false, invalidMeta = false, duplicateRead = false;
let liveScope = owner;
const equalScope = (a, b) => b !== null && ["grantId","userId","sessionId"].every(k => a[k] === b[k]);
const assertRejection = work => assert.rejects(work, ForumControlLedgerRejected);
const db = {
  async query(sql, p) {
    ++selects;
    assert.equal(transaction, true);
    assert.match(sql, /^\s*with locked as materialized\s*\(\s*select id/u);
    assert.match(sql, /grant_id=\$1 and owner_id=\$2 and session_id=\$3/u);
    assert.match(sql, /id=\$4 and request_ref=\$5 and receipt_ref=\$6 and digest=\$7/u);
    assert.match(sql, /started_at=\$8::timestamptz and request_comment_id=\$9/u);
    assert.match(sql, /receipt_comment_id is null and outcome=\$10 and outcome_code=\$11/u);
    assert.match(sql, /result=\$12::jsonb and artifact is not distinct from \$13::jsonb/u);
    assert.match(sql, /artifact_id is not distinct from \$14::uuid/u);
    assert.match(sql, /for update\s*\)\s*select id from locked\s*where expires_at>clock_timestamp\(\)/u);
    assert.match(sql, /or artifact_expires_at>clock_timestamp\(\)/u);
    assert.doesNotMatch(sql, /\b(update\s+forum_control_request|insert|delete|create|alter)\b/iu);
    const [grantId,userId,sessionId,id,requestRef,receiptRef,digest,stamp,requestCommentId,
      status,code,resultText,artifactText,artifactId] = p;
    const scope = { grantId,userId,sessionId };
    assert.ok(equalScope(scope, lockedScope), "Native grant lock precedes the exact row lock");
    if (dbFailure) throw new Error("Synthetic DB error");
    const row = rows.get(id);
    const rs = row && equalScope(row.scope, scope) && row.requestRef === requestRef && row.receiptRef === receiptRef &&
      row.digest === digest && row.stamp === stamp && row.requestCommentId === requestCommentId && row.claimed &&
      row.finished && row.receiptCommentId === null && row.expires > now && (row.artifactId === null || row.artifactExpires > now) &&
      row.status === status && row.code === code && row.resultText === resultText && row.artifactText === artifactText &&
      row.artifactId === artifactId ? [{ id }] : [];
    return { rows: duplicateRead ? [...rs, ...rs] : rs };
  },
};
const deps = {
  async transact(work) {
    assert.equal(transaction, false);
    transaction = true;
    try {
      const result = await work(db);
      if (lostGateCommit) throw new Error("Native transaction acknowledgement lost");
      return result;
    } finally { transaction = false; lockedScope = null; }
  },
  async lockGrant(client, expected) {
    assert.equal(client, db);
    assert.ok(transaction);
    if (lockFailure) throw new Error("Native grant lock unavailable");
    lockedScope = equalScope(expected, liveScope) ? expected : null;
    return lockedScope;
  },
};
deps.ledger = {
  register() { assert.fail("Registration bypass is unnecessary in this focused check"); },
  recordVerifiedReceipt() { assert.fail("No receipt IO during authorization"); },
  locate() { assert.fail("Persisted rows cannot reconstruct a local capability"); },
  readVerified() { assert.fail("A previously stored result is not a send permit"); },
  async claimVerifiedRequest(scope, publication, proof) {
    ++claims;
    const row = rows.get(publication.requestId);
    if (proof !== row?.proof || !equalScope(scope, row.scope) || row.claimed ||
        row.requestCommentId !== publication.commentId || row.requestRef !== publication.ref)
      throw new ForumControlLedgerRejected("unverified");
    row.claimed = true;
    const claim = Object.freeze({ requestId: row.id, requestRef: row.requestRef, receiptRef: row.receiptRef,
      stamp: row.stamp, digest: row.digest });
    return { request: { requestId: row.id }, claim };
  },
  async finish(scope, claim, result, artifact) {
    ++finishes;
    await Promise.resolve();
    const row = rows.get(claim.requestId);
    if (row.finished || !equalScope(scope, row.scope) || row.requestRef !== claim.requestRef ||
        row.receiptRef !== claim.receiptRef || row.digest !== claim.digest || row.stamp !== claim.stamp)
      throw new ForumControlLedgerRejected("unavailable");
    Object.assign(row, { finished: true, status: result.status, code: result.code,
      resultText: JSON.stringify(result), artifactText: artifact === null ? null : JSON.stringify(artifact),
      artifactId: artifact?.inspectionId ?? artifact?.taskId ?? null });
    if (failFinish) throw new Error("definite acknowledgement did not arrive");
    return { requestId: row.id, requestRef: row.requestRef, receiptRef: invalidMeta ? randomUUID() : row.receiptRef };
  },
};
const gate = createForumControlReadReceiptPermit(deps);
function request({ artifact = false } = {}) {
  const id = randomUUID(), requestRef = randomUUID(), receiptRef = randomUUID();
  const row = { id, requestRef, receiptRef, scope: owner, digest: "f".repeat(64), proof: Object.freeze({}),
    stamp: "2026-12-06 23:34:00.000002+00", requestCommentId: "220001", receiptCommentId: null,
    claimed: false, finished: false, expires: 1000, artifactExpires: 1100 };
  rows.set(id, row);
  return { row, publication: { requestId: id, ref: requestRef, commentId: row.requestCommentId },
    result: { requestId: id, status: "read-ok", code: artifact ? "inspection" : "overview", result: { synthetic: true } },
    artifact: artifact ? { kind: "inspection", inspectionId: randomUUID() } : null };
}
async function finished(options, facade = gate) {
  const sample = request(options);
  const { claim } = await facade.ledger.claimVerifiedRequest(owner, sample.publication, sample.row.proof);
  await facade.ledger.finish(owner, claim, sample.result, sample.artifact);
  return { ...sample, claim };
}

let item = request();
const forged = Object.freeze({ requestId: item.row.id, requestRef: item.row.requestRef, receiptRef: item.row.receiptRef,
  stamp: item.row.stamp, digest: item.row.digest });
assert.equal(await gate.permitReceiptPost(owner, forged), false);
await assertRejection(() => gate.ledger.finish(owner, forged, item.result));
assert.equal(finishes, 0);
await assertRejection(() => gate.ledger.claimVerifiedRequest(owner, item.publication, {}));
const { claim } = await gate.ledger.claimVerifiedRequest(owner, item.publication, item.row.proof);
assert.equal(await gate.permitReceiptPreflight(owner, claim), false);
assert.equal(await gate.permitReceiptPost(owner, claim), false);
await assertRejection(() => gate.ledger.finish(altered, claim, item.result));
await assertRejection(() => gate.ledger.finish(owner, Object.freeze({ ...claim }), item.result));
const inFlight = gate.ledger.finish(owner, claim, item.result);
item.result.result.synthetic = false; // trusted caller cannot change persisted bytes after invocation begins
await inFlight;
assert.match(item.row.resultText, /"synthetic":true/u);
await assertRejection(() => gate.ledger.finish(owner, claim, item.result));
assert.equal(finishes, 1);

const restarted = createForumControlReadReceiptPermit(deps);
assert.equal(await restarted.permitReceiptPreflight(owner, claim), false);
assert.equal(await restarted.permitReceiptPost(owner, claim), false);
await assertRejection(() => restarted.ledger.claimVerifiedRequest(owner, item.publication, item.row.proof));
assert.equal(await gate.permitReceiptPost(owner, claim), false);
assert.equal(await gate.permitReceiptPreflight(altered, claim), false);
assert.deepEqual(await Promise.all([gate.permitReceiptPreflight(owner, claim),
  gate.permitReceiptPreflight(owner, claim)]), [true, false]);
assert.equal(await gate.permitReceiptPost(owner, Object.freeze({ ...claim })), false);
assert.equal(await gate.permitReceiptPost(altered, claim), false);
assert.deepEqual(await Promise.all([gate.permitReceiptPost(owner, claim),
  gate.permitReceiptPost(owner, claim)]), [true, false]);
let postCount = 0;
try { ++postCount; throw new Error("App accepted POST without available ACK"); } catch {}
assert.equal(item.row.receiptCommentId, null, "Missing ACK and never attempted have identical DB value");
assert.equal(await gate.permitReceiptPost(owner, claim), false);
assert.equal(await restarted.permitReceiptPost(owner, claim), false);
assert.equal(await restarted.permitReceiptPost(owner, Object.freeze({ ...claim })), false);
assert.equal(postCount, 1);

for (const uncertain of ["lost-finish", "wrong-metadata"]) {
  item = request();
  const admitted = await gate.ledger.claimVerifiedRequest(owner, item.publication, item.row.proof);
  failFinish = uncertain === "lost-finish"; invalidMeta = uncertain === "wrong-metadata";
  await assert.rejects(() => gate.ledger.finish(owner, admitted.claim, item.result));
  failFinish = invalidMeta = false;
  assert.equal(item.row.finished, true);
  assert.equal(await gate.permitReceiptPreflight(owner, admitted.claim), false);
  assert.equal(await gate.permitReceiptPost(owner, admitted.claim), false);
  await assertRejection(() => gate.ledger.finish(owner, admitted.claim, item.result));
}

const faults = [
  ["revoked", () => { liveScope = null; }], ["substitute session", () => { liveScope = altered; }],
  ["grant lock outage", () => { lockFailure = true; }], ["row lookup outage", () => { dbFailure = true; }],
  ["unknown gate commit", () => { lostGateCommit = true; }], ["ambiguous row", () => { duplicateRead = true; }],
  ["recorded receipt", row => { row.receiptCommentId = "230001"; }],
  ["wrong reference", row => { row.receiptRef = randomUUID(); }],
  ["wrong stored digest", row => { row.digest = "e".repeat(64); }],
  ["wrong stamp", row => { row.stamp = "2026-12-06 23:34:01+00"; }],
  ["wrong request comment", row => { row.requestCommentId = "230002"; }],
  ["uncommitted finish", row => { row.finished = false; }],
  ["expired receipt", row => { row.expires = now; }], ["expired artifact", row => { row.artifactExpires = now; }],
  ["tampered result", row => { row.resultText = "{}"; }], ["tampered artifact", row => { row.artifactText = "{}"; }],
  ["tampered artifact id", row => { row.artifactId = randomUUID(); }],
];
for (const [label, mutate] of faults) {
  item = await finished({ artifact: true });
  assert.equal(await gate.permitReceiptPreflight(owner, item.claim), true, label);
  const before = { ...item.row };
  mutate(item.row);
  assert.equal(await gate.permitReceiptPost(owner, item.claim), false, label);
  Object.assign(item.row, before);
  liveScope = owner; lockFailure = dbFailure = lostGateCommit = duplicateRead = false;
  assert.equal(await gate.permitReceiptPost(owner, item.claim), false, "Cannot rearm: " + label);
}
item = await finished();
liveScope = null;
assert.equal(await gate.permitReceiptPreflight(owner, item.claim), false);
liveScope = owner;
assert.equal(await gate.permitReceiptPreflight(owner, item.claim), false);
assert.equal(await gate.permitReceiptPost(owner, item.claim), false);
console.log("Verified linear claim/finish capability, exact native locked row and DB clock, single final permit, no restart/clone/uncertainty rearm.",
  { claims, finishes, selects });
