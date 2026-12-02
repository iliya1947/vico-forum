import { describe, expect, it } from "vitest";
import { connectedReadDescriptors, taskStatusDescriptor } from "./task-tool-contract";
import { readToolNames } from "./read-tool-contract";
import { inspectionToolNames } from "./inspection-tool-contract";
import { writeToolNames, writeToolDescriptor } from "./write-tool-contract";
import { isReadTransportRequest, readRequestDigest } from "./transport-wire.server";
import { scopedReadCursor } from "./read-cursor.server";
import { projectRead, readProjections } from "./read-projections";

const id = "d4864c65-9aa2-41ad-8db2-dc57d6df495c";
const request = (tool: string, args: Record<string, unknown>) => ({ version: 1 as const, tool, requestId: id, arguments: args });

describe("Stage C read and preparation contracts", () => {
  it("exposes each bounded reader and inspection without a write dispatcher", () => {
    const names = connectedReadDescriptors.map(tool => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of [...readToolNames, ...inspectionToolNames, "prepare_task", "read_task_status"]) {
      expect(names).toContain(name);
    }
    for (const name of writeToolNames) {
      expect(names).not.toContain(name);
      expect(isReadTransportRequest(request(name, { taskId: id, targetIndex: 0, stepIndex: 0 }))).toBe(false);
    }
  });

  it("publishes MCP 2025-11-25 object-root schemas for every connected tool", () => {
    for (const tool of [...connectedReadDescriptors, ...writeToolNames.map(writeToolDescriptor)]) {
      expect(tool.inputSchema).toMatchObject({ type: "object" });
      expect(tool.outputSchema).toMatchObject({ type: "object" });
    }
    const variants = taskStatusDescriptor.outputSchema.anyOf;
    expect(variants).toHaveLength(2);
    expect(variants[0].required).toEqual(["requestId", "status", "code"]);
    expect(variants[1].required).toEqual(["taskId", "mode", "transport", "targets", "nextCursor"]);
    expect(variants.every(schema => schema.type === "object" && schema.additionalProperties === false)).toBe(true);
  });

  it("rejects caller authority and hashes argument content independently of property order", async () => {
    const base = request("inspect_rename_category", { categoryId: "c", name: "New" });
    expect(isReadTransportRequest(base)).toBe(true);
    expect(isReadTransportRequest(request(base.tool, { ...base.arguments, actorId: "owner" }))).toBe(false);
    expect(isReadTransportRequest(request("prepare_task", { mode: "single", targets: [{ steps: [id] }], confirmed: true }))).toBe(false);
    expect(await readRequestDigest(base)).toBe(await readRequestDigest(request(base.tool, { name: "New", categoryId: "c" })));
    expect(await readRequestDigest(base)).not.toBe(await readRequestDigest(request(base.tool, { ...base.arguments, name: "Other" })));
  });

  it("binds the native position to the grant, tool, target and filters", async () => {
    const codec = await scopedReadCursor("test-key", ["read_topic", "grant-a", { topicId: "a" }]);
    const cursor = await codec.encode("next-post");
    expect(await codec.decode(cursor)).toBe("next-post");
    await expect(codec.decode(cursor?.replace("next-post", "different"))).rejects.toThrow();
    const foreign = await scopedReadCursor("test-key", ["read_topic", "grant-b", { topicId: "a" }]);
    await expect(foreign.decode(cursor)).rejects.toThrow();
  });

  it("projects only permitted fields, including nested attachment and session objects", () => {
    const topic = projectRead(readProjections.read_topic, { id: "topic", posts: [{ id: "post",
      attachments: [{ id: "asset", fileName: "example.txt", objectKey: "private-key" }],
    }] });
    expect(topic.projection).toEqual({ id: "topic", posts: [{ id: "post", attachments: [{ id: "asset", fileName: "example.txt" }] }] });
    const account = projectRead(readProjections.read_owner_user_private_profile, { targetUserId: "user", sessions: [
      { id: "session", status: "active", token: "secret" },
    ], passwordHash: "secret" });
    expect(account.projection).toEqual({ targetUserId: "user", sessions: [{ id: "session", status: "active" }] });
  });
});
