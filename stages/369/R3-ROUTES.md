Этот файл хранит новый exact-head ценз маршрутов и распределение R3; module compatibility ещё не утверждена.

# R3 — source-реестр маршрутов и адаптации

На #373 exact `9206ffe586479c1149f4409e4222490507a78136` заново разобран app/routes.ts L1–91, отдельный root из app/root.tsx. **87** уникальных route IDs и module files: один implicit root, шесть прямых детей root, 80 под locale boundary. Индексных два, splat paths три (auth API, catchall API и bare wildcard not-found). Explicit ID/caseSensitive в проверенном config отсутствуют. Пустых или необработанных route/index записей нет; это source census, не proof path resolution/exports/runtime.

Полный [реестр экспортов всех 87 файлов](R3-MODULE-EXPORTS.md) получен и сверен. Распределение смыслового чтения full modules: Руна L4–25, Вереск L26–47, Север L48–69, Сито L70–89. Такт отдельно проверяет общую runtime adaptation/defaults, Искра — root/build/filter/compiler/source boundaries и взаимную сверку. Проверки не наследуют prior R3. `R4` не начат.

Исходные наблюдения Искры. Build route-manifest L14–25/L36–68 нормализует строки, reject traversal/missing/duplicate IDs/index children, переносит path/index/case/children и добавляет root. route-modules L20–52 создаёт dynamic registry из того же дерева, L55–76 проверяет фактический source каждого выбранного module; final build не ограничен diagnostic IDs. route-exports L45–76 отличает type-only, закрывает неизвестные/wildcard/destructured и сверяет root Layout с известным Framework shell. app/root.tsx L7–33 содержит Framework Layout и общий App outlet. **Закрыто по статике** в [R3-RESULT](R3-RESULT.md); runtime не запускался.

| Config line | Route ID | Module | Parent | Path/index | Flags | Status |
|---|---|---|---|---|---|---|
| implicit | `root` | `app/root.tsx` | `—` | `(pathless)` | root | [Source exports](R3-MODULE-EXPORTS.md) |
| 4 | `routes/locale-negotiation` | `app/routes/locale-negotiation.ts` | `root` | `(index)` | index | [Source exports](R3-MODULE-EXPORTS.md) |
| 5 | `routes/auth-api` | `app/routes/auth-api.ts` | `root` | `api/auth/*` | splat | [Source exports](R3-MODULE-EXPORTS.md) |
| 6 | `routes/attachment-upload` | `app/routes/attachment-upload.ts` | `root` | `api/attachments` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 7 | `routes/attachment-download` | `app/routes/attachment-download.ts` | `root` | `api/attachments/file/:attachmentId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 8 | `routes/api` | `app/routes/api.ts` | `root` | `api/*` | splat | [Source exports](R3-MODULE-EXPORTS.md) |
| 9 | `routes/locale-boundary` | `app/routes/locale-boundary.tsx` | `root` | `:locale` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 10 | `routes/home` | `app/routes/home.tsx` | `routes/locale-boundary` | `(index)` | index | [Source exports](R3-MODULE-EXPORTS.md) |
| 11 | `routes/category` | `app/routes/category.tsx` | `routes/locale-boundary` | `categories/:categoryId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 12 | `routes/section` | `app/routes/section.tsx` | `routes/locale-boundary` | `sections/:sectionId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 13 | `routes/topic` | `app/routes/topic.tsx` | `routes/locale-boundary` | `topics/:topicId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 14 | `routes/complaint-submit` | `app/routes/complaint-submit.ts` | `routes/locale-boundary` | `topics/:topicId/complaints` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 15 | `routes/complaint-priority-settings` | `app/routes/complaint-priority-settings.tsx` | `routes/locale-boundary` | `attention/complaints/settings` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 16 | `routes/complaint-triage` | `app/routes/complaint-triage.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 17 | `routes/complaint-activity` | `app/routes/complaint-activity.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/activity` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 18 | `routes/complaint-review` | `app/routes/complaint-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/review` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 19 | `routes/complaint-history` | `app/routes/complaint-history.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/history` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 20 | `routes/complaint-result` | `app/routes/complaint-result.tsx` | `routes/locale-boundary` | `complaints/:caseId/result` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 21 | `routes/complaint-appeal-review` | `app/routes/complaint-appeal-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 22 | `routes/complaint-appeal-context` | `app/routes/complaint-appeal-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/context/:postId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 23 | `routes/complaint-appeal-evidence` | `app/routes/complaint-appeal-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/evidence/:attachmentId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 24 | `routes/complaint-review-context` | `app/routes/complaint-review-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/context/:postId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 25 | `routes/complaint-review-evidence` | `app/routes/complaint-review-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/evidence/:attachmentId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 26 | `routes/post-edit` | `app/routes/post-edit.ts` | `routes/locale-boundary` | `posts/:postId/edit` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 27 | `routes/search` | `app/routes/search.tsx` | `routes/locale-boundary` | `search` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 28 | `routes/popular` | `app/routes/popular.tsx` | `routes/locale-boundary` | `popular` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 29 | `routes/unanswered` | `app/routes/unanswered.tsx` | `routes/locale-boundary` | `unanswered` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 30 | `routes/unread` | `app/routes/unread.tsx` | `routes/locale-boundary` | `unread` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 31 | `routes/bookmarks` | `app/routes/bookmarks.tsx` | `routes/locale-boundary` | `bookmarks` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 32 | `routes/filters` | `app/routes/filters.tsx` | `routes/locale-boundary` | `filters` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 33 | `routes/profile` | `app/routes/profile.tsx` | `routes/locale-boundary` | `users/:userId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 34 | `routes/owner-deactivate` | `app/routes/owner-deactivate.ts` | `routes/locale-boundary` | `users/:userId/owner/deactivate` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 35 | `routes/account-measures` | `app/routes/account-measures.tsx` | `routes/locale-boundary` | `account/measures` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 36 | `routes/account-measure` | `app/routes/account-measure.tsx` | `routes/locale-boundary` | `account/measures/:measureId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 37 | `routes/credential-sign-in` | `app/routes/credential-sign-in.tsx` | `routes/locale-boundary` | `sign-in` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 38 | `routes/credential-sign-up` | `app/routes/credential-sign-up.tsx` | `routes/locale-boundary` | `sign-up` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 39 | `routes/forgot-password` | `app/routes/forgot-password.tsx` | `routes/locale-boundary` | `forgot-password` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 40 | `routes/reset-password` | `app/routes/reset-password.tsx` | `routes/locale-boundary` | `reset-password` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 41 | `routes/verify-email` | `app/routes/verify-email.tsx` | `routes/locale-boundary` | `verify-email` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 42 | `routes/resend-verification` | `app/routes/resend-verification.tsx` | `routes/locale-boundary` | `resend-verification` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 43 | `routes/settings` | `app/routes/settings.tsx` | `routes/locale-boundary` | `settings` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 44 | `routes/settings-forum` | `app/routes/settings-forum.tsx` | `routes/locale-boundary` | `settings/forum` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 45 | `routes/settings-user` | `app/routes/settings-user.tsx` | `routes/locale-boundary` | `settings/user` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 46 | `routes/settings-account` | `app/routes/settings-account.tsx` | `routes/locale-boundary` | `settings/account` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 47 | `routes/settings-privacy` | `app/routes/settings-privacy.tsx` | `routes/locale-boundary` | `settings/privacy` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 48 | `routes/settings-administrator` | `app/routes/settings-administrator.tsx` | `routes/locale-boundary` | `settings/administrator` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 49 | `routes/presence` | `app/routes/presence.ts` | `routes/locale-boundary` | `presence` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 50 | `routes/notifications` | `app/routes/notifications.tsx` | `routes/locale-boundary` | `notifications` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 51 | `routes/mentions` | `app/routes/mentions.ts` | `routes/locale-boundary` | `mentions` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 52 | `routes/attention` | `app/routes/attention.tsx` | `routes/locale-boundary` | `attention` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 53 | `routes/tags` | `app/routes/tags.tsx` | `routes/locale-boundary` | `tags` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 54 | `routes/tag` | `app/routes/tag.tsx` | `routes/locale-boundary` | `tags/:tagKey` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 55 | `routes/admin-users` | `app/routes/admin-users.tsx` | `routes/locale-boundary` | `admin/users` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 56 | `routes/admin-measures` | `app/routes/admin-measures.tsx` | `routes/locale-boundary` | `admin/measures` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 57 | `routes/admin-measure` | `app/routes/admin-measure.tsx` | `routes/locale-boundary` | `admin/measures/:measureId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 58 | `routes/admin-user` | `app/routes/admin-user.tsx` | `routes/locale-boundary` | `admin/users/:userId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 59 | `routes/admin-forum` | `app/routes/admin-forum.tsx` | `routes/locale-boundary` | `admin/forum` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 60 | `routes/admin-forum-destinations` | `app/routes/admin-forum-destinations.ts` | `routes/locale-boundary` | `admin/forum/destinations` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 61 | `routes/admin-topic-move` | `app/routes/admin-topic-move.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/move` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 62 | `routes/admin-forum-content` | `app/routes/admin-forum-content.tsx` | `routes/locale-boundary` | `admin/forum/content` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 63 | `routes/admin-category` | `app/routes/admin-category.tsx` | `routes/locale-boundary` | `admin/forum/categories/:categoryId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 64 | `routes/admin-section` | `app/routes/admin-section.tsx` | `routes/locale-boundary` | `admin/forum/sections/:sectionId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 65 | `routes/admin-topic` | `app/routes/admin-topic.tsx` | `routes/locale-boundary` | `admin/forum/topics/:topicId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 66 | `routes/admin-forum-inspect` | `app/routes/admin-forum-inspect.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/inspect` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 67 | `routes/admin-forum-hidden-attachment` | `app/routes/admin-forum-hidden-attachment.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/posts/:postId/attachments/:attachmentId` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 68 | `routes/admin-history` | `app/routes/admin-history.tsx` | `routes/locale-boundary` | `admin/history` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 69 | `routes/admin` | `app/routes/admin.tsx` | `routes/locale-boundary` | `admin` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 70 | `routes/super-admin` | `app/routes/super-admin.tsx` | `routes/locale-boundary` | `super-admin` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 71 | `routes/super-admin-monitoring` | `app/routes/super-admin-monitoring.tsx` | `routes/locale-boundary` | `super-admin/monitoring` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 72 | `routes/super-admin-system` | `app/routes/super-admin-system.tsx` | `routes/locale-boundary` | `super-admin/monitoring/system` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 73 | `routes/super-admin-accounts` | `app/routes/super-admin-accounts.tsx` | `routes/locale-boundary` | `super-admin/monitoring/accounts` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 74 | `routes/super-admin-security` | `app/routes/super-admin-security.tsx` | `routes/locale-boundary` | `super-admin/monitoring/security` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 75 | `routes/super-admin-forum` | `app/routes/super-admin-forum.tsx` | `routes/locale-boundary` | `super-admin/monitoring/forum` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 76 | `routes/super-admin-background` | `app/routes/super-admin-background.tsx` | `routes/locale-boundary` | `super-admin/monitoring/background` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 77 | `routes/super-admin-localization` | `app/routes/super-admin-localization.tsx` | `routes/locale-boundary` | `super-admin/monitoring/localization` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 78 | `routes/super-admin-integrations` | `app/routes/super-admin-integrations.tsx` | `routes/locale-boundary` | `super-admin/monitoring/integrations` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 79 | `routes/super-admin-data` | `app/routes/super-admin-data.tsx` | `routes/locale-boundary` | `super-admin/monitoring/data` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 80 | `routes/super-admin-files` | `app/routes/super-admin-files.tsx` | `routes/locale-boundary` | `super-admin/monitoring/files` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 81 | `routes/super-admin-administration` | `app/routes/super-admin-administration.tsx` | `routes/locale-boundary` | `super-admin/monitoring/administration` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 82 | `routes/super-admin-moderation` | `app/routes/super-admin-moderation.tsx` | `routes/locale-boundary` | `super-admin/monitoring/moderation` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 83 | `routes/super-admin-notifications` | `app/routes/super-admin-notifications.tsx` | `routes/locale-boundary` | `super-admin/monitoring/notifications` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 84 | `routes/super-admin-monitor-history` | `app/routes/super-admin-monitor-history.tsx` | `routes/locale-boundary` | `super-admin/monitoring/:area/:monitorKey/history` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 85 | `routes/super-admin-events` | `app/routes/super-admin-events.tsx` | `routes/locale-boundary` | `super-admin/events` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 86 | `routes/super-admin-infrastructure` | `app/routes/super-admin-infrastructure.tsx` | `routes/locale-boundary` | `super-admin/infrastructure` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 87 | `routes/authorization-admin` | `app/routes/authorization-admin.tsx` | `routes/locale-boundary` | `admin/authorization` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 88 | `routes/under-development` | `app/routes/under-development.tsx` | `routes/locale-boundary` | `under-development` | — | [Source exports](R3-MODULE-EXPORTS.md) |
| 89 | `routes/not-found` | `app/routes/not-found.ts` | `routes/locale-boundary` | `*` | splat | [Source exports](R3-MODULE-EXPORTS.md) |
