import type { TopicFlagPreparation } from "../../db/forum-repository";
import { exactKeys, isTransportUuid } from "./transport-wire.server";
import type { PreparedManifest } from "./prepared-task.server";
import { parseWriteStepInput, type WriteStepInput } from "./write-tool-contract";

export const topicFlagWriteTools = ["pin_topic", "unpin_topic", "close_topic", "reopen_topic"] as const;
export type TopicFlagWriteTool = typeof topicFlagWriteTools[number];
export function isTopicFlagWriteTool(value: unknown): value is TopicFlagWriteTool {
  return topicFlagWriteTools.some(tool => tool === value);
}

export function isPinWriteTool(tool: TopicFlagWriteTool): boolean {
  return tool === "pin_topic" || tool === "unpin_topic";
}

export function topicFlagPermission(tool: TopicFlagWriteTool): "forum.topic.pin" | "forum.topic.close" {
  return isPinWriteTool(tool) ? "forum.topic.pin" : "forum.topic.close";
}

export interface TopicFlagWriteRequest {
  readonly version: 1;
  readonly tool: TopicFlagWriteTool;
  readonly requestId: string;
  readonly arguments: WriteStepInput;
}

export function isTopicFlagWriteRequest(value: unknown): value is TopicFlagWriteRequest {
  if (!exactKeys(value, ["version", "tool", "requestId", "arguments"]) || value.version !== 1 ||
      !isTopicFlagWriteTool(value.tool) || !isTransportUuid(value.requestId)) return false;
  const step = parseWriteStepInput(value.arguments);
  return !!step && step.targetIndex < 100 && step.stepIndex < 100;
}

const flagFields = ["topicId", "titleRevisionId", "sectionId", "visibilityVersion", "locationVersion", "isPinned", "pinPosition", "isClosed", "closureVersion"] as const;
const nonblank = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const decimal = (value: unknown): value is string => typeof value === "string" &&
  /^(0|[1-9][0-9]{0,18})$/.test(value) && String(BigInt(value)) === value && BigInt(value) <= 9223372036854775807n;

function flagBaseline(value: unknown): TopicFlagPreparation | null {
  if (!Array.isArray(value) || value.length !== flagFields.length) return null;
  const fields: Record<string, unknown> = Object.create(null);
  for (const condition of value) {
    if (!exactKeys(condition, ["name", "value"]) || typeof condition.name !== "string" ||
        !flagFields.some(field => field === condition.name) || Object.hasOwn(fields, condition.name)) return null;
    fields[condition.name] = condition.value;
  }
  if (!exactKeys(fields, flagFields) || !nonblank(fields.topicId) || !nonblank(fields.titleRevisionId) ||
      !nonblank(fields.sectionId) || typeof fields.visibilityVersion !== "number" ||
      !Number.isInteger(fields.visibilityVersion) || fields.visibilityVersion < 0 || fields.visibilityVersion > 2147483647 ||
      !decimal(fields.locationVersion) || !decimal(fields.pinPosition) || typeof fields.isPinned !== "boolean" ||
      typeof fields.isClosed !== "boolean" || typeof fields.closureVersion !== "number" ||
      !Number.isInteger(fields.closureVersion) || fields.closureVersion < 0 || fields.closureVersion > 2147483647) return null;
  return {
    topicId: fields.topicId, titleRevisionId: fields.titleRevisionId, sectionId: fields.sectionId,
    visibilityVersion: fields.visibilityVersion, locationVersion: fields.locationVersion,
    isPinned: fields.isPinned, pinPosition: fields.pinPosition,
    isClosed: fields.isClosed, closureVersion: fields.closureVersion,
  };
}

/** Select only a declared pin/closure step and its exact canonical baseline.
 * No request can supply a replacement target or expected state. */
export function selectPreparedTopicFlag(manifest: PreparedManifest, step: WriteStepInput, tool: TopicFlagWriteTool): TopicFlagPreparation | null {
  if (manifest.taskId !== step.taskId) return null;
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (!selected || selected.op !== tool || !nonblank(selected.args.topicId) ||
      selected.target.kind !== "topic" || selected.target.id !== selected.args.topicId) return null;
  const baseline = flagBaseline(selected.preconditions);
  return baseline?.topicId === selected.args.topicId ? baseline : null;
}

