import type { ForumHistoryChange, HelpSignalHistoryEffect } from "../../../db/admin-history";
import type { ForumWriter } from "../../../db/hyperdrive-forum";
import type { ForumHelpSignal, HelpSignalStatus, HelpSolutionModerationStatus } from "../../../db/forum-repository";
import type { UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import type { AuthorizationCapability } from "../../../db/authorization-service";
import { ForumAuthorizationError, ForumEntityNotFoundError, ForumStateConflictError, ForumVisibilityReasonError,
  InvalidForumContentError } from "../../../db/forum-errors";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { canonicalizeTranslationLocale } from "../../localization/locale";
import { HELP_DUPLICATE_APPEAL_EXPLANATION_MAX_LENGTH, HELP_SIGNAL_EXPLANATION_MAX_LENGTH,
  HELP_SOLUTION_OUTDATED_REASON_MAX_LENGTH } from "../../../db/forum-service";
import type { P2ForumState, Topic, Post } from "./forum-state";

type OtherWriter = Omit<ForumWriter, "setTopicWatch" | "setTopicMute" | "setUserBlock" | "setTopicBookmark" | "editOwnTopicTitle"
  | "updateProfile" | "recordOnlinePresence" | "createTopic" | "editPublishedPost" | "createReply"
  | "advanceTopicReadState" | "markReplyNotificationRead" | "markNotificationRead">;
type Own = (id: string, restriction?: UserMeasureRestrictionId) => void;
const conflict = (message: string): never => { throw new ForumStateConflictError(message); };
const missing = (message: string): never => { throw new ForumEntityNotFoundError(message); };
const invalid = (message: string): never => { throw new InvalidForumContentError(message); };
const explanation = (value: string | null | undefined, max: number, required = true) => {
  if (value == null && !required) return null;
  if (typeof value !== "string") return invalid("missing explanation");
  const result = value.normalize("NFKC").trim().replace(/\s+/gu, " ");
  if (!result || result.length > max) return invalid("invalid explanation");
  return result;
};
const scopeCheck = (author: string, actor: string, scope: "own" | "any") => {
  if (scope !== "own" && scope !== "any") invalid("invalid operation scope");
  if (scope === "own" && author !== actor) throw new ForumAuthorizationError("resource belongs to another author");
};

export function createP2OtherForumWriter(state: P2ForumState, own: Own, authorization?: AuthorizationCapability,
  beforeHelpSignalWrite?: () => void): OtherWriter {
  type HistoryInput<C = ForumHistoryChange> = C extends ForumHistoryChange ? Omit<C, "targetLabel"> : never;
  function history(actorId: string, topic: Topic, change: HistoryInput) {
    state.recordHistory(actorId, { ...change, targetLabel: Array.from(topic.title).slice(0, 200).join("") });
  }
  const isHelp = (topic: Topic) => topic.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID;
  function help(id: string, includeHidden = false) {
    const row = includeHidden ? state.topics.get(id) : state.visibleTopic(id);
    if (!row) return missing("question does not exist");
    if (!isHelp(row)) return conflict("operation requires a Help question");
    return row;
  }
  function duplicate(id: string) {
    const row = state.duplicates.get(id);
    return row ?? conflict("question is not a confirmed duplicate");
  }
  function duplicateCandidate(topicId: string, originalId: string) {
    const topic = help(topicId), original = help(originalId);
    if (topic.id === original.id || topic.isSolved || topic.bestAnswerPostId || state.duplicates.has(topicId)
      || state.duplicates.has(originalId) || [...state.duplicates.values()].some(row => row.originalId === topicId))
      return conflict("ineligible duplicate relationship");
    return topic;
  }
  function finishSignal(row: ForumHelpSignal, actorId: string, status: HelpSignalStatus) {
    state.signals.set(row.id, { ...row, status, resolvedByUserId: actorId, resolvedAt: state.now() });
  }
  function supersede(actorId: string, filter: (row: ForumHelpSignal) => boolean, except?: string) {
    for (const row of state.signals.values()) {
      if (row.status === "pending" && row.id !== except && filter(row)) finishSignal(row, actorId, "superseded");
    }
  }
  function confirm(topicId: string, originalId: string, actorId: string, except?: string) {
    const topic = duplicateCandidate(topicId, originalId);
    const relationshipId = crypto.randomUUID();
    state.duplicates.set(topicId, { id: relationshipId, topicId, originalId, appeal: null });
    state.topics.set(topicId, { ...topic, duplicateOf: originalId, duplicateDisputed: false });
    supersede(actorId, row => row.kind === "duplicate" && (row.topicId === topicId || row.topicId === originalId
      || row.proposedOriginalTopicId === topicId), except);
    if (!except) history(actorId, topic, { action: "help.duplicateConfirmed", targetType: "topic", targetId: topicId, context: { relationshipId, originalTopicId: originalId } });
    return relationshipId;
  }
  function remove(topic: Topic) {
    state.duplicates.delete(topic.id);
    state.topics.set(topic.id, { ...topic, duplicateOf: null, duplicateDisputed: false });
  }
  function moderation(topic: Topic, post: Post, status: HelpSolutionModerationStatus | null,
    reason: string | null, actorId: string, except?: string) {
    state.posts.set(post.id, { ...post, solutionModerationStatus: status, solutionOutdatedReason: reason, solutionOutdatedReasonKind: null });
    if (status) supersede(actorId, row => row.topicId === topic.id && row.targetPostId === post.id
      && (row.kind === "needs-review" || (status === "outdated" && row.kind === "solution-outdated")), except);
    if (!except && (post.solutionModerationStatus !== status || post.solutionOutdatedReason !== reason))
      history(actorId, topic, { action: "help.solutionModerationChanged", targetType: "topic", targetId: topic.id,
        reason: status === "outdated" ? reason : null,
        context: { postId: post.id, before: post.solutionModerationStatus, after: status } });
  }
  function currentAnswer(topic: Topic, expected?: string) {
    if (!topic.isSolved || !topic.bestAnswerPostId || (expected !== undefined && expected !== topic.bestAnswerPostId))
      return conflict("selected solution has changed");
    return state.post(topic.bestAnswerPostId, topic.id);
  }
  function correctionLocale(value: string) {
    const locale = canonicalizeTranslationLocale(value);
    if (!locale || locale === "und") return invalid("invalid corrected source locale");
    return locale;
  }
  function version(current: number, expected: number) {
    if (!Number.isInteger(expected) || expected < 0 || expected > 2147483647) return invalid("invalid state version");
    if (current !== expected) return conflict("state version changed");
  }
  function nextVersion(current: number) { if (current >= 2147483647) return conflict("state version exhausted"); return current + 1; }
  async function visibilityAdmission(actor: string) {
    own(actor, "admin.forum");
    if (!authorization || !(await authorization.forUser(actor).has("forum.content.visibility.manage")))
      throw new ForumAuthorizationError("visibility management denied");
    own(actor, "admin.forum");
  }
  function visibilityChange(row: Topic | Post, revision: string, input: Parameters<ForumWriter["setTopicVisibility"]>[0]) {
    if (typeof input.hidden !== "boolean" || typeof input.reason !== "string" || input.reason.includes("\0")
      || Array.from(input.reason).length > 2000) return invalid("invalid visibility command");
    version(row.visibilityVersion, input.expectedVisibilityVersion);
    if (revision !== input.expectedRevisionId) return conflict("visibility revision changed");
    const changed = row.hidden !== input.hidden;
    if (changed && !input.reason.trim()) throw new ForumVisibilityReasonError("visibility reason required");
    return { hidden: input.hidden, visibilityVersion: changed ? nextVersion(row.visibilityVersion) : row.visibilityVersion, changed };
  }
  return {
    async pinTopic({ actorId, topicId }) { own(actorId, "admin.forum"); const row = state.topic(topicId);
      if (!row.isPinned) { state.topics.set(topicId, { ...row, isPinned: true, pinnedAt: state.now() });
        history(actorId, row, { action: "topic.pinned", targetType: "topic", targetId: topicId, context: { before: false, after: true } }); } },
    async unpinTopic({ actorId, topicId }) { own(actorId, "admin.forum"); const row = state.topic(topicId);
      if (row.isPinned) { state.topics.set(topicId, { ...row, isPinned: false, pinnedAt: null });
        history(actorId, row, { action: "topic.unpinned", targetType: "topic", targetId: topicId, context: { before: true, after: false } }); } },
    async setTopicClosed({ actorId, topicId, isClosed, expectedClosureVersion }) {
      own(actorId, "admin.forum");
      if (typeof isClosed !== "boolean") return invalid("invalid closure state");
      const row = state.topic(topicId); version(row.closureVersion, expectedClosureVersion);
      const changed = row.isClosed !== isClosed;
      const closureVersion = changed ? nextVersion(row.closureVersion) : row.closureVersion;
      if (changed) { state.topics.set(topicId, { ...row, isClosed, closureVersion });
        history(actorId, row, { action: isClosed ? "topic.closed" : "topic.reopened", targetType: "topic", targetId: topicId, context: { before: row.isClosed, after: isClosed, previousVersion: row.closureVersion, version: closureVersion } }); }
      return { isClosed, closureVersion, changed };
    },
    async setTopicVisibility(input) {
      await visibilityAdmission(input.actorId);
      const row = state.topics.get(input.topicId);
      if (!row) return missing("topic does not exist");
      const result = visibilityChange(row, row.titleRevisionId, input);
      if (result.changed) {
        state.topics.set(row.id, { ...row, hidden: result.hidden, visibilityVersion: result.visibilityVersion });
        state.recordHistory(input.actorId, { action: result.hidden ? "topic.hidden" : "topic.restored",
          targetType: "topic", targetId: row.id, targetLabel: "topic:" + row.id, reason: input.reason.trim(),
          context: { topicId: row.id, before: row.hidden, after: result.hidden, previousVersion: row.visibilityVersion,
            version: result.visibilityVersion, observedRevisionId: input.expectedRevisionId } });
      }
      return result;
    },
    async setPostVisibility(input) {
      await visibilityAdmission(input.actorId);
      const row = state.posts.get(input.postId);
      if (!row || row.topicId !== input.topicId) return missing("post does not exist in topic");
      const result = visibilityChange(row, row.bodyRevisionId, input);
      if (result.changed) {
        state.posts.set(row.id, { ...row, hidden: result.hidden, visibilityVersion: result.visibilityVersion });
        state.recordHistory(input.actorId, { action: result.hidden ? "post.hidden" : "post.restored",
          targetType: "post", targetId: row.id, targetLabel: "post:" + row.id, reason: input.reason.trim(),
          context: { topicId: row.topicId, postId: row.id, before: row.hidden, after: result.hidden,
            previousVersion: row.visibilityVersion, version: result.visibilityVersion, observedRevisionId: input.expectedRevisionId } });
      }
      return result;
    },
    async correctTopicTitleSourceLocale({ actorId, topicId, expectedRevisionId, scope, sourceLocale }) {
      own(actorId, scope === "any" ? "admin.forum" : undefined);
      const row = state.topic(topicId); scopeCheck(row.authorId, actorId, scope);
      if (row.titleRevisionId !== expectedRevisionId) return conflict("current revision changed");
      const locale = correctionLocale(sourceLocale);
      if (locale === row.sourceLocale) return;
      const id = crypto.randomUUID();
      state.revisions.set(id, { id, kind: "topic-title", contentId: row.id, authorId: actorId,
        originalContent: row.title, sourceLocale: locale, createdAt: state.now() });
      state.topics.set(row.id, { ...row, sourceLocale: locale, titleRevisionId: id });
      history(actorId, row, { action: "topic.sourceLocaleCorrected", targetType: "topic", targetId: row.id, context: { before: row.sourceLocale, after: locale, previousRevisionId: expectedRevisionId, revisionId: id } });
    },
    async correctPostBodySourceLocale({ actorId, topicId, postId, expectedRevisionId, scope, sourceLocale }) {
      own(actorId, scope === "any" ? "admin.forum" : undefined);
      const row = state.post(postId, topicId); scopeCheck(row.authorId, actorId, scope);
      if (row.bodyRevisionId !== expectedRevisionId) return conflict("current revision changed");
      const locale = correctionLocale(sourceLocale);
      if (locale === row.sourceLocale) return;
      const id = crypto.randomUUID();
      state.revisions.set(id, { id, kind: "post-body", contentId: row.id, authorId: actorId,
        originalContent: row.body, sourceLocale: locale, createdAt: state.now() });
      state.posts.set(row.id, { ...row, sourceLocale: locale, bodyRevisionId: id });
      history(actorId, state.topic(topicId), { action: "post.sourceLocaleCorrected", targetType: "post", targetId: row.id, context: { topicId, before: row.sourceLocale, after: locale, previousRevisionId: expectedRevisionId, revisionId: id } });
    },
    async markTopicSolved({ actorId, topicId, scope }) {
      own(actorId, scope === "any" ? "admin.forum" : undefined);
      const row = state.topic(topicId); scopeCheck(row.authorId, actorId, scope);
      if (row.isSolved || state.duplicates.has(topicId)) return conflict("topic cannot be marked solved");
      state.topics.set(topicId, { ...row, isSolved: true });
      if (scope === "any") history(actorId, row, { action: "topic.solved", targetType: "topic", targetId: topicId, context: { before: false, after: true } });
      if (isHelp(row)) supersede(actorId, signal => signal.topicId === topicId && signal.kind === "duplicate");
    },
    async selectBestAnswer({ actorId, topicId, postId, scope }) {
      own(actorId, scope === "any" ? "admin.forum" : undefined);
      const row = state.topic(topicId); scopeCheck(row.authorId, actorId, scope);
      if (state.duplicates.has(topicId)) return conflict("duplicate cannot have its own answer");
      const post = state.visiblePost(postId);
      if (!post) return missing("answer does not exist");
      if (post.topicId !== topicId || state.thread(topicId)[0]?.id === postId) return conflict("invalid best answer");
      const previous = row.bestAnswerPostId ? state.post(row.bestAnswerPostId, topicId) : undefined;
      if (row.bestAnswerPostId !== postId) {
        if (isHelp(row)) {
          if (previous) state.posts.set(previous.id, { ...previous, solutionModerationStatus: "outdated",
            solutionOutdatedReason: null, solutionOutdatedReasonKind: "best-answer-replaced" });
          state.posts.set(postId, { ...post, solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null });
          supersede(actorId, signal => signal.topicId === topicId && (signal.kind === "duplicate"
            || (signal.targetPostId === previous?.id && (signal.kind === "needs-review" || signal.kind === "solution-outdated"))));
        }
        state.topics.set(topicId, { ...row, bestAnswerPostId: postId });
        if (scope === "any") history(actorId, row, { action: "topic.bestAnswerChanged", targetType: "topic", targetId: topicId, context: { before: row.bestAnswerPostId, after: postId } });
      }
      return { topicAuthorId: row.authorId, isSolved: row.isSolved };
    },
    async setHelpSolutionModeration({ actorId, topicId, status, outdatedReason, expectedBestAnswerPostId }) {
      own(actorId, "admin.forum");
      if (status !== null && status !== "needs-review" && status !== "outdated") return invalid("invalid moderation status");
      const row = help(topicId), answer = currentAnswer(row, expectedBestAnswerPostId);
      const reason = status === "outdated" ? explanation(outdatedReason, HELP_SOLUTION_OUTDATED_REASON_MAX_LENGTH) : null;
      moderation(row, answer, status, reason, actorId);
    },
    async confirmHelpDuplicate({ actorId, topicId, originalTopicId }) { own(actorId, "admin.forum"); confirm(topicId, originalTopicId, actorId); },
    async removeHelpDuplicate({ actorId, topicId, expectedRelationshipId }) {
      own(actorId, "admin.forum");
      const topic = help(topicId), row = duplicate(topicId);
      help(row.originalId);
      if (row.id !== expectedRelationshipId) return conflict("relationship changed");
      remove(topic);
      history(actorId, topic, { action: "help.duplicateRemoved", targetType: "topic", targetId: topicId, context: { relationshipId: row.id, originalTopicId: row.originalId, ...(row.appeal ? { resolvedAppeal: { id: row.appeal.id, outcome: "accepted" as const } } : {}) } });
    },
    async appealHelpDuplicate({ actorId, topicId, explanation: value, expectedRelationshipId }) {
      own(actorId);
      const topic = help(topicId, true), row = duplicate(topicId);
      scopeCheck(topic.authorId, actorId, "own");
      if (row.id !== expectedRelationshipId || row.appeal) return conflict("relationship changed or appeal pending");
      const reason = explanation(value, HELP_DUPLICATE_APPEAL_EXPLANATION_MAX_LENGTH);
      if (!reason) return invalid("missing appeal explanation");
      state.duplicates.set(topicId, { ...row, appeal: { id: crypto.randomUUID(), relationshipId: row.id, explanation: reason, createdAt: state.now() } });
      state.topics.set(topicId, { ...topic, duplicateDisputed: true });
    },
    async resolveHelpDuplicateAppeal({ actorId, topicId, expectedAppealId, resolution }) {
      own(actorId, "admin.forum");
      const topic = help(topicId, true), row = duplicate(topicId);
      if (resolution !== "accepted" && resolution !== "rejected") return invalid("invalid appeal resolution");
      if (row.appeal?.id !== expectedAppealId) return conflict("appeal changed");
      if (resolution === "accepted") remove(topic);
      else { state.duplicates.set(topicId, { ...row, appeal: null }); state.topics.set(topicId, { ...topic, duplicateDisputed: false }); }
      history(actorId, topic, { action: "help.duplicateAppealResolved", targetType: "topic", targetId: topicId, context: { relationshipId: row.id, originalTopicId: row.originalId, appealId: expectedAppealId, resolution } });
    },
    async createHelpSignal({ actorId, topicId, kind, explanation: value, proposedOriginalTopicId = null }) {
      own(actorId, "helpSignals.submit");
      if (kind === "duplicate" && proposedOriginalTopicId === topicId) {
        return invalid("duplicate signal proposed original must differ from the question");
      }
      const topic = help(topicId);
      if (!["needs-details", "needs-review", "solution-outdated", "duplicate"].includes(kind)) return invalid("invalid signal kind");
      const reason = explanation(value, HELP_SIGNAL_EXPLANATION_MAX_LENGTH, kind !== "duplicate");
      let targetPostId: string | null = null;
      if (kind === "duplicate") {
        if (!proposedOriginalTopicId) return invalid("missing original");
        duplicateCandidate(topicId, proposedOriginalTopicId);
      } else {
        if (proposedOriginalTopicId) return invalid("unexpected original");
        if (kind === "needs-details" && topic.needsDetails) return conflict("already needs details");
        if (kind === "needs-review" || kind === "solution-outdated") {
          const answer = currentAnswer(topic);
          if (answer.solutionModerationStatus === "outdated" || (kind === "needs-review" && answer.solutionModerationStatus === "needs-review"))
            return conflict("solution moderation state already applied");
          targetPostId = answer.id;
        }
      }
      if ([...state.signals.values()].some(row => row.status === "pending" && row.kind === kind && row.topicId === topicId
        && row.targetPostId === targetPostId && row.proposedOriginalTopicId === proposedOriginalTopicId && row.submittedByUserId === actorId))
        return conflict("matching signal already pending");
      beforeHelpSignalWrite?.();
      const id = crypto.randomUUID();
      state.signals.set(id, { id, kind, topicId, targetPostId, proposedOriginalTopicId, submittedByUserId: actorId,
        explanation: reason, status: "pending", createdAt: state.now(), resolvedByUserId: null, resolvedAt: null });
      return { id };
    },
    async withdrawHelpSignal({ actorId, signalId, topicId }) {
      own(actorId);
      const row = state.signals.get(signalId);
      if (!row || row.topicId !== topicId) return missing("signal does not exist in topic");
      scopeCheck(row.submittedByUserId, actorId, "own");
      if (row.status !== "pending") return conflict("signal not pending");
      finishSignal(row, actorId, "withdrawn");
    },
    async resolveHelpSignal({ actorId, signalId, resolution }) {
      own(actorId, "admin.forum");
      const row = state.signals.get(signalId);
      if (!row) return missing("signal does not exist");
      if (row.status !== "pending") return conflict("signal not pending");
      if (resolution !== "accepted" && resolution !== "rejected") return invalid("invalid signal resolution");
      const topic = help(row.topicId);
      if (row.targetPostId) state.post(row.targetPostId, topic.id);
      if (row.proposedOriginalTopicId) help(row.proposedOriginalTopicId);
      const recordReview = (resolution: "accepted" | "rejected" | "superseded", effect?: HelpSignalHistoryEffect) => history(actorId, topic, { action: "help.signalReviewed", targetType: "topic", targetId: topic.id, context: { signalId, kind: row.kind, resolution, ...(effect ? { effect } : {}) } });
      if (resolution === "rejected") { finishSignal(row, actorId, "rejected"); recordReview("rejected"); return "rejected"; }
      let status: "accepted" | "superseded" = "accepted";
      let effect: HelpSignalHistoryEffect | undefined;
      if (row.kind === "needs-details") {
        if (topic.needsDetails) status = "superseded";
        else { state.topics.set(topic.id, { ...topic, needsDetails: true });
          supersede(actorId, signal => signal.topicId === topic.id && signal.kind === row.kind, row.id);
          effect = { action: "help.needsDetailsChanged", context: { before: false, after: true } }; }
      } else if (row.kind === "duplicate") {
        if (!row.proposedOriginalTopicId) status = "superseded";
        else {
          try { const relationshipId = confirm(topic.id, row.proposedOriginalTopicId, actorId, row.id);
            effect = { action: "help.duplicateConfirmed", context: { relationshipId, originalTopicId: row.proposedOriginalTopicId } }; }
          catch (error) { if (!(error instanceof ForumStateConflictError)) throw error; status = "superseded"; }
        }
      } else {
        const answer = row.targetPostId ? state.visiblePost(row.targetPostId) : undefined;
        if (!topic.isSolved || !answer || topic.bestAnswerPostId !== answer.id
          || answer.solutionModerationStatus === "outdated" || (row.kind === "needs-review" && answer.solutionModerationStatus === "needs-review"))
          status = "superseded";
        else { const after = row.kind === "needs-review" ? "needs-review" : "outdated";
          moderation(topic, answer, after, row.kind === "solution-outdated" ? row.explanation : null, actorId, row.id);
          effect = { action: "help.solutionModerationChanged", context: { postId: answer.id, before: answer.solutionModerationStatus, after } }; }
      }
      finishSignal(row, actorId, status);
      recordReview(status, effect);
      return status;
    },
  };
}
