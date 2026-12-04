import { describe, expect, it } from "vitest";
import { COMPLAINT_REASONS } from "../../db/complaints-domain";
import { complaintWriteTools, emptyComplaintPreparation, normalizeComplaintArguments, type ComplaintPreparation, type ComplaintEffect } from "../../db/complaint-command";
import { isTopicFlagWriteRequest } from "./pin-command.server";
import { canonicalJson } from "./transport-wire.server";
import { taskDependenciesConflict, type PreparedManifest, type PreparedStep } from "./prepared-task.server";
import { advanceComplaintPreparation, complaintDependencies, complaintReceipt, complaintTarget, publicComplaintPreconditions, selectPreparedComplaint } from "./complaint-command.server";

const uuid = "4e696203-a6db-441d-b849-6b71e345d13f", eventId = "fab91426-65bb-46c2-9cb1-f158eb108a0b";
const weights = Object.fromEntries(COMPLAINT_REASONS.map(r => [r, 2]));
const open: ComplaintPreparation = { ...emptyComplaintPreparation, caseId: "case-a", targetId: "target-a", caseVersion: 3,
  caseState: "open", recipientCount: 2, reasons: '["spam"]' };
const note: ComplaintEffect = { target: { kind: "complaint-case", id: "case-a" }, changed: true, version: "4", notificationCount: 0, eventId, noteId: uuid };
function step(op: typeof complaintWriteTools[number], args: Record<string, unknown>, facts = open): PreparedStep {
  return { inspectionId: uuid, op, args, target: complaintTarget(op, args), observedAt: "2026-01-01T00:00:00Z", summary: "Inspect", consequences: [],
    dependencies: complaintDependencies(op, args), preconditions: Object.entries(facts).map(([name, value]) => ({ name, value })) };
}
function select(s: PreparedStep) {
  const manifest: PreparedManifest = { taskId: uuid, digest: "a".repeat(64), mode: "single", targets: [{ targetIndex: 0, steps: [s] }] };
  return selectPreparedComplaint(manifest, { taskId: uuid, targetIndex: 0, stepIndex: 0 }, s.op as typeof complaintWriteTools[number]);
}
describe("Stage H closed Complaint contracts", () => {
  it("connects exactly five coordinate-only writes and applies the native text normalization", () => {
    expect(complaintWriteTools).toHaveLength(5);
    for (const tool of complaintWriteTools) {
      const request = { version: 1, requestId: uuid, tool, arguments: { taskId: uuid, targetIndex: 0, stepIndex: 0 } };
      expect(isTopicFlagWriteRequest(request)).toBe(true);
      expect(isTopicFlagWriteRequest({ ...request, arguments: { ...request.arguments, caseId: "forged" } })).toBe(false);
    }
    expect(normalizeComplaintArguments("append_complaint_note", { caseId: " case-a ", body: " note " })).toEqual({ caseId: "case-a", body: "note" });
    expect(() => normalizeComplaintArguments("decide_complaint", { caseId: "case-a", reasoning: "\0" })).toThrow();
  });
  it("distinguishes weights write/read dependencies and shared read/read bulk independence", () => {
    const a = complaintDependencies("set_complaint_priority_override", { caseId: "a", priority: null });
    const b = complaintDependencies("set_complaint_priority_override", { caseId: "b", priority: null });
    const write = complaintDependencies("set_complaint_priority_weights", { weights });
    expect(taskDependenciesConflict(a, b)).toBe(false);
    expect(taskDependenciesConflict(a, write)).toBe(true);
    expect(taskDependenciesConflict(write, a)).toBe(true);
    expect(taskDependenciesConflict(a, ["case:a"])).toBe(true);
  });
  it("validates the closed frozen projection and exposes no participant/evidence/private CAS fields", () => {
    const s = step("append_complaint_note", { caseId: "case-a", body: "Private note" });
    expect(select(s)).toEqual(open);
    expect(publicComplaintPreconditions(s, "append_complaint_note").map(p => p.name)).not.toContain("appeals");
    for (const key of ["recipientCount", "caseVersion", "targetId", "appeals"]) {
      expect(select({ ...s, preconditions: s.preconditions.filter(p => p.name !== key) })).toBeNull();
    }
    expect(select({ ...s, dependencies: ["case:forged"] })).toBeNull();
    expect(select({ ...s, args: { ...s.args, body: " untrimmed " } })).toBeNull();
    expect(select({ ...s, preconditions: [...s.preconditions, { name: "objectKey", value: "private/key" }] })).toBeNull();
    const automatic = step("set_complaint_priority_override", { caseId: "case-a", priority: null }, { ...open, settingsVersion: 1, weights: canonicalJson(weights) });
    expect(publicComplaintPreconditions(automatic, "set_complaint_priority_override")).toContainEqual({ name: "automaticPriority", value: 2 });
  });
  it("rejects fabricated or overbroad receipts and preserves native always-versioned semantics", () => {
    expect(complaintReceipt("append_complaint_note", { ...note })).toEqual(note);
    for (const mutation of [{ noteId: undefined }, { changed: false }, { notificationCount: 1 }, { objectKey: "secret" }, { version: "2147483648" }])
      expect(complaintReceipt("append_complaint_note", { ...note, ...mutation })).toBeNull();
    const settings = { target: { kind: "complaint-priority-settings", id: "global" }, changed: true, version: "2", notificationCount: 0 };
    expect(complaintReceipt("set_complaint_priority_weights", settings)).not.toBeNull();
    expect(complaintReceipt("set_complaint_priority_weights", { ...settings, eventId })).toBeNull();
  });
  it("advances note → decision → resolved note and never reopens the immutable initial result", () => {
    const afterNote = advanceComplaintPreparation("decide_complaint", open, [{ op: "append_complaint_note", args: { caseId: "case-a", body: "Note" }, before: open, receipt: note }])!;
    expect(afterNote.caseVersion).toBe(4);
    const decision: ComplaintEffect = { target: note.target, changed: true, version: "5", eventId, notificationCount: 2, decisionId: uuid, decisionOutcome: "confirmed" };
    const effects = [{ op: "append_complaint_note" as const, args: { caseId: "case-a", body: "Note" }, before: open, receipt: note },
      { op: "decide_complaint" as const, args: { caseId: "case-a", outcome: "confirmed", reasoning: "Result" }, before: afterNote, receipt: decision }];
    expect(advanceComplaintPreparation("append_complaint_note", open, effects)).toMatchObject({ caseState: "resolved", caseVersion: 5, initialDecisionId: uuid, initialOutcome: "confirmed" });
    expect(advanceComplaintPreparation("decide_complaint", open, effects)).toBeNull();
    expect(advanceComplaintPreparation("append_complaint_note", open, [{ ...effects[0], receipt: { ...note, version: "8" } }])).toBeNull();
  });
  it("advances exact pending Appeals without inventing a Case version or replacing the initial Decision", () => {
    const resolved: ComplaintPreparation = { ...open, caseState: "resolved", initialDecisionId: uuid, initialOutcome: "confirmed",
      appeals: canonicalJson([{ id: "appeal-a", decisionId: uuid, ordinal: 1, status: "pending", outcome: null }]) };
    const receipt: ComplaintEffect = { target: { kind: "complaint-appeal", id: "appeal-a" }, changed: true, version: "3", eventId, notificationCount: 2,
      appealId: "appeal-a", appealOutcome: "overturned", effectiveOutcome: "not-confirmed" };
    const effect = { op: "resolve_complaint_appeal" as const, args: { caseId: "case-a", appealId: "appeal-a", outcome: "overturned", reasoning: "Appeal result" }, before: resolved, receipt };
    const after = advanceComplaintPreparation("append_complaint_note", resolved, [effect])!;
    expect(after.caseVersion).toBe(3); expect(after.initialOutcome).toBe("confirmed");
    expect(JSON.parse(after.appeals)[0]).toMatchObject({ status: "resolved", outcome: "overturned" });
    expect(advanceComplaintPreparation("append_complaint_note", resolved, [{ ...effect, receipt: { ...receipt, effectiveOutcome: "confirmed" } }])).toBeNull();
  });
});
