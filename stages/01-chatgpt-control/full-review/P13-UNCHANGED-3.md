# Unchanged P13 test/fixture candidate path index 3

Exact #399, lexical direct input, not test pass. Where symbol references resolve, first four distinct labels are shown as navigation. Assertions are syntactic anchor samples, not verdicts.

| Path | Changed module imports | Resolved symbol matches (first 4) | Source assertion marker sample |
|---|---:|---|---|
| `tests/database/forum-structure-commands.test.ts` | 5 | PostgresAuthorizationRepository @ 6; DrizzleForumRepository @ 10; appendStructureHistory @ 11; PostgresAdminHistoryReader @ 11 | 56,86… |
| `tests/database/forum-structure-read.test.ts` | 6 | PostgresForumStructureReader @ 5; PostgresStructureWriter @ 7; PostgresTopicMoveWriter @ 8; PostgresAuthorizationRepository @ 10 | 67,68… |
| `tests/database/localization-l8-corrections.test.ts` | 2 | DrizzleForumRepository @ 27; ForumService @ 28 | 56,59… |
| `tests/database/moderation-visibility-commands.test.ts` | 3 | DrizzleForumRepository @ 7; ForumService @ 10; DrizzleComplaintsRepository @ 16 | 5,82… |
| `tests/database/moderation-visibility-foundation.test.ts` | 1 | — (lexical only) | 18,61… |
| `tests/database/owner-auth-facts.test.ts` | 1 | PostgresOwnerUserHistory @ 9 | 61,63… |
| `tests/database/owner-authorization.test.ts` | 2 | PostgresAuthorizationRepository @ 6; AuthorizationService @ 8 | 57,63… |
| `tests/database/owner-user-history.test.ts` | 1 | PostgresOwnerUserHistory @ 4 | 132,134… |
| `tests/database/personal-filters-concurrency.test.ts` | 1 | DrizzleForumRepository @ 7 | 109,113… |
| `tests/database/personal-filters.test.ts` | 2 | ForumService @ 6; DrizzleForumRepository @ 7 | 60,61… |
| `tests/database/private-visibility-queue.test.ts` | 1 | — (lexical only) | 126,127… |
| `tests/database/registration-auth-admission.test.ts` | 1 | betterAuthOptions @ 6 | 92,93… |
| `tests/database/registration-settings.test.ts` | 2 | PostgresRegistrationSettingsRepository @ 5; PostgresAdminHistoryReader @ 11 | 47,48… |
| `tests/database/sa02-auth-creations.test.ts` | 1 | createHyperdriveAuthRuntime @ 6 | 69,70… |
| `tests/database/sa02-auth-oauth-rollback.test.ts` | 1 | createAuth @ 6 | 114,117… |
| `tests/database/sa02-auth-observer.test.ts` | 1 | createHyperdriveAuthRuntime @ 4 | 71,72… |
| `tests/database/sa02-auth-password-change.test.ts` | 1 | createHyperdriveAuthRuntime @ 5 | 50,52… |
| `tests/database/sa02-auth-session-deletion.test.ts` | 1 | createAuth @ 6; createHyperdriveAuthRuntime @ 6 | 51,54… |
| `tests/database/sa04-authorization-l-admission.test.ts` | 1 | PostgresAuthorizationRepository @ 5 | 29,63… |
| `tests/database/sa04-authorization-l-races.test.ts` | 2 | PostgresAuthorizationRepository @ 6; PostgresUserMeasuresRepository @ 8; UserMeasuresService @ 8 | 53,143… |
| `tests/database/sa04-complaints-n1.test.ts` | 3 | DrizzleComplaintsRepository @ 7; DrizzleForumRepository @ 8 | 59,121… |
| `tests/database/sa04-complaints-n2.test.ts` | 2 | DrizzleComplaintsRepository @ 6; DrizzleForumRepository @ 7 | 127,132… |
| `tests/database/sa04-complaints-n3.test.ts` | 3 | DrizzleComplaintsRepository @ 6; DrizzleForumRepository @ 7 | 70,122… |
| `tests/database/sa04-content-generation-r.test.ts` | 2 | DrizzleForumRepository @ 6; DrizzleComplaintsRepository @ 7 | 90,109… |
| `tests/database/sa04-forum-duplicate-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 7 | 165,167… |
| `tests/database/sa04-forum-edit-lifecycle.test.ts` | 2 | DrizzleComplaintsRepository @ 7; DrizzleForumRepository @ 9 | 188,189… |
| `tests/database/sa04-forum-help-moderation-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 7 | 134,137… |
| `tests/database/sa04-forum-help-signal-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 7 | 151,157… |
| `tests/database/sa04-forum-notification-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 6 | 158,164… |
| `tests/database/sa04-forum-profile-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 7 | 93,95… |
| `tests/database/sa04-forum-publication-lifecycle.test.ts` | 3 | DrizzleForumRepository @ 12 | 143,146… |
| `tests/database/sa04-forum-readstate-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 6 | 121,124… |
| `tests/database/sa04-forum-revision-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 6 | 138,147… |
| `tests/database/sa04-forum-solution-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 8 | 140,142… |
| `tests/database/sa04-forum-topic-state-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 7 | 115,120… |
| `tests/database/sa04-session-atomic.test.ts` | 2 | betterAuthOptions @ 7; createHyperdriveAuthRuntime @ 7 | 71,75… |
| `tests/database/sa04-settings-opq.test.ts` | 1 | PostgresRegistrationSettingsRepository @ 8 | 87,89… |
| `tests/database/sa04-user-measures-m1.test.ts` | 1 | PostgresUserMeasuresRepository @ 5; UserMeasuresService @ 5 | 47,137… |
| `tests/database/sa05-owner-account-lifecycle.test.ts` | 2 | DrizzleForumRepository @ 5; PostgresOwnerAccountLifecycleCommand @ 10 | 129,132… |
| `tests/database/sa05-owner-deactivation-route.test.ts` | 2 | — (lexical only) | 44,45… |
| `tests/database/sa05-owner-read-projections.test.ts` | 3 | PostgresOwnerAccountLifecycleCommand @ 5; PostgresOwnerUserHistory @ 7; DrizzleForumRepository @ 10 | 62,65… |
| `tests/database/sa05-writer-closure.test.ts` | 6 | PostgresOwnerAccountLifecycleCommand @ 6; DrizzleForumRepository @ 7; DrizzleComplaintsRepository @ 9; UserMeasuresService @ 10 | 245,246… |
| `tests/database/sa06-history-plans.test.ts` | 1 | PostgresOwnerUserHistory @ 4 | 58,73… |
| `tests/database/sa06-native-monitoring.test.ts` | 4 | PostgresOwnerUserHistory @ 7; DrizzleForumRepository @ 8; PostgresUserMeasuresRepository @ 9; UserMeasuresService @ 9 | 33,35… |
| `tests/database/sa07-file-monitoring.test.ts` | 2 | PostgresOwnerUserHistory @ 9; DrizzleForumRepository @ 11 | 30,31… |
| `tests/database/sa07-integration-monitoring.test.ts` | 3 | PostgresOwnerUserHistory @ 9; createAuth @ 18 | 36,37… |
| `tests/database/sa07-localization-monitoring.test.ts` | 1 | DrizzleForumRepository @ 9 | 57,60… |
| `tests/database/sa07-task-monitoring.test.ts` | 3 | DrizzleForumRepository @ 23; PostgresOwnerAccountLifecycleCommand @ 42; PostgresOwnerUserHistory @ 43 | 80,82… |
| `tests/database/sa08-overview.test.ts` | 1 | DrizzleForumRepository @ 7 | 54,55… |
| `tests/database/source-locale-correction.test.ts` | 7 | topicAction @ 11; PostgresAuthorizationRepository @ 14; DrizzleForumRepository @ 17; ForumService @ 18 | 177,178… |
| `tests/database/stage4-core-e2e.test.ts` | 6 | topicAction @ 10; AuthorizationService @ 12; PostgresAuthorizationRepository @ 13; DrizzleForumRepository @ 15 | 152,157… |
| `tests/database/topic-bookmarks.test.ts` | 1 | DrizzleForumRepository @ 7 | 54,55… |
| `tests/database/topic-closure-races.test.ts` | 2 | DrizzleForumRepository @ 6; ForumService @ 8 | 4,156… |
| `tests/database/topic-closure.test.ts` | 2 | DrizzleForumRepository @ 5; ForumService @ 6 | 4,74… |
| `tests/database/topic-move.test.ts` | 6 | PostgresTopicMoveWriter @ 6; PostgresStructureWriter @ 7; PostgresAuthorizationRepository @ 8; DrizzleForumRepository @ 12 | 112,135… |
| `tests/database/topic-title-edit.test.ts` | 2 | DrizzleForumRepository @ 6; ForumService @ 7 | 66,67… |
| `tests/database/topic-watch.test.ts` | 1 | DrizzleForumRepository @ 6 | 96,98… |
| `tests/database/translation-generation-authorization.test.ts` | 1 | PostgresAuthorizationRepository @ 6 | 84,90… |
| `tests/database/user-measure-authority.test.ts` | 4 | PostgresAuthorizationRepository @ 5; AuthorizationService @ 6; PostgresUserMeasuresRepository @ 7; UserMeasuresService @ 7 | 58,60… |
| `tests/database/user-measure-forum-enforcement.test.ts` | 11 | DrizzleForumRepository @ 8; AuthorizationManagementCapability @ 19; topicAction @ 23; ComplaintsService @ 25 | 145,146… |
| `tests/database/user-measures-transitions.test.ts` | 1 | PostgresUserMeasuresRepository @ 7; UserMeasuresService @ 7 | 121,123… |
| `tests/database/visibility-accepted-execution.test.ts` | 2 | ForumService @ 6; DrizzleForumRepository @ 7 | 235,282… |
| `tests/database/visibility-history-append.test.ts` | 2 | appendVisibilityHistory @ 5; PostgresAdminHistoryReader @ 6 | 4,60… |
| `workers/app.test.ts` | 2 | default @ 37 | 66,67… |
