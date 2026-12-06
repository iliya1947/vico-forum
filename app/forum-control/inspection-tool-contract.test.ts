import { describe, expect, it } from "vitest";
import { inspectionToolNames, inspectionInputSchema, isValidInspectionInput, inspectionToolDescriptor } from "./inspection-tool-contract";
import { parseAffectedSignals } from "./pin-command.server";
import { matchesInputSchema } from "./read-tool-contract";
import { writeToolNames, type WriteToolName } from "./write-tool-contract";

describe("individual inspection contracts", () => {
  it("covers every write exactly once and never takes actor, confirmation or generic args", () => {
    expect(inspectionToolNames).toEqual(writeToolNames.map(name => "inspect_" + name));
    for (const op of writeToolNames) {
      expect(inspectionInputSchema(op).additionalProperties).toBe(false);
      expect(inspectionToolDescriptor(op).name).toBe("inspect_" + op);
      for (const field of ["actor", "confirmed", "operationId", "args", "expectedVersion"]) {
        expect(Object.hasOwn(inspectionInputSchema(op).properties, field)).toBe(false);
      }
    }
    expect(isValidInspectionInput("pin_topic", { topicId: "123" })).toBe(true);
    expect(isValidInspectionInput("pin_topic", { topicId: "123", confirmed: true })).toBe(false);
    expect(isValidInspectionInput("set_best_answer", { topicId: "123", postId: null })).toBe(false);
    expect(isValidInspectionInput("set_complaint_priority_override", { caseId: "case", priority: null })).toBe(true);
    expect(isValidInspectionInput("set_complaint_priority_override", { caseId: "case", priority: 4 })).toBe(false);
    expect(isValidInspectionInput("replace_role_grants", { roleId: "role", permissions: ["sql"] })).toBe(false);
  });
  it("admits only explicit created-result references in the six supported account target fields", () => {
    const createdBy = "e8a018dd-8428-45d0-8a39-95a2f9bbab01";
    const ref = { createdBy };
    for (const [op, args] of [
      ["rename_custom_role", { roleId: ref, displayName: "Name" }],
      ["delete_custom_role", { roleId: ref }],
      ["replace_role_grants", { roleId: ref, permissions: [] }],
      ["assign_user_role", { userId: "user", roleId: ref }],
      ["change_measure", { measureId: ref, restrictions: ["replies.create"], expiresAt: null, reason: "Change" }],
      ["lift_measure", { measureId: ref, reason: "Lift" }],
    ] as const) expect(isValidInspectionInput(op, args)).toBe(true);
    for (const roleId of [{ createdBy, id: "forged" }, { createdBy: "not-a-uuid" }, { stepIndex: 0 }, []])
      expect(isValidInspectionInput("delete_custom_role", { roleId })).toBe(false);
    expect(isValidInspectionInput("deactivate_account", { userId: ref })).toBe(false);
    expect(isValidInspectionInput("rename_category", { categoryId: ref, name: "Name" })).toBe(false);
    expect(isValidInspectionInput("move_topic", { topicId: "topic", targetSectionId: ref })).toBe(false);
    expect(isValidInspectionInput("resolve_measure_appeal", { measureId: ref, appealId: createdBy,
      outcome: "rejected", explanation: "Review", remedy: null, restrictions: null, expiresAt: null })).toBe(false);
  });
  it("advertises the same Help moderation and measure appeal branches that runtime admits", () => {
    function expectAdmission(op: WriteToolName, args: object, valid: boolean) {
      const schema = inspectionToolDescriptor(op).inputSchema;
      expect(schema).toEqual(inspectionInputSchema(op));
      expect(schema.type).toBe("object");
      const conditions = schema.allOf ?? [];
      expect(conditions).toHaveLength(1);
      expect(matchesInputSchema(schema, args) && conditions.every(condition => matchesInputSchema(condition, args))).toBe(valid);
      expect(isValidInspectionInput(op, args)).toBe(valid);
    }
    for (const [status, outdatedReason, valid] of [
      ["outdated", "  Version changed  ", true], ["outdated", null, false],
      ["outdated", "\t\u00A0\n", false], ["outdated", "\0Version changed", false],
      ["needs-review", null, true], ["needs-review", "Non-empty", false],
      [null, null, true], [null, "Non-empty", false],
    ] as const) expectAdmission("set_help_solution_moderation", { topicId: "t", status, outdatedReason }, valid);
    expectAdmission("set_help_solution_moderation", { topicId: "t", status: null }, false);
    expectAdmission("set_help_solution_moderation", { topicId: "t", status: null, outdatedReason: null, extra: true }, false);

    const id = "e8a018dd-8428-45d0-8a39-95a2f9bbab01";
    const base = { measureId: id, appealId: id, explanation: "Evidence" };
    const expiry = "2026-12-01T12:00:00+02:00";
    for (const [outcome, remedy, restrictions, expiresAt, valid] of [
      ["rejected", null, null, null, true], ["rejected", "lift", null, null, false],
      ["rejected", null, ["topics.create"], null, false], ["rejected", null, null, expiry, false],
      ["accepted", "lift", null, null, true], ["accepted", null, null, null, false],
      ["accepted", "lift", ["topics.create"], null, false], ["accepted", "lift", null, expiry, false],
      ["accepted", "change", ["topics.create"], null, true], ["accepted", "change", ["topics.create"], expiry, true],
      ["accepted", "change", null, expiry, false], ["accepted", "change", [], null, false],
      ["accepted", "change", ["topics.create", "topics.create"], null, false],
      ["accepted", "change", ["topics.create"], "2026-12-01T12:00:00", false],
    ] as const) expectAdmission("resolve_measure_appeal", { ...base, outcome, remedy, restrictions, expiresAt }, valid);
    expectAdmission("resolve_measure_appeal", { ...base, outcome: "rejected", remedy: null, restrictions: null }, false);
  });

  it("explains the existing full-effect Help cap only on the relevant inspections", () => {
    const bounded = writeToolNames.filter(op => inspectionToolDescriptor(op).description.includes("help-signal-set-too-large"));
    expect([...bounded].sort()).toEqual(["confirm_help_duplicate", "resolve_help_signal", "set_best_answer",
      "set_help_solution_moderation", "set_topic_solved"]);
    for (const op of bounded) {
      expect(inspectionToolDescriptor(op).description).toContain("more than 100 pending Help signals");
      expect(inspectionToolDescriptor(op).description).toContain("do not request confirmation or split");
    }
  });

  it("preserves all 100 affected Help IDs and rejects the 101st rather than truncating", () => {
    const affected = Array.from({ length: 100 }, (_, index) => `pending-help-signal-${index}`);
    expect(parseAffectedSignals(JSON.stringify(affected))).toEqual(affected);
    expect(parseAffectedSignals(JSON.stringify([...affected, "pending-help-signal-100"]))).toBeNull();
  });

  it("requires the exact Help outdated reason and measure appeal remedy", () => {
    expect(isValidInspectionInput("set_help_solution_moderation", { topicId: "t", status: "outdated", outdatedReason: null })).toBe(false);
    expect(isValidInspectionInput("set_help_solution_moderation", { topicId: "t", status: "outdated", outdatedReason: "Version changed" })).toBe(true);
    const id = "e8a018dd-8428-45d0-8a39-95a2f9bbab01";
    const data = { measureId: id, appealId: id, outcome: "rejected", explanation: "Evidence", remedy: null, restrictions: null, expiresAt: null };
    expect(isValidInspectionInput("resolve_measure_appeal", data)).toBe(true);
    const measure = { userId: "user", restrictions: ["admin.forum"], reason: "Reason", expiresAt: "2026-12-01T12:00:00+02:00" };
    expect(isValidInspectionInput("create_measure", measure)).toBe(true);
    expect(isValidInspectionInput("create_measure", { ...measure, expiresAt: "2026-12-01T12:00:00" })).toBe(false);
    expect(isValidInspectionInput("create_measure", { ...measure, expiresAt: "2026-12-01Tinvalid" })).toBe(false);
    expect(isValidInspectionInput("resolve_measure_appeal", { ...data, remedy: "lift" })).toBe(false);
    expect(isValidInspectionInput("resolve_measure_appeal", { ...data, outcome: "accepted", remedy: "change", restrictions: ["admin.forum", "admin.forum"] })).toBe(false);
  });
});
