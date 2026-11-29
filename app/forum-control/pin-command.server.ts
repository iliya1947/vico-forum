import type { TopicPinPreparation } from "../../db/forum-repository";
import { sha256Text } from "../localization/fingerprint";
import { canonicalJson, exactKeys, isRecord, isTransportUuid } from "./transport-wire.server";
import { isValidInspectionInput } from "./inspection-tool-contract";
import { parseWriteStepInput, type WriteStepInput } from "./write-tool-contract";

export const pinWriteTools = ["pin_topic", "unpin_topic"] as const;
export type PinWriteTool = typeof pinWriteTools[number];
export function isPinWriteTool(value: unknown): value is PinWriteTool {
  return value === "pin_topic" || value === "unpin_topic";
}

export interface PinWriteRequest {
  readonly version: 1;
  readonly tool: PinWriteTool;
  readonly requestId: string;
  readonly arguments: WriteStepInput;
}

export function isPinWriteRequest(value: unknown): value is PinWriteRequest {
  if (!exactKeys(value, ["version", "tool", "requestId", "arguments"]) || value.version !== 1 ||
      !isPinWriteTool(value.tool) || !isTransportUuid(value.requestId)) return false;
  const step = parseWriteStepInput(value.arguments);
  // Only an immutable single-step task is dispatchable in Stage D.
  return !!step && step.targetIndex === 0 && step.stepIndex === 0;
}

const pinFields = ["topicId", "titleRevisionId", "sectionId", "visibilityVersion", "locationVersion", "isPinned", "pinPosition"] as const;
const nonblank = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const decimal = (value: unknown): value is string => typeof value === "string" &&
  /^(0|[1-9][0-9]{0,18})$/.test(value) && String(BigInt(value)) === value && BigInt(value) <= 9223372036854775807n;

function pinBaseline(value: unknown): TopicPinPreparation | null {
  if (!Array.isArray(value) || value.length !== pinFields.length) return null;
  const fields: Record<string, unknown> = Object.create(null);
  for (const condition of value) {
    if (!exactKeys(condition, ["name", "value"]) || typeof condition.name !== "string" ||
        !pinFields.some(field => field === condition.name) || Object.hasOwn(fields, condition.name)) return null;
    fields[condition.name] = condition.value;
  }
  if (!exactKeys(fields, pinFields) || !nonblank(fields.topicId) || !nonblank(fields.titleRevisionId) ||
      !nonblank(fields.sectionId) || typeof fields.visibilityVersion !== "number" ||
      !Number.isInteger(fields.visibilityVersion) || fields.visibilityVersion < 0 || fields.visibilityVersion > 2147483647 ||
      !decimal(fields.locationVersion) || !decimal(fields.pinPosition) || typeof fields.isPinned !== "boolean") return null;
  return {
    topicId: fields.topicId, titleRevisionId: fields.titleRevisionId, sectionId: fields.sectionId,
    visibilityVersion: fields.visibilityVersion, locationVersion: fields.locationVersion,
    isPinned: fields.isPinned, pinPosition: fields.pinPosition,
  };
}

/** Resolve only the original server-owned immutable manifest. Its digest is
 * recomputed at registration and under the locked execution admission. No
 * transport field can replace the target, arguments or expected state. */
export async function preparedPin(value: unknown, grantId: string, taskId: string,
  tool: PinWriteTool): Promise<TopicPinPreparation | null> {
  if (!exactKeys(value, ["taskId", "digest", "mode", "targets"]) || value.taskId !== taskId ||
      !isTransportUuid(taskId) || typeof value.digest !== "string" || value.digest.length !== 64 || !/^[0-9a-f]{64}$/.test(value.digest) ||
      value.mode !== "single" || !Array.isArray(value.targets) || value.targets.length !== 1) return null;
  if (value.digest !== await sha256Text(canonicalJson({ version: 1, grantId, mode: value.mode, targets: value.targets }))) return null;
  const group: unknown = value.targets[0];
  if (!exactKeys(group, ["targetIndex", "steps"]) || group.targetIndex !== 0 ||
      !Array.isArray(group.steps) || group.steps.length !== 1) return null;
  const step: unknown = group.steps[0];
  if (!isRecord(step) || step.op !== tool || !isTransportUuid(step.inspectionId) ||
      (step.after !== undefined && (!Array.isArray(step.after) || step.after.length !== 0)) ||
      !isValidInspectionInput(tool, step.args) || !isRecord(step.args) || !nonblank(step.args.topicId) ||
      !exactKeys(step.target, ["kind", "id"]) || step.target.kind !== "topic" || step.target.id !== step.args.topicId) return null;
  const baseline = pinBaseline(step.preconditions);
  return baseline?.topicId === step.args.topicId ? baseline : null;
}
