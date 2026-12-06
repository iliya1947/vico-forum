import { isTopicFlagWriteRequest, isTopicFlagWriteTool } from "../../app/forum-control/pin-command.server";
import { inspectionOperation, isRecord } from "../../app/forum-control/transport-wire.server";
import { isReceiptRecheckUnavailable } from "../../app/forum-control/task-progress-status";

export class FixtureBudgetRefused extends Error {}
class FixtureInitialWriteAdmissionDenied extends Error {}

export function fixtureTransportFailure(endpoint: "request" | "status", body: unknown, status: number): Error {
  if (status === 429) return new FixtureBudgetRefused();
  // Only a local initial write with an actual 401 proves this attempt was denied.
  // Read or status failures do not establish a prior command outcome.
  if (status === 401 && endpoint === "request" && isTopicFlagWriteRequest(body))
    return new FixtureInitialWriteAdmissionDenied();
  return new Error("Fixture transport denied");
}
class WaitDeadlineExceeded extends Error {}

export const mcpWaitMs = 8000;

// This bounds observation, not the lifetime of an admitted domain request.
// A timed-out operation may already have registered or committed. The race
// handles late rejection but cannot safely promise cancellation or rollback.
function waitBudget() {
  const started = Date.now(), deadline = started + mcpWaitMs;
  return {
    elapsed: () => Date.now() - started,
    remaining: () => deadline - Date.now(),
    async run<T>(work: () => Promise<T>): Promise<T> {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw new WaitDeadlineExceeded();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new WaitDeadlineExceeded()), remaining);
        });
        const value = await Promise.race([timeout, work()]);
        if (Date.now() >= deadline) throw new WaitDeadlineExceeded();
        return value;
      } catch (error) {
        // A late rejection can reach the race before its timer callback.
        // At the deadline it is still an expired observation, not a new
        // proved result or a reason to discard the last known state.
        if (Date.now() >= deadline) throw new WaitDeadlineExceeded();
        throw error;
      } finally {
        if (timer !== undefined) clearTimeout(timer);
      }
    },
  };
}

type Result = Record<string, unknown>;
type Input = { version: 1; tool: string; requestId: string; arguments: unknown };
export interface FixtureTransport {
  request(input: Input): Promise<Result>;
  status(requestId: string): Promise<Result>;
  recover(requestId: string): Promise<unknown>;
  afterInitial?(): void;
  beforePoll?(): void;
}

export async function observeConnectedStatus(transport: Pick<FixtureTransport, "status">, requestId: string): Promise<Result> {
  try { return await waitBudget().run(() => transport.status(requestId)); }
  catch (error) {
    if (!(error instanceof FixtureBudgetRefused) && !(error instanceof WaitDeadlineExceeded)) throw error;
    // An observation failure is not a negative command receipt.
    return { requestId, transport: "unavailable", status: "unavailable",
      code: error instanceof FixtureBudgetRefused ? "status-budget-exhausted" : "status-unavailable" };
  }
}

export async function callConnectedForumControl(transport: FixtureTransport, tool = "read_admin_overview", args: unknown = {}): Promise<Result> {
  const budget = waitBudget();
  const requestId = crypto.randomUUID();
  const input: Input = { version: 1, tool, requestId, arguments: args };
  const write = isTopicFlagWriteTool(tool);
  const operation = tool === "prepare_task" || tool === "read_task_status" ? {} : { op: inspectionOperation(tool) ?? tool };
  let outcome: Result;
  let receivedInitialResponse = false;
  try {
    outcome = await budget.run(() => transport.request(input));
    receivedInitialResponse = true;
    transport.afterInitial?.();
  } catch (error) {
    const refused = error instanceof FixtureBudgetRefused;
    const denied = write && !receivedInitialResponse && error instanceof FixtureInitialWriteAdmissionDenied;
    if (write && (!isRecord(args) || typeof args.taskId !== "string")) throw new Error("Missing write task identity", { cause: error });
    return { requestId, ...operation, ...(write && isRecord(args) ? { taskId: args.taskId } : {}),
      status: denied ? "denied" : refused ? "unavailable" : "outcome-unknown",
      code: denied ? "write-admission-denied" : refused ? "request-budget-exhausted" : "transport-unavailable" };
  }
  let retriedDelivery = false, recoveryAttempted = false;
  // A finished write's submit response may be pending only because receipt
  // verification failed. Continue observing, never try to deliver it again.
  let receiptStatusOnly = write && outcome.status === "pending" && !Object.hasOwn(outcome, "receipt") &&
    (outcome.code === "receipt-unavailable" || outcome.code === "receipt-unverified");
  if (receiptStatusOnly) outcome = { ...outcome, status: "unavailable" };
  const isRegistrationObserved = (value: Result) =>
    value.status === "pending" && (value.code === "registered" || value.code === "accepted");
  let registrationObservedAt: number | null = isRegistrationObserved(outcome) ? budget.elapsed() : null;
  const shouldPoll = () => outcome.status === "pending" ||
    (receiptStatusOnly && isReceiptRecheckUnavailable(outcome.status, outcome.code));
  for (let attempt = 0; shouldPoll() && attempt < 24 && budget.remaining() > 0; attempt++) {
    const canonicalId = typeof outcome.requestId === "string" ? outcome.requestId : requestId;
    try {
      await budget.run(() => new Promise<void>(resolve => setTimeout(resolve, 200)));
      transport.beforePoll?.();
      const state = await budget.run(() => transport.status(canonicalId));
      const receipt = isRecord(state.receipt) ? state.receipt : null;
      if (registrationObservedAt === null && isRegistrationObserved(state))
        registrationObservedAt = budget.elapsed();
      receiptStatusOnly ||= write && !receipt && isReceiptRecheckUnavailable(state.status, state.code);
      // Delaying the optional reserve must not open a new late redelivery path.
      const retry = !receiptStatusOnly && !retriedDelivery && canonicalId === requestId && budget.elapsed() < 2200 &&
        outcome.code === "request-delivery-unconfirmed" && state.status === "pending" && state.code === "registered";
      // A receipt-only observation can poll, but cannot redeliver or recover.
      if (!receiptStatusOnly || state.status !== "pending" || receipt) {
        outcome = receipt ?? (isRecord(state.taskProgress) ? state.taskProgress
          : { requestId: canonicalId, ...operation,
            ...(write && isRecord(args) ? { taskId: args.taskId,
              ...(typeof outcome.commandId === "string" ? { commandId: outcome.commandId } : {}) } : {}),
            status: state.status, code: state.code });
      }
      if ((receiptStatusOnly && receipt) || !shouldPoll()) return outcome;
      // This conservative fixture delay is not evidence of the database grace.
      // A failed or uncertain attempt still consumes the only local attempt.
      if (!receiptStatusOnly && !recoveryAttempted && registrationObservedAt !== null &&
          budget.elapsed() - registrationObservedAt >= 2200 && isRegistrationObserved(outcome)) {
        recoveryAttempted = true;
        await budget.run(() => transport.recover(canonicalId));
      }
      if (retry) {
        retriedDelivery = true;
        outcome = await budget.run(() => transport.request(input));
      }
    } catch (error) {
      if (error instanceof WaitDeadlineExceeded || write) return outcome;
      // An ordinary poll failure after known registration retains the
      // original safe correlation. Do not infer terminal failure.
      return { requestId: canonicalId, ...operation, status: "pending", code: "status-unavailable" };
    }
  }
  return outcome;
}
