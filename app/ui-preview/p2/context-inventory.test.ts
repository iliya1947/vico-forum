import { adminForumContext } from "../../admin/forum.server";
import { adminUsersContext } from "../../admin/users.server";
import { adminHistoryContext } from "../../admin/history.server";
import { userMeasureContext } from "../../measures/request-context";
import { authMailRuntimeContext } from "../../auth/auth-mail.server";
import { forumStructureReaderContext } from "../../admin/structure.server";
import { forumStructureWriterContext } from "../../admin/structure-actions.server";
import { topicMoveWriterContext } from "../../forum/topic-move.server";
import { hiddenQueueContext } from "../../admin/visibility-queue.server";
import { createP2AuthSessionFlow } from "./session-context";
import { createP2RawBaseline } from "./raw-baseline";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { P2_WORKER_CONTEXTS, P2_AUTH_CONTEXTS, P2_B1_CONFIGURED_CONTEXTS, P2_B2_CONFIGURED_CONTEXTS } from "./context-inventory";

const contextRegistrations = (source: string) =>
  [...source.matchAll(/context\.set\s*\(\s*([A-Za-z_][A-Za-z_0-9]*)\s*,/g)]
    .map((match) => match[1]!);

describe("P2 production context contract inventory", () => {
  it("tracks every Worker request context registration exactly once", () => {
    const worker = readFileSync(resolve(process.cwd(), "workers/app.ts"), "utf8");
    const discovered = contextRegistrations(worker);
    expect(new Set(discovered).size).toBe(discovered.length);
    expect([...discovered].sort()).toEqual([...P2_WORKER_CONTEXTS].sort());
  });

  it("tracks both session initialization contexts without assuming a session", () => {
    const auth = readFileSync(resolve(process.cwd(), "app/auth/session-context.ts"), "utf8");
    const registered = contextRegistrations(auth);
    expect([...new Set(registered)].sort()).toEqual([...P2_AUTH_CONTEXTS].sort());
    // Guest verification requests initialize a null session without lookup;
    // ordinary requests initialize the resolved session in the other branch.
    expect(registered.filter(name => name === "authRuntimeContext")).toHaveLength(1);
    expect(registered.filter(name => name === "authSessionContext")).toHaveLength(2);
  });

  it("defines a bounded B1 subset rather than asserting all capabilities are wired", () => {
    expect(P2_WORKER_CONTEXTS).toHaveLength(38);
    expect(P2_AUTH_CONTEXTS).toHaveLength(2);
    expect(P2_B1_CONFIGURED_CONTEXTS).toEqual([
      "forumReaderContext", "registryLoaderContext",
    ]);
    expect(P2_B2_CONFIGURED_CONTEXTS).toEqual([
      "forumReaderContext", "registryLoaderContext",
      "authRuntimeContext", "authSessionContext",
    ]);
  });
  it("tracks the new production contexts while leaving unimplemented bounded capabilities explicitly unbound", async () => {
    const flow = createP2AuthSessionFlow(createP2RawBaseline(new Date("2026-11-24T10:00:00Z")), "owner");
    const { context } = await flow.createRequestContext(new Request("https://vico.test/en"));
    expect(() => context.get(authMailRuntimeContext)).toThrow();
    const capabilities = [
      [context.get(adminForumContext), ["listCategories", "readCategory", "readSection", "readSectionTopics"]],
      [context.get(adminUsersContext), ["listUsers"]],
      [context.get(adminHistoryContext), ["read"]],
      [context.get(forumStructureReaderContext), ["readMoveContext", "listDestinations"]],
      [context.get(forumStructureWriterContext), ["createCategory", "renameCategory", "reorderCategory", "createSection", "renameSection", "reorderSection", "moveSection"]],
      [context.get(topicMoveWriterContext), ["moveTopic"]],
      [context.get(hiddenQueueContext), ["list", "inspect", "revisions", "attachment"]],
      [context.get(userMeasureContext), ["ownList", "activeRestrictions", "ownDetail", "adminTarget", "adminPendingAppeals", "adminDetail", "create", "change", "lift", "submitAppeal", "resolveAppeal"]],
    ] as const;
    for (const [capability, methods] of capabilities) {
      expect(Object.keys(capability).sort()).toEqual([...methods].sort());
      for (const method of methods) expect(Reflect.get(capability, method)).toBeTypeOf("function");
    }
  });
});
