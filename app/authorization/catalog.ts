export const PERMISSION_CATALOG = [
  "forum.topic.create",
  "forum.topic.title.editOwn",
  "forum.reply.create",
  "forum.post.editOwn",
  "forum.post.history.read",
  "forum.topic.pin",
  "forum.topic.close",
  "forum.content.visibility.manage",
  "forum.structure.manage",
  "forum.topic.move",
  "forum.solution.manageOwn",
  "forum.solution.manageAny",
  "forum.helpSignal.create",
  "forum.helpNeedsDetails.manage",
  "forum.helpDuplicate.manage",
  "forum.attachmentSecurity.read",
  "forum.sourceLocale.correctOwn",
  "forum.sourceLocale.correctAny",
  "forum.translation.generate",
  "access.authorization.manage",
  "admin.history.read",
  "admin.users.read",
  "admin.users.blocks.manage",
  "admin.users.blocks.managePrivileged",
  "forum.complaint.create",
  "forum.complaint.review",
  "forum.complaint.priority.manage",
  "forum.complaint.reporterIdentity.read",
  "forum.complaint.appeal.review",
] as const;

export type PermissionKey = (typeof PERMISSION_CATALOG)[number];

const permissionKeys = new Set<string>(PERMISSION_CATALOG);

export function isPermissionKey(value: unknown): value is PermissionKey {
  return typeof value === "string" && permissionKeys.has(value);
}

export const INITIAL_ROLE_GRANTS = {
  user: [
    "forum.topic.create",
    "forum.topic.title.editOwn",
    "forum.reply.create",
    "forum.post.editOwn",
    "forum.solution.manageOwn",
    "forum.helpSignal.create",
    "forum.sourceLocale.correctOwn",
    "forum.translation.generate",
    "forum.complaint.create",
  ],
  moderator: [
    "forum.topic.create",
    "forum.topic.title.editOwn",
    "forum.post.editOwn",
    "forum.post.history.read",
    "forum.reply.create",
    "forum.topic.pin",
    "forum.topic.close",
    "forum.content.visibility.manage",
    "forum.topic.move",
    "forum.solution.manageOwn",
    "forum.solution.manageAny",
    "forum.helpSignal.create",
    "forum.helpNeedsDetails.manage",
    "forum.helpDuplicate.manage",
    "forum.attachmentSecurity.read",
    "forum.sourceLocale.correctOwn",
    "forum.sourceLocale.correctAny",
    "forum.translation.generate",
    "forum.complaint.create",
    "forum.complaint.review",
    "forum.complaint.appeal.review",
  ],
  admin: PERMISSION_CATALOG.filter((permission) =>
    permission !== "forum.complaint.reporterIdentity.read" &&
    permission !== "admin.users.blocks.manage" &&
    permission !== "admin.users.blocks.managePrivileged"),
} as const satisfies Record<string, readonly PermissionKey[]>;

export const AUTHORIZATION_MANAGE_PERMISSION: PermissionKey = "access.authorization.manage";

/** Stable representation of the grants shown by a role editor, not an authority token. */
export function roleGrantsSnapshot(grants: readonly PermissionKey[]): string {
  return JSON.stringify([...grants].sort());
}
