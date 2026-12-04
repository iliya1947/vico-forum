// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createLocalForumControlMcpFixture, type ConnectedOverview } from "./forum-control-mcp";
import { callConnectedForumControl, type FixtureTransport } from "./forum-control-wait";
import { adminOverviewDescriptor } from "../../app/forum-control/overview-tool-contract";
import { connectedReadDescriptors, requestStatusDescriptor } from "../../app/forum-control/task-tool-contract";
import { forumControlRequestByteLimit, isReadTransportRequest, isValidReadRequestArguments } from "../../app/forum-control/transport-wire.server";
import { forumControlScopes, writeToolDescriptor } from "../../app/forum-control/write-tool-contract";
import {
  isValidReadToolInput, readToolNames, isReadToolName, isValidPrepareTaskInput,
} from "../../app/forum-control/read-tool-contract";

const endpoint = new URL("http://127.0.0.1:8765/mcp");
const step = { taskId: "e8a018dd-8428-45d0-8a39-95a2f9bbab01", targetIndex: 0, stepIndex: 0 };
const request = (method: string, params: object = {}, origin?: string) => new Request(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
    ...(origin ? { Origin: origin } : {}) },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
});

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected JSON object");
  return value as Record<string, unknown>;
}
async function body(response: Response) { return record(await response.json()); }
async function result(response: Response) { return record((await body(response)).result); }

describe("local forum-control fixture", () => {
  it("rejects unknown fields and actor/confirmation injection on read and preparation", () => {
    expect(new Set(readToolNames).size).toBe(readToolNames.length);
    expect(isReadToolName("constructor")).toBe(false);
    for (const name of readToolNames) {
      expect(isValidReadToolInput(name, { actor: "owner" })).toBe(false);
    }
    expect(isValidReadToolInput("read_topic", { topicId: "123" })).toBe(true);
    expect(isValidReadToolInput("read_topic", { topicId: "123", confirmed: true })).toBe(false);
    expect(isValidReadToolInput("read_topic", {})).toBe(false);
    expect(isValidReadToolInput("list_complaint_cases", { page: 0 })).toBe(false);
    const target = { steps: [step.taskId] };
    expect(isValidPrepareTaskInput({ mode: "single", targets: [target] })).toBe(true);
    expect(isValidPrepareTaskInput({ mode: "single", targets: [target, target] })).toBe(false);
    expect(isValidPrepareTaskInput({ mode: "bulk", targets: [target, target] })).toBe(false);
    expect(isValidPrepareTaskInput({ mode: "single", targets: [target], confirmed: true })).toBe(false);
  });

  it("rejects invalid connected arguments for every registered additional tool before transport", async () => {
    const additional = connectedReadDescriptors.filter(tool =>
      tool.name !== adminOverviewDescriptor.name && tool.name !== requestStatusDescriptor.name);
    const call = vi.fn<ConnectedOverview["call"]>(async () => ({ status: "read-ok" }));
    const status = vi.fn<ConnectedOverview["status"]>(async () => ({ status: "read-ok" }));
    const connected: ConnectedOverview = { descriptor: adminOverviewDescriptor, statusDescriptor: requestStatusDescriptor,
      additional, writes: [writeToolDescriptor("pin_topic")], call, status };
    const handler = createLocalForumControlMcpFixture(endpoint,
      async () => new Set([forumControlScopes.read, forumControlScopes.write]), connected);
    const reject = async (name: string, args: unknown) => {
      const response = await handler(request("tools/call", { name, arguments: args }));
      expect(response.status).toBe(200);
      expect(await body(response)).toEqual({ jsonrpc: "2.0", id: 1,
        error: { code: -32602, message: "Invalid tool arguments" } });
    };
    expect(additional.length).toBeGreaterThan(0);
    for (const tool of additional) {
      for (const args of [null, [], "invalid", { actor: "owner" }, { confirmed: true }]) {
        expect(isValidReadRequestArguments(tool.name, args)).toBe(false);
        expect(isReadTransportRequest({ version: 1, tool: tool.name, requestId: step.taskId, arguments: args })).toBe(false);
        await reject(tool.name, args);
      }
      if (tool.inputSchema.required.length > 0) await reject(tool.name, {});
    }
    const target = { steps: [step.taskId] };
    for (const [name, args] of [
      ["list_complaint_cases", { page: 10002 }],
      ["read_complaint_review", { caseId: "case", notes: 0 }],
      ["read_topic", { topicId: "topic", cursor: 1 }],
      ["inspect_pin_topic", { topicId: "topic", confirmed: true }],
      ["inspect_set_help_solution_moderation", { topicId: "topic", status: "outdated", outdatedReason: null }],
      ["inspect_resolve_measure_appeal", { measureId: step.taskId, appealId: step.taskId, outcome: "rejected",
        explanation: "reason", remedy: "lift", restrictions: null, expiresAt: null }],
      ["prepare_task", { mode: "single", targets: [target, target] }],
      ["prepare_task", { mode: "compound", targets: [target] }],
      ["prepare_task", { mode: "bulk", targets: [target, target] }],
      ["read_task_status", { taskId: "not-uuid" }],
      ["read_task_status", { taskId: step.taskId, cursor: null }],
      ["read_admin_overview", { extra: true }],
      ["read_request_status", { requestId: "not-uuid" }],
      ["pin_topic", { ...step, targetIndex: 100 }],
    ] as const) await reject(name, args);
    // A compact MCP message can fit its body limit while the resulting
    // private envelope is too large. This is known before registration.
    const historyArgs = { area: "\u0001".repeat(2048), monitor: "\u0001".repeat(2048),
      origin: "\u0001".repeat(2048), kind: "\u0001".repeat(2048), cursor: "\u0001".repeat(2704) };
    const name = "read_owner_history";
    expect(isValidReadRequestArguments(name, historyArgs)).toBe(true);
    expect(new TextEncoder().encode(await request("tools/call", { name, arguments: historyArgs }).text()).byteLength)
      .toBeLessThanOrEqual(forumControlRequestByteLimit);
    expect(new TextEncoder().encode(JSON.stringify({ version: 1, tool: name,
      requestId: step.taskId, arguments: historyArgs })).byteLength).toBeGreaterThan(forumControlRequestByteLimit);
    await reject(name, historyArgs);
    expect(call).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();

    // A valid input shape is not a proof of domain applicability. Preserve
    // the original args for authoritative inspection and cursor validation.
    for (const [name, args] of [
      ["read_topic", { topicId: "topic" }],
      ["inspect_pin_topic", { topicId: "topic" }],
      ["prepare_task", { mode: "single", targets: [target] }],
      ["read_task_status", { taskId: step.taskId, cursor: "invalid-domain-cursor" }],
    ] as const) {
      const count = call.mock.calls.length;
      expect(isValidReadRequestArguments(name, args)).toBe(true);
      expect(isReadTransportRequest({ version: 1, tool: name, requestId: step.taskId, arguments: args })).toBe(true);
      expect((await result(await handler(request("tools/call", { name, arguments: args })))).isError).toBe(false);
      expect(call).toHaveBeenCalledTimes(count + 1);
      expect(call.mock.calls.at(-1)?.slice(1)).toEqual([name, args]);
    }
    expect((await result(await handler(request("tools/call", { name: "read_admin_overview" })))).isError).toBe(false);
    expect(call.mock.calls.at(-1)?.length).toBe(1);
    expect((await result(await handler(request("tools/call", { name: "read_request_status",
      arguments: { requestId: step.taskId } })))).isError).toBe(false);
    expect(status).toHaveBeenCalledTimes(1);
    expect(status.mock.calls[0][1]).toBe(step.taskId);
    expect((await result(await handler(request("tools/call", { name: "pin_topic", arguments: step })))).isError).toBe(false);
    expect(call.mock.calls.at(-1)?.slice(1)).toEqual(["pin_topic", step]);

    const writeOnly = createLocalForumControlMcpFixture(endpoint, async () => new Set([forumControlScopes.write]), connected);
    const count = call.mock.calls.length;
    expect((await result(await writeOnly(request("tools/call", { name: "read_topic",
      arguments: { topicId: "topic" } })))).isError).toBe(true);
    expect(call).toHaveBeenCalledTimes(count);
  });

  it("retains genuine initial response loss after valid connected argument admission", async () => {
    const requestTransport = vi.fn<FixtureTransport["request"]>(async input =>
      ({ requestId: input.requestId, status: "pending", code: "registered" }));
    const statusTransport = vi.fn<FixtureTransport["status"]>(async requestId =>
      ({ requestId, status: "pending", code: "registered" }));
    const recover = vi.fn<FixtureTransport["recover"]>(async () => undefined);
    const connected: ConnectedOverview = {
      descriptor: adminOverviewDescriptor, statusDescriptor: requestStatusDescriptor,
      additional: connectedReadDescriptors.filter(tool =>
        tool.name !== adminOverviewDescriptor.name && tool.name !== requestStatusDescriptor.name),
      call: (_source, tool, args) => callConnectedForumControl({ request: requestTransport,
        status: statusTransport, recover, afterInitial() { throw Error("Initial response lost"); } }, tool, args),
      status: (_source, requestId) => statusTransport(requestId),
    };
    const handler = createLocalForumControlMcpFixture(endpoint, async () => new Set([forumControlScopes.read]), connected);
    for (const [name, args, identity] of [
      ["read_topic", { topicId: "topic" }, { op: "read_topic" }],
      ["inspect_pin_topic", { topicId: "topic" }, { op: "pin_topic" }],
      ["prepare_task", { mode: "single", targets: [{ steps: [step.taskId] }] }, {}],
      ["read_task_status", { taskId: step.taskId }, {}],
    ] as const) {
      const before = requestTransport.mock.calls.length;
      const response = await result(await handler(request("tools/call", { name, arguments: args })));
      expect(response.isError).toBe(false);
      expect(requestTransport).toHaveBeenCalledTimes(before + 1);
      const sent = requestTransport.mock.calls[before][0];
      expect(sent).toMatchObject({ version: 1, tool: name, arguments: args });
      expect(response.structuredContent).toEqual({ requestId: sent.requestId, ...identity,
        status: "outcome-unknown", code: "transport-unavailable" });
      expect(statusTransport).toHaveBeenCalledTimes(before);
      const observed = await result(await handler(request("tools/call", { name: "read_request_status",
        arguments: { requestId: sent.requestId } })));
      expect(observed.structuredContent).toEqual({ requestId: sent.requestId, status: "pending", code: "registered" });
      expect(statusTransport).toHaveBeenLastCalledWith(sent.requestId);
      expect(requestTransport).toHaveBeenCalledTimes(before + 1);
    }
    expect(recover).not.toHaveBeenCalled();
  });

  it("enforces admission and read/write scope independently for every invocation", async () => {
    const read = createLocalForumControlMcpFixture(endpoint, async () => new Set([forumControlScopes.read]));
    const write = createLocalForumControlMcpFixture(endpoint, async () => new Set([forumControlScopes.write]));
    const denied = createLocalForumControlMcpFixture(endpoint, async () => null);
    expect((await denied(request("tools/list"))).status).toBe(401);
    expect((await read(request("tools/list", {}, "https://invalid.example"))).status).toBe(403);
    const list = await result(await read(request("tools/list")));
    if (!Array.isArray(list.tools)) throw new Error("Expected tool list");
    expect(list.tools.map((tool: unknown) => record(tool).name)).toEqual(["read_admin_overview"]);
    const overview = await result(await read(request("tools/call", { name: "read_admin_overview", arguments: {} })));
    expect(overview.structuredContent).toEqual({ fixture: true, status: "read-ok", topics: 3, users: 2 });
    const blocked = await result(await read(request("tools/call", { name: "pin_topic", arguments: step })));
    expect(blocked.isError).toBe(true);
    const noRead = await result(await write(request("tools/call", { name: "read_admin_overview" })));
    expect(noRead.isError).toBe(true);
    for (const name of ["pin_topic", "create_custom_role", "deactivate_account"]) {
      const response = await result(await write(request("tools/call", { name, arguments: step })));
      expect(response.structuredContent).toMatchObject({
        op: name, status: "unavailable", code: "local-fixture-no-domain-effect",
      });
    }
    const generic = await body(await write(request("tools/call", { name: "execute", arguments: step })));
    expect(record(generic.error).code).toBe(-32602);
    const injected = await body(await read(new Request(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", actor: "owner", confirmed: true }),
    })));
    expect(record(injected.error).code).toBe(-32600);
  });
});
