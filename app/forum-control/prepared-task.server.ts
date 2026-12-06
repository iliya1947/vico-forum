import { sha256Text } from "../localization/fingerprint";
import { normalizeForumInspectionArguments } from "./forum-inspection-arguments.server";
import { hasOverlappingHelpTerminalClaims } from "./help-terminal-preparation";
import { createdIdReference, isValidInspectionInput } from "./inspection-tool-contract";
import { isValidPrepareTaskInput } from "./read-tool-contract";
import { canonicalJson, exactKeys, isRecord, isTransportUuid } from "./transport-wire.server";
import { isWriteToolName, type WriteToolName } from "./write-tool-contract";

export type TaskCondition = { name: string; value: string | number | boolean | null };
export interface TaskSnapshot {
  target: { kind: string; id: string };
  preconditions: TaskCondition[];
  consequences: string[];
  dependencies: string[];
}
export interface PreparedStep extends TaskSnapshot {
  inspectionId: string;
  op: WriteToolName;
  args: Record<string, unknown>;
  summary: string;
  observedAt: string;
  after?: number[];
}
export interface PreparedTarget { targetIndex: number; steps: PreparedStep[] }
export interface PreparedManifest {
  taskId: string;
  digest: string;
  mode: "single" | "compound" | "bulk";
  targets: PreparedTarget[];
}

const nonempty = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(nonempty);

// Authorization writes invalidate the global revision read by measure preparation.
// Two measure reads of that revision are not a dependency on each other.
export const authorizationReadDependency = "authorization:read";
// Move reads the shared container baseline but writes only its own topic.
export const forumStructureReadDependency = "forum-structure:read";
export function taskDependenciesConflict(left: Iterable<string>, right: readonly string[]): boolean {
  const pairs = [[authorizationReadDependency, "authorization"], ["complaint-priority-settings:read", "complaint-priority-settings"],
    [forumStructureReadDependency, "forum-structure"]] as const;
  return Array.from(left).some(key => {
    const read = pairs.find(([name]) => name === key);
    if (read) return right.includes(read[1]);
    return right.includes(key) || pairs.some(([readKey, writeKey]) => key === writeKey && right.includes(readKey));
  });
}

function conditions(value: unknown): value is TaskCondition[] {
  return Array.isArray(value) && value.length <= 50 && value.every(condition =>
    exactKeys(condition, ["name", "value"]) && nonempty(condition.name) &&
    (condition.value === null || typeof condition.value === "string" ||
      typeof condition.value === "boolean" || Number.isSafeInteger(condition.value))) &&
    new Set(value.map(condition => condition.name)).size === value.length;
}

function isStep(value: unknown): value is PreparedStep {
  if (!isRecord(value) || !exactKeys(value, ["inspectionId", "op", "args", "summary", "observedAt", "target",
      "preconditions", "consequences", "dependencies", ...(Object.hasOwn(value, "after") ? ["after"] : [])]) ||
      !isTransportUuid(value.inspectionId) || !isWriteToolName(value.op) ||
      !isRecord(value.args) || !isValidInspectionInput(value.op, value.args) ||
      !nonempty(value.summary) || typeof value.observedAt !== "string" || !Number.isFinite(Date.parse(value.observedAt)) ||
      !exactKeys(value.target, ["kind", "id"]) || !nonempty(value.target.kind) || !nonempty(value.target.id) ||
      !conditions(value.preconditions) || !strings(value.consequences) || !strings(value.dependencies)) return false;
  try {
    if (canonicalJson(normalizeForumInspectionArguments(value.op, value.args)) !== canonicalJson(value.args)) return false;
  } catch { return false; }
  return value.after === undefined || (Array.isArray(value.after) && value.after.every(index =>
    typeof index === "number" && Number.isSafeInteger(index) && index >= 0));
}

/** Decode the same closed immutable artifact emitted by Stage C preparation.
 * The digest covers the complete task, not a selected page or a replacement
 * step. Validate ordering and independence before any caller selects a step. */
export async function readPreparedTask(value: unknown, grantId: string, taskId: string): Promise<PreparedManifest | null> {
  if (!exactKeys(value, ["taskId", "digest", "mode", "targets"]) || value.taskId !== taskId ||
      !isTransportUuid(taskId) || typeof value.digest !== "string" || value.digest.length !== 64 ||
      !/^[0-9a-f]{64}$/.test(value.digest) ||
      (value.mode !== "single" && value.mode !== "compound" && value.mode !== "bulk") ||
      !Array.isArray(value.targets) || value.targets.length < 1 || value.targets.length > 100) return null;
  const targets: PreparedTarget[] = [];
  const priorResources = new Set<string>();
  const identities = new Set<string>();
  let totalSteps = 0;
  for (const [targetIndex, group] of value.targets.entries()) {
    if (!exactKeys(group, ["targetIndex", "steps"]) || group.targetIndex !== targetIndex ||
        !Array.isArray(group.steps) || group.steps.length < 1 || group.steps.length > 100) return null;
    totalSteps += group.steps.length;
    if (totalSteps > 100) return null;
    const steps: PreparedStep[] = [];
    const groupResources = new Set<string>();
    for (const step of group.steps) {
      if (!isStep(step)) return null;
      const identity = canonicalJson([step.op, step.args]);
      if (identities.has(identity)) return null;
      identities.add(identity);
      const reference = createdIdReference(step.op, step.args);
      if (reference && !steps.some(previous => previous.inspectionId === reference.inspectionId && previous.op === reference.producer)) return null;
      const after = steps.flatMap((previous, index) =>
        taskDependenciesConflict(previous.dependencies, step.dependencies) || reference?.inspectionId === previous.inspectionId ? [index] : []);
      if (canonicalJson(step.after ?? []) !== canonicalJson(after)) return null;
      if (value.mode === "bulk" && taskDependenciesConflict(priorResources, step.dependencies)) return null;
      step.dependencies.forEach(resource => groupResources.add(resource));
      steps.push(step);
    }
    if (hasOverlappingHelpTerminalClaims(steps)) return null;
    groupResources.forEach(key => priorResources.add(key));
    targets.push({ targetIndex, steps });
  }
  if (!isValidPrepareTaskInput({ mode: value.mode, targets: targets.map(group => ({
    steps: group.steps.map(step => step.inspectionId),
  })) })) return null;
  if (value.digest !== await sha256Text(canonicalJson({ version: 1, grantId, mode: value.mode, targets }))) return null;
  return { taskId, digest: value.digest, mode: value.mode, targets };
}
