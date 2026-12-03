import { describe, expect, it } from "vitest";
import { connectedReadDescriptors, taskStatusDescriptor } from "./task-tool-contract";
import { readToolNames, isValidReadToolInput } from "./read-tool-contract";
import { inspectionToolNames } from "./inspection-tool-contract";
import { writeToolNames, writeToolDescriptor } from "./write-tool-contract";
import { isReadTransportRequest, readRequestDigest } from "./transport-wire.server";
import { scopedReadCursor } from "./read-cursor.server";
import { jsonByteLength, projectRead, ProjectionTooLargeError, readProjections } from "./read-projections";
import { requiresReadProjectionRevalidation, sameReadResult } from "./canonical-reads.server";

const id = "d4864c65-9aa2-41ad-8db2-dc57d6df495c";
const request = (tool: string, args: Record<string, unknown>) => ({ version: 1 as const, tool, requestId: id, arguments: args });

describe("Stage C read and preparation contracts", () => {
  it("exposes each bounded reader and inspection without a write dispatcher", () => {
    const names = connectedReadDescriptors.map(tool => tool.name);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(names)).toEqual(new Set([...readToolNames, ...inspectionToolNames,
      "prepare_task", "read_task_status", "read_request_status"]));
    // Mirror the connected coverage guard: do not silently exclude native
    // readers such as inspect_hidden_topic from the canonical reader set.
    const nonReaders = new Set<string>(["prepare_task", "read_task_status", "read_request_status",
      ...writeToolNames.map(name => "inspect_" + name)]);
    expect(new Set(names.filter(name => !nonReaders.has(name)))).toEqual(new Set(readToolNames));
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

  it("revalidates all resource readers including lists, attention, Move and authorization settings", () => {
    const observationReaders = readToolNames.filter(name => name.startsWith("read_monitor_") || name === "read_super_admin_overview");
    expect(readToolNames.filter(name => !requiresReadProjectionRevalidation(name))).toEqual(observationReaders);
    const stored = { source: "web", coverage: "complete", observedAt: "2026-12-03T00:00:00.000Z", nextCursor: "next",
      projection: { items: [{ id: "user", name: "Original", identityKind: "active" }] } };
    expect(sameReadResult("list_users", stored, { ...stored, observedAt: "2026-12-03T00:00:01.000Z" })).toBe(true);
    expect(sameReadResult("list_users", stored, { ...stored, projection: { items: [{ id: "user", name: "Deleted user", identityKind: "deleted" }] } })).toBe(false);
    expect(sameReadResult("list_users", stored, { ...stored, nextCursor: null })).toBe(false);
    expect(sameReadResult("list_users", stored, { ...stored, coverage: "partial" })).toBe(false);
    const attention = { ...stored, projection: { cases: [{ id: "signal", topicId: "topic", explanation: "private" }] } };
    expect(sameReadResult("read_attention_signals", attention, { ...attention, projection: { cases: [] } })).toBe(false);
    const account = { ...stored, projection: { targetUserId: "user", observedAt: stored.observedAt, sessions: [{ id: "session", status: "active" }] } };
    expect(sameReadResult("read_owner_user_private_profile", account,
      { ...account, projection: { ...account.projection, observedAt: "2026-12-03T00:00:01.000Z" } })).toBe(true);
    expect(sameReadResult("read_owner_user_private_profile", account,
      { ...account, projection: { ...account.projection, sessions: [{ id: "session", status: "expired" }] } })).toBe(false);
  });

  it("reserves post/revision identities and locale under both descriptive and serialized byte budgets", () => {
    const posts = Array.from({ length: 3 }, (_, i) => ({ id: "post-" + i, parentPostId: i ? "post-0" : null,
      body: { id: "revision-" + i, originalContent: i === 0 ? "😀".repeat(5000) : "界".repeat(10000), sourceLocale: "he" },
      attachments: [{ id: "asset-" + i, fileName: "file", detectedType: "text" }] }));
    const result = projectRead(readProjections.read_topic, { id: "topic", posts }, 4096);
    expect(result.partial).toBe(true);
    expect(jsonByteLength(result.projection)).toBeLessThanOrEqual(4096);
    const output = result.projection.posts as typeof posts;
    expect(output.map(post => [post.id, post.parentPostId, post.body.id, post.body.sourceLocale, post.attachments[0].id]))
      .toEqual(posts.map(post => [post.id, post.parentPostId, post.body.id, post.body.sourceLocale, post.attachments[0].id]));
    expect(output[0].body.originalContent.length).toBeGreaterThan(0);
    expect(output[0].body.originalContent.length % 2).toBe(0);
    expect(output[0].body.originalContent).toBe(posts[0].body.originalContent.slice(0, output[0].body.originalContent.length));
    expect(() => projectRead(readProjections.read_topic, { id: "topic", posts }, 10)).toThrow(ProjectionTooLargeError);
    expect(() => projectRead(readProjections.read_authorization_settings,
      { roles: Array.from({ length: 201 }, (_, i) => ({ id: String(i) })) })).toThrow(ProjectionTooLargeError);
    expect(isValidReadToolInput("read_authorization_settings", { cursor: "opaque" })).toBe(true);
    expect(isValidReadToolInput("read_authorization_settings", { after: "raw-key" })).toBe(false);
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
