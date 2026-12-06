Этот файл перечисляет exact test paths для покомпонентного аудита R14, не результаты тестов.

# R14 independent source target census

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. 63 paths matching *.test.* / *.spec.* in exact change set: 53 new, 9 modified, 1 removed. Active changed source = 62, separately browser check scripts and fixtures. Source test declarations and parameter row counts remain separate. No program/tests run. Cross-check root lexical import graph of 444 test/spec files in exact tree. Direct reverse-import scan yields 205 unchanged candidates across 101 changed source modules; this is candidate queue, not proof of 205 behavior changes. Class literals moved to shared error modules but compatible aliases and type-only imports still count as dependencies physically; test audit must classify relevant assertion and transitive links in action/harness, not hide them by declaring all unaffected. AST dynamic/service references not excluded by direct scan; check manually by scope.

## Changed files

| File | Exact diff metadata |
|---|---|
| `.github/scripts/ci-exact-head.test.mjs` | new |
| `.github/scripts/ui-preview-publication.test.mjs` | new |
| `app/complaints/review-view.test.tsx` | changed |
| `app/forum/attachment-operation.test.tsx` | changed |
| `app/forum/attachment-presentation.test.tsx` | changed |
| `app/forum/content-generation-controls.test.tsx` | changed |
| `app/forum/edit-recovery.test.tsx` | changed |
| `app/forum/markdown.test.tsx` | changed |
| `app/forum/public-read.test.tsx` | changed |
| `app/routes/verify-email.test.tsx` | changed |
| `app/settings/shell.test.tsx` | changed |
| `app/ui-preview/build/browser-graph.test.ts` | new |
| `app/ui-preview/build/import-error-seams.test.ts` | new |
| `app/ui-preview/build/route-exports.test.ts` | new |
| `app/ui-preview/build/route-manifest.test.ts` | new |
| `app/ui-preview/build/route-modules.test.ts` | new |
| `app/ui-preview/build/source.test.ts` | new |
| `app/ui-preview/p0/action-bridge.test.ts` | new |
| `app/ui-preview/p0/attachment-lifetime.test.tsx` | new |
| `app/ui-preview/p0/attachment-urls.test.ts` | new |
| `app/ui-preview/p0/document.test.ts` | new |
| `app/ui-preview/p0/pages-address.test.ts` | new |
| `app/ui-preview/p0/pages-location.test.ts` | new |
| `app/ui-preview/p0/request-context.test.tsx` | new |
| `app/ui-preview/p0/resource-transport.test.ts` | new |
| `app/ui-preview/p0/route-adapter.test.ts` | new |
| `app/ui-preview/p0/route-component.test.tsx` | new |
| `app/ui-preview/p0/screen-server.test.ts` | new |
| `app/ui-preview/p0/xhr-transport.test.ts` | new |
| `app/ui-preview/p1/attachment-fixture.test.ts` | new |
| `app/ui-preview/p2/account-lifecycle.test.ts` | new |
| `app/ui-preview/p2/account-security.test.ts` | new |
| `app/ui-preview/p2/admin-capabilities.test.ts` | new |
| `app/ui-preview/p2/attachment-state.test.ts` | new |
| `app/ui-preview/p2/auth-http.test.ts` | new |
| `app/ui-preview/p2/authorization-management.test.ts` | new |
| `app/ui-preview/p2/authorization-read.test.ts` | new |
| `app/ui-preview/p2/authorization-targeted.test.ts` | new |
| `app/ui-preview/p2/authorization-writers.test.ts` | new |
| `app/ui-preview/p2/complaint-capabilities.test.ts` | new |
| `app/ui-preview/p2/context-inventory.test.ts` | new |
| `app/ui-preview/p2/credential-lifecycle.test.ts` | new |
| `app/ui-preview/p2/credential-sign-in.test.ts` | new |
| `app/ui-preview/p2/domain-facts.test.ts` | new |
| `app/ui-preview/p2/forum-capabilities.test.ts` | new |
| `app/ui-preview/p2/google-auth.test.ts` | new |
| `app/ui-preview/p2/localization-capabilities.test.ts` | new |
| `app/ui-preview/p2/owner-capabilities.test.ts` | new |
| `app/ui-preview/p2/owner-system.test.ts` | new |
| `app/ui-preview/p2/password-change.test.ts` | new |
| `app/ui-preview/p2/public-read-context.test.ts` | new |
| `app/ui-preview/p2/raw-baseline.test.ts` | new |
| `app/ui-preview/p2/registration-sign-up.test.ts` | new |
| `app/ui-preview/p2/request-boundaries.test.ts` | new |
| `app/ui-preview/p2/scenario-profile.test.ts` | new |
| `app/ui-preview/p2/session-context.test.ts` | new |
| `app/ui-preview/p2/session-revocation.test.ts` | new |
| `app/ui-preview/p2/settings-persistence.test.ts` | new |
| `app/ui-preview/p3/forum-interactions.test.tsx` | new |
| `app/ui-preview/p3/preview-mail.test.ts` | new |
| `app/ui-preview/p3/provider-navigation.test.ts` | new |
| `app/ui-preview/p3/route-inventory.test.ts` | new |
| `app/ui-preview/preview-app.test.tsx` | removed |

## Unchanged directly depending on changed code (205)

### runa: 28

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/admin/quick-actions.test.tsx` | `db/forum-repository.ts` (9) |
| `app/admin/topic-closure-ui.test.tsx` | `db/forum-repository.ts` (9) |
| `app/admin/topic.test.tsx` | `app/admin/topic.tsx` (10) |
| `app/auth/account-security-view.test.tsx` | `app/auth/account-security-view.tsx` (4) |
| `app/complaints/queue-http.test.ts` | `app/routes/attention.tsx` (8); `db/authorization-service.ts` (53); `db/hyperdrive-complaints.ts` (3) |
| `app/complaints/queue-presentation.test.ts` | `app/complaints/queue-presentation.server.ts` (2); `app/localization/request-context.ts` (3); `db/hyperdrive-complaints.ts` (3) |
| `app/complaints/review-http.test.ts` | `app/localization/request-context.ts` (3); `app/routes/complaint-review-context.ts` (2); `app/routes/complaint-review.tsx` (2) |
| `app/complaints/sa04-n3-errors.test.ts` | `app/complaints/queue.server.ts` (8); `app/routes/complaint-appeal-review.tsx` (2); `app/routes/complaint-submit.ts` (8); `db/account-state.ts` (29); `db/hyperdrive-complaints.ts` (3) |
| `app/forum/homepage.test.tsx` | `app/forum/views.tsx` (44) |
| `app/forum/markdown-editor.test.tsx` | `app/forum/markdown-editor.tsx` (7); `app/forum/markdown.tsx` (23) |
| `app/forum/notifications-layout.test.tsx` | `app/forum/views.tsx` (44) |
| `app/forum/read-availability.test.ts` | `app/routes/category.tsx` (2); `app/routes/home.tsx` (2); `app/routes/post-edit.ts` (3); `app/routes/section.tsx` (4); `app/routes/topic.tsx` (4); `db/authorization-service.ts` (53); `db/hyperdrive-forum.ts` (8) |
| `app/forum/topic-bookmark-action.test.ts` | `app/forum/actions.server.ts` (17); `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/forum/topic-closure-action.test.ts` | `app/forum/actions.server.ts` (17); `db/account-state.ts` (29); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/forum/write-actions.test.ts` | `app/localization/content-generation-action.server.ts` (8); `app/localization/request-context.ts` (3); `app/routes/category.tsx` (2); `app/routes/section.tsx` (4); `app/routes/topic.tsx` (4); `db/account-state.ts` (29); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8); `db/user-measure-policy.ts` (8) |
| `app/localization/content-markdown-translation.test.tsx` | `app/forum/markdown.tsx` (23) |
| `app/localization/content-post-body-execution.test.tsx` | `app/forum/markdown.tsx` (23) |
| `app/localization/request-context.test.ts` | `app/localization/request-context.ts` (3) |
| `app/routes/bookmarks.test.ts` | `app/routes/bookmarks.tsx` (2); `db/hyperdrive-forum.ts` (8) |
| `app/routes/filters.test.ts` | `app/routes/filters.tsx` (2); `db/hyperdrive-forum.ts` (8) |
| `app/routes/notifications.test.ts` | `app/routes/notifications.tsx` (2); `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/routes/personal-filter-actions.test.ts` | `app/forum/actions.server.ts` (17); `app/routes/profile.tsx` (10); `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/routes/presence.test.ts` | `app/routes/presence.ts` (6); `db/account-state.ts` (29); `db/hyperdrive-forum.ts` (8); `db/user-privacy.ts` (9) |
| `app/routes/section-category-headers.test.ts` | `app/routes/category.tsx` (2); `app/routes/section.tsx` (4) |
| `app/routes/topic-headers.test.ts` | `app/routes/topic.tsx` (4) |
| `app/routes/unread.test.ts` | `app/routes/unread.tsx` (2) |
| `app/super-admin/request-context.test.ts` | `db/hyperdrive-owner-system.ts` (3) |
| `app/super-admin/view.test.tsx` | `db/owner-overview-catalog.ts` (19) |

### sito: 13

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/forum/actions-attachment-publication.test.ts` | `app/forum/actions.server.ts` (17) |
| `app/forum/editor-attachments.test.tsx` | `app/forum/editor-attachments.tsx` (17); `app/forum/markdown-editor.tsx` (7) |
| `app/routes/admin-forum-hidden-attachment.test.ts` | `app/routes/admin-forum-hidden-attachment.ts` (2); `app/routes/attachment-download.ts` (8); `db/authorization-service.ts` (53) |
| `app/routes/attachment-download.test.ts` | `app/routes/attachment-download.ts` (8); `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/hyperdrive-forum-attachments.ts` (8) |
| `app/routes/attachment-upload.test.ts` | `app/routes/attachment-upload.ts` (14); `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/hyperdrive-forum-attachments.ts` (8); `db/user-measure-policy.ts` (8) |
| `app/routes/mentions.test.ts` | `app/routes/mentions.ts` (2); `db/hyperdrive-forum.ts` (8) |
| `tests/database/attachment-upload-fence.test.ts` | `app/routes/attachment-upload.ts` (14); `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/hyperdrive-forum-attachments.ts` (8) |
| `tests/database/forum-attachment-publication.test.ts` | `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9) |
| `tests/database/forum-attachments.test.ts` | `app/forum/actions.server.ts` (17); `app/routes/attachment-download.ts` (8); `app/routes/attachment-upload.ts` (14); `db/account-state.ts` (29); `db/attachment-draft-generation.ts` (8); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/hyperdrive-forum-attachments.ts` (8); `db/hyperdrive-forum.ts` (8) |
| `tests/database/sa04-attachment-k1-admission.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/user-measure-policy.ts` (8) |
| `tests/database/sa04-attachment-k2-journal.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16) |
| `tests/database/sa04-attachment-k3-private-reads.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/user-measure-policy.ts` (8) |
| `tests/database/sa04-attachment-k4-cancel.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/user-measure-policy.ts` (8) |

### veresk: 35

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/admin/users-authorization.test.tsx` | `app/routes/profile.tsx` (10); `db/authorization-repository.ts` (12) |
| `app/auth/auth-client.test.ts` | `app/auth/auth-client.ts` (11) |
| `app/auth/auth-controls.test.tsx` | `app/auth/auth-client.ts` (11) |
| `app/auth/auth-mail.test.ts` | `app/localization/request-context.ts` (3) |
| `app/auth/credential-view.test.tsx` | `app/auth/auth-client.ts` (11) |
| `app/complaints/priority-settings.test.ts` | `app/routes/attention.tsx` (8); `db/hyperdrive-complaints.ts` (3) |
| `app/forum/profile-view.test.tsx` | `app/auth/auth-client.ts` (11) |
| `app/forum/public-authz-degradation.test.ts` | `app/localization/request-context.ts` (3); `app/routes/section.tsx` (4); `app/routes/topic.tsx` (4); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/routes/authorization-admin.test.ts` | `app/routes/authorization-admin.tsx` (11); `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53) |
| `app/routes/credential-sign-up.test.ts` | `app/routes/credential-sign-up.tsx` (2); `db/hyperdrive-registration-settings.ts` (3) |
| `app/routes/profile-privileged.test.ts` | `app/routes/profile.tsx` (10); `db/authorization-service.ts` (53); `db/hyperdrive-owner-profile.ts` (3); `db/hyperdrive-user-measures.ts` (3); `db/owner-user-history.ts` (8); `db/owner-user-profile.ts` (55) |
| `app/routes/profile.test.ts` | `app/routes/profile.tsx` (10); `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8); `db/user-measure-policy.ts` (8) |
| `app/routes/settings-administrator.test.tsx` | `app/routes/settings-administrator.tsx` (2) |
| `app/routes/settings-privacy.test.tsx` | `app/routes/settings-privacy.tsx` (5); `db/account-state.ts` (29); `db/hyperdrive-user-privacy.ts` (8); `db/user-privacy.ts` (9) |
| `app/routes/settings-user-locale.test.ts` | `app/localization/request-context.ts` (3); `app/routes/settings-user.tsx` (4); `db/account-state.ts` (29); `db/hyperdrive-user-locale.ts` (3) |
| `app/routes/settings-user.test.tsx` | `app/forum/markdown-editor.tsx` (7); `app/forum/markdown.tsx` (23); `app/localization/request-context.ts` (3); `app/routes/settings-user.tsx` (4) |
| `app/routes/settings.test.tsx` | `app/routes/settings-forum.tsx` (9); `db/account-state.ts` (29); `db/hyperdrive-registration-settings.ts` (3); `db/registration-settings.ts` (12) |
| `db/authorization-repository.test.ts` | `db/authorization-repository.ts` (12) |
| `db/hyperdrive-authorization.test.ts` | `db/account-state.ts` (29); `db/authorization-service.ts` (53) |
| `db/public-identity.test.ts` | `db/account-state.ts` (29) |
| `db/sa04-settings-availability.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-registration-settings.ts` (3); `db/hyperdrive-user-locale.ts` (3); `db/hyperdrive-user-privacy.ts` (8); `db/registration-settings.ts` (12); `db/user-privacy.ts` (9) |
| `tests/database/account-state.test.ts` | `db/account-state.ts` (29) |
| `tests/database/admin-users-authorization.test.ts` | `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53) |
| `tests/database/auth-lifecycle-state.test.ts` | `db/account-state.ts` (29) |
| `tests/database/auth-runtime.test.ts` | `db/account-state.ts` (29); `db/registration-settings.ts` (12) |
| `tests/database/auth-whole-lifecycle.test.ts` | `db/owner-account-lifecycle.ts` (59) |
| `tests/database/authorization-snapshot.test.ts` | `db/authorization-repository.ts` (12) |
| `tests/database/forum-profiles.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/registration-settings.test.ts` | `db/account-state.ts` (29); `db/registration-settings.ts` (12) |
| `tests/database/sa04-authorization-l-admission.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12) |
| `tests/database/sa04-authorization-l-races.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/user-measures.ts` (225); `db/user-privacy.ts` (9) |
| `tests/database/sa04-forum-profile-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/user-measure-policy.ts` (8) |
| `tests/database/sa04-session-atomic.test.ts` | `db/account-state.ts` (29) |
| `tests/database/sa04-settings-opq.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-user-locale.ts` (3); `db/registration-settings.ts` (12); `db/user-privacy.ts` (9) |
| `tests/database/translation-generation-authorization.test.ts` | `db/authorization-repository.ts` (12) |

### sever: 24

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/complaints/appeal-feedback.test.tsx` | `app/complaints/appeal-review-view.tsx` (3); `app/routes/complaint-appeal-review.tsx` (2); `db/account-state.ts` (29); `db/hyperdrive-complaints.ts` (3) |
| `app/complaints/complaint-timezone-hydration.test.tsx` | `app/forum/views.tsx` (44) |
| `app/routes/attention-admin-forum.test.ts` | `app/routes/attention.tsx` (8) |
| `app/routes/attention-appeals.test.ts` | `app/routes/attention.tsx` (8) |
| `app/routes/attention-history.test.ts` | `app/routes/attention.tsx` (8) |
| `app/routes/attention-security.test.ts` | `app/routes/attention.tsx` (8) |
| `app/routes/complaint-admin-restrictions.test.ts` | `app/routes/complaint-appeal-context.ts` (2); `app/routes/complaint-review-context.ts` (2) |
| `app/routes/complaint-appeal-review.test.ts` | `app/localization/request-context.ts` (3); `app/routes/complaint-appeal-review.tsx` (2) |
| `app/routes/complaint-submit.test.ts` | `app/routes/complaint-submit.ts` (8); `db/authorization-service.ts` (53); `db/hyperdrive-complaints.ts` (3); `db/user-measure-policy.ts` (8) |
| `app/routes/user-measures.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-user-measures.ts` (3); `db/user-measures.ts` (225) |
| `db/hyperdrive-user-measures.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-user-measures.ts` (3); `db/user-measures.ts` (225) |
| `db/user-measures.test.ts` | `db/user-measures.ts` (225) |
| `tests/database/complaints-foundation.test.ts` | `app/routes/complaint-submit.ts` (8); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/complaints-repository.ts` (2); `db/complaints-service.ts` (9); `db/forum-repository.ts` (9); `db/hyperdrive-complaints.ts` (3) |
| `tests/database/forum-help-attention.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/sa04-complaints-n1.test.ts` | `db/account-state.ts` (29); `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9) |
| `tests/database/sa04-complaints-n2.test.ts` | `db/account-state.ts` (29); `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9) |
| `tests/database/sa04-complaints-n3.test.ts` | `db/account-state.ts` (29); `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-help-moderation-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-help-signal-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-user-measures-m1.test.ts` | `db/account-state.ts` (29); `db/user-measures.ts` (225) |
| `tests/database/user-measure-authority.test.ts` | `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/user-measures.ts` (225) |
| `tests/database/user-measure-forum-enforcement.test.ts` | `app/admin/forum.server.ts` (4); `app/forum/actions.server.ts` (17); `app/localization/content-generation-action.server.ts` (8); `app/localization/request-context.ts` (3); `app/routes/attachment-upload.ts` (14); `app/routes/complaint-submit.ts` (8); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/complaints-repository.ts` (2); `db/complaints-service.ts` (9); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/hyperdrive-complaints.ts` (3); `db/hyperdrive-forum.ts` (8); `db/user-measure-policy.ts` (8); `db/user-measures.ts` (225) |
| `tests/database/user-measure-reader.test.ts` | `db/authorization-repository.ts` (12); `db/user-measures.ts` (225) |
| `tests/database/user-measures-transitions.test.ts` | `db/user-measures.ts` (225) |

### takt: 51

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/admin/structure-recovery.test.tsx` | `app/admin/structure-actions.server.ts` (13) |
| `app/admin/visibility-conflict.test.tsx` | `app/admin/visibility-hide-form.tsx` (2) |
| `app/admin/visibility-denial.test.tsx` | `app/forum/actions.server.ts` (17); `db/forum-repository.ts` (9) |
| `app/admin/visibility-hide-form.test.tsx` | `app/admin/visibility-hide-form.tsx` (2); `db/forum-repository.ts` (9) |
| `app/admin/visibility-late-response.test.tsx` | `app/routes/topic.tsx` (4); `db/forum-repository.ts` (9) |
| `app/admin/visibility-pending.test.tsx` | `app/admin/visibility-hide-form.tsx` (2) |
| `app/admin/visibility-restore-revalidation.test.tsx` | `app/routes/topic.tsx` (4) |
| `app/admin/visibility-unconfirmed.test.tsx` | `app/admin/visibility-hide-form.tsx` (2) |
| `app/authorization/admin-view.test.tsx` | `db/authorization-repository.ts` (12) |
| `app/forum/message-admin-action.test.ts` | `app/forum/actions.server.ts` (17); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `app/forum/topic-move-action.test.ts` | `app/forum/actions.server.ts` (17); `app/forum/topic-move.server.ts` (10); `db/account-state.ts` (29); `db/authorization-service.ts` (53); `db/forum-structure.ts` (31); `db/hyperdrive-topic-move.ts` (3); `db/user-measure-policy.ts` (8) |
| `app/forum/topic-move-control.test.tsx` | `db/forum-repository.ts` (9) |
| `app/forum/visibility-actions.test.ts` | `app/forum/actions.server.ts` (17); `db/account-state.ts` (29); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8); `db/user-measure-policy.ts` (8) |
| `app/profile/lifecycle-control.test.tsx` | `db/owner-user-profile.ts` (55) |
| `app/routes/admin-forum-content.test.ts` | `db/authorization-service.ts` (53) |
| `app/routes/admin-forum-create.test.ts` | `app/admin/structure-actions.server.ts` (13); `db/authorization-service.ts` (53); `db/forum-structure.ts` (31); `db/hyperdrive-forum-structure-writer.ts` (3) |
| `app/routes/admin-forum-inspect.test.ts` | `db/authorization-service.ts` (53) |
| `app/routes/admin-forum.test.ts` | `app/admin/forum.server.ts` (4); `db/authorization-service.ts` (53); `db/forum-structure.ts` (31); `db/hyperdrive-admin-forum.ts` (3) |
| `app/routes/admin-history.test.tsx` | `app/routes/admin-history.tsx` (2); `app/routes/admin.tsx` (4); `db/authorization-service.ts` (53); `db/hyperdrive-admin-history.ts` (3); `db/hyperdrive-forum.ts` (8) |
| `app/routes/admin-structure-actions.test.ts` | `app/admin/structure-actions.server.ts` (13); `db/authorization-service.ts` (53); `db/forum-structure.ts` (31); `db/hyperdrive-forum-structure-writer.ts` (3) |
| `app/routes/admin-structure.test.ts` | `app/admin/structure.server.ts` (9); `db/account-state.ts` (29); `db/authorization-service.ts` (53); `db/forum-structure.ts` (31); `db/hyperdrive-forum-structure-reader.ts` (3) |
| `app/routes/admin-topic.test.ts` | `app/localization/request-context.ts` (3); `app/routes/admin-topic.tsx` (4); `db/authorization-service.ts` (53); `db/hyperdrive-forum.ts` (8) |
| `app/routes/admin-users-access.test.ts` | `app/admin/users.server.ts` (2); `app/routes/admin-history.tsx` (2); `app/routes/admin-user.tsx` (5); `app/routes/authorization-admin.tsx` (11) |
| `app/routes/admin-users.test.ts` | `app/admin/users.server.ts` (2); `app/routes/admin-user.tsx` (5); `db/authorization-service.ts` (53); `db/hyperdrive-admin-users.ts` (3); `db/hyperdrive-forum.ts` (8) |
| `app/routes/admin.test.tsx` | `app/routes/admin.tsx` (4); `db/authorization-service.ts` (53); `db/hyperdrive-forum.ts` (8) |
| `app/routes/topic-move-editor-revalidation.test.tsx` | `app/routes/topic.tsx` (4); `db/forum-repository.ts` (9) |
| `app/routes/topic-visibility-post-revalidation.test.tsx` | `app/routes/topic.tsx` (4); `db/forum-repository.ts` (9) |
| `app/routes/topic-visibility-redirect.test.tsx` | `app/admin/visibility-hide-form.tsx` (2); `app/routes/topic.tsx` (4) |
| `db/forum-structure.test.ts` | `db/forum-structure.ts` (31) |
| `db/structure-browse.test.ts` | `db/forum-structure.ts` (31); `db/structure-browse.ts` (2) |
| `tests/database/admin-forum.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/admin-history.test.ts` | `db/authorization-repository.ts` (12) |
| `tests/database/admin-overview.test.ts` | `app/admin/access.server.ts` (2); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9) |
| `tests/database/forum-admin-history.test.ts` | `app/forum/actions.server.ts` (17); `db/authorization-repository.ts` (12); `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/hyperdrive-forum.ts` (8) |
| `tests/database/forum-notification-actor-lifecycle.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/forum-post-history-lifecycle.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/forum-structure-commands.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/forum-structure.ts` (31); `db/user-measure-policy.ts` (8) |
| `tests/database/forum-structure-foundation.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/forum-structure-read.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/forum-structure.ts` (31); `db/user-measure-policy.ts` (8) |
| `tests/database/moderation-visibility-commands.test.ts` | `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/user-measure-policy.ts` (8) |
| `tests/database/private-visibility-queue.test.ts` | `db/authorization-service.ts` (53) |
| `tests/database/sa04-forum-duplicate-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-edit-lifecycle.test.ts` | `db/account-state.ts` (29); `db/complaints-repository.ts` (2); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-notification-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-publication-lifecycle.test.ts` | `app/forum/mutations.server.ts` (12); `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `tests/database/sa04-forum-readstate-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-revision-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-solution-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/sa04-forum-topic-state-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/topic-move.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/forum-structure.ts` (31); `db/owner-user-history.ts` (8); `db/user-measure-policy.ts` (8) |
| `tests/database/visibility-accepted-execution.test.ts` | `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/user-measure-policy.ts` (8) |

### klen: 36

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `app/forum/content-generation-navigation.test.tsx` | `app/forum/content-generation-controls.tsx` (18) |
| `app/localization/content-generation-action.server.test.ts` | `app/localization/content-generation-action.server.ts` (8); `db/account-state.ts` (29) |
| `app/routes/locale-boundary.test.ts` | `app/admin/access.server.ts` (2); `app/localization/request-context.ts` (3); `app/routes/admin.tsx` (4); `app/routes/locale-boundary.tsx` (4); `app/routes/settings-administrator.tsx` (2); `db/authorization-service.ts` (53) |
| `app/routes/locale-negotiation.test.ts` | `app/localization/request-context.ts` (3) |
| `app/routes/owner-deactivate.test.ts` | `app/routes/owner-deactivate.ts` (10); `db/account-state.ts` (29); `db/hyperdrive-owner-account-lifecycle.ts` (8); `db/owner-account-lifecycle.ts` (59) |
| `app/routes/super-admin-background.test.ts` | `app/routes/super-admin-background.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-data.test.ts` | `app/routes/super-admin-data.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-files.test.ts` | `app/routes/super-admin-files.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-history-view.test.tsx` | `app/routes/super-admin-events.tsx` (2); `app/routes/super-admin-monitor-history.tsx` (2) |
| `app/routes/super-admin-integrations.test.ts` | `app/routes/super-admin-integrations.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-localization.test.ts` | `app/routes/super-admin-localization.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-native.test.ts` | `app/routes/super-admin-events.tsx` (2); `app/routes/super-admin-monitor-history.tsx` (2); `app/super-admin/native-loader.server.ts` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-sa02.test.ts` | `app/routes/super-admin-events.tsx` (2); `app/routes/super-admin-monitor-history.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `app/routes/super-admin-system.test.tsx` | `app/routes/super-admin-system.tsx` (2) |
| `app/routes/super-admin.test.ts` | `app/routes/super-admin-events.tsx` (2); `app/routes/super-admin-monitor-history.tsx` (2); `app/routes/super-admin-system.tsx` (2); `app/routes/super-admin.tsx` (2); `db/hyperdrive-owner-system.ts` (3) |
| `db/hyperdrive-owner-account-lifecycle.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-owner-account-lifecycle.ts` (8); `db/owner-account-lifecycle.ts` (59) |
| `db/hyperdrive-owner-localization.test.ts` | `db/hyperdrive-owner-system.ts` (3) |
| `db/hyperdrive-user-privacy.test.ts` | `db/hyperdrive-user-privacy.ts` (8) |
| `tests/database/forum-online-privacy.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/user-privacy.ts` (9) |
| `tests/database/localization-l8-corrections.test.ts` | `db/forum-repository.ts` (9); `db/forum-service.ts` (134) |
| `tests/database/owner-auth-facts.test.ts` | `db/owner-user-history.ts` (8) |
| `tests/database/owner-authorization.test.ts` | `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53) |
| `tests/database/owner-user-history.test.ts` | `db/owner-user-history.ts` (8) |
| `tests/database/owner-user-profile.test.ts` | `db/owner-user-profile.ts` (55) |
| `tests/database/sa04-content-generation-r.test.ts` | `db/account-state.ts` (29); `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9) |
| `tests/database/sa05-owner-account-lifecycle.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/hyperdrive-owner-account-lifecycle.ts` (8); `db/hyperdrive-user-locale.ts` (3); `db/owner-account-lifecycle.ts` (59); `db/user-privacy.ts` (9) |
| `tests/database/sa05-owner-deactivation-route.test.ts` | `app/routes/owner-deactivate.ts` (10); `db/hyperdrive-owner-account-lifecycle.ts` (8); `db/owner-account-lifecycle.ts` (59) |
| `tests/database/sa05-owner-read-projections.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/owner-account-lifecycle.ts` (59); `db/owner-user-history.ts` (8); `db/owner-user-profile.ts` (55) |
| `tests/database/sa06-native-monitoring.test.ts` | `db/complaints-repository.ts` (2); `db/forum-repository.ts` (9); `db/owner-user-history.ts` (8); `db/user-measure-policy.ts` (8); `db/user-measures.ts` (225) |
| `tests/database/sa07-data-monitoring.test.ts` | `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/hyperdrive-owner-system.ts` (3); `db/owner-account-lifecycle.ts` (59) |
| `tests/database/sa07-file-monitoring.test.ts` | `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/owner-user-history.ts` (8) |
| `tests/database/sa07-integration-monitoring.test.ts` | `db/owner-user-history.ts` (8) |
| `tests/database/sa07-localization-monitoring.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/sa07-task-monitoring.test.ts` | `db/forum-repository.ts` (9); `db/owner-account-lifecycle.ts` (59); `db/owner-user-history.ts` (8) |
| `tests/database/source-locale-correction.test.ts` | `app/forum/actions.server.ts` (17); `app/forum/mutations.server.ts` (12); `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/hyperdrive-forum.ts` (8) |
| `tests/database/user-locale.test.ts` | `db/account-state.ts` (29); `db/hyperdrive-user-locale.ts` (3) |

### iskra: 18

| Exact test | Relative import resolved to changed source (changed +/- lines) |
|---|---|
| `db/forum-service.test.ts` | `db/forum-service.ts` (134) |
| `db/hyperdrive-forum.test.ts` | `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `tests/database/content-topic-title-execution.test.ts` | `db/forum-repository.ts` (9) |
| `tests/database/forum-markdown-publication.test.ts` | `app/forum/actions.server.ts` (17); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `tests/database/forum-online-presence.test.ts` | `db/forum-repository.ts` (9); `db/user-privacy.ts` (9) |
| `tests/database/migrations.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/hyperdrive-forum.ts` (8) |
| `tests/database/personal-filters-concurrency.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9) |
| `tests/database/personal-filters.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/forum-service.ts` (134) |
| `tests/database/sa05-writer-closure.test.ts` | `db/account-state.ts` (29); `db/authorization-repository.ts` (12); `db/complaints-repository.ts` (2); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/hyperdrive-user-locale.ts` (3); `db/owner-account-lifecycle.ts` (59); `db/registration-settings.ts` (12); `db/user-measures.ts` (225); `db/user-privacy.ts` (9) |
| `tests/database/sa06-history-plans.test.ts` | `db/owner-user-history.ts` (8) |
| `tests/database/sa08-overview.test.ts` | `db/forum-repository.ts` (9); `db/owner-overview-monitoring.ts` (21) |
| `tests/database/stage4-core-e2e.test.ts` | `app/forum/actions.server.ts` (17); `db/authorization-repository.ts` (12); `db/authorization-service.ts` (53); `db/forum-repository.ts` (9); `db/hyperdrive-forum.ts` (8) |
| `tests/database/topic-bookmarks.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9) |
| `tests/database/topic-closure-races.test.ts` | `db/forum-repository.ts` (9); `db/forum-service.ts` (134) |
| `tests/database/topic-closure.test.ts` | `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9); `db/forum-service.ts` (134) |
| `tests/database/topic-title-edit.test.ts` | `db/account-state.ts` (29); `db/forum-repository.ts` (9); `db/forum-service.ts` (134); `db/user-measure-policy.ts` (8) |
| `tests/database/topic-watch.test.ts` | `db/account-state.ts` (29); `db/forum-attachments.ts` (16); `db/forum-repository.ts` (9) |
| `workers/app.test.ts` | `app/routes/owner-deactivate.ts` (10); `db/hyperdrive-owner-account-lifecycle.ts` (8) |
