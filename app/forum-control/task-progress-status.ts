export const taskStepProgressStatuses = [
  "pending", "not-dispatched", "committed", "not-committed", "denied", "conflict",
  "stale", "unavailable", "outcome-unknown", "skipped",
] as const;

export const targetProgressStatuses = [
  "completed", "awaiting-dispatch", "pending", "stopped", "outcome-unknown", "partial",
] as const;

export const taskPageTransportStatuses = ["pending", "published", "unavailable", "outcome-unknown", "not-required"] as const;
type ReceiptCheckFailureCode = "receipt-unavailable" | "receipt-unverified";

export function receiptCheckFailure(readScope: boolean, code: ReceiptCheckFailureCode) {
  return { status: readScope ? "unavailable" : "pending", code } as const;
}

export function isReceiptRecheckUnavailable(status: unknown, code: unknown): boolean {
  return status === "unavailable" && (code === "receipt-unavailable" || code === "receipt-unverified");
}

export interface TaskStepObservation {
  readonly status: typeof taskStepProgressStatuses[number];
  readonly code?: string;
  readonly receipt?: unknown;
  readonly requestId?: unknown;
}

/** A page is not evidence about off-page outcomes or missing retained steps. */
export function describeTargetProgress(coverage: "manifest" | "receipts-only", targetStepCount: number,
  observed: readonly TaskStepObservation[]): typeof targetProgressStatuses[number] {
  if (coverage !== "manifest" || !observed.length || observed.length !== targetStepCount) return "partial";
  if (observed.some(step => step.status === "outcome-unknown" || (!step.receipt && !step.requestId &&
      isReceiptRecheckUnavailable(step.status, step.code)))) return "outcome-unknown";
  if (observed.some(step => step.status === "pending")) return "pending";
  if (observed.some(step => step.status !== "committed" && step.status !== "not-dispatched")) return "stopped";
  return observed.every(step => step.status === "committed") ? "completed" : "awaiting-dispatch";
}

/** Only an observed delivery or receipt contributes a transport status. */
export function observeTaskPageTransport(observed: readonly TaskStepObservation[]): typeof taskPageTransportStatuses[number] {
  if (observed.some(step => step.status === "outcome-unknown")) return "outcome-unknown";
  if (observed.some(step => step.status === "pending")) return "pending";
  if (observed.some(step => !step.receipt && step.status !== "not-dispatched" && step.status !== "skipped")) return "unavailable";
  return observed.some(step => step.receipt) ? "published" : "not-required";
}
