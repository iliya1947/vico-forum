# Неизменённые source-потребители изменённых export-кандидатов 2/4

Декларации import/re-export (включая type-only) и разрешённые references считаются кандидатами, не автоматически исполняемыми связями. Этот список не заменяет ручной анализ member calls.

| Consumer | Source symbol | Class | Exact lines |
|---|---|---|---|
| `app/routes/settings-account.tsx:11` | `app/auth/request-context.ts` → `authRuntimeForRequest` | `via AuthRuntime` | 11, 47, 109 |
| `app/routes/settings-account.test.tsx:9` | `app/auth/request-context.ts` → `authRuntimeContext` | `via AuthRuntime` | 9, 43 |
| `app/routes/settings-account.test.tsx:10` | `app/auth/request-context.ts` → `AuthRuntime` | `direct` | 10, 45 |
| `db/authorization-repository.test.ts:7` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 7, 88, 118, 131, 149, 167, 179, 191, 207, 237, 253 |
| `db/content-post-body-execution-store.ts:23` | `db/schema.ts` → `contentPostBodyTranslationTasks` | `via forumPostRevisions` | 23, 137, 138, 336 |
| `db/content-post-body-execution-store.ts:24` | `db/schema.ts` → `forumPostBodyTranslations` | `via forumPostRevisions` | 24, 200, 201, 202, 203 |
| `db/content-post-body-execution-store.ts:25` | `db/schema.ts` → `forumPostRevisions` | `via forumPosts` | 25, 57, 58, 59, 63, 65, 66, 162, 163, 165, 167, 168 |
| `db/content-post-body-execution-store.ts:26` | `db/schema.ts` → `forumPosts` | `via forumTopics` | 26, 56, 61, 65, 66, 69, 124, 125, 126 |
| `db/content-post-body-task-store.ts:29` | `db/schema.ts` → `contentPostBodyTranslationTasks` | `via forumPostRevisions` | 29, 38, 232, 233, 358 |
| `db/content-post-body-task-store.ts:30` | `db/schema.ts` → `forumPostRevisions` | `via forumPosts` | 30, 64, 65, 66, 70, 72, 73, 180, 181, 182, 183, 185, 187, 188 |
| `db/content-post-body-task-store.ts:31` | `db/schema.ts` → `forumPosts` | `via forumTopics` | 31, 63, 68, 72, 73, 76, 147, 148, 149, 162, 163, 164, 166, 167 |
| `db/content-post-body-task-store.ts:32` | `db/schema.ts` → `forumTopics` | `direct` | 32, 153, 154, 155 |
| `db/content-topic-title-execution-store.ts:22` | `db/schema.ts` → `contentTopicTitleTranslationTasks` | `via forumTopicTitleRevisions` | 22, 129, 130, 309 |
| `db/content-topic-title-execution-store.ts:23` | `db/schema.ts` → `forumTopicTitleRevisions` | `via forumTopics` | 23, 49, 50, 51, 55, 57, 58, 148, 149, 151, 153, 154 |
| `db/content-topic-title-execution-store.ts:24` | `db/schema.ts` → `forumTopicTitleTranslations` | `via forumTopicTitleRevisions` | 24, 169, 170, 172, 173, 174 |
| `db/content-topic-title-execution-store.ts:25` | `db/schema.ts` → `forumTopics` | `direct` | 25, 48, 53, 57, 58, 61, 116, 117, 118 |
| `db/content-topic-title-task-store.ts:29` | `db/schema.ts` → `contentTopicTitleTranslationTasks` | `via forumTopicTitleRevisions` | 29, 37, 204, 205, 330 |
| `db/content-topic-title-task-store.ts:30` | `db/schema.ts` → `forumTopicTitleRevisions` | `via forumTopics` | 30, 63, 64, 65, 69, 71, 72, 161, 162, 163, 164, 166, 168, 169 |
| `db/content-topic-title-task-store.ts:31` | `db/schema.ts` → `forumTopics` | `direct` | 31, 62, 67, 71, 72, 75, 145, 146, 148, 149 |
| `db/hyperdrive-authorization.test.ts:5` | `db/hyperdrive-authorization.ts` → `createHyperdriveAuthorization` | `direct` | 5, 49, 58, 69, 78, 92, 104, 120, 127, 140, 155, 183 |
| `db/hyperdrive-forum.test.ts:4` | `db/hyperdrive-forum.ts` → `createHyperdriveForumReader` | `direct` | 4, 39, 60, 77, 92, 105, 125, 141 |
| `db/hyperdrive-owner-account-lifecycle.test.ts:4` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 4, 12 |
| `db/hyperdrive-user-measures.test.ts:6` | `db/hyperdrive-user-measures.ts` → `createHyperdriveUserMeasures` | `direct` | 6, 15, 19, 23, 27, 30, 37 |
| `db/hyperdrive-user-measures.test.ts:7` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 7, 48, 70, 80 |
| `db/hyperdrive-user-measures.test.ts:8` | `db/user-measure-read.ts` → `PostgresUserMeasureReader` | `direct` | 8, 93 |
| `db/sa04-settings-availability.test.ts:8` | `db/registration-settings.ts` → `PostgresRegistrationSettingsRepository` | `direct` | 8, 15 |
| `db/translation-task-store.ts:60` | `db/schema.ts` → `contentPostBodyTranslationTasks` | `via forumPostRevisions` | 60, 68, 968, 969, 1348, 1349 |
| `db/translation-task-store.ts:61` | `db/schema.ts` → `contentTopicTitleTranslationTasks` | `via forumTopicTitleRevisions` | 61, 67, 932, 933, 1335, 1336 |
| `db/user-measures.test.ts:3` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 3, 20 |
| `db/user-measures.test.ts:4` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 4, 20 |
| `scripts/smoke-complaints-local.ts:15` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 15, 122 |
| `scripts/smoke-forum-accountstate-local.ts:15` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 15, 154 |
| `scripts/smoke-visibility-r2-local.ts:14` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 14, 178 |
| `tests/browser/auth-02b/worker-entry.ts:7` | `workers/app.ts` → `createApplication` | `direct` | 7, 13, 59 |
| `tests/browser/auth-05/worker-entry.ts:5` | `workers/app.ts` → `createApplication` | `direct` | 5, 9 |
| `tests/browser/forum-structure-f5/pg.mjs:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 16 |
| `tests/browser/personal-filters/pg.mjs:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 18 |
| `tests/browser/sa04-attachments/worker-entry.ts:9` | `workers/app.ts` → `default` | `via createApplication` | 9, 22 |
| `tests/browser/sa04-completion/generation-server.ts:9` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 9, 67 |
| `tests/browser/sa04-completion/generation-server.ts:21` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 21, 61 |
| `tests/browser/sa04-completion/generation-server.ts:25` | `db/hyperdrive-authorization.ts` → `createHyperdriveAuthorization` | `direct` | 25, 60 |
| `tests/browser/sa05/pg.mjs:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 15 |
| `tests/browser/sa06/pg.mjs:3` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 3, 6 |
| `tests/browser/sa06/pg.mjs:3` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 3, 18 |
| `tests/browser/sa06/pg.mjs:3` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 3, 15 |
| `tests/browser/sa06/pg.mjs:3` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 3, 15 |
| `tests/browser/sa07/pg.mjs:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 44 |
| `tests/browser/sa08/pg.mjs:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 53 |
| `tests/browser/topic-bookmarks/pg.mjs:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 18 |
| `tests/browser/topic-title/pg.mjs:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 17 |
| `tests/browser/topic-watch/pg.mjs:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 17 |
| `tests/database/account-security.test.ts:5` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 5, 28, 280 |
| `tests/database/account-security.test.ts:6` | `app/auth/request-context.ts` → `authRuntimeForRequest` | `via AuthRuntime` | 6, 319 |
| `tests/database/admin-forum.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 12 |
| `tests/database/admin-history.test.ts:4` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 4, 13 |
| `tests/database/admin-history.test.ts:7` | `db/admin-history.ts` → `PostgresAdminHistoryReader` | `direct` | 7, 14 |
| `tests/database/admin-overview.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 21 |
| `tests/database/admin-overview.test.ts:7` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 7, 22 |
| `tests/database/admin-overview.test.ts:8` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 8, 24 |
| `tests/database/admin-overview.test.ts:9` | `app/admin/access.server.ts` → `requireAdminAccess` | `direct` | 9, 52, 54, 56, 59, 61 |
| `tests/database/admin-users-authorization.test.ts:4` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 4, 17 |
| `tests/database/admin-users-authorization.test.ts:5` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 5, 16 |
| `tests/database/auth-lifecycle-budget.test.ts:4` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 4, 165 |
| `tests/database/auth-lifecycle-state.test.ts:8` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 8, 75, 321, 450, 521, 564, 681, 707, 772, 841, 845, 1056, 1145, 1146 |
| `tests/database/auth-link-identity.test.ts:6` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 6, 54 |
| `tests/database/auth-rate-limit-concurrency.test.ts:6` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 6, 26 |
| `tests/database/auth-registration-challenge.test.ts:6` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 6, 48 |
| `tests/database/auth-runtime.test.ts:9` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 9, 311, 471, 702, 758 |
| `tests/database/auth-runtime.test.ts:10` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 10, 77, 155, 202, 219, 244, 348, 402, 417, 443, 498, 511, 545, 568, 575, 584, 607, 640, 805 |
| `tests/database/auth-whole-lifecycle.test.ts:6` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 6, 207 |
| `tests/database/auth-whole-lifecycle.test.ts:10` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 10, 25 |
| `tests/database/authorization-snapshot.test.ts:5` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 5, 178, 198, 220, 253, 273, 302, 345, 361, 384, 387 |
| `tests/database/complaints-foundation.test.ts:6` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 6, 32, 33, 894, 1010, 1038, 1193, 1200, 1210, 1246, 1372 |
| `tests/database/complaints-foundation.test.ts:7` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 7, 32, 33, 1193, 1200, 1207, 1243, 1372 |
| `tests/database/complaints-foundation.test.ts:9` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 9, 30, 947, 963, 981, 1147, 1151 |
| `tests/database/complaints-foundation.test.ts:10` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 10, 1148 |
| `tests/database/complaints-foundation.test.ts:11` | `db/hyperdrive-authorization.ts` → `createHyperdriveAuthorization` | `direct` | 11, 1152 |
