import { describe, expect, it, vi } from "vitest";
import * as registryAdapter from "../../db/hyperdrive-registry";
import { InMemoryLocaleRegistry } from "../localization/registry";
import { ComplaintForbiddenError } from "../../db/complaints-domain";
import { HiddenQueueForbiddenError } from "../../db/private-visibility-queue";
import type { ComplaintQueueCase } from "../complaints/queue-contract";
import { createCanonicalReads } from "./canonical-reads.server";
import type { ForumControlGrant } from "./delegation-admission.server";
import { forumControlScopes } from "./write-tool-contract";

const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session", clientId: "client",
  issuer: "https://example.test", resource: "https://example.test/mcp", repositoryId: "repo",
  scopes: [forumControlScopes.read], revokedAt: null };
const config = { connectionString: "postgres://localhost/unused", ownerUserId: grant.userId, cursorSecret: "c04-test" };
const at = "2026-12-06T00:00:00.000000Z";
const denied = { status: "denied", code: "resource-unavailable" };
const item: ComplaintQueueCase = { id: "case", version: 1, state: "open", kind: "post", topicId: "topic", postId: "post",
  revisionId: "rev", topicTitle: "Titre", topicLocale: "fr", excerpt: "excerpt", sourceLocale: "und", reasons: { spam: 1 },
  reportCount: 1, firstReportedAt: at, lastReportedAt: at, automaticPriority: 1, priorityOverride: null, priority: 1, activeElsewhere: false };

describe("C04 protected read outcomes", () => {
  it("separates missing or denied hidden revision targets from a valid empty continuation", async () => {
    const reader = createCanonicalReads(config);
    const has = vi.fn().mockResolvedValue(true);
    vi.spyOn(reader.authorization, "forUser").mockReturnValue({ has, resolve: vi.fn() });
    const inspect = vi.spyOn(reader.hidden, "inspect").mockResolvedValue(undefined);
    const revisions = vi.spyOn(reader.hidden, "revisions");
    const args = { topicId: "topic", postId: "post" };
    const read = (cursor?: string) => reader.read("read_hidden_post_revisions", cursor ? { ...args, cursor } : args, grant);
    expect(await read()).toEqual(denied);
    inspect.mockRejectedValueOnce(new HiddenQueueForbiddenError());
    expect(await read()).toEqual(denied);
    expect(revisions).not.toHaveBeenCalled();
    has.mockResolvedValueOnce(false);
    inspect.mockClear();
    expect(await read()).toEqual(denied);
    expect(inspect).not.toHaveBeenCalled();
    inspect.mockResolvedValue({ kind: "post", id: args.postId, topicId: args.topicId, isHidden: true, visibilityVersion: 1,
      currentRevisionId: "rev", visibilityChangedAt: at, lastEvent: null, parentPostId: null, topicHidden: false, parentUnavailable: false });
    revisions.mockResolvedValueOnce({ items: [{ id: "rev", originalContent: "text", createdAt: at, sourceLocale: "en" }],
      next: { createdAt: at, id: "rev" } }).mockResolvedValueOnce({ items: [], next: null });
    const first = await read();
    expect(first).toMatchObject({ status: "read-ok", result: { projection: { items: [{ id: "rev" }] } } });
    const next = first.status === "read-ok" ? first.result.nextCursor : null;
    if (typeof next !== "string") throw new Error("Expected continuation");
    expect(await read(next)).toMatchObject({ status: "read-ok", result: { coverage: "complete", nextCursor: null, projection: { items: [] } } });
  });

  it("uses native display direction and stays neutral on absent or degraded locale configuration", async () => {
    const registry = new InMemoryLocaleRegistry([{ tag: "fr", nativeName: "Français", direction: "rtl",
      translationStatus: "ready", publicationStatus: "active", fallbackChain: ["en"] }]);
    const load = vi.fn().mockResolvedValue({ registry, semanticIdentity: "test", health: { status: "healthy" } });
    const loader = vi.spyOn(registryAdapter, "createHyperdriveRegistryLoader").mockReturnValue(load);
    try {
      const reader = createCanonicalReads({ ...config, localizationConnectionString: "postgres://localhost/unused-localization" });
      vi.spyOn(reader.queue, "readQueue").mockResolvedValueOnce({ cases: [], total: 0, page: 0, hasMore: false })
        .mockResolvedValue({ cases: [item], total: 1, page: 0, hasMore: false });
      vi.spyOn(reader.queue, "readTriage").mockRejectedValueOnce(new ComplaintForbiddenError())
        .mockResolvedValue({ ...item, topicLocale: "en", sourceLocale: "xx" });
      expect(await reader.read("list_complaint_cases", {}, grant)).toMatchObject({ status: "read-ok",
        result: { coverage: "complete", projection: { cases: [] } } });
      expect(await reader.read("read_complaint_triage", { caseId: "case" }, grant)).toEqual(denied);
      expect(load).not.toHaveBeenCalled();
      expect(await reader.read("list_complaint_cases", {}, grant)).toMatchObject({ status: "read-ok",
        result: { source: "combined", coverage: "complete", projection: { cases: [{ topicDirection: "rtl", excerptDirection: "auto" }] } } });
      expect(await reader.read("read_complaint_triage", { caseId: "case" }, grant)).toMatchObject({ status: "read-ok",
        result: { source: "combined", coverage: "complete", projection: { topicDirection: "ltr", excerptDirection: "auto" } } });
      load.mockResolvedValueOnce({ registry: new InMemoryLocaleRegistry(), semanticIdentity: "fallback",
        health: { status: "degraded", reason: "unavailable" } });
      expect(await reader.read("list_complaint_cases", {}, grant)).toMatchObject({ status: "read-ok",
        result: { source: "combined", coverage: "partial", projection: { cases: [{ topicDirection: "auto", excerptDirection: "auto" }] } } });
      const webOnly = createCanonicalReads(config);
      vi.spyOn(webOnly.queue, "readTriage").mockResolvedValue({ ...item, topicLocale: "en" });
      expect(await webOnly.read("read_complaint_triage", { caseId: "case" }, grant)).toMatchObject({ status: "read-ok",
        result: { source: "web", coverage: "partial", projection: { topicDirection: "ltr", excerptDirection: "auto" } } });
    } finally {
      loader.mockRestore();
    }
  });
});
