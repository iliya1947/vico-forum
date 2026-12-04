import { P0_TOPIC_ID } from "../p0/fixture";
import { P0_ATTACHMENT_ID } from "../p0/attachment-fixture";
import type { PreviewActor } from "../p2/raw-baseline";

export interface P3RouteProbe {
  readonly id: string;
  readonly path: string;
  readonly actor: PreviewActor;
  readonly expectedStatus: number;
  /** Root has no loader; exercise its real descendant instead. */
  readonly target?: string;
  readonly location?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly mime?: string;
}

const measureId = "ba0869ee-a2a4-4f6a-b133-197e5ae62f3a";
const draftHeaders = {
  "X-Vico-Editor-Context": encodeURIComponent("topic:" + P0_TOPIC_ID + ":reply"),
  "X-Vico-Operation-Id": "11111111-1111-4111-8111-111111111111",
};

/** Representative route-entry cases, NOT router registration. The real
 * generated manifest remains the sole routing authority. Action-only GET
 * refusals and private foreign/missing resource refusals are explicit;
 * these are not substitutes for their positive interaction cases. */
export const P3_ROUTE_PROBES: readonly P3RouteProbe[] = [
  { id: "root", path: "/en", actor: "guest", expectedStatus: 200, target: "routes/home" },
  { id: "routes/locale-negotiation", path: "/", actor: "guest", expectedStatus: 307, location: "/en/" },
  { id: "routes/auth-api", path: "/api/auth/get-session", actor: "member", expectedStatus: 200 },
  { id: "routes/attachment-upload", path: "/api/attachments", actor: "member", expectedStatus: 200, headers: draftHeaders },
  { id: "routes/attachment-download", path: `/api/attachments/file/${P0_ATTACHMENT_ID}?post=p0-first-post&view=inline`, actor: "guest", expectedStatus: 200, mime: "image/png" },
  { id: "routes/api", path: "/api/p3-unknown", actor: "guest", expectedStatus: 404 },
  { id: "routes/locale-boundary", path: "/he", actor: "guest", expectedStatus: 200 },
  { id: "routes/home", path: "/en", actor: "guest", expectedStatus: 200 },
  { id: "routes/category", path: "/en/categories/sample-category", actor: "guest", expectedStatus: 200 },
  { id: "routes/section", path: "/en/sections/sample-section", actor: "guest", expectedStatus: 200 },
  { id: "routes/topic", path: `/en/topics/${P0_TOPIC_ID}`, actor: "member", expectedStatus: 200 },
  { id: "routes/complaint-submit", path: `/en/topics/${P0_TOPIC_ID}/complaints`, actor: "member", expectedStatus: 405 },
  { id: "routes/complaint-priority-settings", path: "/en/attention/complaints/settings", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-triage", path: "/en/attention/complaints/preview-case-open", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-activity", path: "/en/attention/complaints/preview-case-open/activity", actor: "owner", expectedStatus: 405 },
  { id: "routes/complaint-review", path: "/en/attention/complaints/preview-case-open/review", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-history", path: "/en/attention/complaints/preview-case-resolved/history", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-result", path: "/en/complaints/preview-case-resolved/result", actor: "member", expectedStatus: 200 },
  { id: "routes/complaint-appeal-review", path: "/en/attention/complaints/preview-case-resolved/appeals/preview-case-appeal", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-appeal-context", path: "/en/attention/complaints/preview-case-resolved/appeals/preview-case-appeal/context/p0-first-post", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-appeal-evidence", path: `/en/attention/complaints/preview-case-resolved/appeals/preview-case-appeal/evidence/${P0_ATTACHMENT_ID}`, actor: "owner", expectedStatus: 200, mime: "application/octet-stream" },
  { id: "routes/complaint-review-context", path: "/en/attention/complaints/preview-case-resolved/context/p0-first-post", actor: "owner", expectedStatus: 200 },
  { id: "routes/complaint-review-evidence", path: `/en/attention/complaints/preview-case-resolved/evidence/${P0_ATTACHMENT_ID}`, actor: "owner", expectedStatus: 200, mime: "application/octet-stream" },
  { id: "routes/post-edit", path: "/en/posts/preview-review-post/edit", actor: "member", expectedStatus: 302, location: "/en/topics/preview-review-topic?editPost=preview-review-post#post-preview-review-post" },
  { id: "routes/search", path: "/en/search?q=retry", actor: "guest", expectedStatus: 200 },
  { id: "routes/popular", path: "/en/popular", actor: "guest", expectedStatus: 200 },
  { id: "routes/unanswered", path: "/en/unanswered", actor: "guest", expectedStatus: 200 },
  { id: "routes/unread", path: "/en/unread", actor: "member", expectedStatus: 200 },
  { id: "routes/bookmarks", path: "/en/bookmarks", actor: "member", expectedStatus: 200 },
  { id: "routes/filters", path: "/en/filters", actor: "member", expectedStatus: 200 },
  { id: "routes/profile", path: "/en/users/p0-preview-user", actor: "member", expectedStatus: 200 },
  { id: "routes/owner-deactivate", path: "/en/users/p0-preview-user/owner/deactivate", actor: "owner", expectedStatus: 405 },
  { id: "routes/account-measures", path: "/en/account/measures", actor: "member", expectedStatus: 200 },
  { id: "routes/account-measure", path: `/en/account/measures/${measureId}`, actor: "member", expectedStatus: 404 },
  { id: "routes/credential-sign-in", path: "/en/sign-in", actor: "guest", expectedStatus: 200 },
  { id: "routes/credential-sign-up", path: "/en/sign-up", actor: "guest", expectedStatus: 200 },
  { id: "routes/forgot-password", path: "/en/forgot-password", actor: "guest", expectedStatus: 200 },
  { id: "routes/reset-password", path: "/en/reset-password", actor: "guest", expectedStatus: 200 },
  { id: "routes/verify-email", path: "/en/verify-email", actor: "guest", expectedStatus: 200 },
  { id: "routes/resend-verification", path: "/en/resend-verification", actor: "guest", expectedStatus: 200 },
  { id: "routes/settings", path: "/en/settings", actor: "member", expectedStatus: 200 },
  { id: "routes/settings-forum", path: "/en/settings/forum", actor: "owner", expectedStatus: 200 },
  { id: "routes/settings-user", path: "/en/settings/user", actor: "member", expectedStatus: 200 },
  { id: "routes/settings-account", path: "/en/settings/account", actor: "member", expectedStatus: 200 },
  { id: "routes/settings-privacy", path: "/en/settings/privacy", actor: "member", expectedStatus: 200 },
  { id: "routes/settings-administrator", path: "/en/settings/administrator", actor: "owner", expectedStatus: 200 },
  { id: "routes/presence", path: "/en/presence", actor: "member", expectedStatus: 404 },
  { id: "routes/notifications", path: "/en/notifications", actor: "member", expectedStatus: 200 },
  { id: "routes/mentions", path: "/en/mentions?q=Preview", actor: "member", expectedStatus: 200 },
  { id: "routes/attention", path: "/en/attention", actor: "owner", expectedStatus: 200 },
  { id: "routes/tags", path: "/en/tags", actor: "guest", expectedStatus: 200 },
  { id: "routes/tag", path: "/en/tags/typescript", actor: "guest", expectedStatus: 200 },
  { id: "routes/admin-users", path: "/en/admin/users", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-measures", path: "/en/admin/measures", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-measure", path: `/en/admin/measures/${measureId}`, actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-user", path: "/en/admin/users/p0-preview-user", actor: "owner", expectedStatus: 302, location: "/en/users/p0-preview-user" },
  { id: "routes/admin-forum", path: "/en/admin/forum", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-forum-destinations", path: "/en/admin/forum/destinations", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-topic-move", path: `/en/admin/forum/topics/${P0_TOPIC_ID}/move`, actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-forum-content", path: "/en/admin/forum/content", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-category", path: "/en/admin/forum/categories/sample-category", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-section", path: "/en/admin/forum/sections/sample-section", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-topic", path: `/en/admin/forum/topics/${P0_TOPIC_ID}`, actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-forum-inspect", path: `/en/admin/forum/topics/${P0_TOPIC_ID}/inspect`, actor: "owner", expectedStatus: 200 },
  { id: "routes/admin-forum-hidden-attachment", path: `/en/admin/forum/topics/${P0_TOPIC_ID}/posts/p0-first-post/attachments/${P0_ATTACHMENT_ID}`, actor: "owner", expectedStatus: 404 },
  { id: "routes/admin-history", path: "/en/admin/history", actor: "owner", expectedStatus: 200 },
  { id: "routes/admin", path: "/en/admin", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin", path: "/en/super-admin", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-monitoring", path: "/en/super-admin/monitoring", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-system", path: "/en/super-admin/monitoring/system", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-accounts", path: "/en/super-admin/monitoring/accounts", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-security", path: "/en/super-admin/monitoring/security", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-forum", path: "/en/super-admin/monitoring/forum", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-background", path: "/en/super-admin/monitoring/background", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-localization", path: "/en/super-admin/monitoring/localization", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-integrations", path: "/en/super-admin/monitoring/integrations", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-data", path: "/en/super-admin/monitoring/data", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-files", path: "/en/super-admin/monitoring/files", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-administration", path: "/en/super-admin/monitoring/administration", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-moderation", path: "/en/super-admin/monitoring/moderation", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-notifications", path: "/en/super-admin/monitoring/notifications", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-monitor-history", path: "/en/super-admin/monitoring/system/system.dependencies/history", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-events", path: "/en/super-admin/events", actor: "owner", expectedStatus: 200 },
  { id: "routes/super-admin-infrastructure", path: "/en/super-admin/infrastructure", actor: "owner", expectedStatus: 200 },
  { id: "routes/authorization-admin", path: "/en/admin/authorization", actor: "owner", expectedStatus: 200 },
  { id: "routes/under-development", path: "/en/under-development", actor: "guest", expectedStatus: 200 },
  { id: "routes/not-found", path: "/en/p3-missing-page", actor: "guest", expectedStatus: 404 },
];

/** Source-audited command catalogue, not a dispatch table. Evidence describes
 * authored checks, not executed results. Route entries without action exports
 * remain represented by P3_ROUTE_PROBES; controls submitting to another route
 * are recorded under their canonical action destination. */
export interface P3ActionInventoryEntry {
  readonly id: string;
  readonly commands: readonly string[];
  readonly evidence: string;
  readonly clientAction?: true;
}
export const P3_ACTION_INVENTORY: readonly P3ActionInventoryEntry[] = [
  { id: "routes/auth-api", commands: ["get-session","sign-in/email","sign-up/email","sign-out","sign-in/social","link-social","callback/google","inspect-email-verification","verify-email","send-verification-email","request-password-reset","reset-password","request-password-create","create-password","change-email","confirm-email-change","unlink-account","change-password"], evidence: "P3 canonical Auth and mail interactions; provider-navigation.test.ts; P2 Auth capabilities" },
  { id: "routes/attachment-upload", commands: ["POST upload","DELETE cancel operation"], evidence: "P3 mention/upload and outage interactions; route-inventory.test.ts" },
  { id: "routes/api", commands: ["unknown API → 404"], evidence: "route-inventory.test.ts" },
  { id: "routes/category", commands: ["checkSimilarHelpQuestions","createHelpQuestion"], evidence: "P3 Help creation and discovery modes/filters", clientAction: true },
  { id: "routes/section", commands: ["create topic"], evidence: "P3 create/edit/reply scenario", clientAction: true },
  { id: "routes/topic", commands: ["reply","editPost","editTopicTitle","setTopicMute","setTopicBookmark","setTopicWatch","markTopicRead","closeTopic","reopenTopic","pinTopic","unpinTopic","correctTitleSourceLocale","correctPostSourceLocale","readPostHistory","setTopicVisibility","setPostVisibility","moveTopic","generateTopicTitleTranslation","generatePostBodyTranslation","generateExplicitPostBodyTranslation","submitHelpSignal","withdrawHelpSignal","acceptHelpSignal","rejectHelpSignal","confirmHelpDuplicate","removeHelpDuplicate","appealHelpDuplicate","acceptHelpDuplicateAppeal","rejectHelpDuplicateAppeal","markSolved","selectBestAnswer","markSolutionNeedsReview","markSolutionOutdated","clearSolutionModeration"], evidence: "P3 forum/editor, Admin, Help/Attention and cross-cutting scenarios; P2 forum/localization capabilities. Direct topic acceptance in P2 forum-capabilities.test.ts and direct rejection in route-inventory.test.ts are separate from Attention.", clientAction: true },
  { id: "routes/complaint-submit", commands: ["submit report"], evidence: "P3 Complaint submission; route-inventory.test.ts" },
  { id: "routes/complaint-priority-settings", commands: ["save priority settings"], evidence: "P3 Owner priority form" },
  { id: "routes/complaint-triage", commands: ["change priority manual/auto"], evidence: "P3 Complaint triage" },
  { id: "routes/complaint-activity", commands: ["active heartbeat"], evidence: "P3 Complaint activity; route-inventory.test.ts" },
  { id: "routes/complaint-review", commands: ["note","decision"], evidence: "P3 Complaint review" },
  { id: "routes/complaint-result", commands: ["appeal"], evidence: "P3 participant result" },
  { id: "routes/complaint-appeal-review", commands: ["resolve"], evidence: "P3 reviewer appeal" },
  { id: "routes/profile", commands: ["save-profile","setUserBlock"], evidence: "P3 own profile and personal filter controls" },
  { id: "routes/owner-deactivate", commands: ["deactivate"], evidence: "P3 Owner unified profile; route-inventory.test.ts" },
  { id: "routes/account-measure", commands: ["appeal"], evidence: "P3 measure appeals" },
  { id: "routes/settings-forum", commands: ["update registration flags"], evidence: "P3 registration policy and closed signup" },
  { id: "routes/settings-user", commands: ["save-locale"], evidence: "P3 personal settings" },
  { id: "routes/settings-account", commands: ["change-password","revoke-one","revoke-others"], evidence: "P3 Account security and Auth/mail" },
  { id: "routes/settings-privacy", commands: ["save-online-visibility"], evidence: "P3 personal settings" },
  { id: "routes/presence", commands: ["heartbeat"], evidence: "P3 privacy and route-inventory.test.ts" },
  { id: "routes/notifications", commands: ["open"], evidence: "P3 notification navigation" },
  { id: "routes/attention", commands: ["acceptHelpSignal","rejectHelpSignal","acceptHelpDuplicateAppeal","rejectHelpDuplicateAppeal"], evidence: "P3 Help Signals and Security Attention" },
  { id: "routes/admin-measures", commands: ["create"], evidence: "P3 measure controls" },
  { id: "routes/admin-measure", commands: ["change","lift","review"], evidence: "P3 measure controls" },
  { id: "routes/admin-forum", commands: ["createCategory"], evidence: "P3 administrative structures" },
  { id: "routes/admin-category", commands: ["renameCategory","reorderCategory","createSection"], evidence: "P3 administrative structures" },
  { id: "routes/admin-section", commands: ["renameSection","reorderSection","moveSection"], evidence: "P3 administrative structures" },
  { id: "routes/authorization-admin", commands: ["createRole","renameRole","roleGrants","deleteRole","assignRole","override"], evidence: "P3 six Owner authorization forms" },
];
