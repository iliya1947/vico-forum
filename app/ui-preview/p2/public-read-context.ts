import { ForumStorageUnavailableError } from "../../../db/forum-storage-error";
import { RouterContextProvider } from "react-router";
import type { ForumReader, ForumNotificationSummary, ForumReplyNotificationSummary, ForumTopicPage } from "../../../db/forum-repository";
import type { AuthorizationCapability } from "../../../db/authorization-service";
import { forumReaderContext } from "../../forum/request-context";
import { registryLoaderContext } from "../../localization/request-context";
import { createRequestRegistryLoader, RegistryConnectionUnavailableError } from "../../localization/persistent-registry";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import type { PreviewRawBaseline } from "./raw-baseline";
import type { P2SettingsState } from "./settings-state";
import { asc, desc, titleRevision, bodyRevision, createP2ForumState, type P2ForumState, type Topic } from "./forum-state";

import { createP2HelpReader, type HelpReader } from "./help-reader";

type Settings = Pick<P2SettingsState, "readPresence" | "showOnline">;
type OrdinaryReader = Omit<ForumReader, keyof HelpReader>;
// One typed representative capability per selected failure, never a route override.
export type P2ForumReadFault = "readHomepage" | "readTopicWatch" | "readTopicBlockedAuthors"
  | "readOnlinePresence" | "readNotifications" | "readProfile" | "searchMentionableUsers"
  | "searchHelpSolutionsSimilar" | "readHelpSignal";


function keyset<T extends { id: string }>(rows: T[], date: (item: T) => Date,
  before?: { createdAt: Date; targetId: string }) {
  const sorted = rows.sort((a, b) => date(b).getTime() - date(a).getTime() || b.id.localeCompare(a.id))
    .filter(item => !before || date(item) < before.createdAt
      || (date(item).getTime() === before.createdAt.getTime() && item.id < before.targetId));
  const items = sorted.slice(0, 50);
  const last = items.at(-1);
  return { items, next: sorted.length > 50 && last ? { createdAt: date(last), targetId: last.id } : null };
}

export function createP2ForumReader(baseline: PreviewRawBaseline, settings?: Settings,
  state: P2ForumState = createP2ForumState(baseline), authorization?: AuthorizationCapability,
  fault?: P2ForumReadFault): ForumReader {
  const requireStorage = (operation: P2ForumReadFault) => {
    if (fault === operation) throw new ForumStorageUnavailableError();
  };
  const topics = () => [...state.topics.values()].filter(row => !row.hidden);
  const order = (a: { sortPosition: string }, b: { sortPosition: string }) => BigInt(a.sortPosition) < BigInt(b.sortPosition) ? -1 : BigInt(a.sortPosition) > BigInt(b.sortPosition) ? 1 : 0;
  const ordinarySections = () => state.sections.filter(row => row.id !== HELP_SOLUTIONS_SERVICE_SECTION_ID)
    .sort(order).map(({ id, name, categoryId }) => ({ id, name, categoryId }));
  const inSection = (id: string) => topics().filter(row => row.sectionId === id);
  const activityOrder = (a: Topic, b: Topic) => state.activity(b).getTime() - state.activity(a).getTime() || b.id.localeCompare(a.id);
  const basic = (row: Topic) => ({ id: row.id, title: row.title, ...state.author(row.authorId) });
  const summary = (row: Topic) => ({ ...basic(row), ...state.discoveryLocation(row) });
  const publicFields = (row: Topic) => ({ ...summary(row), postCount: state.visibleThread(row.id).length, tags: state.topicTags(row) });
  const sectionSummary = (row: Topic) => ({ ...basic(row), activityAt: state.activity(row) });
  const categoryOrder = () => [...state.categories].sort((a, b) =>
    Number(b.id === HELP_SOLUTIONS_CATEGORY_ID) - Number(a.id === HELP_SOLUTIONS_CATEGORY_ID) || order(a, b))
    .map(({ id, name }) => ({ id, name }));
  const ordinary = (kind: string) => kind === "reply" || kind === "mention";
  const notices = (id: string) => [...state.notifications.values()].filter(row => row.recipientId === id)
    .sort((a, b) => Number(a.readAt !== null) - Number(b.readAt !== null) || desc(a, b));
  function replyNotice(row: ReturnType<typeof notices>[number]): ForumReplyNotificationSummary {
    if (row.kind !== "reply" && row.kind !== "mention") throw new Error("not a reply notification");
    const common = { id: row.id, kind: row.kind, createdAt: row.createdAt, readAt: row.readAt };
    const post = row.postId && state.visiblePost(row.postId);
    const topic = row.topicId && state.visibleTopic(row.topicId);
    if (!post || !topic || post.topicId !== topic.id || !row.actorId) return {
      ...common, unavailable: true, actorName: null, topicId: null, topicTitle: null, postId: null,
    };
    const actor = state.publicUser(row.actorId);
    return { ...common, actorName: actor.name, ...(actor.kind === "deleted" ? { actorIdentityKind: "deleted" as const } : {}),
      topicId: topic.id, topicTitle: topic.title, postId: post.id };
  }
  const configured: OrdinaryReader = {
    async listCategories() {
      return categoryOrder().map(row => ({ ...row, sectionCount: ordinarySections().filter(section => section.categoryId === row.id).length }));
    },
    async readAdminOverviewCounts() {
      return { categories: state.categories.length, sections: ordinarySections().length, topics: state.topics.size, posts: state.posts.size };
    },
    async readHomepage() {
      requireStorage("readHomepage");
      return categoryOrder().map(row => {
        const sections = ordinarySections().filter(section => section.categoryId === row.id).map(section => ({
          id: section.id, name: section.name, topicCount: inSection(section.id).length,
          messageCount: inSection(section.id).reduce((sum, topic) => sum + state.visibleThread(topic.id).length, 0),
        }));
        const related = topics().filter(topic => state.location(topic).category.id === row.id);
        return { ...row, sectionCount: sections.length, topicCount: related.length,
          messageCount: related.reduce((sum, topic) => sum + state.visibleThread(topic.id).length, 0), sections };
      });
    },
    async readCategory(id, pinnedTopicsPerSection = 10) {
      if (!Number.isInteger(pinnedTopicsPerSection) || pinnedTopicsPerSection < 1 || pinnedTopicsPerSection > 10) throw new RangeError("invalid pin limit");
      const category = state.categories.find(row => row.id === id);
      if (!category) return undefined;
      return { id: category.id, name: category.name, sections: ordinarySections().filter(row => row.categoryId === id).map(row => {
        const related = inSection(row.id);
        return { id: row.id, name: row.name, topicCount: related.length,
          postCount: related.reduce((sum, topic) => sum + state.visibleThread(topic.id).length, 0),
          latestTopics: [...related].sort(activityOrder).slice(0, 6).map(sectionSummary),
          pinnedTopics: related.filter(topic => topic.isPinned).sort((a, b) =>
            (b.pinnedAt?.getTime() ?? 0) - (a.pinnedAt?.getTime() ?? 0)
            || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0))
            .slice(0, pinnedTopicsPerSection).map(sectionSummary) };
      }) };
    },
    async readSection(id) {
      const section = ordinarySections().find(row => row.id === id);
      if (!section) return undefined;
      const category = state.categories.find(row => row.id === section.categoryId);
      if (!category) throw new Error("preview section has no category");
      return { id, name: section.name, category: { id: category.id, name: category.name },
        topics: inSection(id).sort(asc).map(row => ({ id: row.id, title: titleRevision(row), ...state.author(row.authorId),
          postCount: state.visibleThread(row.id).length, createdAt: row.createdAt, isPinned: row.isPinned, tags: state.topicTags(row) })) };
    },
    async readTopicPage(id): Promise<ForumTopicPage | undefined> {
      const topic = state.visibleTopic(id);
      if (!topic) return undefined;
      const place = state.location(topic);
      const duplicate = state.duplicates.get(id);
      const originalId = duplicate?.originalId ?? topic.duplicateOf;
      const original = originalId && state.visibleTopic(originalId);
      return { id, sectionId: topic.sectionId, authorId: topic.authorId, title: titleRevision(topic),
        isSolved: topic.isSolved, isClosed: topic.isClosed, closureVersion: topic.closureVersion,
        visibilityVersion: topic.visibilityVersion, bestAnswerPostId: topic.bestAnswerPostId,
        createdAt: topic.createdAt, needsDetails: topic.needsDetails,
        duplicateOf: original ? { id: original.id, title: original.title } : originalId ? { id: "", title: "", unavailable: true } : null,
        ...(duplicate ? { duplicateRelationshipId: duplicate.id } : {}),
        duplicateDisputed: Boolean(duplicate?.appeal) || topic.duplicateDisputed, ...state.author(topic.authorId),
        isPinned: topic.isPinned, section: { ...place.section, category: place.category }, tags: state.topicTags(topic),
        posts: state.thread(id).map(post => {
          const common = { id: post.id, topicId: post.topicId, parentPostId: post.parentPostId, createdAt: post.createdAt };
          if (post.hidden) return { ...common, kind: "hidden" as const };
          return { ...common, authorId: post.authorId, visibilityVersion: post.visibilityVersion,
            solutionModerationStatus: post.solutionModerationStatus, solutionOutdatedReason: post.solutionOutdatedReason,
            solutionOutdatedReasonKind: post.solutionOutdatedReasonKind, body: bodyRevision(post),
            ...state.author(post.authorId), authorImage: state.publicUser(post.authorId).image, editedAt: post.editedAt,
            attachments: state.attachments.publishedAttachments(post.id).map(({ id, fileName, byteSize, detectedType }) => ({ id, fileName, byteSize, detectedType })) };
        }) };
    },
    async readPostLocation(id) {
      const post = state.visiblePost(id);
      return post ? { topicId: post.topicId, authorId: post.authorId } : undefined;
    },
    async readPostHistory(postId, topicId) {
      if (state.visiblePost(postId)?.topicId !== topicId) return [];
      return [...state.revisions.values()].filter(row => row.kind === "post-body" && row.contentId === postId).sort(desc)
        .map(({ id, authorId, originalContent, sourceLocale, createdAt }) => ({
          id, authorId, ...state.author(authorId), originalContent, sourceLocale, createdAt,
        }));
    },
    async readTopicPinState(id) { return state.visibleTopic(id)?.isPinned ?? false; },
    async readPopular(referenceTime = state.clock(), limit = 10) {
      const rank = (days: number) => topics().flatMap(row => {
        const related = state.visibleThread(row.id).filter(post => post.createdAt.getTime() >= referenceTime.getTime() - days * 86400000);
        return related.length ? [{ ...basic(row), activityCount: related.length, latestActivityAt: related.at(-1)!.createdAt }] : [];
      }).sort((a, b) => b.activityCount - a.activityCount || b.latestActivityAt.getTime() - a.latestActivityAt.getTime() || b.id.localeCompare(a.id)).slice(0, limit);
      return { "24h": rank(1), "7d": rank(7), "30d": rank(30) };
    },
    async readUnanswered() {
      return topics().filter(row => !row.isSolved && state.thread(row.id).length && state.replyCount(row.id) === 0).sort(desc)
        .map(row => ({ ...summary(row), sourceLocale: row.sourceLocale, createdAt: row.createdAt }));
    },
    async readTags() {
      return [...state.tags.values()].map(row => ({ ...row, topicCount: topics().filter(topic => topic.tags.includes(row.key)).length }))
        .filter(row => row.topicCount > 0).sort((a, b) => a.name.localeCompare(b.name));
    },
    async readTag(key) {
      const tag = state.tags.get(key);
      const related = topics().filter(row => row.tags.includes(key));
      if (!tag || !related.length) return undefined;
      return { tag: { ...tag }, topics: related.sort(desc)
        .map(row => ({ ...publicFields(row), createdAt: row.createdAt })) };
    },
    async search(query, limit = 50) {
      const term = query.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
      if (!term) return [];
      const matches = (value: string) => value.toLowerCase().includes(term);
      return topics().map(row => ({ row, rank: matches(row.title) ? 3 : state.topicTags(row).some(tag => matches(tag.name) || matches(tag.key)) ? 2
        : state.visibleThread(row.id).some(post => matches(post.body)) ? 1 : 0 }))
        .filter(item => item.rank).sort((a, b) => b.rank - a.rank || activityOrder(a.row, b.row)).slice(0, limit)
        .map(({ row }) => ({ ...publicFields(row), sourceLocale: row.sourceLocale, activityAt: state.activity(row) }));
    },
    async readProfile(id) {
      requireStorage("readProfile");
      const user = state.user(id);
      if (!user) return undefined;
      const identity = state.publicUser(id);
      const role = authorization ? (await authorization.forUser(id).resolve()).role : (() => {
        const roleId = baseline.assignments.find(row => row.userId === id)?.roleId ?? "user";
        return { slug: roleId, displayName: { user: "User", moderator: "Moderator", admin: "Administrator" }[roleId], isSystem: true };
      })();
      return { id, name: identity.name, image: identity.image, bio: identity.bio, githubUrl: identity.githubUrl, websiteUrl: identity.websiteUrl,
        joinedAt: user.identity.createdAt, role: { slug: role.slug, displayName: role.displayName, isSystem: role.isSystem },
        messageCount: [...state.posts.values()].filter(post => post.authorId === id && state.visiblePost(post.id)).length,
        bestAnswerCount: topics().filter(row => row.bestAnswerPostId && state.visiblePost(row.bestAnswerPostId)?.authorId === id).length,
        ...(identity.kind === "deleted" ? { identityKind: "deleted" as const } : {}) };
    },
    async readOnlinePresence() {
      requireStorage("readOnlinePresence");
      const cutoff = state.clock().getTime() - 5 * 60000;
      const rows = (settings?.readPresence() ?? baseline.domains.presence)
        .filter(row => row.seenAt.getTime() >= cutoff
          && state.user(row.userId)?.state.status === "active"
          && (settings ? settings.showOnline(row.userId) : baseline.domains.privacy.find(item => item.userId === row.userId)?.showOnline !== false))
        .sort((a, b) => b.seenAt.getTime() - a.seenAt.getTime() || a.userId.localeCompare(b.userId));
      return { count: rows.length, members: rows.slice(0, 12).map(row => {
        const identity = state.publicUser(row.userId);
        return { id: identity.id, name: identity.name, image: identity.image };
      }) };
    },
    async searchMentionableUsers(query) {
      requireStorage("searchMentionableUsers");
      const term = query.trim().toLowerCase();
      if (!term || term.length > 64) return [];
      return state.allUsers().filter(row => row.state.status === "active" && row.identity.name.toLowerCase().includes(term))
        .sort((a, b) => a.identity.name.localeCompare(b.identity.name) || a.identity.id.localeCompare(b.identity.id))
        .slice(0, 8).map(row => ({ id: row.identity.id, name: row.identity.name }));
    },
    async readTopicReadState(userId, topicId) { return state.readState(userId, topicId); },
    async readUnreadForUser(userId) {
      return topics().flatMap(row => {
        const marker = state.readState(userId, row.id);
        if (!marker || marker.state === "read" || !marker.firstUnreadPostId || !marker.latestPostId) return [];
        const rows = state.visibleThread(row.id);
        const index = rows.findIndex(post => post.id === marker.firstUnreadPostId);
        return [{ ...summary(row), state: marker.state, firstUnreadPostId: marker.firstUnreadPostId, latestPostId: marker.latestPostId,
          unreadCount: rows.length - index, activityAt: rows.at(-1)!.createdAt }];
      }).sort((a, b) => b.activityAt.getTime() - a.activityAt.getTime() || b.id.localeCompare(a.id));
    },
    async readTopicWatch(userId, topicId) { requireStorage("readTopicWatch"); return state.watches.some(row => row.userId === userId && row.topicId === topicId); },
    async readTopicMute(userId, topicId) { return state.mutes.some(row => row.userId === userId && row.topicId === topicId); },
    async readUserBlock(userId, blockedUserId) { return state.blocks.some(row => row.userId === userId && row.blockedUserId === blockedUserId); },
    async readTopicBlockedAuthors(userId, topicId) {
      requireStorage("readTopicBlockedAuthors");
      return [...new Set(state.visibleThread(topicId).filter(post => state.blocks.some(row => row.userId === userId && row.blockedUserId === post.authorId)).map(post => post.authorId))];
    },
    async readTopicBookmark(userId, topicId) { return state.bookmarks.some(row => row.userId === userId && row.topicId === topicId); },
    async readTopicBookmarks(userId, before) {
      const rows = state.bookmarks.filter(row => row.userId === userId).map(row => {
        const topic = state.visibleTopic(row.topicId);
        return topic ? { ...summary(topic), savedAt: row.savedAt } : { id: row.topicId, savedAt: row.savedAt, unavailable: true as const };
      });
      const result = keyset(rows, row => row.savedAt, before && { createdAt: before.savedAt, targetId: before.topicId });
      return { items: result.items, next: result.next && { savedAt: result.next.createdAt, topicId: result.next.targetId } };
    },
    async readMutedTopics(userId, before) {
      const rows = state.mutes.filter(row => row.userId === userId).map(row => {
        const topic = state.visibleTopic(row.topicId);
        return topic ? { ...summary(topic), mutedAt: row.createdAt } : { id: row.topicId, mutedAt: row.createdAt, unavailable: true as const };
      });
      return keyset(rows, row => row.mutedAt, before);
    },
    async readBlockedUsers(userId, before) {
      return keyset(state.blocks.filter(row => row.userId === userId).map(row => {
        const identity = state.publicUser(row.blockedUserId);
        return { id: identity.id, name: identity.name, blockedAt: row.createdAt,
          ...(identity.kind === "deleted" ? { identityKind: "deleted" as const } : {}) };
      }), row => row.blockedAt, before);
    },
    async readNotifications(userId, page) {
      requireStorage("readNotifications");
      if (!Number.isSafeInteger(page) || page < 0 || page > 10000) throw new RangeError("invalid page");
      const rows = notices(userId);
      const items = rows.slice(page * 50, (page + 1) * 50).map((row): ForumNotificationSummary => {
        if (ordinary(row.kind)) {
          const { unavailable, ...reply } = replyNotice(row);
          return { ...reply, ...(unavailable === true ? { unavailable: true as const } : {}), caseId: null, appealId: null };
        }
        return {
          id: row.id, kind: row.kind, actorName: null, topicId: null, topicTitle: null, postId: null,
          caseId: row.caseId, appealId: row.appealId ?? null, createdAt: row.createdAt, readAt: row.readAt,
        };
      });
      return { items, total: rows.length, page, hasMore: rows.length > (page + 1) * 50 };
    },
    async countUnreadNotifications(userId) { return notices(userId).filter(row => row.readAt === null).length; },
    async readReplyNotifications(userId, limit = 50) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new RangeError("invalid notification limit");
      return notices(userId).filter(row => ordinary(row.kind)).slice(0, limit).map(replyNotice);
    },
    async countUnreadReplyNotifications(userId) { return notices(userId).filter(row => ordinary(row.kind) && row.readAt === null).length; },
  };
  return { ...configured, ...createP2HelpReader(state, fault === "searchHelpSolutionsSimilar" || fault === "readHelpSignal" ? fault : undefined) };
}

export function createP2PublicReadContext(baseline: PreviewRawBaseline, settings?: Settings,
  state?: P2ForumState, authorization?: AuthorizationCapability, registryUnavailable = false,
  context = new RouterContextProvider(), fault?: P2ForumReadFault): RouterContextProvider {
  context.set(forumReaderContext, createP2ForumReader(baseline, settings, state, authorization, fault));
  context.set(registryLoaderContext, createRequestRegistryLoader({
    readAll: async () => {
      if (registryUnavailable) throw new RegistryConnectionUnavailableError();
      return baseline.domains.locales.filter(locale => locale.tag !== "en").map(locale => ({
        tag: locale.tag, translationStatus: locale.translationStatus, publicationStatus: locale.publicationStatus,
        direction: locale.direction, fallbackChain: [...locale.fallbackChain], aliases: [...(locale.aliases ?? [])],
        matchTags: [...(locale.matchTags ?? [])], nativeName: locale.nativeName, presentationMetadata: { ...locale.presentationMetadata },
      }));
    },
  }));
  return context;
}
