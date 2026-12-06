import { createPagesAddressCodec } from "../p0/pages-address";
import type { PreviewActor } from "../p2/raw-baseline";
import type { P2GoogleScenario } from "../p2/google-auth";
import type { P2ComplaintFault } from "../p2/complaints-state";
import type { P2LocalizationScenario } from "../p2/localization-state";
import type { P2AuthSessionProfile } from "../p2/session-context";

interface Scenario {
  readonly google?: P2GoogleScenario;
  readonly complaint?: P2ComplaintFault;
  readonly localization?: P2LocalizationScenario;
  readonly profile?: P2AuthSessionProfile;
}
export const P3_ACTORS: readonly PreviewActor[] = ["guest", "member", "moderator", "admin", "owner", "inactive"];
const scenarios: Readonly<Record<string, Scenario>> = {
  baseline: {},
  empty: { profile: { empty: true } },
  "personal-pagination": { profile: { personalPagination: true } },
  measures: { profile: { measures: "active-and-expired" } },
  "google-new": { google: "new-account" },
  "google-denied": { google: "provider-denied" },
  "mail-accepted": { profile: { mail: "accepted" } },
  "mail-rejected": { profile: { mail: "rejected" } },
  "mail-unavailable": { profile: { mail: "unavailable" } },
  "mail-uncertain": { profile: { mail: "uncertain" } },
  "attachment-bucket-unavailable": { profile: { attachments: "bucket-unavailable" } },
  "attachment-storage-unavailable": { profile: { attachments: "storage-unavailable" } },
  "attachment-delayed": { profile: { attachments: "delayed-upload" } },
  "publication-reply-notice": { profile: { publication: "reply-notice" } },
  "publication-conflict": { profile: { publication: "conflict" } },
  "complaint-conflict": { complaint: { operation: "submit", outcome: "conflict" } },
  "complaint-unavailable": { complaint: { operation: "submit", outcome: "unavailable" } },
  "restriction-admin-forum": { profile: { adminRestriction: "admin.forum" } },
  "restriction-admin-complaints": { profile: { adminRestriction: "admin.complaints" } },
  "restriction-admin-security": { profile: { adminRestriction: "admin.security" } },
  "restriction-admin-users-access": { profile: { adminRestriction: "admin.usersAccess" } },
  "forum-homepage-unavailable": { profile: { forumReadFault: "readHomepage" } },
  "forum-watch-unavailable": { profile: { forumReadFault: "readTopicWatch" } },
  "forum-blocked-authors-unavailable": { profile: { forumReadFault: "readTopicBlockedAuthors" } },
  "forum-notifications-unavailable": { profile: { forumReadFault: "readNotifications" } },
  "forum-profile-unavailable": { profile: { forumReadFault: "readProfile" } },
  "forum-mentions-unavailable": { profile: { forumReadFault: "searchMentionableUsers" } },
  "forum-help-search-unavailable": { profile: { forumReadFault: "searchHelpSolutionsSimilar" } },
  "forum-help-signal-unavailable": { profile: { forumReadFault: "readHelpSignal" } },
  "forum-online-unavailable": { profile: { forumReadFault: "readOnlinePresence" } },
  "forum-topic-unavailable": { profile: { forumWriteFault: { operation: "createTopic", outcome: "unavailable" } } },
  "forum-topic-rate-limited": { profile: { forumWriteFault: { operation: "createTopic", outcome: "rate-limited" } } },
  "forum-reply-unavailable": { profile: { forumWriteFault: { operation: "createReply", outcome: "unavailable" } } },
  "forum-reply-rate-limited": { profile: { forumWriteFault: { operation: "createReply", outcome: "rate-limited" } } },
  "forum-help-submit-unavailable": { profile: { forumWriteFault: { operation: "createHelpSignal", outcome: "unavailable" } } },
  "forum-help-submit-rate-limited": { profile: { forumWriteFault: { operation: "createHelpSignal", outcome: "rate-limited" } } },
  "admin-forum-read-unavailable": { profile: { adminForumFault: "admin-forum-read" } },
  "admin-users-read-unavailable": { profile: { adminForumFault: "admin-users-read" } },
  "admin-history-read-unavailable": { profile: { adminForumFault: "admin-history-read" } },
  "structure-write-unavailable": { profile: { adminForumFault: "structure-write" } },
  "topic-move-write-unavailable": { profile: { adminForumFault: "topic-move-write" } },
  "complaint-submit-rate-limited": { complaint: { operation: "submit", outcome: "rate-limited" } },
  "complaint-review-note-unavailable": { complaint: { operation: "note", outcome: "unavailable" } },
  "auth-session-lookup-unavailable": { profile: { authFault: { operation: "session-lookup", outcome: "unavailable" } } },
  "auth-account-security-read-unavailable": { profile: { authFault: { operation: "account-security-read", outcome: "unavailable" } } },
  "auth-account-security-write-unavailable": { profile: { authFault: { operation: "account-security-write", outcome: "unavailable" } } },
  "auth-registration-settings-read-unavailable": { profile: { authFault: { operation: "registration-settings-read", outcome: "unavailable" } } },
  "auth-registration-settings-write-unavailable": { profile: { authFault: { operation: "registration-settings-write", outcome: "unavailable" } } },
  "auth-privacy-read-unavailable": { profile: { authFault: { operation: "privacy-read", outcome: "unavailable" } } },
  "auth-privacy-write-unavailable": { profile: { authFault: { operation: "privacy-write", outcome: "unavailable" } } },
  "auth-request-password-reset-unavailable": { profile: { authFault: { operation: "request-password-reset", outcome: "unavailable" } } },
  "auth-request-password-reset-rate-limited": { profile: { authFault: { operation: "request-password-reset", outcome: "rate-limited" } } },
  "auth-reset-password-unavailable": { profile: { mail: "accepted", authFault: { operation: "reset-password", outcome: "unavailable" } } },
  "auth-reset-password-rate-limited": { profile: { mail: "accepted", authFault: { operation: "reset-password", outcome: "rate-limited" } } },
  "auth-request-password-create-unavailable": { profile: { authFault: { operation: "request-password-create", outcome: "unavailable" } } },
  "auth-request-password-create-rate-limited": { profile: { authFault: { operation: "request-password-create", outcome: "rate-limited" } } },
  "auth-create-password-unavailable": { profile: { mail: "accepted", authFault: { operation: "create-password", outcome: "unavailable" } } },
  "auth-create-password-rate-limited": { profile: { mail: "accepted", authFault: { operation: "create-password", outcome: "rate-limited" } } },
  "auth-change-email-unavailable": { profile: { authFault: { operation: "change-email", outcome: "unavailable" } } },
  "auth-change-email-rate-limited": { profile: { authFault: { operation: "change-email", outcome: "rate-limited" } } },
  "auth-confirm-email-change-old-unavailable": { profile: { mail: "accepted", authFault: { operation: "confirm-email-change-old", outcome: "unavailable" } } },
  "auth-confirm-email-change-old-rate-limited": { profile: { mail: "accepted", authFault: { operation: "confirm-email-change-old", outcome: "rate-limited" } } },
  "auth-confirm-email-change-new-unavailable": { profile: { mail: "accepted", authFault: { operation: "confirm-email-change-new", outcome: "unavailable" } } },
  "auth-confirm-email-change-new-rate-limited": { profile: { mail: "accepted", authFault: { operation: "confirm-email-change-new", outcome: "rate-limited" } } },
  "auth-unlink-account-unavailable": { profile: { authFault: { operation: "unlink-account", outcome: "unavailable" } } },
  "auth-unlink-account-rate-limited": { profile: { authFault: { operation: "unlink-account", outcome: "rate-limited" } } },
  "auth-sign-up-email-unavailable": { profile: { authFault: { operation: "sign-up/email", outcome: "unavailable" } } },
  "auth-sign-up-email-rate-limited": { profile: { authFault: { operation: "sign-up/email", outcome: "rate-limited" } } },
  "auth-sign-in-email-unavailable": { profile: { authFault: { operation: "sign-in/email", outcome: "unavailable" } } },
  "auth-sign-in-email-rate-limited": { profile: { authFault: { operation: "sign-in/email", outcome: "rate-limited" } } },
  "auth-inspect-email-verification-unavailable": { profile: { mail: "accepted", authFault: { operation: "inspect-email-verification", outcome: "unavailable" } } },
  "auth-inspect-email-verification-rate-limited": { profile: { mail: "accepted", authFault: { operation: "inspect-email-verification", outcome: "rate-limited" } } },
  "auth-verify-email-unavailable": { profile: { mail: "accepted", authFault: { operation: "verify-email", outcome: "unavailable" } } },
  "auth-verify-email-rate-limited": { profile: { mail: "accepted", authFault: { operation: "verify-email", outcome: "rate-limited" } } },
  "auth-send-verification-email-unavailable": { profile: { authFault: { operation: "send-verification-email", outcome: "unavailable" } } },
  "auth-send-verification-email-rate-limited": { profile: { authFault: { operation: "send-verification-email", outcome: "rate-limited" } } },
  "account-security-not-fresh": { profile: { accountSession: "not-fresh" } },
  "administrator-preferences-unavailable": { profile: { authFault: { operation: "administrator-preferences-read", outcome: "unavailable" } } },
  "measures-own-unavailable": { profile: { measureFault: { operation: "ownList", outcome: "unavailable" } } },
  "measures-admin-unavailable": { profile: { measureFault: { operation: "adminTarget", outcome: "unavailable" } } },
  "measures-admin-config-unavailable": { profile: { measureFault: { operation: "adminTarget", outcome: "configuration-unavailable" } } },
  "measures-create-unavailable": { profile: { measureFault: { operation: "create", outcome: "unavailable" } } },
  "measures-create-config-unavailable": { profile: { measureFault: { operation: "create", outcome: "configuration-unavailable" } } },
  "owner-account-unavailable": { profile: { ownerProfileFault: "account-unavailable" } },
  "owner-history-unavailable": { profile: { ownerProfileFault: "history-unavailable" } },
  "owner-deactivation-unavailable": { profile: { ownerProfileFault: "deactivation-unavailable" } },
  "owner-deactivation-account-state-unavailable": { profile: { ownerProfileFault: "deactivation-account-state-unavailable" } },
  "owner-deactivation-commit-uncertain": { profile: { ownerProfileFault: "deactivation-commit-uncertain" } },
  "authorization-unavailable": { profile: { authorizationRead: "unavailable" } },
  "registry-unavailable": { localization: "registry-unavailable" },
  "ui-storage-unavailable": { localization: "ui-storage-unavailable" },
  "content-storage-unavailable": { localization: "content-storage-unavailable" },
  "generation-disabled": { localization: "generation-disabled" },
  "generation-unavailable": { localization: "generation-unavailable" },
  "generation-budget-denied": { localization: "generation-budget-denied" },
  "generation-status-unavailable": { localization: "generation-status-unavailable" },
  "admission-unavailable": { localization: "admission-unavailable" },
};
export const P3_SCENARIOS = Object.keys(scenarios);

export function p3ShowsAcceptedMail(scenario: string): boolean {
  return Object.hasOwn(scenarios, scenario) && scenarios[scenario]?.profile?.mail === "accepted";
}

export function p3Identity(url: URL) {
  const actor = url.searchParams.get("actor") ?? "member";
  const scenario = url.searchParams.get("scenario") ?? "baseline";
  const selectedActor = P3_ACTORS.find(value => value === actor);
  if (!selectedActor || !Object.hasOwn(scenarios, scenario)) throw new Error("Unknown P3 actor or scenario");
  return { actor: selectedActor, scenario, options: scenarios[scenario]! };
}

/** Decode the public URL without mutating or collapsing its input fields. */
export function parseP3Bootstrap(url: URL, buildKey: string) {
  const identity = p3Identity(url);
  const embedded = url.searchParams.get("embed") === "1";
  const codec = createPagesAddressCodec(url, { ...identity, initialPath: "/en" }, buildKey);
  const path = codec.fromUrl(url, embedded ? "embedded" : "controller");
  return { ...identity, embedded, codec, path };
}
