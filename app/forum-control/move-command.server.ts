import type { TopicMovePreparation } from "../../db/topic-move";
import { parseStructureCounter } from "../../db/forum-structure";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { exactKeys, isTransportUuid } from "./transport-wire.server";
import { forumStructureReadDependency, type PreparedManifest } from "./prepared-task.server";
import type { WriteStepInput } from "./write-tool-contract";

const fields = ["topicId","oldSectionId","targetSectionId","oldCategoryId","targetCategoryId","structureVersion",
  "locationVersion","visibilityVersion","isHidden"] as const;
const id = (v: unknown): v is string => typeof v === "string" && !!v && new TextEncoder().encode(v).length <= 2048 &&
  !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(v);
const ordinary = (v: unknown): v is string => id(v) && v !== HELP_SOLUTIONS_CATEGORY_ID && v !== HELP_SOLUTIONS_SERVICE_SECTION_ID;
const counter = (v: unknown): v is string => { try { return parseStructureCounter(v).toString() === v; } catch { return false; } };
const visibility = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 2147483647;

export function selectPreparedMove(manifest: PreparedManifest, step: WriteStepInput): TopicMovePreparation | null {
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (manifest.taskId !== step.taskId || !selected || selected.op !== "move_topic" ||
      !exactKeys(selected.args, ["topicId","targetSectionId"]) || selected.target.kind !== "topic" ||
      selected.preconditions.length !== fields.length) return null;
  const f: Record<string, unknown> = Object.create(null);
  for (const condition of selected.preconditions) {
    if (!fields.some(k => k === condition.name) || Object.hasOwn(f, condition.name)) return null;
    f[condition.name] = condition.value;
  }
  if (!exactKeys(f,fields) || !id(f.topicId) || selected.target.id !== f.topicId || selected.args.topicId !== f.topicId ||
      !ordinary(f.oldSectionId) || !ordinary(f.targetSectionId) || f.targetSectionId !== selected.args.targetSectionId ||
      !ordinary(f.oldCategoryId) || !ordinary(f.targetCategoryId) || !counter(f.structureVersion) ||
      !counter(f.locationVersion) || !visibility(f.visibilityVersion) || typeof f.isHidden !== "boolean" ||
      (f.oldSectionId === f.targetSectionId && f.oldCategoryId !== f.targetCategoryId) ||
      selected.dependencies.length !== 2 || !selected.dependencies.includes("topic:" + f.topicId) ||
      !selected.dependencies.includes(forumStructureReadDependency)) return null;
  return { topicId:f.topicId, oldSectionId:f.oldSectionId, targetSectionId:f.targetSectionId,
    oldCategoryId:f.oldCategoryId, targetCategoryId:f.targetCategoryId, structureVersion:f.structureVersion,
    locationVersion:f.locationVersion, visibilityVersion:f.visibilityVersion, isHidden:f.isHidden };
}

export function moveReceipt(value: Record<string, unknown>) {
  if (!exactKeys(value.target,["kind","id"]) || value.target.kind !== "topic" || !id(value.target.id) ||
      typeof value.changed !== "boolean" || !counter(value.version) || !counter(value.structureVersion) ||
      !ordinary(value.oldSectionId) || !ordinary(value.currentSectionId) || !ordinary(value.oldCategoryId) ||
      !ordinary(value.targetCategoryId) || !visibility(value.visibilityVersion) || typeof value.isHidden !== "boolean" ||
      value.changed !== (value.oldSectionId !== value.currentSectionId) ||
      (!value.changed && value.oldCategoryId !== value.targetCategoryId) ||
      (value.changed ? !isTransportUuid(value.eventId) : Object.hasOwn(value,"eventId")) ||
      ["revisionId","sortPosition","parentCategoryId","neighborId","neighborPosition","signalKind","signalEffect",
        "signalOutcome","relationshipId","appealId","appealOutcome","supersededSignalIds"].some(k => Object.hasOwn(value,k))) return null;
  return {target:{kind:"topic" as const,id:value.target.id},changed:value.changed,version:value.version,
    structureVersion:value.structureVersion,oldSectionId:value.oldSectionId,currentSectionId:value.currentSectionId,
    oldCategoryId:value.oldCategoryId,targetCategoryId:value.targetCategoryId,visibilityVersion:value.visibilityVersion,
    isHidden:value.isHidden,...(value.changed?{eventId:value.eventId as string}:{})};
}
export type MoveReceipt = NonNullable<ReturnType<typeof moveReceipt>>;
export function verifyMoveReceipt(before: TopicMovePreparation, receipt: MoveReceipt): boolean {
  return receipt.target.id === before.topicId && receipt.oldSectionId === before.oldSectionId &&
    receipt.currentSectionId === before.targetSectionId && receipt.oldCategoryId === before.oldCategoryId &&
    receipt.targetCategoryId === before.targetCategoryId && receipt.structureVersion === before.structureVersion &&
    receipt.visibilityVersion === before.visibilityVersion && receipt.isHidden === before.isHidden &&
    BigInt(receipt.version) === BigInt(before.locationVersion) + (receipt.changed ? 1n : 0n);
}

/** Server-derived admission bit for retained receipts; includes an explicit
 * preceding hide even if the topic was initially visible. Never from wire. */
export function moveRequiresVisibility(manifest: PreparedManifest, step: WriteStepInput, initial: TopicMovePreparation): boolean {
  const steps = manifest.targets[step.targetIndex].steps;
  return initial.isHidden || (steps[step.stepIndex].after ?? []).some(i =>
    steps[i].op === "hide_topic" && steps[i].args.topicId === initial.topicId);
}
