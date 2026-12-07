import { RouterContextProvider } from "react-router";
import type { Client } from "pg";
import { describe, expect, it, vi } from "vitest";
import type { AuthSession } from "../auth/request-context";
import { authSessionContext } from "../auth/request-context";
import type { PermissionKey } from "../authorization/catalog";
import { authorizationContext } from "../authorization/request-context";
import {
  createHyperdriveForumReader,
  ForumStorageUnavailableError,
  type ForumWriter,
} from "../../db/hyperdrive-forum";
import { forumReaderContext, forumWriterContext } from "./request-context";
import { action as categoryAction } from "../routes/category";
import { action as sectionAction } from "../routes/section";
import { action as topicAction } from "../routes/topic";
import { ForumWriteRateLimitError } from "../../db/forum-write-policy";
import { UserMeasureRestrictedError } from "../../db/user-measure-policy";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { ForumAuthorizationError, ForumEntityNotFoundError, ForumStateConflictError } from "../../db/forum-repository";
import {
  contentGenerationActionContext,
  contentGenerationAdmissionContext,
  localeContext,
  type ContentGenerationActionRuntime,
} from "../localization/request-context";
import {
  ContentGenerationPlanningUnavailableError,
  DefaultContentGenerationActionCapability,
  type ContentGenerationActionCapability,
  type ContentGenerationActionResult,
} from "../localization/content-generation-action.server";
import { ContentPostBodyTranslationPlanner } from "../localization/content-post-body-planning";
import { ContentTranslationService } from "../localization/content-translation";
import { ContentSourceLocaleResolver, ThresholdContentSourceLocalePolicy } from "../localization/content-source-locale";
import { localeRegistry } from "../localization/registry";
import { AuthorizationUnavailableError } from "../../db/authorization-service";

const session = {
  user: { id: "session-user", name: "Ada", email: "ada@example.test", emailVerified: true, createdAt: new Date(), updatedAt: new Date() },
  session: { id: "session", token: "token", userId: "session-user", expiresAt: new Date(), createdAt: new Date(), updatedAt: new Date() },
} satisfies AuthSession;

const allForumPermissions = [
  "forum.topic.create",
  "forum.reply.create",
  "forum.topic.pin",
  "forum.topic.close",
  "forum.solution.manageOwn",
  "forum.solution.manageAny",
  "forum.helpSignal.create",
  "forum.helpNeedsDetails.manage",
  "forum.helpDuplicate.manage",
  "forum.sourceLocale.correctOwn",
  "forum.sourceLocale.correctAny",
  "forum.translation.generate",
] as const satisfies readonly PermissionKey[];

function request(path: string, fields: Record<string, string>, origin = "https://forum.example") {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return new Request(`https://forum.example${path}`, { method: "POST", headers: { Origin: origin }, body });
}

function context(
  writer: ForumWriter,
  authenticated = true,
  permissions: readonly PermissionKey[] = allForumPermissions,
  authorizationError?: Error,
) {
  const value = new RouterContextProvider();
  const allowed = new Set<PermissionKey>(permissions);
  value.set(authSessionContext, authenticated ? session : null);
  value.set(forumWriterContext, writer);
  value.set(forumReaderContext, {
    searchHelpSolutionsSimilar: vi.fn(async () => []),
  } as never);
  value.set(authorizationContext, {
    forUser: () => ({
      resolve: vi.fn(),
      has: vi.fn(async (permission: PermissionKey) => {
        if (authorizationError) throw authorizationError;
        return allowed.has(permission);
      }),
    }),
  } as never);
  return value;
}

const generationTopic = {
  id: "topic-1",
  sectionId: "section-1",
  authorId: "author-1",
  authorName: "Author",
  createdAt: new Date("2026-01-01"),
  isSolved: false,
  bestAnswerPostId: null,
  title: {
    id: "title-r1",
    originalContent: "Authoritative title",
    sourceLocale: "en",
  },
  section: {
    id: "section-1",
    name: "Section",
    category: { id: "category-1", name: "Category" },
  },
  posts: [{
    id: "post-1",
    topicId: "topic-1",
    authorId: "author-2",
    authorName: "Post Author",
    createdAt: new Date("2026-01-02"),
    body: {
      id: "post-r1",
      originalContent: "Authoritative post body",
      sourceLocale: "en",
    },
  }],
};

function generationCapability(
  result: ContentGenerationActionResult = { outcome: "queued" },
): ContentGenerationActionCapability & {
  generateTopicTitle: ReturnType<typeof vi.fn>;
  generateAutomaticPostBody: ReturnType<typeof vi.fn>;
  generateExplicitPostBody: ReturnType<typeof vi.fn>;
} {
  return {
    generateTopicTitle: vi.fn(async () => result),
    generateAutomaticPostBody: vi.fn(async () => result),
    generateExplicitPostBody: vi.fn(async () => result),
  };
}

function generationContext(options: {
  capability?: ContentGenerationActionCapability;
  runtime?: ContentGenerationActionRuntime;
  authenticated?: boolean;
  permissions?: readonly PermissionKey[];
  locale?: string;
  topic?: typeof generationTopic | undefined;
  admission?: { assertAllowed: (actorId: string) => Promise<void> } | null;
}) {
  const value = context(
    writer(),
    options.authenticated ?? true,
    options.permissions ?? allForumPermissions,
  );
  value.set(localeContext, {
    translationLocale: options.locale ?? "he",
    fallbackLocales: ["en"],
    direction: "rtl",
    formatting: { locale: options.locale ?? "he", timeZone: "UTC" },
    nativeName: options.locale ?? "he",
    presentationMetadata: {},
  });
  value.set(forumReaderContext, {
    readTopicPage: vi.fn(async (topicId: string) =>
      topicId === options.topic?.id ? options.topic : undefined
    ),
  } as never);
  value.set(contentGenerationAdmissionContext, options.admission === undefined
    ? { assertAllowed: async () => {} }
    : options.admission);
  value.set(
    contentGenerationActionContext,
    options.runtime ?? {
      enabled: true,
      capability: options.capability ?? generationCapability(),
    },
  );
  return value;
}

function writer() {
  return {
    recordOnlinePresence: vi.fn(async () => undefined),
    updateProfile: vi.fn(async () => undefined),
    createTopic: vi.fn(async () => ({ topicId: "server-topic" })),
    createReply: vi.fn(async () => ({ postId: "server-post" })),
    editPublishedPost: vi.fn(async () => undefined),
    editOwnTopicTitle: vi.fn(async () => ({ id: "title-r2", originalContent: "New title", sourceLocale: "und" })),
    setTopicWatch: vi.fn(async (input: { watching: boolean }) => input.watching),
    setTopicMute: vi.fn(async (input: { muted: boolean }) => input.muted),
    setUserBlock: vi.fn(async (input: { blocked: boolean }) => input.blocked),
    setTopicBookmark: vi.fn(async (input: { bookmarked: boolean }) => input.bookmarked),
    markTopicSolved: vi.fn(async () => undefined),
    selectBestAnswer: vi.fn(async () => ({ topicAuthorId: "session-user", isSolved: false })),
    setHelpSolutionModeration: vi.fn(async () => undefined),
    confirmHelpDuplicate: vi.fn(async () => undefined),
    removeHelpDuplicate: vi.fn(async () => undefined),
    appealHelpDuplicate: vi.fn(async () => undefined),
    resolveHelpDuplicateAppeal: vi.fn(async () => undefined),
    createHelpSignal: vi.fn(async () => ({ id: "signal-1" })),
    withdrawHelpSignal: vi.fn(async () => undefined),
    resolveHelpSignal: vi.fn(async () => "accepted" as const),
    correctTopicTitleSourceLocale: vi.fn(async () => undefined),
    correctPostBodySourceLocale: vi.fn(async () => undefined),
    advanceTopicReadState: vi.fn(async () => undefined),
    markReplyNotificationRead: vi.fn(async () => ({ topicId: "topic-1", postId: "post-1" })),
    markNotificationRead: vi.fn(async () => ({ kind:"reply" as const,topicId:"topic-1",postId:"post-1" })),
    pinTopic: vi.fn(async () => undefined),
    unpinTopic: vi.fn(async () => undefined),
    setTopicVisibility: vi.fn(async (input: { hidden: boolean; expectedVisibilityVersion: number }) => ({
      hidden: input.hidden, visibilityVersion: input.expectedVisibilityVersion + 1, changed: true,
    })),
    setPostVisibility: vi.fn(async (input: { hidden: boolean; expectedVisibilityVersion: number }) => ({
      hidden: input.hidden, visibilityVersion: input.expectedVisibilityVersion + 1, changed: true,
    })),
    setTopicClosed: vi.fn(async (input) => ({
      isClosed: input.isClosed, closureVersion: input.expectedClosureVersion + 1, changed: true,
    })),
  } satisfies ForumWriter;
}


describe("personal topic Watch route", () => {
  const fields = { intent: "setTopicWatch", editorActorId: "session-user", watching: "true" };
  const submit = (database: ForumWriter, values: Record<string, string> = fields,
    authenticated = true, origin = "https://forum.example") => topicAction({
    request: request("/en/topics/topic-1", values, origin),
    params: { locale: "en", topicId: "topic-1" },
    context: context(database, authenticated, []),
  });

  it("uses only session actor/route topic, with no RBAC permission", async () => {
    const database = writer();
    expect(await submit(database)).toMatchObject({
      data: { operation: "topicWatch", ok: true, actorId: "session-user",
        topicId: "topic-1", watching: true },
      init: { headers: { "Cache-Control": "private, no-store" } },
    });
    expect(database.setTopicWatch).toHaveBeenCalledWith({
      topicId: "topic-1", actorId: "session-user", watching: true,
    });
    expect(await submit(database, { ...fields, watching: "false" })).toMatchObject({
      data: { operation: "topicWatch", ok: true, watching: false },
    });
  });

  it.each([
    [false, "https://forum.example", 401],
    [true, "https://evil.example", 403],
  ] as const)("rejects unauthenticated/cross-origin before FormData parsing", async (authenticated, origin, status) => {
    const database = writer();
    const guarded = request("/en/topics/topic-1", fields, origin);
    const parse = vi.spyOn(guarded, "formData");
    const response = await topicAction({ request: guarded, params: { locale: "en", topicId: "topic-1" },
      context: context(database, authenticated, []) });
    expect(response).toMatchObject({ init: { status } });
    expect(parse).not.toHaveBeenCalled();
    expect(database.setTopicWatch).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...fields, watching: "TRUE" }, 400],
    [{ ...fields, watching: "1" }, 400],
    [{ ...fields, watching: "" }, 400],
    [{ intent: "setTopicWatch", editorActorId: "session-user" }, 400],
    [{ ...fields, editorActorId: "" }, 400],
    [{ ...fields, editorActorId: "other-actor" }, 409],
    [{ ...fields, topicId: "forged-topic" }, 400],
    [{ ...fields, authorId: "forged-actor" }, 400],
    [{ ...fields, postId: "forged-post" }, 400],
    [{ ...fields, title: "ignored" }, 400],
    [{ ...fields, intent: "reply" }, 400],
  ] as const)("rejects malformed, stale and cross-intent payloads", async (values, status) => {
    const database = writer();
    expect(await submit(database, values)).toMatchObject({
      data: { operation: "topicWatch" }, init: { status },
    });
    expect(database.setTopicWatch).not.toHaveBeenCalled();
  });

  it.each(["intent", "editorActorId", "watching"])("rejects repeated %s", async (field) => {
    const database = writer();
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    body.append(field, field === "intent" ? "reply" : "different");
    const result = await topicAction({
      request: new Request("https://forum.example/en/topics/topic-1", {
        method: "POST", headers: { Origin: "https://forum.example" }, body }),
      params: { locale: "en", topicId: "topic-1" }, context: context(database, true, []),
    });
    expect(result).toMatchObject({ data: { operation: "topicWatch", error: "invalid" }, init: { status: 400 } });
    expect(database.setTopicWatch).not.toHaveBeenCalled();
  });

  it("rejects File values, including in a field that otherwise looks valid", async () => {
    const database = writer();
    const body = new FormData();
    Object.entries(fields).forEach(([key,value]) => body.set(key,value));
    body.set("watching", new File(["true"], "state.txt"));
    const result = await topicAction({
      request: new Request("https://forum.example/en/topics/topic-1", {
        method: "POST", headers: { Origin: "https://forum.example" }, body,
      }),
      params: { locale: "en", topicId: "topic-1" }, context: context(database, true, []),
    });
    // jsdom File may fail at the Request multipart parser before the intent is available.
    expect(result).toMatchObject({ data: { error: "invalid" }, init: { status: 400 } });
    expect(database.setTopicWatch).not.toHaveBeenCalled();
  });

  it.each([
    [new AccountInactiveError(), 401, "unauthenticated"],
    [new AccountMissingError(), 401, "unauthenticated"],
    [new ForumEntityNotFoundError(), 404, "notFound"],
    [new ForumStorageUnavailableError(), 503, "unavailable"],
    [new ForumStateConflictError(), 409, "conflict"],
  ] as const)("maps authoritative persistence failures without success", async (error, status, code) => {
    const database = writer();
    database.setTopicWatch.mockRejectedValueOnce(error);
    expect(await submit(database)).toMatchObject({
      data: { operation: "topicWatch", error: code }, init: { status },
    });
  });

  it("propagates programming errors instead of treating them as unavailable", async () => {
    const database = writer();
    const fault = new TypeError("unexpected SQL programming failure");
    database.setTopicWatch.mockRejectedValueOnce(fault);
    await expect(submit(database)).rejects.toBe(fault);
  });
});

describe("own topic title action", () => {
  const fields = { intent: "editTopicTitle", title: " New <title> שלום ",
    expectedRevisionId: "title-r1", editorActorId: "session-user" };
  const permission = ["forum.topic.title.editOwn"] as const;
  const submit = (database: ForumWriter, values = fields, permissions: readonly PermissionKey[] = permission,
    authenticated = true, origin = "https://forum.example") => topicAction({
    request: request("/en/topics/topic-1", values, origin), params: { locale: "en", topicId: "topic-1" },
    context: context(database, authenticated, permissions),
  });

  it("uses the session actor and route target, preserving title text and private response", async () => {
    const database = writer();
    const result = await submit(database);
    expect(database.editOwnTopicTitle).toHaveBeenCalledWith({
      topicId: "topic-1", actorId: "session-user", expectedRevisionId: "title-r1", title: "New <title> שלום",
    });
    expect(result).toMatchObject({ data: { operation: "topicTitleEdit", ok: true, revisionId: "title-r2" },
      init: { headers: { "Cache-Control": "private, no-store" } } });
  });

  it.each([
    [false, permission, "https://forum.example", 401],
    [true, permission, "https://evil.example", 403],
    [true, ["forum.post.editOwn", "forum.sourceLocale.correctAny", "forum.topic.create"], "https://forum.example", 403],
  ] as const)("denies guest/origin/unrelated capabilities (%s)", async (authenticated, permissions, origin, status) => {
    const database = writer();
    expect(await submit(database, fields, permissions, authenticated, origin)).toMatchObject({ init: { status } });
    expect(database.editOwnTopicTitle).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...fields, title: "   " }, 400], [{ ...fields, title: "a\u0000b" }, 400],
    [{ ...fields, expectedRevisionId: "" }, 400], [{ ...fields, editorActorId: "" }, 400],
    [{ ...fields, editorActorId: "other-account" }, 409],
    [{ ...fields, operationScope: "any" }, 400], [{ ...fields, sourceLocale: "en" }, 400],
  ])("rejects invalid or stale input before writing", async (values, status) => {
    const database = writer();
    expect(await submit(database, values)).toMatchObject({ init: { status } });
    expect(database.editOwnTopicTitle).not.toHaveBeenCalled();
  });

  it.each(["intent", "title", "expectedRevisionId", "editorActorId"])("rejects duplicate %s, including a hidden second intent", async (field) => {
    const database = writer();
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    form.append(field, field === "intent" ? "reply" : "ambiguous");
    const result = await topicAction({ request: new Request("https://forum.example/en/topics/topic-1", {
      method: "POST", headers: { Origin: "https://forum.example" }, body: form,
    }), params: { locale: "en", topicId: "topic-1" }, context: context(database, true, permission) });
    expect(result).toMatchObject({ init: { status: 400 } });
    expect(database.editOwnTopicTitle).not.toHaveBeenCalled();
    expect(database.createReply).not.toHaveBeenCalled();
  });

  it.each([
    [new ForumAuthorizationError(), 403], [new UserMeasureRestrictedError("posts.edit"), 403],
    [new AccountInactiveError(), 401], [new ForumEntityNotFoundError(), 404],
    [new ForumStorageUnavailableError(), 503],
  ])("maps authoritative writer failures without success", async (error, status) => {
    const database = writer();
    database.editOwnTopicTitle.mockRejectedValueOnce(error);
    expect(await submit(database)).toMatchObject({ init: { status } });
  });

  it("returns the current original title for a stale revision, without retrying", async () => {
    const database = writer();
    database.editOwnTopicTitle.mockRejectedValueOnce(new ForumStateConflictError());
    const value = context(database, true, permission);
    value.set(forumReaderContext, { readTopicPage: async () => ({
      ...generationTopic, authorId: "session-user", title: { id: "current-r3", originalContent: "Current title", sourceLocale: "en" },
    }) } as never);
    const result = await topicAction({ request: request("/en/topics/topic-1", fields),
      params: { locale: "en", topicId: "topic-1" }, context: value });
    expect(result).toMatchObject({ data: { operation: "topicTitleEdit", error: "conflict",
      currentTitle: { id: "current-r3", originalContent: "Current title" } }, init: { status: 409 } });
    expect(database.editOwnTopicTitle).toHaveBeenCalledTimes(1);
  });
});

describe("lossless initial publication bodies", () => {
  it.each(["section", "help", "reply"])("preserves Markdown source through the %s action", async (kind) => {
    const database = writer();
    const body = "    indented code\r\n\r\nTrailing spaces  \r\n";
    const fields = { title: " Topic ", body };
    const result = kind === "section"
      ? await sectionAction({ request: request("/en/sections/section-1", fields), params: { locale: "en", sectionId: "section-1" }, context: context(database) })
      : kind === "help"
        ? await categoryAction({ request: request("/en/categories/help-solutions", { ...fields, intent: "createHelpQuestion" }), params: { locale: "en", categoryId: "help-solutions" }, context: context(database) })
        : await topicAction({ request: request("/en/topics/topic-1", fields), params: { locale: "en", topicId: "topic-1" }, context: context(database) });
    expect(result).toBeInstanceOf(Response);
    const call = kind === "reply" ? database.createReply : database.createTopic;
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ body }));
  });
});

describe("post edit and protected history action permissions", () => {
  const fields = {
    intent: "editPost", postId: "post-1", expectedRevisionId: "post-r1",
    body: "Changed text", editorOperationId: "76568e3b-7cf0-4f32-9847-051d5a9b8071",
    editorAttachmentIds: "[]",
  };
  const input = (writer: ForumWriter, permissions: readonly PermissionKey[], values: Record<string, string> = fields) => ({
    request: request("/en/topics/topic-1", values),
    params: { locale: "en", topicId: "topic-1" },
    context: context(writer, true, permissions),
  });

  it("requires editOwn and forwards server session actor rather than client identity", async () => {
    const denied = writer();
    expect(await topicAction(input(denied, ["forum.reply.create"])))
      .toMatchObject({ init: { status: 403 } });
    expect(denied.editPublishedPost).not.toHaveBeenCalled();

    const permitted = writer();
    const result = await topicAction(input(permitted, ["forum.post.editOwn"], {
      ...fields, actorId: "spoofed",
    }));
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(302);
    expect(permitted.editPublishedPost).toHaveBeenCalledWith({
      topicId: "topic-1", postId: "post-1", actorId: "session-user",
      expectedRevisionId: "post-r1", body: "Changed text",
      draftId: fields.editorOperationId, attachmentIds: [],
    });
  });

  it("maps an active own-post edit restriction to private 403 without leaking status", async () => {
    const w = writer();
    w.editPublishedPost.mockRejectedValueOnce(new UserMeasureRestrictedError("posts.edit"));
    const result = await topicAction(input(w, ["forum.post.editOwn"]));
    expect(result).toMatchObject({
      data: { error: "forbidden" },
      init: { status: 403, headers: { "Cache-Control": "private, no-store" } },
    });
    expect(w.editPublishedPost).toHaveBeenCalledOnce();
  });

  it("rejects missing publication generation and invalid attachment manifest", async () => {
    const w = writer();
    for (const invalid of [
      { ...fields, editorOperationId: "bad-operation" },
      { ...fields, editorAttachmentIds: '["not-a-uuid"]' },
      { ...fields, postId: "" },
    ]) {
      expect(await topicAction(input(w, ["forum.post.editOwn"], invalid)))
        .toMatchObject({ init: { status: 400 } });
    }
    expect(w.editPublishedPost).not.toHaveBeenCalled();
  });

  it("does not expose previous revisions without history capability", async () => {
    const w = writer();
    const denied = context(w, true, ["forum.post.editOwn"]);
    denied.set(forumReaderContext, {
      readPostHistory: vi.fn(async () => {
        throw new Error("forbidden reader access");
      }),
    } as never);
    const deniedResult = await topicAction({
      request: request("/en/topics/topic-1", { intent: "readPostHistory", postId: "post-1" }),
      params: { locale: "en", topicId: "topic-1" }, context: denied,
    });
    expect(deniedResult).toMatchObject({ init: { status: 403 } });

    const allowed = context(w, true, ["forum.post.history.read"]);
    const readPostHistory = vi.fn(async () => [{
      id: "r1", authorId: "owner", authorName: "Owner",
      originalContent: "Private old revision", sourceLocale: "en", createdAt: new Date("2026-01-01"),
    }]);
    allowed.set(forumReaderContext, { readPostHistory } as never);
    const response = await topicAction({
      request: request("/en/topics/topic-1", { intent: "readPostHistory", postId: "post-1" }),
      params: { locale: "en", topicId: "topic-1" }, context: allowed,
    });
    expect(response).toMatchObject({ init: { status: 200 } });
    expect(readPostHistory).toHaveBeenCalledWith("post-1", "topic-1");
  });
  it("does not expose hidden history or a conflict baseline through old topic actions", async () => {
    const wHistory = writer();
    const historyCtx = context(wHistory, true, ["forum.post.history.read"]);
    const readPostHistory = vi.fn(async () => []);
    historyCtx.set(forumReaderContext, { readPostHistory } as never);
    const denied = await topicAction({
      request: request("/en/topics/topic-1", { intent: "readPostHistory", postId: "post-1" }),
      params: { locale: "en", topicId: "topic-1" }, context: historyCtx,
    });
    expect(denied).toMatchObject({ data: { error: "notFound" },
      init: { status: 404, headers: { "Cache-Control": "private, no-store" } } });
    expect(JSON.stringify(denied)).not.toContain("SECRET_HIDDEN_REVISION_F3");
    expect(readPostHistory).toHaveBeenCalledWith("post-1", "topic-1");

    for (const hiddenSource of [
      undefined,
      { id: "topic-1", posts: [{ kind: "hidden", id: "post-1", topicId: "topic-1",
        parentPostId: null, createdAt: new Date("2026-01-01") }] },
    ]) {
      const w = writer();
      w.editPublishedPost.mockRejectedValueOnce(new ForumStateConflictError());
      const ctx = context(w, true, ["forum.post.editOwn"]);
      const readTopicPage = vi.fn(async () => hiddenSource);
      ctx.set(forumReaderContext, { readTopicPage } as never);
      const response = await topicAction({
        request: request("/en/topics/topic-1", fields),
        params: { locale: "en", topicId: "topic-1" }, context: ctx,
      });
      expect(response).toMatchObject({ data: { error: "notFound" },
        init: { status: 404, headers: { "Cache-Control": "private, no-store" } } });
      expect(JSON.stringify(response)).not.toContain('"operation":"postEdit"');
      expect(readTopicPage).toHaveBeenCalledWith("topic-1");
    }
  });

});

describe("forum write route actions", () => {
  it.each(["reply", "editPost", "topic", "help"])("rejects a stale editor identity before %s writes", async (flow) => {
    const database = writer();
    const ctx = context(database, true, [...allForumPermissions, "forum.post.editOwn"]);
    const fields = { editorActorId: "cached-user-A", body: "Composed by A", title: "Title", intent: flow,
      postId: "post-one", expectedRevisionId: "revision-one",
      editorOperationId: "77777777-7777-4777-8777-777777777777", editorAttachmentIds: "[]" };
    const result = flow === "topic"
      ? await sectionAction({ request: request("/en/sections/one", fields), params: { locale: "en", sectionId: "one" }, context: ctx })
      : flow === "help"
        ? await categoryAction({ request: request("/en/categories/help-solutions", { ...fields, intent: "createHelpQuestion" }), params: { locale: "en", categoryId: "help-solutions" }, context: ctx })
        : await topicAction({ request: request("/en/topics/one", fields), params: { locale: "en", topicId: "one" }, context: ctx });
    expect(result).toMatchObject({ data: { error: "conflict" }, init: { status: 409 } });
    expect(database.createReply).not.toHaveBeenCalled();
    expect(database.createTopic).not.toHaveBeenCalled();
    expect(database.editPublishedPost).not.toHaveBeenCalled();
  });
  it("pins and unpins only with the effective server permission", async () => {
    const allowed = writer();
    const pinResponse = await topicAction({
      request: request("/ru/topics/t", { intent: "pinTopic", actorId: "forged" }),
      params: { locale: "ru", topicId: "t" },
      context: context(allowed, true, ["forum.topic.pin"]),
    });
    expect(allowed.pinTopic).toHaveBeenCalledWith({ topicId: "t", actorId: "session-user" });
    if (!(pinResponse instanceof Response)) throw new Error("expected pin redirect");
    expect(pinResponse.headers.get("Location")).toBe("/ru/topics/t");

    const unpinResponse = await topicAction({
      request: request("/he/topics/t", { intent: "unpinTopic" }),
      params: { locale: "he", topicId: "t" },
      context: context(allowed, true, ["forum.topic.pin"]),
    });
    expect(allowed.unpinTopic).toHaveBeenCalledWith({ topicId: "t", actorId: "session-user" });
    if (!(unpinResponse instanceof Response)) throw new Error("expected unpin redirect");
    expect(unpinResponse.headers.get("Location")).toBe("/he/topics/t");

    const denied = writer();
    const deniedResponse = await topicAction({
      request: request("/en/topics/t", { intent: "pinTopic" }),
      params: { locale: "en", topicId: "t" },
      context: context(denied, true, ["forum.reply.create"]),
    });
    expect(deniedResponse).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(denied.pinTopic).not.toHaveBeenCalled();

    const guest = writer();
    const guestResponse = await topicAction({
      request: request("/en/topics/t", { intent: "pinTopic" }),
      params: { locale: "en", topicId: "t" },
      context: context(guest, false, ["forum.topic.pin"]),
    });
    expect(guestResponse).toMatchObject({ init: { status: 401 } });
    expect(guest.pinTopic).not.toHaveBeenCalled();

    const crossOrigin = writer();
    const originResponse = await topicAction({
      request: request("/en/topics/t", { intent: "pinTopic" }, "https://evil.example"),
      params: { locale: "en", topicId: "t" },
      context: context(crossOrigin, true, ["forum.topic.pin"]),
    });
    expect(originResponse).toMatchObject({ init: { status: 403 } });
    expect(crossOrigin.pinTopic).not.toHaveBeenCalled();
  });

  it("maps late pin/unpin lifecycle rejection to private 401 without success redirect", async () => {
    for (const intent of ["pinTopic", "unpinTopic"] as const) {
      for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
        const w = writer();
        vi.mocked(w[intent]).mockRejectedValueOnce(error);
        const result = await topicAction({
          request: request("/en/topics/t", { intent }),
          params: { locale: "en", topicId: "t" },
          context: context(w, true, ["forum.topic.pin"]),
        });
        expect(result).toMatchObject({
          data: { error: "unauthenticated" },
          init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
        });
        expect(result).not.toBeInstanceOf(Response);
        expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|Location/);
        expect(w[intent]).toHaveBeenCalledExactlyOnceWith({
          topicId: "t", actorId: "session-user",
        });
      }
    }
  });

  it("advances only the authenticated user's topic read state", async () => {
    const forumWriter = writer();
    await topicAction({
      request: request("/en/topics/t", { intent: "markTopicRead", postId: "post-3" }),
      params: { locale: "en", topicId: "t" },
      context: context(forumWriter),
    });
    expect(forumWriter.advanceTopicReadState).toHaveBeenCalledWith({
      userId: "session-user",
      topicId: "t",
      postId: "post-3",
    });
  });

  it("maps late markTopicRead inactive/missing admission to private 401 without ok success", async () => {
    const forumWriter = writer();
    for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
      vi.mocked(forumWriter.advanceTopicReadState).mockRejectedValueOnce(error);
      const response = await topicAction({
        request: request("/en/topics/t", { intent: "markTopicRead", postId: "post-3" }),
        params: { locale: "en", topicId: "t" },
        context: context(forumWriter),
      });
      expect(response).toMatchObject({
        data: { error: "unauthenticated" },
        init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
      });
      expect(JSON.stringify(response)).not.toMatch(/"ok":true|AccountInactive|AccountMissing|deactivated/);
    }
    expect(forumWriter.advanceTopicReadState).toHaveBeenCalledTimes(2);
    expect(forumWriter.advanceTopicReadState).toHaveBeenLastCalledWith({
      userId: "session-user", topicId: "t", postId: "post-3",
    });
  });

  it("creates Help & solutions questions only in the server-fixed service section", async () => {
    const forumWriter = writer();
    const response = await categoryAction({
      request: request("/he/categories/help-solutions", {
        intent: "createHelpQuestion",
        title: " A focused question ",
        body: " Reproduction details ",
        tags: " TypeScript, Cloudflare ",
        sectionId: "attacker-section",
        authorId: "attacker",
      }),
      params: { locale: "he", categoryId: "help-solutions" },
      context: context(forumWriter, true, ["forum.topic.create"]),
    });

    expect(forumWriter.createTopic).toHaveBeenCalledWith({
      sectionId: "help-solutions-questions",
      authorId: "session-user",
      title: "A focused question",
      body: " Reproduction details ",
      tags: ["TypeScript", "Cloudflare"],
    });
    if (!(response instanceof Response)) throw new Error("expected redirect response");
    expect(response.headers.get("Location")).toBe("/he/topics/server-topic");
  });

  it("checks similar Help questions without writing and preserves the draft", async () => {
    const forumWriter = writer();
    const requestContext = context(forumWriter, true, ["forum.topic.create"]);
    const searchHelpSolutionsSimilar = vi.fn(async () => [{
      id: "existing-help",
      title: "A focused question about Worker auth",
      replyCount: 3,
      isSolved: true,
      tags: [{ key: "cloudflare", name: "Cloudflare" }],
      matchSource: "title" as const,
    }]);
    requestContext.set(forumReaderContext, { searchHelpSolutionsSimilar } as never);

    const response = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "checkSimilarHelpQuestions",
        title: "  Worker auth  ",
        body: " Draft body ",
        tags: " Cloudflare, Auth ",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: requestContext,
    });

    expect(searchHelpSolutionsSimilar).toHaveBeenCalledWith({
      title: "Worker auth",
      body: " Draft body ",
      tags: ["Cloudflare", "Auth"],
    }, 5);
    expect(forumWriter.createTopic).not.toHaveBeenCalled();
    expect(response).toMatchObject({
      data: {
        operation: "helpSimilarQuestions",
        outcome: "results",
        draft: {
          title: "  Worker auth  ",
          body: " Draft body ",
          tags: " Cloudflare, Auth ",
        },
        results: [{
          id: "existing-help",
          title: "A focused question about Worker auth",
          replyCount: 3,
          isSolved: true,
          matchSource: "title",
        }],
      },
      init: { status: 200 },
    });
  });

  it("returns bounded invalid, empty, and unavailable similar-question states without writing", async () => {
    const invalidWriter = writer();
    const invalidContext = context(invalidWriter, true, ["forum.topic.create"]);
    const invalidSearch = vi.fn(async () => []);
    invalidContext.set(forumReaderContext, { searchHelpSolutionsSimilar: invalidSearch } as never);
    const invalidResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "checkSimilarHelpQuestions",
        title: "   ",
        body: "Draft body",
        tags: "TypeScript",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: invalidContext,
    });
    expect(invalidSearch).not.toHaveBeenCalled();
    expect(invalidResponse).toMatchObject({
      data: {
        operation: "helpSimilarQuestions",
        outcome: "invalid",
        draft: { title: "   ", body: "Draft body", tags: "TypeScript" },
        results: [],
      },
      init: { status: 400 },
    });
    expect(invalidWriter.createTopic).not.toHaveBeenCalled();

    const emptyWriter = writer();
    const emptyContext = context(emptyWriter, true, ["forum.topic.create"]);
    emptyContext.set(forumReaderContext, {
      searchHelpSolutionsSimilar: vi.fn(async () => []),
    } as never);
    const emptyResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "checkSimilarHelpQuestions",
        title: "No existing match",
        body: "Draft body",
        tags: "",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: emptyContext,
    });
    expect(emptyResponse).toMatchObject({
      data: { operation: "helpSimilarQuestions", outcome: "empty", results: [] },
      init: { status: 200 },
    });
    expect(emptyWriter.createTopic).not.toHaveBeenCalled();

    const unavailableWriter = writer();
    const unavailableContext = context(unavailableWriter, true, ["forum.topic.create"]);
    unavailableContext.set(forumReaderContext, {
      searchHelpSolutionsSimilar: vi.fn(async () => {
        throw new ForumStorageUnavailableError();
      }),
    } as never);
    const unavailableResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "checkSimilarHelpQuestions",
        title: "Worker auth",
        body: "Keep this draft",
        tags: "Cloudflare",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: unavailableContext,
    });
    expect(unavailableResponse).toMatchObject({
      data: {
        operation: "helpSimilarQuestions",
        outcome: "unavailable",
        draft: { title: "Worker auth", body: "Keep this draft", tags: "Cloudflare" },
        results: [],
      },
      init: { status: 503 },
    });
    expect(unavailableWriter.createTopic).not.toHaveBeenCalled();
  });

  it("keeps Help question actions fail-closed when intent is missing", async () => {
    const forumWriter = writer();
    const response = await categoryAction({
      request: request("/en/categories/help-solutions", {
        title: "Question",
        body: "Details",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: context(forumWriter, true, ["forum.topic.create"]),
    });
    expect(response).toMatchObject({ data: { error: "invalid" }, init: { status: 400 } });
    expect(forumWriter.createTopic).not.toHaveBeenCalled();
  });

  it("guards Help question authoring before writing", async () => {
    const guest = writer();
    const guestResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "createHelpQuestion",
        title: "Question",
        body: "Details",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: context(guest, false, ["forum.topic.create"]),
    });
    expect(guestResponse).toMatchObject({ init: { status: 401 } });
    expect(guest.createTopic).not.toHaveBeenCalled();

    const denied = writer();
    const deniedResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "createHelpQuestion",
        title: "Question",
        body: "Details",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: context(denied, true, ["forum.reply.create"]),
    });
    expect(deniedResponse).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(denied.createTopic).not.toHaveBeenCalled();

    const crossOrigin = writer();
    const originResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "createHelpQuestion",
        title: "Question",
        body: "Details",
      }, "https://evil.example"),
      params: { locale: "en", categoryId: "help-solutions" },
      context: context(crossOrigin, true, ["forum.topic.create"]),
    });
    expect(originResponse).toMatchObject({ init: { status: 403 } });
    expect(crossOrigin.createTopic).not.toHaveBeenCalled();

    const invalid = writer();
    const invalidResponse = await categoryAction({
      request: request("/en/categories/help-solutions", {
        intent: "createHelpQuestion",
        title: "   ",
        body: "Details",
      }),
      params: { locale: "en", categoryId: "help-solutions" },
      context: context(invalid, true, ["forum.topic.create"]),
    });
    expect(invalidResponse).toMatchObject({ init: { status: 400 } });
    expect(invalid.createTopic).not.toHaveBeenCalled();

    const wrongCategory = writer();
    const wrongCategoryResponse = await categoryAction({
      request: request("/en/categories/development", {
        intent: "createHelpQuestion",
        title: "Question",
        body: "Details",
      }),
      params: { locale: "en", categoryId: "development" },
      context: context(wrongCategory, true, ["forum.topic.create"]),
    });
    expect(wrongCategoryResponse).toMatchObject({ data: { error: "notFound" }, init: { status: 404 } });
    expect(wrongCategory.createTopic).not.toHaveBeenCalled();
  });

  it("does not expose the Help & solutions service section through the generic create-topic action", async () => {
    const forumWriter = writer();
    const response = await sectionAction({
      request: request("/en/sections/help-solutions-questions", { title: "Hidden", body: "Hidden" }),
      params: { locale: "en", sectionId: "help-solutions-questions" },
      context: context(forumWriter),
    });
    expect(response).toMatchObject({ data: { error: "notFound" }, init: { status: 404 } });
    expect(forumWriter.createTopic).not.toHaveBeenCalled();
  });

  it("creates a topic as the session user and redirects to its canonical locale path", async () => {
    const forumWriter = writer();
    const response = await sectionAction({
      request: request("/he/sections/typescript", { title: " A title ", body: " First post ", tags: " TypeScript, Cloudflare, typescript ", authorId: "attacker" }),
      params: { locale: "he", sectionId: "typescript" }, context: context(forumWriter),
    });
    expect(forumWriter.createTopic).toHaveBeenCalledWith({
      sectionId: "typescript", authorId: "session-user", title: "A title", body: " First post ",
      tags: ["TypeScript", "Cloudflare", "typescript"],
    });
    if (!(response instanceof Response)) throw new Error("expected redirect response");
    expect(response).toMatchObject({ status: 302 });
    expect(response.headers.get("Location")).toBe("/he/topics/server-topic");
  });

  it("creates a direct reply as the session user and redirects to the new message anchor", async () => {
    const forumWriter = writer();
    const response = await topicAction({
      request: request("/en/topics/topic-1", { body: " A reply ", parentPostId: "post-1" }),
      params: { locale: "en", topicId: "topic-1" }, context: context(forumWriter),
    });
    expect(forumWriter.createReply).toHaveBeenCalledWith({
      topicId: "topic-1",
      authorId: "session-user",
      body: " A reply ",
      parentPostId: "post-1",
    });
    if (!(response instanceof Response)) throw new Error("expected redirect response");
    expect(response.headers.get("Location")).toBe("/en/topics/topic-1?post=server-post#post-server-post");
  });

  it("rejects authenticated users without topic/reply permissions before writing", async () => {
    const topicWriter = writer();
    const topicResponse = await sectionAction({
      request: request("/en/sections/typescript", { title: "Denied", body: "Denied" }),
      params: { locale: "en", sectionId: "typescript" },
      context: context(topicWriter, true, ["forum.reply.create"]),
    });
    expect(topicResponse).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(topicWriter.createTopic).not.toHaveBeenCalled();

    const replyWriter = writer();
    const replyResponse = await topicAction({
      request: request("/en/topics/topic-1", { body: "Denied" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(replyWriter, true, ["forum.topic.create"]),
    });
    expect(replyResponse).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(replyWriter.createReply).not.toHaveBeenCalled();
  });

  it("rejects guest, cross-origin, blank, and invalid route input without writing", async () => {
    const guestWriter = writer();
    expect((await topicAction({ request: request("/en/topics/t", { body: "reply" }), params: { locale: "en", topicId: "t" }, context: context(guestWriter, false) }) as { init: { status: number } }).init.status).toBe(401);
    expect(guestWriter.createReply).not.toHaveBeenCalled();

    const crossOriginWriter = writer();
    expect((await topicAction({ request: request("/en/topics/t", { body: "reply" }, "https://evil.example"), params: { locale: "en", topicId: "t" }, context: context(crossOriginWriter) }) as { init: { status: number } }).init.status).toBe(403);
    expect(crossOriginWriter.createReply).not.toHaveBeenCalled();

    const invalidWriter = writer();
    expect((await sectionAction({ request: request("/en/sections/s", { title: "   ", body: "body" }), params: { locale: "en", sectionId: "s" }, context: context(invalidWriter) }) as { init: { status: number } }).init.status).toBe(400);
    expect((await topicAction({ request: request("/en/topics/t", { body: "body" }), params: { locale: "en" }, context: context(invalidWriter) }) as { init: { status: number } }).init.status).toBe(400);
    expect(invalidWriter.createTopic).not.toHaveBeenCalled();
    expect(invalidWriter.createReply).not.toHaveBeenCalled();
  });

  it("returns 429 with Retry-After for the domain cooldown without exposing details", async () => {
    const forumWriter = writer();
    forumWriter.createReply.mockRejectedValueOnce(new ForumWriteRateLimitError(2_100));
    const response = await topicAction({
      request: request("/en/topics/topic-1", { body: "Too soon" }),
      params: { locale: "en", topicId: "topic-1" }, context: context(forumWriter),
    });
    if (response instanceof Response) throw new Error("expected action data response");
    expect(response).toMatchObject({ data: { error: "rateLimited" }, init: { status: 429 } });
    expect(new Headers(response?.init?.headers).get("Retry-After")).toBe("3");
    expect(JSON.stringify(response)).not.toContain("forum write cooldown is active");
  });

  it("keeps canonical solution Own/Any late lifecycle denial private, with no false confirmation redirect", async () => {
    for (const intent of ["markSolved", "selectBestAnswer"] as const) {
      for (const scope of ["own", "any"] as const) {
        for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
          const w = writer();
          const fn = intent === "markSolved" ? w.markTopicSolved : w.selectBestAnswer;
          fn.mockRejectedValueOnce(error);
          const result = await topicAction({
            request: request("/en/topics/topic-1", {
              intent, postId: "post-2", operationScope: scope, actorId: "forged",
            }),
            params: { locale: "en", topicId: "topic-1" },
            context: context(w, true, ["forum.solution.manageOwn", "forum.solution.manageAny"]),
          });
          expect(result).toMatchObject({
            data: { error: "unauthenticated" },
            init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
          });
          expect(result).not.toBeInstanceOf(Response);
          expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|solutionPrompt|Location|ok.true/);
          expect(fn).toHaveBeenCalledWith(expect.objectContaining({
            topicId: "topic-1", actorId: "session-user", scope,
          }));
        }
      }
    }
  });

  it("derives solution scope from server permissions and ignores forged authorization fields", async () => {
    const ownWriter = writer();
    await topicAction({
      request: request("/en/topics/topic-1", {
        intent: "markSolved",
        actorId: "forged-author",
        authorId: "forged-author",
        role: "admin",
        permission: "forum.solution.manageAny",
        scope: "any",
      }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(ownWriter, true, ["forum.solution.manageOwn"]),
    });
    expect(ownWriter.markTopicSolved).toHaveBeenCalledWith({ topicId: "topic-1", actorId: "session-user", scope: "own" });

    const anyWriter = writer();
    const selected = await topicAction({
      request: request("/en/topics/topic-1", { intent: "selectBestAnswer", postId: "post-2", scope: "own" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(anyWriter, true, ["forum.solution.manageOwn", "forum.solution.manageAny"]),
    });
    expect(anyWriter.selectBestAnswer).toHaveBeenCalledWith({ topicId: "topic-1", postId: "post-2", actorId: "session-user", scope: "any" });
    if (!(selected instanceof Response)) throw new Error("expected redirect");
    expect(selected.headers.get("Location")).toBe("/en/topics/topic-1?solutionPrompt=post-2#solution-confirmation");
  });

  it("allows only manageAny to set Help solution moderation and ignores forged client authority", async () => {
    const manager = writer();
    const needsReview = await topicAction({
      request: request("/en/topics/help-1", {
        intent: "markSolutionNeedsReview",
        actorId: "forged",
        scope: "own",
        status: "outdated",
        outdatedReason: "forged reason",
        expectedBestAnswerPostId: "answer-1",
      }),
      params: { locale: "en", topicId: "help-1" },
      context: context(manager, true, ["forum.solution.manageAny"]),
    });
    expect(manager.setHelpSolutionModeration).toHaveBeenCalledWith({
      topicId: "help-1",
      status: "needs-review",
      outdatedReason: null,
      actorId: "session-user",
      expectedBestAnswerPostId: "answer-1",
    });
    if (!(needsReview instanceof Response)) throw new Error("expected moderation redirect");
    expect(needsReview.headers.get("Location")).toBe("/en/topics/help-1");

    const outdated = await topicAction({
      request: request("/ru/topics/help-1", {
        intent: "markSolutionOutdated",
        outdatedReason: "  Old workaround is no longer safe.  ",
        expectedBestAnswerPostId: "answer-1",
      }),
      params: { locale: "ru", topicId: "help-1" },
      context: context(manager, true, ["forum.solution.manageAny"]),
    });
    expect(manager.setHelpSolutionModeration).toHaveBeenLastCalledWith({
      topicId: "help-1",
      status: "outdated",
      outdatedReason: "Old workaround is no longer safe.",
      actorId: "session-user",
      expectedBestAnswerPostId: "answer-1",
    });
    if (!(outdated instanceof Response)) throw new Error("expected outdated redirect");
    expect(outdated.headers.get("Location")).toBe("/ru/topics/help-1");

    const clear = await topicAction({
      request: request("/he/topics/help-1", {
        intent: "clearSolutionModeration",
        expectedBestAnswerPostId: "answer-1",
      }),
      params: { locale: "he", topicId: "help-1" },
      context: context(manager, true, ["forum.solution.manageAny"]),
    });
    expect(manager.setHelpSolutionModeration).toHaveBeenLastCalledWith({
      topicId: "help-1",
      status: null,
      outdatedReason: null,
      actorId: "session-user",
      expectedBestAnswerPostId: "answer-1",
    });
    if (!(clear instanceof Response)) throw new Error("expected clear redirect");
    expect(clear.headers.get("Location")).toBe("/he/topics/help-1");

    const ownOnly = writer();
    const denied = await topicAction({
      request: request("/en/topics/help-1", { intent: "markSolutionNeedsReview" }),
      params: { locale: "en", topicId: "help-1" },
      context: context(ownOnly, true, ["forum.solution.manageOwn"]),
    });
    expect(denied).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(ownOnly.setHelpSolutionModeration).not.toHaveBeenCalled();

    const missingReason = writer();
    const invalid = await topicAction({
      request: request("/en/topics/help-1", {
        intent: "markSolutionOutdated",
        expectedBestAnswerPostId: "answer-1",
      }),
      params: { locale: "en", topicId: "help-1" },
      context: context(missingReason, true, ["forum.solution.manageAny"]),
    });
    expect(invalid).toMatchObject({ data: { error: "invalid" }, init: { status: 400 } });
    expect(missingReason.setHelpSolutionModeration).not.toHaveBeenCalled();
  });

  it("maps all five duplicate/appeal intents to private late lifecycle 401 for the trusted actor", async () => {
    const commands = [
      { intent: "confirmHelpDuplicate", method: "confirmHelpDuplicate", fields: { originalTopicId: "help-original" } },
      { intent: "removeHelpDuplicate", method: "removeHelpDuplicate", fields: { expectedRelationshipId: "rel-1" } },
      { intent: "appealHelpDuplicate", method: "appealHelpDuplicate", fields: { expectedRelationshipId: "rel-1", explanation: "Not a duplicate" } },
      { intent: "acceptHelpDuplicateAppeal", method: "resolveHelpDuplicateAppeal", fields: { expectedAppealId: "appeal-1" } },
      { intent: "rejectHelpDuplicateAppeal", method: "resolveHelpDuplicateAppeal", fields: { expectedAppealId: "appeal-1" } },
    ] as const;
    for (const command of commands) {
      for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
        const w = writer();
        w[command.method].mockRejectedValueOnce(error);
        const result = await topicAction({
          request: request("/en/topics/help-duplicate", {
            intent: command.intent, ...command.fields, actorId: "forged",
          }),
          params: { locale: "en", topicId: "help-duplicate" },
          context: context(w, true, command.intent === "appealHelpDuplicate"
            ? [] : ["forum.helpDuplicate.manage"]),
        });
        expect(result).toMatchObject({
          data: { error: "unauthenticated" },
          init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
        });
        expect(result).not.toBeInstanceOf(Response);
        expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|Location|ok.true/);
        expect(w[command.method]).toHaveBeenCalledWith(expect.objectContaining({
          actorId: "session-user",
        }));
      }
    }
  });

  it("maps all three Help moderation late AccountState denials to private 401", async () => {
    for (const intent of ["markSolutionNeedsReview", "markSolutionOutdated", "clearSolutionModeration"] as const) {
      for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
        const w = writer();
        w.setHelpSolutionModeration.mockRejectedValueOnce(error);
        const result = await topicAction({
          request: request("/en/topics/help-question", {
            intent, expectedBestAnswerPostId: "answer-1",
            ...(intent === "markSolutionOutdated" ? { outdatedReason: "No longer safe" } : {}),
            actorId: "forged",
          }),
          params: { locale: "en", topicId: "help-question" },
          context: context(w, true, ["forum.solution.manageAny"]),
        });
        expect(result).toMatchObject({
          data: { error: "unauthenticated" },
          init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
        });
        expect(result).not.toBeInstanceOf(Response);
        expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|Location|ok.true/);
        expect(w.setHelpSolutionModeration).toHaveBeenCalledWith(expect.objectContaining({
          actorId: "session-user", expectedBestAnswerPostId: "answer-1",
        }));
      }
    }
  });

  it("maps all four late Help signal AccountState denials to private 401 without false redirect", async () => {
    for (const intent of ["submitHelpSignal", "withdrawHelpSignal", "acceptHelpSignal", "rejectHelpSignal"] as const) {
      for (const error of [new AccountInactiveError(), new AccountMissingError()]) {
        const w = writer();
        const method = intent === "submitHelpSignal"
          ? w.createHelpSignal
          : intent === "withdrawHelpSignal"
            ? w.withdrawHelpSignal : w.resolveHelpSignal;
        method.mockRejectedValueOnce(error);
        const ctx = context(w, true, ["forum.helpSignal.create", "forum.helpNeedsDetails.manage"]);
        if (intent === "acceptHelpSignal" || intent === "rejectHelpSignal") {
          ctx.set(forumReaderContext, {
            readHelpSignal: vi.fn(async () => ({
              id: "signal-1", kind: "needs-details", topicId: "help-question",
              targetPostId: null, proposedOriginalTopicId: null,
              submittedByUserId: "other-user", explanation: "Explain this",
              status: "pending", createdAt: new Date(),
              resolvedByUserId: null, resolvedAt: null,
            })),
          } as never);
        }
        const result = await topicAction({
          request: request("/en/topics/help-question", {
            intent, kind: "needs-details", explanation: "Missing details",
            signalId: "signal-1", actorId: "forged",
          }),
          params: { locale: "en", topicId: "help-question" },
          context: ctx,
        });
        expect(result).toMatchObject({
          data: { error: "unauthenticated" },
          init: { status: 401, headers: { "Cache-Control": "private, no-store" } },
        });
        expect(result).not.toBeInstanceOf(Response);
        expect(JSON.stringify(result)).not.toMatch(/AccountInactive|AccountMissing|deactivated|Location|ok.true/);
        expect(method).toHaveBeenCalledWith(expect.objectContaining({
          actorId: "session-user",
        }));
      }
    }
  });

  it("routes Help signals through their exact server permissions", async () => {
    const submitWriter = writer();
    const submitted = await topicAction({
      request: request("/en/topics/help-question", {
        intent: "submitHelpSignal",
        kind: "needs-details",
        explanation: "Add the exact error output.",
      }),
      params: { locale: "en", topicId: "help-question" },
      context: context(submitWriter, true, ["forum.helpSignal.create"]),
    });
    expect(submitWriter.createHelpSignal).toHaveBeenCalledWith({
      kind: "needs-details",
      topicId: "help-question",
      actorId: "session-user",
      explanation: "Add the exact error output.",
      proposedOriginalTopicId: undefined,
    });
    if (!(submitted instanceof Response)) throw new Error("expected signal redirect");

    const withdrawWriter = writer();
    await topicAction({
      request: request("/en/topics/help-question", {
        intent: "withdrawHelpSignal",
        signalId: "signal-own",
      }),
      params: { locale: "en", topicId: "help-question" },
      context: context(withdrawWriter, true, []),
    });
    expect(withdrawWriter.withdrawHelpSignal).toHaveBeenCalledWith({
      signalId: "signal-own",
      topicId: "help-question",
      actorId: "session-user",
    });

    const reviewCases = [
      ["needs-details", "forum.helpNeedsDetails.manage"],
      ["needs-review", "forum.solution.manageAny"],
      ["solution-outdated", "forum.solution.manageAny"],
      ["duplicate", "forum.helpDuplicate.manage"],
    ] as const;
    for (const [kind, permission] of reviewCases) {
      const reviewWriter = writer();
      const reviewContext = context(reviewWriter, true, [permission]);
      reviewContext.set(forumReaderContext, {
        readHelpSignal: vi.fn(async () => ({
          id: `signal-${kind}`,
          kind,
          topicId: "help-question",
          targetPostId: kind === "needs-review" || kind === "solution-outdated" ? "answer-1" : null,
          proposedOriginalTopicId: kind === "duplicate" ? "help-original" : null,
          submittedByUserId: "other-user",
          explanation: kind === "duplicate" ? null : "Context",
          status: "pending",
          createdAt: new Date(),
          resolvedByUserId: null,
          resolvedAt: null,
        })),
      } as never);
      await topicAction({
        request: request("/en/topics/help-question", {
          intent: "acceptHelpSignal",
          signalId: `signal-${kind}`,
        }),
        params: { locale: "en", topicId: "help-question" },
        context: reviewContext,
      });
      expect(reviewWriter.resolveHelpSignal).toHaveBeenCalledWith({
        signalId: `signal-${kind}`,
        actorId: "session-user",
        resolution: "accepted",
      });

      const deniedWriter = writer();
      const deniedContext = context(deniedWriter, true, ["forum.reply.create"]);
      deniedContext.set(forumReaderContext, {
        readHelpSignal: vi.fn(async () => ({
          id: `signal-${kind}`,
          kind,
          topicId: "help-question",
          targetPostId: null,
          proposedOriginalTopicId: null,
          submittedByUserId: "other-user",
          explanation: "Context",
          status: "pending",
          createdAt: new Date(),
          resolvedByUserId: null,
          resolvedAt: null,
        })),
      } as never);
      const denied = await topicAction({
        request: request("/en/topics/help-question", {
          intent: "rejectHelpSignal",
          signalId: `signal-${kind}`,
        }),
        params: { locale: "en", topicId: "help-question" },
        context: deniedContext,
      });
      expect(denied).toMatchObject({ init: { status: 403 } });
      expect(deniedWriter.resolveHelpSignal).not.toHaveBeenCalled();
    }

    const deniedSubmitWriter = writer();
    const deniedSubmit = await topicAction({
      request: request("/en/topics/help-question", {
        intent: "submitHelpSignal",
        kind: "duplicate",
        proposedOriginalTopicId: "help-original",
      }),
      params: { locale: "en", topicId: "help-question" },
      context: context(deniedSubmitWriter, true, ["forum.reply.create"]),
    });
    expect(deniedSubmit).toMatchObject({ init: { status: 403 } });
    expect(deniedSubmitWriter.createHelpSignal).not.toHaveBeenCalled();
  });

  it("returns a generic private 403 for new Help signals but does not guard withdrawals", async () => {
    const w = writer();
    w.createHelpSignal.mockRejectedValueOnce(new UserMeasureRestrictedError("helpSignals.submit"));
    const denied = await topicAction({
      request: request("/en/topics/help-question", {
        intent: "submitHelpSignal", kind: "needs-details", explanation: "Missing error output.",
      }),
      params: { locale: "en", topicId: "help-question" },
      context: context(w, true, ["forum.helpSignal.create"]),
    });
    expect(denied).toMatchObject({
      data: { error: "forbidden" },
      init: { status: 403, headers: { "Cache-Control": "private, no-store" } },
    });
    expect(JSON.stringify(denied)).not.toContain("helpSignals.submit");
    expect(w.createHelpSignal).toHaveBeenCalledOnce();
    const withdrawn = await topicAction({
      request: request("/en/topics/help-question", {
        intent: "withdrawHelpSignal", signalId: "previous-signal",
      }),
      params: { locale: "en", topicId: "help-question" },
      context: context(w, true, []),
    });
    expect(withdrawn).toBeInstanceOf(Response);
    expect(w.withdrawHelpSignal).toHaveBeenCalledExactlyOnceWith({
      signalId: "previous-signal", topicId: "help-question", actorId: "session-user",
    });
  });

  it("routes Help duplicate management and appeals through separate server boundaries", async () => {
    const manager = writer();
    const confirmed = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "confirmHelpDuplicate",
        originalTopicId: "help-original",
        actorId: "forged",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(manager, true, ["forum.helpDuplicate.manage"]),
    });
    expect(manager.confirmHelpDuplicate).toHaveBeenCalledWith({
      topicId: "help-duplicate",
      originalTopicId: "help-original",
      actorId: "session-user",
    });
    if (!(confirmed instanceof Response)) throw new Error("expected duplicate redirect");
    expect(confirmed.headers.get("Location")).toBe("/en/topics/help-duplicate");

    const denied = writer();
    const deniedResponse = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "confirmHelpDuplicate",
        originalTopicId: "help-original",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(denied, true, ["forum.solution.manageAny"]),
    });
    expect(deniedResponse).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(denied.confirmHelpDuplicate).not.toHaveBeenCalled();

    const author = writer();
    const appealed = await topicAction({
      request: request("/ru/topics/help-duplicate", {
        intent: "appealHelpDuplicate",
        explanation: "  Причина отличается.  ",
        expectedRelationshipId: "observed-relation-r1",
        role: "admin",
      }),
      params: { locale: "ru", topicId: "help-duplicate" },
      context: context(author, true, []),
    });
    expect(author.appealHelpDuplicate).toHaveBeenCalledWith({
      topicId: "help-duplicate",
      actorId: "session-user",
      explanation: "Причина отличается.",
      expectedRelationshipId: "observed-relation-r1",
    });
    if (!(appealed instanceof Response)) throw new Error("expected appeal redirect");
    expect(appealed.headers.get("Location")).toBe("/ru/topics/help-duplicate");

    const missingIdentity = writer();
    const missingIdentityResponse = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "appealHelpDuplicate", explanation: "A real dispute",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(missingIdentity, true, []),
    });
    expect(missingIdentityResponse).toMatchObject({ data: { error: "invalid" }, init: { status: 400 } });
    expect(missingIdentity.appealHelpDuplicate).not.toHaveBeenCalled();

    const staleWriter = writer();
    staleWriter.appealHelpDuplicate.mockRejectedValueOnce(
      new ForumStateConflictError("duplicate relationship is no longer the expected relationship"),
    );
    const staleResponse = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "appealHelpDuplicate", explanation: "Dispute of R1",
        expectedRelationshipId: "observed-relation-r1",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(staleWriter, true, []),
    });
    expect(staleResponse).toMatchObject({ data: { error: "conflict" }, init: { status: 409 } });
    expect(staleWriter.appealHelpDuplicate).toHaveBeenCalledWith({
      topicId: "help-duplicate", actorId: "session-user", explanation: "Dispute of R1",
      expectedRelationshipId: "observed-relation-r1",
    });

    const invalidAppeal = writer();
    const invalidResponse = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "appealHelpDuplicate",
        explanation: "   ",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(invalidAppeal, true, []),
    });
    expect(invalidResponse).toMatchObject({ data: { error: "invalid" }, init: { status: 400 } });
    expect(invalidAppeal.appealHelpDuplicate).not.toHaveBeenCalled();

    const reviewer = writer();
    await topicAction({
      request: request("/he/topics/help-duplicate", {
        intent: "acceptHelpDuplicateAppeal",
        expectedAppealId: "appeal-1",
      }),
      params: { locale: "he", topicId: "help-duplicate" },
      context: context(reviewer, true, ["forum.helpDuplicate.manage"]),
    });
    expect(reviewer.resolveHelpDuplicateAppeal).toHaveBeenCalledWith({
      topicId: "help-duplicate",
      actorId: "session-user",
      resolution: "accepted",
      expectedAppealId: "appeal-1",
    });

    await topicAction({
      request: request("/he/topics/help-duplicate", {
        intent: "rejectHelpDuplicateAppeal",
        expectedAppealId: "appeal-2",
      }),
      params: { locale: "he", topicId: "help-duplicate" },
      context: context(reviewer, true, ["forum.helpDuplicate.manage"]),
    });
    expect(reviewer.resolveHelpDuplicateAppeal).toHaveBeenLastCalledWith({
      topicId: "help-duplicate",
      actorId: "session-user",
      resolution: "rejected",
      expectedAppealId: "appeal-2",
    });

    const removed = await topicAction({
      request: request("/en/topics/help-duplicate", {
        intent: "removeHelpDuplicate",
        expectedRelationshipId: "relationship-1",
      }),
      params: { locale: "en", topicId: "help-duplicate" },
      context: context(reviewer, true, ["forum.helpDuplicate.manage"]),
    });
    expect(reviewer.removeHelpDuplicate).toHaveBeenCalledWith({
      topicId: "help-duplicate",
      actorId: "session-user",
      expectedRelationshipId: "relationship-1",
    });
    if (!(removed instanceof Response)) throw new Error("expected remove redirect");
  });

  it("redirects best-answer selection to the selected post when no solved confirmation will render", async () => {
    const solvedWriter = writer();
    solvedWriter.selectBestAnswer.mockResolvedValueOnce({ topicAuthorId: "session-user", isSolved: true });
    const solvedResponse = await topicAction({
      request: request("/en/topics/topic-1", { intent: "selectBestAnswer", postId: "post-3" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(solvedWriter, true, ["forum.solution.manageOwn"]),
    });
    if (!(solvedResponse instanceof Response)) throw new Error("expected solved-topic redirect");
    expect(solvedResponse.headers.get("Location")).toBe("/en/topics/topic-1?post=post-3#post-post-3");

    const managerWriter = writer();
    managerWriter.selectBestAnswer.mockResolvedValueOnce({ topicAuthorId: "topic-author", isSolved: false });
    const managerResponse = await topicAction({
      request: request("/en/topics/topic-1", { intent: "selectBestAnswer", postId: "post-4" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(managerWriter, true, ["forum.solution.manageAny"]),
    });
    if (!(managerResponse instanceof Response)) throw new Error("expected manager redirect");
    expect(managerResponse.headers.get("Location")).toBe("/en/topics/topic-1?post=post-4#post-post-4");
  });

  it("denies solution mutations when no solution permission is effective", async () => {
    const forumWriter = writer();
    const response = await topicAction({
      request: request("/en/topics/topic-1", { intent: "markSolved", role: "admin", scope: "any" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(forumWriter, true, ["forum.reply.create"]),
    });
    expect(response).toMatchObject({ data: { error: "forbidden" }, init: { status: 403 } });
    expect(forumWriter.markTopicSolved).not.toHaveBeenCalled();
  });

  it("denies guest, cross-origin, and repository authorization/state failures with controlled semantics", async () => {
    const guest = writer();
    const guestResponse = await topicAction({ request: request("/en/topics/t", { intent: "markSolved" }), params: { locale: "en", topicId: "t" }, context: context(guest, false) });
    expect(guestResponse).toMatchObject({ init: { status: 401 } });
    expect(guest.markTopicSolved).not.toHaveBeenCalled();

    const crossOrigin = writer();
    const originResponse = await topicAction({ request: request("/en/topics/t", { intent: "markSolved" }, "https://evil.example"), params: { locale: "en", topicId: "t" }, context: context(crossOrigin) });
    expect(originResponse).toMatchObject({ init: { status: 403 } });
    expect(crossOrigin.markTopicSolved).not.toHaveBeenCalled();

    for (const [error, status] of [[new ForumAuthorizationError("domain authorization detail"), 403], [new ForumEntityNotFoundError("domain missing detail"), 404], [new ForumStateConflictError("domain conflict detail"), 409]] as const) {
      const nonAuthor = writer();
      nonAuthor.markTopicSolved.mockRejectedValueOnce(error);
      const response = await topicAction({ request: request("/en/topics/t", { intent: "markSolved" }), params: { locale: "en", topicId: "t" }, context: context(nonAuthor) });
      expect(response).toMatchObject({ init: { status } });
      expect(JSON.stringify(response)).not.toContain(error.message);
    }
  });
  it("derives source-locale correction scope from server permissions and ignores forged fields", async () => {
    const ownWriter = writer();
    const ownResponse = await topicAction({
      request: request("/en/topics/topic-1", {
        intent: "correctTitleSourceLocale",
        expectedRevisionId: "title-r1",
        sourceLocale: "ru",
        actorId: "forged",
        authorId: "forged",
        role: "admin",
        scope: "any",
      }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(ownWriter, true, ["forum.sourceLocale.correctOwn"]),
    });
    expect(ownWriter.correctTopicTitleSourceLocale).toHaveBeenCalledWith({
      topicId: "topic-1",
      expectedRevisionId: "title-r1",
      sourceLocale: "ru",
      actorId: "session-user",
      scope: "own",
    });
    if (!(ownResponse instanceof Response)) throw new Error("expected correction redirect");
    expect(ownResponse.headers.get("Location")).toBe("/en/topics/topic-1");

    const anyWriter = writer();
    const anyResponse = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "correctPostSourceLocale",
        postId: "post-2",
        expectedRevisionId: "post-r1",
        sourceLocale: "fr",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: context(anyWriter, true, ["forum.sourceLocale.correctOwn", "forum.sourceLocale.correctAny"]),
    });
    expect(anyWriter.correctPostBodySourceLocale).toHaveBeenCalledWith({
      topicId: "topic-1",
      postId: "post-2",
      expectedRevisionId: "post-r1",
      sourceLocale: "fr",
      actorId: "session-user",
      scope: "any",
    });
    if (!(anyResponse instanceof Response)) throw new Error("expected correction redirect");
    expect(anyResponse.headers.get("Location")).toBe("/he/topics/topic-1?post=post-2#post-post-2");
  });

  it("rejects unauthorized/guest/cross-origin source-locale corrections before writing", async () => {
    const denied = writer();
    const deniedResponse = await topicAction({
      request: request("/en/topics/topic-1", {
        intent: "correctTitleSourceLocale",
        expectedRevisionId: "title-r1",
        sourceLocale: "ru",
      }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(denied, true, ["forum.reply.create"]),
    });
    expect(deniedResponse).toMatchObject({ data: { error: "forbidden", operation: "sourceLocaleCorrection" }, init: { status: 403 } });
    expect(denied.correctTopicTitleSourceLocale).not.toHaveBeenCalled();

    const guest = writer();
    const guestRequest = request("/en/topics/topic-1", {
      intent: "correctTitleSourceLocale",
      expectedRevisionId: "title-r1",
      sourceLocale: "ru",
    });
    const guestFormData = vi.spyOn(guestRequest, "formData");
    const guestResponse = await topicAction({
      request: guestRequest,
      params: { locale: "en", topicId: "topic-1" },
      context: context(guest, false),
    });
    expect(guestResponse).toMatchObject({ data: { error: "unauthenticated" }, init: { status: 401 } });
    expect(guestFormData).not.toHaveBeenCalled();
    expect((guestResponse as { data: object }).data).not.toHaveProperty("operation");
    expect(guest.correctTopicTitleSourceLocale).not.toHaveBeenCalled();

    const crossOrigin = writer();
    const crossOriginRequest = request("/en/topics/topic-1", {
      intent: "correctTitleSourceLocale",
      expectedRevisionId: "title-r1",
      sourceLocale: "ru",
    }, "https://evil.example");
    const crossOriginFormData = vi.spyOn(crossOriginRequest, "formData");
    const crossOriginResponse = await topicAction({
      request: crossOriginRequest,
      params: { locale: "en", topicId: "topic-1" },
      context: context(crossOrigin),
    });
    expect(crossOriginResponse).toMatchObject({ data: { error: "origin" }, init: { status: 403 } });
    expect(crossOriginFormData).not.toHaveBeenCalled();
    expect((crossOriginResponse as { data: object }).data).not.toHaveProperty("operation");
    expect(crossOrigin.correctTopicTitleSourceLocale).not.toHaveBeenCalled();
  });

  it.each([
    new TypeError("unexpected writer bug"),
    Object.assign(new Error("missing column"), { code: "42703" }),
  ])("propagates unexpected ordinary mutation failures", async (failure) => {
    const writes = writer();
    writes.createTopic.mockRejectedValueOnce(failure);
    await expect(sectionAction({
      request: request("/en/sections/section-1", { title: "A title", body: "A body" }),
      params: { locale: "en", sectionId: "section-1" }, context: context(writes),
    })).rejects.toBe(failure);
  });

  it("maps only classified correction storage outages and propagates unexpected writer failures", async () => {
    const unavailable = writer();
    unavailable.correctTopicTitleSourceLocale.mockRejectedValueOnce(new ForumStorageUnavailableError());
    const unavailableResponse = await topicAction({
      request: request("/en/topics/topic-1", {
        intent: "correctTitleSourceLocale",
        expectedRevisionId: "title-r1",
        sourceLocale: "ru",
      }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(unavailable, true, ["forum.sourceLocale.correctOwn"]),
    });
    expect(unavailableResponse).toMatchObject({
      data: { error: "unavailable", operation: "sourceLocaleCorrection" },
      init: { status: 503 },
    });

    const unexpected = writer();
    const failure = new Error("unexpected correction bug");
    unexpected.correctTopicTitleSourceLocale.mockRejectedValueOnce(failure);
    await expect(topicAction({
      request: request("/en/topics/topic-1", {
        intent: "correctTitleSourceLocale",
        expectedRevisionId: "title-r1",
        sourceLocale: "ru",
      }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(unexpected, true, ["forum.sourceLocale.correctOwn"]),
    })).rejects.toBe(failure);
  });

  it("maps only classified authorization outages to controlled 503 responses", async () => {
    const topicWriter = writer();
    const topicUnavailable = await sectionAction({
      request: request("/en/sections/typescript", { title: "Unavailable", body: "Unavailable" }),
      params: { locale: "en", sectionId: "typescript" },
      context: context(topicWriter, true, allForumPermissions, new AuthorizationUnavailableError()),
    });
    expect(topicUnavailable).toMatchObject({ data: { error: "unavailable" }, init: { status: 503 } });
    expect(topicWriter.createTopic).not.toHaveBeenCalled();

    const unexpectedTopic = writer();
    const unexpected = new Error("unexpected authorization bug");
    await expect(sectionAction({
      request: request("/en/sections/typescript", { title: "Unexpected", body: "Unexpected" }),
      params: { locale: "en", sectionId: "typescript" },
      context: context(unexpectedTopic, true, allForumPermissions, unexpected),
    })).rejects.toBe(unexpected);
    expect(unexpectedTopic.createTopic).not.toHaveBeenCalled();

    const solutionWriter = writer();
    const solutionUnavailable = await topicAction({
      request: request("/en/topics/topic-1", { intent: "markSolved" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(solutionWriter, true, allForumPermissions, new AuthorizationUnavailableError()),
    });
    expect(solutionUnavailable).toMatchObject({ data: { error: "unavailable" }, init: { status: 503 } });
    expect(solutionWriter.markTopicSolved).not.toHaveBeenCalled();

    const unexpectedSolution = writer();
    const solutionBug = new Error("unexpected solution authorization bug");
    await expect(topicAction({
      request: request("/en/topics/topic-1", { intent: "markSolved" }),
      params: { locale: "en", topicId: "topic-1" },
      context: context(unexpectedSolution, true, allForumPermissions, solutionBug),
    })).rejects.toBe(solutionBug);
    expect(unexpectedSolution.markTopicSolved).not.toHaveBeenCalled();
  });


  it("guards generation requests before form parsing for guests and cross-origin callers", async () => {
    const guestRequest = request("/he/topics/topic-1", {
      intent: "generateTopicTitleTranslation",
    });
    const guestForm = vi.spyOn(guestRequest, "formData");
    const guestResponse = await topicAction({
      request: guestRequest,
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        authenticated: false,
        topic: generationTopic,
      }),
    });
    expect(guestResponse).toMatchObject({ init: { status: 401 } });
    expect(guestForm).not.toHaveBeenCalled();

    const crossOriginRequest = request(
      "/he/topics/topic-1",
      { intent: "generateTopicTitleTranslation" },
      "https://evil.example",
    );
    const crossOriginForm = vi.spyOn(crossOriginRequest, "formData");
    const crossOriginResponse = await topicAction({
      request: crossOriginRequest,
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ topic: generationTopic }),
    });
    expect(crossOriginResponse).toMatchObject({ init: { status: 403 } });
    expect(crossOriginForm).not.toHaveBeenCalled();
  });

  it("requires translation permission before generation capability work", async () => {
    const capability = generationCapability();
    const response = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability,
        permissions: ["forum.reply.create"],
        topic: generationTopic,
      }),
    });
    expect(response).toMatchObject({ init: { status: 403 } });
    expect(capability.generateTopicTitle).not.toHaveBeenCalled();
  });

  it("derives title actor, revision and target from server state and ignores forged generation fields", async () => {
    const capability = generationCapability();
    const response = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
        locale: "fr",
        targetLocale: "fr",
        sourceLocale: "fr",
        actorId: "attacker",
        revisionId: "forged-revision",
        originalContent: "forged content",
        cost: "999",
        provider: "forged-provider",
        allowance: "admitted",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability,
        locale: "he",
        topic: generationTopic,
      }),
    });
    expect(response).toMatchObject({
      data: { operation: "contentGeneration", outcome: "queued" },
      init: { status: 202 },
    });
    expect(capability.generateTopicTitle).toHaveBeenCalledWith({
      actorId: "session-user",
      revision: {
        contentType: "topic-title",
        contentId: "topic-1",
        revisionId: "title-r1",
        originalContent: "Authoritative title",
        sourceLocale: "en",
      },
      targetLocale: "he",
    });
  });

  it("generates only a post belonging to the current route topic", async () => {
    const capability = generationCapability();
    const contextValue = generationContext({ capability, topic: generationTopic });

    const missing = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generatePostBodyTranslation",
        postId: "other-topic-post",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: contextValue,
    });
    expect(missing).toMatchObject({
      data: { operation: "contentGeneration", outcome: "not-found" },
      init: { status: 404 },
    });
    expect(capability.generateAutomaticPostBody).not.toHaveBeenCalled();

    const accepted = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generatePostBodyTranslation",
        postId: "post-1",
        revisionId: "forged",
        sourceLocale: "fr",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ capability, topic: generationTopic }),
    });
    expect(accepted).toMatchObject({ init: { status: 202 } });
    expect(capability.generateAutomaticPostBody).toHaveBeenCalledWith({
      actorId: "session-user",
      revision: {
        contentType: "post-body",
        contentId: "post-1",
        revisionId: "post-r1",
        originalContent: "Authoritative post body",
        sourceLocale: "en",
      },
      targetLocale: "he",
    });
  });

  it("routes explicit post generation through the same authoritative server unit", async () => {
    const capability = generationCapability();
    const response = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateExplicitPostBodyTranslation",
        postId: "post-1",
        actorId: "forged",
        targetLocale: "fr",
        revisionId: "forged",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ capability, topic: generationTopic }),
    });

    expect(response).toMatchObject({ init: { status: 202 } });
    expect(capability.generateExplicitPostBody).toHaveBeenCalledWith({
      actorId: "session-user",
      revision: {
        contentType: "post-body",
        contentId: "post-1",
        revisionId: "post-r1",
        originalContent: "Authoritative post body",
        sourceLocale: "en",
      },
      targetLocale: "he",
    });
    expect(capability.generateAutomaticPostBody).not.toHaveBeenCalled();
  });

  it.each([
    ["generatePostBodyTranslation", "", "und", "no-op"],
    ["generateExplicitPostBodyTranslation", "", "und", "no-op"],
    ["generatePostBodyTranslation", "  \n\t  ", "und", "no-op"],
    ["generateExplicitPostBodyTranslation", "```ts\nconst x = 1;\n```", "und", "no-op"],
    ["generatePostBodyTranslation", "Обычный текст сообщения", "ru", "queued"],
    ["generateExplicitPostBodyTranslation", "Обычный текст сообщения", "ru", "queued"],
  ])("routes %s with body %j through real planner as %s", async (intent, body, sourceLocale, expectedOutcome) => {
    const topic = {
      ...generationTopic,
      posts: [{
        ...generationTopic.posts[0]!,
        body: { ...generationTopic.posts[0]!.body, originalContent: body, sourceLocale },
      }],
    };
    const authoritative = {
      contentType: "post-body" as const,
      contentId: "post-1",
      revisionId: "post-r1",
      originalContent: body,
      sourceLocale,
    };
    const readCurrentRevision = vi.fn(async () => authoritative);
    const upsertPending = vi.fn(async () => ({
      outcome: "task" as const,
      created: true,
      task: { id: "translation-task-1" },
    }));
    const enqueuer = { enqueue: vi.fn(async () => {}) };
    const detector = { detect: vi.fn(async () => {
      throw new Error("detector should not run for blank or known-source revision");
    }) };
    const sourceLocaleResolver = new ContentSourceLocaleResolver(
      detector,
      new ThresholdContentSourceLocalePolicy(0.8, () => true),
    );
    const sourcePlan = vi.spyOn(sourceLocaleResolver, "plan");
    const planner = new ContentPostBodyTranslationPlanner({
      localeRegistry,
      sourceLocaleResolver,
      contentTranslations: new ContentTranslationService({
        read: vi.fn(async () => undefined),
      } as never),
      providerCapability: { supports: vi.fn(() => true) },
      tasks: { readCurrentRevision, upsertPending } as never,
      enqueuer,
      generationPolicyVersion: "content-v1",
    });
    const budgetPolicy = {
      cost: 1,
      windowSeconds: 60,
      global: { name: "body-global", version: "v1", limit: 100 },
      requester: { name: "body-requester", version: "v1", limit: 20 },
    };
    const capability = new DefaultContentGenerationActionCapability({
      admission: { assertAllowed: vi.fn(async () => {}) },
      pseudonymizer: { pseudonymize: vi.fn(async () => ({
        actorKind: "authenticated" as const,
        keyVersion: "v1",
        subjectKey: "S".repeat(43),
      })) } as never,
      titlePolicy: budgetPolicy,
      postBodyPolicy: budgetPolicy,
      titlePlanner: { planAndDispatch: vi.fn() } as never,
      postBodyPlanner: planner,
    });
    const response = await topicAction({
      request: request("/he/topics/topic-1", { intent, postId: "post-1" }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ capability, topic }),
    });
    expect(response).toMatchObject({
      data: expectedOutcome === "queued"
        ? { operation: "contentGeneration", outcome: "queued" }
        : { operation: "contentGeneration", outcome: "no-op", reason: "no-translatable-content" },
      init: { status: expectedOutcome === "queued" ? 202 : 200 },
    });
    expect(readCurrentRevision).toHaveBeenCalledWith("post-1");
    if (expectedOutcome === "no-op") {
      expect(sourcePlan).not.toHaveBeenCalled();
      expect(upsertPending).not.toHaveBeenCalled();
      expect(enqueuer.enqueue).not.toHaveBeenCalled();
    } else {
      expect(sourcePlan).toHaveBeenCalledTimes(1);
      expect(upsertPending).toHaveBeenCalledTimes(1);
      expect(enqueuer.enqueue).toHaveBeenCalledWith({ translationTaskId: "translation-task-1" });
    }
    expect(detector.detect).not.toHaveBeenCalled();
  });

  it.each([
    ["generateTopicTitleTranslation", undefined, "generateTopicTitle"],
    ["generatePostBodyTranslation", "post-1", "generateAutomaticPostBody"],
    ["generateExplicitPostBodyTranslation", "post-1", "generateExplicitPostBody"],
  ] as const)("denies new %s plans before budget, planner or provider calls", async (intent, postId, method) => {
    const capability = generationCapability();
    const admission = { assertAllowed: vi.fn(async () => {
      throw new UserMeasureRestrictedError("translations.generate");
    }) };
    const contextValue = generationContext({ capability, topic: generationTopic, admission });
    const response = await topicAction({
      request: request("/he/topics/topic-1", {
        intent,
        ...(postId ? { postId } : {}),
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: contextValue,
    });
    expect(response).toMatchObject({
      data: { operation: "contentGeneration", outcome: "forbidden" },
      init: { status: 403, headers: { "Cache-Control": "private, no-store" } },
    });
    expect(JSON.stringify(response)).not.toContain("translations.generate");
    expect(admission.assertAllowed).toHaveBeenCalledExactlyOnceWith("session-user");
    expect(capability[method]).not.toHaveBeenCalled();
  });

  it("fails closed for missing or unavailable admission without changing disabled runtime", async () => {
    const capability = generationCapability();
    const missing = await topicAction({
      request: request("/he/topics/topic-1", { intent: "generateTopicTitleTranslation" }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ capability, topic: generationTopic, admission: null }),
    });
    expect(missing).toMatchObject({
      data: { operation: "contentGeneration", outcome: "unavailable" },
      init: { status: 503 },
    });
    expect(capability.generateTopicTitle).not.toHaveBeenCalled();

    const outage = { assertAllowed: vi.fn(async () => {
      throw new ContentGenerationPlanningUnavailableError();
    }) };
    const unavailable = await topicAction({
      request: request("/he/topics/topic-1", { intent: "generateTopicTitleTranslation" }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({ capability, topic: generationTopic, admission: outage }),
    });
    expect(unavailable).toMatchObject({ init: { status: 503 } });
    expect(capability.generateTopicTitle).not.toHaveBeenCalled();

    const disabledAdmission = { assertAllowed: vi.fn(async () => {
      throw new Error("disabled generation guard must not execute");
    }) };
    const disabled = await topicAction({
      request: request("/he/topics/topic-1", { intent: "generateTopicTitleTranslation" }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        runtime: { enabled: false },
        topic: generationTopic,
        admission: disabledAdmission,
      }),
    });
    expect(disabled).toMatchObject({
      data: { operation: "contentGeneration", outcome: "unavailable" },
      init: { status: 503 },
    });
    expect(disabledAdmission.assertAllowed).not.toHaveBeenCalled();
  });

  it("fails closed when generation is disabled and maps bounded planner outcomes", async () => {
    const disabled = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        runtime: { enabled: false },
        topic: generationTopic,
      }),
    });
    expect(disabled).toMatchObject({
      data: { operation: "contentGeneration", outcome: "unavailable" },
      init: { status: 503 },
    });

    const budget = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability: generationCapability({
          outcome: "budget-denied",
          retryAfterSeconds: 11,
        }),
        topic: generationTopic,
      }),
    });
    expect(budget).toMatchObject({
      data: {
        operation: "contentGeneration",
        outcome: "no-op",
        reason: "request-budget-denied",
        retryAfterSeconds: 11,
      },
      init: { status: 429 },
    });
    if (!budget || budget instanceof Response) throw new Error("expected generation action data");
    expect(new Headers(budget.init?.headers).get("Retry-After")).toBe("11");

    const explicit = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generatePostBodyTranslation",
        postId: "post-1",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability: generationCapability({ outcome: "explicit-required" }),
        topic: generationTopic,
      }),
    });
    expect(explicit).toMatchObject({
      data: { operation: "contentGeneration", outcome: "explicit-required" },
      init: { status: 200 },
    });
  });

  it("maps classified failures from the real Hyperdrive forum reader to generation 503", async () => {
    const readerClient = {
      connect: vi.fn(async () => undefined),
      query: vi.fn(async () => { throw new Error("Query read timeout"); }),
      end: vi.fn(async () => undefined),
    } as unknown as Client;
    const contextValue = generationContext({ topic: generationTopic });
    contextValue.set(
      forumReaderContext,
      createHyperdriveForumReader(
        "postgresql://example.invalid/db",
        () => readerClient,
      ),
    );

    const response = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: contextValue,
    });

    expect(response).toMatchObject({
      data: { operation: "contentGeneration", outcome: "unavailable" },
      init: { status: 503 },
    });
  });

  it("propagates unexpected failures from the real Hyperdrive forum reader", async () => {
    const failure = new TypeError("unexpected reader configuration bug");
    const readerClient = {
      connect: vi.fn(async () => { throw failure; }),
      query: vi.fn(),
      end: vi.fn(async () => undefined),
    } as unknown as Client;
    const contextValue = generationContext({ topic: generationTopic });
    contextValue.set(
      forumReaderContext,
      createHyperdriveForumReader(
        "postgresql://example.invalid/db",
        () => readerClient,
      ),
    );

    await expect(topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: contextValue,
    })).rejects.toBe(failure);
  });

  it("maps classified generation availability to 503 and propagates unexpected errors", async () => {
    const unavailableCapability = generationCapability();
    unavailableCapability.generateTopicTitle.mockRejectedValueOnce(
      new ContentGenerationPlanningUnavailableError(),
    );
    const unavailable = await topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability: unavailableCapability,
        topic: generationTopic,
      }),
    });
    expect(unavailable).toMatchObject({ init: { status: 503 } });

    const failure = new Error("unexpected generation failure");
    const brokenCapability = generationCapability();
    brokenCapability.generateTopicTitle.mockRejectedValueOnce(failure);
    await expect(topicAction({
      request: request("/he/topics/topic-1", {
        intent: "generateTopicTitleTranslation",
      }),
      params: { locale: "he", topicId: "topic-1" },
      context: generationContext({
        capability: brokenCapability,
        topic: generationTopic,
      }),
    })).rejects.toBe(failure);
  });

});

describe("explicit operation scope is validated independently of capability priority", () => {
  it.each(["markSolved", "selectBestAnswer"])("keeps explicit own semantics for %s with both capabilities", async intent => {
    const writer = {markTopicSolved:vi.fn(async()=>{}),selectBestAnswer:vi.fn(async()=>({topicAuthorId:session.user.id,isSolved:false}))} as unknown as ForumWriter;
    await topicAction({request:request('/en/topics/t',{intent,postId:'p',operationScope:'own'}),params:{locale:'en',topicId:'t'},context:context(writer)});
    expect(intent==='markSolved'?writer.markTopicSolved:writer.selectBestAnswer).toHaveBeenCalledWith(expect.objectContaining({scope:'own',actorId:session.user.id}));
  });
  it("rejects explicit any without the permission and rejects malformed markers before writes", async () => {
    const writer={markTopicSolved:vi.fn(async()=>{})} as unknown as ForumWriter;
    for(const [scope,code] of [['any',403],['bogus',400]] as const){
      const response=await topicAction({request:request('/en/topics/t',{intent:'markSolved',operationScope:scope}),params:{locale:'en',topicId:'t'},context:context(writer,true,['forum.solution.manageOwn'])});
      expect(response).toMatchObject({init:{status:code}});
    }
    expect(writer.markTopicSolved).not.toHaveBeenCalled();
  });
  it.each(['correctTitleSourceLocale','correctPostSourceLocale'])("retains own scope for %s after Any has been granted",async intent=>{
    const writer={correctTopicTitleSourceLocale:vi.fn(async()=>{}),correctPostBodySourceLocale:vi.fn(async()=>{})} as unknown as ForumWriter;
    await topicAction({request:request('/en/topics/t',{intent,operationScope:'own',expectedRevisionId:'r',sourceLocale:'he',postId:'p'}),params:{locale:'en',topicId:'t'},context:context(writer)});
    expect(intent==='correctTitleSourceLocale'?writer.correctTopicTitleSourceLocale:writer.correctPostBodySourceLocale).toHaveBeenCalledWith(expect.objectContaining({scope:'own',actorId:session.user.id}));
  });
});

describe("explicit own admission requires Own independently of Any",()=>{
  it.each(['markSolved','selectBestAnswer','correctTitleSourceLocale','correctPostSourceLocale'])("denies Any-only own %s before a write",async intent=>{
    const writer={markTopicSolved:vi.fn(),selectBestAnswer:vi.fn(),correctTopicTitleSourceLocale:vi.fn(),correctPostBodySourceLocale:vi.fn()} as unknown as ForumWriter;
    const response=await topicAction({request:request('/en/topics/t',{intent,operationScope:'own',postId:'p',expectedRevisionId:'r',sourceLocale:'he'}),params:{locale:'en',topicId:'t'},context:context(writer,true,['forum.solution.manageAny','forum.sourceLocale.correctAny'])});
    expect(response).toMatchObject({init:{status:403}});
    for(const method of [writer.markTopicSolved,writer.selectBestAnswer,writer.correctTopicTitleSourceLocale,writer.correctPostBodySourceLocale])expect(method).not.toHaveBeenCalled();
  });
  it("does not redirect an Any-only author into own confirmation",async()=>{
    const writer={selectBestAnswer:vi.fn(async()=>({topicAuthorId:session.user.id,isSolved:false}))} as unknown as ForumWriter;
    const response=await topicAction({request:request('/en/topics/t',{intent:'selectBestAnswer',operationScope:'any',postId:'p'}),params:{locale:'en',topicId:'t'},context:context(writer,true,['forum.solution.manageAny'])});
    expect((response as Response).headers.get('Location')).toBe('/en/topics/t?post=p#post-p');
    expect(writer.selectBestAnswer).toHaveBeenCalledWith(expect.objectContaining({scope:'any'}));
  });
});
