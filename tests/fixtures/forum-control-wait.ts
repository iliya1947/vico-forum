import { isTopicFlagWriteTool, type TopicFlagWriteTool } from "../../app/forum-control/pin-command.server";
import { matchesInputSchema } from "../../app/forum-control/read-tool-contract";
import { exactKeys, inspectionOperation, isRecord, isTransportUuid } from "../../app/forum-control/transport-wire.server";
import { plannedTargetSchema, plannedWriteObservationStatuses } from "../../app/forum-control/write-tool-contract";

export class FixtureBudgetRefused extends Error {}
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

function polledPlannedTarget(state: Result, requestId: string, tool: TopicFlagWriteTool, taskId: unknown, commandId: unknown) {
  // Only the authenticated status observation for this write can supply a plan.
  // It is not receipt evidence and must not be inferred from call arguments.
  if (!isTransportUuid(requestId) || state.requestId !== requestId || !isTransportUuid(taskId) ||
      state.taskId !== taskId || state.op !== tool ||
      !plannedWriteObservationStatuses.some(status => status === state.status) ||
      state.transport !== (state.status === "pending" || state.status === "outcome-unknown" ? state.status : "unavailable") ||
      state.code === "receipt-expired" || typeof state.code !== "string" || !state.code.length || state.code.length > 128 ||
      Object.hasOwn(state, "receipt") || Object.hasOwn(state, "taskProgress") ||
      (Object.hasOwn(state, "commandId") && (!isTransportUuid(state.commandId) ||
        (typeof commandId === "string" && state.commandId !== commandId)))) return;

  const schema = plannedTargetSchema(tool);
  const target = state.plannedTarget;
  if ("oneOf" in schema && exactKeys(target, schema.oneOf[1].required) &&
      target.kind === schema.oneOf[1].properties.kind.const && isTransportUuid(target.inspectionId)) {
    return { kind: target.kind, inspectionId: target.inspectionId };
  }
  const known = "oneOf" in schema ? schema.oneOf[0] : schema;
  if (!exactKeys(target, known.required) || target.kind !== known.properties.kind.const || typeof target.id !== "string") return;
  const id = known.properties.id;
  if ("const" in id ? target.id === id.const : matchesInputSchema(id, target.id)) {
    return { kind: target.kind, id: target.id };
  }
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
  try {
    outcome = await budget.run(() => transport.request(input));
    transport.afterInitial?.();
  } catch (error) {
    const refused = error instanceof FixtureBudgetRefused;
    if (write && (!isRecord(args) || typeof args.taskId !== "string")) throw new Error("Missing write task identity", { cause: error });
    return { requestId, ...operation, ...(write && isRecord(args) ? { taskId: args.taskId } : {}),
      status: refused ? "unavailable" : "outcome-unknown",
      code: refused ? "request-budget-exhausted" : "transport-unavailable" };
  }
  // A write submitted under a fresh UUID may have been registered as an
  // alias. Only its own authenticated submission reply can correlate us
  // back to the original command; a status poll alone cannot switch IDs.
  const submittedCanonical = write && isRecord(args) && isTransportUuid(args.taskId) &&
    isTransportUuid(outcome.requestId) && isTransportUuid(outcome.commandId) &&
    outcome.taskId === args.taskId && outcome.op === tool && outcome.status === "pending" &&
    outcome.code === "request-delivery-not-sent" &&
    !Object.hasOwn(outcome, "receipt") && !Object.hasOwn(outcome, "taskProgress")
    ? { requestId: outcome.requestId, taskId: args.taskId, commandId: outcome.commandId } : undefined;

  let retriedDelivery = false, recoveryAttempted = false;
  for (let attempt = 0; outcome.status === "pending" && attempt < 24 && budget.remaining() > 0; attempt++) {
    const canonicalId = typeof outcome.requestId === "string" ? outcome.requestId : requestId;
    try {
      await budget.run(() => new Promise<void>(resolve => setTimeout(resolve, 200)));
      transport.beforePoll?.();
      const state = await budget.run(() => transport.status(canonicalId));
      // Only fresh positive no-send evidence can authorize one retry under
      // the original ID. The server still checks the write grant, exact
      // request digest and durable first-publication reservation.
      const correlatedAlias = submittedCanonical?.requestId === canonicalId &&
        (!Object.hasOwn(state, "op") || state.op === tool) &&
        (!Object.hasOwn(state, "taskId") || state.taskId === submittedCanonical.taskId) &&
        (!Object.hasOwn(state, "commandId") || state.commandId === submittedCanonical.commandId);
      const retry = !retriedDelivery && isTransportUuid(canonicalId) && outcome.requestId === canonicalId &&
        (canonicalId === requestId || correlatedAlias) && outcome.code === "request-delivery-not-sent" &&
        state.requestId === canonicalId && state.status === "pending" && state.transport === "pending" &&
        state.code === outcome.code && !Object.hasOwn(state, "receipt") && !Object.hasOwn(state, "taskProgress");
      const plannedTarget = write && isRecord(args)
        ? polledPlannedTarget(state, canonicalId, tool, args.taskId, outcome.commandId) : undefined;
      // Record the latest observed state BEFORE awaiting optional recovery
      // or same-ID delivery. Never discard it on an ambiguous timeout.
      outcome = isRecord(state.receipt) ? state.receipt
        : isRecord(state.taskProgress) ? state.taskProgress
          : { requestId: canonicalId, ...operation,
            ...(write && isRecord(args) ? { taskId: args.taskId,
              ...(typeof outcome.commandId === "string" ? { commandId: outcome.commandId } : {}) } : {}),
            status: state.status, code: state.code, ...(plannedTarget ? { plannedTarget } : {}) };
      if (outcome.status !== "pending") return outcome;
      // Recovery is an observation-backed fallback, not republication. The
      // server still needs to find and verify the existing inbox comment.
      const canObserveRecovery = isTransportUuid(canonicalId) && state.requestId === canonicalId &&
        state.status === "pending" &&
        (state.code === "registered" || state.code === "accepted" ||
          (state.transport === "pending" && state.code === "request-delivery-unconfirmed"));
      if (!recoveryAttempted && budget.elapsed() >= 2200 && canObserveRecovery) {
        recoveryAttempted = true;
        await budget.run(() => transport.recover(canonicalId));
      }
      if (retry) {
        retriedDelivery = true;
        outcome = await budget.run(() => transport.request({ ...input, requestId: canonicalId }));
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
