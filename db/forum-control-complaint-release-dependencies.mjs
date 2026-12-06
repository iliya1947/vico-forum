// Dormant coordination only. No route, write capability, schema change, or network client.
import { createHash } from "node:crypto";

const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const digestString = value => typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
const comment = value => typeof value === "string" && /^[1-9][0-9]{0,19}$/u.test(value) &&
  Number.isSafeInteger(Number(value)) && String(Number(value)) === value;
const epoch = value => typeof value === "string" && /^\d{1,12}(?:\.\d{1,6})?$/u.test(value);
const identity = value => typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
const bound = (text,max=65_536) => Buffer.byteLength(text,"utf8") <= max;
const keyList = ["caseId","caseVersion","caseState","targetId","initialDecisionId","initialOutcome",
  "priorityOverride","appeals","reasons","recipientCount","settingsVersion","weights"];
const inspectTool = "inspect_decide_complaint";
const prepareTool = "prepare_task";
const statusTool = "read_task_status";
const projectionKey = "inspection";

function canonical(value, depth=0) {
  if (depth > 32) throw new TypeError("Invalid retained Complaint graph");
  if (Array.isArray(value) && Object.keys(value).length === value.length)
    return "[" + Array.from(value,item => canonical(item,depth+1)).join(",") + "]";
  if (record(value)) return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key],depth+1)).join(",") + "}";
  if (value === null || typeof value === "boolean" || typeof value === "string" ||
      (typeof value === "number" && Number.isFinite(value))) return JSON.stringify(value);
  throw new TypeError("Invalid retained Complaint payload");
}
const hash = value => createHash("sha256").update(canonical(value)).digest("hex");
const equal = (a,b) => canonical(a) === canonical(b);
const copy = value => structuredClone(value);
function scopeOf(value) {
  if (!record(value) || ![value.grantId,value.userId,value.sessionId].every(identity)) return null;
  return Object.freeze({ grantId:value.grantId, userId:value.userId, sessionId:value.sessionId });
}
const sameScope = (a,b) => b?.grantId === a.grantId && b.userId === a.userId && b.sessionId === a.sessionId;
function accessOf(publication, artifactId) {
  if (!exact(publication,["requestId","ref","commentId"]) || !uuid(publication.requestId) || !uuid(publication.ref) ||
      !comment(publication.commentId) || (artifactId !== null && !uuid(artifactId))) return null;
  return Object.freeze({ publication:Object.freeze({ ...publication }), artifactId });
}
const publicationOf = row => Object.freeze({ requestId:row.id, ref:row.receipt_ref, commentId:row.receipt_comment_id });
const allowedTool = tool => [inspectTool,prepareTool,statusTool].includes(tool);
const reqFields = "id,receipt_ref,receipt_comment_id,tool,input,digest,outcome,outcome_code,result,artifact_id,artifact," +
  "extract(epoch from expires_at)::text as request_expires," +
  "extract(epoch from artifact_expires_at)::text as artifact_expires," +
  "expires_at>clock_timestamp() as request_live,artifact_expires_at>clock_timestamp() as artifact_live";
const scopeWhere = "grant_id=$1 and owner_id=$2 and session_id=$3";

/**
 * transact: short native scoped discovery transaction, never wraps readback.
 * lockGrant: recheck exact native Owner/source session, active grant, resource
 * and managed client on the passed connection before any ledger lookup.
 * assertOwningRelease: true only in the owning repeatable-read/serializable
 * release transaction on the identical native client used by reproject.
 * assertOutsideTransaction: true only when no native transaction is active.
 * verifyPublication(proof, evidence): native bridge fresh App observation;
 * evidenceFor is bridge.forReceiptReadback, not a cached boolean or ACK.
 * validate uses exact read-tool schemas, synchronous and nonmutating.
 * reprojectCurrent is the native in-transaction authority; it compares the
 * current exact inspection/private baseline and reconstructed page/digest to
 * these original snapshots, without new DB pool, network, or domain writes.
 *
 * This coordinator is NOT a ledger release interface. The caller must use it
 * from its ledger's release authorizer, still enforce the root's independent
 * publication and result binding, and return only the original immutable
 * receipt. No payload or private graph is returned from public methods.
 */
export function createComplaintReleaseDependencies({ transact, lockGrant, assertOwningRelease,
  assertOutsideTransaction, verifyPublication, evidenceFor, validate, reprojectCurrent,
  now=() => performance.now(), maxAgeMs=15_000 }) {
  if ([transact,lockGrant,assertOwningRelease,assertOutsideTransaction,verifyPublication,evidenceFor,validate,
    reprojectCurrent,now].some(fn => typeof fn !== "function") ||
    !Number.isSafeInteger(maxAgeMs) || maxAgeMs < 1 || maxAgeMs > 15_000) throw new TypeError("Invalid native task-release contract");
  const plans = new WeakMap(), verified = new WeakMap();
  const marker = () => Object.freeze(Object.create(null));
  const recent = born => {
    const elapsed = now()-born;
    return Number.isFinite(born) && Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= maxAgeMs;
  };

  async function lookup(db,scope,id,usingArtifact) {
    const result = await db.query("select " + reqFields + " from forum_control_request where " + scopeWhere +
      (usingArtifact ? " and artifact_id=$4" : " and id=$4") +
      " and accepted_at is not null and started_at is not null and finished_at is not null and receipt_comment_id is not null",
    [scope.grantId,scope.userId,scope.sessionId,id]);
    const row = result.rows[0];
    if (result.rows.length !== 1 || !row || !uuid(row.id) || !uuid(row.receipt_ref) || !comment(row.receipt_comment_id) ||
        (usingArtifact ? row.artifact_id !== id || row.artifact_live !== true : row.id !== id) ||
        !allowedTool(row.tool) || !record(row.input) || !digestString(row.digest) || !record(row.result) ||
        row.outcome !== "read-ok" || row.result.status !== "read-ok" || row.result.code !== row.outcome_code ||
        row.result.requestId !== row.id || !epoch(row.request_expires) ||
        !bound(canonical(row.result)) || !bound(canonical(row.artifact))) return null;
    const request = { version:1, tool:row.tool, requestId:row.id, arguments:row.input };
    if (!bound(canonical(request)) || hash(request) !== row.digest ||
        validate("input",row.tool,row.input) !== true || validate("output",row.tool,row.result) !== true) return null;
    return { row, request };
  }

  const requireArtifact = node => node.row.artifact_live === true && uuid(node.row.artifact_id) &&
    epoch(node.row.artifact_expires);
  function retainedInspection(node,id) {
    const { row, request } = node, step = row.artifact, visible = row.result[projectionKey];
    const args = request.arguments;
    return row.tool === inspectTool && row.outcome_code === "inspection" && row.result.op === "decide_complaint" &&
      row.artifact_id === id && requireArtifact(node) &&
      exact(args,["caseId","reasoning","outcome"]) && typeof args.caseId === "string" && typeof args.reasoning === "string" &&
      exact(step,["kind","inspectionId","observedAt","args","baseline"]) && step.kind === "inspection" &&
      step.inspectionId === id && exact(step.baseline,keyList) &&
      equal(step.args,{ caseId:args.caseId.trim(), reasoning:args.reasoning.trim(), outcome:args.outcome }) &&
      record(visible) && visible.inspectionId === id && equal(visible.args,step.args) && visible.observedAt === step.observedAt;
  }

  // Version-1 planner structure: the digest covers the full private baseline,
  // the visible step comes from its own independently published receipt.
  function matchesTask(node,inspection,scope) {
    const { row,request } = node, artifact = row.artifact, step = inspection.row.artifact;
    const display = inspection.row.result.inspection, { arguments:args } = request;
    if (row.tool !== prepareTool || row.outcome_code !== "prepared" || !requireArtifact(node) ||
        !exact(artifact,["kind","taskId","digest","step"]) || artifact.kind !== "task" ||
        artifact.taskId !== row.artifact_id || !digestString(artifact.digest) || !equal(artifact.step,step) ||
        !exact(args,["mode","targets"]) || args.mode !== "single" || !Array.isArray(args.targets) ||
        args.targets.length !== 1 || !exact(args.targets[0],["steps"]) || !Array.isArray(args.targets[0].steps) ||
        args.targets[0].steps.length !== 1 || args.targets[0].steps[0] !== step.inspectionId) return false;
    const full = { ...display, preconditions:keyList.map(name => ({ name,value:step.baseline[name] })),
      dependencies:["case:"+step.args.caseId] };
    const digest = hash({ version:1,grantId:scope.grantId,mode:"single",targets:[{targetIndex:0,steps:[full]}] });
    return artifact.digest === digest && equal(row.result.task,{ taskId:artifact.taskId,digest,mode:"single",totalTargets:1,
      targets:[{ targetIndex:0,steps:[display] }],nextCursor:null });
  }

  async function collect(db,scope,access) {
    const root = await lookup(db,scope,access.publication.requestId,false);
    if (!root || !equal(publicationOf(root.row),access.publication) ||
        (access.artifactId === null ? root.row.request_live !== true :
          root.row.artifact_id !== access.artifactId || !requireArtifact(root))) return null;
    const byStatus = root.row.tool === statusTool;
    if (!byStatus && root.row.tool !== prepareTool) return null;
    let prepare = root;
    if (byStatus) {
      const args = root.request.arguments;
      if (access.artifactId !== null || !exact(args,["taskId"]) || !uuid(args.taskId) ||
          root.row.artifact_id !== null || root.row.artifact !== null || root.row.outcome_code !== "prepared") return null;
      prepare = await lookup(db,scope,args.taskId,true);
      if (!prepare || prepare.row.tool !== prepareTool || !equal(root.row.result.task,prepare.row.result.task)) return null;
    }
    const args = prepare.request.arguments;
    if (!exact(args,["mode","targets"]) || args.mode !== "single" || !Array.isArray(args.targets) || args.targets.length !== 1 ||
        !exact(args.targets[0],["steps"]) || !Array.isArray(args.targets[0].steps) || args.targets[0].steps.length !== 1 ||
        !uuid(args.targets[0].steps[0])) return null;
    const id = args.targets[0].steps[0];
    const inspection = await lookup(db,scope,id,true);
    if (!inspection || !retainedInspection(inspection,id) || !matchesTask(prepare,inspection,scope)) return null;
    const nodes = byStatus ? [root,prepare,inspection] : [root,inspection];
    const identities = nodes.flatMap(n => [n.row.id,...(n.row.artifact_id === null ? [] : [n.row.artifact_id])]);
    if (new Set(identities).size !== identities.length ||
        new Set(nodes.map(n => n.row.receipt_ref)).size !== nodes.length ||
        new Set(nodes.map(n => n.row.receipt_comment_id)).size !== nodes.length) return null;
    // No private artifact/hash in outward coordinates; full canonical hashes,
    // including both expiry timestamps and the original result, stay opaque.
    const coordinates = nodes.map((n,index) => Object.freeze({
      role:index === 0 ? "root" : n === inspection ? "inspection" : "prepare",
      publication:publicationOf(n.row),
      artifactId:index === 0 ? access.artifactId : n.row.artifact_id,
      expiresEpoch:index === 0 && access.artifactId === null ? n.row.request_expires : n.row.artifact_expires,
    }));
    const signature = hash(nodes.map(({ row,request }) => ({ request, digest:row.digest,result:row.result,
      artifactId:row.artifact_id,artifact:row.artifact,publication:publicationOf(row),
      requestExpiry:row.request_expires,artifactExpiry:row.artifact_expires })));
    return { root,prepare,inspection,coordinates:Object.freeze(coordinates),signature };
  }

  return Object.freeze({
    async discover(expected,publication,artifactId=null) {
      const scope = scopeOf(expected), access = accessOf(publication,artifactId), born = now();
      if (!scope || !access) return null;
      try {
        const collected = await transact(async db =>
          sameScope(scope,await lockGrant(db,scope)) ? collect(db,scope,access) : null);
        if (!collected || !recent(born)) return null;
        const plan = marker();
        plans.set(plan,{ scope,access,born,coordinates:collected.coordinates,signature:collected.signature });
        return Object.freeze({ plan,coordinates:collected.coordinates });
      } catch { return null; }
    },

    async verifyOutsideTransaction(plan) {
      const item = plans.get(plan);
      if (!item) return null;
      plans.delete(plan);
      try {
        for (const { publication } of item.coordinates) {
          if (!recent(item.born) || await assertOutsideTransaction() !== true ||
              await verifyPublication(Object.freeze({ kind:"receipt",...publication }),evidenceFor(publication)) !== true)
            return null;
        }
        if (!recent(item.born)) return null;
        const attestation = marker();
        verified.set(attestation,item);
        return attestation;
      } catch { return null; }
    },

    async authorizeRelease(db,expected,publication,artifactId,snapshot,attestation) {
      const item = verified.get(attestation);
      if (!item) return false;
      verified.delete(attestation);
      try {
        const scope = scopeOf(expected), access = accessOf(publication,artifactId);
        if (!scope || !access || !sameScope(item.scope,scope) || !equal(item.access,access) || !recent(item.born) ||
            await assertOwningRelease(db,scope) !== true || !sameScope(scope,await lockGrant(db,scope))) return false;
        const current = await collect(db,scope,access);
        if (!current || current.signature !== item.signature) return false;
        const { root,prepare,inspection } = current;
        const exactRoot = { tool:root.row.tool,request:root.request,result:root.row.result,
          ...(artifactId === null ? {} : { artifact:root.row.artifact }) };
        if (!equal(snapshot,exactRoot)) return false;
        // Individual original snapshots reach only the trusted native checker,
        // on the same client. It returns a boolean, never a substitute page.
        const nativeInput = copy({ root:exactRoot,
          prepare:{ request:prepare.request,result:prepare.row.result,artifact:prepare.row.artifact },
          inspection:{ request:inspection.request,result:inspection.row.result,artifact:inspection.row.artifact } });
        if (await reprojectCurrent(db,scope,nativeInput) !== true || !sameScope(scope,await lockGrant(db,scope))) return false;
        const final = await collect(db,scope,access);
        return recent(item.born) && final?.signature === item.signature;
      } catch { return false; }
    },
  });
}
