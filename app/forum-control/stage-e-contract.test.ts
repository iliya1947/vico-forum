import { describe, expect, it } from "vitest";
import { sha256Text } from "../localization/fingerprint";
import { canonicalJson } from "./transport-wire.server";
import { readPreparedTask, type PreparedTarget, type PreparedStep, type PreparedManifest } from "./prepared-task.server";
import { isPinWriteRequest, preparedPin, selectPreparedPin, type PinWriteTool } from "./pin-command.server";

const taskId = "d4864c65-9aa2-41ad-8db2-dc57d6df495c";
const grantId = "grant-a";
const ids = ["82080d3f-680c-4e27-a1e6-72923ba80698", "972dba6e-72ae-4615-af82-c90c662cbdf1",
  "93e57862-515a-4c64-907b-e80f33ed49a4"];
function step(op: PinWriteTool, topicId: string, index: number, after?: number[]): PreparedStep {
  return {
    inspectionId: ids[index], op, args: { topicId }, summary: op, observedAt: "2026-11-29T00:00:00.000Z",
    target: { kind: "topic", id: topicId }, dependencies: ["topic:" + topicId],
    consequences: [], preconditions: Object.entries({
      topicId, titleRevisionId: "revision-" + topicId, sectionId: "section",
      visibilityVersion: 0, locationVersion: "0", isPinned: false, pinPosition: "0",
    }).map(([name, value]) => ({ name, value })), ...(after ? { after } : {}),
  };
}
async function manifest(mode: PreparedManifest["mode"], targets: PreparedTarget[]): Promise<PreparedManifest> {
  return { taskId, mode, targets, digest: await sha256Text(canonicalJson({ version: 1, grantId, mode, targets })) };
}

describe("Stage E immutable manifest and task-step coordinates", () => {
  it("resolves every exact coordinate of a compound or independent bulk manifest", async () => {
    const value = await manifest("bulk", [
      { targetIndex: 0, steps: [step("pin_topic", "one", 0), step("unpin_topic", "one", 1, [0])] },
      { targetIndex: 1, steps: [step("pin_topic", "two", 2)] },
    ]);
    const parsed = await readPreparedTask(value, grantId, taskId);
    expect(parsed).toEqual(value);
    if (!parsed) throw new Error("Expected valid manifest");
    expect(selectPreparedPin(parsed, { taskId, targetIndex: 0, stepIndex: 1 }, "unpin_topic"))
      .toMatchObject({ topicId: "one", pinPosition: "0" });
    expect(selectPreparedPin(parsed, { taskId, targetIndex: 1, stepIndex: 0 }, "pin_topic"))
      .toMatchObject({ topicId: "two" });
    expect(selectPreparedPin(parsed, { taskId, targetIndex: 0, stepIndex: 1 }, "pin_topic")).toBeNull();
    expect(selectPreparedPin(parsed, { taskId, targetIndex: 1, stepIndex: 1 }, "pin_topic")).toBeNull();
    const compound = await manifest("compound", value.targets.slice(0, 1));
    expect(await readPreparedTask(compound, grantId, taskId)).toEqual(compound);
  });

  it("rejects wrong grant, changed digest, noncontiguous target indices and altered task shape", async () => {
    const value = await manifest("single", [{ targetIndex: 0, steps: [step("pin_topic", "one", 0)] }]);
    expect(await readPreparedTask(value, "other-grant", taskId)).toBeNull();
    expect(await readPreparedTask({ ...value, targets: [{ targetIndex: 0, steps: [step("pin_topic", "two", 0)] }] },
      grantId, taskId)).toBeNull();
    expect(await readPreparedTask(await manifest("single", [{ targetIndex: 1, steps: [step("pin_topic", "one", 0)] }]),
      grantId, taskId)).toBeNull();
    expect(await readPreparedTask(await manifest("single", [{ targetIndex: 0, steps: [
      step("pin_topic", "one", 0), step("unpin_topic", "one", 1, [0]),
    ] }]), grantId, taskId)).toBeNull();
  });

  it("rejects missing or forged causal links, duplicate operations and dependent bulk targets even with a valid digest", async () => {
    for (const targets of [
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("unpin_topic", "one", 1)] }],
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("pin_topic", "two", 1, [0])] }],
      [{ targetIndex: 0, steps: [step("pin_topic", "one", 0), step("pin_topic", "one", 1, [0])] }],
    ]) expect(await readPreparedTask(await manifest("compound", targets), grantId, taskId)).toBeNull();
    const dependent = await manifest("bulk", [
      { targetIndex: 0, steps: [step("pin_topic", "one", 0)] },
      { targetIndex: 1, steps: [step("unpin_topic", "one", 1)] },
    ]);
    expect(await readPreparedTask(dependent, grantId, taskId)).toBeNull();
  });

  it("preserves the single-step execution boundary until ordered admission is connected", async () => {
    const single = await manifest("single", [{ targetIndex: 0, steps: [step("pin_topic", "one", 0)] }]);
    const compound = await manifest("compound", [
      { targetIndex: 0, steps: [step("pin_topic", "one", 0), step("unpin_topic", "one", 1, [0])] },
    ]);
    expect(await preparedPin(single, grantId, taskId, "pin_topic")).toMatchObject({ topicId: "one" });
    expect(await preparedPin(compound, grantId, taskId, "pin_topic")).toBeNull();
    expect(isPinWriteRequest({ version: 1, tool: "unpin_topic", requestId: ids[0],
      arguments: { taskId, targetIndex: 0, stepIndex: 1 } })).toBe(false);
  });
});
