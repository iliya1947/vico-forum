# Изменённые/новые export-кандидаты 1/2

Текст декларации или ссылка на локально изменённую декларацию. Не доказательство изменения поведения. У export-only открытия прежнего внутреннего символа фиксируется `direct`, см. base-anchor.

| Symbol | Class | Base | #399 |
|---|---|---|---|
| `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | `.github/scripts/runtime-privileges.mjs:112` | `.github/scripts/runtime-privileges.mjs:125` |
| `runtimeCapabilityContracts` | `direct` | `.github/scripts/runtime-privileges.mjs:3` | `.github/scripts/runtime-privileges.mjs:3` |
| `requireAdminAccess` | `direct` | `app/admin/access.server.ts:7` | `app/admin/access.server.ts:7` |
| `requireAdminActorAccess` | `added` | — | `app/admin/access.server.ts:14` |
| `betterAuthOptions` | `direct` | `app/auth/auth.server.ts:172` | `app/auth/auth.server.ts:178` |
| `createAuth` | `direct` | `app/auth/auth.server.ts:267` | `app/auth/auth.server.ts:275` |
| `createHyperdriveAuthRuntime` | `direct` | `app/auth/auth.server.ts:540` | `app/auth/auth.server.ts:549` |
| `authRuntimeForRequest` | `via AuthRuntime` | `app/auth/request-context.ts:96` | `app/auth/request-context.ts:100` |
| `AuthRuntime` | `direct` | `app/auth/request-context.ts:80` | `app/auth/request-context.ts:80` |
| `authRuntimeContext` | `via AuthRuntime` | `app/auth/request-context.ts:93` | `app/auth/request-context.ts:97` |
| `guardBetterAuthSessionWrites` | `direct` | `app/auth/session-write-guard.ts:43` | `app/auth/session-write-guard.ts:49` |
| `topicAction` | `direct` | `app/forum/actions.server.ts:194` | `app/forum/actions.server.ts:194` |
| `loader` | `direct` | `app/routes/admin.tsx:25` | `app/routes/admin.tsx:23` |
| `appendStructureHistory` | `direct` | `db/admin-history.ts:141` | `db/admin-history.ts:141` |
| `PostgresAdminHistoryReader` | `direct` | `db/admin-history.ts:155` | `db/admin-history.ts:157` |
| `AuthorizationRoleCursor` | `added` | — | `db/authorization-repository.ts:24` |
| `PostgresAuthorizationRepository` | `direct` | `db/authorization-repository.ts:37` | `db/authorization-repository.ts:39` |
| `AuthorizationManagementCapability` | `via AuthorizationService` | `db/authorization-service.ts:21` | `db/authorization-service.ts:21` |
| `AuthorizationService` | `direct` | `db/authorization-service.ts:36` | `db/authorization-service.ts:36` |
| `COMPLAINT_MAX_PAGE_INDEX` | `added` | — | `db/complaints-domain.ts:20` |
| `ComplaintCommandAdmission` | `added` | — | `db/complaints-repository.ts:24` |
| `DrizzleComplaintsRepository` | `direct` | `db/complaints-repository.ts:50` | `db/complaints-repository.ts:55` |
| `ComplaintsService` | `direct` | `db/complaints-service.ts:12` | `db/complaints-service.ts:12` |
| `appendForumHistory` | `direct` | `db/forum-history.ts:9` | `db/forum-history.ts:9` |
| `appendVisibilityHistory` | `direct` | `db/forum-history.ts:29` | `db/forum-history.ts:31` |
| `insertComplaintDecisionNotifications` | `direct` | `db/forum-notifications.ts:7` | `db/forum-notifications.ts:7` |
| `insertComplaintAppealResultNotifications` | `direct` | `db/forum-notifications.ts:25` | `db/forum-notifications.ts:25` |
| `applyTopicPin` | `added` | — | `db/forum-repository.ts:737` |
| `applyTopicClosure` | `added` | — | `db/forum-repository.ts:775` |
| `applyTopicSolved` | `added` | — | `db/forum-repository.ts:880` |
| `applyBestAnswer` | `added` | — | `db/forum-repository.ts:938` |
| `applySourceLocaleCorrection` | `added` | — | `db/forum-repository.ts:1161` |
| `applyContentVisibility` | `added` | — | `db/forum-repository.ts:1258` |
| `applyHelpSolutionModeration` | `added` | — | `db/forum-repository.ts:1359` |
| `applyHelpDuplicateConfirmation` | `added` | — | `db/forum-repository.ts:1525` |
| `applyHelpDuplicateRemoval` | `added` | — | `db/forum-repository.ts:1602` |
| `applyHelpDuplicateAppealResolution` | `added` | — | `db/forum-repository.ts:1663` |
| `isHelpSignalKind` | `added` | — | `db/forum-repository.ts:1710` |
| `helpSignalReviewPermission` | `added` | — | `db/forum-repository.ts:1713` |
| `applyHelpSignalReview` | `added` | — | `db/forum-repository.ts:1890` |
| `ForumSearchCursor` | `added` | — | `db/forum-repository.ts:65` |
| `TopicPostsReadCursor` | `added` | — | `db/forum-repository.ts:472` |
| `ForumReader` | `direct` | `db/forum-repository.ts:538` | `db/forum-repository.ts:558` |
| `TopicFlagPreparation` | `added` | — | `db/forum-repository.ts:686` |
| `TopicPinResult` | `added` | — | `db/forum-repository.ts:701` |
| `TopicSolutionPreparation` | `added` | — | `db/forum-repository.ts:812` |
| `SourceLocalePreparation` | `added` | — | `db/forum-repository.ts:1132` |
| `VisibilityPreparation` | `added` | — | `db/forum-repository.ts:1202` |
| `HelpModerationPreparation` | `added` | — | `db/forum-repository.ts:1313` |
| `HelpDuplicateOperation` | `added` | — | `db/forum-repository.ts:1440` |
| `HelpDuplicatePreparation` | `added` | — | `db/forum-repository.ts:1441` |
| `HelpDuplicateResult` | `added` | — | `db/forum-repository.ts:1453` |
| `HelpSignalTerminalOutcome` | `added` | — | `db/forum-repository.ts:1736` |
| `HelpSignalReviewEffect` | `added` | — | `db/forum-repository.ts:1737` |
| `HelpSignalPreparation` | `added` | — | `db/forum-repository.ts:1800` |
| `HelpSignalReviewResult` | `added` | — | `db/forum-repository.ts:1822` |
| `DrizzleForumRepository` | `direct` | `db/forum-repository.ts:663` | `db/forum-repository.ts:1966` |
| `validateVisibilityCommand` | `direct` | `db/forum-service.ts:31` | `db/forum-service.ts:31` |
| `normalizeVisibilityReason` | `added` | — | `db/forum-service.ts:43` |
| `normalizeHelpModerationReason` | `added` | — | `db/forum-service.ts:483` |
| `normalizeCorrectedSourceLocale` | `direct` | `db/forum-service.ts:541` | `db/forum-service.ts:550` |
| `ForumService` | `direct` | `db/forum-service.ts:46` | `db/forum-service.ts:50` |
| `PostgresForumStructureReader` | `direct` | `db/forum-structure-reader.ts:21` | `db/forum-structure-reader.ts:23` |
| `normalizeStructureInspectionArguments` | `added` | — | `db/forum-structure.ts:45` |
| `isStructureOperation` | `added` | — | `db/forum-structure.ts:89` |
| `readStructurePreparation` | `added` | — | `db/forum-structure.ts:368` |
| `applyPreparedStructure` | `added` | — | `db/forum-structure.ts:394` |
| `structureOperations` | `added` | — | `db/forum-structure.ts:86` |
| `StructureOperation` | `added` | — | `db/forum-structure.ts:88` |
| `StructurePreparation` | `added` | — | `db/forum-structure.ts:92` |
| `AppliedStructureResult` | `added` | — | `db/forum-structure.ts:106` |
| `PostgresStructureWriter` | `direct` | `db/forum-structure.ts:89` | `db/forum-structure.ts:328` |
| `createHyperdriveAdminHistory` | `direct` | `db/hyperdrive-admin-history.ts:5` | `db/hyperdrive-admin-history.ts:5` |
| `createHyperdriveAuthorization` | `direct` | `db/hyperdrive-authorization.ts:22` | `db/hyperdrive-authorization.ts:22` |
| `createHyperdriveForumStructureReader` | `direct` | `db/hyperdrive-forum-structure-reader.ts:6` | `db/hyperdrive-forum-structure-reader.ts:7` |
| `createHyperdriveStructurePreparation` | `added` | — | `db/hyperdrive-forum-structure-reader.ts:21` |
| `createHyperdriveHelpDuplicateReader` | `added` | — | `db/hyperdrive-forum.ts:86` |
| `createHyperdriveHelpSignalReader` | `added` | — | `db/hyperdrive-forum.ts:106` |
| `createHyperdriveForumReader` | `direct` | `db/hyperdrive-forum.ts:83` | `db/hyperdrive-forum.ts:128` |
| `createHyperdriveOwnerProfile` | `direct` | `db/hyperdrive-owner-profile.ts:23` | `db/hyperdrive-owner-profile.ts:23` |
| `createHyperdriveHiddenQueue` | `direct` | `db/hyperdrive-private-visibility-queue.ts:13` | `db/hyperdrive-private-visibility-queue.ts:15` |
| `createHyperdriveUserMeasures` | `direct` | `db/hyperdrive-user-measures.ts:26` | `db/hyperdrive-user-measures.ts:26` |
| `PostgresOwnerAccountLifecycleCommand` | `direct` | `db/owner-account-lifecycle.ts:109` | `db/owner-account-lifecycle.ts:111` |
| `PostgresOwnerUserHistory` | `direct` | `db/owner-user-history.ts:209` | `db/owner-user-history.ts:209` |
| `validateRegistrationSettingsUpdate` | `added` | — | `db/registration-settings.ts:46` |
| `registrationSettingsChangeNeeded` | `added` | — | `db/registration-settings.ts:54` |
| `PostgresRegistrationSettingsRepository` | `direct` | `db/registration-settings.ts:53` | `db/registration-settings.ts:62` |
| `forumTopics` | `direct` | `db/schema.ts:744` | `db/schema.ts:744` |
| `forumTopicTags` | `via forumTopics` | `db/schema.ts:795` | `db/schema.ts:797` |
| `forumTopicPins` | `via forumTopics` | `db/schema.ts:811` | `db/schema.ts:813` |
| `forumHelpDuplicateRelationships` | `via forumTopics` | `db/schema.ts:827` | `db/schema.ts:829` |
| `forumHelpDuplicateAppeals` | `via forumHelpDuplicateRelationships` | `db/schema.ts:860` | `db/schema.ts:862` |
| `forumTopicTitleRevisions` | `via forumTopics` | `db/schema.ts:903` | `db/schema.ts:905` |
| `forumPosts` | `via forumTopics` | `db/schema.ts:930` | `db/schema.ts:932` |
| `forumAttachmentEditSnapshots` | `via forumPosts` | `db/schema.ts:1155` | `db/schema.ts:1157` |
| `forumPostAttachments` | `via forumPosts` | `db/schema.ts:1172` | `db/schema.ts:1174` |
| `forumHelpSignals` | `via forumTopics` | `db/schema.ts:1223` | `db/schema.ts:1225` |
| `forumTopicReadStates` | `via forumTopics` | `db/schema.ts:1312` | `db/schema.ts:1314` |
| `forumTopicMutes` | `via forumTopics` | `db/schema.ts:1337` | `db/schema.ts:1339` |
| `forumPostNotificationSuppressions` | `via forumPosts` | `db/schema.ts:1368` | `db/schema.ts:1370` |
| `forumTopicBookmarks` | `via forumTopics` | `db/schema.ts:1382` | `db/schema.ts:1384` |
| `forumTopicWatches` | `via forumTopics` | `db/schema.ts:1397` | `db/schema.ts:1399` |
| `forumReplyNotifications` | `via forumTopics` | `db/schema.ts:1408` | `db/schema.ts:1410` |
| `forumPostRevisions` | `via forumPosts` | `db/schema.ts:1451` | `db/schema.ts:1453` |
| `forumTopicTitleTranslations` | `via forumTopicTitleRevisions` | `db/schema.ts:1477` | `db/schema.ts:1479` |
| `contentTopicTitleTranslationTasks` | `via forumTopicTitleRevisions` | `db/schema.ts:1528` | `db/schema.ts:1530` |
| `contentPostBodyTranslationTasks` | `via forumPostRevisions` | `db/schema.ts:1594` | `db/schema.ts:1596` |
| `forumPostBodyTranslations` | `via forumPostRevisions` | `db/schema.ts:1665` | `db/schema.ts:1667` |
| `forumComplaintTargets` | `via forumTopics` | `db/schema.ts:1781` | `db/schema.ts:1783` |
| `forumComplaintCases` | `via forumComplaintTargets` | `db/schema.ts:1799` | `db/schema.ts:1801` |
| `forumComplaints` | `via forumComplaintCases` | `db/schema.ts:1822` | `db/schema.ts:1824` |
| `forumComplaintDecisions` | `via forumComplaintCases` | `db/schema.ts:1840` | `db/schema.ts:1842` |
