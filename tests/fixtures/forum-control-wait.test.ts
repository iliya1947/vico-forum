// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callConnectedForumControl, observeConnectedStatus, fixtureTransportFailure, FixtureBudgetRefused, mcpWaitMs, type FixtureTransport } from "./forum-control-wait";

const taskId = "e8a018dd-8428-45d0-8a39-95a2f9bbab01";
const commandId = "fa3fe70d-71ce-4eaa-947f-056680735937";
const step = { taskId, targetIndex: 0, stepIndex: 0 };
const pending = (requestId: string, code = "registered") => ({ requestId, status: "pending", code });
const later = <T>(ms: number, value: T): Promise<T> => new Promise(resolve => setTimeout(() => resolve(value), ms));
const rejectLater = (ms: number): Promise<never> => new Promise((_, reject) =>
  setTimeout(() => reject(new Error("Synthetic late transport failure")), ms));
function fixture() {
  return {
    request: vi.fn<FixtureTransport["request"]>(async input => pending(input.requestId)),
    status: vi.fn<FixtureTransport["status"]>(async id => pending(id)),
    recover: vi.fn<FixtureTransport["recover"]>(async () => undefined),
  };
}
describe("R4-03 local MCP synchronous wait budget", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(0); });
  afterEach(() => { vi.useRealTimers(); });

  it("returns the original correlation at the deadline even if initial registration may have happened", async () => {
    for (const [tool, args, identity] of [
      ["read_category", { categoryId: "category" }, { op: "read_category" }],
      ["inspect_pin_topic", { topicId: "topic" }, { op: "pin_topic" }],
      ["prepare_task", {}, {}],
      ["read_task_status", { taskId }, {}],
      ["pin_topic", step, { op: "pin_topic", taskId }],
    ] as const) {
      const transport = fixture();
      let registered: string | undefined;
      transport.request.mockImplementation(async input => {
        registered = input.requestId; // simulated durable registration before the slow response
        return later(9000, pending(input.requestId));
      });
      const started = Date.now();
      let settled = false;
      const call = callConnectedForumControl(transport, tool, args).then(value => { settled = true; return value; });
      expect(registered).toBe(transport.request.mock.calls[0][0].requestId);
      await vi.advanceTimersByTimeAsync(mcpWaitMs - 1);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(settled).toBe(true);
      expect(await call).toEqual({ requestId: registered, ...identity, status: "outcome-unknown", code: "transport-unavailable" });
      expect(Date.now() - started).toBe(mcpWaitMs);
      await vi.advanceTimersByTimeAsync(1000);
      expect(transport.request).toHaveBeenCalledTimes(1);
      expect(transport.status).not.toHaveBeenCalled();
      expect(transport.recover).not.toHaveBeenCalled();
      // Subsequent explicit status lookup still uses the original ID.
      transport.status.mockImplementation(async id => ({ ...pending(id), transport: "pending" }));
      expect(await observeConnectedStatus(transport, registered!)).toEqual({ ...pending(registered!), transport: "pending" });
    }
  });

  it("does not start a poll after the initial response consumes the remaining wait budget", async () => {
    const transport = fixture();
    transport.request.mockImplementation(input => later(7900, { ...pending(input.requestId), op: "read_admin_overview" }));
    const call = callConnectedForumControl(transport);
    await vi.advanceTimersByTimeAsync(mcpWaitMs);
    const id = transport.request.mock.calls[0][0].requestId;
    expect(await call).toEqual({ ...pending(id), op: "read_admin_overview" });
    expect(transport.status).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(transport.status).not.toHaveBeenCalled();
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("bounds a poll already started and preserves canonical write identity without claiming the late receipt", async () => {
    const transport = fixture();
    const canonicalId = "e7251112-3ab0-41bf-847c-6ec56071e1eb";
    const original = { ...pending(canonicalId, "accepted"), op: "pin_topic", taskId, commandId };
    transport.request.mockImplementation(() => later(7500, original));
    transport.status.mockImplementation(id => later(1000, { requestId: id, status: "committed", receipt: { ...original, status: "committed" } }));
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(7700);
    expect(transport.status).toHaveBeenCalledExactlyOnceWith(canonicalId);
    await vi.advanceTimersByTimeAsync(300);
    expect(await call).toEqual(original);
    expect(Date.now()).toBe(mcpWaitMs);
    await vi.advanceTimersByTimeAsync(1000);
    expect(transport.recover).not.toHaveBeenCalled();
    expect(transport.request).toHaveBeenCalledTimes(1);
  });

  it("preserves the newer observed state when recovery is already in flight at the deadline", async () => {
    const transport = fixture();
    transport.request.mockImplementation(input => later(2100, pending(input.requestId, "request-delivery-unconfirmed")));
    transport.status.mockImplementation(async id => pending(id, "registered"));
    transport.recover.mockImplementation(() => rejectLater(6000));
    const call = callConnectedForumControl(transport, "read_category", { categoryId: "category" });
    await vi.advanceTimersByTimeAsync(4400);
    const id = transport.request.mock.calls[0][0].requestId;
    expect(transport.recover).not.toHaveBeenCalled();
    const pollsBeforeReserve = transport.status.mock.calls.length;
    await vi.advanceTimersByTimeAsync(100);
    expect(transport.recover).toHaveBeenCalledExactlyOnceWith(id);
    await vi.advanceTimersByTimeAsync(3500);
    expect(await call).toEqual({ ...pending(id), op: "read_category" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.status).toHaveBeenCalledTimes(pollsBeforeReserve + 1);
    expect(transport.recover).toHaveBeenCalledTimes(1);
  });

  it("keeps the last proven state if a rejection is observed at the deadline before its timer callback", async () => {
    const transport = fixture();
    transport.request.mockImplementation(async input => ({ ...pending(input.requestId, "accepted"), op: "read_category" }));
    transport.status.mockImplementation(async () => {
      // Simulate an overdue transport rejection reaching the promise race
      // before the event loop delivers the deadline callback.
      vi.setSystemTime(mcpWaitMs);
      throw new Error("Late poll rejection");
    });
    const call = callConnectedForumControl(transport, "read_category", { categoryId: "category" });
    await vi.advanceTimersByTimeAsync(200);
    expect(await call).toEqual({ ...pending(transport.request.mock.calls[0][0].requestId, "accepted"), op: "read_category" });
    expect(transport.status).toHaveBeenCalledTimes(1);
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.recover).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bounds same-ID redelivery and consumes a late failure without another attempt", async () => {
    const transport = fixture();
    transport.request.mockImplementationOnce(async input => pending(input.requestId, "request-delivery-unconfirmed"))
      .mockImplementationOnce(() => rejectLater(9000));
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(200);
    expect(transport.request).toHaveBeenCalledTimes(2);
    const input = transport.request.mock.calls[0][0];
    expect(transport.request.mock.calls[1][0]).toBe(input);
    await vi.advanceTimersByTimeAsync(7800);
    expect(await call).toEqual({ ...pending(input.requestId), op: "pin_topic", taskId });
    await vi.advanceTimersByTimeAsync(2000);
    expect(transport.request).toHaveBeenCalledTimes(2);
    expect(transport.status).toHaveBeenCalledTimes(1);
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("keeps successful same-ID redelivery and verified status receipts inside the budget", async () => {
    const transport = fixture();
    transport.request.mockImplementationOnce(async input => pending(input.requestId, "request-delivery-unconfirmed"))
      .mockImplementationOnce(async input => pending(input.requestId, "accepted"));
    transport.status.mockImplementationOnce(async id => pending(id))
      .mockImplementationOnce(async id => ({ ...pending(id), status: "read-ok",
        receipt: { requestId: id, op: "read_admin_overview", status: "read-ok", code: "overview", result: {} } }));
    const call = callConnectedForumControl(transport);
    await vi.advanceTimersByTimeAsync(400);
    const input = transport.request.mock.calls[0][0];
    expect(await call).toEqual({ requestId: input.requestId, op: "read_admin_overview", status: "read-ok", code: "overview", result: {} });
    expect(transport.request.mock.calls).toEqual([[input], [input]]);
    expect(transport.status.mock.calls).toEqual([[input.requestId], [input.requestId]]);
    expect(transport.recover).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("only rechecks the same status after receipt verification is unavailable", async () => {
    const transport = fixture();
    transport.request.mockImplementation(async input => pending(input.requestId, "request-delivery-unconfirmed"));
    transport.status.mockImplementationOnce(async requestId => ({
      requestId, status: "unavailable", transport: "unavailable", code: "receipt-unavailable",
    })).mockImplementationOnce(id => later(2100, pending(id)))
      .mockImplementationOnce(async requestId => ({ requestId, status: "committed", transport: "published", receipt: {
        requestId, taskId, commandId, op: "pin_topic", status: "committed", code: "applied", changed: true,
        target: { kind: "topic", id: "topic" },
      } }));
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(mcpWaitMs);
    const id = transport.request.mock.calls[0][0].requestId;
    expect(await call).toMatchObject({ requestId: id, taskId, commandId, status: "committed", code: "applied" });
    expect(transport.status.mock.calls).toEqual([[id], [id], [id]]);
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("bounds unavailable verification without reporting a receipt or command outcome", async () => {
    const transport = fixture();
    transport.status.mockImplementation(async requestId => ({
      requestId, status: "unavailable", transport: "unavailable", code: "receipt-unverified",
    }));
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(mcpWaitMs);
    const id = transport.request.mock.calls[0][0].requestId;
    expect(await call).toEqual({ requestId: id, taskId, op: "pin_topic", status: "unavailable", code: "receipt-unverified" });
    expect(transport.status.mock.calls).toEqual(Array.from({ length: 24 }, () => [id]));
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it.each(["receipt-unavailable", "receipt-unverified"])("keeps initial %s unavailable if its status check is refused", async code => {
    const transport = fixture();
    transport.request.mockImplementation(async input => ({ ...pending(input.requestId, code), taskId, commandId, op: "pin_topic" }));
    transport.status.mockRejectedValueOnce(new FixtureBudgetRefused());
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(200);
    const id = transport.request.mock.calls[0][0].requestId;
    expect(await call).toEqual({ requestId: id, taskId, commandId, op: "pin_topic", status: "unavailable", code });
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.status.mock.calls).toEqual([[id]]);
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("returns a fresh published receipt after initial checking unavailability", async () => {
    const transport = fixture();
    const canonicalId = "e8a018dd-8428-45d0-8a39-95a2f9bbab02";
    const receipt = { requestId: canonicalId, taskId, commandId, op: "pin_topic", status: "committed",
      code: "applied", changed: true, target: { kind: "topic", id: "topic" } };
    transport.request.mockResolvedValue({ ...pending(canonicalId, "receipt-unavailable"), taskId, commandId, op: "pin_topic" });
    transport.status.mockResolvedValue({ requestId: canonicalId, status: "committed", transport: "published", receipt });
    const call = callConnectedForumControl(transport, "pin_topic", step);
    await vi.advanceTimersByTimeAsync(200);
    expect(await call).toEqual(receipt);
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.status.mock.calls).toEqual([[canonicalId]]);
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("reports a proven initial write 401 as admission denied without a command receipt", async () => {
    const transport = fixture();
    transport.request.mockImplementation(async input => { throw fixtureTransportFailure("request", input, 401); });
    expect(await callConnectedForumControl(transport, "pin_topic", step)).toEqual({
      requestId: transport.request.mock.calls[0][0].requestId, taskId, op: "pin_topic",
      status: "denied", code: "write-admission-denied",
    });
    expect(transport.request).toHaveBeenCalledTimes(1);
    expect(transport.status).not.toHaveBeenCalled();
    expect(transport.recover).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not turn an upstream failure, read 401, or lost response into a write admission denial", async () => {
    const unavailable = fixture();
    unavailable.request.mockImplementation(async input => { throw fixtureTransportFailure("request", input, 503); });
    expect(await callConnectedForumControl(unavailable, "pin_topic", step)).toMatchObject({
      status: "outcome-unknown", code: "transport-unavailable",
    });
    const read = fixture();
    read.request.mockImplementation(async input => { throw fixtureTransportFailure("request", input, 401); });
    expect(await callConnectedForumControl(read, "read_admin_overview", {})).toMatchObject({
      status: "outcome-unknown", code: "transport-unavailable",
    });
    const lost = fixture();
    const result = await callConnectedForumControl({ ...lost, afterInitial() {
      throw fixtureTransportFailure("request", lost.request.mock.calls[0][0], 401);
    } }, "pin_topic", step);
    expect(result).toMatchObject({ status: "outcome-unknown", code: "transport-unavailable" });
    for (const transport of [unavailable, read, lost]) {
      expect(transport.status).not.toHaveBeenCalled();
      expect(transport.recover).not.toHaveBeenCalled();
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps standalone status 401 as an observation failure", async () => {
    const transport = fixture();
    transport.status.mockImplementation(async () => { throw fixtureTransportFailure("status", { requestId: taskId }, 401); });
    await expect(observeConnectedStatus(transport, taskId)).rejects.toThrow("Fixture transport denied");
    expect(transport.request).not.toHaveBeenCalled();
    expect(transport.recover).not.toHaveBeenCalled();
  });

  it("retains the existing initial loss and poll failure semantics for reads", async () => {
    const initial = fixture();
    const lost = await callConnectedForumControl({ ...initial, afterInitial() { throw new Error("Initial response lost"); } }, "prepare_task", {});
    expect(lost).toEqual({ requestId: initial.request.mock.calls[0][0].requestId, status: "outcome-unknown", code: "transport-unavailable" });
    expect(initial.status).not.toHaveBeenCalled();
    const poll = fixture();
    const call = callConnectedForumControl({ ...poll, beforePoll() { throw new Error("Poll failed"); } }, "read_category", { categoryId: "category" });
    await vi.advanceTimersByTimeAsync(200);
    expect(await call).toEqual({ requestId: poll.request.mock.calls[0][0].requestId, op: "read_category", status: "pending", code: "status-unavailable" });
    expect(poll.status).not.toHaveBeenCalled();
    expect(poll.recover).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("returns a task-progress page without interpreting its per-step pending transport as a new delivery", async () => {
    const transport = fixture();
    const page = (requestId: string) => ({ requestId, taskId, mode: "single", transport: "pending",
      targets: [{ targetIndex: 0, status: "pending", steps: [{ stepIndex: 0, op: "pin_topic", status: "pending", code: "registered" }] }], nextCursor: null });
    transport.request.mockImplementation(async input => page(input.requestId));
    expect(await callConnectedForumControl(transport, "read_task_status", { taskId })).toEqual(page(transport.request.mock.calls[0][0].requestId));
    expect(transport.status).not.toHaveBeenCalled();
    expect(transport.recover).not.toHaveBeenCalled();
    transport.status.mockImplementation(async id => ({ requestId: id, status: "read-ok", code: "task-progress", transport: "pending", taskProgress: page(id) }));
    expect(await observeConnectedStatus(transport, taskId)).toMatchObject({ requestId: taskId, status: "read-ok", taskProgress: page(taskId) });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bounds standalone status without inventing a command outcome and distinguishes a proven budget refusal", async () => {
    const transport = fixture();
    transport.status.mockImplementationOnce(() => rejectLater(9000));
    const call = observeConnectedStatus(transport, taskId);
    await vi.advanceTimersByTimeAsync(mcpWaitMs);
    expect(await call).toEqual({ requestId: taskId, transport: "unavailable", status: "unavailable", code: "status-unavailable" });
    await vi.advanceTimersByTimeAsync(1000);
    transport.status.mockRejectedValueOnce(new FixtureBudgetRefused());
    expect(await observeConnectedStatus(transport, taskId)).toEqual({
      requestId: taskId, transport: "unavailable", status: "unavailable", code: "status-budget-exhausted",
    });
    transport.request.mockRejectedValueOnce(new FixtureBudgetRefused());
    expect(await callConnectedForumControl(transport, "pin_topic", step)).toEqual({
      requestId: transport.request.mock.calls[0][0].requestId, taskId, op: "pin_topic",
      status: "unavailable", code: "request-budget-exhausted",
    });
    expect(transport.recover).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
