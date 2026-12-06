import { describe, expect, it } from "vitest";
import { createPreflight } from "./preflight.server";
import { readPreparedTask } from "./prepared-task.server";
import { selectPreparedStructure } from "./structure-command.server";
import { selectPreparedAccount } from "./account-command.server";
import type { createCanonicalReads } from "./canonical-reads.server";
import type { ForumControlGrant } from "./delegation-admission.server";
import { canonicalJson } from "./transport-wire.server";
import { forumControlScopes } from "./write-tool-contract";

const measureId = "10000000-0000-4000-8000-000000000001";
const appealId = "10000000-0000-4000-8000-000000000002";
function fixture() {
  const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session", clientId: "client",
    issuer: "https://example.test", resource: "https://example.test/mcp", repositoryId: "repo",
    scopes: [forumControlScopes.read], revokedAt: null };
  const artifacts = new Map<string, { tool: string; artifact: Record<string, unknown> }>();
  const reads = {
    authorization: { forUser: () => ({ has: async () => true }) },
    structurePreparation: async (_actor: string, op: string, args: Record<string, unknown>) => {
      const reparent = op === "reparent_section";
      const parent = op === "create_category" ? null : String(args.targetCategoryId ?? args.categoryId);
      const plannedChanged = !reparent || parent !== "parent";
      return { resourceId: op === "create_category" ? "ordinary-categories" : reparent ? "section" : "parent",
        structureVersion: "1", beforeName: reparent ? "Section" : null, beforePosition: reparent ? "0" : null,
        parentCategoryId: reparent ? "parent" : null, targetCategoryId: parent,
        neighborId: null, neighborPosition: null, appendPosition: plannedChanged ? "1" : null, plannedChanged };
    },
    accountPreparation: async (_actor: string, op: string) => ({ accountCommand: true, revision: "1",
      facts: canonicalJson(op === "create_custom_role" ? { slugExists: false } : {
        target: { id: "member", active: true }, measure: { id: measureId, version: 1, issuerFloor: 1,
          restrictions: ["replies.create"], expiresAt: null, appeals: [{ id: appealId, status: "pending" }] },
      }) }),
  } as unknown as ReturnType<typeof createCanonicalReads>;
  const call = createPreflight(reads, "fixture-secret");
  return { grant, async invoke(tool: string, args: Record<string, unknown>) {
    const value = await call({ version: 1, requestId: crypto.randomUUID(), tool, arguments: args }, grant,
      async id => artifacts.get(id) ?? null);
    if (value.status !== "read-ok") throw new Error("Expected read-ok: " + value.status);
    if (value.artifact) artifacts.set(value.artifact.id, { tool, artifact: value.artifact.data });
    return value;
  } };
}

describe("C08 public creation and consequence previews", () => {
  it.each([
    ["create_category", { name: "Category" }, { kind: "category-collection", id: "ordinary-categories" }, "category"],
    ["create_section", { categoryId: "parent", name: "Section" }, { kind: "category", id: "parent" }, "section"],
    ["create_custom_role", { slug: "new-role", displayName: "New role" }, { kind: "role-slug", id: "new-role" }, "role"],
  ] as const)("labels %s outwardly without changing the durable selector", async (op, args, target, privateKind) => {
    const { invoke, grant } = fixture();
    const inspected = await invoke("inspect_" + op, args);
    expect(inspected.result.target).toEqual(target);
    expect(inspected.result.consequences).toEqual(expect.arrayContaining([expect.stringContaining("new resource ID")]));
    expect(inspected.artifact?.data.target).toEqual({ kind: privateKind, id: target.id });
    const prepared = await invoke("prepare_task", { mode: "single", targets: [{ steps: [inspected.result.inspectionId] }] });
    if (!prepared.artifact) throw new Error("Expected prepared artifact");
    const taskId = prepared.artifact.id;
    const manifest = await readPreparedTask(prepared.artifact.data, grant.id, taskId);
    if (!manifest) throw new Error("Expected intact durable manifest");
    const coordinate = { taskId, targetIndex: 0, stepIndex: 0 };
    expect(op === "create_custom_role" ? selectPreparedAccount(manifest, coordinate, op) :
      selectPreparedStructure(manifest, coordinate, op)).not.toBeNull();
    expect(prepared.result.targets).toEqual([{ targetIndex: 0, steps: [inspected.result] }]);
    expect((await invoke("read_task_status", { taskId })).result).toEqual(prepared.result);
  });

  it("does not promise to move topics if the section is already in place", async () => {
    const { invoke } = fixture();
    const unchanged = await invoke("inspect_reparent_section", { sectionId: "section", targetCategoryId: "parent" });
    expect(unchanged.result.consequences).toEqual([expect.stringContaining("No section or topics move")]);
    const changed = await invoke("inspect_reparent_section", { sectionId: "section", targetCategoryId: "other" });
    expect(changed.result.consequences).toEqual([expect.stringContaining("Moves the existing section")]);
  });

  it("explains the floor only for substantive change paths without exposing private facts", async () => {
    const { invoke } = fixture();
    const matches = expect.arrayContaining([expect.stringContaining("Owner-level authority")]);
    const change = await invoke("inspect_change_measure", { measureId, restrictions: ["topics.create"], expiresAt: null, reason: "Review" });
    expect(change.result.consequences).toEqual(matches);
    expect(JSON.stringify(change.result.preconditions)).not.toContain("issuerFloor");
    const base = { measureId, appealId, explanation: "Review", expiresAt: null };
    const substantive = await invoke("inspect_resolve_measure_appeal", { ...base, outcome: "accepted", remedy: "change", restrictions: ["topics.create"] });
    expect(substantive.result.consequences).toEqual(matches);
    for (const choice of [{ outcome: "accepted", remedy: "lift" }, { outcome: "rejected", remedy: null }]) {
      const appeal = await invoke("inspect_resolve_measure_appeal", { ...base, ...choice, restrictions: null });
      expect(appeal.result.consequences).not.toEqual(matches);
    }
  });
});
