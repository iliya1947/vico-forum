/**
 * Snapshot of every request-scoped context registered by the current Worker.
 * The associated test compares this list against workers/app.ts and
 * initializeAuthContext, so additions fail instead of falling through a
 * permissive "all capabilities succeeded" preview adapter.
 *
 * B15 compares this inventory to explicit preview registrations and resolves
 * every context in fresh actor/scenario instances.
 */
export const P2_WORKER_CONTEXTS = [
  "authMailRuntimeContext",
  "requestAttemptCollectorContext",
  "forumReaderContext",
  "forumWriterContext",
  "forumAttachmentStoreContext",
  "privateAttachmentBucketContext",
  "registryLoaderContext",
  "uiTranslationStoreContext",
  "contentTranslationPresentationContext",
  "adminForumContext",
  "adminUsersContext",
  "adminHistoryContext",
  "authorizationOwnerContext",
  "registrationSettingsContext",
  "userLocaleWriterContext",
  "userPrivacyContext",
  "ownerSystemMonitoringContext",
  "ownerSa02MonitoringContext",
  "ownerNativeMonitoringContext",
  "ownerDataMonitoringContext",
  "ownerFilesMonitoringContext",
  "ownerLocalizationMonitoringContext",
  "ownerProfileContext",
  "ownerAccountLifecycleContext",
  "authorizationContext",
  "forumStructureReaderContext",
  "forumStructureWriterContext",
  "topicMoveWriterContext",
  "hiddenQueueContext",
  "userMeasureContext",
  "complaintSubmissionContext",
  "complaintQueueContext",
  "complaintReviewContext",
  "complaintAppealContext",
  "contentGenerationAdmissionContext",
  "contentGenerationActionContext",
  "ownerIntegrationsMonitoringContext",
  "ownerOverviewMonitoringContext",
] as const;

export const P2_AUTH_CONTEXTS = ["authRuntimeContext", "authSessionContext"] as const;

export type P2ProductionContextName =
  | (typeof P2_WORKER_CONTEXTS)[number]
  | (typeof P2_AUTH_CONTEXTS)[number];

/** Only these are bound by the initial P2-B1 public read factory. */
export const P2_B1_CONFIGURED_CONTEXTS = [
  "forumReaderContext",
  "registryLoaderContext",
] as const satisfies readonly P2ProductionContextName[];

/** B2 adds original AuthRuntime and AuthSession initialization; all others remain absent. */
export const P2_B2_CONFIGURED_CONTEXTS = [
  ...P2_B1_CONFIGURED_CONTEXTS,
  "authRuntimeContext",
  "authSessionContext",
] as const satisfies readonly P2ProductionContextName[];

/** Additional required reads when the preview enables B13 generation and mail. */
export const P2_SUPPORT_CONTEXTS = ["contentGenerationStatusReaderContext", "uiGenerationPolicyContext"] as const;
export type P2ContextName = P2ProductionContextName | (typeof P2_SUPPORT_CONTEXTS)[number];
