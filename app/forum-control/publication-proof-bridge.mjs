// Dormant composition bridge. No secret, GitHub client, route or credentials here.
// Inject closures over the exact native GitHub App transport and binding.
// Neither a POST/Webhook ACK, raw event object, nor a persisted comment ID is proof.
const uuid = value => typeof value === "string" && value.length === 36 &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const comment = value => typeof value === "string" &&
  /^[1-9][0-9]{0,19}$/u.test(value) && String(Number(value)) === value &&
  Number.isSafeInteger(Number(value));
const record = value => value !== null && typeof value === "object" &&
  Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const isPublication = value => exact(value, ["requestId", "ref", "commentId"]) &&
  uuid(value.requestId) && uuid(value.ref) && comment(value.commentId);
const same = (expected, actual) => expected.kind === actual.kind &&
  expected.requestId === actual.requestId && expected.ref === actual.ref && expected.commentId === actual.commentId;

/**
 * verifyRequestWebhook(Request) -> null | exact native verified request delivery
 * (deliveryId, commentId, envelope). It must authenticate raw bytes with the
 * host-provisioned webhook secret and exact private App/inbox identities.
 * verifyComment(commentId, envelope) -> boolean is the native App API
 * readback; it must recheck exact current repo/inbox/App provenance and envelope.
 * These are trusted native functions, never caller-provided auth assertions.
 * All methods are for server composition only, not exported on any route.
 */
export function createForumControlPublicationBridge({ verifyRequestWebhook, verifyComment }) {
  if (typeof verifyRequestWebhook !== "function" || typeof verifyComment !== "function")
    throw new TypeError("Complete native publication verifiers required");
  const evidence = new WeakMap();

  function bind(kind, publication) {
    // No fields to reconstruct after serialization; bound to this bridge.
    const marker = Object.freeze(Object.create(null));
    evidence.set(marker, Object.freeze({ kind, ...publication }));
    return marker;
  }

  return Object.freeze({
    async fromRequestWebhook(request) {
      // Pass the original Request, not parsed/re-serialized JSON.
      if (!(request instanceof Request)) return null;
      const verified = await verifyRequestWebhook(request);
      if (!exact(verified, ["deliveryId", "commentId", "envelope"]) || !uuid(verified.deliveryId) ||
          !exact(verified.envelope, ["version", "kind", "requestId", "ref"]) ||
          verified.envelope.version !== 1 || verified.envelope.kind !== "request") return null;
      const publication = Object.freeze({
        requestId: verified.envelope.requestId, ref: verified.envelope.ref, commentId: verified.commentId,
      });
      if (!isPublication(publication)) return null;
      return Object.freeze({ deliveryId: verified.deliveryId, publication, evidence: bind("request", publication) });
    },

    // An opaque candidate for the ledger to verify, NOT a verified result.
    // Reusing a candidate still incurs a fresh App readback on each check.
    forReceiptReadback(publication) {
      if (!isPublication(publication)) throw new TypeError("Invalid receipt readback identity");
      return bind("receipt", Object.freeze({
        requestId: publication.requestId, ref: publication.ref, commentId: publication.commentId,
      }));
    },

    // Exact dependency consumed by createForumControlReadLedger.
    async verifyPublication(expected, marker) {
      if (!exact(expected, ["kind", "requestId", "ref", "commentId"])) return false;
      const bound = evidence.get(marker);
      if (!bound || !same(expected, bound)) return false;
      if (bound.kind === "request") return true; // authenticated raw webhook in this instance
      // Preserve service failures for the host's unavailable/pending handling.
      // No caching of success; revocation/projection still rechecked by ledger.
      return await verifyComment(bound.commentId, Object.freeze({
        version: 1, kind: "receipt", requestId: bound.requestId, ref: bound.ref,
      })) === true;
    },
  });
}
