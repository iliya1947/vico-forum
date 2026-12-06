# Unchanged P13 test/fixture candidate path index 2

Exact #399, lexical direct input, not test pass. Where symbol references resolve, first four distinct labels are shown as navigation. Assertions are syntactic anchor samples, not verdicts.

| Path | Changed module imports | Resolved symbol matches (first 4) | Source assertion marker sample |
|---|---:|---|---|
| `app/routes/profile-privileged.test.ts` | 5 | — (lexical only) | 85,86… |
| `app/routes/profile.test.ts` | 3 | ForumReader @ 6 | 44,45… |
| `app/routes/settings-account.test.tsx` | 1 | authRuntimeContext @ 9; AuthRuntime @ 10 | 111,112… |
| `app/routes/settings-administrator.test.tsx` | 1 | — (lexical only) | 38,40… |
| `app/routes/settings-privacy.test.tsx` | 1 | — (lexical only) | 71,72… |
| `app/routes/settings-user-locale.test.ts` | 1 | — (lexical only) | 62,63… |
| `app/routes/settings-user.test.tsx` | 1 | — (lexical only) | 100,114… |
| `app/routes/settings.test.tsx` | 2 | — (lexical only) | 44,45… |
| `app/routes/super-admin-background.test.ts` | 1 | — (lexical only) | 16,19… |
| `app/routes/super-admin-data.test.ts` | 1 | — (lexical only) | 15,18… |
| `app/routes/super-admin-files.test.ts` | 1 | — (lexical only) | 15,18… |
| `app/routes/super-admin-integrations.test.ts` | 1 | — (lexical only) | 15,18… |
| `app/routes/super-admin-localization.test.ts` | 1 | — (lexical only) | 15,18… |
| `app/routes/super-admin-native.test.ts` | 1 | — (lexical only) | 26,27… |
| `app/routes/super-admin-sa02.test.ts` | 1 | — (lexical only) | 45,46… |
| `app/routes/super-admin.test.ts` | 1 | — (lexical only) | 72,73… |
| `app/routes/topic-move-editor-revalidation.test.tsx` | 1 | — (lexical only) | 81,82… |
| `app/routes/topic-visibility-post-revalidation.test.tsx` | 1 | — (lexical only) | 123,125… |
| `app/routes/unread.test.ts` | 1 | — (lexical only) | 22,43… |
| `app/routes/user-measures.test.ts` | 3 | — (lexical only) | 68,69… |
| `app/super-admin/access-attempt.test.ts` | 1 | — (lexical only) | 37,38… |
| `db/authorization-repository.test.ts` | 1 | PostgresAuthorizationRepository @ 7 | 93,94… |
| `db/forum-service.test.ts` | 1 | — (lexical only) | 14,15… |
| `db/forum-structure.test.ts` | 1 | — (lexical only) | 7,11… |
| `db/hyperdrive-authorization.test.ts` | 2 | createHyperdriveAuthorization @ 5 | 53,65… |
| `db/hyperdrive-forum.test.ts` | 2 | createHyperdriveForumReader @ 4 | 48,69… |
| `db/hyperdrive-owner-account-lifecycle.test.ts` | 1 | PostgresOwnerAccountLifecycleCommand @ 4 | 26,27… |
| `db/hyperdrive-user-measures.test.ts` | 3 | createHyperdriveUserMeasures @ 6; PostgresUserMeasuresRepository @ 7; PostgresUserMeasureReader @ 8 | 51,56… |
| `db/sa04-settings-availability.test.ts` | 1 | PostgresRegistrationSettingsRepository @ 8 | 29,30… |
| `db/structure-browse.test.ts` | 1 | — (lexical only) | 8,10… |
| `db/user-measures.test.ts` | 1 | UserMeasuresService @ 3; PostgresUserMeasuresRepository @ 4 | 34,35… |
| `tests/browser/auth-02b/worker-entry.ts` | 1 | createApplication @ 7 | — |
| `tests/browser/auth-05/worker-entry.ts` | 1 | createApplication @ 5 | — |
| `tests/browser/forum-structure-f5/pg.mjs` | 1 | DrizzleForumRepository @ 8 | — |
| `tests/browser/personal-filters/pg.mjs` | 1 | DrizzleForumRepository @ 8 | — |
| `tests/browser/sa04-attachments/worker-entry.ts` | 1 | default @ 9 | — |
| `tests/browser/sa04-completion/generation-server.ts` | 4 | topicAction @ 9; DrizzleForumRepository @ 21; createHyperdriveAuthorization @ 25 | — |
| `tests/browser/sa05/pg.mjs` | 1 | DrizzleForumRepository @ 9 | — |
| `tests/browser/sa06/pg.mjs` | 1 | DrizzleForumRepository @ 3; DrizzleComplaintsRepository @ 3; UserMeasuresService @ 3; PostgresUserMeasuresRepository @ 3 | — |
| `tests/browser/sa07/pg.mjs` | 2 | DrizzleForumRepository @ 7 | — |
| `tests/browser/sa08/pg.mjs` | 2 | DrizzleForumRepository @ 9 | — |
| `tests/browser/topic-bookmarks/pg.mjs` | 1 | DrizzleForumRepository @ 9 | — |
| `tests/browser/topic-title/pg.mjs` | 1 | DrizzleForumRepository @ 9 | — |
| `tests/browser/topic-watch/pg.mjs` | 1 | DrizzleForumRepository @ 9 | — |
| `tests/database/account-security.test.ts` | 2 | createHyperdriveAuthRuntime @ 5; authRuntimeForRequest @ 6 | 47,49… |
| `tests/database/account-state.test.ts` | 1 | — (lexical only) | 63,64… |
| `tests/database/admin-forum.test.ts` | 1 | DrizzleForumRepository @ 6 | 37,38… |
| `tests/database/admin-history.test.ts` | 2 | PostgresAuthorizationRepository @ 4; PostgresAdminHistoryReader @ 7 | 26,27… |
| `tests/database/admin-overview.test.ts` | 5 | DrizzleForumRepository @ 6; PostgresAuthorizationRepository @ 7; AuthorizationService @ 8; requireAdminAccess @ 9 | 39,45… |
| `tests/database/admin-users-authorization.test.ts` | 2 | AuthorizationService @ 4; PostgresAuthorizationRepository @ 5 | 51,52… |
| `tests/database/attachment-upload-fence.test.ts` | 1 | — (lexical only) | 188,189… |
| `tests/database/auth-account-uniqueness.test.ts` | 1 | — (lexical only) | 40,47… |
| `tests/database/auth-lifecycle-budget.test.ts` | 1 | createAuth @ 4 | 48,49… |
| `tests/database/auth-lifecycle-state.test.ts` | 1 | createAuth @ 8 | 83,84… |
| `tests/database/auth-link-identity.test.ts` | 1 | betterAuthOptions @ 6 | 77,78… |
| `tests/database/auth-rate-limit-concurrency.test.ts` | 1 | betterAuthOptions @ 6 | 71,75… |
| `tests/database/auth-registration-challenge.test.ts` | 1 | betterAuthOptions @ 6 | 76,89… |
| `tests/database/auth-runtime.test.ts` | 3 | betterAuthOptions @ 9; createHyperdriveAuthRuntime @ 10 | 87,89… |
| `tests/database/auth-whole-lifecycle.test.ts` | 2 | createAuth @ 6; PostgresOwnerAccountLifecycleCommand @ 10 | 68,69… |
| `tests/database/authorization-snapshot.test.ts` | 1 | PostgresAuthorizationRepository @ 5 | 213,218… |
| `tests/database/complaints-foundation.test.ts` | 8 | ComplaintsService @ 6; DrizzleComplaintsRepository @ 7; PostgresAuthorizationRepository @ 9; AuthorizationService @ 10 | 61,134… |
| `tests/database/content-topic-title-execution.test.ts` | 1 | DrizzleForumRepository @ 4 | 144,148… |
| `tests/database/forum-attachment-publication.test.ts` | 1 | DrizzleForumRepository @ 7 | 111,113… |
| `tests/database/forum-attachments.test.ts` | 4 | topicAction @ 9; createHyperdriveForumReader @ 11; DrizzleForumRepository @ 20 | 173,182… |
| `tests/database/forum-email-registration.test.ts` | 1 | createAuth @ 4; createHyperdriveAuthRuntime @ 4 | 113,120… |
| `tests/database/forum-markdown-publication.test.ts` | 4 | topicAction @ 9; DrizzleForumRepository @ 11 | 63,65… |
| `tests/database/forum-notification-actor-lifecycle.test.ts` | 1 | DrizzleForumRepository @ 5 | 101,102… |
| `tests/database/forum-online-presence.test.ts` | 1 | DrizzleForumRepository @ 5 | 43,50… |
| `tests/database/forum-online-privacy.test.ts` | 1 | DrizzleForumRepository @ 5 | 64,65… |
| `tests/database/forum-profiles.test.ts` | 1 | DrizzleForumRepository @ 6 | 43,44… |
