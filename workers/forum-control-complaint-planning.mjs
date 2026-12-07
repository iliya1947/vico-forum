// Inert single-complaint planning core. No transport mount or domain writer.
// The native worker must verify admission and publication before calling it.
import { createHash, randomUUID } from "node:crypto";

export const complaintPlanningTools = Object.freeze([
  "list_complaint_cases", "read_complaint_review", "inspect_decide_complaint", "prepare_task", "read_task_status",
]);
const list = new Set(complaintPlanningTools);
const reads = new Set(complaintPlanningTools.slice(0, 2));
const inspectionTool = "inspect_decide_complaint", operation = "decide_complaint";
const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const record = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const bounded = (value, limit) => Buffer.byteLength(JSON.stringify(value), "utf8") <= limit;
const canonical = value => Array.isArray(value) ? "[" + value.map(canonical).join(",") + "]"
  : record(value) ? "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}"
  : JSON.stringify(value);
const baselineFields = ["caseId","caseVersion","caseState","targetId","initialDecisionId","initialOutcome",
  "priorityOverride","appeals","reasons","recipientCount","settingsVersion","weights"];
const digest = value => createHash("sha256").update(canonical(value)).digest("hex");
const failed = (status, code) => { throw new PlanningError(status, code); };
export class PlanningError extends Error {
  constructor(status, code) {
    if (!["denied", "conflict", "stale", "unavailable"].includes(status) ||
        typeof code !== "string" || !/^[a-z0-9-]{1,80}$/u.test(code)) throw new TypeError("Invalid planning error");
    super(code);
    this.status = status;
    this.code = code;
  }
}

/**
 * Per-call verified context: {grantId, userId, sessionId, project, inspect, artifact}.
 * project() must use the native bounded complaint read/permissions. inspect()
 * must validate and normalize the decision through native permissions/state.
 * It returns {args, baseline} where baseline is the closed private native
 * snapshot. artifact(id) must fetch only a live, provenance-verified snapshot
 * scoped to the exact grant, owner, and original session; misses are null.
 * The caller owns immutable persistence and must recheck admission before
 * releasing output. Neither returned artifact is a receipt or write consent.
 * validate(direction, tool, value) is the exact pinned schema check.
 */
export function createSingleComplaintPlanning(validate) {
  if (typeof validate !== "function") throw new TypeError("Pinned schema validator is required");

  async function inspect(ctx, args) {
    const native = await ctx.inspect(args);
    if (!exact(native, ["args", "baseline"]) || validate("input", inspectionTool, native.args) !== true ||
        !bounded(native.baseline, 16_384) ||
        canonical(native.args) !== canonical({ caseId: args.caseId.trim(), outcome: args.outcome, reasoning: args.reasoning.trim() })) failed("unavailable", "invalid-native-baseline");
    const b = native.baseline;
    if (!exact(b, baselineFields) || b.caseId !== native.args.caseId || !Number.isSafeInteger(b.caseVersion) || b.caseVersion < 1 ||
        b.caseState !== "open" || typeof b.targetId !== "string" || !b.targetId || b.initialDecisionId !== null ||
        b.initialOutcome !== null || ![null,1,2,3].includes(b.priorityOverride) || b.appeals !== "[]" ||
        typeof b.reasons !== "string" || !Number.isSafeInteger(b.recipientCount) || b.recipientCount < 1 ||
        b.settingsVersion !== null || b.weights !== null) failed("unavailable", "invalid-native-baseline");
    return native;
  }

  function visibleStep(saved) {
    const { args, baseline: b, inspectionId, observedAt } = saved;
    return { inspectionId, op: operation, args, observedAt, target: { kind: "complaint-case", id: args.caseId },
      summary: "Record the prepared initial Complaint decision.",
      preconditions: ["caseVersion","caseState","initialDecisionId","initialOutcome"].map(name => ({ name, value: b[name] }))
        .concat([{ name: "currentPriorityOverride", value: b.priorityOverride },
          { name: "notificationRecipients", value: b.recipientCount }]),
      consequences: ["Records the immutable initial Decision and closes this Case; no sanction or content action is performed.",
        "Creates one result notification for each of " + b.recipientCount + " distinct actual reporters/affected author.",
        "The affected author and reporters on this Case can read the Decision reasoning in their protected Case result; it is not public."] };
  }
  function validateStep(step) {
    if (!exact(step, ["kind","inspectionId","observedAt","args","baseline"]) || step.kind !== "inspection" ||
        !uuid(step.inspectionId) || typeof step.observedAt !== "string" ||
        validate("output", inspectionTool, { requestId: step.inspectionId, op: operation, status: "read-ok",
          code: "inspection", inspection: visibleStep(step) }) !== true) failed("unavailable", "invalid-retained-inspection");
  }
  async function assertCurrent(ctx, step) {
    validateStep(step);
    const fresh = await inspect(ctx, step.args);
    if (canonical(fresh) !== canonical({ args: step.args, baseline: step.baseline })) failed("stale", "inspection-changed");
  }
  function taskHash(ctx, step) {
    // Bind the full private baseline, not its displayed subset.
    const target = { targetIndex: 0, steps: [{ ...visibleStep(step),
      preconditions: baselineFields.map(name => ({ name, value: step.baseline[name] })),
      dependencies: ["case:" + step.args.caseId] }] };
    return digest({ version: 1, grantId: ctx.grantId, mode: "single", targets: [target] });
  }
  function taskPage(task) {
    return { taskId: task.taskId, digest: task.digest, mode: "single", totalTargets: 1,
      targets: [{ targetIndex: 0, steps: [visibleStep(task.step)] }], nextCursor: null };
  }

  return async function execute(request, ctx) {
    if (!exact(request, ["version", "tool", "requestId", "arguments"]) || request.version !== 1 ||
        !list.has(request.tool) || !uuid(request.requestId) || !bounded(request, 65_536) ||
        validate("input", request.tool, request.arguments) !== true) return null;
    const { tool, requestId, arguments: args } = request;
    const identity = { requestId, ...(reads.has(tool) ? { op: tool } : tool === inspectionTool ? { op: operation } : {}) };
    const finish = (status, code, detail = {}, artifact = null) => {
      const result = { ...identity, status, code, ...detail };
      if (!bounded(result, 65_536) || validate("output", tool, result) !== true)
        throw new Error("Pinned complaint output contract mismatch");
      return { result, artifact };
    };
    try {
      if (!ctx || ![ctx.grantId, ctx.userId, ctx.sessionId].every(value => typeof value === "string" && value.length > 0))
        return finish("denied", "current-grant-unavailable");
      if (reads.has(tool)) return finish("read-ok", "overview", { result: await ctx.project(tool, args) });
      if (tool === inspectionTool) {
        const native = await inspect(ctx, args);
        const step = { kind: "inspection", inspectionId: randomUUID(), observedAt: new Date().toISOString(), ...native };
        return finish("read-ok", "inspection", { inspection: visibleStep(step) }, step);
      }
      if (tool === "prepare_task") {
        if (args.mode !== "single" || args.targets?.length !== 1 || args.targets[0]?.steps?.length !== 1)
          return finish("conflict", "unsupported-planning-mode");
        const id = args.targets[0].steps[0], step = await ctx.artifact(id);
        if (!step || step.inspectionId !== id) return finish("denied", "inspection-unavailable");
        await assertCurrent(ctx, step);
        const task = { kind: "task", taskId: randomUUID(), digest: taskHash(ctx, step), step };
        return finish("read-ok", "prepared", { task: taskPage(task) }, task);
      }
      if (Object.hasOwn(args, "cursor")) return finish("conflict", "invalid-cursor-or-filter");
      const task = await ctx.artifact(args.taskId);
      if (!task) return finish("denied", "task-unavailable");
      if (!exact(task, ["kind","taskId","digest","step"]) || task.kind !== "task" || task.taskId !== args.taskId)
        return finish("unavailable", "invalid-retained-task");
      await assertCurrent(ctx, task.step);
      if (task.digest !== taskHash(ctx, task.step)) return finish("unavailable", "invalid-retained-task");
      return finish("read-ok", "prepared", { task: taskPage(task) });
    } catch (error) {
      return error instanceof PlanningError ? finish(error.status, error.code)
        : finish("unavailable", "canonical-reader-unavailable");
    }
  };
}
