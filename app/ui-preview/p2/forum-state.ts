import type { AuthUser } from "../../auth/request-context";
import type { AdminHistoryChange, AdminHistoryEvent } from "../../../db/admin-history";
import type { CategoryStructure, SectionStructure } from "../../../db/forum-structure";
import type { PreviewRawBaseline, PreviewRawTopic, PreviewRawPost } from "./raw-baseline";
import type { PreviewRawRevision } from "./domain-facts";
import type { ForumHelpSignal, ForumHelpDuplicateAppeal, ForumRevisionContent } from "../../../db/forum-repository";
import type { ProfileFields } from "../../forum/profile";
import { createP2AttachmentState } from "./attachment-state";
import { projectPublicAccountIdentity } from "../../../db/public-identity";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { ForumEntityNotFoundError, ForumStateConflictError } from "../../../db/forum-errors";

export type Topic = PreviewRawTopic & { hidden: boolean; pinnedAt: Date | null };
export type Post = PreviewRawPost & { hidden: boolean; editedAt: Date | null };
type Revision = PreviewRawRevision & { authorId: string };
type Notification = PreviewRawBaseline["domains"]["notifications"][number] & { appealId?: string | null };
type Duplicate = { id: string; topicId: string; originalId: string; appeal: ForumHelpDuplicateAppeal | null };

export const asc = (a: { createdAt: Date; id: string }, b: { createdAt: Date; id: string }) =>
  a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id);
export const desc = (a: { createdAt: Date; id: string }, b: { createdAt: Date; id: string }) => asc(b, a);
export const titleRevision = (topic: Topic): ForumRevisionContent => ({
  id: topic.titleRevisionId, originalContent: topic.title, sourceLocale: topic.sourceLocale,
});
export const bodyRevision = (post: Post): ForumRevisionContent => ({
  id: post.bodyRevisionId, originalContent: post.body, sourceLocale: post.sourceLocale,
});
export const blankProfile: ProfileFields = { bio: "", githubUrl: null, websiteUrl: null };

/** One transient domain store per controller; no production transactions or infrastructure. */
export function createP2ForumState(baseline: PreviewRawBaseline, transientUsers: () => readonly AuthUser[] = () => [],
  accountState: (id: string) => PreviewRawBaseline["users"][number]["state"] | undefined = () => undefined) {
  const started = Date.now();
  const clock = () => new Date(baseline.referenceTime.getTime() + Math.max(0, Date.now() - started));
  let lastTime = baseline.referenceTime.getTime();
  const now = () => new Date(lastTime = Math.max(lastTime + 1, clock().getTime()));
  const categories: CategoryStructure[] = baseline.categories.map((row, index) => ({ ...row, sortPosition: String(index) }));
  const sections: SectionStructure[] = baseline.sections.map((row, index) => ({ ...row, sortPosition: String(index) }));
  const structure = { version: "0", locationVersions: new Map<string, string>() };
  const history: (AdminHistoryEvent & { position: string })[] = [];
  const topics = new Map<string, Topic>(baseline.topics.map(row => [row.id, {
    ...row, hidden: false, pinnedAt: row.isPinned ? row.createdAt : null, tags: [...row.tags],
  }]));
  const posts = new Map<string, Post>(baseline.posts.map(row => [row.id, {
    ...row, hidden: false, editedAt: null,
  }]));
  const revisions = new Map<string, Revision>(baseline.domains.revisions.map(row => {
    const target = row.kind === "topic-title" ? topics.get(row.contentId) : posts.get(row.contentId);
    if (!target) throw new Error("preview revision has no source");
    return [row.id, { ...row, authorId: target.authorId }];
  }));
  const tags = new Map(baseline.domains.tags.map(row => [row.key, { ...row }]));
  const profiles = new Map<string, ProfileFields>();
  const bookmarks = baseline.bookmarks.map(row => ({ ...row }));
  const watches = baseline.watches.map(row => ({ ...row }));
  const mutes = baseline.mutes.map(row => ({ ...row, createdAt: baseline.referenceTime }));
  const blocks = baseline.blocks.map(row => ({ ...row, createdAt: baseline.referenceTime }));
  const readStates = baseline.readStates.map(row => ({ ...row }));
  const notifications = new Map<string, Notification>(baseline.domains.notifications.map(row => [row.id, { ...row }]));
  // Transient consumed pairs prevent backfill after unmute/unblock or revision edits.
  const notificationSuppressions = new Set<string>();
  const duplicates = new Map<string, Duplicate>();
  const signals = new Map<string, ForumHelpSignal>();
  const receipts = new Map<string, { signature: string; topicId: string; postId: string }>();
  const visibleTopic = (id: string) => {
    const row = topics.get(id);
    return row && !row.hidden ? row : undefined;
  };
  const visiblePost = (id: string) => {
    const row = posts.get(id);
    return row && !row.hidden && visibleTopic(row.topicId) ? row : undefined;
  };
  const topic = (id: string) => {
    const row = visibleTopic(id);
    if (!row) throw new ForumEntityNotFoundError("topic does not exist");
    return row;
  };
  const post = (id: string, topicId?: string) => {
    const row = visiblePost(id);
    if (!row || (topicId !== undefined && row.topicId !== topicId)) throw new ForumEntityNotFoundError("post does not exist");
    return row;
  };
  const allUsers = () => [
    ...baseline.users.map(row => ({ identity: row.identity, state: row.state })),
    ...transientUsers().map(identity => ({ identity, state: accountState(identity.id) ?? { status: "active" as const, userId: identity.id } })),
  ];
  const user = (id: string) => allUsers().find(row => row.identity.id === id);
  const publicUser = (id: string) => {
    const row = user(id);
    if (!row) throw new ForumEntityNotFoundError("user does not exist");
    return projectPublicAccountIdentity({
      id, name: row.identity.name, image: row.identity.image ?? null,
      ...(profiles.get(id) ?? blankProfile),
    }, row.state);
  };
  function recordHistory(actorId: string, change: AdminHistoryChange, at = now(), id: string = crypto.randomUUID()) {
    const actor = user(actorId);
    if (!actor) throw new Error("preview history actor missing");
    history.push({ id, position: String(history.length + 1), at: at.toISOString(),
      actorId, actorLabel: Array.from(actor.identity.name).slice(0, 200).join(""), change,
      reason: "reason" in change ? change.reason ?? null : null });
  }
  const author = (id: string) => {
    const row = publicUser(id);
    return { authorName: row.name, ...(row.kind === "deleted" ? { authorIdentityKind: "deleted" as const } : {}) };
  };
  const location = (row: Topic) => {
    const section = sections.find(item => item.id === row.sectionId);
    const category = categories.find(item => item.id === section?.categoryId);
    if (!section || !category) throw new Error("preview topic has no location");
    return { section: { id: section.id, name: section.name }, category: { id: category.id, name: category.name } };
  };
  const discoveryLocation = (row: Topic) => {
    const place = location(row);
    return { ...place, section: row.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID ? null : place.section };
  };
  const thread = (id: string) => [...posts.values()].filter(row => row.topicId === id).sort(asc);
  const visibleThread = (id: string) => visibleTopic(id) ? thread(id).filter(row => !row.hidden) : [];
  const activity = (row: Topic) => new Date(Math.max(row.createdAt.getTime(), visibleThread(row.id).at(-1)?.createdAt.getTime() ?? 0));
  const replyCount = (id: string) => {
    const rows = thread(id);
    return rows.slice(1).filter(row => !row.hidden).length;
  };
  const topicTags = (row: Topic) => row.tags.map(key => {
    const tag = tags.get(key);
    if (!tag) throw new Error("preview topic has no tag: " + key);
    return { ...tag };
  }).sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
  const readState = (userId: string, topicId: string) => {
    if (!visibleTopic(topicId)) return undefined;
    const rows = thread(topicId);
    const lastReadPostId = readStates.find(row => row.userId === userId && row.topicId === topicId)?.lastReadPostId ?? null;
    const index = lastReadPostId ? rows.findIndex(row => row.id === lastReadPostId) : -1;
    if (lastReadPostId && index < 0) throw new ForumStateConflictError("invalid preview read marker");
    const firstUnreadPostId = rows.slice(index + 1).find(row => !row.hidden)?.id ?? null;
    const latestPostId = rows.filter(row => !row.hidden).at(-1)?.id ?? null;
    const state = firstUnreadPostId ? (lastReadPostId ? "unread" as const : "new" as const) : "read" as const;
    return { topicId, state, lastReadPostId, firstUnreadPostId, latestPostId };
  };
  const attachments = createP2AttachmentState(baseline, id => Boolean(visiblePost(id)));
  return { baseline, clock, now, categories, sections, structure, history, recordHistory, topics, posts, revisions, tags, profiles, bookmarks, watches, mutes, blocks, readStates,
    notifications, notificationSuppressions, duplicates, signals, receipts, visibleTopic, visiblePost, topic, post, allUsers, user, publicUser,
    author, location, discoveryLocation, thread, visibleThread, activity, replyCount, topicTags, readState, attachments };
}
export type P2ForumState = ReturnType<typeof createP2ForumState>;
