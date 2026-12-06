import { describe, expect, it } from "vitest";
import { isValidPrepareTaskInput, matchesInputSchema, prepareTaskInputSchema } from "./read-tool-contract";

const inspectionId = (index: number) => "e8a018dd-8428-45d0-8a39-" + String(index).padStart(12, "0");
const target = (count: number, offset = 0) => ({ steps: Array.from({ length: count }, (_, index) => inspectionId(index + offset)) });
const matchesPublishedSchema = (value: unknown) =>
  matchesInputSchema(prepareTaskInputSchema, value) &&
  prepareTaskInputSchema.allOf.every(condition => matchesInputSchema(condition, value));

describe("prepare_task input schema", () => {
  it("publishes the existing mode-specific cardinalities and remains closed", () => {
    for (const [mode, targets, valid] of [
      ["single", [target(1)], true], ["single", [target(0)], false], ["single", [target(2)], false],
      ["single", [target(1), target(1, 1)], false],
      ["compound", [target(1)], false], ["compound", [target(2)], true],
      ["compound", [target(100)], true], ["compound", [target(101)], false],
      ["compound", [target(2), target(1, 2)], false],
      ["bulk", [target(1)], true], ["bulk", [target(1), target(1, 1)], true],
      ["bulk", Array.from({ length: 100 }, (_, index) => target(1, index)), true],
      ["bulk", Array.from({ length: 101 }, (_, index) => target(1, index)), false], ["bulk", [], false],
    ] as const) {
      const value = { mode, targets };
      expect(matchesPublishedSchema(value)).toBe(valid);
      expect(isValidPrepareTaskInput(value)).toBe(valid);
    }
    const extra = { mode: "bulk", targets: [target(1)], actor: "not-an-input" };
    expect(matchesPublishedSchema(extra)).toBe(false);
    expect(isValidPrepareTaskInput(extra)).toBe(false);
  });

  it("keeps cross-target total and uniqueness checks authoritative in runtime", () => {
    const duplicate = { mode: "compound", targets: [{ steps: [inspectionId(0), inspectionId(0)] }] };
    expect(matchesPublishedSchema(duplicate)).toBe(false);
    expect(isValidPrepareTaskInput(duplicate)).toBe(false);
    for (const value of [
      { mode: "bulk", targets: [target(60), target(41, 60)] },
      { mode: "bulk", targets: [target(2), target(2, 1)] },
    ]) {
      expect(matchesPublishedSchema(value)).toBe(true);
      expect(isValidPrepareTaskInput(value)).toBe(false);
    }
  });
});
