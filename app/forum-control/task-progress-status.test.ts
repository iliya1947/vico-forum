import { describe, expect, it } from "vitest";
import { describeTargetProgress, observeTaskPageTransport, type TaskStepObservation } from "./task-progress-status";

describe("task progress target and transport", () => {
  const committed: TaskStepObservation = { status: "committed", receipt: {} };
  const undispatched: TaskStepObservation = { status: "not-dispatched" };
  const skipped: TaskStepObservation = { status: "skipped" };
  const pending: TaskStepObservation = { status: "pending" };
  const unknown: TaskStepObservation = { status: "outcome-unknown" };
  const stale: TaskStepObservation = { status: "stale", receipt: {} };

  it("does not describe undispatched or skipped work as active delivery or published receipts", () => {
    expect(observeTaskPageTransport([undispatched, skipped])).toBe("not-required");
    expect(observeTaskPageTransport([committed, undispatched])).toBe("published");
    expect(observeTaskPageTransport([pending, undispatched])).toBe("pending");
    expect(observeTaskPageTransport([pending, unknown, undispatched])).toBe("outcome-unknown");
    expect(observeTaskPageTransport([{ status: "stale" }, undispatched])).toBe("unavailable");
  });

  it("summarizes complete visible targets without inferring unseen outcomes", () => {
    expect(describeTargetProgress("manifest", 2, [committed, committed])).toBe("completed");
    expect(describeTargetProgress("manifest", 2, [committed, undispatched])).toBe("awaiting-dispatch");
    expect(describeTargetProgress("manifest", 2, [pending, undispatched])).toBe("pending");
    expect(describeTargetProgress("manifest", 2, [unknown, undispatched])).toBe("outcome-unknown");
    expect(describeTargetProgress("manifest", 3, [committed, stale, skipped])).toBe("stopped");
    expect(describeTargetProgress("manifest", 3, [committed, stale])).toBe("partial");
    expect(describeTargetProgress("receipts-only", 1, [committed])).toBe("partial");
  });
});
