// Dormant per-invocation routing only. No mounted route, ambient grant,
// auth configuration, network client, raw ledger release, or global cache.
import { ForumControlLedgerRejected } from "../../db/forum-control-read-ledger.mjs";

const routes = new Set(["request", "status", "webhook"]);
const scopeFields = ["grantId", "userId", "sessionId"];
const pubFields = ["requestId", "ref", "commentId"];
const metadataFields = ["requestId", "requestRef", "receiptRef"];
const claimFields = [...metadataFields, "digest", "stamp"];
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, fields) => record(value) && Reflect.ownKeys(value).length === fields.length &&
  fields.every(field => Object.hasOwn(Object.getOwnPropertyDescriptor(value, field) ?? {}, "value"));
const text = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const uuid = value => typeof value === "string" && value.length === 36 &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const comment = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const scopeOf = value => exact(value, scopeFields) && scopeFields.every(k => text(value[k]))
  ? Object.freeze({ grantId: value.grantId, userId: value.userId, sessionId: value.sessionId }) : null;
const same = (expected, received, fields) => exact(received, fields) && fields.every(k => expected[k] === received[k]);
const publicationOf = value => exact(value, pubFields) && uuid(value.requestId) && uuid(value.ref) && comment(value.commentId)
  ? Object.freeze({ requestId: value.requestId, ref: value.ref, commentId: value.commentId }) : null;
const metadata = value => exact(value, metadataFields) && metadataFields.every(k => uuid(value[k]));
const marker = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === null &&
  Object.isFrozen(value) && Reflect.ownKeys(value).length === 0;
const denied = () => { throw new ForumControlLedgerRejected("denied"); };
const callable = (object, names) => object && names.every(name => typeof object[name] === "function");

/**
 * Instantiate once per already route-selected original Request. The outer
 * orchestrator still owns HTTP validation and calls reserveIngress first.
 * Each supplied op is trusted: native bearer admission, native proof-first
 * discovery, ordinary scope-bound host, exact provider proof, and actual read
 * ledger constructor (createForumControlReadLedger). Neither host builder
 * mounts anything. assertOutsideTransaction is the outer invocation's native
 * guard, not a value from request headers/body. Layer this narrow ledger
 * through the verified-release adapter, then the receipt-permit wrapper.
 */
export function createComplaintInvocationScope({
  route, request, reserveIngress, admitNativeBearer, discoverWebhook, createOrdinaryHost,
  createClaimLedger, verifyPublication, validate, assertOutsideTransaction,
}) {
  if (!routes.has(route) || !(request instanceof Request) || request.method !== "POST" ||
      [reserveIngress, admitNativeBearer, discoverWebhook, createOrdinaryHost, createClaimLedger,
        verifyPublication, validate, assertOutsideTransaction].some(fn => typeof fn !== "function"))
    throw new TypeError("Incomplete per-invocation Complaint routing");

  let phase = "new", pinned = null, registered = null, claim = null, finished = false;
  let registerUsed = false, postUsed = false, claimUsed = false, finishUsed = false, recordUsed = false;
  let claimTransaction = false;

  function current(expected) {
    if (phase !== "bound" || !pinned || !same(pinned.scope, expected, scopeFields)) return denied();
    return pinned;
  }
  async function outside() {
    return !claimTransaction && await assertOutsideTransaction() === true;
  }
  function finishBinding(scope, webhook) {
    if (phase !== "binding") return null;
    if (!scope) { phase = "closed"; return null; }
    const host = createOrdinaryHost(scope), ledger = host?.ledger;
    if (!callable(host, ["postOnce"]) || !callable(ledger, ["register", "finish", "recordVerifiedReceipt", "locate"]))
      return denied();
    const selected = Object.freeze({
      scope, webhook,
      register: ledger.register.bind(ledger), finish: ledger.finish.bind(ledger),
      recordVerifiedReceipt: ledger.recordVerifiedReceipt.bind(ledger), locate: ledger.locate.bind(ledger),
      postOnce: host.postOnce.bind(host),
    });
    if (phase !== "binding") return null;
    pinned = selected;
    phase = "bound";
    return scope;
  }

  const ledger = Object.freeze({
    async register(expected, input) {
      const fixed = current(expected);
      if (route !== "request" || registerUsed || !record(input) || !uuid(input.requestId)) return denied();
      registerUsed = true;
      const stableInput = structuredClone(input);
      const requestId = stableInput.requestId;
      if (!await outside()) return denied();
      current(fixed.scope);
      const result = await fixed.register(fixed.scope, stableInput);
      current(fixed.scope);
      if (!metadata(result) || result.requestId !== requestId) return denied();
      registered = Object.freeze({ ...result });
      return registered;
    },
    async locate(expected, id, mode = "request") {
      const fixed = current(expected);
      if (!uuid(id) || !((route === "status" && mode === "request") ||
          (route === "webhook" && claim && mode === "artifact"))) return denied();
      if (!await outside()) return denied();
      current(fixed.scope);
      const found = await fixed.locate(fixed.scope, id, mode);
      current(fixed.scope);
      return found;
    },
    async claimVerifiedRequest(expected, candidate, evidence) {
      const fixed = current(expected), found = fixed.webhook;
      if (route !== "webhook" || !found || claimUsed || evidence !== found.evidence ||
          !same(found.publication, candidate, pubFields)) return denied();
      claimUsed = true; // one attempt even after denial or uncertain commit
      if (!await outside()) return denied();
      current(fixed.scope);
      let proofUsed = false, proofAccepted = false, transactionUsed = false, lockUsed = false,
        lockAccepted = false, transactionCompleted = false;
      const native = createClaimLedger({
        // The actual discovered object's stateful one-shot lock is the only
        // claim host. The ordinary ledger never sees claim authority or marker.
        transact: async work => {
          if (!proofAccepted || transactionUsed || claimTransaction) return denied();
          transactionUsed = true;
          if (!await outside() || claimTransaction) return denied();
          current(fixed.scope);
          claimTransaction = true;
          try {
            const value = await found.transact(work);
            transactionCompleted = lockAccepted;
            return value;
          } finally { claimTransaction = false; }
        },
        async lockGrant(db, expectedScope) {
          if (!claimTransaction || lockUsed || !same(fixed.scope, expectedScope, scopeFields)) return null;
          lockUsed = true;
          current(fixed.scope);
          lockAccepted = same(fixed.scope, await found.lockForClaim(db, fixed.scope), scopeFields);
          return lockAccepted ? fixed.scope : null;
        },
        async verifyPublication(tuple, opaque) {
          if (proofUsed || opaque !== found.evidence || !exact(tuple, ["kind", ...pubFields]) ||
              tuple.kind !== "request" || !pubFields.every(key => tuple[key] === found.publication[key])) return false;
          proofUsed = true;
          if (!await outside()) return false;
          current(fixed.scope);
          proofAccepted = await verifyPublication(Object.freeze({ kind: "request", ...found.publication }), found.evidence) === true;
          return proofAccepted;
        },
        validate, authorizeProjection: () => false,
      });
      if (!callable(native, ["claimVerifiedRequest"])) return denied();
      const selected = await native.claimVerifiedRequest(fixed.scope, found.publication, found.evidence);
      current(fixed.scope);
      const original = selected?.claim;
      if (!transactionCompleted || !exact(selected, ["request", "claim"]) || !exact(original, claimFields) || !Object.isFrozen(original) ||
          !uuid(original.receiptRef) || typeof original.digest !== "string" ||
          original.digest.length !== 64 || !/^[0-9a-f]+$/u.test(original.digest) || !text(original.stamp) ||
          original.requestId !== found.publication.requestId || original.requestRef !== found.publication.ref ||
          selected.request?.requestId !== original.requestId) return denied();
      claim = original;
      return selected; // preserve exact Claim object identity for receipt-permit
    },
    async finish(expected, original, result, artifact = null) {
      const fixed = current(expected);
      if (route !== "webhook" || !claim || original !== claim || finishUsed) return denied();
      finishUsed = true;
      if (!await outside()) return denied();
      current(fixed.scope);
      const done = await fixed.finish(fixed.scope, claim, result, artifact);
      current(fixed.scope);
      if (!metadata(done) || !metadataFields.every(key => done[key] === claim[key])) return denied();
      finished = true;
      return done;
    },
    async recordVerifiedReceipt(expected, candidate, evidence) {
      const fixed = current(expected), receipt = publicationOf(candidate);
      if (route !== "webhook" || !finished || recordUsed || !receipt ||
          receipt.requestId !== claim.requestId || receipt.ref !== claim.receiptRef ||
          !marker(evidence) || evidence === fixed.webhook.evidence) return denied();
      recordUsed = true;
      if (!await outside()) return denied();
      current(fixed.scope);
      const done = await fixed.recordVerifiedReceipt(fixed.scope, receipt, evidence);
      current(fixed.scope);
      return done;
    },
  });

  const delivery = Object.freeze({
    async postOnce(expected, value) {
      const fixed = current(expected);
      if (route !== "request" || !registered || postUsed || !same(registered, value, metadataFields)) return denied();
      postUsed = true;
      if (!await outside()) return denied();
      current(fixed.scope);
      const sent = await fixed.postOnce(fixed.scope, registered);
      current(fixed.scope);
      return sent;
    },
    async resolveVerifiedWebhookScope(candidate, evidence) {
      if (route !== "webhook" || phase !== "budgeted") return null;
      phase = "binding"; // do not allow concurrent or alternate binding
      try {
        const publication = publicationOf(candidate);
        if (!publication || !marker(evidence) || !await outside()) { phase = "closed"; return null; }
        if (phase !== "binding") return null;
        const discovered = await discoverWebhook(publication, evidence);
        if (phase !== "binding") return null;
        if (!discovered || discovered.evidence !== evidence || !same(publication, discovered.publication, pubFields) ||
            !callable(discovered, ["transact", "lockForClaim"])) { phase = "closed"; return null; }
        return finishBinding(scopeOf(discovered.scope), Object.freeze({
          publication, evidence, transact: discovered.transact.bind(discovered),
          lockForClaim: discovered.lockForClaim.bind(discovered),
        }));
      } catch { phase = "closed"; return null; }
    },
  });

  return Object.freeze({
    ledger, delivery,
    async reserveIngress(observedRoute) {
      if (observedRoute !== route || phase !== "new") return denied();
      phase = "reserving";
      try {
        const reserved = await reserveIngress(route);
        if (phase !== "reserving") return denied();
        phase = reserved === true ? "budgeted" : "closed";
        return reserved;
      } catch (error) { phase = "closed"; throw error; }
    },
    async admitBearer(observedRequest) {
      if (route === "webhook" || observedRequest !== request || phase !== "budgeted") return null;
      phase = "binding";
      try {
        if (!await outside()) { phase = "closed"; return null; }
        if (phase !== "binding") return null;
        const output = await admitNativeBearer(request);
        return finishBinding(scopeOf(output), null);
      } catch (error) { phase = "closed"; throw error; }
    },
    close() { phase = "closed"; pinned = null; claim = null; registered = null; },
  });
}
