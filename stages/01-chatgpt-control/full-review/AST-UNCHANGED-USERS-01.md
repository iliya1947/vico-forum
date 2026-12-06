# Неизменённые source-потребители изменённых export-кандидатов 1/4

Декларации import/re-export (включая type-only) и разрешённые references считаются кандидатами, не автоматически исполняемыми связями. Этот список не заменяет ручной анализ member calls.

| Consumer | Source symbol | Class | Exact lines |
|---|---|---|---|
| `.github/scripts/bootstrap-production-web-credential.mjs:6` | `.github/scripts/runtime-privileges.mjs` → `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | 6, 292 |
| `.github/scripts/provision-production-web-relations.mjs:6` | `.github/scripts/runtime-privileges.mjs` → `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | 6, 256 |
| `.github/scripts/provision-production-web-relations.mjs:8` | `.github/scripts/runtime-privileges.mjs` → `runtimeCapabilityContracts` | `direct` | 8, 24, 30 |
| `.github/scripts/provision-production-web-relations.test.mjs:14` | `.github/scripts/runtime-privileges.mjs` → `runtimeCapabilityContracts` | `direct` | 14, 71 |
| `.github/scripts/runtime-privileges.test.mjs:5` | `.github/scripts/runtime-privileges.mjs` → `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | 5, 107, 124, 146, 158, 175, 181, 193, 200, 212, 227, 240, 252, 261, 269, 276, 288, 303, 316, 325, 353, 365, 377, 384, 396, 410, 424, 438, 447, 463, 476, 490, 516, 526, 532, 538, 556, 597, 611, 624, 638 |
| `.github/scripts/runtime-privileges.test.mjs:7` | `.github/scripts/runtime-privileges.mjs` → `runtimeCapabilityContracts` | `direct` | 7, 96, 97, 113, 114, 117, 130, 137, 138, 139, 150, 151, 163, 165, 168, 644, 649 |
| `.github/scripts/verify-production-runtime-privileges.mjs:6` | `.github/scripts/runtime-privileges.mjs` → `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | 6, 46 |
| `.github/scripts/verify-web-relation-provisioning-probes.mjs:11` | `.github/scripts/runtime-privileges.mjs` → `assertRuntimeCapabilityPrivilegeContract` | `via runtimeCapabilityContracts` | 11, 157 |
| `app/authorization/request-context.ts:2` | `db/authorization-service.ts` → `AuthorizationManagementCapability` | `via AuthorizationService` | 2, 4, 8 |
| `db/personal-notification-policy.ts:4` | `db/schema.ts` → `forumPostNotificationSuppressions` | `via forumPosts` | 4, 43, 61 |
| `db/personal-notification-policy.ts:5` | `db/schema.ts` → `forumReplyNotifications` | `via forumTopics` | 5, 48, 54 |
| `db/personal-notification-policy.ts:6` | `db/schema.ts` → `forumTopicMutes` | `via forumTopics` | 6, 34 |
| `app/forum/request-context.ts:2` | `db/forum-repository.ts` → `ForumReader` | `direct` | 2, 5, 19 |
| `db/hyperdrive-forum-structure-writer.ts:4` | `db/forum-structure.ts` → `PostgresStructureWriter` | `direct` | 4, 13 |
| `app/admin/forum.server.ts:6` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 6, 10 |
| `db/forum-attachments.ts:12` | `db/schema.ts` → `forumPostAttachments` | `via forumPosts` | 12, 290, 291, 293, 295, 296 |
| `db/forum-attachments.ts:13` | `db/schema.ts` → `forumPosts` | `via forumTopics` | 13, 291, 292, 297 |
| `db/forum-attachments.ts:14` | `db/schema.ts` → `forumTopics` | `direct` | 14, 292, 298 |
| `db/hyperdrive-topic-move.ts:4` | `db/topic-move.ts` → `PostgresTopicMoveWriter` | `direct` | 4, 16 |
| `app/admin/users.server.ts:4` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 4, 11 |
| `app/routes/admin-forum-inspect.ts:2` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 2, 21 |
| `app/admin/visibility-denial.test.tsx:9` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 9, 114 |
| `app/routes/topic.tsx:38` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 38 |
| `app/routes/under-development.tsx:5` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 5, 16 |
| `app/observability/attempt-collector.server.ts:2` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 2, 181, 182 |
| `app/auth/session-context.ts:3` | `app/auth/request-context.ts` → `authRuntimeContext` | `via AuthRuntime` | 3, 35 |
| `app/auth/session-context.ts:5` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 5, 33 |
| `app/auth/session-context.test.ts:4` | `app/auth/request-context.ts` → `authRuntimeForRequest` | `via AuthRuntime` | 4, 47, 69 |
| `app/auth/session-context.test.ts:6` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 6, 24 |
| `db/hyperdrive-complaints.ts:6` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 6, 21 |
| `db/hyperdrive-complaints.ts:7` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 7, 21 |
| `db/hyperdrive-complaint-review.ts:4` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 4, 13, 17 |
| `db/hyperdrive-complaint-review.ts:5` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 5, 17 |
| `db/hyperdrive-complaint-appeal.ts:5` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 5, 13, 17 |
| `db/hyperdrive-complaint-appeal.ts:6` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 6, 17 |
| `app/complaints/connected-lifecycle.dbtest.tsx:8` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 8, 56, 115, 116, 120, 121 |
| `app/complaints/connected-lifecycle.dbtest.tsx:9` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 9, 57 |
| `app/complaints/connected-lifecycle.dbtest.tsx:10` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 10, 55, 295 |
| `app/complaints/connected-lifecycle.dbtest.tsx:12` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 12, 295 |
| `app/complaints/connected-lifecycle.dbtest.tsx:25` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 25, 58 |
| `app/complaints/connected-lifecycle.dbtest.tsx:41` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 41, 647 |
| `db/user-measure-admin-forum.ts:5` | `db/authorization-service.ts` → `AuthorizationManagementCapability` | `via AuthorizationService` | 5, 45, 49 |
| `db/hyperdrive-complaint-queue.ts:4` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 4, 13, 17 |
| `db/hyperdrive-complaint-queue.ts:5` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 5, 17 |
| `db/hyperdrive-registration-settings.ts:5` | `db/registration-settings.ts` → `PostgresRegistrationSettingsRepository` | `direct` | 5, 25, 28 |
| `db/content-translation-store.ts:16` | `db/schema.ts` → `forumPostBodyTranslations` | `via forumPostRevisions` | 16, 51, 52, 53, 54, 55, 56, 57, 58, 59, 61, 63, 64, 65, 146, 147, 148, 149, 150, 151, 152, 153, 154, 156, 158, 159, 160, 217, 218, 219, 220, 221, 222, 223, 224, 225, 227, 229, 230, 231, 252, 260, 262, 263, 264, 284, 295, 296, 297, 298 |
| `db/content-translation-store.ts:17` | `db/schema.ts` → `forumPostRevisions` | `via forumPosts` | 17, 242, 243, 245, 246 |
| `db/content-translation-store.ts:18` | `db/schema.ts` → `forumTopicTitleRevisions` | `via forumTopics` | 18, 316, 317, 319, 320 |
| `db/content-translation-store.ts:19` | `db/schema.ts` → `forumTopicTitleTranslations` | `via forumTopicTitleRevisions` | 19, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 42, 43, 44, 111, 112, 113, 114, 115, 116, 117, 118, 119, 121, 123, 124, 125, 195, 196, 197, 198, 199, 200, 201, 202, 203, 205, 207, 208, 209, 326, 334, 336, 337, 338, 358, 369, 370, 371, 372 |
| `app/forum/actions-attachment-publication.test.ts:6` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 6, 58, 70, 81 |
| `app/forum/edit-recovery.test.tsx:7` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 7, 77 |
| `app/forum/message-admin-action.test.ts:8` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 8, 40 |
| `app/forum/public-authz-degradation.test.ts:8` | `db/forum-repository.ts` → `ForumReader` | `direct` | 8, 79, 370 |
| `app/forum/public-read.test.tsx:7` | `db/forum-repository.ts` → `ForumReader` | `direct` | 7, 203, 4922, 5020, 5039 |
| `app/forum/topic-bookmark-action.test.ts:5` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 5, 39 |
| `app/forum/topic-closure-action.test.ts:13` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 13, 44 |
| `app/forum/topic-move-action.test.ts:7` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 7, 50 |
| `app/forum/visibility-actions.test.ts:6` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 6, 63 |
| `app/forum/write-actions.test.ts:9` | `db/hyperdrive-forum.ts` → `createHyperdriveForumReader` | `direct` | 9, 2131, 2161 |
| `app/forum/write-actions.test.ts:16` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 16, 221, 249, 281, 295, 333, 374, 399, 416, 437, 442, 457, 472, 486, 498, 510, 529, 553, 561, 570, 580, 589, 598, 612, 632, 648, 928, 953, 964, 968, 973, 981, 998, 1021, 1036, 1048, 1070, 1089, 1108, 1117, 1141, 1167, 1210, 1233, 1252, 1290, 1321, 1334, 1350, 1363, 1378, 1396, 1408, 1428, 1442, 1457, 1469, 1484, 1499, 1518, 1528, 1539, 1550, 1555, 1562, 1569, 1593, 1617, 1636, 1653, 1679, 1696, 1727, 1737, 1751, 1768, 1779, 1796, 1837, 1851, 1877, 1970, 2004, 2023, 2037, 2048, 2065, 2080, 2105, 2137, 2167, 2181, 2196, 2213, 2219, 2226, 2234, 2240 |
| `app/observability/attempt-collector.test.ts:2` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 2, 33, 96 |
| `app/routes/admin-forum-content.tsx:3` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 3, 23 |
| `app/routes/admin-forum-hidden-attachment.ts:2` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 2, 28 |
| `app/routes/admin-history.tsx:4` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 4, 13 |
| `app/routes/admin-history.test.tsx:12` | `app/routes/admin.tsx` → `loader` | `direct` | 12, 53, 56 |
| `app/routes/admin.test.tsx:10` | `app/routes/admin.tsx` → `loader` | `direct` | 10, 28, 32, 37, 53, 55, 60, 63, 65 |
| `app/routes/auth-api.ts:2` | `app/auth/request-context.ts` → `authRuntimeForRequest` | `via AuthRuntime` | 2, 10 |
| `app/routes/auth-api.test.ts:3` | `app/auth/request-context.ts` → `authRuntimeContext` | `via AuthRuntime` | 3, 13 |
| `app/routes/auth-api.test.ts:3` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 3, 11 |
| `app/routes/locale-boundary.test.ts:13` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 13, 216, 256 |
| `db/hyperdrive-owner-account-lifecycle.ts:5` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 5, 34 |
| `app/routes/personal-filter-actions.test.ts:5` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 5, 38 |
| `app/routes/profile.test.ts:6` | `db/forum-repository.ts` → `ForumReader` | `direct` | 6, 23 |
