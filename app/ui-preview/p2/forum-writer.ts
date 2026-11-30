import type { ForumWriter } from "../../../db/hyperdrive-forum";
import type { ForumNotificationTarget } from "../../../db/forum-repository";
import {
  ForumAuthorizationError, ForumEntityNotFoundError, ForumStateConflictError,
  ForumTopicClosedError, ForumPublicationReplayConflictError, InvalidForumContentError,
} from "../../../db/forum-errors";
import { AccountMissingError } from "../../../db/account-state-errors";
import { UserMeasureRestrictedError } from "../../../db/user-measures-error";
import type { UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import { normalizeForumTags } from "../../../db/forum-service";
import { validateProfileFields } from "../../forum/profile";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { asc, titleRevision, type P2ForumState, type Post, type Topic } from "./forum-state";

type OrdinaryWriter = Pick<ForumWriter,
  "setTopicWatch" | "setTopicMute" | "setUserBlock" | "setTopicBookmark" | "editOwnTopicTitle"
  | "updateProfile" | "recordOnlinePresence" | "createTopic" | "editPublishedPost" | "createReply"
  | "advanceTopicReadState" | "markReplyNotificationRead" | "markNotificationRead">;

const requireText = (value: string) => {
  if (typeof value !== "string" || !value.trim()) throw new InvalidForumContentError("missing preview forum content");
};
function requireBoolean(value: boolean) {
  if (typeof value !== "boolean") throw new InvalidForumContentError("invalid forum selection");
}
function toggle<T>(rows: T[], match: (row: T) => boolean, enabled: boolean, newRow: () => T) {
  const index = rows.findIndex(match);
  if (enabled && index < 0) rows.push(newRow());
  if (!enabled && index >= 0) rows.splice(index, 1);
  return enabled;
}
function attachmentSignature(ids: readonly string[] = []) { return [...ids].sort(); }

/** The real route retains its validation, same-origin and permission checks.
 * This adapter supplies minimal local storage results and resource conditions. */
export function createP2OrdinaryForumWriter(state: P2ForumState, currentActor: () => string | null,
  assertActive: (id: string) => void, recordPresence: (id: string) => void): OrdinaryWriter {
  const { baseline } = state;
  function own(id: string, restriction?: UserMeasureRestrictionId) {
    if (currentActor() !== id) throw new AccountMissingError();
    assertActive(id);
    if (restriction && id !== baseline.ownerUserId && baseline.domains.measures.some(row =>
      row.targetUserId === id && row.liftedAt === null && row.createdAt <= baseline.referenceTime
      && (row.expiresAt === null || row.expiresAt > baseline.referenceTime) && row.restrictions.includes(restriction))) {
      throw new UserMeasureRestrictedError(restriction);
    }
  }
  function owner(id: string, actorId: string) {
    if (id !== actorId) throw new ForumAuthorizationError("only the author can edit");
  }
  function revisionMatches(actual: string, expected: string) {
    if (actual !== expected) throw new ForumStateConflictError("current revision changed");
  }
  function receiptKey(id: string, context: string, operation?: string) {
    return operation ? JSON.stringify([id, context, operation.toLowerCase()]) : null;
  }
  function replay(key: string | null, signature: string) {
    const receipt = key ? state.receipts.get(key) : undefined;
    if (receipt && receipt.signature !== signature) throw new ForumPublicationReplayConflictError("operation already completed");
    return receipt;
  }
  function remember(key: string | null, signature: string, topicId: string, postId: string) {
    if (key) state.receipts.set(key, { signature, topicId, postId });
  }
  function newPost(id: string, topicId: string, authorId: string, body: string, parentPostId: string | null, createdAt: Date): Post {
    return { id, topicId, authorId, body, parentPostId, createdAt, bodyRevisionId: crypto.randomUUID(),
      sourceLocale: "und", hidden: false, editedAt: null, visibilityVersion: 0,
      solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null };
  }
  function storePost(post: Post) {
    state.posts.set(post.id, post);
    state.revisions.set(post.bodyRevisionId, { id: post.bodyRevisionId, kind: "post-body",
      contentId: post.id, originalContent: post.body, sourceLocale: post.sourceLocale,
      authorId: post.authorId, createdAt: post.createdAt });
  }
  function notification(userId: string, id: string, replyOnly = false): ForumNotificationTarget {
    own(userId);
    const row = state.notifications.get(id);
    if (!row || row.recipientId !== userId || (replyOnly && row.kind !== "reply" && row.kind !== "mention")) {
      throw new ForumEntityNotFoundError("notification not found");
    }
    let result: ForumNotificationTarget;
    if (row.kind === "reply" || row.kind === "mention") {
      const target = row.postId ? state.visiblePost(row.postId) : undefined;
      result = target && row.topicId === target.topicId ? { kind: row.kind, topicId: target.topicId, postId: target.id } : { kind: "unavailable" };
    } else {
      if (!row.caseId) throw new ForumEntityNotFoundError("notification target missing");
      const complaint = baseline.domains.complaintCases.find(item => item.id === row.caseId);
      const target = complaint?.target;
      const affected = target?.kind === "post" ? state.posts.get(target.postId)?.authorId
        : target ? state.topics.get(target.topicId)?.authorId : undefined;
      if (!complaint || (affected !== userId && !baseline.domains.complaintReports.some(report =>
        report.caseId === complaint.id && report.reporterId === userId))) throw new ForumEntityNotFoundError("notification not found");
      result = row.kind === "complaint-appeal-result" && row.appealId
        ? { kind: row.kind, caseId: row.caseId, appealId: row.appealId }
        : { kind: "complaint-decision", caseId: row.caseId };
    }
    state.notifications.set(id, { ...row, readAt: row.readAt ?? state.now() });
    return result;
  }
  return {
    async setTopicWatch({ actorId, topicId, watching }) {
      own(actorId); requireBoolean(watching);
      if (watching) state.topic(topicId);
      return toggle(state.watches, row => row.userId === actorId && row.topicId === topicId,
        watching, () => ({ userId: actorId, topicId }));
    },
    async setTopicMute({ actorId, topicId, muted }) {
      own(actorId); requireBoolean(muted);
      if (muted) state.topic(topicId);
      return toggle(state.mutes, row => row.userId === actorId && row.topicId === topicId,
        muted, () => ({ userId: actorId, topicId, createdAt: state.now() }));
    },
    async setTopicBookmark({ actorId, topicId, bookmarked }) {
      own(actorId); requireBoolean(bookmarked);
      if (bookmarked) state.topic(topicId);
      return toggle(state.bookmarks, row => row.userId === actorId && row.topicId === topicId,
        bookmarked, () => ({ userId: actorId, topicId, savedAt: state.now() }));
    },
    async setUserBlock({ actorId, blockedUserId, blocked }) {
      own(actorId); requireBoolean(blocked);
      if (actorId === blockedUserId) throw new InvalidForumContentError("cannot block self");
      if (!state.user(blockedUserId)) throw new ForumEntityNotFoundError("user does not exist");
      return toggle(state.blocks, row => row.userId === actorId && row.blockedUserId === blockedUserId,
        blocked, () => ({ userId: actorId, blockedUserId, createdAt: state.now() }));
    },
    async updateProfile({ actorId, fields }) {
      own(actorId, "profile.edit");
      state.profiles.set(actorId, validateProfileFields(fields));
    },
    async recordOnlinePresence(userId) { own(userId); recordPresence(userId); },
    async createTopic({ sectionId, authorId, title, body, tags = [], draftId, attachmentIds }) {
      own(authorId);
      requireText(title);
      if (typeof body !== "string" || (!body.trim() && !attachmentIds?.length)) throw new InvalidForumContentError("missing body");
      const normalized = normalizeForumTags(tags);
      const contextKey = sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID ? "help:new" : "section:" + sectionId + ":new";
      const signature = JSON.stringify(["topic", sectionId, title, body, normalized, attachmentSignature(attachmentIds)]);
      const key = receiptKey(authorId, contextKey, draftId);
      const receipt = replay(key, signature);
      if (receipt) return { topicId: receipt.topicId };
      own(authorId, "topics.create");
      if (!baseline.sections.some(row => row.id === sectionId)) throw new ForumEntityNotFoundError("section does not exist");
      const topicId = crypto.randomUUID(), postId = crypto.randomUUID(), createdAt = state.now();
      const topic: Topic = { id: topicId, sectionId, authorId, title, titleRevisionId: crypto.randomUUID(), sourceLocale: "und",
        createdAt, hidden: false, isClosed: false, closureVersion: 0, visibilityVersion: 0,
        isSolved: false, bestAnswerPostId: null, needsDetails: false, duplicateOf: null, duplicateDisputed: false,
        isPinned: false, pinnedAt: null, tags: normalized.map(row => row.key) };
      const post = newPost(postId, topicId, authorId, body, null, createdAt);
      state.attachments.publish({ actorId: authorId, contextKey, draftId, postId, attachmentIds });
      for (const tag of normalized) if (!state.tags.has(tag.key)) state.tags.set(tag.key, tag);
      state.topics.set(topicId, topic);
      state.revisions.set(topic.titleRevisionId, { id: topic.titleRevisionId, kind: "topic-title", contentId: topicId,
        originalContent: title, sourceLocale: "und", authorId, createdAt });
      storePost(post);
      remember(key, signature, topicId, postId);
      return { topicId };
    },
    async createReply({ topicId, authorId, body, parentPostId = null, draftId, attachmentIds }) {
      own(authorId);
      if (typeof body !== "string" || (!body.trim() && !attachmentIds?.length)) throw new InvalidForumContentError("missing body");
      const contextKey = "topic:" + topicId + ":reply";
      const signature = JSON.stringify(["reply", topicId, parentPostId, body, attachmentSignature(attachmentIds)]);
      const key = receiptKey(authorId, contextKey, draftId);
      const receipt = replay(key, signature);
      if (receipt) return { postId: receipt.postId };
      const topic = state.topic(topicId);
      if (topic.isClosed) throw new ForumTopicClosedError("topic is closed");
      if (topic.duplicateOf || state.duplicates.has(topicId)) throw new ForumStateConflictError("duplicate cannot receive replies");
      if (parentPostId) state.post(parentPostId, topicId);
      own(authorId, "replies.create");
      const postId = crypto.randomUUID(), createdAt = state.now();
      const post = newPost(postId, topicId, authorId, body, parentPostId, createdAt);
      state.attachments.publish({ actorId: authorId, contextKey, draftId, postId, attachmentIds });
      storePost(post);
      remember(key, signature, topicId, postId);
      return { postId };
    },
    async editOwnTopicTitle({ topicId, actorId, expectedRevisionId, title }) {
      own(actorId, "posts.edit"); requireText(title);
      if (title.includes("\0")) throw new InvalidForumContentError("title contains NUL");
      const topic = state.topic(topicId);
      owner(topic.authorId, actorId);
      revisionMatches(topic.titleRevisionId, expectedRevisionId);
      if (topic.title === title.trim()) return titleRevision(topic);
      const revision = { id: crypto.randomUUID(), originalContent: title.trim(), sourceLocale: "und" };
      state.revisions.set(revision.id, { ...revision, kind: "topic-title", contentId: topicId, authorId: actorId, createdAt: state.now() });
      state.topics.set(topicId, { ...topic, title: revision.originalContent, titleRevisionId: revision.id, sourceLocale: revision.sourceLocale });
      return revision;
    },
    async editPublishedPost({ topicId, postId, actorId, expectedRevisionId, body, draftId, attachmentIds, retainedAttachmentIds }) {
      own(actorId);
      if (typeof body !== "string") throw new InvalidForumContentError("invalid body");
      const contextKey = "post:" + postId + ":edit";
      const signature = JSON.stringify(["edit", topicId, postId, expectedRevisionId, body, attachmentSignature(attachmentIds),
        retainedAttachmentIds === undefined ? null : attachmentSignature(retainedAttachmentIds)]);
      const key = receiptKey(actorId, contextKey, draftId);
      if (replay(key, signature)) return;
      const post = state.post(postId, topicId);
      owner(post.authorId, actorId);
      revisionMatches(post.bodyRevisionId, expectedRevisionId);
      own(actorId, "posts.edit");
      const selection = { actorId, contextKey, draftId, postId, attachmentIds, retainedAttachmentIds };
      if (!body.trim() && !state.attachments.selection(selection).length) throw new ForumStateConflictError("missing body or attachments");
      const revision = { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" };
      const createdAt = state.now();
      state.attachments.publish(selection);
      state.revisions.set(revision.id, { ...revision, kind: "post-body", contentId: postId, authorId: actorId, createdAt });
      state.posts.set(postId, { ...post, body, bodyRevisionId: revision.id, sourceLocale: "und", editedAt: createdAt });
      remember(key, signature, topicId, postId);
    },
    async advanceTopicReadState({ userId, topicId, postId }) {
      own(userId);
      state.topic(topicId);
      const target = state.posts.get(postId);
      if (!target || target.topicId !== topicId) throw new ForumEntityNotFoundError("post does not exist in topic");
      const index = state.readStates.findIndex(row => row.userId === userId && row.topicId === topicId);
      const prior = index >= 0 ? state.posts.get(state.readStates[index]!.lastReadPostId) : undefined;
      if (prior && asc(target, prior) <= 0) return;
      const marker = { userId, topicId, lastReadPostId: postId };
      if (index >= 0) state.readStates[index] = marker;
      else state.readStates.push(marker);
    },
    async markNotificationRead({ userId, notificationId }) { return notification(userId, notificationId); },
    async markReplyNotificationRead({ userId, notificationId }) {
      const result = notification(userId, notificationId, true);
      if (result.kind === "unavailable") return { unavailable: true };
      if (result.kind !== "reply" && result.kind !== "mention") throw new Error("invalid reply notification");
      return { topicId: result.topicId, postId: result.postId };
    },
  };
}

/** Temporary fail-explicit composition while the remaining B10 methods are implemented. */
export function createP2ForumWriter(...args: Parameters<typeof createP2OrdinaryForumWriter>): ForumWriter {
  const configured = createP2OrdinaryForumWriter(...args);
  return new Proxy(configured, { get(target, property, receiver) {
    if (Reflect.has(target, property)) return Reflect.get(target, property, receiver);
    throw new Error("P2 forum writer capability not configured: " + String(property));
  } }) as ForumWriter;
}
