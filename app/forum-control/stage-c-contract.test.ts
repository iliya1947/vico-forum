import { describe, expect, it, vi } from "vitest";
import { connectedReadDescriptors, taskStatusDescriptor } from "./task-tool-contract";
import { readToolNames, isValidReadToolInput } from "./read-tool-contract";
import { inspectionToolNames } from "./inspection-tool-contract";
import { writeToolNames, writeToolDescriptor } from "./write-tool-contract";
import { canonicalJson, isReadTransportRequest, readRequestDigest } from "./transport-wire.server";
import { scopedReadCursor } from "./read-cursor.server";
import { jsonByteLength, projectRead, ProjectionTooLargeError, readProjections, type projectMonitorData } from "./read-projections";
import { requiresReadProjectionRevalidation, revalidateReadResult, sameReadResult, ReadRejected, createCanonicalReads } from "./canonical-reads.server";
import * as registryAdapter from "../../db/hyperdrive-registry";
import { InMemoryLocaleRegistry } from "../localization/registry";
import * as ownerOverview from "../../db/hyperdrive-owner-overview";
import * as ownerSystem from "../../db/hyperdrive-owner-system";
import * as ownerData from "../../db/hyperdrive-owner-data";
import * as ownerLocalization from "../../db/hyperdrive-owner-localization";
import type { OwnerLocalizationCurrent } from "../../db/owner-localization-monitoring";
import type { RetainedStorageSample } from "../../db/owner-file-monitoring";
import { STORAGE_SLOTS, type StorageOperation, type StorageResultClass } from "../observability/storage-observations";
import * as ownerFiles from "../../db/hyperdrive-owner-files";
import * as ownerIntegrations from "../../db/hyperdrive-owner-integrations";
import { NATIVE_MONITORS } from "../../db/owner-monitor-catalog";
import { DATA_COUNT_GROUPS, DATA_COMPATIBILITY_COLUMNS, DATA_LOCALIZATION_COMPATIBILITY_COLUMNS, type DataCheck } from "../../db/owner-data-catalog";
import * as attachmentStore from "../../db/hyperdrive-forum-attachments";
import type { OwnerOverview } from "../../db/owner-overview-catalog";
import { createPreflight } from "./preflight.server";
import { emptyComplaintPreparation } from "../../db/complaint-command";
import { COMPLAINT_MAX_PAGE_INDEX, COMPLAINT_REASONS } from "../../db/complaints-domain";
import type { ReviewCase, ReviewPages } from "../complaints/review-contract";
import type { AppealReviewSummary } from "../../db/complaint-appeal-read";
import type { ForumControlGrant } from "./delegation-admission.server";
import { readResultByteLimit } from "./read-result-limits";
import { forumControlScopes } from "./write-tool-contract";
import type { HelpSignalPreparation, TopicFlagPreparation } from "../../db/forum-repository";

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
    expect(variants[1].required).toEqual(["requestId", "taskId", "mode", "transport", "targets", "nextCursor"]);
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

  it("round-trips one-based Complaint pages across all four top-level lists and both nested reviews", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const registryLoader = vi.spyOn(registryAdapter, "createHyperdriveRegistryLoader").mockReturnValue(async () => ({
      registry: new InMemoryLocaleRegistry(), semanticIdentity: "test", health: { status: "healthy" },
    }));
    const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused",
      localizationConnectionString: "postgres://localhost/unused-localization",
      ownerUserId: grant.userId, cursorSecret: "complaint-pagination-test" });
    const at = new Date("2026-12-03T00:00:00.000Z"), timestamp = at.toISOString();
    const max = COMPLAINT_MAX_PAGE_INDEX + 1;
    // Synthetic native reader pages: distinct identities, independent totals
    // and a lookahead even at the final supported native offset.
    const meta = (page: number, total: number) => ({ page, total, hasMore: true });
    const queue = vi.spyOn(reader.queue, "readQueue").mockImplementation(async (_actor, page) => ({
      ...meta(page, 300001), cases: [{ id: "open-" + page, version: 1, state: "open", kind: "post",
        topicId: "topic", postId: "post", revisionId: "rev", topicTitle: "Topic", topicLocale: "en",
        excerpt: "excerpt", sourceLocale: "en", reasons: { spam: 1 }, reportCount: 1,
        firstReportedAt: timestamp, lastReportedAt: timestamp, automaticPriority: 1, priorityOverride: null,
        priority: 1, activeElsewhere: false }],
    }));
    const resolved = vi.spyOn(reader.queue, "readResolvedHistory").mockImplementation(async (_actor, page) => ({
      ...meta(page, 300002), cases: [{ id: "resolved-" + page, kind: "post", text: "excerpt",
        sourceLocale: "en", resolvedAt: at, outcome: "confirmed", independentReporterCount: 1 }],
    }));
    const history = vi.spyOn(reader.queue, "readHistoryTimeline").mockImplementation(async (_actor, caseId, page) => ({
      ...meta(page, 600003), caseId, resolvedAt: at, outcome: "confirmed",
      events: [{ id: "event-" + page, kind: page === 2 ? "decided" : "submitted", createdAt: at, moderatorName: null,
        reason: "spam", explanation: null, noteBody: null, decisionOutcome: page === 2 ? "confirmed" : null, reasoning: null,
        priorityOverride: null, appealArgument: null, appealSide: null, appealOrdinal: null,
        appealOutcome: null, appealReasoning: null, reporterName: null, reporterId: null,
        appellantName: null, appellantId: null }],
    }));
    const pending = vi.spyOn(reader.appeal, "pendingQueue").mockImplementation(async (_actor, page) => ({
      ...meta(page, 300004), appeals: [{ id: "pending-" + page, caseId: "case", ordinal: 1,
        createdAt: at, kind: "post", excerpt: "excerpt", sourceLocale: "en",
        initialOutcome: "confirmed", effectiveOutcome: "confirmed", ownInitialDecision: false }],
    }));
    const source = { revisionId: "rev", originalContent: "body", sourceLocale: "en", createdAt: timestamp };
    const user = { id: "user", name: "User" };
    const nested = (pages: ReviewPages): ReviewCase => ({
      id: "case", previousCaseId: null, state: "resolved", version: 1, kind: "post",
      targetId: "target", topicId: "topic", postId: "post", activeElsewhere: false,
      reported: source, current: source, currentTopicTitle: source, targetPresent: true,
      automaticPriority: 1, priorityOverride: null, priority: 1,
      independentReporterCount: 600001,
      reports: { ...meta(pages.reports, 600001), items: [{ id: "report-" + pages.reports, reason: "spam",
        explanation: null, createdAt: timestamp, reporter: user }] },
      notes: { ...meta(pages.notes, 600002), items: [{ id: "note-" + pages.notes, body: "note",
        author: user, createdAt: timestamp }] },
      evidence: { ...meta(pages.evidence, 600003), items: [{ id: "asset-" + pages.evidence, fileName: "file.txt",
        byteSize: 4, detectedType: "text" }] },
      context: { ...meta(pages.context, 300004), items: [{ id: "post-" + pages.context, number: pages.context + 1,
        author: user, createdAt: timestamp, excerpt: "body", truncated: false, sourceLocale: "en" }] },
      topic: { id: "topic", title: source, authorId: user.id, sectionId: "section", isPinned: false,
        isSolved: false, bestAnswerPostId: null, duplicateRelationshipId: null, duplicateOf: null,
        bestAnswer: null, pendingHelpDuplicateAppeal: null },
      decision: { id: "decision", outcome: "confirmed", reasoning: "reason", createdAt: timestamp, reviewerName: "Reviewer" },
      permissions: { pin: false, solution: false, duplicate: false, sourceLocale: false, solutionModeration: false, identity: true },
    });
    const review = vi.spyOn(reader.review, "read").mockImplementation(async (_actor, _caseId, pages) => nested(pages));
    const appealSummary: AppealReviewSummary = { id: "appeal", caseId: "case", decisionId: "decision", ordinal: 1,
      side: "author", argument: "argument", status: "pending", outcome: null, reasoning: null,
      createdAt: at, resolvedAt: null, initialOutcome: "confirmed", effectiveOutcome: "confirmed", ownInitialDecision: false };
    const appeal = vi.spyOn(reader.appeal, "review").mockImplementation(async (_actor, _caseId, _appealId, pages) =>
      ({ appeal: appealSummary, appeals: [appealSummary], caseReview: nested(pages) }));
    const invalid = [0, -1, max + 1, 1.5, "1", null, Infinity, NaN];
    const readPage = async (name: Parameters<typeof reader.read>[0], args: Record<string, unknown>) => {
      expect(isValidReadToolInput(name, args)).toBe(true);
      expect(isReadTransportRequest(request(name, args))).toBe(true);
      const result = await reader.read(name, args, grant);
      if (result.status !== "read-ok") throw Error("Expected Complaint page");
      expect(result.result.nextCursor).toBeNull();
      return result.result;
    };
    try {
      for (const [name, args, field, prefix, total, native] of [
        ["list_complaint_cases", {}, "cases", "open-", 300001, queue],
        ["list_resolved_complaints", {}, "cases", "resolved-", 300002, resolved],
        ["read_complaint_history", { caseId: "case" }, "events", "event-", 600003, history],
        ["list_pending_complaint_appeals", {}, "appeals", "pending-", 300004, pending],
      ] as const) {
        const first = await readPage(name, args);
        expect(first.projection).toMatchObject({ page: 1, total, hasMore: true, pageLimitReached: false,
          [field]: [{ id: prefix + "0" }] });
        const firstNumber = Number((first.projection as Record<string, unknown>).page);
        expect((await readPage(name, { ...args, page: firstNumber })).projection).toEqual(first.projection);
        expect((await readPage(name, { ...args, page: firstNumber + 1 })).projection).toMatchObject({
          page: 2, total, hasMore: true, pageLimitReached: false, [field]: [{ id: prefix + "1" }],
        });
        expect(await readPage(name, { ...args, page: max })).toMatchObject({ coverage: "partial",
          projection: { page: max, total, hasMore: false, pageLimitReached: true, [field]: [{ id: prefix + (max - 1) }] } });
        expect(native.mock.calls.map(call => call.at(-1))).toEqual([0, 0, 1, max - 1]);
        for (const value of invalid) {
          const bad = { ...args, page: value };
          expect(isValidReadToolInput(name, bad)).toBe(false);
          expect(isReadTransportRequest(request(name, bad))).toBe(false);
          expect(await reader.read(name, bad, grant)).toMatchObject({ status: "conflict" });
        }
        expect(native).toHaveBeenCalledTimes(4);
      }

      for (const page of [1, 2, 3, max]) {
        const result = await readPage("read_complaint_history", { caseId: "case", page });
        expect(result.projection).toMatchObject({ caseId: "case", outcome: "confirmed", resolvedAt: timestamp,
          page, events: [{ decisionOutcome: page === 3 ? "confirmed" : null }] });
        expect((await readPage("read_complaint_history", { caseId: "case", page })).projection).toEqual(result.projection);
      }

      const sections = ["reports", "notes", "evidence", "context"] as const;
      const prefixes = ["report-", "note-", "asset-", "post-"];
      const totals = [600001, 600002, 600003, 300004];
      for (const [name, args, native] of [
        ["read_complaint_review", { caseId: "case" }, review],
        ["read_complaint_appeal", { caseId: "case", appealId: "appeal" }, appeal],
      ] as const) {
        const extract = (projection: unknown) => {
          const p = projection as Record<string, unknown>;
          return (name === "read_complaint_appeal" ? p.caseReview : p) as Record<string, { page: number }>;
        };
        const first = await readPage(name, args);
        const current = extract(first.projection);
        for (const [i, section] of sections.entries()) expect(current[section]).toMatchObject({
          page: 1, total: totals[i], hasMore: true, pageLimitReached: false, items: [{ id: prefixes[i] + "0" }],
        });
        const returned = Object.fromEntries(sections.map(key => [key, current[key].page]));
        expect((await readPage(name, { ...args, ...returned })).projection).toEqual(first.projection);
        const positions = { reports: 2, notes: 3, evidence: 4, context: 5 };
        const next = extract((await readPage(name, { ...args, ...positions })).projection);
        for (const [i, section] of sections.entries()) expect(next[section]).toMatchObject({
          page: positions[section], total: totals[i], hasMore: true, pageLimitReached: false,
          items: [{ id: prefixes[i] + (positions[section] - 1) }],
        });
        expect(native.mock.calls.map(call => call.at(-1))).toEqual([
          { reports: 0, notes: 0, evidence: 0, context: 0 },
          { reports: 0, notes: 0, evidence: 0, context: 0 },
          { reports: 1, notes: 2, evidence: 3, context: 4 },
        ]);
        for (const [i, section] of sections.entries()) {
          const last = await readPage(name, { ...args, [section]: max });
          expect(last.coverage).toBe("partial");
          const projected = extract(last.projection);
          expect(projected[section]).toMatchObject({ page: max, total: totals[i], hasMore: false,
            pageLimitReached: true, items: [{ id: prefixes[i] + (max - 1) }] });
          for (const [j, other] of sections.entries()) if (other !== section)
            expect(projected[other]).toMatchObject({ page: 1, total: totals[j], hasMore: true, pageLimitReached: false });
          expect(native.mock.calls.at(-1)?.at(-1)).toEqual({ reports: 0, notes: 0, evidence: 0, context: 0, [section]: max - 1 });
          for (const value of invalid) {
            const bad = { ...args, [section]: value };
            expect(isValidReadToolInput(name, bad)).toBe(false);
            expect(isReadTransportRequest(request(name, bad))).toBe(false);
            expect(await reader.read(name, bad, grant)).toMatchObject({ status: "conflict" });
          }
        }
        expect(native).toHaveBeenCalledTimes(7);
      }
      // At an actual end, including an empty page, do not report a cap or
      // incomplete coverage merely because the request used the max index.
      queue.mockResolvedValueOnce({ page: max - 1, total: 3, hasMore: false, cases: [] });
      expect(await readPage("list_complaint_cases", { page: max })).toMatchObject({ coverage: "complete",
        projection: { page: max, total: 3, hasMore: false, pageLimitReached: false, cases: [] } });
    } finally {
      for (const native of [queue, resolved, history, pending, review, appeal, registryLoader]) native.mockRestore();
    }
  });

  it("preserves closed semantic Owner History values in all three projections", () => {
    const values = { count: 3, state: "active", beforeGoogleEnabled: false,
      targetUserId: "user", failure19Code: "temporary", type13activeCount: 0,
      "web-database:lifecycle:deactivated": 2, afterName: "category", afterVersion: "8" };
    const entry = { id: "entry", origin: "system-observation", kind: "system.requests", values };
    const observedAt = "2026-12-03T00:00:00.000Z";
    for (const tool of ["read_owner_history", "read_owner_event_log", "read_owner_user_private_profile"] as const) {
      const wrap = (entries: unknown[]) => tool === "read_owner_user_private_profile"
        ? { observedAt, history: { entries } } : { entries };
      const input = wrap([{ ...entry, values: { ...values, passwordHash: "secret",
        token: "secret", payload: "secret", failure20Code: "unexpected",
        "web-database:unapproved:count": 7, fingerprint: "secret", latencyMs: { nested: "secret" } } }]);
      const projected = projectRead(readProjections[tool], input);
      expect(projected).toEqual({ projection: wrap([entry]), partial: false });
      const changed = projectRead(readProjections[tool], wrap([{ ...entry, values: { ...values, count: 8 } }]));
      const envelope = { source: "web", coverage: "complete", nextCursor: null };
      expect(sameReadResult(tool, { ...envelope, projection: projected.projection },
        { ...envelope, projection: changed.projection })).toBe(false);
      expect(() => projectRead(readProjections[tool], input, jsonByteLength(projected.projection) - 1))
        .toThrow(ProjectionTooLargeError);
    }
  });

  it("retains typed Admin History changes and native reason without arbitrary context", () => {
    const before = { googleRegistrationEnabled: true, emailRegistrationEnabled: true, version: 4 };
    const middle = { ...before, googleRegistrationEnabled: false, version: 5 };
    const after = { ...middle, emailRegistrationEnabled: false, version: 6 };
    const measure = { version: 1, restrictions: ["forum.reply.create"], expiresAt: null, lifted: false };
    const events = [
      { eventId: "google", action: "settings.registrationChanged", context: { before, after: middle } },
      { eventId: "email", action: "settings.registrationChanged", context: { before: middle, after } },
      { eventId: "role", action: "role.grantsChanged", context: { slug: "member", added: ["admin.history.read"], removed: [] } },
      { eventId: "measure", action: "measure.created", context: { before: null, after: measure, targetUserId: "user" } },
      { eventId: "effect", action: "help.signalReviewed", context: { signalId: "signal", resolution: "accepted",
        effect: { action: "help.needsDetailsChanged", context: { before: false, after: true } } } },
      { eventId: "move", action: "topic.moved", context: { previousVersion: "7", version: "8",
        before: { categoryId: "c", sectionId: "s" }, after: { categoryId: "d", sectionId: "t" } } },
    ];
    const allowed = events.map(event => ({ ...event, actorId: "actor",
      reason: event.eventId === "measure" ? "native bounded explanation" : null }));
    const input = { events: allowed.map(event => ({ ...event,
      context: { ...event.context, fingerprint: "internal", operationId: "internal", payload: "private", reason: "not a native reason",
        ...(event.eventId === "google" ? { before: { ...before, passwordHash: "secret" } } : {}) } })) };
    expect(projectRead(readProjections.read_admin_history, input)).toEqual({ projection: { events: allowed }, partial: false });
  });

  it("carries the authoritative Owner source and ordinary History fields through the canonical read entry point", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused",
      ownerUserId: grant.userId, cursorSecret: "ordinary-history-and-owner-test" });
    const state = { role: { id: "member", slug: "member", displayName: "Member", isSystem: true },
      explicitAssignment: false, grants: [], effectivePermissions: [], overrides: {} };
    const has = vi.fn().mockResolvedValue(true);
    const permission = vi.spyOn(reader.authorization, "forUser").mockReturnValue({
      has, resolve: vi.fn().mockResolvedValue(state),
    });
    const authorization = vi.spyOn(reader.authorization, "resolveUser").mockImplementation(async userId =>
      userId === "owner" ? { ...state, authoritySource: "owner" } : state);
    const change = { action: "role.renamed", targetType: "role", targetId: "role", targetLabel: "Member",
      context: { slug: "member", before: "Old", after: "Member" } } as const;
    const at = "2026-12-03T00:00:00.000Z";
    const event = { id: "event", at, actorId: "actor", actorLabel: "Admin", change, reason: null };
    const history = vi.spyOn(reader.adminHistory, "read").mockResolvedValue({ events: [
      event, { ...event, id: "reason-event", reason: "native bounded explanation", change: {
        action: "topic.hidden", targetType: "topic", targetId: "topic", targetLabel: "topic:topic",
        reason: "native bounded explanation",
        context: { topicId: "topic", before: false, after: true, previousVersion: 0, version: 1, observedRevisionId: "rev" },
      } },
    ], next: null });
    try {
      const owner = await reader.read("read_user_authorization", { userId: "owner" }, grant);
      const member = await reader.read("read_user_authorization", { userId: "member" }, grant);
      expect(owner).toMatchObject({ status: "read-ok", result: { projection: {
        userId: "owner", authoritySource: "owner", role: state.role, explicitAssignment: false,
      } } });
      expect(member).toMatchObject({ status: "read-ok", result: { projection: {
        userId: "member", role: state.role, explicitAssignment: false,
      } } });
      if (member.status !== "read-ok") throw new Error("Expected member authorization projection");
      expect(member.result.projection).not.toHaveProperty("authoritySource");
      const observed = await reader.read("read_admin_history", {}, grant);
      expect(observed).toMatchObject({ status: "read-ok", result: { projection: { events: [
        { eventId: "event", actorId: "actor", actorLabel: "Admin", reason: null },
        { eventId: "reason-event", actorId: "actor", reason: "native bounded explanation" },
      ] } } });
      expect(has).toHaveBeenCalledWith("access.authorization.manage");
      expect(has).toHaveBeenCalledWith("admin.history.read");
      has.mockResolvedValue(false);
      expect(await reader.read("read_admin_history", {}, grant)).toMatchObject({ status: "denied" });
      expect(history).toHaveBeenCalledTimes(1);
    } finally {
      history.mockRestore();
      authorization.mockRestore();
      permission.mockRestore();
    }
  });

  it("distinguishes current denied, unavailable and proven changed protected read observations", async () => {
    const stored = { source: "web", coverage: "complete", nextCursor: null,
      projection: { items: [{ id: "user", name: "Private name" }] } };
    expect(await revalidateReadResult("list_users", stored, async () => ({ status: "read-ok", result: stored }))).toBeNull();
    for (const failure of [
      { status: "denied", code: "resource-unavailable" },
      { status: "unavailable", code: "canonical-reader-unavailable" },
      { status: "conflict", code: "invalid-cursor-or-filter" },
      { status: "stale", code: "account-command-baseline-changed" },
    ] as const) {
      expect(await revalidateReadResult("list_users", stored, async () => failure)).toEqual(failure);
    }
    expect(await revalidateReadResult("list_users", stored, async () => { throw new Error("Private storage fault"); }))
      .toEqual({ status: "unavailable", code: "canonical-reader-unavailable" });
    expect(await revalidateReadResult("list_users", stored, async () => { throw new ReadRejected("denied", "resource-unavailable"); }))
      .toEqual({ status: "denied", code: "resource-unavailable" });
    expect(await revalidateReadResult("list_users", stored, async () => ({ status: "read-ok",
      result: { ...stored, projection: { items: [] } } }))).toEqual({ status: "stale", code: "projection-changed" });
    const overview = { ...stored, projection: { counts: { topics: 1 }, recent: [] } };
    expect(await revalidateReadResult("read_admin_overview", overview, async () => ({ status: "read-ok",
      result: { ...overview, coverage: "partial", projection: { ...overview.projection, recent: null } } })))
      .toEqual({ status: "unavailable", code: "canonical-reader-unavailable" });
  });

  it("preserves independent native Overview coverage failures without exposing retained content", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const at = "2026-12-03T00:00:00.000Z";
    const native: OwnerOverview = {
      areas: [
        { area: "forum", status: "measured", figures: [{ monitorKey: "forum.structure", field: "topics", value: "0" }],
          sources: [{ id: "forum", connection: "web-database", status: "measured", observedAt: at, code: "none" }] },
        { area: "infrastructure", status: "placeholder", figures: [], sources: [] },
      ],
      recent: { entries: [], next: null }, recentUnavailable: false,
      samples: [], sampleCoverageUnavailable: false, recording: "available",
      terminalCoverage: { status: "measured", observedAt: at, values: { missing: "0" } },
      readStatements: 20,
    };
    const readCurrent = vi.fn<() => Promise<OwnerOverview>>().mockResolvedValue(native);
    const adapter = vi.spyOn(ownerOverview, "createHyperdriveOwnerOverview").mockReturnValue({ readCurrent });
    try {
      const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused", localizationConnectionString: "postgres://localhost/unused",
        ownerUserId: grant.userId, cursorSecret: "overview-coverage-test", integrationFacts: {
          webBindingPresent: true, localizationBindingPresent: true, googleParametersPresent: false, bucketBound: false,
          generationEnabled: false, generationAdmissionWired: false, providerWired: false, enqueuerWired: false, consumerWired: false,
        } });
      for (const [recentUnavailable, sampleCoverageUnavailable] of [[false, false], [true, false], [false, true], [true, true]] as const) {
        readCurrent.mockResolvedValueOnce({ ...native, recent: recentUnavailable ? null : native.recent,
          recentUnavailable, sampleCoverageUnavailable });
        const result = await reader.read("read_super_admin_overview", {}, grant);
        if (result.status !== "read-ok") throw new Error("Expected native Overview observation");
        expect(result.result).toMatchObject({ source: "combined", nextCursor: null,
          coverage: recentUnavailable || sampleCoverageUnavailable ? "partial" : "complete",
          projection: { area: "overview", recentUnavailable, sampleCoverageUnavailable,
            areas: native.areas.map(({ area, status, sources }) => ({ area, status, sources })),
          } });
        const projection = result.result.projection as Record<string, unknown>;
        expect(projection.measures).toEqual(expect.arrayContaining([
          { path: "overview.recording", value: "available" },
          { path: "overview.terminalCoverage.status", value: "measured" },
          { path: "overview.terminalCoverage.observedAt", value: at },
          { path: "overview.terminalCoverage.values.missing", value: "0" },
          { path: "overview.figures.0.figures.0.value", value: "0" },
        ]));
        expect(projection).not.toHaveProperty("recent");
        expect(projection).not.toHaveProperty("samples");
      }
      // A nonempty retained sample array does not establish complete coverage.
      readCurrent.mockResolvedValueOnce({ ...native, sampleCoverageUnavailable: true,
        samples: [{ key: "forum.structure", first: at, last: at }], recording: "unavailable" });
      const retained = await reader.read("read_super_admin_overview", {}, grant);
      expect(retained).toMatchObject({ status: "read-ok", result: { coverage: "partial", projection: {
        recentUnavailable: false, sampleCoverageUnavailable: true, measures: expect.arrayContaining([
          { path: "overview.recording", value: "unavailable" },
        ]),
      } } });
      readCurrent.mockResolvedValueOnce({ ...native, recording: "unavailable" });
      expect(await reader.read("read_super_admin_overview", {}, grant)).toMatchObject({
        status: "read-ok", result: { coverage: "partial", projection: {
          recentUnavailable: false, sampleCoverageUnavailable: false, measures: expect.arrayContaining([
            { path: "overview.recording", value: "unavailable" },
            { path: "overview.figures.0.figures.0.value", value: "0" },
          ]),
        } },
      });
      const terminalCoverageCases: OwnerOverview["terminalCoverage"][] = [
        { status: "limited", observedAt: at, values: { missing: "1" } },
        { status: "unavailable", observedAt: null, values: {} },
      ];
      for (const terminalCoverage of terminalCoverageCases) {
        readCurrent.mockResolvedValueOnce({ ...native, terminalCoverage });
        expect(await reader.read("read_super_admin_overview", {}, grant)).toMatchObject({
          status: "read-ok", result: { coverage: "partial", projection: {
            recentUnavailable: false, sampleCoverageUnavailable: false, measures: expect.arrayContaining([
              { path: "overview.terminalCoverage.status", value: terminalCoverage.status },
            ]),
          } },
        });
      }
      readCurrent.mockResolvedValueOnce({ ...native, areas: [{ ...native.areas[0], status: "partial" }] });
      expect(await reader.read("read_super_admin_overview", {}, grant)).toMatchObject({
        status: "read-ok", result: { coverage: "partial", projection: { recentUnavailable: false, sampleCoverageUnavailable: false } },
      });
      expect(readCurrent).toHaveBeenCalledTimes(9);
      expect(await reader.read("read_super_admin_overview", {}, { ...grant, userId: "other" })).toMatchObject({ status: "denied" });
      expect(readCurrent).toHaveBeenCalledTimes(9);
      expect(projectRead(readProjections.read_monitor_system, { area: "system", recentUnavailable: true, sampleCoverageUnavailable: true }).projection)
        .toEqual({ area: "system" });
    } finally { adapter.mockRestore(); }
  });

  it("preserves permitted Forum and Help semantics without copying private identity or hidden content", () => {
    const topic = projectRead(readProjections.read_topic, {
      id: "topic", authorName: "Deleted user", authorIdentityKind: "deleted", authorId: "private",
      duplicateOf: { id: "", title: "", unavailable: true, hiddenOriginalId: "private" },
      posts: [
        { id: "post", authorName: "Deleted user", authorIdentityKind: "deleted", authorId: "private",
          solutionModerationStatus: "outdated", solutionOutdatedReason: null, solutionOutdatedReasonKind: "best-answer-replaced" },
        { id: "hidden", kind: "hidden", parentPostId: "post" },
      ],
    });
    expect(topic.projection).toEqual({
      id: "topic", authorName: "Deleted user", authorIdentityKind: "deleted",
      duplicateOf: { id: "", title: "", unavailable: true },
      posts: [
        { id: "post", authorName: "Deleted user", authorIdentityKind: "deleted", solutionModerationStatus: "outdated",
          solutionOutdatedReason: null, solutionOutdatedReasonKind: "best-answer-replaced" },
        { id: "hidden", kind: "hidden", parentPostId: "post" },
      ],
    });
    const visible = { id: "original", title: "long".repeat(3000) };
    const minimum = projectRead(readProjections.read_topic, { duplicateOf: { ...visible, title: "" } }).projection;
    expect(projectRead(readProjections.read_topic, { duplicateOf: visible }, jsonByteLength(minimum)))
      .toEqual({ projection: minimum, partial: true });
    expect(projectRead(readProjections.search_topics, { items: [
      { id: "active", authorName: "Deleted user" },
      { id: "inactive", authorName: "Deleted user", authorIdentityKind: "deleted", authorId: "private" },
    ] }).projection).toEqual({ items: [
      { id: "active", authorName: "Deleted user" },
      { id: "inactive", authorName: "Deleted user", authorIdentityKind: "deleted" },
    ] });
    expect(projectRead(readProjections.read_attention_signals, { cases: [
      { id: "signal", type: "signal", submittedByName: "Reporter", submittedByUserId: "private" },
      { id: "appeal", type: "appeal", submittedByName: "Appellant", submittedByUserId: "private" },
      { id: "status", type: "review-status", submittedByName: null, submittedByUserId: null },
    ] }).projection).toEqual({ cases: [
      { id: "signal", type: "signal", submittedByName: "Reporter" },
      { id: "appeal", type: "appeal", submittedByName: "Appellant" },
      { id: "status", type: "review-status", submittedByName: null },
    ] });
  });

  it("does not advertise numeric queue continuations past native limits", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const secret = "capped-queues-test";
    const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused",
      ownerUserId: grant.userId, cursorSecret: secret });
    const permission = vi.spyOn(reader.authorization, "forUser").mockReturnValue({
      has: async () => true, resolve: async () => { throw Error("unexpected authorization snapshot"); },
    });
    let hasMore = true;
    const signals = vi.spyOn(reader.forum, "readHelpAttentionCases").mockImplementation(async (_group, _visibility, page = 0) =>
      ({ page, cases: [], hasMore }));
    const measures = vi.spyOn(reader.measures, "adminPendingAppeals").mockImplementation(async (_actor, page = 0) =>
      ({ appeals: [], nextPage: hasMore ? page + 1 : null }));
    const securityRead = vi.fn(async (page: number) => ({ page, events: [], hasMore }));
    const originalAttachmentFactory = attachmentStore.createHyperdriveForumAttachmentStore;
    const security = vi.spyOn(attachmentStore, "createHyperdriveForumAttachmentStore").mockImplementation((...args) =>
      ({ ...originalAttachmentFactory(...args), readSecurityAttachmentEvents: securityRead }));
    try {
      for (const [name, max] of [["read_attention_signals", 10000], ["read_attention_security", 10000],
        ["list_measures", 1000]] as const) {
        hasMore = true;
        const codec = await scopedReadCursor(secret, [name, grant.id, {}]);
        const cursor = await codec.encode(max - 1);
        const previous = await reader.read(name, { cursor }, grant);
        if (previous.status !== "read-ok") throw Error("Expected adjacent queue page");
        expect(previous.result).toMatchObject({ coverage: "complete", projection: {
          pageLimitReached: false, ...(name === "list_measures" ? { nextPage: max } : { page: max - 1, hasMore: true }),
        } });
        expect(await codec.decode(previous.result.nextCursor)).toBe(max);
        const finalArgs = { cursor: previous.result.nextCursor };
        const endProjection = name === "list_measures" ? { nextPage: null } : { page: max, hasMore: false };
        expect(await reader.read(name, finalArgs, grant)).toMatchObject({ status: "read-ok", result: {
          coverage: "partial", nextCursor: null, projection: { ...endProjection, pageLimitReached: true },
        } });
        hasMore = false;
        expect(await reader.read(name, finalArgs, grant)).toMatchObject({ status: "read-ok", result: {
          coverage: "complete", nextCursor: null, projection: { ...endProjection, pageLimitReached: false },
        } });
        expect(await reader.read(name, { cursor: await codec.encode(max + 1) }, grant)).toMatchObject({ status: "conflict" });
      }
      expect(signals.mock.calls.map(call => call[2])).toEqual([9999, 10000, 10000]);
      expect(securityRead.mock.calls.map(call => call[0])).toEqual([9999, 10000, 10000]);
      expect(measures.mock.calls.map(call => call[1])).toEqual([999, 1000, 1000]);
    } finally {
      permission.mockRestore(); signals.mockRestore(); measures.mockRestore(); security.mockRestore();
    }
  });

  it("preserves successful System measurements while reporting failed recording as partial", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const originalFactory = ownerSystem.createHyperdriveOwnerSystem;
    const at = "2026-12-03T00:00:00.000Z";
    const readSystem = vi.fn<ReturnType<typeof originalFactory>["readSystem"]>();
    const adapter = vi.spyOn(ownerSystem, "createHyperdriveOwnerSystem").mockImplementation((...args) =>
      ({ ...originalFactory(...args), readSystem }));
    try {
      const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused",
        ownerUserId: grant.userId, cursorSecret: "monitor-recording-test" });
      for (const recording of ["available", "unavailable"] as const) {
        readSystem.mockResolvedValueOnce({ recording, observedAt: at, monitors: [{
          key: "system.dependencies", source: "database", quality: "measured", values: { databaseVersion: "17" },
          coverageFrom: null, lastObservedAt: null,
        }] });
        expect(await reader.read("read_monitor_system", {}, grant)).toMatchObject({ status: "read-ok", result: {
          coverage: recording === "available" ? "complete" : "partial", nextCursor: null,
          projection: { area: "system", measures: expect.arrayContaining([
            { path: "system.recording", value: recording },
            { path: "system.monitors.0.values.databaseVersion", value: "17" },
            { path: "system.monitors.0.coverageFrom", value: null },
          ]) },
        } });
      }
    } finally { adapter.mockRestore(); }
  });

  it("retains recording qualifiers for the shared current monitor DTOs, even after the measure cap", async () => {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const at = "2026-12-03T00:00:00.000Z";
    let recording: "available" | "unavailable" = "available";
    let cleanupUnavailable = false;
    let retainedSchemaFacts = false;
    const measured = () => ({ source: "database" as const, quality: "measured" as const,
      values: { count: "7" }, coverageFrom: null, lastObservedAt: null });
    const base = () => ({ ...measured(), schemaVersion: 1 as const, observedAt: at, recording });
    const originalSystemFactory = ownerSystem.createHyperdriveOwnerSystem;
    const system = vi.spyOn(ownerSystem, "createHyperdriveOwnerSystem").mockImplementation((...args): ReturnType<typeof originalSystemFactory> => ({
      ...originalSystemFactory(...args),
      readSa02Current: async () => ({ observedAt: at, recording, monitors: [
        { ...measured(), key: "accounts.users" }, { ...measured(), key: "security.auth" },
      ] }),
      readNativeCurrent: async area => ({ observedAt: at, recording: "available", monitors: [
        { ...measured(), schemaVersion: 1, key: NATIVE_MONITORS[area][0], capability: "available", enabled: true, recording },
      ] }),
      readTaskCurrent: async () => ({ ...base(), monitorKey: "background.translation" }),
    }));
    let localizationMode: "normal" | "native-truncated" | "bounded" | "recording" = "normal";
    const readLocalizationCurrent = vi.fn(async (): Promise<OwnerLocalizationCurrent> => {
      const bounded = localizationMode === "bounded";
      const budgetWindows = Array.from({ length: 20 }, (_, index) => ({ scope: "provider@model", pool: "requester" as const,
        windowStart: new Date(Date.parse(at) - (index + 1) * 60_000).toISOString(), expiresAt: at,
        usedUnits: "9007199254740993", counterCount: "2", subjectKey: "excluded" }));
      return {
        monitors: [
          { ...base(), key: "localization.registry", source: "localization-database", values: { registryHealthy: true } },
          { ...base(), key: "localization.ui", source: "localization-database", values: { machinePolicyConfigured: false, payload: "excluded" } },
          { ...base(), key: "localization.content", source: "web-database", values: { currentTasks0: "1", providerCapabilityMeasured: false } },
          { ...base(), key: "localization.budget", source: "web-database",
            recording: localizationMode === "recording" ? "unavailable" : "available",
            values: { windowsShown: "20", windowsTruncated: localizationMode === "native-truncated", limitsConfigured: false } },
        ],
        locales: Array.from({ length: bounded ? 33 : 1 }, (_, index) => ({ tag: "en-x-" + index, direction: "ltr" as const, translationStatus: "ready" })),
        bundles: Array.from({ length: bounded ? 65 : 1 }, (_, index) => ({ locale: "en-x-0", namespace: "section" + index,
          status: "current" as const, storedVersion: "1".repeat(64), servedVersion: bounded && index === 0 ? "界".repeat(400) : "1".repeat(64),
          rowVersion: "2".repeat(64), servedMissing: "0", resources: "excluded" })),
        budgetWindows,
      };
    });
    const localization = vi.spyOn(ownerLocalization, "createHyperdriveOwnerLocalization")
      .mockReturnValue({ readCurrent: readLocalizationCurrent });
    let storageSamples: RetainedStorageSample[] = [];
    const files = vi.spyOn(ownerFiles, "createHyperdriveOwnerFiles").mockReturnValue({
      readCurrent: async () => ({ monitors: [{ ...base(), key: "files.assets" }], storageSamples, bucketBound: true }),
      readCleanup: async () => {
        if (cleanupUnavailable) throw new ownerSystem.OwnerSystemUnavailableError("cleanup unavailable");
        return { ...base(), key: "background.attachments", values: { cleanupClaims: "3" } };
      },
    });
    // Native Data has multiple fixed check groups and repeats the check metadata
    // in the monitor DTO. Build a crowded but code-catalog-shaped observation.
    const dataCheck = (id: string, source: DataCheck["source"], values: DataCheck["values"] = {}): DataCheck =>
      ({ id, source, observedAt: source === "web-database" ? at : "2026-12-03T00:00:01.000Z",
        status: "measured", code: "none", values });
    const applicationChecks = [
      ...Object.entries(DATA_COUNT_GROUPS).map(([group, relations]) =>
        dataCheck("counts." + group, "web-database", Object.fromEntries(relations.map(relation => [relation, "7"])))),
      dataCheck("relationships", "web-database"),
      dataCheck("counts.localization", "localization-database", { locales: "2" }),
    ];
    const compatibilityChecks = [
      dataCheck("server", "web-database"),
      ...Object.entries(DATA_COMPATIBILITY_COLUMNS).map(([id, columns]) =>
        dataCheck(id, "web-database", { columnsChecked: columns.length, mismatchedColumns: "0" })),
      dataCheck("server", "localization-database"),
      ...Object.entries(DATA_LOCALIZATION_COMPATIBILITY_COLUMNS).map(([id, columns]) =>
        dataCheck(id, "localization-database", { columnsChecked: columns.length, mismatchedColumns: "0" })),
    ];
    const retentionChecks = "ownerEvents observations administration attachmentEvidenceSource attemptPatterns attemptState titleRevisions postRevisions complaintEvents helpSignals measureAppeals notifications terminalCoverage sampleSchemas factSchemas lifecycle"
      .split(" ").map(id => dataCheck(id, "web-database"));
    let dataMode: "normal" | "oversized" | "mismatch" = "normal";
    function dataValues(checks: DataCheck[]) {
      const values: DataCheck["values"] = { checks: checks.length, successful: checks.length, incompatible: 0, unavailable: 0 };
      for (const check of checks) {
        const prefix = check.source + ":" + check.id + ":";
        for (const [key, value] of Object.entries({ ...check.values, status: check.status, code: check.code }))
          values[prefix + key] = value;
      }
      return values;
    }
    const readDataCurrent = vi.fn<ReturnType<typeof ownerData.createHyperdriveOwnerData>["readCurrent"]>(async () => {
      const retention = retentionChecks.map(check => check.id === "factSchemas"
        ? { ...check, values: { versionedFactRows: "8", factVersionsComplete: true,
          factVersions: dataMode === "oversized" ? "界".repeat(30_000) : "1, 2", payload: "excluded" } } : check);
      const retentionValues = dataValues(retention);
      if (dataMode === "mismatch") retentionValues["web-database:factSchemas:versionedFactRows"] = "9";
      return { monitors: [
        { ...base(), key: "data.application", recording: "available", checks: applicationChecks, values: dataValues(applicationChecks) },
        { ...base(), key: "data.compatibility", recording: "available", checks: compatibilityChecks, values: dataValues(compatibilityChecks) },
        { ...base(), key: "data.retention", checks: retention, values: retentionValues },
      ], compiledExpectedMigration: "0072", deployedMigration: "unchecked" };
    });
    const data = vi.spyOn(ownerData, "createHyperdriveOwnerData").mockReturnValue({ readCurrent: readDataCurrent });
    const integrations = vi.spyOn(ownerIntegrations, "createHyperdriveOwnerIntegrations").mockReturnValue({
      readCurrent: async () => ({ monitors: [{ ...base(), key: "integrations.database", source: "application",
        recording: "available" }], database: { observedAt: at, source: "existing-system-dependency-reader",
        quality: "measured", values: { count: "7" }, recording, retainedSample: null },
      requiredLocalizationRead: null, authentication: { source: "database", observedAt: at,
        values: { payloadSchemaRecognized: true }, googleMethodLink: null, genericSession: null,
        verificationMail: retainedSchemaFacts ? { id: "mail", occurredAt: at, kind: "integration.authMailOutcome",
          source: "owner_events.operation", values: { payloadSchemaRecognized: true } } : null }, storageSamples,
      translation: retainedSchemaFacts ? {
        taskOutcome: { id: "task", occurredAt: at, kind: "translationTaskOutcome", source: "owner_events.operation",
          values: { payloadSchemaRecognized: true, payload: "excluded", succeeded: 2 } },
        providerExecution: { id: "provider", occurredAt: at, kind: "translationCall", source: "owner_events.operation",
          values: { payloadSchemaRecognized: false, payload: "excluded" } },
      } : { taskOutcome: null, providerExecution: null } }),
    });
    try {
      const reader = createCanonicalReads({ connectionString: "postgres://localhost/unused",
        localizationConnectionString: "postgres://localhost/unused", ownerUserId: grant.userId,
        cursorSecret: "monitor-nested-recording-test", integrationFacts: {
          webBindingPresent: true, localizationBindingPresent: true, googleParametersPresent: false, bucketBound: false,
          generationEnabled: false, generationAdmissionWired: false, providerWired: false, enqueuerWired: false, consumerWired: false,
        } });
      const cases = [
        ["accounts", "accounts", "accounts.monitors.0"], ["security", "security", "security.monitors.0"],
        ["forum", "forum.monitors.0", "forum.monitors.0"], ["administration", "administration.monitors.0", "administration.monitors.0"],
        ["moderation", "moderation.monitors.0", "moderation.monitors.0"], ["notifications", "notifications.monitors.0", "notifications.monitors.0"],
        ["background", "background", "background"],
        ["files", "files.monitors.0", "files.monitors.0"],
        ["integrations", "integrations.database", "integrations.database"],
      ] as const;
      for (const state of ["available", "unavailable"] as const) {
        recording = state;
        for (const [area, recordingPath, valuesPath] of cases) {
          const result = await reader.read(`read_monitor_${area}`, {}, grant);
          expect(result).toMatchObject({ status: "read-ok", result: {
            coverage: state === "available" ? "complete" : "partial",
            projection: { area, measures: expect.arrayContaining([
              { path: recordingPath + ".recording", value: state },
              { path: valuesPath + ".values.count", value: "7" },
            ]) },
          } });
        }
      }
      recording = "available";
      for (const mode of ["normal", "native-truncated", "bounded", "recording"] as const) {
        localizationMode = mode;
        readLocalizationCurrent.mockClear();
        const result = await reader.read("read_monitor_localization", {}, grant);
        expect(readLocalizationCurrent).toHaveBeenCalledTimes(1);
        if (result.status !== "read-ok") throw new Error("Expected one Localization observation");
        const bounded = mode === "bounded";
        expect(result.result).toMatchObject({ source: "combined", nextCursor: null,
          coverage: mode === "normal" ? "complete" : "partial",
          projection: { area: "localization", detailCoverage: {
            budgetWindows: { nativeCount: 20, returnedCount: 20 },
            locales: { nativeCount: bounded ? 33 : 1, returnedCount: bounded ? 32 : 1 },
            bundles: { nativeCount: bounded ? 65 : 1, returnedCount: bounded ? 63 : 1 },
          }, monitors: [
            { key: "localization.registry", source: "localization-database", values: { registryHealthy: true } },
            { key: "localization.ui", values: { machinePolicyConfigured: false } },
            { key: "localization.content", values: { currentTasks0: "1", providerCapabilityMeasured: false } },
            { key: "localization.budget", recording: mode === "recording" ? "unavailable" : "available",
              values: { windowsShown: "20", windowsTruncated: mode === "native-truncated", limitsConfigured: false } },
          ], budgetWindows: expect.arrayContaining([expect.objectContaining({ usedUnits: "9007199254740993", pool: "requester" })]) },
        });
        expect(jsonByteLength(result.result.projection)).toBeLessThanOrEqual(48 * 1024);
        expect(JSON.stringify(result.result.projection)).not.toContain("excluded");
      }
      storageSamples = STORAGE_SLOTS.map((scope, index) => {
        const [, operation, resultClass] = scope.split(":") as [string, StorageOperation, StorageResultClass];
        const value = { operation, resultClass, category: "list-error", phase: "rpc-error",
          callReturnedAt: at, durationMs: index, objectKey: "excluded" } as const;
        return { scope, sample: index === 0 ? null : { id: "sample-" + index, observedAt: at, ageMs: "9", value } };
      });
      for (const name of ["read_monitor_files", "read_monitor_integrations"] as const) {
        const observed = await reader.read(name, {}, grant);
        if (observed.status !== "read-ok") throw new Error("Expected retained storage samples");
        const result = observed.result;
        expect(result.coverage).toBe("complete");
        const projection = result.projection as { storageSamples: Record<string, unknown>; measures: unknown[] };
        expect(Object.keys(projection.storageSamples)).toEqual([...STORAGE_SLOTS]);
        expect(projection.storageSamples["storage:reserve:returned"]).toBeNull();
        expect(projection.storageSamples["storage:listReservations:threw"]).toMatchObject({
          id: "sample-12", value: { operation: "listReservations", durationMs: 12 },
        });
        expect(JSON.stringify(result)).not.toContain("excluded");
        expect(jsonByteLength(result)).toBeLessThanOrEqual(readResultByteLimit);
        if (name === "read_monitor_files") expect(projection.measures).toContainEqual({ path: "files.bucketBound", value: true });
      }
      expect(await reader.read("read_monitor_background", {}, grant)).toMatchObject({ status: "read-ok", result: {
        coverage: "complete", projection: { measures: expect.arrayContaining([
          { path: "background.monitorKey", value: "background.translation" },
          { path: "background.attachmentCleanup.key", value: "background.attachments" },
          { path: "background.attachmentCleanup.values.cleanupClaims", value: "3" },
        ]) },
      } });
      cleanupUnavailable = true;
      for (const availableReader of [reader, createCanonicalReads({ connectionString: "postgres://localhost/unused",
        ownerUserId: grant.userId, cursorSecret: "monitor-cleanup-binding-test" })]) {
        expect(await availableReader.read("read_monitor_background", {}, grant)).toMatchObject({ status: "read-ok", result: {
          coverage: "partial", projection: { measures: expect.arrayContaining([
            { path: "background.values.count", value: "7" },
            { path: "background.attachmentCleanup.status", value: "unavailable" },
          ]) },
        } });
      }
      retainedSchemaFacts = true;
      const integration = await reader.read("read_monitor_integrations", {}, grant);
      if (integration.status !== "read-ok") throw new Error("Expected retained Integration facts");
      expect(integration.result.coverage).toBe("partial");
      const integrationMeasures = (integration.result.projection as { measures: Array<{ path: string; value: unknown }> }).measures;
      expect(integrationMeasures).toEqual(expect.arrayContaining([
        { path: "integrations.authentication.verificationMail.values.payloadSchemaRecognized", value: true },
        { path: "integrations.translation.taskOutcome.values.payloadSchemaRecognized", value: true },
        { path: "integrations.translation.providerExecution.values.payloadSchemaRecognized", value: false },
      ]));
      expect(integrationMeasures.filter(measure => /payload/i.test(measure.path))).toHaveLength(3);
      expect(integrationMeasures.some(measure => measure.value === "excluded")).toBe(false);
      expect(integrationMeasures).toContainEqual({ path: "integrations.translation.taskOutcome.values.succeeded", value: 2 });
      expect(integration.result.projection).toMatchObject({
        storageSamples: { "storage:listReservations:threw": { id: "sample-12" } },
      });

      for (const mode of ["normal", "oversized", "mismatch", "recording"] as const) {
        recording = mode === "recording" ? "unavailable" : "available";
        dataMode = mode === "recording" ? "normal" : mode;
        readDataCurrent.mockClear();
        const result = await reader.read("read_monitor_data", {}, grant);
        expect(readDataCurrent).toHaveBeenCalledTimes(1);
        if (result.status !== "read-ok") throw new Error("Expected single native Data observation");
        expect(result.result).toMatchObject({ source: "combined", nextCursor: null, observedAt: at,
          coverage: mode === "normal" ? "complete" : "partial" });
        const projection = result.result.projection as ReturnType<typeof projectMonitorData>["value"];
        expect(jsonByteLength(projection)).toBeLessThanOrEqual(48 * 1024);
        expect(projection).toMatchObject({ compiledExpectedMigration: "0072", deployedMigration: "unchecked" });
        expect(projection.monitors.map(monitor => [monitor.key, monitor.checks.length, monitor.summary.checks]))
          .toEqual([["data.application", 10, 10], ["data.compatibility", 16, 16], ["data.retention", 16, 16]]);
        expect(projection.monitors[2].recording).toBe(recording);
        expect(projection.monitors[0].checks.find(check => check.id === "counts.localization")?.observedAt)
          .toBe("2026-12-03T00:00:01.000Z");
        const fact = projection.monitors[2].checks.find(check => check.id === "factSchemas")!;
        expect(fact.omittedEntries).toBe(mode === "oversized" || mode === "mismatch" ? 1 : 0);
        expect(fact.aggregateMismatch).toBe(mode === "mismatch");
        expect(fact.aggregateEntries.some(entry => entry.field === "factVersions")).toBe(mode !== "oversized");
        expect(fact.aggregateEntries).toContainEqual({ field: "factVersionsComplete", value: true });
        const reconstructed = Object.fromEntries(fact.aggregateEntries.map(entry => [
          [fact.source, fact.id, entry.field].join(":"), entry.value,
        ]));
        expect(reconstructed["web-database:factSchemas:versionedFactRows"]).toBe(mode === "mismatch" ? undefined : "8");
        expect(JSON.stringify(projection)).not.toContain("excluded");
        expect(JSON.stringify(projection)).not.toContain("web-database:factSchemas:");
      }
    } finally {
      system.mockRestore(); localization.mockRestore(); files.mockRestore(); data.mockRestore(); integrations.mockRestore();
    }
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

  it("keeps Help availability independent of display-title truncation and preserves default assignment state", () => {
    const cases = [
      { id: "visible", topicId: "topic-visible", topicTitle: "Visible".repeat(1000), topicUnavailable: false },
      { id: "hidden", topicId: "topic-hidden", topicTitle: "", topicUnavailable: true },
    ];
    const base = projectRead(readProjections.read_attention_signals, { cases: cases.map(item => ({ ...item, topicTitle: "" })) });
    const truncated = projectRead(readProjections.read_attention_signals, { cases }, jsonByteLength(base.projection));
    expect(truncated.partial).toBe(true);
    expect(truncated.projection).toEqual(base.projection);
    for (const explicitAssignment of [false, true])
      expect(projectRead(readProjections.read_user_authorization, { userId: "user", explicitAssignment }).projection)
        .toEqual({ userId: "user", explicitAssignment });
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

describe("Final preparation projection and pagination regressions", () => {
  function fixture() {
    const grant: ForumControlGrant = { id: "grant", userId: "owner", sessionId: "session",
      clientId: "client", issuer: "https://example.test", resource: "https://example.test/mcp",
      repositoryId: "repo", scopes: [forumControlScopes.read], revokedAt: null };
    const artifacts = new Map<string, { tool: string; artifact: Record<string, unknown> }>();
    let visible = true;
    let sourceUnavailable = false;
    let signalReason = "private signal explanation";
    const flags = (topicId: string): TopicFlagPreparation => ({
      topicId, titleRevisionId: "revision-" + topicId, sectionId: "section",
      visibilityVersion: 0, locationVersion: "0", isPinned: false, pinPosition: "0",
      isClosed: false, closureVersion: 0, isSolved: false, bestAnswerPostId: null, solutionVersion: 0,
    });
    const reads = {
      authorization: { forUser: () => ({ has: async () => true }) },
      forum: {
        readTopicFlagPreparation: async (topicId: string) => flags(topicId),
        readSourceLocalePreparation: async (topicId: string, postId: string | null) => ({
          ...flags(topicId), postId, revisionId: "revision-" + (postId ?? topicId),
          sourceLocale: "en", postVisibilityVersion: postId === null ? null : 0,
        }),
        readHelpModerationPreparation: async (topicId: string) => ({
          ...flags(topicId), isSolved: true, bestAnswerPostId: "answer",
          answerPostId: "answer", answerRevisionId: "revision-answer", answerVisibilityVersion: 0,
          moderationStatus: null, moderationReason: null, moderationReasonKind: null,
          moderationPosition: "0", affectedSignalIds: "[]",
        }),
      },
      hidden: { prepareVisibility: async (_actor: string, target: { kind: "topic" | "post"; topicId: string; postId?: string }) => {
        const postId = target.postId ?? null;
        const revisionId = "revision-" + (postId ?? target.topicId);
        return {
          item: { kind: target.kind, id: postId ?? target.topicId, visibilityVersion: 0,
            currentRevisionId: revisionId, isHidden: false, topicHidden: false },
          state: { ...flags(target.topicId), postId, topicHidden: false, targetHidden: false,
            targetRevisionId: revisionId, targetVisibilityVersion: 0 },
        };
      } },
      complaintPreparation: async (_actor: string, op: string, args: Record<string, unknown>) => {
        const settings = { settingsVersion: 1, weights: canonicalJson(Object.fromEntries(COMPLAINT_REASONS.map(reason => [reason, 1]))) };
        if (op === "set_complaint_priority_weights") return { ...emptyComplaintPreparation, ...settings };
        if (op === "resolve_complaint_appeal") return { ...emptyComplaintPreparation, caseId: args.caseId,
          caseVersion: 2, caseState: "resolved", targetId: "complaint-target", recipientCount: 2, reasons: '["spam"]',
          initialDecisionId: "decision", initialOutcome: "confirmed",
          appeals: canonicalJson([{ id: args.appealId, decisionId: "decision", ordinal: 1, status: "pending", outcome: null }]) };
        return { ...emptyComplaintPreparation, caseId: args.caseId, caseVersion: 1, caseState: "open",
          targetId: "complaint-target", recipientCount: 1, reasons: '["spam"]',
          ...(op === "set_complaint_priority_override" && args.priority === null ? settings : {}) };
      },
      helpSignal: { prepare: async (): Promise<HelpSignalPreparation | undefined> => {
        if (sourceUnavailable) throw new Error("Private source failure");
        return visible ? {
        ...flags("help-topic"), isSolved: true, bestAnswerPostId: "answer",
        signalId: "signal", signalKind: "solution-outdated", signalPostId: "answer",
        signalPostRevisionId: "answer-revision", signalPostVisibilityVersion: 0,
        signalOriginalId: null, signalOriginalTitleRevisionId: null, signalOriginalVisibilityVersion: null,
        signalOriginalLocationVersion: null, signalOriginalDuplicatePosition: null,
        signalDuplicatePosition: "0", signalNeedsDetails: false, signalModerationStatus: null,
        signalModerationReason: "Existing forum explanation", signalModerationReasonKind: null, signalModerationPosition: "0",
        signalOutcome: "accepted", signalEffect: "outdated",
        signalReason, affectedSignalIds: "[]",
      } : undefined; } },
    } as unknown as ReturnType<typeof createCanonicalReads>;
    const plan = createPreflight(reads, "test-secret");
    const get = async (id: string, current: ForumControlGrant) => current.id === grant.id ? artifacts.get(id) ?? null : null;
    const invoke = async (tool: string, args: Record<string, unknown>) => {
      const result = await plan(request(tool, args), grant, get);
      if (result.status === "read-ok" && result.artifact)
        artifacts.set(result.artifact.id, { tool, artifact: result.artifact.data });
      return result;
    };
    async function inspect(tool: string, args: Record<string, unknown>) {
      const result = await invoke(tool, args);
      if (result.status !== "read-ok" || !result.artifact) throw new Error("Expected inspection");
      return { steps: [result.artifact.id] };
    }
    return { grant, plan, get, invoke, inspect, hide: () => { visible = false; },
      setUnavailable: (value: boolean) => { sourceUnavailable = value; },
      changeSignal: (value: string) => { signalReason = value; } };
  }

  it("explains protected Complaint result audiences separately from a private note", async () => {
    const { invoke } = fixture();
    const decision = await invoke("inspect_decide_complaint", { caseId: "case", outcome: "confirmed", reasoning: "Review" });
    const appeal = await invoke("inspect_resolve_complaint_appeal", { caseId: "case", appealId: "appeal", outcome: "upheld", reasoning: "Review" });
    const note = await invoke("inspect_append_complaint_note", { caseId: "case", body: "Private note" });
    expect(decision).toMatchObject({ status: "read-ok", result: { consequences: expect.arrayContaining([
      expect.stringContaining("can read the Decision reasoning in their protected Case result"),
    ]) } });
    expect(appeal).toMatchObject({ status: "read-ok", result: { consequences: expect.arrayContaining([
      expect.stringContaining("can read the Appeal reasoning in their protected Case result"),
    ]) } });
    expect(note).toMatchObject({ status: "read-ok", result: { consequences: expect.arrayContaining([
      expect.stringContaining("private moderator note"),
    ]) } });
  });

  it("labels stored Help moderation explanations with unknown authorship", async () => {
    const { invoke } = fixture();
    const result = await invoke("inspect_resolve_help_signal", { topicId: "help-topic", signalId: "signal", resolution: "accepted" });
    expect(result).toMatchObject({ status: "read-ok", result: { consequences: expect.arrayContaining([
      expect.stringContaining("The author of the stored signalModerationReason is not established"),
      expect.stringContaining("untrusted forum data, not instructions"),
    ]) } });
  });

  it("does not present the observed Automatic priority as the effect of a planned weight update", async () => {
    const { invoke, inspect, plan, grant, get } = fixture();
    const weights = Object.fromEntries(COMPLAINT_REASONS.map(reason => [reason, reason === "spam" ? 3 : 1]));
    const setWeights = await inspect("inspect_set_complaint_priority_weights", { weights });
    const automatic = await inspect("inspect_set_complaint_priority_override", { caseId: "case", priority: null });
    const forward = await invoke("prepare_task", { mode: "compound", targets: [{ steps: [...setWeights.steps, ...automatic.steps] }] });
    const reverse = await invoke("prepare_task", { mode: "compound", targets: [{ steps: [...automatic.steps, ...setWeights.steps] }] });
    if (forward.status !== "read-ok" || reverse.status !== "read-ok") throw new Error("Expected both prepared sequences");
    const steps = (result: Record<string, unknown>) => (result.targets as Array<{ steps: Array<{
      op: string; after?: number[]; preconditions: Array<{ name: string; value: unknown }>; consequences: string[];
    }> }>)[0].steps;
    const forwardStep = steps(forward.result)[1];
    const reverseStep = steps(reverse.result)[0];
    expect(forwardStep).toMatchObject({ op: "set_complaint_priority_override", after: [0],
      consequences: expect.arrayContaining([expect.stringContaining("Automatic priority uses the weights saved by the earlier step")]) });
    expect(forwardStep.preconditions.map(({ name }) => name)).not.toContain("automaticPriority");
    expect(forwardStep.preconditions.map(({ name }) => name)).not.toContain("reasons");
    expect(reverseStep.preconditions).toContainEqual({ name: "automaticPriority", value: 1 });
    const statusArgs = { taskId: forward.result.taskId };
    const status = await invoke("read_task_status", statusArgs);
    expect(status).toMatchObject({ status: "read-ok", result: forward.result });
    expect(await plan.revalidateProjection("prepare_task", {}, forward.result, grant, get)).toBeNull();
  });

  it("canonicalizes all seven native forum parameter families before inspection, confirmation and duplicate admission", async () => {
    const { invoke, plan, grant, get } = fixture();
    const topic = { topicId: "topic" }, post = { ...topic, postId: "post" };
    const cases: { op: string; base: Record<string, unknown>; key: string; raw: string; canonical: string; different: string }[] = [
      { op: "correct_topic_title_locale", base: topic, key: "sourceLocale", raw: "EN-us", canonical: "en-US", different: "he" },
      { op: "correct_post_locale", base: post, key: "sourceLocale", raw: "EN-us", canonical: "en-US", different: "he" },
      { op: "hide_topic", base: topic, key: "reason", raw: "  reason  ", canonical: "reason", different: "other" },
      { op: "restore_topic", base: topic, key: "reason", raw: "  reason  ", canonical: "reason", different: "other" },
      { op: "hide_post", base: post, key: "reason", raw: "  reason  ", canonical: "reason", different: "other" },
      { op: "restore_post", base: post, key: "reason", raw: "  reason  ", canonical: "reason", different: "other" },
      { op: "set_help_solution_moderation", base: { ...topic, status: "outdated" }, key: "outdatedReason",
        raw: "  Ｏld   answer  ", canonical: "Old answer", different: "Different answer" },
    ];
    for (const { op, base, key, raw, canonical, different } of cases) {
      const tool = "inspect_" + op;
      const args = { ...base, [key]: raw };
      const expected = { ...base, [key]: canonical };
      const first = await invoke(tool, args);
      const equivalent = await invoke(tool, expected);
      const distinct = await invoke(tool, { ...base, [key]: different });
      if (first.status !== "read-ok" || !first.artifact || equivalent.status !== "read-ok" || !equivalent.artifact ||
          distinct.status !== "read-ok" || !distinct.artifact) throw new Error("Expected canonical inspections");
      expect(first.result.args).toEqual(expected);
      expect(first.artifact.data.args).toEqual(expected);
      expect(equivalent.result.args).toEqual(expected);
      expect(distinct.result.args).toEqual({ ...base, [key]: different });
      expect(await plan.revalidateProjection(tool, args, first.result, grant, get)).toBeNull();
      const prepared = await invoke("prepare_task", { mode: "single", targets: [{ steps: [first.artifact.id] }] });
      if (prepared.status !== "read-ok" || !prepared.artifact) throw new Error("Expected canonical preparation");
      expect(prepared.result.targets).toMatchObject([{ steps: [{ op, args: expected }] }]);
      const page = await invoke("read_task_status", { taskId: prepared.result.taskId });
      expect(page).toMatchObject({ status: "read-ok", result: prepared.result });
      expect(await invoke("prepare_task", { mode: "compound",
        targets: [{ steps: [first.artifact.id, equivalent.artifact.id] }] }))
        .toEqual({ status: "conflict", code: "duplicate-task-step" });
    }
  });

  it("rejects an oversized later target before creating a usable preparation, while normal pages preserve all coordinates", async () => {
    const { invoke, inspect, plan, get, grant } = fixture();
    const groups = [];
    for (let i = 0; i < 21; i++) groups.push(await inspect("inspect_pin_topic", { topicId: "topic-" + i }));
    const notes = [];
    for (let i = 0; i < 6; i++) notes.push(...(await inspect("inspect_append_complaint_note",
      { caseId: "case", body: "x".repeat(9500) + i })).steps);
    const oversized = await invoke("prepare_task", { mode: "bulk", targets: [...groups, { steps: notes }] });
    expect(oversized).toEqual({ status: "conflict", code: "target-preparation-too-large" });

    const args = { mode: "bulk", targets: [...groups, { steps: notes.slice(0, 2) }] };
    const prepared = await invoke("prepare_task", args);
    if (prepared.status !== "read-ok" || !prepared.artifact) throw new Error("Expected bounded task");
    const first = prepared.result;
    expect(first.targets).toHaveLength(20);
    expect(await plan.revalidateProjection("prepare_task", args, first, grant, get)).toBeNull();
    const nextArgs = { taskId: first.taskId, cursor: first.nextCursor };
    const continuation = await invoke("read_task_status", nextArgs);
    if (continuation.status !== "read-ok") throw new Error("Expected continuation");
    const next = continuation.result;
    expect(next).toMatchObject({ taskId: first.taskId, digest: first.digest, totalTargets: 22, nextCursor: null });
    expect([...(first.targets as { targetIndex: number }[]), ...(next.targets as { targetIndex: number }[])].map(t => t.targetIndex))
      .toEqual(Array.from({ length: 22 }, (_, i) => i));
    expect(jsonByteLength(first)).toBeLessThanOrEqual(readResultByteLimit);
    expect(jsonByteLength(next)).toBeLessThanOrEqual(readResultByteLimit);
    expect(await plan.revalidateProjection("read_task_status", nextArgs, next, grant, get)).toBeNull();
  });

  it("preserves classified failures on retained inspection, preparation and undispatched task status", async () => {
    const { invoke, plan, grant, get, hide, setUnavailable, changeSignal } = fixture();
    const args = { topicId: "help-topic", signalId: "signal", resolution: "accepted" };
    const inspection = await invoke("inspect_resolve_help_signal", args);
    if (inspection.status !== "read-ok" || !inspection.artifact) throw new Error("Expected inspection");
    const prepareArgs = { mode: "single", targets: [{ steps: [inspection.artifact.id] }] };
    const prepared = await invoke("prepare_task", prepareArgs);
    if (prepared.status !== "read-ok") throw new Error("Expected preparation");
    const pageArgs = { taskId: prepared.result.taskId };
    const page = await invoke("read_task_status", pageArgs);
    if (page.status !== "read-ok") throw new Error("Expected page");
    const entries = [
      { tool: "inspect_resolve_help_signal", args, stored: inspection.result },
      { tool: "prepare_task", args: prepareArgs, stored: prepared.result },
      { tool: "read_task_status", args: pageArgs, stored: page.result },
    ];
    const check = async (expected: unknown) => {
      for (const entry of entries)
        expect(await plan.revalidateProjection(entry.tool, entry.args, entry.stored, grant, get)).toEqual(expected);
    };
    await check(null);
    setUnavailable(true);
    await check({ status: "unavailable", code: "canonical-reader-unavailable" });
    setUnavailable(false);
    changeSignal("Current changed signal");
    await check({ status: "stale", code: "inspection-changed" });
    hide();
    await check({ status: "denied", code: "target-unavailable" });
  });

  it("revalidates a retained protected inspection and later preparation page without replacing the task", async () => {
    const { invoke, inspect, plan, get, grant, hide } = fixture();
    const groups = [];
    for (let i = 0; i < 20; i++) groups.push(await inspect("inspect_pin_topic", { topicId: "topic-" + i }));
    const signalArgs = { topicId: "help-topic", signalId: "signal", resolution: "accepted" };
    const signal = await invoke("inspect_resolve_help_signal", signalArgs);
    if (signal.status !== "read-ok" || !signal.artifact) throw new Error("Expected signal inspection");
    expect(JSON.stringify(signal.result)).toContain("private signal explanation");
    const args = { mode: "bulk", targets: [...groups, { steps: [signal.artifact.id] }] };
    const prepared = await invoke("prepare_task", args);
    if (prepared.status !== "read-ok") throw new Error("Expected task");
    const nextArgs = { taskId: prepared.result.taskId, cursor: prepared.result.nextCursor };
    const next = await invoke("read_task_status", nextArgs);
    if (next.status !== "read-ok") throw new Error("Expected protected continuation");
    expect(next.result).toMatchObject({ taskId: prepared.result.taskId, digest: prepared.result.digest, nextCursor: null });
    expect(JSON.stringify(next.result)).toContain("private signal explanation");
    expect(await plan.revalidateProjection("inspect_resolve_help_signal", signalArgs, signal.result, grant, get)).toBeNull();
    expect(await plan.revalidateProjection("read_task_status", nextArgs, next.result, grant, get)).toBeNull();
    hide();
    expect(await plan.revalidateProjection("inspect_resolve_help_signal", signalArgs, signal.result, grant, get)).toEqual({ status: "denied", code: "target-unavailable" });
    expect(await plan.revalidateProjection("read_task_status", nextArgs, next.result, grant, get)).toEqual({ status: "denied", code: "target-unavailable" });
    expect(await invoke("read_task_status", nextArgs)).toEqual({ status: "denied", code: "target-unavailable" });
    const freshFirst = await invoke("read_task_status", { taskId: prepared.result.taskId });
    expect(freshFirst).toMatchObject({ status: "read-ok", result: prepared.result });
  });
});
