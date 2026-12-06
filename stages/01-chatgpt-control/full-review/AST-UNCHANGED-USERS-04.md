# Неизменённые source-потребители изменённых export-кандидатов 4/4

Декларации import/re-export (включая type-only) и разрешённые references считаются кандидатами, не автоматически исполняемыми связями. Этот список не заменяет ручной анализ member calls.

| Consumer | Source symbol | Class | Exact lines |
|---|---|---|---|
| `tests/database/sa05-owner-account-lifecycle.test.ts:5` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 5, 100, 110, 395, 414 |
| `tests/database/sa05-owner-account-lifecycle.test.ts:10` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 10, 41, 167, 257, 415 |
| `tests/database/sa05-owner-read-projections.test.ts:5` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 5, 20 |
| `tests/database/sa05-owner-read-projections.test.ts:7` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 7, 22, 183 |
| `tests/database/sa05-owner-read-projections.test.ts:10` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 10, 69 |
| `tests/database/sa05-writer-closure.test.ts:6` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 6, 215, 260, 298 |
| `tests/database/sa05-writer-closure.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 61 |
| `tests/database/sa05-writer-closure.test.ts:9` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 9, 63 |
| `tests/database/sa05-writer-closure.test.ts:10` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 10, 64 |
| `tests/database/sa05-writer-closure.test.ts:10` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 10, 64 |
| `tests/database/sa05-writer-closure.test.ts:11` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 11, 298 |
| `tests/database/sa05-writer-closure.test.ts:12` | `db/registration-settings.ts` → `PostgresRegistrationSettingsRepository` | `direct` | 12, 308 |
| `tests/database/sa06-history-plans.test.ts:4` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 4, 74 |
| `tests/database/sa06-native-monitoring.test.ts:7` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 7, 21 |
| `tests/database/sa06-native-monitoring.test.ts:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 22 |
| `tests/database/sa06-native-monitoring.test.ts:9` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 9, 23 |
| `tests/database/sa06-native-monitoring.test.ts:9` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 9, 23 |
| `tests/database/sa06-native-monitoring.test.ts:12` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 12, 224 |
| `tests/database/sa07-file-monitoring.test.ts:9` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 9, 20 |
| `tests/database/sa07-file-monitoring.test.ts:11` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 11, 21 |
| `tests/database/sa07-integration-monitoring.test.ts:9` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 9, 91 |
| `tests/database/sa07-integration-monitoring.test.ts:18` | `app/auth/auth.server.ts` → `createAuth` | `direct` | 18, 74 |
| `tests/database/sa07-localization-monitoring.test.ts:9` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 9, 48 |
| `tests/database/sa07-task-monitoring.test.ts:23` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 23, 173 |
| `tests/database/sa07-task-monitoring.test.ts:42` | `db/owner-account-lifecycle.ts` → `PostgresOwnerAccountLifecycleCommand` | `direct` | 42, 195 |
| `tests/database/sa07-task-monitoring.test.ts:43` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 43, 219 |
| `tests/database/sa08-overview.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 52 |
| `tests/database/source-locale-correction.test.ts:11` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 11, 71, 83 |
| `tests/database/source-locale-correction.test.ts:14` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 14, 61 |
| `tests/database/source-locale-correction.test.ts:17` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 17, 133, 179, 241, 335, 372, 414, 437 |
| `tests/database/source-locale-correction.test.ts:18` | `db/forum-service.ts` → `ForumService` | `direct` | 18, 133, 214, 372, 414, 437 |
| `tests/database/stage4-core-e2e.test.ts:10` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 10, 131, 177, 198 |
| `tests/database/stage4-core-e2e.test.ts:12` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 12, 305 |
| `tests/database/stage4-core-e2e.test.ts:13` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 13, 103, 305 |
| `tests/database/stage4-core-e2e.test.ts:15` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 15, 148, 360, 455, 515 |
| `tests/database/topic-bookmarks.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 17, 181, 463, 467 |
| `tests/database/topic-closure-races.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 28, 31, 34 |
| `tests/database/topic-closure-races.test.ts:8` | `db/forum-service.ts` → `ForumService` | `direct` | 8, 28, 31, 34 |
| `tests/database/topic-closure.test.ts:5` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 5, 17 |
| `tests/database/topic-closure.test.ts:6` | `db/forum-service.ts` → `ForumService` | `direct` | 6, 18 |
| `tests/database/topic-move.test.ts:6` | `db/topic-move.ts` → `PostgresTopicMoveWriter` | `direct` | 6, 36, 303, 373 |
| `tests/database/topic-move.test.ts:7` | `db/forum-structure.ts` → `PostgresStructureWriter` | `direct` | 7, 37 |
| `tests/database/topic-move.test.ts:8` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 8, 35, 302 |
| `tests/database/topic-move.test.ts:12` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 12, 38 |
| `tests/database/topic-move.test.ts:16` | `db/owner-user-history.ts` → `PostgresOwnerUserHistory` | `direct` | 16, 219 |
| `tests/database/topic-title-edit.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 20, 102 |
| `tests/database/topic-title-edit.test.ts:7` | `db/forum-service.ts` → `ForumService` | `direct` | 7, 21, 102 |
| `tests/database/topic-watch.test.ts:6` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 6, 19, 20, 250 |
| `tests/database/translation-generation-authorization.test.ts:6` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 6, 88 |
| `tests/database/user-measure-authority.test.ts:5` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 5, 21, 22, 254 |
| `tests/database/user-measure-authority.test.ts:6` | `db/authorization-service.ts` → `AuthorizationService` | `direct` | 6, 21, 22 |
| `tests/database/user-measure-authority.test.ts:7` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 7, 151, 255 |
| `tests/database/user-measure-authority.test.ts:7` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 7, 151, 255 |
| `tests/database/user-measure-authority.test.ts:8` | `db/user-measure-read.ts` → `PostgresUserMeasureReader` | `direct` | 8, 152 |
| `tests/database/user-measure-forum-enforcement.test.ts:8` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 8, 53, 161 |
| `tests/database/user-measure-forum-enforcement.test.ts:19` | `db/authorization-service.ts` → `AuthorizationManagementCapability` | `via AuthorizationService` | 19, 142, 219, 287, 326, 529, 626, 703, 843 |
| `tests/database/user-measure-forum-enforcement.test.ts:23` | `app/forum/actions.server.ts` → `topicAction` | `direct` | 23, 1007 |
| `tests/database/user-measure-forum-enforcement.test.ts:25` | `db/complaints-service.ts` → `ComplaintsService` | `direct` | 25, 741, 783, 1166 |
| `tests/database/user-measure-forum-enforcement.test.ts:26` | `db/complaints-repository.ts` → `DrizzleComplaintsRepository` | `direct` | 26, 173, 174, 332, 708, 1164 |
| `tests/database/user-measure-forum-enforcement.test.ts:30` | `db/authorization-repository.ts` → `PostgresAuthorizationRepository` | `direct` | 30, 140, 285, 323, 460, 527, 1269 |
| `tests/database/user-measure-forum-enforcement.test.ts:31` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 31, 239, 278, 330, 481, 532 |
| `tests/database/user-measure-forum-enforcement.test.ts:31` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 31, 239, 278, 330, 481, 532 |
| `tests/database/user-measure-forum-enforcement.test.ts:32` | `db/user-measure-read.ts` → `PostgresUserMeasureReader` | `direct` | 32, 148, 331, 482, 533 |
| `tests/database/user-measures-transitions.test.ts:7` | `db/user-measures.ts` → `PostgresUserMeasuresRepository` | `direct` | 7, 19, 20 |
| `tests/database/user-measures-transitions.test.ts:7` | `db/user-measures.ts` → `UserMeasuresService` | `direct` | 7, 19, 20 |
| `tests/database/visibility-accepted-execution.test.ts:6` | `db/forum-service.ts` → `ForumService` | `direct` | 6, 41, 104, 107 |
| `tests/database/visibility-accepted-execution.test.ts:7` | `db/forum-repository.ts` → `DrizzleForumRepository` | `direct` | 7, 39, 104 |
| `tests/database/visibility-history-append.test.ts:5` | `db/forum-history.ts` → `appendVisibilityHistory` | `direct` | 5, 54, 55, 74, 84 |
| `tests/database/visibility-history-append.test.ts:6` | `db/admin-history.ts` → `PostgresAdminHistoryReader` | `direct` | 6, 17 |
| `workers/app.test.ts:37` | `workers/app.ts` → `default` | `via createApplication` | 37, 40, 72, 81, 88, 96, 99, 101, 114, 118, 121, 128, 138, 140, 151, 170, 183, 201, 214, 216, 218, 219 |
