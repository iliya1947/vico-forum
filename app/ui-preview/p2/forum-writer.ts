import { ForumStorageUnavailableError } from "../../../db/forum-storage-error";
import { FORUM_WRITE_COOLDOWN_MS, ForumWriteRateLimitError } from "../../../db/forum-write-policy";
import type { ForumWriter } from "../../../db/hyperdrive-forum";
import type { AuthorizationCapability } from "../../../db/authorization-service";
import { createP2OtherForumWriter } from "./forum-other-writer";
import type { ForumNotificationTarget, ForumRevisionContent } from "../../../db/forum-repository";
import {
  ForumAuthorizationError, ForumEntityNotFoundError, ForumStateConflictError,
  ForumTopicClosedError, ForumPublicationReplayConflictError, InvalidForumContentError,
} from "../../../db/forum-errors";
import { AccountMissingError } from "../../../db/account-state-errors";
import { UserMeasureRestrictedError } from "../../../db/user-measures-error";
import type { UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import { normalizeForumPost, normalizeForumTopicWithInitialPost, normalizeForumTitleEdit, validateForumPostEdit } from "../../../db/forum-service";
import { validateProfileFields } from "../../forum/profile";
import type { P2ScenarioProfile } from "./scenario-profile";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { asc, titleRevision, type P2ForumState, type Post, type Topic } from "./forum-state";

function requireBoolean(value: boolean) {
  if (typeof value !== "boolean") throw new InvalidForumContentError("invalid forum selection");
}
function toggle<T>(rows: T[], match: (row: T) => boolean, enabled: boolean, newRow: () => T) {
  const index = rows.findIndex(match);
  if (enabled && index < 0) rows.push(newRow());
  if (!enabled && index >= 0) rows.splice(index, 1);
  return enabled;
}

type CooldownOperation = "createTopic" | "createReply" | "createHelpSignal";
type StorageOperation = CooldownOperation | "setTopicWatch" | "markNotificationRead" | "updateProfile" | "recordOnlinePresence";
export type P2ForumWriteFault = { operation: StorageOperation; outcome: "unavailable" }
  | { operation: CooldownOperation; outcome: "rate-limited" };

/** The real route retains its validation, same-origin and permission checks.
 * This adapter supplies minimal local storage results and resource conditions. */
export function createP2ForumWriter(state: P2ForumState, currentActor: () => string | null,
  assertActive: (id: string) => void, recordPresence: (id: string) => void,
  isComplaintParticipant: (caseId: string, userId: string) => boolean, authorization?: AuthorizationCapability,
  assertRestriction?: (id: string, restriction: UserMeasureRestrictionId) => void,
  publication?: P2ScenarioProfile["publication"], fault?: P2ForumWriteFault): ForumWriter {
  function faultAt(operation: StorageOperation) {
    if (fault?.operation !== operation) return;
    if (fault.outcome === "rate-limited") throw new ForumWriteRateLimitError(FORUM_WRITE_COOLDOWN_MS);
    throw new ForumStorageUnavailableError();
  }
  const { baseline } = state;
  function own(id: string, restriction?: UserMeasureRestrictionId) {
    if (currentActor() !== id) throw new AccountMissingError();
    assertActive(id);
    if (restriction && assertRestriction) { assertRestriction(id, restriction); return; }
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
  function publicationOutcome() {
    if (publication === "conflict") throw new ForumPublicationReplayConflictError("Synthetic publication conflict");
  }
  function newPost(id: string, topicId: string, authorId: string, revision: ForumRevisionContent, parentPostId: string | null, createdAt: Date): Post {
    return { id, topicId, authorId, body: revision.originalContent, parentPostId, createdAt, bodyRevisionId: revision.id,
      sourceLocale: revision.sourceLocale, hidden: false, editedAt: null, visibilityVersion: 0,
      solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null };
  }
  function storePost(post: Post) {
    state.posts.set(post.id, post);
    state.revisions.set(post.bodyRevisionId, { id: post.bodyRevisionId, kind: "post-body",
      contentId: post.id, originalContent: post.body, sourceLocale: post.sourceLocale,
      authorId: post.authorId, createdAt: post.createdAt });
  }
  // The scenario supplies one prepared reply-notice outcome with the new
  // post's identity so the recipient can open it in the real inbox. It does
  // not reproduce fanout, recipient selection, filtering or delivery policy.
  function recordScenarioReplyNotice(post: Post) {
    const { member, moderator } = baseline.actorIds;
    if (publication !== "reply-notice" || post.topicId !== "preview-review-topic" || post.authorId !== moderator) return;
    const id = crypto.randomUUID();
    state.notifications.set(id, { id, recipientId: member, actorId: moderator, kind: "reply",
      topicId: post.topicId, postId: post.id, caseId: null, createdAt: post.createdAt, readAt: null });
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
      if (!isComplaintParticipant(row.caseId, userId)) throw new ForumEntityNotFoundError("notification not found");
      result = row.kind === "complaint-appeal-result" && row.appealId
        ? { kind: row.kind, caseId: row.caseId, appealId: row.appealId }
        : { kind: "complaint-decision", caseId: row.caseId };
    }
    faultAt("markNotificationRead");
    state.notifications.set(id, { ...row, readAt: row.readAt ?? state.now() });
    return result;
  }
  return {
    ...createP2OtherForumWriter(state, own, authorization, () => faultAt("createHelpSignal")),
    async setTopicWatch({ actorId, topicId, watching }) {
      own(actorId); requireBoolean(watching);
      if (watching) state.topic(topicId);
      faultAt("setTopicWatch");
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
      const validated = validateProfileFields(fields);
      faultAt("updateProfile");
      state.profiles.set(actorId, validated);
    },
    async recordOnlinePresence(userId) { own(userId); faultAt("recordOnlinePresence"); recordPresence(userId); },
    async createTopic({ sectionId, authorId, title, body, tags = [], draftId, attachmentIds }) {
      own(authorId);
      const contextKey = sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID ? "help:new" : "section:" + sectionId + ":new";
      const topicId = crypto.randomUUID(), postId = crypto.randomUUID();
      const command = normalizeForumTopicWithInitialPost({
        id: topicId, sectionId, authorId,
        publishedDraft: { contextKey, draftId, attachmentIds },
        titleRevision: { id: crypto.randomUUID(), originalContent: title, sourceLocale: "und" },
        tags: tags.map(name => ({ key: name, name })),
        initialPost: { id: postId, topicId, authorId,
          bodyRevision: { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" } },
      });
      own(authorId, "topics.create");
      publicationOutcome();
      if (!state.sections.some(row => row.id === sectionId)) throw new ForumEntityNotFoundError("section does not exist");
      faultAt("createTopic");
      const createdAt = state.now();
      const topic: Topic = { id: topicId, sectionId, authorId, title: command.titleRevision.originalContent,
        titleRevisionId: command.titleRevision.id, sourceLocale: command.titleRevision.sourceLocale,
        createdAt, hidden: false, isClosed: false, closureVersion: 0, visibilityVersion: 0,
        isSolved: false, bestAnswerPostId: null, needsDetails: false, duplicateOf: null, duplicateDisputed: false,
        isPinned: false, pinnedAt: null, tags: command.tags.map(row => row.key) };
      const post = newPost(postId, topicId, authorId, command.initialPost.bodyRevision, null, createdAt);
      state.attachments.publish({ actorId: authorId, contextKey, draftId, postId, attachmentIds });
      for (const tag of command.tags) if (!state.tags.has(tag.key)) state.tags.set(tag.key, tag);
      state.topics.set(topicId, topic);
      state.revisions.set(topic.titleRevisionId, { id: topic.titleRevisionId, kind: "topic-title", contentId: topicId,
        originalContent: command.titleRevision.originalContent, sourceLocale: command.titleRevision.sourceLocale, authorId, createdAt });
      storePost(post);
      return { topicId };
    },
    async createReply({ topicId, authorId, body, parentPostId = null, draftId, attachmentIds }) {
      own(authorId);
      const contextKey = "topic:" + topicId + ":reply";
      const postId = crypto.randomUUID();
      const command = normalizeForumPost({
        id: postId, topicId, authorId, parentPostId,
        publishedDraft: { contextKey, draftId, attachmentIds },
        bodyRevision: { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" },
      });
      const topic = state.topic(topicId);
      if (topic.isClosed) throw new ForumTopicClosedError("topic is closed");
      if (topic.duplicateOf || state.duplicates.has(topicId)) throw new ForumStateConflictError("duplicate cannot receive replies");
      if (parentPostId) state.post(parentPostId, topicId);
      own(authorId, "replies.create");
      publicationOutcome();
      faultAt("createReply");
      const createdAt = state.now();
      const post = newPost(postId, topicId, authorId, command.bodyRevision, command.parentPostId, createdAt);
      state.attachments.publish({ actorId: authorId, contextKey, draftId, postId, attachmentIds });
      storePost(post);
      recordScenarioReplyNotice(post);
      return { postId };
    },
    async editOwnTopicTitle({ topicId, actorId, expectedRevisionId, title }) {
      own(actorId, "posts.edit");
      const command = normalizeForumTitleEdit({ topicId, actorId, expectedRevisionId, title });
      const topic = state.topic(topicId);
      owner(topic.authorId, actorId);
      revisionMatches(topic.titleRevisionId, expectedRevisionId);
      if (topic.title === command.title) return titleRevision(topic);
      const revision = { id: crypto.randomUUID(), originalContent: command.title, sourceLocale: "und" };
      state.revisions.set(revision.id, { ...revision, kind: "topic-title", contentId: topicId, authorId: actorId, createdAt: state.now() });
      state.topics.set(topicId, { ...topic, title: revision.originalContent, titleRevisionId: revision.id, sourceLocale: revision.sourceLocale });
      return revision;
    },
    async editPublishedPost({ topicId, postId, actorId, expectedRevisionId, body, draftId, attachmentIds, retainedAttachmentIds }) {
      own(actorId);
      validateForumPostEdit({ topicId, postId, actorId, expectedRevisionId, body, draftId, attachmentIds, retainedAttachmentIds });
      const contextKey = "post:" + postId + ":edit";
      const post = state.post(postId, topicId);
      owner(post.authorId, actorId);
      revisionMatches(post.bodyRevisionId, expectedRevisionId);
      own(actorId, "posts.edit");
      publicationOutcome();
      const selection = { actorId, contextKey, draftId, postId, attachmentIds, retainedAttachmentIds };
      if (!body.trim() && !state.attachments.selection(selection).length) throw new ForumStateConflictError("missing body or attachments");
      const revision = { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" };
      const createdAt = state.now();
      state.attachments.publish(selection);
      state.revisions.set(revision.id, { ...revision, kind: "post-body", contentId: postId, authorId: actorId, createdAt });
      const updated = { ...post, body, bodyRevisionId: revision.id, sourceLocale: "und", editedAt: createdAt };
      state.posts.set(postId, updated);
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
