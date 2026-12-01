import { describe, expect, it } from "vitest";
import { forumReaderForRequest, forumWriterContext } from "../../forum/request-context";
import { sectionAction, topicAction, helpSolutionsCategoryAction } from "../../forum/actions.server";
import { action as upload } from "../../routes/attachment-upload";
import { loader as download } from "../../routes/attachment-download";
import { action as notificationAction } from "../../routes/notifications";
import { forumAttachmentStoreContext } from "../../forum/attachment-request-context";
import { action as profileAction } from "../../routes/profile";
import { action as presenceAction } from "../../routes/presence";
import { action as privacyAction } from "../../routes/settings-privacy";
import { action as authAction } from "../../routes/auth-api";
import { AccountMissingError } from "../../../db/account-state-errors";
import { createP2RawBaseline, type PreviewActor } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";

const origin = "https://vico.test";
const sectionId = "sample-section";
const operation = "11111111-1111-4111-8111-111111111111";
const asset = "22222222-2222-4222-8222-222222222222";
const editOperation = "33333333-3333-4333-8333-333333333333";
function setup(actor: PreviewActor = "member") {
  const base = createP2RawBaseline(new Date("2026-11-24T10:00:00Z"));
  const flow = createP2AuthSessionFlow(base, actor);
  const context = async (request = new Request(origin + "/en")) => (await flow.createRequestContext(request)).context;
  const reader = async () => forumReaderForRequest(await context());
  const form = (path: string, fields: Record<string, string>, from = origin) =>
    new Request(origin + path, { method: "POST", headers: { Origin: from }, body: new URLSearchParams(fields) });
  async function topic(id: string, fields: Record<string, string>) {
    const request = form("/en/topics/" + id, fields);
    return topicAction({ request, context: await context(request), params: { locale: "en", topicId: id } });
  }
  async function section(fields: Record<string, string>) {
    const request = form("/en/sections/" + sectionId, fields);
    return sectionAction({ request, context: await context(request), params: { locale: "en", sectionId } });
  }
  async function help(fields: Record<string, string>) {
    const request = form("/en/categories/help-solutions", fields);
    return helpSolutionsCategoryAction({ request, context: await context(request), params: { locale: "en", categoryId: "help-solutions" } });
  }
  async function auth(path: string, body: object = {}) {
    const request = new Request(origin + "/api/auth/" + path, { method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return authAction({ request, context: await context(request) });
  }
  async function switchTo(id: string) {
    const user = base.users.find(row => row.identity.id === id)!;
    expect((await auth("sign-out")).status).toBe(200);
    expect((await auth("sign-in/email", { email: user.identity.email, password: user.credentialPassword })).status).toBe(200);
  }
  return { base, flow, context, reader, form, topic, section, help, auth, switchTo };
}
function location(result: unknown) {
  expect(result).toBeInstanceOf(Response);
  if (!(result instanceof Response)) throw new Error("expected redirect");
  expect(result.status).toBe(302);
  return result.headers.get("Location")!;
}
function targetId(result: unknown) { return new URL(location(result), origin).pathname.split("/").at(-1)!; }

describe("P2 original forum actions over one controller-local state", () => {
  it("publishes uploaded bytes with the original section action, edits the same post and isolates reset", async () => {
    const f = setup();
    const actor = f.base.actorIds.member;
    const before = JSON.stringify(f.base);
    const contextKey = "section:" + sectionId + ":new";
    const body = "preview attachment";
    const request = new Request(origin + "/api/attachments", { method: "POST", headers: {
      Origin: origin, "Content-Type": "text/plain", "X-Vico-Editor-Context": encodeURIComponent(contextKey),
      "X-Vico-Operation-Id": operation, "X-Vico-Attachment-Id": asset,
      "X-Vico-Attachment-Name": "notes.txt", "X-Vico-Attachment-Size": String(new TextEncoder().encode(body).length),
    }, body });
    expect((await upload({ request, context: await f.context(request) })).status).toBe(201);
    const fields = { title: "Preview publication", body: "", tags: "unique-preview-tag", editorActorId: actor,
      editorOperationId: operation, editorAttachmentIds: JSON.stringify([asset]) };
    const topicId = targetId(await f.section(fields));
    expect(targetId(await f.section(fields))).toBe(topicId);
    const page = (await (await f.reader()).readTopicPage(topicId))!;
    const post = page.posts[0]!;
    if (post.kind === "hidden") throw new Error("published post unexpectedly hidden");
    expect(page.authorId).toBe(actor);
    expect((await (await f.reader()).readCategory("sample-category"))?.sections.find(row => row.id === sectionId)?.topicCount).toBe(2);
    expect((await (await f.reader()).readAdminOverviewCounts()).topics).toBe(f.base.topics.length + 1);
    expect((await (await f.reader()).readUnanswered()).map(row => row.id)).toContain(topicId);
    expect((await (await f.reader()).search("Preview publication")).map(row => row.id)).toContain(topicId);
    expect(post.attachments).toEqual([{ id: asset, fileName: "notes.txt", byteSize: body.length, detectedType: "text" }]);
    const file = async () => {
      const req = new Request(origin + "/api/attachments/file/" + asset + "?post=" + post.id + "&view=text");
      return download({ request: req, context: await f.context(req), params: { attachmentId: asset } });
    };
    expect(await (await file()).text()).toBe(body);
    expect((await (await f.reader()).readTag("unique-preview-tag"))?.topics.map(row => row.id)).toContain(topicId);
    const edit = { intent: "editPost", postId: post.id, expectedRevisionId: post.body.id, body: "edited preview",
      editorActorId: actor, editorOperationId: editOperation, editorAttachmentIds: "[]", editorRetainedAttachmentIds: "[]" };
    location(await f.topic(topicId, edit));
    location(await f.topic(topicId, edit));
    const changed = (await (await f.reader()).readTopicPage(topicId))!.posts[0]!;
    if (changed.kind === "hidden") throw new Error("edited post unexpectedly hidden");
    expect(changed.body.originalContent).toBe("edited preview");
    expect(changed.attachments).toEqual([]);
    expect((await file()).status).toBe(404);
    expect((await (await f.reader()).readPostHistory(post.id, topicId)).length).toBe(2);
    expect(JSON.stringify(f.base)).toBe(before);
    const reset = createP2AuthSessionFlow(f.base, "member");
    expect(await forumReaderForRequest((await reset.createRequestContext(new Request(origin))).context).readTopicPage(topicId)).toBeUndefined();
  });

  it("connects publication and revision notifications, with reply precedence, no replay duplicates and consumed Mute/Block pairs", async () => {
    const f = setup(), {member, moderator, owner, admin} = f.base.actorIds;
    const topicId = f.base.topics[0]!.id;
    const root = f.base.posts.find(row => row.topicId === topicId)!;
    const baselineBefore = JSON.stringify(f.base);
    const mention = (id: string) => "[Mention](/en/users/" + encodeURIComponent(id) + ")";
    const notices = async (recipient: string, postId: string) =>
      (await (await f.reader()).readNotifications(recipient, 0)).items.filter(row => row.postId === postId);
    const switchTo = (id: string) => f.switchTo(id);
    const toggleMute = async (muted: boolean) => {
      expect(await f.topic(topicId, { intent: "setTopicMute", editorActorId: member, muted: String(muted) }))
        .toMatchObject({ data: { ok: true } });
    };
    const toggleBlock = async (blocked: boolean) => {
      const request = f.form("/en/users/" + moderator, {
        intent: "setUserBlock", editorActorId: member, blocked: String(blocked),
      });
      expect(await profileAction({ request, context: await f.context(request), params: { locale: "en", userId: moderator } }))
        .toMatchObject({ data: { ok: true } });
    };
    const postId = (response: unknown) => decodeURIComponent(new URL(location(response), origin).hash.slice("#post-".length));
    async function reply(body: string) {
      const fields = { intent: "reply", body, parentPostId: root.id, editorActorId: moderator,
        editorOperationId: crypto.randomUUID(), editorAttachmentIds: "[]" };
      const id = postId(await f.topic(topicId, fields));
      expect(postId(await f.topic(topicId, fields))).toBe(id);
      return id;
    }
    async function edit(id: string, body: string) {
      const current = (await (await f.reader()).readTopicPage(topicId))!.posts.find(row => row.id === id)!;
      if (current.kind === "hidden") throw new Error("Unexpected hidden reply");
      const fields = { intent: "editPost", postId: id, expectedRevisionId: current.body.id, body,
        editorActorId: moderator, editorOperationId: crypto.randomUUID(), editorAttachmentIds: "[]", editorRetainedAttachmentIds: "[]" };
      expect(postId(await f.topic(topicId, fields))).toBe(id);
      expect(postId(await f.topic(topicId, fields))).toBe(id);
    }
    const created = targetId(await f.section({ title: "Notify from a new topic", body: mention(moderator),
      editorActorId: member }));
    const initial = (await (await f.reader()).readTopicPage(created))!.posts[0]!;
    expect(await notices(moderator, initial.id)).toEqual([expect.objectContaining({ kind: "mention", readAt: null })]);

    await switchTo(moderator);
    const body = [mention(member), mention(owner), mention(member), mention(moderator),
      "> " + mention(admin), "    " + mention(admin)].join("\n\n");
    const first = await reply(body);
    expect(await notices(root.authorId, first)).toEqual([expect.objectContaining({ kind: "reply" })]);
    expect(await notices(member, first)).toEqual([expect.objectContaining({ kind: "reply", readAt: null })]);
    expect(await notices(owner, first)).toEqual([expect.objectContaining({ kind: "mention" })]);
    expect(await notices(admin, first)).toEqual([]);
    expect(await notices(moderator, first)).toEqual([]);
    await edit(first, mention(admin));
    await edit(first, mention(owner) + " " + mention(admin));
    expect(await notices(owner, first)).toHaveLength(1);
    expect(await notices(admin, first)).toEqual([expect.objectContaining({ kind: "mention" })]);
    const notice = (await notices(member, first))[0]!;
    const foreign = f.form("/en/notifications", { intent: "open", notificationId: notice.id });
    expect(await notificationAction({ request: foreign, context: await f.context(foreign), params: { locale: "en" } }))
      .toMatchObject({ init: { status: 404 } });

    await switchTo(member);
    const beforeOpen = await (await f.reader()).countUnreadNotifications(member);
    const request = f.form("/en/notifications", { intent: "open", notificationId: notice.id });
    expect(location(await notificationAction({ request, context: await f.context(request), params: { locale: "en" } })))
      .toBe("/en/topics/" + topicId + "#post-" + first);
    expect(await (await f.reader()).countUnreadNotifications(member)).toBe(beforeOpen - 1);
    expect((await notices(member, first))[0]?.readAt).not.toBeNull();
    await toggleMute(true);
    await switchTo(moderator);
    const muted = await reply(mention(member));
    expect(await notices(member, muted)).toEqual([]);
    await switchTo(member);
    await toggleMute(false);
    await toggleBlock(true);
    await switchTo(moderator);
    const blocked = await reply(mention(member));
    expect(await notices(member, blocked)).toEqual([]);
    await switchTo(member);
    await toggleBlock(false);
    await switchTo(moderator);
    await edit(muted, "Edited " + mention(member));
    await edit(blocked, "Edited " + mention(member));
    expect(await notices(member, muted)).toEqual([]);
    expect(await notices(member, blocked)).toEqual([]);
    const admitted = await reply(mention(member));
    expect(await notices(member, admitted)).toEqual([expect.objectContaining({ kind: "reply" })]);
    expect(await notices(member, first)).toHaveLength(1);
    expect((await notices(member, first))[0]?.readAt).not.toBeNull();
    expect(JSON.stringify(f.base)).toBe(baselineBefore);
  });

  it("shares personal actions, profile, presence and notifications across requests", async () => {
    const f = setup();
    const actor = f.base.actorIds.member;
    const topicId = f.base.topics[0]!.id;
    for (const [intent, field] of [["setTopicWatch", "watching"], ["setTopicMute", "muted"], ["setTopicBookmark", "bookmarked"]]) {
      expect(await f.topic(topicId, { intent: intent!, [field!]: "true", editorActorId: actor })).toMatchObject({ data: { ok: true } });
    }
    const r = await f.reader();
    expect(await r.readTopicWatch(actor, topicId)).toBe(true);
    expect(await r.readTopicMute(actor, topicId)).toBe(true);
    expect(await r.readTopicBookmark(actor, topicId)).toBe(true);
    const profile = async (id: string, fields: Record<string, string>) => {
      const request = f.form("/en/users/" + id, fields);
      return profileAction({ request, context: await f.context(request), params: { locale: "en", userId: id } });
    };
    location(await profile(actor, { intent: "save-profile", bio: "Preview biography", githubUrl: "", websiteUrl: "" }));
    expect((await (await f.reader()).readProfile(actor))?.bio).toBe("Preview biography");
    expect(await profile(f.base.actorIds.moderator, { intent: "setUserBlock", editorActorId: actor, blocked: "true" })).toMatchObject({ data: { ok: true } });
    expect(await (await f.reader()).readUserBlock(actor, f.base.actorIds.moderator)).toBe(true);
    const privacy = async (showOnline: string) => {
      const request = f.form("/en/settings/privacy", { intent: "save-online-visibility", expectedUserId: actor, showOnline });
      return privacyAction({ request, context: await f.context(request), params: { locale: "en" } });
    };
    await privacy("true");
    const heartbeat = f.form("/api/presence", { intent: "heartbeat", expectedUserId: actor });
    expect((await presenceAction({ request: heartbeat, context: await f.context(heartbeat) })).status).toBe(204);
    expect((await (await f.reader()).readOnlinePresence()).members.map(row => row.id)).toContain(actor);
    await privacy("false");
    expect((await (await f.reader()).readOnlinePresence()).members.map(row => row.id)).not.toContain(actor);
    expect((await r.readTopicBookmarks(actor)).items.map(row => row.id)).toContain(topicId);
    expect((await r.readMutedTopics(actor)).items.map(row => row.id)).toContain(topicId);
    expect((await r.readBlockedUsers(actor)).items.map(row => row.id)).toContain(f.base.actorIds.moderator);
    expect(await r.readTopicBlockedAuthors(actor, "preview-review-topic")).toContain(f.base.actorIds.moderator);
    const firstPost = f.base.posts.find(row => row.topicId === topicId)!;
    expect(await f.topic(topicId, { intent: "markTopicRead", postId: firstPost.id, editorActorId: actor })).toMatchObject({ data: { ok: true } });
    expect((await r.readTopicReadState(actor, topicId))?.state).toBe("read");
    expect((await r.readUnreadForUser(actor)).map(row => row.id)).not.toContain(topicId);
    const notice = (await r.readNotifications(actor, 0)).items.find(row => row.id === "preview-notification-reply")!;
    expect(notice.readAt).toBeNull();
    expect(await r.countUnreadReplyNotifications(actor)).toBe(1);
    const notification = f.form("/en/notifications", { intent: "open", notificationId: notice.id });
    expect(location(await notificationAction({ request: notification, context: await f.context(notification), params: { locale: "en" } }))).toContain("#post-preview-review-reply");
    expect(await r.countUnreadNotifications(actor)).toBe(0);
    expect(await (await f.context()).get(forumWriterContext).markReplyNotificationRead({ userId: actor, notificationId: notice.id })).toEqual({ topicId: "preview-review-topic", postId: "preview-review-reply" });
    expect((await r.readReplyNotifications(actor))[0]?.readAt).not.toBeNull();
    const staleWriter = (await f.context()).get(forumWriterContext);
    expect((await f.auth("sign-out")).status).toBe(200);
    await expect(staleWriter.setTopicWatch({ actorId: actor, topicId, watching: false })).rejects.toBeInstanceOf(AccountMissingError);
    expect(await (await f.reader()).readTopicWatch(actor, topicId)).toBe(true);
  });

  it("uses original Help and moderation actions with shared closure, visibility and revision state", async () => {
    const f = setup();
    const member = f.base.actorIds.member, moderator = f.base.actorIds.moderator;
    const helpId = targetId(await f.help({ intent: "createHelpQuestion", title: "Preview question", body: "How does the preview work?", tags: "preview", editorActorId: member }));
    const page = (await (await f.reader()).readTopicPage(helpId))!;
    expect((await (await f.reader()).readHelpSolutionsMine(member))?.questions.map(row => row.id)).toContain(helpId);
    expect(await f.topic(helpId, { intent: "submitHelpSignal", kind: "needs-details", explanation: "Please explain", editorActorId: member, inlineQuickAction: "1" })).toMatchObject({ data: { ok: true } });
    const visibility = { signalKinds: ["needs-details" as const], appeals: false };
    const pending = await (await f.reader()).readHelpAttentionCases("needs-details", visibility);
    const signal = pending.cases.find(row => row.topicId === helpId)!;
    expect(signal).toBeDefined();
    expect((await (await f.reader()).readHelpSignal(signal.id))?.status).toBe("pending");
    await f.switchTo(moderator);
    expect(await f.topic(helpId, { intent: "acceptHelpSignal", signalId: signal.id, editorActorId: moderator, inlineQuickAction: "1" })).toMatchObject({ data: { ok: true } });
    expect((await (await f.reader()).readTopicPage(helpId))?.needsDetails).toBe(true);
    expect((await (await f.reader()).readHelpSignal(signal.id))?.status).toBe("accepted");
    expect(await f.topic(helpId, { intent: "closeTopic", expectedClosureVersion: "0", editorActorId: moderator, inlineQuickAction: "1" })).toMatchObject({ data: { ok: true } });
    expect((await (await f.reader()).readTopicPage(helpId))?.isClosed).toBe(true);
    expect(await f.topic(helpId, { intent: "reply", body: "blocked", editorActorId: moderator })).toMatchObject({ init: { status: 409 } });
    expect(await f.topic(helpId, { intent: "reopenTopic", expectedClosureVersion: "1", editorActorId: moderator, inlineQuickAction: "1" })).toMatchObject({ data: { ok: true } });
    const hide = { intent: "setTopicVisibility", editorActorId: moderator, hidden: "true", expectedVisibilityVersion: "0", expectedRevisionId: page.title.id, reason: "preview moderation" };
    expect(await f.topic(helpId, hide)).toMatchObject({ data: { ok: true } });
    expect(await (await f.reader()).readTopicPage(helpId)).toBeUndefined();
    expect(await (await f.reader()).readTag("preview")).toBeUndefined();
    expect(await f.topic(helpId, { ...hide, hidden: "false", expectedVisibilityVersion: "1" })).toMatchObject({ data: { ok: true } });
    expect((await (await f.reader()).readTopicPage(helpId))?.title.id).toBe(page.title.id);
  });
  it("keeps Help duplicate, appeal, solution and post visibility workflows on the same state", async () => {
    const f = setup("moderator");
    const member = f.base.actorIds.member, moderator = f.base.actorIds.moderator;
    const openId = "preview-help-open", solvedId = "preview-help-solved";
    const r = await f.reader();
    const quick = (intent: string, fields: Record<string, string> = {}, id = openId, actor = moderator) =>
      f.topic(id, { intent, editorActorId: actor, inlineQuickAction: "1", ...fields });
    expect((await r.readHelpSolutionsAll())?.questions).toHaveLength(2);
    expect((await r.readHelpSolutionsOpen())?.questions.map(row => row.id)).toEqual([openId]);
    expect((await r.readHelpSolutionsSolved())?.questions.map(row => row.id)).toEqual([solvedId]);
    expect((await r.readHelpSolutionsActive())?.questions.map(row => row.id)).toContain(solvedId);
    expect((await r.readHelpSolutionsWantToHelp(moderator))?.questions.map(row => row.id)).toContain(openId);
    expect((await r.readHelpSolutionsForMe(moderator))?.questions.map(row => row.id)).toContain(openId);
    expect((await r.searchHelpSolutionsSimilar({ title: "failed request", body: "", tags: ["TypeScript"] })).length).toBeGreaterThan(0);
    expect(await quick("confirmHelpDuplicate", { originalTopicId: solvedId })).toMatchObject({ data: { ok: true } });
    const relationship = (await r.readTopicPage(openId))!.duplicateRelationshipId!;
    expect(relationship).toBeTruthy();
    await f.switchTo(member);
    expect(await quick("appealHelpDuplicate", { expectedRelationshipId: relationship, explanation: "Different case" }, openId, member)).toMatchObject({ data: { ok: true } });
    const appeal = (await r.readPendingHelpDuplicateAppeal(openId))!;
    const visibility = { signalKinds: ["needs-review" as const], appeals: true };
    expect((await r.readHelpAttentionCounts(visibility)).appeals).toBe(1);
    expect((await r.readHelpSolutionsNeedsAttention({}, visibility))?.questions.map(row => row.id)).toContain(openId);
    await f.switchTo(moderator);
    expect(await quick("acceptHelpDuplicateAppeal", { expectedAppealId: appeal.id })).toMatchObject({ data: { ok: true } });
    expect((await r.readTopicPage(openId))?.duplicateOf).toBeNull();
    expect(await quick("confirmHelpDuplicate", { originalTopicId: solvedId })).toMatchObject({ data: { ok: true } });
    expect(await quick("removeHelpDuplicate", { expectedRelationshipId: (await r.readTopicPage(openId))!.duplicateRelationshipId! })).toMatchObject({ data: { ok: true } });
    expect(await quick("pinTopic")).toMatchObject({ data: { ok: true } });
    expect(await r.readTopicPinState(openId)).toBe(true);
    expect(await quick("unpinTopic")).toMatchObject({ data: { ok: true } });
    expect(await r.readTopicPinState(openId)).toBe(false);
    const reply = await f.topic(openId, { intent: "reply", body: "An answer", editorActorId: moderator });
    const replyId = decodeURIComponent(new URL(location(reply), origin).hash.slice("#post-".length));
    await f.switchTo(member);
    expect(await quick("selectBestAnswer", { postId: replyId, operationScope: "own" }, openId, member)).toMatchObject({ data: { ok: true } });
    expect(await quick("markSolved", { operationScope: "own" }, openId, member)).toMatchObject({ data: { ok: true } });
    expect((await r.readTopicPage(openId))?.bestAnswerPostId).toBe(replyId);
    await f.switchTo(moderator);
    expect(await quick("markSolutionNeedsReview", { expectedBestAnswerPostId: replyId })).toMatchObject({ data: { ok: true } });
    expect((await r.readHelpAttentionCounts(visibility))["needs-review"]).toBe(1);
    expect(await quick("clearSolutionModeration", { expectedBestAnswerPostId: replyId })).toMatchObject({ data: { ok: true } });
    const post = (await r.readTopicPage(openId))!.posts.find(row => row.id === replyId)!;
    if (post.kind === "hidden") throw new Error("unexpected hidden reply");
    const hide = { intent: "setPostVisibility", editorActorId: moderator, postId: replyId,
      hidden: "true", expectedVisibilityVersion: "0", expectedRevisionId: post.body.id, reason: "preview hide" };
    expect(await f.topic(openId, hide)).toMatchObject({ data: { ok: true } });
    expect((await r.readTopicPage(openId))?.posts.find(row => row.id === replyId)?.kind).toBe("hidden");
    expect(await r.readPostLocation(replyId)).toBeUndefined();
    expect(await f.topic(openId, { ...hide, hidden: "false", expectedVisibilityVersion: "1" })).toMatchObject({ data: { ok: true } });
    expect(await r.readPostLocation(replyId)).toEqual({ topicId: openId, authorId: moderator });
  });

  it("preserves title/body revision ownership, correction history and a withdrawn Help signal", async () => {
    const f = setup(), actor = f.base.actorIds.member;
    const topicId = "preview-help-open";
    const r = await f.reader();
    const page = (await r.readTopicPage(topicId))!;
    const first = page.posts[0]!;
    if (first.kind === "hidden") throw new Error("expected visible post");
    const writer = (await f.context()).get(forumWriterContext);
    const title = await writer.editOwnTopicTitle({ topicId, actorId: actor, expectedRevisionId: page.title.id, title: "Changed title" });
    await writer.correctTopicTitleSourceLocale({ topicId, actorId: actor, expectedRevisionId: title.id, sourceLocale: "ru", scope: "own" });
    await writer.correctPostBodySourceLocale({ topicId, postId: first.id, actorId: actor, expectedRevisionId: first.body.id, sourceLocale: "ru", scope: "own" });
    const changed = (await r.readTopicPage(topicId))!;
    expect(changed.title).toMatchObject({ originalContent: "Changed title", sourceLocale: "ru" });
    expect((await r.readPostHistory(first.id, topicId)).map(row => row.sourceLocale)).toEqual(["ru", first.body.sourceLocale]);
    const signal = await writer.createHelpSignal({ topicId, actorId: actor, kind: "needs-details", explanation: "Details please" });
    await writer.withdrawHelpSignal({ signalId: signal.id, actorId: actor, topicId });
    expect((await r.readHelpSignal(signal.id))?.status).toBe("withdrawn");
    await expect(writer.editOwnTopicTitle({ topicId, actorId: f.base.actorIds.moderator, expectedRevisionId: changed.title.id, title: "forged" })).rejects.toBeInstanceOf(AccountMissingError);
    expect((await r.readTopicPage(topicId))?.title).toEqual(changed.title);
  });

  it("records a rejected attachment through the actual validation path", async () => {
    const f = setup();
    const body = "invalid png";
    const request = new Request(origin + "/api/attachments", { method: "POST", headers: {
      Origin: origin, "Content-Type": "image/png", "X-Vico-Editor-Context": encodeURIComponent("section:" + sectionId + ":new"),
      "X-Vico-Operation-Id": operation, "X-Vico-Attachment-Id": asset,
      "X-Vico-Attachment-Name": "invalid.png", "X-Vico-Attachment-Size": String(body.length),
    }, body });
    expect((await upload({ request, context: await f.context(request) })).status).toBe(422);
    await f.switchTo(f.base.actorIds.moderator);
    const events = await (await f.context()).get(forumAttachmentStoreContext).readSecurityAttachmentEvents(0);
    expect(events.events).toHaveLength(1);
  });
});
