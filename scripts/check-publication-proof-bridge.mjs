import assert from "node:assert/strict";
import { createForumControlPublicationBridge } from "../app/forum-control/publication-proof-bridge.mjs";

const rid = "a1234567-1234-1234-1234-123456789abc";
const reqRef = "b1234567-1234-1234-1234-123456789abc";
const recRef = "c1234567-1234-1234-1234-123456789abc";
const deliveryId = "d1234567-1234-1234-1234-123456789abc";
const raw = new Request("https://forum.test/api/forum-control/webhook", { method: "POST", body: "exact bytes" });
const webhook = { deliveryId, commentId: "42", envelope: { version: 1, kind: "request", requestId: rid, ref: reqRef } };
const receipt = { requestId: rid, ref: recRef, commentId: "43" };
const expectedReceipt = { kind: "receipt", ...receipt };
const calls = [];
let observation = true;
let webhookReply = webhook;
const dependencies = {
  async verifyRequestWebhook(request) { return request === raw ? webhookReply : null; },
  async verifyComment(commentId, envelope) {
    calls.push([commentId, envelope]);
    if (observation instanceof Error) throw observation;
    return observation;
  },
};
assert.throws(() => createForumControlPublicationBridge({}), /verifiers/);
const bridge = createForumControlPublicationBridge(dependencies);
assert.equal(await bridge.fromRequestWebhook({ status: 202, ...webhook }), null);
assert.equal(await bridge.fromRequestWebhook(raw.clone()), null);
webhookReply = { ...webhook, envelope: { ...webhook.envelope, kind: "receipt" } };
assert.equal(await bridge.fromRequestWebhook(raw), null);
webhookReply = { ...webhook, commentId: "9007199254740993" };
assert.equal(await bridge.fromRequestWebhook(raw), null);
webhookReply = { ...webhook, envelope: { ...webhook.envelope, body: "extra" } };
assert.equal(await bridge.fromRequestWebhook(raw), null);
webhookReply = webhook;
const observed = await bridge.fromRequestWebhook(raw);
assert.equal(observed.deliveryId, deliveryId);
assert.deepEqual(observed.publication, { requestId: rid, ref: reqRef, commentId: "42" });
assert.equal(Object.isFrozen(observed.publication), true);
const expectedRequest = { kind: "request", ...observed.publication };
for (const forged of [undefined, true, { ...webhook }, { status: 201, commentId: "42" }, { ...observed.evidence }])
  assert.equal(await bridge.verifyPublication(expectedRequest, forged), false);
assert.equal(await createForumControlPublicationBridge(dependencies).verifyPublication(expectedRequest, observed.evidence), false);
assert.equal(await bridge.verifyPublication({ ...expectedRequest, ref: recRef }, observed.evidence), false);
assert.equal(await bridge.verifyPublication({ ...expectedRequest, commentId: "43" }, observed.evidence), false);
assert.equal(await bridge.verifyPublication(expectedReceipt, observed.evidence), false);
assert.equal(await bridge.verifyPublication(expectedRequest, observed.evidence), true);
assert.equal(calls.length, 0);
assert.throws(() => bridge.forReceiptReadback({ ...receipt, commentId: "00043" }), /identity/);
assert.throws(() => bridge.forReceiptReadback({ ...receipt, status: 201 }), /identity/);
const candidate = bridge.forReceiptReadback(receipt);
assert.equal(calls.length, 0);
assert.equal(await bridge.verifyPublication(expectedReceipt, { status: 201, commentId: "43" }), false);
assert.equal(await bridge.verifyPublication({ ...expectedReceipt, requestId: deliveryId }, candidate), false);
assert.equal(calls.length, 0);
assert.equal(await bridge.verifyPublication(expectedReceipt, candidate), true);
assert.deepEqual(calls[0], ["43", { version: 1, kind: "receipt", requestId: rid, ref: recRef }]);
observation = false; // comment deleted/changed, or private inbox provenance lost
assert.equal(await bridge.verifyPublication(expectedReceipt, candidate), false);
observation = { success: true, status: 201 }; // transport ACK, not native verified boolean
assert.equal(await bridge.verifyPublication(expectedReceipt, candidate), false);
observation = new Error("GitHub unavailable");
await assert.rejects(bridge.verifyPublication(expectedReceipt, candidate), /unavailable/);
assert.equal(calls.length, 4);
console.log("Publication bridge: exact native webhook, opaque proof, fresh receipt readback and fail-closed ACKs");
