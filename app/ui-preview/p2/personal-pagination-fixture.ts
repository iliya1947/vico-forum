import { assertP2RawBaselineIntegrity, type PreviewRawBaseline, type PreviewRawPost,
  type PreviewRawTopic, type PreviewRawUser } from "./raw-baseline";

const minimumRows = 51; // One row beyond the current 50-row personal page.
const day = 86_400_000;
const suffix = (index: number) => String(index + 1).padStart(2, "0");

/** A selectable Member fixture, not a second reader or a precomputed page. */
export function withP2PersonalPagination(baseline: PreviewRawBaseline): PreviewRawBaseline {
  const member = baseline.actorIds.member;
  const moderator = baseline.actorIds.moderator;
  const needed = <T>(rows: readonly T[], owned: (row: T) => boolean) =>
    Math.max(0, minimumRows - rows.filter(owned).length);
  const bookmarkCount = needed(baseline.bookmarks, row => row.userId === member);
  const muteCount = needed(baseline.mutes, row => row.userId === member);
  const blockCount = needed(baseline.blocks, row => row.userId === member);
  const noticeCount = needed(baseline.domains.notifications, row => row.recipientId === member);
  const epoch = baseline.referenceTime.getTime();
  const at = (delta: number) => new Date(epoch + delta);

  const blocked = new Set(baseline.blocks.filter(row => row.userId === member).map(row => row.blockedUserId));
  // Reuse the ordinary active participants already in the seed. Never block
  // an actor used in the generated conversations or edit existing grants.
  const peers = baseline.users.filter(row => row.identity.id.startsWith("zz-preview-participant-")
    && row.state.status === "active" && !blocked.has(row.identity.id))
    .slice(0, blockCount).map(row => row.identity.id);
  const additionalUsers: PreviewRawUser[] = Array.from({ length: blockCount - peers.length }, (_, index) => {
    const label = suffix(index);
    const id = "zz-preview-pagination-peer-" + label;
    return { identity: {
      id, name: "Pagination participant " + label, email: id + "@preview.invalid", emailVerified: true,
      image: null, locale: "en", createdAt: at(-120 * day), updatedAt: at(-day),
    }, state: { status: "active", userId: id }, methods: [], credentialPassword: null };
  });

  const topics: PreviewRawTopic[] = [];
  const posts: PreviewRawPost[] = [];
  const notifications: PreviewRawBaseline["domains"]["notifications"][number][] = [];
  const revisionRows: PreviewRawBaseline["domains"]["revisions"][number][] = [];
  const count = Math.max(bookmarkCount, muteCount, noticeCount);
  function addPost(id: string, topicId: string, authorId: string, parentPostId: string | null, body: string, createdAt: Date) {
    const bodyRevisionId = id + "-body";
    posts.push({ id, topicId, authorId, parentPostId, visibilityVersion: 0, bodyRevisionId, body,
      sourceLocale: "en", createdAt, solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null });
    revisionRows.push({ id: bodyRevisionId, kind: "post-body", contentId: id, originalContent: body, sourceLocale: "en", createdAt });
  }
  for (let index = 0; index < count; index++) {
    const label = suffix(index);
    const topicId = "preview-pagination-topic-" + label;
    const initialPostId = topicId + "-first";
    const title = "Pagination conversation " + label;
    const titleRevisionId = topicId + "-title";
    const createdAt = at(-2 * day + index * 60_000);
    topics.push({ id: topicId, sectionId: "sample-section", authorId: member, title, titleRevisionId,
      sourceLocale: "en", createdAt, isSolved: false, isClosed: false, closureVersion: 0, visibilityVersion: 0,
      needsDetails: false, duplicateOf: null, duplicateDisputed: false, isPinned: false, bestAnswerPostId: null, tags: [] });
    revisionRows.push({ id: titleRevisionId, kind: "topic-title", contentId: topicId, originalContent: title, sourceLocale: "en", createdAt });
    addPost(initialPostId, topicId, member, null, "Discussion entry " + label + " for the preview list.", createdAt);
    if (index < noticeCount) {
      const replyId = topicId + "-reply";
      const repliedAt = new Date(createdAt.getTime() + 1_000);
      addPost(replyId, topicId, moderator, initialPostId, "Reply to discussion entry " + label + ".", repliedAt);
      notifications.push({ id: "preview-pagination-notice-" + label, recipientId: member, actorId: moderator,
        kind: "reply", topicId, postId: replyId, caseId: null, createdAt: repliedAt, readAt: null });
    }
  }

  const result: PreviewRawBaseline = {
    ...baseline,
    users: [...baseline.users, ...additionalUsers],
    topics: [...baseline.topics, ...topics],
    posts: [...baseline.posts, ...posts],
    bookmarks: [...baseline.bookmarks, ...topics.slice(0, bookmarkCount).map(({ id, createdAt }) =>
      ({ userId: member, topicId: id, savedAt: new Date(createdAt.getTime() + 2_000) }))],
    mutes: [...baseline.mutes, ...topics.slice(0, muteCount).map(({ id }) => ({ userId: member, topicId: id }))],
    blocks: [...baseline.blocks, ...[...peers, ...additionalUsers.map(row => row.identity.id)]
      .map(id => ({ userId: member, blockedUserId: id }))],
    domains: { ...baseline.domains,
      revisions: [...baseline.domains.revisions, ...revisionRows],
      notifications: [...baseline.domains.notifications, ...notifications] },
  };
  assertP2RawBaselineIntegrity(result);
  return result;
}
