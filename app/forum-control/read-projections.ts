import { COMPLAINT_REASONS } from "../../db/complaints-domain";
import { DATA_COUNT_GROUPS, DATA_LOCALIZATION_COUNTS, DATA_COMPATIBILITY_COLUMNS, DATA_LOCALIZATION_COMPATIBILITY_COLUMNS,
  DATA_MONITOR_KEYS, type DataCheck, type OwnerDataCurrent } from "../../db/owner-data-catalog";
import type { OwnerLocalizationCurrent } from "../../db/owner-localization-monitoring";
import { STORAGE_SLOTS } from "../observability/storage-observations";
import { readResultByteLimit } from "./read-result-limits";

type Scalar = "text" | "number" | "boolean" | "scalar";
type Shape = Scalar | RecordShape | readonly [Shape] | readonly ["scalar", RecordShape];
interface RecordShape { readonly [key: string]: Shape }
const record = (text = "", number = "", boolean = "", nested: RecordShape = {}): RecordShape => ({
  ...Object.fromEntries(text.split(" ").filter(Boolean).map(key => [key, "text"])),
  ...Object.fromEntries(number.split(" ").filter(Boolean).map(key => [key, "number"])),
  ...Object.fromEntries(boolean.split(" ").filter(Boolean).map(key => [key, "boolean"])),
  ...nested,
});
const page = (item: Shape) => record("", "total page", "hasMore", { items: [item] });
const complaintReviewPage = (item: Shape) => record("", "total page", "hasMore pageLimitReached", { items: [item] });
const name = record("id name");
const category = record("id name", "sectionCount topicCount postCount", "reserved");
const section = record("id name", "topicCount postCount", "service", { category: name });
const topicSummary = record("id title sourceLocale", "postCount", "isSolved");
const evidence = record("id fileName detectedType path", "byteSize");
const revision = record("id revisionId originalContent sourceLocale createdAt");
const historyRevision = { ...revision, originalContentOffset: "number", originalContentHasMore: "boolean" } as const;
const user = record("id name");
const role = record("id slug displayName", "", "isSystem", { grants: ["text"] });
// Closed semantic fields from the existing Owner History sources and their
// bounded monitor producers. Never derive permitted keys from a stored payload.
const indexed = (size: number, names: (index: number) => string[]) =>
  Array.from({ length: size }, (_, index) => names(index)).flat();
const dataFields = (source: string, check: string, fields: readonly string[]) =>
  ["status", "code", ...fields].map(field => source + ":" + check + ":" + field);
const dataAggregateKeys = [
  // Data monitoring stores fixed source/check/field combinations, not
  // arbitrary prefixed payload keys. Reuse its code-owned relation catalog.
  Object.entries(DATA_COUNT_GROUPS).flatMap(([group, fields]) => dataFields("web-database", "counts." + group, fields)),
  dataFields("localization-database", "counts.localization", DATA_LOCALIZATION_COUNTS),
  ...(["web-database", "localization-database"] as const).map(source => dataFields(source, "server", ["serverVersion", "requiredMajor", "supportedMajor"])),
  Object.keys(DATA_COMPATIBILITY_COLUMNS).flatMap(check => dataFields("web-database", check, ["columnsChecked", "mismatchedColumns"])),
  Object.keys(DATA_LOCALIZATION_COMPATIBILITY_COLUMNS).flatMap(check => dataFields("localization-database", check, ["columnsChecked", "mismatchedColumns"])),
  dataFields("web-database", "relationships", ["topicCurrentTitle", "postCurrentBody", "postTopic", "notificationPost", "notificationDecision", "notificationAppeal", "notificationKind", "attachmentPublication", "attachmentDraft", "attachmentEvidence"]),
  "ownerEvents observations administration attachmentEvidenceSource attemptPatterns attemptState titleRevisions postRevisions complaintEvents helpSignals measureAppeals notifications".split(" ").flatMap(check => dataFields("web-database", check, ["rows", "first", "last", "unprovenTime"])),
  dataFields("web-database", "terminalCoverage", ["helpTerminalTime", "mootTerminalTime", "notificationReadTime", "complaintTerminalTime", "helpHumanAttribution", "measureHumanAttribution", "complaintHumanAttribution"]),
  dataFields("web-database", "sampleSchemas", ["distinctVersions", "versions", "versionsComplete"]),
  dataFields("web-database", "factSchemas", ["versionedFactRows", "unversionedFactRows", "unrecognizedFactRows", "factDistinctVersions", "factVersions", "factVersionsComplete"]),
  dataFields("web-database", "lifecycle", ["deactivated", "minimumBoundaryFuture", "minimumBoundaryReached", "invalidTuple"]),
].flat();
const dataCheckFields = new Map<string, string[]>();
for (const key of dataAggregateKeys) {
  const separator = key.lastIndexOf(":");
  const address = key.slice(0, separator), field = key.slice(separator + 1);
  const fields = dataCheckFields.get(address) ?? [];
  if (field !== "status" && field !== "code") fields.push(field);
  dataCheckFields.set(address, fields);
}

const ownerHistoryFields = [
  // Original System, authentication, account, Admin and attachment facts.
  "state component version code count latencyMs build method linkContext context actorUserId targetUserId entityType entityId operationId retainAtLeastUntil targetType targetId uploadId uploadedByUserId detectedType reason declaredByteSize",
  "beforeGoogleEnabled afterGoogleEnabled beforeEmailEnabled afterEmailEnabled beforeVersion afterVersion beforeExists beforeName afterName beforeSortPosition afterSortPosition beforeCategoryId afterCategoryId beforeCategoryName afterCategoryName beforeSectionId afterSectionId beforeSectionName afterSectionName neighborId neighborBeforePosition neighborAfterPosition beforeStructureVersion afterStructureVersion",
  // Coalesced attempt groups and native source events.
  "recordingEpochStart networkIp networkQuality operation outcome httpStatus directCode firstOccurredAt lastOccurredAt saturated slot topicId postId revisionId sourceLocale caseId complaintId decisionId noteId appealId priority signalId signalKind originalTopicId relationshipId measureId actorSource notificationKind",
  // Operational facts and fixed storage sample fields.
  "schemaVersion sourceTransitionAt taskId runId taskKind generation attemptCount maxAttempts attemptStarted selected enqueued enqueueFailures pending expiredProcessing calls succeeded failed durationMs failureCode failureDisposition byteSize attachmentId referenceCreatedAt addedCount removedCount perFileDetailsComplete prunedRefs assetClaimed assetDeleted assetFailed journalClaimed journalDeleteAcknowledged journalDeletedRows journalRetiredRegistered journalFailed markerClaimed markerDeleteAcknowledged markerFailed partialCounts stoppedPhase mailPurpose mailTransport mailOutcome resultClass category phase callReturnedAt sampleScope",
  // Account/Security and native forum monitoring.
  "total created24h activeUsers deactivatedUsers retentionPendingUsers passwordUsers googleUsers bothUsers active expiredRetained googleEnabled emailEnabled updatedAt attributedAttempts rateLimitedAttempts retainedPatterns unknownAttempts overflowAttempts gapAttempts lastSeenAt currentHourAuthenticatedUsed currentHourAnonymousUsed hourlyCapacityPerPool evidence24h lastEventAt",
  "categories sections topics posts tags tagLinks openTopics closedTopics pins helpSolved helpBestAnswers activeDuplicates currentTitles currentBodies titleRevisions bodyRevisions titleRevisions24h bodyRevisions24h missingCurrentTitles missingCurrentBodies visible staleRetained excludedRetained roles roleGrants assignments allowOverrides denyOverrides catalogPermissions effective expired lifted appealsPending appealsAccepted appealsRejected appealsMoot mootTimeUnproven signals accepted rejected withdrawn superseded actionableSignals pendingDuplicateAppeals retainedDuplicateAppeals cases open resolved reports pendingAppeals liveReviewers expiredReviewers settingsVersion priority1 priority2 priority3 unread read oldestUnreadAt oldestUnreadAgeSeconds validTargets missingTargets",
  // Task, file, localization and integration monitoring.
  "processing stale completed pendingUnattempted pendingRetryReleased oldestPendingAgeMs processingLive processingExpired oldestClaimAgeMs oldestExpiredLeaseAgeMs withAttemptsRemaining atAttemptBudget failedTerminal failedRetryExhausted failureGroupCount allowanceLeasing allowanceAdmitted allowanceDeferred deferredWaiting deferredReady oldestDeferredAgeMs earliestRetryInMs allowanceReasonGroupCount reconciliationAttempted agedPending60s reconciliationAttemptedAt hooksImplemented runtimeWired runtimeEnabled bestEffort failureGroupsShown failureGroupsTruncated reasonGroupsShown reasonGroupsTruncated unrecognizedCodesGrouped",
  "assets assetBytes activeAssets deletingAssets publishedAssets draftAssets evidenceAssets unreferencedAssets uploadJournal uploadPreparing uploadReady uploadClaimed oldestUploadAgeMs draftOperationsActive draftOperationsStale draftRefsActive draftRefsStale retainedDraftContexts publicationReferences evidenceReferences cleanupClaims cleanupClaimsLive cleanupClaimsExpired eligibleUnreferenced deletingReferenced oldestCleanupClaimAgeMs eligibleUploadJournal sweepCursorPresent sweepClaimed sweepClaimLive sweepClaimExpired sweepClaimAgeMs codeAvailable schedulerWired schedulerEnabled recordingBestEffort",
  "configuredLocales activeLocales registryHealthy defaultEnglishValid sourceStructuralValid shippedKeys namespaces targetLocales expectedUnits localManual persistentManual machine retainedMachine missingUnits staleRows invalidRows approvedRows bundlesExpected bundlesRetained bundlesCurrent bundlesStale bundlesInvalid bundlesMissing bundlesDifferFromRows servedMissingUnits machinePolicyConfigured eligiblePairs sameLocale sourceUnresolved noTranslatableContent currentManual currentMachine missingPairs invalidResults staleRetainedResults providerCapabilityMeasured budgetCounters usedUnits activeUsedUnits expiredUsedUnits globalCounters requesterCounters scopeGroups windowGroups windowsShown windowsTruncated limitsConfigured sourceObservedAt sourceConnection",
  "webBindingPresent localizationBindingPresent webRoutingRole localizationRoutingRole requiredLocalizationOutcome requiredLocalizationObservedAt requiredLocalizationQuality googleParametersPresent googleCallbackCoverageMeasured genericSessionProviderKnown mailModeRequested mailProviderParametersPresent bucketBound fixedSampleSlots allCallsMeasured generationEnabled generationAdmissionWired providerWired enqueuerWired consumerWired",
  "checks successful incompatible unavailable",
].flatMap(group => group.split(" ")).concat(
  indexed(12, i => ["restriction" + i]),
  indexed(4, i => ["signalKind" + i, "notificationKind" + i]),
  indexed(8, i => ["weight" + i]),
  indexed(3, i => ["kind" + i, "currentTasks" + i, "staleRevisionTasks" + i, "missingSpecifications" + i, "headsWithoutTask" + i]),
  indexed(20, i => ["failure" + i + "Code", "failure" + i + "Disposition", "failure" + i + "Count", "reason" + i + "Code", "reason" + i + "Count"]),
  indexed(14, i => ["type" + i + "activeCount", "type" + i + "activeBytes", "type" + i + "deletingCount", "type" + i + "deletingBytes"]),
  dataAggregateKeys,
);
const ownerValues: RecordShape = Object.fromEntries(ownerHistoryFields.map(key => [key, "scalar" as const]));
const ownerEvent = record("id origin occurredAt recordedAt kind source quality", "", "", {
  monitorKeys: ["text"], values: ownerValues,
});
// AdminHistoryChange is a closed native union. Its before/after fields can
// be scalar changes or typed state snapshots. Internal fingerprints and
// arbitrary context properties are not part of this model projection.
const adminHistoryState = record("id slug name sortPosition categoryId categoryName sectionId sectionName expiresAt",
  "version", "googleRegistrationEnabled emailRegistrationEnabled lifted", { restrictions: ["text"] });
const adminHistoryStateOrScalar = ["scalar", adminHistoryState] as const;
const adminHistoryEffect = record("action", "", "", {
  context: record("postId relationshipId originalTopicId", "", "", { before: "scalar", after: "scalar" }),
});
const adminEvent = record("eventId at action targetType targetId actorId actorLabel targetLabel reason", "", "", {
  context: record("slug permission topicId postId observedRevisionId previousRevisionId revisionId signalId kind resolution relationshipId originalTopicId viaSignalId appealId outcome remedy targetUserId neighborId neighborBeforePosition neighborAfterPosition",
    "", "", {
      before: adminHistoryStateOrScalar, after: adminHistoryStateOrScalar,
      previousVersion: "scalar", version: "scalar", added: ["text"], removed: ["text"],
      resolvedAppeal: record("id outcome"), effect: adminHistoryEffect,
    }),
});
const measure = record("id createdAt expiresAt liftedAt status initialReason latestChangeReason", "version usedAppeals", "pendingAppeal", { restrictions: ["text"] });
const measureAppeal = record("id body status createdAt resolvedAt explanation remedy", "ordinal");
const measureState = record("expiresAt", "version", "lifted", { restrictions: ["text"] });
const weight = record("", COMPLAINT_REASONS.join(" "));
const queueCase = record("id state kind topicId postId revisionId topicTitle topicLocale topicDirection excerpt sourceLocale excerptDirection firstReportedAt lastReportedAt",
  "version reportCount automaticPriority priorityOverride priority", "activeElsewhere", { reasons: weight });
const appeal = record("id caseId decisionId topicId postId targetId status outcome argument reasoning side createdAt resolvedAt kind excerpt sourceLocale initialOutcome effectiveOutcome", "ordinal", "ownInitialDecision", { appellant: user });
const decision = record("id outcome reasoning createdAt reviewerName");
const contextPost = record("id topicId createdAt excerpt sourceLocale", "number", "truncated", { source: revision, author: user });
const review = record("id previousCaseId state kind targetId topicId postId", "version automaticPriority priorityOverride priority independentReporterCount",
  "activeElsewhere targetPresent", {
    reported: revision, current: revision, currentTopicTitle: revision, decision,
    reports: complaintReviewPage(record("id reason explanation createdAt", "", "", { reporter: user })),
    notes: complaintReviewPage(record("id body createdAt", "", "", { author: user })),
    evidence: complaintReviewPage(evidence), context: complaintReviewPage(contextPost),
    topic: record("id authorId sectionId bestAnswerPostId duplicateRelationshipId", "", "isPinned isSolved", {
      title: revision, duplicateOf: record("id"), pendingHelpDuplicateAppeal: record("id"),
      bestAnswer: record("id solutionModerationStatus solutionOutdatedReason"),
    }),
  });
const ownerHistory = record("", "", "", { entries: [ownerEvent],
  coverage: [record("origin source state status quality reason count")] });
const attachmentSecurity = record("id uploadId uploadedByUserId contextKey fileName declaredMime detectedType reason createdAt", "declaredByteSize");
const hidden = record("id topicId kind parentPostId visibilityChangedAt currentRevisionId changedAt", "visibilityVersion",
  "isHidden isOrdinary topicHidden parentUnavailable", { lastEvent: record("action at reason") });
const monitors = record("area state", "", "", {
  measures: [record("path", "", "", { value: "scalar" })],
  areas: [record("area status", "", "", { sources: [record("id connection status observedAt code")] })],
});

const dataEntry = record("field", "", "", { value: "scalar" });
const dataCheck = record("id source observedAt status code", "omittedEntries", "aggregateMismatch", {
  aggregateEntries: [dataEntry],
});
const monitorData = record("area compiledExpectedMigration deployedMigration", "", "", {
  monitors: [record("key source quality observedAt recording coverageFrom lastObservedAt", "schemaVersion", "", {
    summary: record("", "checks successful incompatible unavailable"), checks: [dataCheck],
  })],
});

const retainedStorageSample = record("id observedAt ageMs", "", "", {
  value: record("operation resultClass category phase callReturnedAt", "durationMs"),
});
const storageMonitor = { ...monitors,
  storageSamples: Object.fromEntries(STORAGE_SLOTS.map(scope => [scope, retainedStorageSample] as const)),
} as const;
const localizationValues = {
  "localization.registry": "configuredLocales activeLocales registryHealthy defaultEnglishValid sourceStructuralValid".split(" "),
  "localization.ui": "shippedKeys namespaces targetLocales expectedUnits localManual persistentManual machine retainedMachine missingUnits staleRows invalidRows approvedRows bundlesExpected bundlesRetained bundlesCurrent bundlesStale bundlesInvalid bundlesMissing bundlesDifferFromRows servedMissingUnits machinePolicyConfigured".split(" "),
  "localization.content": "titleRevisions bodyRevisions eligiblePairs sameLocale sourceUnresolved noTranslatableContent currentManual currentMachine missingPairs invalidResults staleRetainedResults runtimeEnabled runtimeWired providerCapabilityMeasured".split(" ").concat(
    indexed(3, index => ["currentTasks", "staleRevisionTasks", "missingSpecifications", "headsWithoutTask"].map(field => field + index))),
  "localization.budget": "budgetCounters usedUnits activeUsedUnits expiredUsedUnits globalCounters requesterCounters scopeGroups windowGroups windowsShown windowsTruncated limitsConfigured".split(" "),
} satisfies Record<OwnerLocalizationCurrent["monitors"][number]["key"], string[]>;
const localizationSourceValues = ["sourceObservedAt", "sourceConnection"];
const localizationDetailCount = record("", "nativeCount returnedCount");
const monitorLocalization = record("area", "", "", {
  monitors: [record("key source quality observedAt recording coverageFrom lastObservedAt", "schemaVersion", "", {
    values: Object.fromEntries([...Object.values(localizationValues).flat(), ...localizationSourceValues].map(field => [field, "scalar" as const])),
  })],
  locales: [record("tag direction translationStatus")],
  bundles: [record("locale namespace status storedVersion servedVersion rowVersion servedMissing")],
  budgetWindows: [record("scope pool windowStart expiresAt usedUnits counterCount")],
  detailCoverage: record("", "", "", {
    locales: localizationDetailCount, bundles: localizationDetailCount, budgetWindows: localizationDetailCount,
  }),
});

export const readProjections = {
  list_categories: record("structureVersion", "total", "", { items: [category] }),
  read_category: record("structureVersion", "", "", { category, sections: page(section) }),
  read_section: { ...section, structureVersion: "text" },
  list_section_topics: record("structureVersion", "", "", { section, topics: page(topicSummary) }),
  search_topics: record("", "", "", { items: [record("id title sourceLocale authorName authorIdentityKind activityAt", "postCount", "", {
    section: name, category: name, tags: [record("key name")],
  })] }),
  list_structure_destinations: record("structureVersion", "total", "", { items: [record("id name", "", "", { category: name })] }),
  read_topic_move_context: record("topicId locationVersion structureVersion", "", "isHidden", {
    currentSection: record("id name", "", "", { category: name }),
  }),
  read_topic: record("id authorName authorIdentityKind sectionId bestAnswerPostId createdAt duplicateRelationshipId locationVersion structureVersion",
    "visibilityVersion closureVersion", "isSolved isClosed needsDetails duplicateDisputed isPinned", {
      title: revision, section, duplicateOf: record("id title", "", "unavailable"), tags: [record("key name")],
      posts: [record("id kind parentPostId authorName authorIdentityKind createdAt editedAt solutionModerationStatus solutionOutdatedReason solutionOutdatedReasonKind",
        "visibilityVersion number", "", { body: revision, attachments: [evidence] })],
    }),
  read_post_revisions: record("", "", "", { items: [historyRevision] }),
  list_hidden_topics: record("", "", "", { items: [hidden] }),
  list_hidden_posts: record("", "", "", { items: [hidden] }),
  inspect_hidden_topic: hidden,
  inspect_hidden_post: hidden,
  read_hidden_post_revisions: record("", "", "", { items: [historyRevision] }),
  read_hidden_attachment: evidence,
  read_attention_signals: record("", "page", "hasMore pageLimitReached", { cases: [record("id type topicId kind createdAt submittedByName topicTitle title targetPostId", "", "topicUnavailable", {
    original: record("id title"), explanation: "text",
  })] }),
  read_attention_security: record("", "page", "hasMore pageLimitReached", { events: [attachmentSecurity] }),
  list_users: record("", "total", "", { items: [record("id name joinedAt identityKind")] }),
  read_user_profile: record("id name bio joinedAt identityKind", "messageCount bestAnswerCount", "", { role }),
  read_user_authorization: record("userId authoritySource", "", "explicitAssignment", { user, role, grants: ["text"], effectivePermissions: ["text"],
    overrides: [record("permission permissionKey effect")] }),
  read_user_measures: record("id name", "", "", { measures: [measure] }),
  list_measures: record("", "nextPage", "pageLimitReached", { appeals: [record("id measureId submittedAt targetUserId targetName", "ordinal")] }),
  read_measure: { ...measure, targetUserId: "text", targetName: "text", canMutate: "boolean", appeals: [measureAppeal], timeline: [record("action occurredAt reason outcome remedy", "", "", { before: measureState, after: measureState })] },
  read_role: role,
  read_owner_user_private_profile: record("targetUserId email createdAt updatedAt observedAt", "", "emailVerified hasPassword", {
    lifecycle: record("status deactivatedAt deactivatedByUserId retainAtLeastUntil"), linkedMethods: ["text"],
    sessionCounts: record("active expiredRetained"),
    sessions: [record("id createdAt expiresAt status deviceLabel recordedIp", "", "current")],
    history: ownerHistory, nextHistoryCursor: "text",
  }),
  list_complaint_cases: record("", "total page", "hasMore pageLimitReached", { cases: [queueCase] }),
  read_complaint_triage: queueCase,
  read_complaint_review: review,
  read_complaint_context: contextPost,
  read_complaint_evidence: evidence,
  list_resolved_complaints: record("", "total page", "hasMore pageLimitReached", { cases: [record("id caseId topicId postId targetId kind state outcome decidedAt resolvedAt lastReportedAt topicTitle sourceLocale text", "version reportCount independentReporterCount")] }),
  read_complaint_history: record("caseId outcome resolvedAt", "total page", "hasMore pageLimitReached", { events: [record("id kind type occurredAt createdAt moderatorName reason explanation noteBody decisionOutcome reasoning appealArgument appealSide appealOutcome appealReasoning reporterName reporterId appellantName appellantId", "priorityOverride appealOrdinal")] }),
  list_pending_complaint_appeals: record("", "total page", "hasMore pageLimitReached", { appeals: [appeal] }),
  read_complaint_appeal: record("", "", "", { appeal, caseReview: review, appeals: [appeal] }),
  read_complaint_appeal_context: contextPost,
  read_complaint_appeal_evidence: evidence,
  read_complaint_priority_settings: record("", "version", "", { weights: weight }),
  read_admin_history: record("", "", "", { events: [adminEvent] }),
  read_super_admin_overview: { ...monitors, recentUnavailable: "boolean", sampleCoverageUnavailable: "boolean" },
  read_monitor_system: monitors,
  read_monitor_accounts: monitors,
  read_monitor_security: monitors,
  read_monitor_forum: monitors,
  read_monitor_localization: monitorLocalization,
  read_monitor_notifications: monitors,
  read_monitor_files: storageMonitor,
  read_monitor_administration: monitors,
  read_monitor_moderation: monitors,
  read_monitor_background: monitors,
  read_monitor_data: monitorData,
  read_monitor_integrations: storageMonitor,
  read_monitor_infrastructure: monitors,
  read_owner_history: ownerHistory,
  read_owner_event_log: ownerHistory,
  read_registration_settings: record("", "version", "googleRegistrationEnabled emailRegistrationEnabled"),
  read_authorization_settings: record("", "", "", { roles: [role] }),
} as const satisfies Record<Exclude<import("./read-tool-contract").ReadToolName, "read_admin_overview">, RecordShape>;

function fieldSchema(shape: Shape): object {
  if (shape === "scalar") return { type: ["string", "number", "boolean", "null"] };
  if (typeof shape === "string") return { type: [shape === "text" ? "string" : shape, "null"] };
  if (shape instanceof Array) return shape.length === 2
    ? { anyOf: [fieldSchema(shape[0]), fieldSchema(shape[1])] }
    : { type: ["array", "null"], maxItems: 200, items: fieldSchema(shape[0]) };
  return { anyOf: [projectionSchema(shape as RecordShape), { type: "null" }] };
}

export function projectionSchema(shape: RecordShape) {
  return {
    type: "object", additionalProperties: false, required: [],
    properties: Object.fromEntries(Object.entries(shape).map(([key, field]) => [key, fieldSchema(field)])),
  } as const;
}

/** Descriptive content may be shortened; identity, enum, time, version,
 * locale, grant and resource-path strings are never shortened. */
const displayText = new Set([
  "originalContent", "body", "excerpt", "explanation", "reasoning", "noteBody", "appealArgument",
  "appealReasoning", "argument", "initialReason", "latestChangeReason", "solutionOutdatedReason", "bio",
  "text", "topicTitle", "title", "name", "authorName", "submittedByName", "reviewerName", "actorLabel", "targetLabel",
  "targetName", "reporterName", "appellantName", "moderatorName", "displayName", "deviceLabel", "fileName",
]);

export class ProjectionTooLargeError extends Error {}
const encoder = new TextEncoder();
export const jsonByteLength = (value: unknown): number => encoder.encode(JSON.stringify(value)).byteLength;

export function boundedTextPrefix(value: string, length: number): string {
  // Never introduce a lone surrogate while shortening Unicode content.
  if (length > 0 && length < value.length &&
      value.charCodeAt(length - 1) >= 0xd800 && value.charCodeAt(length - 1) <= 0xdbff &&
      value.charCodeAt(length) >= 0xdc00 && value.charCodeAt(length) <= 0xdfff) length--;
  return value.slice(0, length);
}

const dataProjectionByteLimit = 48 * 1024;
const dataCheckLimits = { "data.application": Object.keys(DATA_COUNT_GROUPS).length + 2,
  "data.compatibility": Object.keys(DATA_COMPATIBILITY_COLUMNS).length + Object.keys(DATA_LOCALIZATION_COMPATIBILITY_COLUMNS).length + 2,
  "data.retention": 16 };
type DataEntry = { field: string; value: string | number | boolean | null };
type ProjectedDataCheck = Omit<DataCheck, "values"> & {
  aggregateEntries: DataEntry[]; omittedEntries: number; aggregateMismatch: boolean;
};

function isDataScalar(value: unknown): value is DataEntry["value"] {
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

export function projectMonitorData(current: OwnerDataCurrent) {
  let partial = false;
  const pending: Array<{ check: ProjectedDataCheck; entry: DataEntry }> = [];
  if (current.monitors.length !== DATA_MONITOR_KEYS.length) throw new Error("Invalid native Data groups");
  const projected = {
    area: "data",
    compiledExpectedMigration: current.compiledExpectedMigration,
    deployedMigration: current.deployedMigration,
    monitors: DATA_MONITOR_KEYS.map(key => {
      const monitor = current.monitors.find(item => item.key === key);
      if (!monitor || monitor.checks.length > dataCheckLimits[key]) throw new Error("Invalid native Data group");
      if (monitor.recording === "unavailable" || monitor.checks.length !== dataCheckLimits[key]) partial = true;
      const summary = Object.fromEntries(["checks", "successful", "incompatible", "unavailable"].flatMap(field => {
        const metric = monitor.values[field];
        if (typeof metric === "number" && Number.isSafeInteger(metric) && metric >= 0) return [[field, metric]];
        partial = true;
        return [];
      }));
      const seen = new Set<string>();
      const checks = monitor.checks.map(native => {
        const address = native.source + ":" + native.id;
        const fields = dataCheckFields.get(address);
        if (!fields || seen.has(address)) throw new Error("Invalid native Data check");
        seen.add(address);
        const check: ProjectedDataCheck = { id: native.id, source: native.source, observedAt: native.observedAt,
          status: native.status, code: native.code, aggregateEntries: [], omittedEntries: 0,
          aggregateMismatch: native.status !== monitor.values[address + ":status"] ||
            native.code !== monitor.values[address + ":code"] };
        if (native.status !== "measured" && native.status !== "compatible") partial = true;
        for (const field of fields) {
          const key = address + ":" + field;
          if (!Object.hasOwn(native.values, field) && !Object.hasOwn(monitor.values, key)) continue;
          const value = native.values[field];
          check.omittedEntries++;
          if (isDataScalar(value) && Object.is(value, monitor.values[key])) pending.push({ check, entry: { field, value } });
          else check.aggregateMismatch = true;
        }
        if (check.aggregateMismatch) partial = true;
        return check;
      });
      const { schemaVersion, source, quality, observedAt, recording, coverageFrom, lastObservedAt } = monitor;
      return { key, schemaVersion, source, quality, observedAt, recording, coverageFrom, lastObservedAt, summary, checks };
    }),
  };
  // Reserve complete identities and summaries. Omitted counts only decrease.
  let bytes = jsonByteLength(projected);
  if (bytes > dataProjectionByteLimit) throw new ProjectionTooLargeError();
  for (const { check, entry } of pending) {
    const cost = jsonByteLength(entry) + (check.aggregateEntries.length ? 1 : 0);
    if (bytes + cost > dataProjectionByteLimit) { partial = true; continue; }
    check.aggregateEntries.push(entry);
    check.omittedEntries--;
    bytes += cost;
  }
  return { value: projected, partial, source: "combined" as const, observedAt: projected.monitors[0].observedAt };
}

const localizationProjectionByteLimit = 48 * 1024;
const localizationDetailRowByteLimit = 1024;

export function projectMonitorLocalization(current: OwnerLocalizationCurrent) {
  const keys = Object.keys(localizationValues) as Array<keyof typeof localizationValues>;
  if (current.monitors.length !== keys.length) throw new Error("Invalid native Localization groups");
  let partial = false;
  const monitors = keys.map(key => {
    const monitor = current.monitors.find(item => item.key === key);
    if (!monitor) throw new Error("Missing native Localization group");
    if (monitor.recording === "unavailable" || (key === "localization.budget" && monitor.values.windowsTruncated === true))
      partial = true;
    const values = Object.fromEntries([...localizationValues[key], ...localizationSourceValues].flatMap(field => {
      const value = monitor.values[field];
      return value === null || typeof value === "string" || typeof value === "boolean" ? [[field, value]] : [];
    }));
    const { schemaVersion, source, quality, observedAt, recording, coverageFrom, lastObservedAt } = monitor;
    return { key, schemaVersion, source, quality, observedAt, recording, coverageFrom, lastObservedAt, values };
  });
  const count = (nativeCount: number) => ({ nativeCount, returnedCount: nativeCount });
  const detailCoverage = { locales: count(current.locales.length), bundles: count(current.bundles.length),
    budgetWindows: count(current.budgetWindows.length) };
  const value = { area: "localization", monitors, detailCoverage, locales: [] as OwnerLocalizationCurrent["locales"],
    bundles: [] as OwnerLocalizationCurrent["bundles"], budgetWindows: [] as OwnerLocalizationCurrent["budgetWindows"] };
  // Reserve summaries and coverage metadata, then fit whole rows.
  let bytes = jsonByteLength(value);
  if (bytes > localizationProjectionByteLimit) throw new ProjectionTooLargeError();
  function append<T>(target: T[], rows: T[], max: number, select: (row: T) => T) {
    for (const source of rows.slice(0, max)) {
      const row = select(source);
      const rowBytes = jsonByteLength(row);
      const cost = rowBytes + (target.length ? 1 : 0);
      if (rowBytes > localizationDetailRowByteLimit || bytes + cost > localizationProjectionByteLimit) continue;
      target.push(row);
      bytes += cost;
    }
    if (target.length !== rows.length) partial = true;
    return target.length;
  }
  detailCoverage.budgetWindows.returnedCount = append(value.budgetWindows, current.budgetWindows, 20,
    ({ scope, pool, windowStart, expiresAt, usedUnits, counterCount }) => ({ scope, pool, windowStart, expiresAt, usedUnits, counterCount }));
  detailCoverage.locales.returnedCount = append(value.locales, current.locales, 32,
    ({ tag, direction, translationStatus }) => ({ tag, direction, translationStatus }));
  detailCoverage.bundles.returnedCount = append(value.bundles, current.bundles, 64,
    ({ locale, namespace, status, storedVersion, servedVersion, rowVersion, servedMissing }) =>
      ({ locale, namespace, status, storedVersion, servedVersion, rowVersion, servedMissing }));
  return { value, partial, source: "combined" as const, observedAt: monitors[0].observedAt };
}

/** First reserve the complete addressable structure. Only then spend the
 * descriptive budget, measured using the actual serialized UTF-8 cost.
 * Never advance a native cursor past dropped array members. An oversized
 * structure is rejected; the caller may ask the native reader for a smaller
 * page from the SAME original position. */
export function projectRead(shape: RecordShape, input: unknown, maxBytes = readResultByteLimit) {
  let partial = false;
  let textBudget = 12000;
  type Description = { target: Record<string, unknown>; key: string; value: string };
  const adminHistoryLabels: Description[] = [];
  const descriptions: Description[] = [];
  const adminHistoryReasons: Description[] = [];

  function field(value: unknown, rule: Shape): unknown {
    if (value === null) return null;
    if (rule instanceof Array) {
      if (rule.length === 2) return field(value, typeof value === "object" ? rule[1] : rule[0]);
      if (!Array.isArray(value)) return undefined;
      if (value.length > 200) throw new ProjectionTooLargeError();
      return value.map(item => field(item, rule[0]) ?? null);
    }
    if (typeof rule === "object") {
      if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
      const source = value as Record<string, unknown>;
      const target: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(rule)) {
        if (!Object.hasOwn(source, key)) continue;
        const current = source[key];
        const isAdminHistoryReason = rule === adminEvent && key === "reason";
        if (entry === "text" && typeof current === "string" &&
            (displayText.has(key) || isAdminHistoryReason || (key === "reason" && current.length > 200))) {
          target[key] = "";
          const queue = isAdminHistoryReason ? adminHistoryReasons
            : rule === adminEvent && (key === "actorLabel" || key === "targetLabel") ? adminHistoryLabels : descriptions;
          queue.push({ target, key, value: current });
          continue;
        }
        const result = field(current, entry);
        if (result !== undefined) target[key] = result;
      }
      return target;
    }
    if (rule === "text" || rule === "scalar") {
      if (value instanceof Date && Number.isFinite(value.getTime())) value = value.toISOString();
      if (typeof value === "string") return value;
    }
    if ((rule === "number" || rule === "scalar") && typeof value === "number" && Number.isFinite(value)) return value;
    if ((rule === "boolean" || rule === "scalar") && typeof value === "boolean") return value;
    return undefined;
  }

  const projection = (field(input, shape) as Record<string, unknown> | undefined) ?? {};
  let remaining = maxBytes - jsonByteLength(projection);
  if (remaining < 0) throw new ProjectionTooLargeError();
  // Protect identity labels across the whole Admin History page before any
  // optional reason prose, even when a short reason costs more UTF-8 bytes.
  for (const { target, key, value } of [...adminHistoryLabels, ...descriptions, ...adminHistoryReasons]) {
    let low = 0, high = Math.min(value.length, 10000, textBudget);
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (jsonByteLength(boundedTextPrefix(value, mid)) - 2 <= remaining) low = mid;
      else high = mid - 1;
    }
    const kept = boundedTextPrefix(value, low);
    target[key] = kept;
    remaining -= jsonByteLength(kept) - 2;
    textBudget -= kept.length;
    if (kept.length !== value.length) partial = true;
  }
  return { projection, partial };
}
