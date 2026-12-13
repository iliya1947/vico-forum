import type { ForumTopicPage, ForumVisibleThreadPost } from "../../db/forum-repository";

type SourcePost = ForumVisibleThreadPost;

export interface AdminTopicVisiblePost {
  kind?: "visible";
  id: string;
  authorId: string;
  authorName: string;
  authorIdentityKind?: SourcePost["authorIdentityKind"];
  authorImage: string | null;
  parentPostId: string | null;
  createdAt: string;
  editedAt: string | null;
  body: SourcePost["body"];
  solutionModerationStatus: SourcePost["solutionModerationStatus"];
  solutionOutdatedReason: SourcePost["solutionOutdatedReason"];
  solutionOutdatedReasonKind: SourcePost["solutionOutdatedReasonKind"];
  attachments: NonNullable<SourcePost["attachments"]>;
}

export interface AdminTopicHiddenPost {
  kind: "hidden";
  id: string;
  parentPostId: string | null;
  createdAt: string;
}

export type AdminTopicPost = AdminTopicVisiblePost | AdminTopicHiddenPost;

/** Explicit public-safe admin projection; never serialize the full public reader result. */
export interface AdminTopic {
  id: string;
  title: ForumTopicPage["title"];
  section: ForumTopicPage["section"];
  authorName: string;
  authorIdentityKind?: ForumTopicPage["authorIdentityKind"];
  isPinned: boolean;
  isSolved: boolean;
  isClosed: boolean;
  closureVersion: number;
  bestAnswerPostId: string | null;
  needsDetails: boolean;
  duplicateOf: ForumTopicPage["duplicateOf"];
  duplicateRelationshipId: string | null;
  posts: AdminTopicPost[];
  window?: ForumTopicPage["window"];
}

export function projectAdminTopic(topic: ForumTopicPage, permissions: {
  canManageHelpDuplicate: boolean;
  canModerateHelpSolution: boolean;
}): AdminTopic {
  return {
    id: topic.id,
    title: topic.title,
    section: topic.section,
    authorName: topic.authorName,
    authorIdentityKind: topic.authorIdentityKind,
    isPinned: topic.isPinned,
    isSolved: topic.isSolved,
    isClosed: topic.isClosed,
    closureVersion: topic.closureVersion,
    bestAnswerPostId: topic.bestAnswerPostId,
    needsDetails: topic.needsDetails,
    duplicateOf: topic.duplicateOf,
    duplicateRelationshipId: permissions.canManageHelpDuplicate ? topic.duplicateRelationshipId ?? null : null,
    window: topic.window,
    posts: topic.posts.map((post) => post.kind === "hidden" ? ({
      kind: "hidden" as const,
      id: post.id,
      parentPostId: post.parentPostId,
      createdAt: new Date(post.createdAt).toISOString(),
    }) : ({
      kind: "visible" as const,
      id: post.id,
      authorId: post.authorId,
      authorName: post.authorName,
      authorIdentityKind: post.authorIdentityKind,
      authorImage: post.authorImage ?? null,
      parentPostId: post.parentPostId,
      createdAt: new Date(post.createdAt).toISOString(),
      editedAt: post.editedAt ? new Date(post.editedAt).toISOString() : null,
      body: post.body,
      solutionModerationStatus: post.solutionModerationStatus === "needs-review" && !permissions.canModerateHelpSolution
        ? null : post.solutionModerationStatus,
      solutionOutdatedReason: post.solutionOutdatedReason,
      solutionOutdatedReasonKind: post.solutionOutdatedReasonKind,
      attachments: post.attachments ?? [],
    })),
  };
}
