import { describe, expect, it } from "vitest";
import { requestStatusDescriptor } from "./task-tool-contract";

type Condition = {
  readonly required?: readonly string[];
  readonly properties?: Readonly<Record<string, Condition>>;
  readonly const?: string;
  readonly enum?: readonly string[];
  readonly not?: Condition;
  readonly if?: Condition;
  readonly then?: Condition;
  readonly else?: Condition;
};

function matchesCondition(condition: Condition, value: unknown): boolean {
  if (condition.const !== undefined && value !== condition.const) return false;
  if (condition.enum && !condition.enum.some(item => item === value)) return false;
  if (condition.not && matchesCondition(condition.not, value)) return false;
  if (condition.required || condition.properties) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const record = value as Record<string, unknown>;
    if (condition.required?.some(field => !Object.hasOwn(record, field))) return false;
    if (Object.entries(condition.properties ?? {}).some(([field, constraint]) =>
      Object.hasOwn(record, field) && !matchesCondition(constraint, record[field]))) return false;
  }
  if (!condition.if) return true;
  const branch = matchesCondition(condition.if, value) ? condition.then : condition.else;
  return !branch || matchesCondition(branch, value);
}

const acceptsStatusEnvelope = (value: Record<string, unknown>) => {
  const schema = requestStatusDescriptor.outputSchema;
  return schema.required.every(field => Object.hasOwn(value, field)) &&
    Object.keys(value).every(field => Object.hasOwn(schema.properties, field)) &&
    schema.allOf.every(condition => matchesCondition(condition, value));
};

describe("read_request_status verified receipt envelope", () => {
  const requestId = "e8a018dd-8428-45d0-8a39-95a2f9bbab01";
  const taskId = "e8a018dd-8428-45d0-8a39-95a2f9bbab02";
  const committed = { status: "committed", transport: "published", requestId, code: "applied" };
  const receipt = { requestId, taskId, commandId: taskId, op: "pin_topic", status: "committed",
    code: "applied", target: { kind: "topic", id: "topic" }, changed: true };

  it("requires a published, matching receipt before reporting committed", () => {
    expect(acceptsStatusEnvelope({ ...committed, receipt })).toBe(true);
    expect(acceptsStatusEnvelope(committed)).toBe(false);
    expect(acceptsStatusEnvelope({ ...committed, receipt, transport: "unavailable" })).toBe(false);
    expect(acceptsStatusEnvelope({ ...committed, receipt: { ...receipt, status: "stale" } })).toBe(false);
    expect(acceptsStatusEnvelope({ ...committed, receipt, status: "pending" })).toBe(false);
    const verifiedNegative = { requestId, transport: "published", status: "stale", code: "baseline-changed",
      receipt: { requestId, taskId, commandId: taskId, op: "pin_topic", status: "stale",
        code: "baseline-changed", attemptedTarget: { kind: "topic", id: "topic" } } };
    expect(acceptsStatusEnvelope(verifiedNegative)).toBe(true);
    const withoutAttempt: Record<string, unknown> = { ...verifiedNegative.receipt };
    delete withoutAttempt.attemptedTarget;
    expect(acceptsStatusEnvelope({ ...verifiedNegative, receipt: withoutAttempt })).toBe(false);
  });

  it("preserves bare expiry, receipt-check unavailability and task-only transport", () => {
    const bare = { requestId, status: "stale", transport: "unavailable", code: "receipt-expired" };
    expect(acceptsStatusEnvelope(bare)).toBe(true);
    expect(acceptsStatusEnvelope({ ...bare, transport: "published" })).toBe(false);
    expect(acceptsStatusEnvelope({ ...bare, status: "unavailable", code: "receipt-unverified" })).toBe(true);
    expect(acceptsStatusEnvelope({ ...bare, status: "pending", transport: "pending", code: "started" })).toBe(true);
    expect(acceptsStatusEnvelope({ ...bare, status: "outcome-unknown", transport: "outcome-unknown" })).toBe(true);
    const taskProgress = { requestId, taskId, mode: "bulk", transport: "not-required", targets: [
      { targetIndex: 1, status: "awaiting-dispatch", steps: [
        { stepIndex: 0, op: "pin_topic", status: "not-dispatched", code: "not-dispatched" },
      ] },
    ], nextCursor: null };
    const page = { requestId, status: "read-ok", transport: "not-required", code: "task-progress", taskProgress };
    expect(acceptsStatusEnvelope(page)).toBe(true);
    expect(acceptsStatusEnvelope({ ...page, transport: "pending" })).toBe(false);
    expect(acceptsStatusEnvelope({ ...page, receipt })).toBe(false);
  });
});
