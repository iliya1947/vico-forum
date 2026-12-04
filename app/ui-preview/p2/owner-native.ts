import { PERMISSION_CATALOG } from "../../authorization/catalog";
import { USER_MEASURE_RESTRICTION_IDS } from "../../admin/user-measure-restrictions";
import { HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import { NATIVE_MONITORS, type NativeMonitorKey } from "../../../db/owner-monitor-catalog";
import type { NativeCurrentMonitor } from "../../../db/owner-native-current";
import type { OwnerNativeMonitoring } from "../../../db/hyperdrive-owner-system";
import type { createP2AuthorizationState } from "./authorization-read";
import type { createP2MeasureState } from "./measure-state";
import type { createP2ComplaintsState } from "./complaints-state";
import type { P2ForumState } from "./forum-state";
import type { P2SettingsState } from "./settings-state";
import type { P2OwnerHistory } from "./owner-history";
import type { createP2LocalizationState } from "./localization-state";

const count = (rows: readonly unknown[]) => String(rows.length);
const restrictions = USER_MEASURE_RESTRICTION_IDS;
const reasons = ["spam", "harassment", "threats", "fraud-phishing", "malicious-content", "personal-data", "impersonation", "other"] as const;
const signalKinds = ["needs-details", "needs-review", "solution-outdated", "duplicate"] as const;
const notificationKinds = ["reply", "mention", "complaint-decision", "complaint-appeal-result"] as const;
type Values = NativeCurrentMonitor["values"];

export function createP2OwnerNative(forum: P2ForumState, settings: P2SettingsState,
  authorization: ReturnType<typeof createP2AuthorizationState>, measures: ReturnType<typeof createP2MeasureState>,
  complaints: ReturnType<typeof createP2ComplaintsState>, history: P2OwnerHistory,
  localization: ReturnType<typeof createP2LocalizationState>): OwnerNativeMonitoring {
  function values(now: Date): Record<NativeMonitorKey, Values> {
    const topics = [...forum.topics.values()], posts = [...forum.posts.values()];
    const revisions = [...forum.revisions.values()];
    const titles = revisions.filter(row => row.kind === "topic-title"), bodies = revisions.filter(row => row.kind === "post-body");
    const titleCurrent = topics.filter(row => titles.some(revision => revision.id === row.titleRevisionId && revision.contentId === row.id));
    const bodyCurrent = posts.filter(row => bodies.some(revision => revision.id === row.bodyRevisionId && revision.contentId === row.id));
    const recent = (at: Date) => at <= now && at.getTime() >= now.getTime() - 86400000;
    const presence = settings.readPresence(), fresh = presence.filter(row => row.seenAt.getTime() >= now.getTime() - 300000);
    const visible = fresh.filter(row => forum.user(row.userId)?.state.status === "active" && settings.showOnline(row.userId));
    const auth = authorization.read(), measure = measures.monitoring(), complaint = complaints.monitoring();
    const registration = settings.readRegistration();
    const signals = [...forum.signals.values()], duplicates = [...forum.duplicates.values()];
    const help = topics.filter(row => row.sectionId === HELP_SOLUTIONS_SERVICE_SECTION_ID);
    const notifications = [...forum.notifications.values()];
    const unread = notifications.filter(row => row.readAt === null);
    const oldest = unread.map(row => row.createdAt).sort((a, b) => a.getTime() - b.getTime())[0];
    const validTargets = notifications.filter(row => row.kind === "reply" || row.kind === "mention"
      ? Boolean(row.topicId && row.postId && forum.posts.get(row.postId)?.topicId === row.topicId && forum.topics.has(row.topicId))
      : row.kind === "complaint-decision"
        ? complaint.decisions.some(decision => decision.caseId === row.caseId)
        : complaint.appeals.some(appeal => appeal.id === row.appealId && appeal.caseId === row.caseId));
    return {
      "forum.structure": { categories: count(forum.categories), sections: count(forum.sections), topics: count(topics), posts: count(posts),
        tags: String(forum.tags.size), tagLinks: String(topics.reduce((sum, row) => sum + row.tags.length, 0)) },
      "forum.state": { openTopics: count(topics.filter(row => !row.isClosed)), closedTopics: count(topics.filter(row => row.isClosed)),
        pins: count(topics.filter(row => row.isPinned)), helpSolved: count(help.filter(row => row.isSolved)),
        helpBestAnswers: count(help.filter(row => row.bestAnswerPostId !== null)), activeDuplicates: count(duplicates) },
      "forum.content": { currentTitles: count(titleCurrent), currentBodies: count(bodyCurrent), titleRevisions: count(titles), bodyRevisions: count(bodies),
        titleRevisions24h: count(titles.filter(row => recent(row.createdAt))), bodyRevisions24h: count(bodies.filter(row => recent(row.createdAt))),
        missingCurrentTitles: String(topics.length - titleCurrent.length), missingCurrentBodies: String(posts.length - bodyCurrent.length) },
      "forum.presence": { visible: count(visible), staleRetained: String(presence.length - fresh.length), excludedRetained: String(fresh.length - visible.length) },
      "administration.authorization": { roles: count(auth.roles), roleGrants: String(auth.roles.reduce((sum, row) => sum + row.grants.length, 0)),
        assignments: count(auth.assignments), allowOverrides: count(auth.overrides.filter(row => row.effect === "allow")),
        denyOverrides: count(auth.overrides.filter(row => row.effect === "deny")), catalogPermissions: String(PERMISSION_CATALOG.length) },
      "administration.measures": { total: count(measure.rows), active: count(measure.rows.filter(row => measure.status(row) === "active")),
        effective: count(measure.rows.filter(row => restrictions.some(key => measure.effective(row, key)))),
        expired: count(measure.rows.filter(row => measure.status(row) === "expired")), lifted: count(measure.rows.filter(row => measure.status(row) === "lifted")),
        ...Object.fromEntries(restrictions.map((key, i) => ["restriction" + i, count(measure.rows.filter(row => measure.effective(row, key)))])),
        ...Object.fromEntries(["pending", "accepted", "rejected", "moot"].map(key =>
          ["appeals" + key[0]!.toUpperCase() + key.slice(1), count(measure.appealRows.filter(row => row.status === key))])),
        mootTimeUnproven: count(measure.appealRows.filter(row => row.status === "moot" && (!row.resolvedAt || row.resolvedAt < row.createdAt))) },
      "administration.registration": { googleEnabled: registration.googleRegistrationEnabled, emailEnabled: registration.emailRegistrationEnabled,
        version: registration.version, updatedAt: registration.updatedAt },
      "moderation.help": { signals: count(signals),
        ...Object.fromEntries(["pending", "accepted", "rejected", "withdrawn", "superseded"].map(key => [key, count(signals.filter(row => row.status === key))])),
        ...Object.fromEntries(signalKinds.map((key, i) => ["signalKind" + i, count(signals.filter(row => row.kind === key))])),
        actionableSignals: count(signals.filter(row => row.status === "pending" && help.some(topic => topic.id === row.topicId))),
        pendingDuplicateAppeals: count(duplicates.filter(row => row.appeal !== null)),
        retainedDuplicateAppeals: null, activeDuplicates: count(duplicates) },
      "moderation.complaints": { cases: count(complaint.cases), open: count(complaint.cases.filter(row => row.state === "open")),
        resolved: count(complaint.cases.filter(row => row.state === "resolved")), reports: count(complaint.reports),
        pendingAppeals: count(complaint.appeals.filter(row => row.status === "pending")),
        liveReviewers: count(complaint.activity.filter(row => row.expiresAt > now)), expiredReviewers: count(complaint.activity.filter(row => row.expiresAt <= now)),
        settingsVersion: complaint.settings.version,
        ...Object.fromEntries(reasons.map((key, i) => ["weight" + i, complaint.settings.weights[key]])),
        ...Object.fromEntries([1, 2, 3].map(priority => ["priority" + priority, count(complaint.cases.filter(row => row.state === "open" && complaint.priorities(row).priority === priority))])) },
      "notifications.inbox": { total: count(notifications), unread: count(unread), read: String(notifications.length - unread.length),
        ...Object.fromEntries(notificationKinds.map((key, i) => ["notificationKind" + i, count(notifications.filter(row => row.kind === key))])),
        oldestUnreadAt: oldest?.toISOString() ?? null,
        oldestUnreadAgeSeconds: oldest ? String(Math.max(0, Math.floor((now.getTime() - oldest.getTime()) / 1000))) : null,
        validTargets: count(validTargets), missingTargets: String(notifications.length - validTargets.length) },
    };
  }
  return {
    async readNativeCurrent(area) {
      if (!Object.hasOwn(NATIVE_MONITORS, area)) throw new Error("Unknown Owner area");
      const now = forum.clock(), all = values(now);
      const monitors: NativeCurrentMonitor[] = NATIVE_MONITORS[area].map(key => ({
        key, values: all[key], schemaVersion: 1, source: "database", quality: "measured", capability: "available", enabled: true,
        recording: "unavailable", coverageFrom: history.entries().filter(row => row.monitorKeys.includes(key)).map(row => row.occurredAt).sort()[0] ?? null,
        lastObservedAt: null,
      }));
      return { observedAt: now.toISOString(), recording: "unavailable", monitors };
    },
    async readTaskCurrent() {
      // P2 generation acknowledgements do not create a durable worker task.
      // The local status overlay represents planned work, not a running provider.
      const rows = localization.monitoring().statuses;
      const values = {
        pending: count(rows.filter(row => row.state === "pending")), processing: count(rows.filter(row => row.state === "processing")),
        stale: null, completed: count(rows.filter(row => row.state === "completed")), failed: count(rows.filter(row => row.state === "failed")),
        kind0: "0", kind1: count(rows.filter(row => row.contentType === "topic-title")), kind2: count(rows.filter(row => row.contentType === "post-body")),
        pendingUnattempted: null, pendingRetryReleased: null, oldestPendingAgeMs: null, processingLive: null, processingExpired: null,
        oldestClaimAgeMs: null, oldestExpiredLeaseAgeMs: null, withAttemptsRemaining: null, atAttemptBudget: null,
        failedTerminal: null, failedRetryExhausted: null, failureGroupCount: null, allowanceLeasing: null, allowanceAdmitted: null,
        allowanceDeferred: count(rows.filter(row => row.state === "deferred")), deferredWaiting: null, deferredReady: null,
        oldestDeferredAgeMs: null, earliestRetryInMs: null, allowanceReasonGroupCount: null, reconciliationAttempted: "0",
        agedPending60s: null, reconciliationAttemptedAt: null, hooksImplemented: true, runtimeWired: false, runtimeEnabled: false, bestEffort: true,
        failureGroupsShown: "0", failureGroupsTruncated: false, reasonGroupsShown: "0", reasonGroupsTruncated: false, unrecognizedCodesGrouped: true,
      };
      return { monitorKey: "background.translation", schemaVersion: 1, source: "database", quality: "measured",
        observedAt: forum.clock().toISOString(), values, recording: "unavailable", coverageFrom: null, lastObservedAt: null };
    },
  };
}
