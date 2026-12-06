import { isComplaintWriteTool } from "../../db/complaint-command";
import { isAccountWriteTool } from "../../db/account-command";
import { describe, expect, it } from "vitest";
import { matchesInputSchema } from "./read-tool-contract";
import {
  attemptedTargetKind, forumControlScopes, isWriteToolName, parseWriteStepInput,
  writeStepInputSchema, writeToolDescriptor, writeToolNames,
} from "./write-tool-contract";

const input = {
  taskId: "e8a018dd-8428-45d0-8a39-95a2f9bbab01",
  targetIndex: 0,
  stepIndex: 1,
};

describe("forum control write-tool contract", () => {
  it("uses the same inclusive 0–99 coordinate bounds for every write schema and parser", () => {
    for (const name of writeToolNames) {
      const { inputSchema } = writeToolDescriptor(name);
      for (const field of ["targetIndex", "stepIndex"] as const) {
        expect(inputSchema.properties[field]).toEqual({ type: "integer", minimum: 0, maximum: 99 });
        for (const [coordinate, valid] of [[0, true], [99, true], [100, false], [Number.MAX_SAFE_INTEGER, false]] as const) {
          const args = { ...input, [field]: coordinate };
          expect(matchesInputSchema(inputSchema, args)).toBe(valid);
          expect(parseWriteStepInput(args)).toEqual(valid ? args : null);
        }
      }
    }
  });

  it("accepts only the coordinates of an immutable prepared step", () => {
    expect(parseWriteStepInput(input)).toEqual(input);
    for (const extra of ["actor", "userId", "confirmed", "target", "args", "operation", "scope"]) {
      expect(parseWriteStepInput({ ...input, [extra]: true })).toBeNull();
    }
    expect(parseWriteStepInput({ taskId: input.taskId, targetIndex: 0 })).toBeNull();
    expect(parseWriteStepInput(null)).toBeNull();
    expect(parseWriteStepInput([input])).toBeNull();
    for (const targetIndex of [-1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1, "0"]) {
      expect(parseWriteStepInput({ ...input, targetIndex })).toBeNull();
      expect(parseWriteStepInput({ ...input, stepIndex: targetIndex })).toBeNull();
    }
    for (const taskId of ["", "not-a-uuid", input.taskId.toUpperCase(), input.taskId + "\n"]) {
      expect(parseWriteStepInput({ ...input, taskId })).toBeNull();
    }
  });

  it("allows only observation fields and a verified attempted target before commit", () => {
    const observationFields = ["requestId", "taskId", "commandId", "op", "status", "code", "attemptedTarget"];
    for (const name of writeToolNames) {
      const schema = writeToolDescriptor(name).outputSchema;
      const { else: noncommitted } = schema.allOf[0];
      expect(noncommitted?.not.anyOf.map(entry => entry.required)).toEqual(
        Object.keys(schema.properties).filter(field => !observationFields.includes(field)).map(field => [field]));
      expect(schema.required).toEqual(["requestId", "taskId", "op", "status", "code"]);
      expect(schema.allOf[1]).toMatchObject({
        if: { required: ["attemptedTarget"] },
        then: { required: ["commandId"], properties: {
          status: { enum: ["not-committed", "denied", "conflict", "stale", "unavailable"] },
        } },
      });
    }
    for (const op of ["close_topic", "reopen_topic"] as const)
      expect(writeToolDescriptor(op).outputSchema.allOf[0]).toMatchObject({
        then: { required: expect.arrayContaining(["version"]) },
      });
  });

  it.each(["pin_topic", "unpin_topic", "close_topic", "reopen_topic"] as const)(
    "maps %s committed transitions and no-ops to their native History contract",
    name => {
      const { outputSchema } = writeToolDescriptor(name);
      expect(outputSchema.properties.eventId).toMatchObject({ type: "string", minLength: 36, maxLength: 36 });
      expect(outputSchema.properties.eventId).toHaveProperty("pattern");
      expect(outputSchema.allOf).toContainEqual({
        if: { properties: { status: { const: "committed" } } },
        then: { anyOf: [
          { properties: { changed: { const: true } }, required: ["eventId"] },
          { properties: { changed: { const: false } }, not: { required: ["eventId"] } },
        ] },
      });
    },
  );

  it("does not promise notifications for non-notifying Complaint commands", () => {
    for (const name of ["set_complaint_priority_override", "append_complaint_note", "set_complaint_priority_weights"] as const) {
      expect(writeToolDescriptor(name).outputSchema.properties.notificationCount).toEqual({ const: 0 });
    }
    for (const name of ["decide_complaint", "resolve_complaint_appeal"] as const) {
      expect(writeToolDescriptor(name).outputSchema.properties.notificationCount)
        .toEqual({ type: "integer", minimum: 0, maximum: 2147483647 });
    }
    expect(writeToolDescriptor("set_complaint_priority_weights").outputSchema.properties).not.toHaveProperty("eventId");
  });

  it("declares individual OAuth-protected writes with no generic executor", () => {
    expect(new Set(writeToolNames).size).toBe(writeToolNames.length);
    for (const name of writeToolNames) {
      expect(isWriteToolName(name)).toBe(true);
      const tool = writeToolDescriptor(name);
      expect(tool.name).toBe(name);
      expect(tool.inputSchema).toBe(writeStepInputSchema);
      expect(tool.inputSchema.additionalProperties).toBe(false);
      expect(tool.outputSchema.additionalProperties).toBe(false);
      expect(tool.outputSchema.properties.op.const).toBe(name);
      const complaint = isComplaintWriteTool(name);
      const account = isAccountWriteTool(name);
      const measureAppeal = name === "lift_measure" || name === "resolve_measure_appeal";
      const deactivation = name === "deactivate_account";
      const locale = name === "correct_topic_title_locale" || name === "correct_post_locale";
      const visibility = name === "hide_topic" || name === "restore_topic" || name === "hide_post" || name === "restore_post";
      const closure = name === "close_topic" || name === "reopen_topic";
      const moderation = name === "set_help_solution_moderation";
      const solution = name === "set_best_answer" || name === "set_topic_solved";
      const signal = name === "resolve_help_signal";
      const move = name === "move_topic";
      const structure = ["create_category","rename_category","reorder_category","create_section","rename_section","reorder_section","reparent_section"].includes(name);
      const duplicate = name === "confirm_help_duplicate" || name === "remove_help_duplicate" || name === "resolve_help_duplicate_appeal";
      expect(tool.outputSchema.allOf[0].then.required).toEqual(["commandId", "target", "changed", ...(complaint ? ["version", "notificationCount", ...(name !== "set_complaint_priority_weights" ? ["eventId"] : []),
        ...(name === "append_complaint_note" ? ["noteId"] : []), ...(name === "decide_complaint" ? ["decisionId", "decisionOutcome"] : []),
        ...(name === "resolve_complaint_appeal" ? ["appealId", "appealOutcome", "effectiveOutcome"] : [])] : account ? ["version", ...(measureAppeal ? ["appealId", "appealOutcome"] : []), ...(deactivation ? ["deactivatedAt", "retainAtLeastUntil", "eventId"] : [])] : locale ? ["revisionId"] : move ? ["version", "structureVersion", "oldSectionId", "currentSectionId", "oldCategoryId", "targetCategoryId", "visibilityVersion", "isHidden"] : structure ? ["version", "sortPosition", "parentCategoryId", "neighborId", "neighborPosition"] : signal ? ["version", "supersededSignalIds", "signalKind", "signalOutcome", "signalEffect", "relationshipId", "eventId"] : duplicate ? ["version", "supersededSignalIds", "relationshipId", "appealId", "appealOutcome", "eventId"] : (moderation || solution) ? ["version", "supersededSignalIds"] : visibility || closure ? ["version"] : [])]);
      expect(tool.outputSchema.properties.attemptedTarget.properties.kind.const).toBe(attemptedTargetKind(name));
      expect(attemptedTargetKind(name)).toBe(name === "create_custom_role" ? "role-slug" : name === "create_measure" ? "user" :
        name === "create_category" ? "category-collection" : name === "create_section" ? "category" : tool.outputSchema.properties.target.properties.kind.const);
      expect(Object.hasOwn(tool.outputSchema.properties, "supersededSignalIds")).toBe(moderation || duplicate || signal || solution);
      expect(Object.hasOwn(tool.outputSchema.properties, "relationshipId")).toBe(duplicate || signal);
      expect(Object.hasOwn(tool.outputSchema.properties, "signalOutcome")).toBe(signal);
      expect(Object.hasOwn(tool.outputSchema.properties, "sortPosition")).toBe(structure);
      expect(Object.hasOwn(tool.outputSchema.properties, "structureVersion")).toBe(move);
      expect(Object.hasOwn(tool.outputSchema.properties, "appealOutcome")).toBe(duplicate || measureAppeal || name === "resolve_complaint_appeal");
      expect(Object.hasOwn(tool.outputSchema.properties, "revisionId")).toBe(locale);
      expect(Object.hasOwn(tool.outputSchema.properties, "version")).toBe(!locale);
      expect(Object.hasOwn(tool.outputSchema.properties, "notificationCount")).toBe(complaint);
      expect(Object.hasOwn(tool.outputSchema.properties, "eventId")).toBe(name !== "set_complaint_priority_weights");
      expect(Object.hasOwn(tool.outputSchema.properties, "noteId")).toBe(name === "append_complaint_note");
      expect(Object.hasOwn(tool.outputSchema.properties, "decisionId")).toBe(name === "decide_complaint");
      expect(tool.annotations.readOnlyHint).toBe(false);
      expect(tool.annotations.openWorldHint).toBe(false);
      expect(tool._meta.securitySchemes).toEqual([
        { type: "oauth2", scopes: [forumControlScopes.write] },
      ]);
    }
    for (const name of ["execute", "sql", "shell", "fetch", "delete_topic", "reactivate_account", "constructor", "__proto__"]) {
      expect(isWriteToolName(name)).toBe(false);
    }
    expect(writeToolDescriptor("deactivate_account").annotations.destructiveHint).toBe(true);
    expect(writeToolDescriptor("create_category").annotations.destructiveHint).toBe(true);
  });
});
