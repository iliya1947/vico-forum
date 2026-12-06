# Неизменённые source-потребители изменённых export-кандидатов 3/4

Декларации import/re-export (включая type-only) и разрешённые references считаются кандидатами, не автоматически исполняемыми связями. Этот список не заменяет ручной анализ member calls.

| Consumer | Source symbol | Class | Exact lines |
|---|---|---|---|
| `tests/database/complaints-foundation.test.ts:13` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 13, 34, 1017 |
| `tests/database/content-topic-title-execution.test.ts:4` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 4, 640 |
| `tests/database/forum-attachment-publication.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 31 |
| `tests/database/forum-attachments.test.ts:9` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 9, 811, 835, 875, 918, 969, 1021, 1065 |
| `tests/database/forum-attachments.test.ts:11` | `db/hyperdrive-forum.ts` → `createHyperdriveForumReader` | `direct` | 11, 826, 862, 914 |
| `tests/database/forum-attachments.test.ts:20` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 20, 68, 69, 99, 103, 316, 400, 627, 655, 678, 819, 850, 855, 902, 907, 943, 974, 1004, 1040, 1050, 1085 |
| `tests/database/forum-email-registration.test.ts:4` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 4, 260 |
| `tests/database/forum-email-registration.test.ts:4` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 4, 50 |
| `tests/database/forum-markdown-publication.test.ts:9` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 9, 73 |
| `tests/database/forum-markdown-publication.test.ts:11` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 11, 24 |
| `tests/database/forum-notification-actor-lifecycle.test.ts:5` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 5, 17 |
| `tests/database/forum-online-presence.test.ts:5` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 5, 16 |
| `tests/database/forum-online-privacy.test.ts:5` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 5, 21, 23, 25 |
| `tests/database/forum-profiles.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 16 |
| `tests/database/forum-structure-commands.test.ts:6` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 6, 25, 284 |
| `tests/database/forum-structure-commands.test.ts:10` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 10, 376, 391 |
| `tests/database/forum-structure-commands.test.ts:11` | `db/admin-history.ts` → `appendStructureHistory` | `direct` | 11, 311 |
| `tests/database/forum-structure-commands.test.ts:11` | `db/admin-history.ts` → `PostgresAdminHistoryReader` | `direct` | 11, 30 |
| `tests/database/forum-structure-commands.test.ts:13` | `db/forum-structure.ts` → `PostgresStructureWriter` | `direct` | 13, 26, 243, 285, 322, 332, 344, 363, 374, 389 |
| `tests/database/forum-structure-read.test.ts:5` | `db/forum-structure-reader.ts` → `PostgresForumStructureReader` | `direct` | 5, 20, 98, 139 |
| `tests/database/forum-structure-read.test.ts:7` | `db/forum-structure.ts` → `PostgresStructureWriter` | `direct` | 7, 23 |
| `tests/database/forum-structure-read.test.ts:8` | `db/topic-move.ts` → `PostgresTopicMoveWriter` | `direct` | 8, 24 |
| `tests/database/forum-structure-read.test.ts:10` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 10, 19, 138 |
| `tests/database/forum-structure-read.test.ts:11` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 11, 22 |
| `tests/database/localization-l8-corrections.test.ts:27` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 27, 156 |
| `tests/database/localization-l8-corrections.test.ts:28` | `db/forum-service.ts` → `ForumService` | `direct` | 28, 156 |
| `tests/database/moderation-visibility-commands.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 27, 946, 1403, 1897, 2237, 2345, 2470, 2686, 2871, 3078 |
| `tests/database/moderation-visibility-commands.test.ts:10` | `db/forum-service.ts` → `ForumService` | `direct` | 10, 30, 946, 952, 953, 1403, 1409, 1410, 1897, 1971, 2237, 2345, 2360, 2361, 2517, 2518, 2545, 2686, 2720, 2750, 2909, 2915, 2933, 3078 |
| `tests/database/moderation-visibility-commands.test.ts:16` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 16, 2553, 2940 |
| `tests/database/owner-auth-facts.test.ts:9` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 9, 232 |
| `tests/database/owner-authorization.test.ts:6` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 6, 19, 94, 98, 221 |
| `tests/database/owner-authorization.test.ts:8` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 8, 20 |
| `tests/database/owner-user-history.test.ts:4` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 4, 16 |
| `tests/database/personal-filters-concurrency.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 20, 22, 379 |
| `tests/database/personal-filters.test.ts:6` | `db/forum-service.ts` → `ForumService` | `direct` | 6, 19 |
| `tests/database/personal-filters.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 17 |
| `tests/database/registration-auth-admission.test.ts:6` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 6, 25 |
| `tests/database/registration-settings.test.ts:5` | `db/registration-settings.ts` → `PostgresRegistrationSettingsRepository` | `direct` | 5, 20 |
| `tests/database/registration-settings.test.ts:11` | `db/admin-history.ts` → `PostgresAdminHistoryReader` | `direct` | 11, 21 |
| `tests/database/sa02-auth-creations.test.ts:6` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 6, 66, 105, 120, 136, 257, 293 |
| `tests/database/sa02-auth-oauth-rollback.test.ts:6` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 6, 70 |
| `tests/database/sa02-auth-observer.test.ts:4` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 4, 59 |
| `tests/database/sa02-auth-password-change.test.ts:5` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 5, 46, 160 |
| `tests/database/sa02-auth-session-deletion.test.ts:6` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 6, 336 |
| `tests/database/sa02-auth-session-deletion.test.ts:6` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 6, 40, 200, 240, 279, 316 |
| `tests/database/sa04-authorization-l-admission.test.ts:5` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 5, 32 |
| `tests/database/sa04-authorization-l-races.test.ts:6` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 6, 38, 213 |
| `tests/database/sa04-authorization-l-races.test.ts:8` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 8, 41 |
| `tests/database/sa04-authorization-l-races.test.ts:8` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 8, 41, 103 |
| `tests/database/sa04-complaints-n1.test.ts:7` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 7, 27, 177, 218, 219, 268 |
| `tests/database/sa04-complaints-n1.test.ts:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 18, 262 |
| `tests/database/sa04-complaints-n2.test.ts:6` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 6, 17, 207 |
| `tests/database/sa04-complaints-n2.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 23 |
| `tests/database/sa04-complaints-n3.test.ts:6` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 6, 18 |
| `tests/database/sa04-complaints-n3.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 20 |
| `tests/database/sa04-content-generation-r.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 43, 101, 250 |
| `tests/database/sa04-content-generation-r.test.ts:7` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 7, 220 |
| `tests/database/sa04-forum-duplicate-lifecycle.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 20, 21, 199, 245 |
| `tests/database/sa04-forum-edit-lifecycle.test.ts:7` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 7, 335, 338 |
| `tests/database/sa04-forum-edit-lifecycle.test.ts:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 24, 148, 337 |
| `tests/database/sa04-forum-help-moderation-lifecycle.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 20, 21 |
| `tests/database/sa04-forum-help-signal-lifecycle.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 21, 22, 168, 408, 432 |
| `tests/database/sa04-forum-notification-lifecycle.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 19, 20 |
| `tests/database/sa04-forum-profile-lifecycle.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 22, 134, 154, 176 |
| `tests/database/sa04-forum-publication-lifecycle.test.ts:12` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 12, 25, 118 |
| `tests/database/sa04-forum-readstate-lifecycle.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 20, 201, 224, 256 |
| `tests/database/sa04-forum-revision-lifecycle.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 20, 60, 110 |
| `tests/database/sa04-forum-solution-lifecycle.test.ts:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 22, 23 |
| `tests/database/sa04-forum-topic-state-lifecycle.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 21, 22 |
| `tests/database/sa04-session-atomic.test.ts:7` | `app/auth/auth.server.ts` → `betterAuthOptions` | `direct` | 7, 30, 1126 |
| `tests/database/sa04-session-atomic.test.ts:7` | `app/auth/auth.server.ts` → `createHyperdriveAuthRuntime` | `direct` | 7, 255, 292, 320, 510, 731, 939, 957, 983 |
| `tests/database/sa04-settings-opq.test.ts:8` | `db/registration-settings.ts` → `PostgresRegistrationSettingsRepository` | `direct` | 8, 34 |
| `tests/database/sa04-user-measures-m1.test.ts:5` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 5, 19 |
| `tests/database/sa04-user-measures-m1.test.ts:5` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 5, 19, 49, 53, 58, 63, 66 |
