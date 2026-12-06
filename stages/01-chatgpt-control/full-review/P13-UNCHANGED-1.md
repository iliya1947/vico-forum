# Unchanged P13 test/fixture candidate path index 1

Exact #399, lexical direct input, not test pass. Where symbol references resolve, first four distinct labels are shown as navigation. Assertions are syntactic anchor samples, not verdicts.

| Path | Changed module imports | Resolved symbol matches (first 4) | Source assertion marker sample |
|---|---:|---|---|
| `.github/scripts/provision-production-web-relations.test.mjs` | 1 | runtimeCapabilityContracts @ 14 | 1,73… |
| `.github/scripts/runtime-privileges.test.mjs` | 1 | assertRuntimeCapabilityPrivilegeContract @ 5; runtimeCapabilityContracts @ 7 | 1,106… |
| `app/admin/history.test.tsx` | 1 | — (lexical only) | 61,62… |
| `app/admin/quick-actions.test.tsx` | 1 | — (lexical only) | 25,26… |
| `app/admin/structure-history.test.tsx` | 1 | — (lexical only) | 44,46… |
| `app/admin/topic-closure-ui.test.tsx` | 1 | — (lexical only) | 55,62… |
| `app/admin/users-authorization.test.tsx` | 1 | — (lexical only) | 52,61… |
| `app/admin/visibility-denial.test.tsx` | 3 | topicAction @ 9 | 144,147… |
| `app/admin/visibility-hide-form.test.tsx` | 1 | — (lexical only) | 64,65… |
| `app/admin/visibility-late-response.test.tsx` | 1 | — (lexical only) | 139,142… |
| `app/auth/auth.server.test.ts` | 2 | — (lexical only) | 13,23… |
| `app/auth/session-context.test.ts` | 1 | authRuntimeForRequest @ 4; AuthRuntime @ 6 | 36,46… |
| `app/authorization/admin-view.test.tsx` | 1 | — (lexical only) | 136,137… |
| `app/complaints/appeal-feedback.test.tsx` | 2 | — (lexical only) | 118,119… |
| `app/complaints/connected-lifecycle.dbtest.tsx` | 9 | ComplaintsService @ 8; DrizzleComplaintsRepository @ 9; PostgresAuthorizationRepository @ 10; AuthorizationService @ 12 | 145,149… |
| `app/complaints/priority-settings.test.ts` | 2 | — (lexical only) | 24,25… |
| `app/complaints/queue-http.test.ts` | 2 | — (lexical only) | 29,30… |
| `app/complaints/review-http.test.ts` | 2 | — (lexical only) | 42,43… |
| `app/complaints/sa04-n3-errors.test.ts` | 1 | — (lexical only) | 41,43… |
| `app/forum/actions-attachment-publication.test.ts` | 2 | topicAction @ 6 | 43,44… |
| `app/forum/edit-recovery.test.tsx` | 5 | topicAction @ 7 | 90,115… |
| `app/forum/message-admin-action.test.ts` | 4 | topicAction @ 8 | 46,47… |
| `app/forum/public-authz-degradation.test.ts` | 4 | ForumReader @ 8 | 239,240… |
| `app/forum/public-read.test.tsx` | 3 | ForumReader @ 7 | 458,459… |
| `app/forum/read-availability.test.ts` | 3 | — (lexical only) | 30,31… |
| `app/forum/topic-bookmark-action.test.ts` | 4 | topicAction @ 5 | 47,52… |
| `app/forum/topic-closure-action.test.ts` | 5 | topicAction @ 13 | 56,58… |
| `app/forum/topic-move-action.test.ts` | 4 | topicAction @ 7 | 56,60… |
| `app/forum/topic-move-control.test.tsx` | 2 | — (lexical only) | 101,102… |
| `app/forum/visibility-actions.test.ts` | 5 | topicAction @ 6 | 72,73… |
| `app/forum/write-actions.test.ts` | 4 | createHyperdriveForumReader @ 9; topicAction @ 16 | 229,234… |
| `app/measures/views.test.tsx` | 1 | — (lexical only) | 94,95… |
| `app/observability/attempt-collector.test.ts` | 1 | AuthRuntime @ 2 | 41,42… |
| `app/profile/request-context.test.ts` | 1 | — (lexical only) | 26,36… |
| `app/routes/admin-forum-content.test.ts` | 2 | — (lexical only) | 31,32… |
| `app/routes/admin-forum-create.test.ts` | 3 | — (lexical only) | 34,36… |
| `app/routes/admin-forum-hidden-attachment.test.ts` | 2 | — (lexical only) | 44,45… |
| `app/routes/admin-forum-inspect.test.ts` | 2 | — (lexical only) | 38,39… |
| `app/routes/admin-forum.test.ts` | 3 | — (lexical only) | 26,27… |
| `app/routes/admin-history.test.tsx` | 5 | loader @ 12 | 25,30… |
| `app/routes/admin-structure-actions.test.ts` | 3 | — (lexical only) | 52,53… |
| `app/routes/admin-structure.test.ts` | 4 | — (lexical only) | 23,27… |
| `app/routes/admin-topic.test.ts` | 3 | — (lexical only) | 75,76… |
| `app/routes/admin-users-access.test.ts` | 1 | — (lexical only) | 42,44… |
| `app/routes/admin-users.test.ts` | 3 | — (lexical only) | 50,51… |
| `app/routes/admin.test.tsx` | 4 | loader @ 10 | 28,29… |
| `app/routes/attachment-download.test.ts` | 1 | — (lexical only) | 46,49… |
| `app/routes/attachment-upload.test.ts` | 1 | — (lexical only) | 163,164… |
| `app/routes/attention-admin-forum.test.ts` | 1 | — (lexical only) | 25,29… |
| `app/routes/attention-appeals.test.ts` | 1 | — (lexical only) | 29,30… |
| `app/routes/attention-history.test.ts` | 1 | — (lexical only) | 37,38… |
| `app/routes/attention-security.test.ts` | 1 | — (lexical only) | 36,39… |
| `app/routes/auth-api.test.ts` | 1 | authRuntimeContext @ 3; AuthRuntime @ 3 | 16,17… |
| `app/routes/authorization-admin.test.ts` | 3 | — (lexical only) | 44,45… |
| `app/routes/bookmarks.test.ts` | 2 | — (lexical only) | 40,41… |
| `app/routes/complaint-admin-restrictions.test.ts` | 1 | — (lexical only) | 35,37… |
| `app/routes/complaint-appeal-review.test.ts` | 1 | — (lexical only) | 33,34… |
| `app/routes/complaint-history-navigation.test.tsx` | 1 | — (lexical only) | 50,52… |
| `app/routes/complaint-history.test.ts` | 1 | — (lexical only) | 33,34… |
| `app/routes/complaint-result.test.ts` | 1 | — (lexical only) | 28,29… |
| `app/routes/complaint-submit.test.ts` | 3 | — (lexical only) | 32,37… |
| `app/routes/credential-sign-up.test.ts` | 1 | — (lexical only) | 26,31… |
| `app/routes/filters.test.ts` | 2 | — (lexical only) | 40,44… |
| `app/routes/locale-boundary.test.ts` | 4 | requireAdminAccess @ 13 | 33,43… |
| `app/routes/locale-negotiation.test.ts` | 1 | — (lexical only) | 35,37… |
| `app/routes/mentions.test.ts` | 2 | — (lexical only) | 26,27… |
| `app/routes/notifications.test.ts` | 3 | — (lexical only) | 47,56… |
| `app/routes/owner-deactivate.test.ts` | 2 | — (lexical only) | 37,38… |
| `app/routes/personal-filter-actions.test.ts` | 4 | topicAction @ 5 | 45,48… |
| `app/routes/presence.test.ts` | 2 | — (lexical only) | 32,33… |
