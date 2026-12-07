// Dormant reprojectCurrent callback for createComplaintReleaseDependencies.
// Not itself a release authority: the owning coordinator must independently
// authenticate every publication and recheck its exact immutable graph.
import type { Client } from "pg";
import type { AuthLifecycleTransaction } from "../auth/lifecycle-transaction.server";
import { isBoundOwner } from "../authorization/owner";
import { readNativeInitialComplaintInspection } from "./complaint-native-read.server";

type Obj = Record<string, unknown>;
type Scope = Readonly<{ grantId: string; userId: string; sessionId: string }>;
type PlannerInput = Readonly<{ version: 1; tool: string; requestId: string; arguments: Obj }>;
type PlannerContext = Scope & { inspect(input: unknown): Promise<unknown>; artifact(id: string): Promise<unknown> };
type Planner = (request: PlannerInput, context: PlannerContext) => Promise<unknown>;
const inspectTool = "inspect_decide_complaint", prepareTool = "prepare_task", statusTool = "read_task_status";
const uuid = (value: unknown): value is string => typeof value === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 &&
  value.length <= 512 && value.trim() === value;
const obj = (value: unknown): value is Obj => value !== null && typeof value === "object" &&
  Object.getPrototypeOf(value) === Object.prototype;
const exact = (value: unknown, keys: readonly string[]): value is Obj => obj(value) &&
  Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
function request(value: unknown, tool: string): value is PlannerInput {
  return exact(value, ["version", "tool", "requestId", "arguments"]) && value.version === 1 &&
    value.tool === tool && uuid(value.requestId) && obj(value.arguments);
}
function iso(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
function canonical(value: unknown, depth = 0): string {
  if (depth > 32) throw new TypeError("Unsupported task release data");
  if (obj(value)) return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" +
    canonical(value[key], depth + 1)).join(",") + "}";
  if (Array.isArray(value) && Object.keys(value).length === value.length)
    return "[" + Array.from(value, item => canonical(item, depth + 1)).join(",") + "]";
  if (value === null || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) return JSON.stringify(value);
  throw new TypeError("Unsupported task release data");
}
function equal(a: unknown, b: unknown) {
  const left = canonical(a), right = canonical(b);
  return Buffer.byteLength(left, "utf8") <= 65_536 && left === right;
}

/**
 * The owning coordinator has already validated and fresh-read-back the exact
 * scope/root/dependency set out of transaction and re-locked authorization.
 * Keep this callback private. Installing it alone does not admit or release
 * anything. The planner is the pinned pure single-complaint planner, not an
 * arbitrary or model-selected resolver. No client factory is accepted.
 */
export function createNativeComplaintTaskReprojector(options: {
  client: Client;
  lifecycle: AuthLifecycleTransaction;
  ownerUserId: string;
  planner: Planner;
}) {
  const { client, lifecycle, ownerUserId, planner } = options;
  if (typeof planner !== "function" || !id(ownerUserId)) throw new TypeError("Missing native reconstruction contract");

  return async function reprojectCurrent(connection: Client, expected: Scope, data: unknown): Promise<boolean> {
    if (connection !== client || !exact(expected, ["grantId", "userId", "sessionId"]) ||
        !id(expected.grantId) || !id(expected.userId) || !id(expected.sessionId) ||
        !isBoundOwner(expected.userId, ownerUserId) ||
        !exact(data, ["root", "prepare", "inspection"]) ||
        !exact(data.prepare, ["request", "result", "artifact"]) ||
        !exact(data.inspection, ["request", "result", "artifact"]) || !obj(data.root)) return false;
    const scope = Object.freeze({ grantId: expected.grantId, userId: expected.userId, sessionId: expected.sessionId });
    const { root, prepare, inspection } = data;
    try {
      lifecycle.assertConnection(connection);
      if (!lifecycle.ownsCurrentWork()) return false;
      const isolation = (await client.query<{ transaction_isolation: string }>("show transaction_isolation")).rows;
      if (isolation.length !== 1 || !["repeatable read", "serializable"].includes(isolation[0]?.transaction_isolation)) return false;

      if (!request(inspection.request, inspectTool) || !request(prepare.request, prepareTool) ||
          !exact(inspection.artifact, ["kind", "inspectionId", "observedAt", "args", "baseline"]) ||
          inspection.artifact.kind !== "inspection" || !uuid(inspection.artifact.inspectionId) ||
          !iso(inspection.artifact.observedAt) || !exact(prepare.artifact, ["kind", "taskId", "digest", "step"]) ||
          prepare.artifact.kind !== "task" || !uuid(prepare.artifact.taskId) ||
          !equal(prepare.artifact.step, inspection.artifact) ||
          !equal(prepare.request.arguments, { mode: "single", targets: [{ steps: [inspection.artifact.inspectionId] }] })) return false;

      const inspectionId = inspection.artifact.inspectionId, taskId = prepare.artifact.taskId;
      const withArtifact = Object.hasOwn(root, "artifact");
      if (root.tool === prepareTool) {
        if (!exact(root, ["tool", "request", "result", ...(withArtifact ? ["artifact"] : [])]) ||
            !equal(root.request, prepare.request) ||
            (withArtifact && !equal(root.artifact, prepare.artifact))) return false;
      } else if (root.tool === statusTool) {
        if (!exact(root, ["tool", "request", "result"]) || !request(root.request, statusTool) ||
            !equal(root.request.arguments, { taskId })) return false;
      } else return false;
      if (!request(root.request, root.tool)) return false;

      const native = await readNativeInitialComplaintInspection(client, scope.userId, ownerUserId,
        inspection.request.arguments, (_status, code) => new Error(code));
      if (!equal(native.args, inspection.artifact.args) || !equal(native.baseline, inspection.artifact.baseline)) return false;

      // A planner rerun uses one frozen native snapshot collected through the
      // same client. It can ask for exactly this inspected input and task.
      const originalArgs = Object.freeze(structuredClone(inspection.request.arguments));
      const args = Object.freeze(structuredClone(native.args));
      const baseline = Object.freeze(structuredClone(native.baseline));
      const taskArtifact = structuredClone(prepare.artifact);
      const ctx: PlannerContext = Object.freeze({
        ...scope,
        async inspect(input: unknown) {
          if (!equal(input, args) && !equal(input, originalArgs)) throw new Error("Unexpected native inspection replay");
          return { args: structuredClone(args), baseline: structuredClone(baseline) };
        },
        async artifact(artifactId: string) {
          return artifactId === taskId ? structuredClone(taskArtifact) : null;
        },
      });
      const liveInspection = await planner(inspection.request, ctx);
      if (!exact(liveInspection, ["result", "artifact"]) || !obj(liveInspection.result) ||
          !obj(liveInspection.result.inspection) || !obj(liveInspection.artifact) ||
          liveInspection.result.status !== "read-ok" || !uuid(liveInspection.artifact.inspectionId) ||
          !iso(liveInspection.artifact.observedAt) ||
          !equal(inspection.artifact, { ...liveInspection.artifact, inspectionId, observedAt: inspection.artifact.observedAt }) ||
          !equal(inspection.result, { ...liveInspection.result, inspection: {
            ...liveInspection.result.inspection, inspectionId, observedAt: inspection.artifact.observedAt,
          } })) return false;

      // read_task_status revalidates the original task's canonical digest and
      // reconstructs its display from the exact inspected step. The callback
      // returns authorization only; the ledger returns the original receipt.
      const replay = await planner({
        version: 1, tool: statusTool, requestId: root.request.requestId, arguments: { taskId },
      }, ctx);
      return exact(replay, ["result", "artifact"]) && replay.artifact === null && obj(replay.result) &&
        replay.result.status === "read-ok" && replay.result.code === "prepared" &&
        equal(root.result, replay.result) &&
        equal(prepare.result, { ...replay.result, requestId: prepare.request.requestId }) &&
        lifecycle.ownsCurrentWork();
    } catch {
      return false;
    }
  };
}
