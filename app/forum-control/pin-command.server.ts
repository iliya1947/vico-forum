import type { TopicPinPreparation } from "../../db/forum-repository";
import { exactKeys, isTransportUuid } from "./transport-wire.server";
import { readPreparedTask, type PreparedManifest } from "./prepared-task.server";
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

/** Select only a declared Pin/Unpin step and its exact canonical baseline.
 * No request can supply a replacement target or expected state. */
export function selectPreparedPin(manifest: PreparedManifest, step: WriteStepInput, tool: PinWriteTool): TopicPinPreparation | null {
  if (manifest.taskId !== step.taskId) return null;
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (!selected || selected.op !== tool || !nonblank(selected.args.topicId) ||
      selected.target.kind !== "topic" || selected.target.id !== selected.args.topicId) return null;
  const baseline = pinBaseline(selected.preconditions);
  return baseline?.topicId === selected.args.topicId ? baseline : null;
}

/** Keep Stage D dispatch closed until the ordered Stage E admission is
 * connected. General manifest decoding alone does not authorize a write. */
export async function preparedPin(value: unknown, grantId: string, taskId: string,
  tool: PinWriteTool): Promise<TopicPinPreparation | null> {
  const manifest = await readPreparedTask(value, grantId, taskId);
  return manifest?.mode === "single"
    ? selectPreparedPin(manifest, { taskId, targetIndex: 0, stepIndex: 0 }, tool) : null;
}
