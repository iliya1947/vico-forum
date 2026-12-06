import { COMPLAINT_REASONS, type ComplaintOutcome } from "../../db/complaints-domain";
import { deriveAppealPolicy } from "../../db/complaint-appeal-policy";
import { complaintWritePermission, normalizeComplaintArguments, type ComplaintPreparation, type ComplaintEffect, type ComplaintWriteTool, type PreparedComplaintAppeal } from "../../db/complaint-command";
import { exactKeys, isRecord, isTransportUuid, canonicalJson } from "./transport-wire.server";
import { isValidInspectionInput } from "./inspection-tool-contract";
import type { PreparedManifest, PreparedStep, TaskCondition } from "./prepared-task.server";
import type { WriteStepInput } from "./write-tool-contract";

const fields = ["caseId", "caseVersion", "caseState", "targetId", "initialDecisionId", "initialOutcome", "priorityOverride", "appeals", "reasons", "recipientCount", "settingsVersion", "weights"] as const;
const integer = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 2147483647;
const id = (v: unknown): v is string => typeof v === "string" && !!v && v.trim() === v && [...v].length <= 200 && !v.includes("\0");
const outcome = (v: unknown): v is ComplaintOutcome => v === "confirmed" || v === "not-confirmed";
const priority = (v: unknown): v is number | null => v === null || v === 1 || v === 2 || v === 3;
export const complaintSettingsReadDependency = "complaint-priority-settings:read";
export function complaintDependencies(op: ComplaintWriteTool, args: Record<string, unknown>): string[] {
  return op === "set_complaint_priority_weights" ? ["complaint-priority-settings"]
    : ["case:" + args.caseId, ...(op === "set_complaint_priority_override" && args.priority === null ? [complaintSettingsReadDependency] : [])];
}
export function complaintTarget(op: ComplaintWriteTool, args: Record<string, unknown>) {
  return op === "set_complaint_priority_weights" ? { kind: "complaint-priority-settings", id: "global" }
    : op === "resolve_complaint_appeal" ? { kind: "complaint-appeal", id: String(args.appealId) } : { kind: "complaint-case", id: String(args.caseId) };
}
export function selectPreparedComplaint(manifest: PreparedManifest, step: WriteStepInput, op: ComplaintWriteTool): ComplaintPreparation | null {
  const selected = manifest.targets[step.targetIndex]?.steps[step.stepIndex];
  return manifest.taskId === step.taskId && selected?.op === op ? readComplaintStep(selected, op) : null;
}
function readComplaintStep(step: PreparedStep, op: ComplaintWriteTool): ComplaintPreparation | null {
  if (!isValidInspectionInput(op, step.args) || step.preconditions.length !== fields.length) return null;
  try {
    if (canonicalJson(normalizeComplaintArguments(op, step.args)) !== canonicalJson(step.args)) return null;
    const f: Record<string, unknown> = Object.create(null);
    for (const entry of step.preconditions) { if (Object.hasOwn(f, entry.name)) return null; f[entry.name] = entry.value; }
    if (!exactKeys(f, fields) || !priority(f.priorityOverride) || typeof f.appeals !== "string" || typeof f.reasons !== "string" ||
        typeof f.recipientCount !== "number" || !Number.isInteger(f.recipientCount) || f.recipientCount < 0 || f.recipientCount > 2147483647) return null;
    const appeals: unknown = JSON.parse(f.appeals), reasons: unknown = JSON.parse(f.reasons);
    if (!Array.isArray(appeals) || appeals.length > 3 || canonicalJson(appeals) !== f.appeals ||
        !appeals.every(a => exactKeys(a, ["id", "decisionId", "ordinal", "status", "outcome"]) && id(a.id) && id(a.decisionId)) ||
        new Set(appeals.map(a => a.id)).size !== appeals.length ||
        !Array.isArray(reasons) || reasons.length > COMPLAINT_REASONS.length || !reasons.every(r => COMPLAINT_REASONS.includes(r)) ||
        new Set(reasons).size !== reasons.length || canonicalJson([...reasons].sort()) !== f.reasons) return null;
    const settings = op === "set_complaint_priority_weights" || (op === "set_complaint_priority_override" && step.args.priority === null);
    if (settings) {
      if (!integer(f.settingsVersion) || typeof f.weights !== "string") return null;
      const weights: unknown = JSON.parse(f.weights);
      if (!isRecord(weights) || Object.keys(weights).length !== COMPLAINT_REASONS.length || !COMPLAINT_REASONS.every(r => [1, 2, 3].includes(Number(weights[r]))) ||
          !Object.values(weights).every(v => typeof v === "number") || canonicalJson(weights) !== f.weights) return null;
    } else if (f.settingsVersion !== null || f.weights !== null) return null;
    if (op === "set_complaint_priority_weights") {
      if (f.caseId !== null || f.caseVersion !== null || f.caseState !== null || f.targetId !== null || f.initialDecisionId !== null ||
          f.initialOutcome !== null || f.priorityOverride !== null || f.appeals !== "[]" || f.reasons !== "[]" || f.recipientCount !== 0) return null;
    } else {
      if (f.caseId !== step.args.caseId || !id(f.caseId) || !id(f.targetId) || !integer(f.caseVersion) || reasons.length < 1 || f.recipientCount < 1 ||
          (f.caseState !== "open" && f.caseState !== "resolved")) return null;
      if (f.caseState === "open" ? (f.initialDecisionId !== null || f.initialOutcome !== null || appeals.length !== 0)
        : !id(f.initialDecisionId) || !outcome(f.initialOutcome)) return null;
      if (f.initialOutcome !== null) {
        deriveAppealPolicy(f.initialOutcome as ComplaintOutcome, appeals as PreparedComplaintAppeal[]);
        if (appeals.some(a => a.decisionId !== f.initialDecisionId)) return null;
      }
      if ((op === "decide_complaint" || op === "set_complaint_priority_override") && f.caseState !== "open") return null;
      if (op === "resolve_complaint_appeal" && !appeals.some(a => a.id === step.args.appealId && a.status === "pending")) return null;
    }
    if (canonicalJson(step.target) !== canonicalJson(complaintTarget(op, step.args)) || canonicalJson(step.dependencies) !== canonicalJson(complaintDependencies(op, step.args))) return null;
    return f as unknown as ComplaintPreparation;
  } catch { return null; }
}
export function publicComplaintPreconditions(step: PreparedStep, op: ComplaintWriteTool, usesPlannedWeights = false): TaskCondition[] {
  const f = readComplaintStep(step, op);
  if (!f) throw new Error("Invalid complaint preparation");
  const values: Record<string, TaskCondition["value"]> = f.caseId === null ? { settingsVersion: f.settingsVersion, currentWeights: f.weights } : {
    caseVersion: f.caseVersion, caseState: f.caseState, initialDecisionId: f.initialDecisionId, initialOutcome: f.initialOutcome,
    currentPriorityOverride: f.priorityOverride, notificationRecipients: op === "decide_complaint" || op === "resolve_complaint_appeal" ? f.recipientCount : 0 };
  if (f.initialOutcome) values.effectiveOutcome = deriveAppealPolicy(f.initialOutcome, JSON.parse(f.appeals)).effectiveOutcome;
  if (op === "set_complaint_priority_override" && step.args.priority === null) {
    values.settingsVersion = f.settingsVersion;
    // The observed settings are not the result of an earlier planned write.
    if (!usesPlannedWeights) {
      const weights = JSON.parse(f.weights!);
      values.automaticPriority = Math.max(...(JSON.parse(f.reasons) as string[]).map(r => Number(weights[r])));
    }
  }
  return Object.entries(values).map(([name, value]) => ({ name, value }));
}
export function complaintReceipt(op: ComplaintWriteTool, value: Record<string, unknown>): ComplaintEffect | null {
  const weights = op === "set_complaint_priority_weights", note = op === "append_complaint_note", decision = op === "decide_complaint", appeal = op === "resolve_complaint_appeal";
  const expected = ["requestId", "taskId", "commandId", "op", "status", "code", "target", "changed", "version", "notificationCount",
    ...(!weights ? ["eventId"] : []), ...(note ? ["noteId"] : []), ...(decision ? ["decisionId", "decisionOutcome"] : []), ...(appeal ? ["appealId", "appealOutcome", "effectiveOutcome"] : [])];
  const effectFields = expected.slice(6);
  if (!exactKeys(value, Object.hasOwn(value, "requestId") ? expected : effectFields) || !exactKeys(value.target, ["kind", "id"]) ||
      value.target.kind !== (weights ? "complaint-priority-settings" : appeal ? "complaint-appeal" : "complaint-case") || !id(value.target.id) ||
      value.changed !== true || typeof value.version !== "string" || !/^[1-9][0-9]{0,9}$/.test(value.version) || !integer(Number(value.version)) ||
      typeof value.notificationCount !== "number" || !Number.isInteger(value.notificationCount) || value.notificationCount < 0 || value.notificationCount > 2147483647 ||
      (!weights && !isTransportUuid(value.eventId)) || (weights && value.target.id !== "global") ||
      (note && !isTransportUuid(value.noteId)) || (decision && (!isTransportUuid(value.decisionId) || !outcome(value.decisionOutcome))) ||
      (appeal && (value.appealId !== value.target.id || (value.appealOutcome !== "upheld" && value.appealOutcome !== "overturned") || !outcome(value.effectiveOutcome))) ||
      (!decision && !appeal && value.notificationCount !== 0)) return null;
  return Object.fromEntries(effectFields.map(key => [key, value[key]])) as unknown as ComplaintEffect;
}
export interface ComplaintCausalEffect { op: ComplaintWriteTool; args: Record<string, unknown>; before: ComplaintPreparation; receipt: ComplaintEffect }
export function verifyComplaintEffect(op: ComplaintWriteTool, args: Record<string, unknown>, before: ComplaintPreparation, receipt: ComplaintEffect): boolean {
  if (canonicalJson(receipt.target) !== canonicalJson(complaintTarget(op, args)) || receipt.changed !== true) return false;
  if (op === "set_complaint_priority_weights") return receipt.version === String(before.settingsVersion! + 1) && receipt.notificationCount === 0;
  if (op === "resolve_complaint_appeal") {
    const appeals = JSON.parse(before.appeals) as PreparedComplaintAppeal[];
    const pending = appeals.find(a => a.id === args.appealId);
    if (!pending || pending.status !== "pending" || pending.decisionId !== before.initialDecisionId) return false;
    pending.status = "resolved"; pending.outcome = args.outcome as "upheld" | "overturned";
    return receipt.version === String(before.caseVersion) && receipt.appealOutcome === args.outcome &&
      receipt.effectiveOutcome === deriveAppealPolicy(before.initialOutcome!, appeals).effectiveOutcome && receipt.notificationCount === before.recipientCount;
  }
  return receipt.version === String(before.caseVersion! + 1) &&
    (op === "decide_complaint" ? receipt.decisionOutcome === args.outcome && receipt.notificationCount === before.recipientCount : receipt.notificationCount === 0);
}
export function advanceComplaintPreparation(op: ComplaintWriteTool, initial: ComplaintPreparation, effects: ComplaintCausalEffect[]): ComplaintPreparation | null {
  const current = { ...initial };
  for (const effect of effects) {
    const { before, receipt: r, args } = effect;
    if (!verifyComplaintEffect(effect.op, args, before, r)) return null;
    if (effect.op === "set_complaint_priority_weights") {
      if (current.settingsVersion === null) continue;
      if (current.settingsVersion !== before.settingsVersion || current.weights !== before.weights) return null;
      current.settingsVersion = Number(r.version); current.weights = canonicalJson(args.weights); continue;
    }
    if (current.caseId === null || current.caseId !== before.caseId) continue;
    const caseFacts = (s: ComplaintPreparation) => Object.fromEntries(Object.entries(s).filter(([key]) => key !== "weights" && key !== "settingsVersion"));
    if (canonicalJson(caseFacts(current)) !== canonicalJson(caseFacts(before))) return null;
    current.caseVersion = Number(r.version);
    if (effect.op === "set_complaint_priority_override") current.priorityOverride = args.priority as number | null;
    if (effect.op === "decide_complaint") {
      current.caseState = "resolved"; current.initialDecisionId = r.decisionId!; current.initialOutcome = r.decisionOutcome!;
    }
    if (effect.op === "resolve_complaint_appeal") {
      const appeals = JSON.parse(current.appeals) as PreparedComplaintAppeal[];
      const pending = appeals.find(a => a.id === r.appealId);
      if (!pending) return null;
      pending.status = "resolved"; pending.outcome = r.appealOutcome!; current.appeals = canonicalJson(appeals);
    }
  }
  if ((op === "decide_complaint" || op === "set_complaint_priority_override") && current.caseState !== "open") return null;
  return current;
}
export { complaintWritePermission };
