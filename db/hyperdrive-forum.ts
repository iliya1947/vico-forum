import type {OwnerOperationalFactSink} from "../app/observability/operational-facts";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Client } from "pg";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import {
  bestEffortDiscardClient,
  createWebClient,
  isPostgresConnectionTimeout,
  isPostgresQueryTimeout,
} from "./postgres-deadlines";
import type { ProfileFields } from "../app/forum/profile";
import type { AuthorizationCapability } from "./authorization-service";
import type { ForumReader, HelpDuplicateOperation } from "./forum-repository";
import type {
  HelpDuplicateAppealResolution,
  HelpSignalKind,
  HelpSignalResolution,
  HelpSignalStatus,
  HelpSolutionModerationStatus,
  SolutionManagementScope,
} from "./forum-repository";
import { DrizzleForumRepository, helpSignalReviewPermission } from "./forum-repository";
import { ForumService, type SourceLocaleCorrectionScope } from "./forum-service";
import { forumWritePolicy, type ForumWritePolicy } from "./forum-write-policy";
import { assertNoActiveUserMeasureRestriction } from "./user-measure-policy";

export interface ForumWriter {
  setTopicWatch(input: { topicId: string; actorId: string; watching: boolean }): Promise<boolean>;
  setTopicMute(input: { topicId: string; actorId: string; muted: boolean }): Promise<boolean>;
  setUserBlock(input: { actorId: string; blockedUserId: string; blocked: boolean }): Promise<boolean>;
  setTopicBookmark(input: { topicId: string; actorId: string; bookmarked: boolean }): Promise<boolean>;
  editOwnTopicTitle(input: {
    topicId: string; actorId: string; expectedRevisionId: string; title: string;
  }): Promise<import("./forum-repository").ForumRevisionContent>;
  updateProfile(input: { actorId: string; fields: ProfileFields }): Promise<void>;
  recordOnlinePresence(userId: string): Promise<void>;
  createTopic(input: { sectionId: string; authorId: string; title: string; body: string; tags?: string[]; draftId?: string; attachmentIds?: string[] }): Promise<{ topicId: string }>;
  editPublishedPost(input: {
    topicId: string; postId: string; actorId: string;
    expectedRevisionId: string; body: string;
    draftId: string; attachmentIds: string[]; retainedAttachmentIds?: string[];
  }): Promise<void>;
  createReply(input: { topicId: string; authorId: string; body: string; parentPostId?: string | null; draftId?: string; attachmentIds?: string[] }): Promise<{ postId: string }>;
  markTopicSolved(input: { topicId: string; actorId: string; scope: SolutionManagementScope }): Promise<void>;
  selectBestAnswer(input: { topicId: string; postId: string; actorId: string; scope: SolutionManagementScope }): Promise<{ topicAuthorId: string; isSolved: boolean }>;
  setHelpSolutionModeration(input: { topicId: string; status: HelpSolutionModerationStatus | null; outdatedReason?: string | null; actorId: string; expectedBestAnswerPostId: string }): Promise<void>;
  confirmHelpDuplicate(input: { topicId: string; originalTopicId: string; actorId: string }): Promise<void>;
  removeHelpDuplicate(input: { topicId: string; actorId: string; expectedRelationshipId: string }): Promise<void>;
  appealHelpDuplicate(input: { topicId: string; actorId: string; explanation: string; expectedRelationshipId: string }): Promise<void>;
  resolveHelpDuplicateAppeal(input: { topicId: string; actorId: string; resolution: HelpDuplicateAppealResolution; expectedAppealId: string }): Promise<void>;
  createHelpSignal(input: { kind: HelpSignalKind; topicId: string; actorId: string; explanation?: string | null; proposedOriginalTopicId?: string | null }): Promise<{ id: string }>;
  withdrawHelpSignal(input: { signalId: string; topicId: string; actorId: string }): Promise<void>;
  resolveHelpSignal(input: { signalId: string; actorId: string; resolution: HelpSignalResolution }): Promise<HelpSignalStatus>;
  correctTopicTitleSourceLocale(input: { topicId: string; expectedRevisionId: string; sourceLocale: string; actorId: string; scope: SourceLocaleCorrectionScope }): Promise<void>;
  correctPostBodySourceLocale(input: { topicId: string; postId: string; expectedRevisionId: string; sourceLocale: string; actorId: string; scope: SourceLocaleCorrectionScope }): Promise<void>;
  advanceTopicReadState(input: { userId: string; topicId: string; postId: string }): Promise<void>;
  markReplyNotificationRead(input: { userId: string; notificationId: string }): Promise<import("./forum-repository").ForumReplyNotificationTarget>;
  markNotificationRead(input:{userId:string;notificationId:string}):Promise<import("./forum-repository").ForumNotificationTarget>;
  setTopicVisibility(input: {
    topicId: string; actorId: string; hidden: boolean; expectedVisibilityVersion: number;
    expectedRevisionId: string; reason: string;
  }): Promise<{ hidden: boolean; visibilityVersion: number; changed: boolean }>;
  setPostVisibility(input: {
    topicId: string; postId: string; actorId: string; hidden: boolean; expectedVisibilityVersion: number;
    expectedRevisionId: string; reason: string;
  }): Promise<{ hidden: boolean; visibilityVersion: number; changed: boolean }>;
  setTopicClosed(input: {
    topicId: string; actorId: string; isClosed: boolean; expectedClosureVersion: number;
  }): Promise<{ isClosed: boolean; closureVersion: number; changed: boolean }>;
  pinTopic(input: { topicId: string; actorId: string }): Promise<void>;
  unpinTopic(input: { topicId: string; actorId: string }): Promise<void>;
}

export class ForumStorageUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super("forum storage unavailable", options);
    this.name = "ForumStorageUnavailableError";
  }
}

type ClientFactory = () => Client;

/** Protected command preparation, not a public forum-read capability.
 * Duplicate appeal review retains its native permission even for hidden topics,
 * but exposes only the exact lifecycle metadata, never private content. */
export function createHyperdriveHelpDuplicateReader(connectionString: string, authorization: AuthorizationCapability) {
  return {
    async prepare(actorId: string, op: HelpDuplicateOperation, topicId: string, originalId: string | null, appealId: string | null) {
      if (!await authorization.forUser(actorId).has("forum.helpDuplicate.manage")) return undefined;
      const client = createWebClient(connectionString);
      try {
        await client.connect();
        return await new DrizzleForumRepository(drizzle(client)).readHelpDuplicatePreparation(op, topicId, originalId, appealId);
      } catch (error) {
        if (isForumStorageAvailabilityFailure(error)) throw new ForumStorageUnavailableError({ cause: error });
        throw error;
      } finally {
        bestEffortDiscardClient(client);
      }
    },
  };
}

/** Protected inspection uses the immutable canonical signal kind for permission,
 * before reading any explanation or review metadata. */
export function createHyperdriveHelpSignalReader(connectionString: string, authorization: AuthorizationCapability) {
  return {
    async prepare(actorId: string, topicId: string, signalId: string, resolution: HelpSignalResolution) {
      const client = createWebClient(connectionString);
      try {
        await client.connect();
        const repository = new DrizzleForumRepository(drizzle(client));
        const kind = await repository.readHelpSignalKind(topicId, signalId);
        if (!kind || !await authorization.forUser(actorId).has(helpSignalReviewPermission(kind))) return undefined;
        const state = await repository.readHelpSignalPreparation(topicId, signalId, resolution);
        return state?.signalKind === kind ? state : undefined;
      } catch (error) {
        if (isForumStorageAvailabilityFailure(error)) throw new ForumStorageUnavailableError({ cause: error });
        throw error;
      } finally {
        bestEffortDiscardClient(client);
      }
    },
  };
}

/** Creates the public forum read capability exposed to one Worker request. */
export function createHyperdriveForumReader(
  connectionString: string,
  clientFactory: ClientFactory = () => createWebClient(connectionString),
): ForumReader & Pick<DrizzleForumRepository,
  "readHelpPreparation" | "searchTopicsPage" | "readTopicPostsPage" | "readPostHistoryPage" | "readTopicFlagPreparation" | "readTopicSolutionPreparation" | "readSourceLocalePreparation" | "readHelpModerationPreparation"
> {
  async function read<T>(operation: (repository: DrizzleForumRepository) => Promise<T>): Promise<T> {
    const client = clientFactory();
    try {
      await client.connect();
      return await operation(new DrizzleForumRepository(drizzle(client)));
    } catch (error) {
      if (isForumStorageAvailabilityFailure(error)) {
        throw new ForumStorageUnavailableError({ cause: error });
      }
      throw error;
    } finally {
      bestEffortDiscardClient(client);
    }
  }

  return {
    searchMentionableUsers: (query) => read((repository) => repository.searchMentionableUsers(query)),
    readOnlinePresence: () => read((repository) => repository.readOnlinePresence()),
    readProfile: (userId) => read((repository) => repository.readProfile(userId)),
    listCategories: () => read((repository) => repository.listCategories()),
    readAdminOverviewCounts: () => read((repository) => repository.readAdminOverviewCounts()),
    readHomepage: () => read((repository) => repository.readHomepage()),
    readPopular: (referenceTime, limitPerPeriod) => read((repository) => repository.readPopular(referenceTime, limitPerPeriod)),
    readUnanswered: () => read((repository) => repository.readUnanswered()),
    readTags: () => read((repository) => repository.readTags()),
    readTag: (key) => read((repository) => repository.readTag(key)),
    search: (query, limit) => read((repository) => repository.search(query, limit)),
    searchTopicsPage: (query, before) => read((repository) => repository.searchTopicsPage(query, before)),
    readUnreadForUser: (userId) => read((repository) => repository.readUnreadForUser(userId)),
    readTopicReadState: (userId, topicId) => read((repository) => repository.readTopicReadState(userId, topicId)),
    readTopicWatch: (userId, topicId) => read((repository) => repository.readTopicWatch(userId, topicId)),
    readTopicMute: (userId, topicId) => read((repository) => repository.readTopicMute(userId, topicId)),
    readMutedTopics: (userId, before) => read((repository) => repository.readMutedTopics(userId, before)),
    readBlockedUsers: (userId, before) => read((repository) => repository.readBlockedUsers(userId, before)),
    readUserBlock: (userId, blockedUserId) => read((repository) => repository.readUserBlock(userId, blockedUserId)),
    readTopicBlockedAuthors: (userId, topicId) => read((repository) => repository.readTopicBlockedAuthors(userId, topicId)),
    readTopicBookmark: (userId, topicId) => read((repository) => repository.readTopicBookmark(userId, topicId)),
    readTopicBookmarks: (userId, before) => read((repository) => repository.readTopicBookmarks(userId, before)),
    readNotifications:(userId,page)=>read(repo=>repo.readNotifications(userId,page)),
    countUnreadNotifications:userId=>read(repo=>repo.countUnreadNotifications(userId)),
    readReplyNotifications: (userId, limit) => read((repository) => repository.readReplyNotifications(userId, limit)),
    countUnreadReplyNotifications: (userId) => read((repository) => repository.countUnreadReplyNotifications(userId)),
    readTopicPinState: (topicId) => read((repository) => repository.readTopicPinState(topicId)),
    readTopicFlagPreparation: (topicId) => read((repository) => repository.readTopicFlagPreparation(topicId)),
    readTopicSolutionPreparation: (topicId, postId) => read((repository) => repository.readTopicSolutionPreparation(topicId, postId)),
    readHelpModerationPreparation: (topicId, status) => read((repository) => repository.readHelpModerationPreparation(topicId, status)),
    readSourceLocalePreparation: (topicId, postId) => read((repository) => repository.readSourceLocalePreparation(topicId, postId)),
    readHelpSolutionsAll: (filters) => read((repository) => repository.readHelpSolutionsAll(filters)),
    readHelpSolutionsOpen: (filters) => read((repository) => repository.readHelpSolutionsOpen(filters)),
    readHelpSolutionsActive: (filters) => read((repository) => repository.readHelpSolutionsActive(filters)),
    readHelpSolutionsNeedsAttention: (filters, visibility) => read((repository) => repository.readHelpSolutionsNeedsAttention(filters, visibility)),
    readHelpAttentionCases: (group, visibility, page, mixedPage) => read((repository) => repository.readHelpAttentionCases(group, visibility, page, mixedPage)),
    readHelpAttentionCounts: (visibility) => read((repository) => repository.readHelpAttentionCounts(visibility)),
    readHelpSolutionsSolved: (filters) => read((repository) => repository.readHelpSolutionsSolved(filters)),
    readHelpSolutionsMine: (userId, filters) => read((repository) => repository.readHelpSolutionsMine(userId, filters)),
    readHelpSolutionsWantToHelp: (userId, filters) => read((repository) => repository.readHelpSolutionsWantToHelp(userId, filters)),
    readHelpSolutionsForMe: (userId, filters) => read((repository) => repository.readHelpSolutionsForMe(userId, filters)),
    searchHelpSolutionsSimilar: (query, limit) => read((repository) => repository.searchHelpSolutionsSimilar(query, limit)),
    readPendingHelpDuplicateAppeal: (topicId) => read((repository) => repository.readPendingHelpDuplicateAppeal(topicId)),
    readHelpPreparation: (topicId, originalTopicId) => read(repository => repository.readHelpPreparation(topicId, originalTopicId)),
    readHelpSignal: (id) => read((repository) => repository.readHelpSignal(id)),
    readCategory: (id, pinnedTopicsPerSection) => read((repository) => repository.readCategory(id, pinnedTopicsPerSection)),
    readSection: (id) => read((repository) => repository.readSection(id)),
    readTopicPage: (id) => read((repository) => repository.readTopicPage(id)),
    readTopicPostsPage: (id, after, size, attachmentSize) => read((repository) => repository.readTopicPostsPage(id, after, size, attachmentSize)),
    readPostHistory: (postId, topicId) => read((repository) => repository.readPostHistory(postId, topicId)),
    readPostHistoryPage: (postId, topicId, before, revisionId) => read((repository) => repository.readPostHistoryPage(postId, topicId, before, revisionId)),
    readPostLocation: (postId) => read((repository) => repository.readPostLocation(postId)),
  };
}

/** Creates the forum mutation capability exposed to one Worker request. */
export function createHyperdriveForumWriter(
  connectionString: string,
  clientFactory: ClientFactory = () => createWebClient(connectionString),
  writePolicy: ForumWritePolicy = forumWritePolicy,
  measureAdmission: typeof assertNoActiveUserMeasureRestriction = assertNoActiveUserMeasureRestriction,
  operational?:OwnerOperationalFactSink,
  ownerUserId?: string,
): ForumWriter {
  async function write<T>(operation: (service: ForumService) => Promise<T>): Promise<T> {
    const client = clientFactory();
    try {
      await client.connect();
      return await operation(new ForumService(new DrizzleForumRepository(drizzle(client), writePolicy, measureAdmission,operational,ownerUserId)));
    } catch (error) {
      if (isForumStorageAvailabilityFailure(error)) throw new ForumStorageUnavailableError({ cause: error });
      throw error;
    } finally {
      bestEffortDiscardClient(client);
    }
  }

  async function writeCorrection<T>(
    operation: (service: ForumService) => Promise<T>,
  ): Promise<T> {
    try {
      return await write(operation);
    } catch (error) {
      if (isForumStorageAvailabilityFailure(error)) {
        throw new ForumStorageUnavailableError({ cause: error });
      }
      throw error;
    }
  }

  return {
    recordOnlinePresence: async (userId) => {
      const client = clientFactory();
      try {
        await client.connect();
        await new DrizzleForumRepository(drizzle(client)).recordOnlinePresence(userId);
      } catch (error) {
        if (isForumStorageAvailabilityFailure(error)) throw new ForumStorageUnavailableError({ cause: error });
        throw error;
      } finally { bestEffortDiscardClient(client); }
    },
    editOwnTopicTitle: (input) => writeCorrection((forum) => forum.editOwnTopicTitle(input)),
    setTopicWatch: (input) => write((forum) => forum.setTopicWatch(input)),
    setTopicMute: (input) => write((forum) => forum.setTopicMute(input)),
    setUserBlock: (input) => write((forum) => forum.setUserBlock(input)),
    setTopicBookmark: (input) => write((forum) => forum.setTopicBookmark(input)),
    updateProfile: async ({ actorId, fields }) => {
      const client = clientFactory();
      try {
        await client.connect();
        await new DrizzleForumRepository(drizzle(client), writePolicy, measureAdmission).updateProfile(actorId, fields);
      } catch (error) {
        if (isForumStorageAvailabilityFailure(error)) throw new ForumStorageUnavailableError({ cause: error });
        throw error;
      } finally { bestEffortDiscardClient(client); }
    },
    createTopic: ({ sectionId, authorId, title, body, tags = [], draftId, attachmentIds }) => write(async (forum) => {
      const topicId = crypto.randomUUID();
      const created = await forum.createTopicWithInitialPost({
        id: topicId,
        sectionId,
        authorId,
        publishedDraft: {
          contextKey: sectionId === "help-solutions-questions" ? "help:new" : `section:${sectionId}:new`,
          ...(draftId !== undefined ? { draftId } : {}),
          ...(attachmentIds !== undefined ? { attachmentIds } : {}),
        },
        titleRevision: { id: crypto.randomUUID(), originalContent: title, sourceLocale: "und" },
        tags: tags.map((name) => ({ key: name, name })),
        initialPost: {
          id: crypto.randomUUID(), topicId, authorId,
          bodyRevision: { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" },
        },
      });
      return { topicId: created.topic.id };
    }),
    editPublishedPost: ({ topicId, postId, actorId, expectedRevisionId, body, draftId, attachmentIds, retainedAttachmentIds }) =>
      writeCorrection((forum) => forum.editPublishedPost({
        topicId, postId, actorId, expectedRevisionId, body,
        draftId, attachmentIds, retainedAttachmentIds,
      })),
    createReply: ({ topicId, authorId, body, parentPostId = null, draftId, attachmentIds }) => write(async (forum) => {
      const postId = crypto.randomUUID();
      const created = await forum.createPost({
        id: postId, topicId, authorId, parentPostId,
        publishedDraft: {
          contextKey: `topic:${topicId}:reply`,
          ...(draftId !== undefined ? { draftId } : {}),
          ...(attachmentIds !== undefined ? { attachmentIds } : {}),
        },
        bodyRevision: { id: crypto.randomUUID(), originalContent: body, sourceLocale: "und" },
      });
      return { postId: created.id };
    }),
    markTopicSolved: ({ topicId, actorId, scope }) => write((forum) => forum.markTopicSolved(topicId, actorId, scope)),
    selectBestAnswer: ({ topicId, postId, actorId, scope }) => write((forum) => forum.selectBestAnswer(topicId, postId, actorId, scope)),
    setHelpSolutionModeration: ({ topicId, status, outdatedReason = null, actorId, expectedBestAnswerPostId }) => writeCorrection(async (forum) => {
      await forum.setHelpSolutionModeration(topicId, status, outdatedReason, actorId, expectedBestAnswerPostId);
    }),
    confirmHelpDuplicate: ({ topicId, originalTopicId, actorId }) => writeCorrection(async (forum) => {
      await forum.confirmHelpDuplicate(topicId, originalTopicId, actorId);
    }),
    removeHelpDuplicate: ({ topicId, actorId, expectedRelationshipId }) => writeCorrection(async (forum) => {
      await forum.removeHelpDuplicate(topicId, actorId, expectedRelationshipId);
    }),
    appealHelpDuplicate: ({ topicId, actorId, explanation, expectedRelationshipId }) => writeCorrection(async (forum) => {
      await forum.appealHelpDuplicate(topicId, actorId, explanation, expectedRelationshipId);
    }),
    resolveHelpDuplicateAppeal: ({ topicId, actorId, resolution, expectedAppealId }) => writeCorrection(async (forum) => {
      await forum.resolveHelpDuplicateAppeal(topicId, actorId, resolution, expectedAppealId);
    }),
    createHelpSignal: (input) => writeCorrection(async (forum) => {
      const signal = await forum.createHelpSignal(input);
      return { id: signal.id };
    }),
    withdrawHelpSignal: ({ signalId, topicId, actorId }) => writeCorrection(async (forum) => {
      await forum.withdrawHelpSignal(signalId, topicId, actorId);
    }),
    resolveHelpSignal: ({ signalId, actorId, resolution }) => writeCorrection(
      (forum) => forum.resolveHelpSignal(signalId, actorId, resolution),
    ),
    correctTopicTitleSourceLocale: (input) => writeCorrection(async (forum) => { await forum.correctTopicTitleSourceLocale(input); }),
    correctPostBodySourceLocale: (input) => writeCorrection(async (forum) => { await forum.correctPostBodySourceLocale(input); }),
    advanceTopicReadState: ({ userId, topicId, postId }) => writeCorrection(async (forum) => {
      await forum.advanceTopicReadState(userId, topicId, postId);
    }),
    markNotificationRead:({userId,notificationId})=>writeCorrection(forum=>forum.markNotificationRead(userId,notificationId)),
    markReplyNotificationRead: ({ userId, notificationId }) => writeCorrection(
      (forum) => forum.markReplyNotificationRead(userId, notificationId),
    ),
    setTopicVisibility: (input) => writeCorrection((forum) => forum.setTopicVisibility(input)),
    setPostVisibility: (input) => writeCorrection((forum) => forum.setPostVisibility(input)),
    setTopicClosed: (input) => writeCorrection((forum) => forum.setTopicClosed(input)),
    pinTopic: ({ topicId, actorId }) => writeCorrection(async (forum) => {
      await forum.pinTopic(topicId, actorId);
    }),
    unpinTopic: ({ topicId, actorId }) => writeCorrection(async (forum) => {
      await forum.unpinTopic(topicId, actorId);
    }),
  };
}

function isForumStorageAvailabilityFailure(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current = error;
  while (current && (typeof current === "object" || typeof current === "function") && !seen.has(current)) {
    seen.add(current);
    if (isPostgresAvailabilityFailure(current) || isPostgresConnectionTimeout(current) || isPostgresQueryTimeout(current)) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
