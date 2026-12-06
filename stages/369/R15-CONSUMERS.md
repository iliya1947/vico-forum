Этот файл фиксирует fresh reverse-consumer graph по #373, без выводов об исполнении.

# R15 reverse dependencies — initial source map

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. 508 candidate source files outside preview/tests/docs; 416 production/application/build/config export-bearing nodes with resolved local references. Among exact changes 142 present source seams (excluding preview/test), 555 direct reverse path edges. Scan reads only frozen source, resolves named relative imports/reexports/dynamic literal imports and common extensions; type-only edges still included, no syntax alias, CSS/generated import tree claim. Detected 0 direct production to preview-relative edges in that graph. Independently verify Config/SSR/Worker reachability and dynamic/browser references, transitive edges, CSS/accessibility filters in six scope reports. A zero-edge list is not itself proof of SSR/behavior parity.

| Changed production seam | Number and descendants directly importing in static census |
|---|---|
| `app/admin/access.server.ts` | 8: `app/admin/forum.server.ts`, `app/admin/users.server.ts`, `app/routes/admin-forum-content.tsx`, `app/routes/admin-forum-hidden-attachment.ts`, `app/routes/admin-forum-inspect.ts`, `app/routes/admin-history.tsx`, `app/routes/admin.tsx`, `app/routes/under-development.tsx` |
| `app/admin/forum.server.ts` | 13: `app/admin/structure-actions.server.ts`, `app/admin/structure-inline.server.ts`, `app/admin/structure.server.ts`, `app/admin/users.server.ts`, `app/routes/admin-category.tsx`, `app/routes/admin-forum-destinations.ts`, `app/routes/admin-forum-hidden-attachment.ts`, `app/routes/admin-forum-inspect.ts`, `app/routes/admin-forum.tsx`, `app/routes/admin-section.tsx`, `app/routes/admin-topic-move.ts`, `app/routes/admin-topic.tsx`, `workers/app.ts` |
| `app/admin/structure-actions.server.ts` | 6: `app/admin/forum.tsx`, `app/admin/structure-forms.tsx`, `app/routes/admin-category.tsx`, `app/routes/admin-forum.tsx`, `app/routes/admin-section.tsx`, `workers/app.ts` |
| `app/admin/structure.server.ts` | 3: `app/routes/admin-forum-destinations.ts`, `app/routes/admin-topic-move.ts`, `workers/app.ts` |
| `app/admin/topic.tsx` | 1: `app/routes/admin-topic.tsx` |
| `app/admin/users.server.ts` | 4: `app/routes/admin-user.tsx`, `app/routes/admin-users.tsx`, `app/routes/under-development.tsx`, `workers/app.ts` |
| `app/admin/visibility-hide-form.tsx` | 2: `app/admin/message-quick-actions.tsx`, `app/admin/quick-actions.tsx` |
| `app/auth/account-security-view.tsx` | 1: `app/routes/settings-account.tsx` |
| `app/auth/auth-client.ts` | 5: `app/auth/auth-controls.tsx`, `app/auth/credential-view.tsx`, `app/auth/google-account-link.tsx`, `app/routes/resend-verification.tsx`, `app/routes/verify-email.tsx` |
| `app/auth/credential-creation-view.tsx` | 1: `app/routes/settings-account.tsx` |
| `app/auth/credential-recovery-client.ts` | 6: `app/auth/account-security-view.tsx`, `app/auth/credential-creation-view.tsx`, `app/forum/ui.tsx`, `app/routes/forgot-password.tsx`, `app/routes/reset-password.tsx`, `app/routes/settings-account.tsx` |
| `app/auth/provider-navigation.ts` | 1: `app/auth/auth-client.ts` |
| `app/browser-address.ts` | 8: `app/admin/topic.tsx`, `app/auth/account-security-view.tsx`, `app/auth/credential-creation-view.tsx`, `app/auth/credential-recovery-client.ts`, `app/forum/markdown.tsx`, `app/forum/views.tsx`, `app/routes/reset-password.tsx`, `app/routes/verify-email.tsx` |
| `app/complaints/appeal-review-view.tsx` | 2: `app/forum/views.tsx`, `app/routes/complaint-appeal-review.tsx` |
| `app/complaints/queue-presentation.server.ts` | 2: `app/routes/attention.tsx`, `app/routes/complaint-triage.tsx` |
| `app/complaints/queue.server.ts` | 12: `app/complaints/appeal.server.ts`, `app/routes/complaint-activity.ts`, `app/routes/complaint-appeal-context.ts`, `app/routes/complaint-appeal-evidence.ts`, `app/routes/complaint-appeal-review.tsx`, `app/routes/complaint-history.tsx`, `app/routes/complaint-priority-settings.tsx`, `app/routes/complaint-result.tsx`, `app/routes/complaint-review-context.ts`, `app/routes/complaint-review-evidence.ts`, `app/routes/complaint-review.tsx`, `app/routes/complaint-triage.tsx` |
| `app/complaints/review-view.tsx` | 1: `app/routes/complaint-review.tsx` |
| `app/forum/actions.server.ts` | 3: `app/routes/category.tsx`, `app/routes/section.tsx`, `app/routes/topic.tsx` |
| `app/forum/attachment-presentation.tsx` | 3: `app/admin/topic.tsx`, `app/forum/editor-attachments.tsx`, `app/forum/views.tsx` |
| `app/forum/attachment-url.tsx` | 6: `app/admin/topic.tsx`, `app/forum/attachment-presentation.tsx`, `app/forum/editor-attachments.tsx`, `app/forum/markdown-editor.tsx`, `app/forum/markdown.tsx`, `app/forum/views.tsx` |
| `app/forum/content-generation-controls.tsx` | 1: `app/forum/views.tsx` |
| `app/forum/editor-attachments.tsx` | 1: `app/forum/markdown-editor.tsx` |
| `app/forum/editor-permission.server.ts` | 1: `app/routes/attachment-upload.ts` |
| `app/forum/markdown-editor.tsx` | 1: `app/forum/views.tsx` |
| `app/forum/markdown.tsx` | 5: `app/admin/topic.tsx`, `app/forum/content-translation-view.tsx`, `app/forum/markdown-editor.tsx`, `app/forum/views.tsx`, `app/forum/visual-markdown-editor.tsx` |
| `app/forum/mutations.server.ts` | 32: `app/admin/message-quick-actions.tsx`, `app/admin/structure-actions.server.ts`, `app/complaints/appeal.server.ts`, `app/complaints/queue.server.ts`, `app/forum/actions.server.ts`, `app/forum/bookmarks-view.tsx`, `app/forum/editor-action.ts`, `app/forum/filters-view.tsx`, `app/forum/personal-filter-control.tsx`, `app/forum/topic-bookmark-control.tsx`, `app/forum/topic-move.server.ts`, `app/forum/topic-title-editor.tsx`, `app/forum/topic-watch-control.tsx`, `app/forum/views.tsx`, `app/forum/visibility-actions.server.ts`, `app/measures/routes.server.ts`, `app/routes/attachment-upload.ts`, `app/routes/attention.tsx`, `app/routes/authorization-admin.tsx`, `app/routes/category.tsx`, `app/routes/complaint-review.tsx`, `app/routes/complaint-submit.ts`, `app/routes/notifications.tsx`, `app/routes/owner-deactivate.ts`, `app/routes/presence.ts`, `app/routes/profile.tsx`, `app/routes/section.tsx`, `app/routes/settings-account.tsx`, `app/routes/settings-forum.tsx`, `app/routes/settings-privacy.tsx`, `app/routes/settings-user.tsx`, `app/routes/topic.tsx` |
| `app/forum/read-availability.server.ts` | 10: `app/routes/category.tsx`, `app/routes/home.tsx`, `app/routes/popular.tsx`, `app/routes/post-edit.ts`, `app/routes/search.tsx`, `app/routes/section.tsx`, `app/routes/tag.tsx`, `app/routes/tags.tsx`, `app/routes/topic.tsx`, `app/routes/unanswered.tsx` |
| `app/forum/resource-download-link.tsx` | 2: `app/complaints/appeal-review-view.tsx`, `app/complaints/review-view.tsx` |
| `app/forum/topic-move.server.ts` | 3: `app/forum/actions.server.ts`, `app/forum/topic-move-control.tsx`, `workers/app.ts` |
| `app/forum/views.tsx` | 12: `app/routes/attention.tsx`, `app/routes/category.tsx`, `app/routes/home.tsx`, `app/routes/notifications.tsx`, `app/routes/popular.tsx`, `app/routes/search.tsx`, `app/routes/section.tsx`, `app/routes/tag.tsx`, `app/routes/tags.tsx`, `app/routes/topic.tsx`, `app/routes/unanswered.tsx`, `app/routes/unread.tsx` |
| `app/forum/visibility-actions.server.ts` | 3: `app/admin/visibility-hide-form.tsx`, `app/admin/visibility-restore-form.tsx`, `app/forum/actions.server.ts` |
| `app/localization/content-generation-action.server.ts` | 3: `app/forum/actions.server.ts`, `app/localization/request-context.ts`, `db/hyperdrive-content-generation-admission.ts` |
| `app/localization/content-generation-error.ts` | 3: `app/forum/actions.server.ts`, `app/localization/content-generation-action.server.ts`, `app/localization/request-context.ts` |
| `app/localization/request-context.ts` | 18: `app/complaints/queue-presentation.server.ts`, `app/forum/actions.server.ts`, `app/localization/content-generation-action.server.ts`, `app/routes/admin-topic.tsx`, `app/routes/attention.tsx`, `app/routes/complaint-appeal-context.ts`, `app/routes/complaint-appeal-review.tsx`, `app/routes/complaint-review-context.ts`, `app/routes/complaint-review.tsx`, `app/routes/locale-boundary.tsx`, `app/routes/locale-negotiation.ts`, `app/routes/search.tsx`, `app/routes/settings-user.tsx`, `app/routes/topic.tsx`, `app/routes/unanswered.tsx`, `db/hyperdrive-content-generation-admission.ts`, `workers/app.ts`, `workers/auth-mail.ts` |
| `app/measures/presentation.server.ts` | 4: `app/routes/category.tsx`, `app/routes/profile.tsx`, `app/routes/section.tsx`, `app/routes/topic.tsx` |
| `app/measures/routes.server.ts` | 5: `app/measures/views.tsx`, `app/routes/account-measure.tsx`, `app/routes/account-measures.tsx`, `app/routes/admin-measure.tsx`, `app/routes/admin-measures.tsx` |
| `app/profile/sections.server.ts` | 1: `app/routes/profile.tsx` |
| `app/root-document.ts` | 1: `app/root.tsx` |
| `app/root.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/admin-forum-hidden-attachment.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/admin-history.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/admin-topic.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/admin-user.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/admin.tsx` | 12: `app/routes/admin-category.tsx`, `app/routes/admin-forum-content.tsx`, `app/routes/admin-forum-inspect.ts`, `app/routes/admin-forum.tsx`, `app/routes/admin-history.tsx`, `app/routes/admin-measure.tsx`, `app/routes/admin-measures.tsx`, `app/routes/admin-section.tsx`, `app/routes/admin-topic.tsx`, `app/routes/admin-user.tsx`, `app/routes/admin-users.tsx`, `app/routes/authorization-admin.tsx` |
| `app/routes/attachment-download.ts` | 1: `app/routes/admin-forum-hidden-attachment.ts` |
| `app/routes/attachment-upload.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/attention.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/authorization-admin.tsx` | 1: `app/routes/settings-forum.tsx` |
| `app/routes/bookmarks.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/category.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/complaint-appeal-context.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/complaint-appeal-review.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/complaint-review-context.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/complaint-review.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/complaint-submit.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/credential-sign-up.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/filters.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/home.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/locale-boundary.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/mentions.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/notifications.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/owner-deactivate.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/post-edit.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/presence.ts` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/profile.tsx` | 1: `app/forum/profile-view.tsx` |
| `app/routes/reset-password.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/section.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/settings-administrator.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/settings-forum.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/settings-privacy.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/settings-user.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-background.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-data.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-events.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-files.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-integrations.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-localization.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-monitor-history.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin-system.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/super-admin.tsx` | 16: `app/routes/super-admin-accounts.tsx`, `app/routes/super-admin-administration.tsx`, `app/routes/super-admin-background.tsx`, `app/routes/super-admin-data.tsx`, `app/routes/super-admin-events.tsx`, `app/routes/super-admin-files.tsx`, `app/routes/super-admin-forum.tsx`, `app/routes/super-admin-infrastructure.tsx`, `app/routes/super-admin-integrations.tsx`, `app/routes/super-admin-localization.tsx`, `app/routes/super-admin-moderation.tsx`, `app/routes/super-admin-monitor-history.tsx`, `app/routes/super-admin-monitoring.tsx`, `app/routes/super-admin-notifications.tsx`, `app/routes/super-admin-security.tsx`, `app/routes/super-admin-system.tsx` |
| `app/routes/topic.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/unread.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/routes/verify-email.tsx` | 0 (entry/CSS/generated or no direct consumer) |
| `app/super-admin/current-loader.server.ts` | 2: `app/routes/super-admin-accounts.tsx`, `app/routes/super-admin-security.tsx` |
| `app/super-admin/native-loader.server.ts` | 4: `app/routes/super-admin-administration.tsx`, `app/routes/super-admin-forum.tsx`, `app/routes/super-admin-moderation.tsx`, `app/routes/super-admin-notifications.tsx` |
| `db/account-state-errors.ts` | 19: `app/admin/structure-actions.server.ts`, `app/admin/structure.server.ts`, `app/complaints/queue.server.ts`, `app/forum/actions.server.ts`, `app/forum/mutations.server.ts`, `app/forum/topic-move.server.ts`, `app/forum/visibility-actions.server.ts`, `app/measures/routes.server.ts`, `app/routes/attachment-download.ts`, `app/routes/attachment-upload.ts`, `app/routes/authorization-admin.tsx`, `app/routes/complaint-submit.ts`, `app/routes/owner-deactivate.ts`, `app/routes/presence.ts`, `app/routes/profile.tsx`, `app/routes/settings-forum.tsx`, `app/routes/settings-privacy.tsx`, `app/routes/settings-user.tsx`, `db/account-state.ts` |
| `db/account-state.ts` | 34: `app/auth/account-security-endpoints.server.ts`, `app/auth/auth.server.ts`, `app/auth/credential-auth-endpoints.server.ts`, `app/auth/credential-lifecycle-endpoints.server.ts`, `app/auth/credential-lifecycle.server.ts`, `app/auth/email-verification.server.ts`, `app/auth/lifecycle-state.server.ts`, `app/auth/session-write-guard.ts`, `app/localization/content-generation-action.server.ts`, `db/admin-users.ts`, `db/authorization-repository.ts`, `db/complaints-repository.ts`, `db/content-post-body-task-store.ts`, `db/content-topic-title-task-store.ts`, `db/forum-attachments.ts`, `db/forum-repository.ts`, `db/forum-structure-reader.ts`, `db/forum-structure.ts`, `db/hyperdrive-authorization.ts`, `db/hyperdrive-complaints.ts`, `db/hyperdrive-content-generation-admission.ts`, `db/hyperdrive-forum-attachments.ts`, `db/hyperdrive-owner-account-lifecycle.ts`, `db/hyperdrive-registration-settings.ts`, `db/hyperdrive-user-locale.ts`, `db/hyperdrive-user-measures.ts`, `db/hyperdrive-user-privacy.ts`, `db/owner-account-lifecycle.ts`, `db/owner-user-profile.ts`, `db/public-identity.ts`, `db/registration-settings.ts`, `db/topic-move.ts`, `db/user-measures.ts`, `db/user-privacy.ts` |
| `db/admin-forum-error.ts` | 2: `app/admin/forum.server.ts`, `db/hyperdrive-admin-forum.ts` |
| `db/admin-history-error.ts` | 3: `app/routes/admin-history.tsx`, `app/routes/admin.tsx`, `db/hyperdrive-admin-history.ts` |
| `db/admin-users-error.ts` | 2: `app/admin/users.server.ts`, `db/hyperdrive-admin-users.ts` |
| `db/attachment-draft-generation.ts` | 3: `db/forum-attachment-cleanup.ts`, `db/forum-attachments.ts`, `db/forum-repository.ts` |
| `db/authorization-error.ts` | 22: `app/admin/access.server.ts`, `app/admin/structure-actions.server.ts`, `app/admin/structure.server.ts`, `app/complaints/queue.server.ts`, `app/forum/editor-permission.server.ts`, `app/forum/mutations.server.ts`, `app/forum/read-availability.server.ts`, `app/forum/topic-move.server.ts`, `app/forum/visibility-actions.server.ts`, `app/measures/routes.server.ts`, `app/profile/sections.server.ts`, `app/routes/admin-topic.tsx`, `app/routes/attention.tsx`, `app/routes/authorization-admin.tsx`, `app/routes/category.tsx`, `app/routes/complaint-submit.ts`, `app/routes/locale-boundary.tsx`, `app/routes/section.tsx`, `app/routes/settings-administrator.tsx`, `app/routes/topic.tsx`, `db/authorization-repository.ts`, `db/authorization-service.ts` |
| `db/authorization-repository.ts` | 10: `app/authorization/admin-view.tsx`, `app/authorization/user-controls.tsx`, `app/profile/authorization-view.tsx`, `app/profile/sections.ts`, `db/authorization-service.ts`, `db/forum-structure-reader.ts`, `db/hyperdrive-authorization.ts`, `db/topic-move.ts`, `db/user-measure-read.ts`, `db/user-measures.ts` |
| `db/authorization-service.ts` | 16: `app/authorization/request-context.ts`, `db/complaints-service.ts`, `db/forum-structure-reader.ts`, `db/forum-structure.ts`, `db/hyperdrive-authorization.ts`, `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts`, `db/hyperdrive-forum-structure-reader.ts`, `db/hyperdrive-forum-structure-writer.ts`, `db/hyperdrive-private-visibility-queue.ts`, `db/hyperdrive-topic-move.ts`, `db/private-visibility-queue.ts`, `db/topic-move.ts`, `db/user-measure-admin-forum.ts` |
| `db/complaint-storage-error.ts` | 9: `app/complaints/queue-presentation.server.ts`, `app/complaints/queue.server.ts`, `app/routes/attention.tsx`, `app/routes/complaint-appeal-context.ts`, `app/routes/complaint-appeal-review.tsx`, `app/routes/complaint-review-context.ts`, `app/routes/complaint-review.tsx`, `app/routes/complaint-submit.ts`, `db/hyperdrive-complaints.ts` |
| `db/complaints-repository.ts` | 6: `app/complaints/request-context.ts`, `db/complaints-service.ts`, `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts` |
| `db/complaints-service.ts` | 4: `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts` |
| `db/forum-attachment-errors.ts` | 6: `app/routes/attachment-download.ts`, `app/routes/attachment-upload.ts`, `app/routes/attention.tsx`, `db/attachment-draft-generation.ts`, `db/forum-attachments.ts`, `db/hyperdrive-forum-attachments.ts` |
| `db/forum-attachment-id.ts` | 5: `app/forum/actions.server.ts`, `app/routes/admin-forum-hidden-attachment.ts`, `app/routes/attachment-download.ts`, `app/routes/attachment-upload.ts`, `db/forum-attachments.ts` |
| `db/forum-attachments.ts` | 4: `app/routes/attachment-download.ts`, `app/routes/attachment-upload.ts`, `db/hyperdrive-forum-attachments.ts`, `db/private-visibility-queue.ts` |
| `db/forum-errors.ts` | 5: `app/forum/actions.server.ts`, `app/forum/mutations.server.ts`, `app/routes/profile.tsx`, `db/forum-repository.ts`, `db/forum-service.ts` |
| `db/forum-repository.ts` | 15: `app/admin/overview.tsx`, `app/admin/quick-actions.tsx`, `app/admin/topic-model.ts`, `app/forum/actions.server.ts`, `app/forum/mutations.server.ts`, `app/forum/request-context.ts`, `app/forum/views.tsx`, `app/routes/attention.tsx`, `app/routes/bookmarks.tsx`, `app/routes/category.tsx`, `app/routes/filters.tsx`, `app/routes/section.tsx`, `app/routes/topic.tsx`, `db/forum-service.ts`, `db/hyperdrive-forum.ts` |
| `db/forum-service.ts` | 1: `db/hyperdrive-forum.ts` |
| `db/forum-storage-error.ts` | 20: `app/forum/actions.server.ts`, `app/forum/editor-permission.server.ts`, `app/forum/mutations.server.ts`, `app/forum/read-availability.server.ts`, `app/routes/admin-topic.tsx`, `app/routes/admin-user.tsx`, `app/routes/admin.tsx`, `app/routes/attention.tsx`, `app/routes/bookmarks.tsx`, `app/routes/filters.tsx`, `app/routes/home.tsx`, `app/routes/locale-boundary.tsx`, `app/routes/mentions.ts`, `app/routes/notifications.tsx`, `app/routes/presence.ts`, `app/routes/profile.tsx`, `app/routes/section.tsx`, `app/routes/topic.tsx`, `app/routes/unread.tsx`, `db/hyperdrive-forum.ts` |
| `db/forum-structure-contract.ts` | 8: `app/admin/forum.server.ts`, `app/admin/structure-actions.server.ts`, `app/admin/structure.server.ts`, `app/forum/topic-move.server.ts`, `db/forum-structure.ts`, `db/hyperdrive-forum-structure-reader.ts`, `db/hyperdrive-forum-structure-writer.ts`, `db/structure-browse.ts` |
| `db/forum-structure.ts` | 5: `app/admin/structure-actions.server.ts`, `db/admin-forum.ts`, `db/forum-structure-reader.ts`, `db/hyperdrive-forum-structure-writer.ts`, `db/topic-move.ts` |
| `db/hyperdrive-admin-forum.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-admin-history.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-admin-users.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-complaints.ts` | 4: `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `workers/app.ts` |
| `db/hyperdrive-forum-attachments.ts` | 2: `app/forum/attachment-request-context.ts`, `workers/app.ts` |
| `db/hyperdrive-forum-structure-reader.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-forum-structure-writer.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-forum.ts` | 2: `app/forum/request-context.ts`, `workers/app.ts` |
| `db/hyperdrive-owner-account-lifecycle.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-owner-profile.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-owner-system.ts` | 6: `app/super-admin/request-context.ts`, `db/hyperdrive-owner-data.ts`, `db/hyperdrive-owner-files.ts`, `db/hyperdrive-owner-integrations.ts`, `db/hyperdrive-owner-localization.ts`, `workers/app.ts` |
| `db/hyperdrive-registration-settings.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-topic-move.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-user-locale.ts` | 2: `app/settings/user-locale-context.ts`, `workers/app.ts` |
| `db/hyperdrive-user-measures.ts` | 1: `workers/app.ts` |
| `db/hyperdrive-user-privacy.ts` | 2: `app/settings/user-privacy-context.ts`, `workers/app.ts` |
| `db/owner-account-lifecycle-contract.ts` | 3: `app/routes/owner-deactivate.ts`, `db/hyperdrive-owner-account-lifecycle.ts`, `db/owner-account-lifecycle.ts` |
| `db/owner-account-lifecycle.ts` | 3: `app/profile/lifecycle-control.tsx`, `app/profile/request-context.ts`, `db/hyperdrive-owner-account-lifecycle.ts` |
| `db/owner-overview-catalog.ts` | 3: `app/super-admin/overview.tsx`, `db/hyperdrive-owner-overview.ts`, `db/owner-overview-monitoring.ts` |
| `db/owner-overview-monitoring.ts` | 1: `db/hyperdrive-owner-overview.ts` |
| `db/owner-profile-errors.ts` | 5: `app/profile/sections.server.ts`, `db/hyperdrive-owner-profile.ts`, `db/owner-profile-session-cursor.ts`, `db/owner-user-history.ts`, `db/owner-user-profile.ts` |
| `db/owner-profile-session-cursor.ts` | 1: `db/owner-user-profile.ts` |
| `db/owner-system-error.ts` | 12: `app/routes/super-admin-background.tsx`, `app/routes/super-admin-data.tsx`, `app/routes/super-admin-events.tsx`, `app/routes/super-admin-files.tsx`, `app/routes/super-admin-integrations.tsx`, `app/routes/super-admin-localization.tsx`, `app/routes/super-admin-monitor-history.tsx`, `app/routes/super-admin-system.tsx`, `app/routes/super-admin.tsx`, `app/super-admin/current-loader.server.ts`, `app/super-admin/native-loader.server.ts`, `db/hyperdrive-owner-system.ts` |
| `db/owner-user-history.ts` | 3: `app/profile/request-context.ts`, `app/profile/sections.ts`, `db/hyperdrive-owner-profile.ts` |
| `db/owner-user-profile.ts` | 4: `app/profile/lifecycle-control.tsx`, `app/profile/request-context.ts`, `app/profile/sections.ts`, `db/hyperdrive-owner-profile.ts` |
| `db/registration-settings-error.ts` | 4: `app/routes/credential-sign-up.tsx`, `app/routes/settings-forum.tsx`, `db/hyperdrive-registration-settings.ts`, `db/registration-settings.ts` |
| `db/registration-settings.ts` | 3: `app/auth/registration-admission.ts`, `app/settings/request-context.ts`, `db/hyperdrive-registration-settings.ts` |
| `db/structure-browse.ts` | 7: `app/admin/forum.server.ts`, `app/admin/structure-actions.server.ts`, `app/admin/structure.server.ts`, `app/forum/topic-move.server.ts`, `app/routes/admin-topic-move.ts`, `db/admin-forum.ts`, `db/forum-structure-reader.ts` |
| `db/topic-move-error.ts` | 2: `app/forum/topic-move.server.ts`, `db/hyperdrive-topic-move.ts` |
| `db/user-locale-error.ts` | 2: `app/routes/settings-user.tsx`, `db/hyperdrive-user-locale.ts` |
| `db/user-measure-policy.ts` | 17: `db/authorization-repository.ts`, `db/complaints-repository.ts`, `db/forum-attachments.ts`, `db/forum-repository.ts`, `db/forum-structure-reader.ts`, `db/forum-structure.ts`, `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts`, `db/hyperdrive-content-generation-admission.ts`, `db/hyperdrive-forum-attachments.ts`, `db/hyperdrive-forum.ts`, `db/topic-move.ts`, `db/user-measure-read.ts`, `db/user-measures.ts`, `workers/app.ts` |
| `db/user-measure-service.ts` | 1: `db/user-measures.ts` |
| `db/user-measures-error.ts` | 17: `app/admin/structure-actions.server.ts`, `app/admin/structure.server.ts`, `app/complaints/queue.server.ts`, `app/forum/actions.server.ts`, `app/forum/mutations.server.ts`, `app/forum/topic-move.server.ts`, `app/measures/presentation.server.ts`, `app/measures/routes.server.ts`, `app/profile/sections.server.ts`, `app/routes/attachment-upload.ts`, `app/routes/authorization-admin.tsx`, `app/routes/complaint-submit.ts`, `app/routes/profile.tsx`, `db/hyperdrive-user-measures.ts`, `db/user-measure-policy.ts`, `db/user-measure-service.ts`, `db/user-measures.ts` |
| `db/user-measures.ts` | 3: `app/measures/request-context.ts`, `db/hyperdrive-user-measures.ts`, `db/user-measure-read.ts` |
| `db/user-privacy-error.ts` | 4: `app/routes/presence.ts`, `app/routes/settings-privacy.tsx`, `db/hyperdrive-user-privacy.ts`, `db/user-privacy.ts` |
| `db/user-privacy.ts` | 2: `db/forum-repository.ts`, `db/hyperdrive-user-privacy.ts` |
