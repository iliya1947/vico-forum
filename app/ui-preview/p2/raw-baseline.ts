import type { AuthUser } from "../../auth/request-context";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import type { AccountState } from "../../../db/account-state";
import { INITIAL_ROLE_GRANTS, type PermissionKey } from "../../authorization/catalog";
import { P0_ACTOR_ID, P0_TOPIC_ID, P0_TOPIC_TITLE, P0_POST_BODY } from "../p0/fixture";
import { P0_ATTACHMENT_ID, P0_ATTACHMENT_NAME, P0_ATTACHMENT_BYTE_SIZE } from "../p0/attachment-fixture";
import { createP2DomainFacts, assertP2DomainFactsIntegrity, type PreviewRawDomainFacts } from "./domain-facts";

/**
 * P2 raw, synthetic domain facts. Handlers/readers will project these records
 * through their production interfaces; this file is not an endpoint response map.
 */
export type PreviewActor = "guest" | "member" | "moderator" | "admin" | "owner" | "inactive";
export type PreviewRoleId = keyof typeof INITIAL_ROLE_GRANTS;
export type PreviewAuthMethod = "password" | "google";
export type PreviewPermissionOverride = "allow" | "deny" | "inherit";

export interface PreviewRawUser {
  readonly identity: AuthUser;
  readonly state: AccountState;
  readonly methods: readonly PreviewAuthMethod[];
  /** Synthetic preview-only password, never a real credential or response field. */
  readonly credentialPassword: string | null;
}
export interface PreviewRawTopic {
  readonly id: string;
  readonly sectionId: string;
  readonly authorId: string;
  readonly titleRevisionId: string;
  readonly title: string;
  readonly sourceLocale: string;
  readonly createdAt: Date;
  readonly isSolved: boolean;
  readonly isClosed: boolean;
  readonly closureVersion: number;
  readonly visibilityVersion: number;
  readonly needsDetails: boolean;
  readonly duplicateOf: string | null;
  readonly duplicateDisputed: boolean;
  readonly isPinned: boolean;
  readonly bestAnswerPostId: string | null;
  readonly tags: readonly string[];
}
export interface PreviewRawPost {
  readonly id: string;
  readonly topicId: string;
  readonly authorId: string;
  readonly parentPostId: string | null;
  readonly visibilityVersion: number;
  readonly bodyRevisionId: string;
  readonly body: string;
  readonly sourceLocale: string;
  readonly createdAt: Date;
  readonly solutionModerationStatus: null | "needs-review" | "outdated";
  readonly solutionOutdatedReason: string | null;
  readonly solutionOutdatedReasonKind: null | "best-answer-replaced";
}
export interface PreviewRawBaseline {
  readonly domains: PreviewRawDomainFacts;
  readonly referenceTime: Date;
  readonly ownerUserId: string;
  readonly actorIds: Readonly<Record<Exclude<PreviewActor, "guest">, string>>;
  readonly users: readonly PreviewRawUser[];
  readonly roles: readonly { readonly id: PreviewRoleId; readonly grants: readonly PermissionKey[] }[];
  readonly assignments: readonly { readonly userId: string; readonly roleId: PreviewRoleId }[];
  readonly overrides: readonly {
    readonly userId: string; readonly permission: PermissionKey; readonly effect: PreviewPermissionOverride;
  }[];
  readonly categories: readonly { readonly id: string; readonly name: string }[];
  readonly sections: readonly { readonly id: string; readonly categoryId: string; readonly name: string }[];
  readonly topics: readonly PreviewRawTopic[];
  readonly posts: readonly PreviewRawPost[];
  readonly attachments: readonly {
    readonly id: string; readonly postId: string; readonly fileName: string; readonly byteSize: number; readonly detectedType: string;
  }[];
  readonly bookmarks: readonly { readonly userId: string; readonly topicId: string; readonly savedAt: Date }[];
  readonly watches: readonly { readonly userId: string; readonly topicId: string }[];
  readonly mutes: readonly { readonly userId: string; readonly topicId: string }[];
  readonly blocks: readonly { readonly userId: string; readonly blockedUserId: string }[];
  readonly readStates: readonly { readonly userId: string; readonly topicId: string; readonly lastReadPostId: string }[];
}

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const memberId = P0_ACTOR_ID;
const authorId = "sample-author";
const moderatorId = "preview-moderator";
const adminId = "preview-admin";
const ownerId = "preview-owner";
const inactiveId = "preview-inactive";

/** The selected actor is a reference to a stable user, never a replacement author. */
export function previewActorId(baseline: PreviewRawBaseline, actor: PreviewActor): string | null {
  return actor === "guest" ? null : baseline.actorIds[actor];
}

const longHelpAnswer = [
  "Use a bounded retry and preserve the form. The user should be able to keep working while a request is waiting, and the screen should always explain what just happened. Start with the simplest case: the connection briefly drops, the app notices, and the draft stays visible and editable. Losing typed text is usually more disruptive than waiting a few extra seconds.",
  "Decide which operations are safe to retry before adding a timer. Loading a list and submitting a form have different consequences. For a read, a retry usually just asks for the same information again. For a write, an interrupted response cannot tell the client whether the server accepted the first attempt. Keep the draft, explain the uncertainty, and do not substitute a success message.",
  "Give a background retry a clear budget. A short wait can smooth out a brief interruption, but a screen that spins indefinitely makes it hard to tell whether anything is happening. After a few attempts, stop and show a manual retry control. Tell the user what they can do now rather than showing an internal error code with no next step.",
  "Make the message match the state of the operation. While the request is still pending, say so. If it was rejected, keep the reason and the user input separate. If the result is uncertain, do not call that a rejection or a success. This distinction matters most when the next action could duplicate a change the user has already asked the application to make.",
  "Keep a stable boundary around each view. A response for an old draft should not replace a newer edit. When the person moves to a different topic, finishes a different action, or closes the page, the old result is no longer useful to that view. Treat its arrival as an ordinary timing condition, not as a reason to clear the new draft or reopen a previous screen.",
  "Try the slow path deliberately during development. Start a request and hold its response. Change the text, then release the old response and check that the new text survives. Repeat while navigating away and back. The goal is not merely for a loading indicator to disappear; it is for the new screen to remain consistent with the information the person actually sees.",
  "Keep the experience usable with the keyboard. A progress message should be announced without moving focus away from the current field. An error message should stay near the relevant action and describe the next step in plain language. When a retry does succeed, move focus only if the ordinary successful transition would have moved it anyway.",
  "Finally, check what happens when operations are repeated in a different order. Sometimes an earlier request arrives last, or a user dismisses a message before requesting again. Each result should affect only the action that is still current. A short suite of targeted cases around these boundaries is more valuable than many tests that all use a fast, successful connection.",
  "Write down the expected behavior for another contributor. List which operations can be retried automatically, when a draft must stay available, and which result clears the message. Use the same terms in tests and in the interface so a later change cannot silently turn a failed or uncertain request into a green success state.",
  "Before sharing the result, ask another person to walk through the story without reading the implementation. They should be able to tell which state they are in, what work was preserved, and what to do next. If they have to guess whether their first attempt was saved, improve the message and the recovery path instead of adding more automatic attempts.",
].join("\n\n");

export function createP2RawBaseline(referenceTime: Date): PreviewRawBaseline {
  if (!Number.isFinite(referenceTime.getTime())) {
    throw new Error("P2 reference clock must be valid");
  }
  const at = (delta: number) => new Date(referenceTime.getTime() + delta);
  const identity = (id: string, name: string, locale = "en"): AuthUser => ({
    id, name, email: id + "@preview.invalid", emailVerified: true,
    image: null, locale, createdAt: at(-120 * day), updatedAt: at(-day),
  });
  // Preserve the named actors; ordinary participants supply a second
  // Admin Users page in the shipped baseline through the shared reader.
  const participants: PreviewRawUser[] = Array.from({ length: 21 }, (_, index) => {
    const suffix = String(index + 1).padStart(2, "0");
    const id = "zz-preview-participant-" + suffix;
    return { identity: identity(id, "Sample participant " + suffix),
      state: { status: "active", userId: id }, methods: ["google"], credentialPassword: null };
  });
  const users: PreviewRawUser[] = [
    { identity: identity(memberId, "Preview member"), state: { status: "active", userId: memberId },
      methods: ["password"], credentialPassword: "Preview-Member-2026!" },
    { identity: identity(authorId, "Preview author"), state: { status: "active", userId: authorId },
      methods: ["google"], credentialPassword: null },
    { identity: identity(moderatorId, "Preview moderator", "ru"), state: { status: "active", userId: moderatorId },
      methods: ["password"], credentialPassword: "Preview-Moderator-2026!" },
    { identity: identity(adminId, "Preview admin"), state: { status: "active", userId: adminId },
      methods: ["google"], credentialPassword: null },
    // The Owner's ordinary role deliberately remains "user": only the exact binding grants Owner authority.
    { identity: identity(ownerId, "Preview owner"), state: { status: "active", userId: ownerId },
      methods: ["google"], credentialPassword: null },
    {
      identity: identity(inactiveId, "Inactive member"),
      state: {
        status: "deactivated", userId: inactiveId,
        deactivatedAt: at(-day), deactivatedByUserId: ownerId,
        retainAtLeastUntil: at(365 * day),
      },
      methods: ["password"], credentialPassword: "Preview-Inactive-2026!",
    },
    ...participants,
  ];
  const core: Omit<PreviewRawBaseline, "domains"> = {
    referenceTime: new Date(referenceTime),
    ownerUserId: ownerId,
    actorIds: {
      member: memberId, moderator: moderatorId, admin: adminId, owner: ownerId, inactive: inactiveId,
    },
    users,
    roles: (Object.keys(INITIAL_ROLE_GRANTS) as PreviewRoleId[]).map((id) => ({
      id, grants: [...INITIAL_ROLE_GRANTS[id]],
    })),
    assignments: [
      { userId: memberId, roleId: "user" },
      { userId: authorId, roleId: "user" },
      { userId: moderatorId, roleId: "moderator" },
      { userId: adminId, roleId: "admin" },
      { userId: ownerId, roleId: "user" },
      { userId: inactiveId, roleId: "user" },
      ...participants.map(({ identity }) => ({ userId: identity.id, roleId: "user" as const })),
    ],
    overrides: [
      { userId: moderatorId, permission: "forum.complaint.reporterIdentity.read", effect: "deny" },
      { userId: memberId, permission: "forum.topic.pin", effect: "inherit" },
    ],
    categories: [
      { id: "sample-category", name: "Example category" },
      { id: "projects-category", name: "Projects" },
      { id: HELP_SOLUTIONS_CATEGORY_ID, name: "Help & solutions" },
    ],
    sections: [
      { id: "sample-section", categoryId: "sample-category", name: "Example section" },
      { id: "review-section", categoryId: "projects-category", name: "Project reviews" },
      { id: HELP_SOLUTIONS_SERVICE_SECTION_ID, categoryId: HELP_SOLUTIONS_CATEGORY_ID, name: "Questions" },
    ],
    topics: [
      {
        id: P0_TOPIC_ID, sectionId: "sample-section", authorId,
        titleRevisionId: "p0-topic-title-revision", title: P0_TOPIC_TITLE,
        sourceLocale: "en", createdAt: at(-4 * day), isSolved: false,
        isClosed: false, closureVersion: 0, visibilityVersion: 0, needsDetails: false,
        duplicateOf: null, duplicateDisputed: false, isPinned: false,
        bestAnswerPostId: null, tags: ["typescript"],
      },
      {
        id: "preview-review-topic", sectionId: "review-section", authorId: memberId,
        titleRevisionId: "review-title-revision", title: "Feedback on a small project",
        sourceLocale: "en", createdAt: at(-3 * day), isSolved: true,
        isClosed: false, closureVersion: 0, visibilityVersion: 0, needsDetails: false,
        duplicateOf: null, duplicateDisputed: false, isPinned: false,
        bestAnswerPostId: "preview-review-reply", tags: ["typescript"],
      },
      ...[
        { id: "preview-help-open", authorId: memberId, title: "How to handle a failed request?", isSolved: false, bestAnswerPostId: null },
        { id: "preview-help-solved", authorId, title: "How to retry a failed request?", isSolved: true, bestAnswerPostId: "preview-help-answer" },
      ].map(row => ({ ...row, sectionId: HELP_SOLUTIONS_SERVICE_SECTION_ID, titleRevisionId: row.id + "-title",
        sourceLocale: "en", createdAt: at(-2 * day), isClosed: false, closureVersion: 0, visibilityVersion: 0,
        needsDetails: false, duplicateOf: null, duplicateDisputed: false, isPinned: false, tags: ["typescript"] })),
    ],
    posts: [
      {
        id: "p0-first-post", topicId: P0_TOPIC_ID, authorId,
        parentPostId: null, visibilityVersion: 0, bodyRevisionId: "p0-post-body-revision",
        body: P0_POST_BODY + "\n\n![P0 fixture image](vico-attachment:" + P0_ATTACHMENT_ID + ")",
        sourceLocale: "en", createdAt: at(-4 * day + hour),
        solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      },
      {
        id: "preview-review-post", topicId: "preview-review-topic", authorId: memberId,
        parentPostId: null, visibilityVersion: 0, bodyRevisionId: "preview-review-body-revision",
        body: "Looking for feedback.", sourceLocale: "en", createdAt: at(-3 * day + hour),
        solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      },
      {
        id: "preview-review-reply", topicId: "preview-review-topic", authorId: moderatorId,
        parentPostId: "preview-review-post", visibilityVersion: 0, bodyRevisionId: "preview-review-reply-revision",
        body: "Check the error boundary and retry path.", sourceLocale: "en",
        createdAt: at(-3 * day + 2 * hour),
        solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null,
      },
      ...[
        { id: "preview-help-open-post", topicId: "preview-help-open", authorId: memberId, parentPostId: null, body: "My request failed. How should I handle errors?", createdAt: at(-2 * day + hour) },
        { id: "preview-help-solved-post", topicId: "preview-help-solved", authorId, parentPostId: null, body: "I need a retry pattern for transient errors.", createdAt: at(-2 * day + hour) },
        { id: "preview-help-answer", topicId: "preview-help-solved", authorId: moderatorId, parentPostId: "preview-help-solved-post", body: longHelpAnswer, createdAt: at(-2 * day + 2 * hour) },
      ].map(row => ({ ...row, visibilityVersion: 0, bodyRevisionId: row.id + "-body", sourceLocale: "en",
        solutionModerationStatus: null, solutionOutdatedReason: null, solutionOutdatedReasonKind: null })),
    ],
    attachments: [{
      id: P0_ATTACHMENT_ID, postId: "p0-first-post",
      fileName: P0_ATTACHMENT_NAME, byteSize: P0_ATTACHMENT_BYTE_SIZE, detectedType: "png",
    }],
    bookmarks: [{ userId: memberId, topicId: P0_TOPIC_ID, savedAt: at(-day) }],
    watches: [{ userId: memberId, topicId: P0_TOPIC_ID }],
    mutes: [{ userId: moderatorId, topicId: P0_TOPIC_ID }],
    blocks: [{ userId: memberId, blockedUserId: adminId }],
    readStates: [{
      userId: memberId, topicId: "preview-review-topic", lastReadPostId: "preview-review-reply",
    }],
  };
  const baseline: PreviewRawBaseline = { ...core, domains: createP2DomainFacts(core) };
  assertP2RawBaselineIntegrity(baseline);
  return baseline;
}

/** A seed is rejected before a capability can serve inconsistent cross-reader identity. */
export function assertP2RawBaselineIntegrity(baseline: PreviewRawBaseline): void {
  const index = <T>(rows: readonly T[], key: (row: T) => string, label: string) => {
    const ids = new Set<string>();
    for (const row of rows) {
      const id = key(row);
      if (!id || ids.has(id)) throw new Error("P2 duplicate/empty " + label + ": " + id);
      ids.add(id);
    }
    return ids;
  };
  const users = index(baseline.users, (u) => u.identity.id, "user");
  const roles = index(baseline.roles, (r) => r.id, "role");
  const categories = index(baseline.categories, (r) => r.id, "category");
  const sections = index(baseline.sections, (r) => r.id, "section");
  const topics = index(baseline.topics, (r) => r.id, "topic");
  const posts = index(baseline.posts, (r) => r.id, "post");
  index(baseline.attachments, (r) => r.id, "attachment");
  const requireRef = (set: ReadonlySet<string>, id: string, kind: string) => {
    if (!set.has(id)) throw new Error("P2 missing " + kind + ": " + id);
  };
  requireRef(users, baseline.ownerUserId, "Owner user");
  for (const id of Object.values(baseline.actorIds)) requireRef(users, id, "actor");
  for (const user of baseline.users) {
    if (user.state.userId !== user.identity.id) throw new Error("P2 mismatched account state user");
    const credential = user.methods.includes("password");
    if (credential !== (user.credentialPassword !== null)
      || (user.credentialPassword !== null && (
        user.credentialPassword.length < 8 || user.credentialPassword.length > 128
      ))) throw new Error("P2 inconsistent synthetic credential methods");
    if (user.state.status === "deactivated") {
      requireRef(users, user.state.deactivatedByUserId, "deactivator");
      if (user.state.retainAtLeastUntil <= user.state.deactivatedAt) throw new Error("P2 invalid retention");
    }
  }
  for (const role of baseline.roles) {
    if (new Set(role.grants).size !== role.grants.length) throw new Error("P2 duplicate grants");
  }
  for (const assignment of baseline.assignments) {
    requireRef(users, assignment.userId, "role holder");
    requireRef(roles, assignment.roleId, "assigned role");
  }
  for (const override of baseline.overrides) requireRef(users, override.userId, "permission subject");
  for (const section of baseline.sections) requireRef(categories, section.categoryId, "section category");
  for (const topic of baseline.topics) {
    if (!Number.isInteger(topic.visibilityVersion) || topic.visibilityVersion < 0 || topic.visibilityVersion > 2_147_483_647)
      throw new Error("P2 invalid visible topic version");
    requireRef(sections, topic.sectionId, "topic section");
    requireRef(users, topic.authorId, "topic author");
    for (const tag of topic.tags) if (!tag.trim()) throw new Error("P2 empty tag");
    if (topic.bestAnswerPostId !== null) {
      const best = baseline.posts.find((post) => post.id === topic.bestAnswerPostId);
      if (best?.topicId !== topic.id) throw new Error("P2 best answer belongs to another topic");
    }
  }
  for (const post of baseline.posts) {
    if (!Number.isInteger(post.visibilityVersion) || post.visibilityVersion < 0 || post.visibilityVersion > 2_147_483_647)
      throw new Error("P2 invalid visible post version");
    requireRef(topics, post.topicId, "post topic");
    requireRef(users, post.authorId, "post author");
    if (post.parentPostId !== null) {
      const parent = baseline.posts.find((item) => item.id === post.parentPostId);
      if (parent?.topicId !== post.topicId) throw new Error("P2 parent belongs to another topic");
    }
  }
  for (const attachment of baseline.attachments) requireRef(posts, attachment.postId, "attachment post");
  for (const item of [...baseline.bookmarks, ...baseline.watches, ...baseline.mutes, ...baseline.readStates]) {
    requireRef(users, item.userId, "personal-state user");
    requireRef(topics, item.topicId, "personal-state topic");
  }
  for (const block of baseline.blocks) {
    requireRef(users, block.userId, "block actor");
    requireRef(users, block.blockedUserId, "blocked user");
    if (block.userId === block.blockedUserId) throw new Error("P2 self block");
  }
  for (const read of baseline.readStates) {
    const post = baseline.posts.find((item) => item.id === read.lastReadPostId);
    if (post?.topicId !== read.topicId) throw new Error("P2 read-state post belongs to another topic");
  }
  assertP2DomainFactsIntegrity(baseline, baseline.domains);
}
