import { parseStructureCounter, validateStructureName, type StructureOperation, type StructurePreparation } from "../../db/forum-structure";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../db/forum-identifiers";
import { exactKeys, isTransportUuid } from "./transport-wire.server";
import { isValidInspectionInput } from "./inspection-tool-contract";
import type { PreparedManifest } from "./prepared-task.server";
import type { WriteStepInput } from "./write-tool-contract";

const fields = ["structureVersion", "resourceId", "beforeName", "beforePosition", "parentCategoryId", "targetCategoryId",
  "neighborId", "neighborPosition", "appendPosition", "plannedChanged"] as const;
// Match the published inspection/receipt maxLength (Unicode code points),
// not UTF-16 units. Native structure identity has no narrower byte limit.
export const isStructureControlId = (v: unknown): v is string => typeof v === "string" && v.length > 0 &&
  Array.from(v).length <= 2048 && !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(v);
const ordinaryId = (v: unknown): v is string => isStructureControlId(v) && v !== HELP_SOLUTIONS_CATEGORY_ID && v !== HELP_SOLUTIONS_SERVICE_SECTION_ID;
const counter = (v: unknown): v is string => {
  try { return parseStructureCounter(v).toString() === v; } catch { return false; }
};
const nullableCounter = (v: unknown): v is string | null => v === null || counter(v);
const nullableId = (v: unknown): v is string | null => v === null || ordinaryId(v);

/** Check native-discovered IDs before publishing a ready inspection, too:
 * a parent or adjacent sibling may not have been in the model input. */
export function hasStructureControlIdentities(state: Pick<StructurePreparation,
  "resourceId" | "parentCategoryId" | "targetCategoryId" | "neighborId">): boolean {
  return ordinaryId(state.resourceId) && nullableId(state.parentCategoryId) &&
    nullableId(state.targetCategoryId) && nullableId(state.neighborId);
}

export function selectPreparedStructure(manifest: PreparedManifest, step: WriteStepInput, op: StructureOperation): StructurePreparation | null {
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  if (manifest.taskId !== step.taskId || !selected || selected.op !== op ||
      !isValidInspectionInput(op, selected.args) || selected.dependencies.length !== 1 || selected.dependencies[0] !== "forum-structure" ||
      selected.target.kind !== (op.endsWith("category") ? "category" : "section") ||
      selected.preconditions.length !== fields.length) return null;
  const f: Record<string, unknown> = Object.create(null);
  for (const condition of selected.preconditions) {
    if (!fields.some(key => key === condition.name) || Object.hasOwn(f, condition.name)) return null;
    f[condition.name] = condition.value;
  }
  if (!exactKeys(f, fields) || !counter(f.structureVersion) || !ordinaryId(f.resourceId) ||
      !nullableCounter(f.beforePosition) || !nullableId(f.parentCategoryId) || !nullableId(f.targetCategoryId) ||
      !nullableId(f.neighborId) || !nullableCounter(f.neighborPosition) || !nullableCounter(f.appendPosition) ||
      typeof f.plannedChanged !== "boolean" || !(f.beforeName === null || typeof f.beforeName === "string") ||
      selected.target.id !== f.resourceId || (f.neighborId === null) !== (f.neighborPosition === null) ||
      f.neighborId === f.resourceId) return null;
  const create = op.startsWith("create_"), section = op.endsWith("section"), reorder = op.startsWith("reorder_");
  if (create ? (f.beforeName !== null || f.beforePosition !== null || f.parentCategoryId !== null ||
      f.neighborId !== null || f.appendPosition === null || !f.plannedChanged ||
      (op === "create_category" ? f.resourceId !== "ordinary-categories" || f.targetCategoryId !== null
        : f.resourceId !== selected.args.categoryId || f.targetCategoryId !== f.resourceId))
    : (f.beforeName === null || f.beforePosition === null ||
      (section ? f.resourceId !== selected.args.sectionId || f.parentCategoryId === null
        : f.resourceId !== selected.args.categoryId || f.parentCategoryId !== null))) return null;
  if (!create && op !== "reparent_section" && (f.targetCategoryId !== null || f.appendPosition !== null)) return null;
  if (!reorder && f.neighborId !== null) return null;
  if (reorder && (f.plannedChanged !== (f.neighborId !== null) || (f.neighborPosition !== null &&
    (selected.args.direction === "up" ? BigInt(f.neighborPosition) >= BigInt(f.beforePosition!) : BigInt(f.neighborPosition) <= BigInt(f.beforePosition!))))) return null;
  if (op === "reparent_section" && (f.targetCategoryId !== selected.args.targetCategoryId || f.targetCategoryId === null ||
      f.plannedChanged !== (f.parentCategoryId !== f.targetCategoryId) || f.plannedChanged !== (f.appendPosition !== null))) return null;
  try {
    if (op.startsWith("rename_") && (selected.args.name !== validateStructureName(selected.args.name) ||
        f.plannedChanged !== (f.beforeName !== selected.args.name))) return null;
    if (create && selected.args.name !== validateStructureName(selected.args.name)) return null;
  } catch { return null; }
  return { structureVersion: f.structureVersion, resourceId: f.resourceId, beforeName: f.beforeName,
    beforePosition: f.beforePosition, parentCategoryId: f.parentCategoryId, targetCategoryId: f.targetCategoryId,
    neighborId: f.neighborId, neighborPosition: f.neighborPosition, appendPosition: f.appendPosition, plannedChanged: f.plannedChanged };
}

export function structureReceipt(op: StructureOperation, value: Record<string, unknown>) {
  if (!exactKeys(value.target, ["kind", "id"]) || value.target.kind !== (op.endsWith("category") ? "category" : "section") ||
      !ordinaryId(value.target.id) || typeof value.changed !== "boolean" || !counter(value.version) ||
      !counter(value.sortPosition) || !nullableId(value.parentCategoryId) || !nullableId(value.neighborId) ||
      !nullableCounter(value.neighborPosition) || (value.neighborId === null) !== (value.neighborPosition === null) ||
      value.neighborId === value.target.id || (op.endsWith("category") ? value.parentCategoryId !== null : value.parentCategoryId === null) ||
      (op.startsWith("create_") && (!value.changed || !isTransportUuid(value.target.id))) ||
      (op.startsWith("reorder_") ? value.changed !== (value.neighborId !== null) : value.neighborId !== null) ||
      (value.changed ? !isTransportUuid(value.eventId) : Object.hasOwn(value, "eventId")) ||
      ["revisionId","signalKind","signalOutcome","signalEffect","relationshipId","appealId","appealOutcome","supersededSignalIds",
        "structureVersion","oldSectionId","currentSectionId","oldCategoryId","targetCategoryId","visibilityVersion","isHidden","moveVisibility"].some(key => Object.hasOwn(value, key))) return null;
  return { target: { kind: value.target.kind, id: value.target.id }, changed: value.changed, version: value.version,
    sortPosition: value.sortPosition, parentCategoryId: value.parentCategoryId, neighborId: value.neighborId,
    neighborPosition: value.neighborPosition, ...(value.changed ? { eventId: value.eventId as string } : {}) };
}
type Receipt = NonNullable<ReturnType<typeof structureReceipt>>;
export interface StructureCausalEffect { op: StructureOperation; before: StructurePreparation; args: Record<string, unknown>; receipt: Receipt }

export function verifyStructureReceipt(op: StructureOperation, before: StructurePreparation, receipt: Receipt): boolean {
  const create = op.startsWith("create_");
  const version = BigInt(before.structureVersion) + (before.plannedChanged ? 1n : 0n);
  return receipt.changed === before.plannedChanged && BigInt(receipt.version) === version &&
    (create || receipt.target.id === before.resourceId) &&
    receipt.sortPosition === (before.neighborPosition ?? before.appendPosition ?? before.beforePosition) &&
    receipt.parentCategoryId === (op === "create_section" || op === "reparent_section" ? before.targetCategoryId : before.parentCategoryId) &&
    receipt.neighborId === before.neighborId &&
    receipt.neighborPosition === (before.neighborId ? before.beforePosition : null);
}

/** Advance only frozen facts that a verified receipt proves. A new neighbor,
 * unexplained destination, or unknown append after removal is never chosen
 * from live state. The native writer compares the resulting facts again. */
export function advanceStructurePreparation(op: StructureOperation, initial: StructurePreparation, effects: StructureCausalEffect[]): StructurePreparation | null {
  const current = { ...initial };
  for (const effect of effects) {
    const { receipt, before, args } = effect;
    if (current.structureVersion !== before.structureVersion) return null;
    current.structureVersion = receipt.version;
    if (!receipt.changed) continue;
    const sameKind = op.endsWith("category") === effect.op.endsWith("category");
    if (sameKind && !op.startsWith("create_") && current.resourceId === receipt.target.id) {
      current.beforePosition = receipt.sortPosition;
      if (effect.op.startsWith("rename_")) current.beforeName = validateStructureName(args.name);
      if (effect.op === "reparent_section") {
        if (op.startsWith("reorder_") || op === "reparent_section") return null;
        current.parentCategoryId = receipt.parentCategoryId;
      }
    }
    if (sameKind && current.neighborId === receipt.target.id) {
      if (effect.op === "reparent_section" && receipt.parentCategoryId !== current.parentCategoryId) return null;
      current.neighborPosition = receipt.sortPosition;
    }
    if (sameKind && receipt.neighborId !== null) {
      if (current.resourceId === receipt.neighborId && !op.startsWith("create_")) current.beforePosition = receipt.neighborPosition;
      if (current.neighborId === receipt.neighborId) current.neighborPosition = receipt.neighborPosition;
    }
    if (current.appendPosition !== null && sameKind) {
      if (effect.op === "reparent_section" && before.parentCategoryId === current.targetCategoryId &&
          before.beforePosition !== null && BigInt(before.beforePosition) + 1n === BigInt(current.appendPosition)) return null;
      if ((effect.op.startsWith("create_") || effect.op === "reparent_section") &&
          receipt.parentCategoryId === current.targetCategoryId &&
          BigInt(receipt.sortPosition) >= BigInt(current.appendPosition)) {
        const next = String(BigInt(receipt.sortPosition) + 1n);
        if (!counter(next)) return null;
        current.appendPosition = next;
      }
    }
  }
  return current;
}
