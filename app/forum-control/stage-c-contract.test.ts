import { describe, expect, it, vi } from "vitest";
import { connectedReadDescriptors, taskStatusDescriptor } from "./task-tool-contract";
import { readToolNames, isValidReadToolInput } from "./read-tool-contract";
import { inspectionToolNames } from "./inspection-tool-contract";
import { writeToolNames, writeToolDescriptor } from "./write-tool-contract";
import { isReadTransportRequest, readRequestDigest } from "./transport-wire.server";
import { scopedReadCursor } from "./read-cursor.server";
import { jsonByteLength, projectRead, ProjectionTooLargeError, readProjections } from "./read-projections";
import { requiresReadProjectionRevalidation, revalidateReadResult, sameReadResult, ReadRejected, createCanonicalReads } from "./canonical-reads.server";
import * as ownerOverview from "../../db/hyperdrive-owner-overview";
import type { OwnerOverview } from "../../db/owner-overview-catalog";
import { createPreflight } from "./preflight.server";
import { emptyComplaintPreparation } from "../../db/complaint-command";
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

  it("retains typed Admin History changes without private reasons or operational metadata", () => {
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
    const input = { events: events.map(event => ({ ...event, reason: "private",
      context: { ...event.context, fingerprint: "internal", operationId: "internal", payload: "private",
        ...(event.eventId === "google" ? { before: { ...before, passwordHash: "secret" } } : {}) } })) };
    expect(projectRead(readProjections.read_admin_history, input)).toEqual({ projection: { events }, partial: false });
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
      expect(readCurrent).toHaveBeenCalledTimes(8);
      expect(await reader.read("read_super_admin_overview", {}, { ...grant, userId: "other" })).toMatchObject({ status: "denied" });
      expect(readCurrent).toHaveBeenCalledTimes(8);
      expect(projectRead(readProjections.read_monitor_system, { area: "system", recentUnavailable: true, sampleCoverageUnavailable: true }).projection)
        .toEqual({ area: "system" });
    } finally { adapter.mockRestore(); }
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
      complaintPreparation: async (_actor: string, _op: string, args: Record<string, unknown>) => ({
        ...emptyComplaintPreparation, caseId: args.caseId, caseVersion: 1, caseState: "open",
        targetId: "complaint-target", recipientCount: 1, reasons: '["spam"]',
      }),
      helpSignal: { prepare: async (): Promise<HelpSignalPreparation | undefined> => {
        if (sourceUnavailable) throw new Error("Private source failure");
        return visible ? {
        ...flags("help-topic"), isSolved: true, bestAnswerPostId: "answer",
        signalId: "signal", signalKind: "solution-outdated", signalPostId: "answer",
        signalPostRevisionId: "answer-revision", signalPostVisibilityVersion: 0,
        signalOriginalId: null, signalOriginalTitleRevisionId: null, signalOriginalVisibilityVersion: null,
        signalOriginalLocationVersion: null, signalOriginalDuplicatePosition: null,
        signalDuplicatePosition: "0", signalNeedsDetails: false, signalModerationStatus: null,
        signalModerationReason: null, signalModerationReasonKind: null, signalModerationPosition: "0",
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
