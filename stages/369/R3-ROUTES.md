Этот файл хранит новый exact-head ценз маршрутов и распределение R3; module compatibility ещё не утверждена.

# R3 — реальные routes и адаптация, в работе

На #373 exact `9206ffe586479c1149f4409e4222490507a78136` заново разобран app/routes.ts L1–91, отдельный root из app/root.tsx. **87** уникальных route IDs и module files: один implicit root, шесть прямых детей root, 80 под locale boundary. Индексных два, splat paths три (auth API, catchall API и bare wildcard not-found). Explicit ID/caseSensitive в проверенном config отсутствуют. Пустых или необработанных route/index записей нет; это source census, не proof path resolution/exports/runtime.

Полный [реестр экспортов всех 87 файлов](R3-MODULE-EXPORTS.md) получен и сверен. Распределение смыслового чтения full modules: Руна L4–25, Вереск L26–47, Север L48–69, Сито L70–89. Такт отдельно проверяет общую runtime adaptation/defaults, Искра — root/build/filter/compiler/source boundaries и взаимную сверку. Проверки не наследуют prior R3. `R4` не начат.

Исходные наблюдения Искры. Build route-manifest L14–25/L36–68 нормализует строки, reject traversal/missing/duplicate IDs/index children, переносит path/index/case/children и добавляет root. route-modules L20–52 создаёт dynamic registry из того же дерева, L55–76 проверяет фактический source каждого выбранного module; final build не ограничен diagnostic IDs. route-exports L45–76 отличает type-only, закрывает неизвестные/wildcard/destructured и сверяет root Layout с известным Framework shell. app/root.tsx L7–33 содержит Framework Layout и общий App outlet. **Открыто**: exact export census, существование/ID каждого module, применение headers и constraints в screen/resource, реальный adapter/middleware/root/helper path и browser graph; AST allowlist не доказывает использование каждого exported свойства автоматически.

| Config line | Route ID | Module | Parent | Path/index | Flags | Status |
|---|---|---|---|---|---|---|
| implicit | `root` | `app/root.tsx` | `—` | `(pathless)` | root | Module and hooks pending |
| 4 | `routes/locale-negotiation` | `app/routes/locale-negotiation.ts` | `root` | `(index)` | index | Module and hooks pending |
| 5 | `routes/auth-api` | `app/routes/auth-api.ts` | `root` | `api/auth/*` | splat | Module and hooks pending |
| 6 | `routes/attachment-upload` | `app/routes/attachment-upload.ts` | `root` | `api/attachments` | — | Module and hooks pending |
| 7 | `routes/attachment-download` | `app/routes/attachment-download.ts` | `root` | `api/attachments/file/:attachmentId` | — | Module and hooks pending |
| 8 | `routes/api` | `app/routes/api.ts` | `root` | `api/*` | splat | Module and hooks pending |
| 9 | `routes/locale-boundary` | `app/routes/locale-boundary.tsx` | `root` | `:locale` | — | Module and hooks pending |
| 10 | `routes/home` | `app/routes/home.tsx` | `routes/locale-boundary` | `(index)` | index | Module and hooks pending |
| 11 | `routes/category` | `app/routes/category.tsx` | `routes/locale-boundary` | `categories/:categoryId` | — | Module and hooks pending |
| 12 | `routes/section` | `app/routes/section.tsx` | `routes/locale-boundary` | `sections/:sectionId` | — | Module and hooks pending |
| 13 | `routes/topic` | `app/routes/topic.tsx` | `routes/locale-boundary` | `topics/:topicId` | — | Module and hooks pending |
| 14 | `routes/complaint-submit` | `app/routes/complaint-submit.ts` | `routes/locale-boundary` | `topics/:topicId/complaints` | — | Module and hooks pending |
| 15 | `routes/complaint-priority-settings` | `app/routes/complaint-priority-settings.tsx` | `routes/locale-boundary` | `attention/complaints/settings` | — | Module and hooks pending |
| 16 | `routes/complaint-triage` | `app/routes/complaint-triage.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId` | — | Module and hooks pending |
| 17 | `routes/complaint-activity` | `app/routes/complaint-activity.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/activity` | — | Module and hooks pending |
| 18 | `routes/complaint-review` | `app/routes/complaint-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/review` | — | Module and hooks pending |
| 19 | `routes/complaint-history` | `app/routes/complaint-history.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/history` | — | Module and hooks pending |
| 20 | `routes/complaint-result` | `app/routes/complaint-result.tsx` | `routes/locale-boundary` | `complaints/:caseId/result` | — | Module and hooks pending |
| 21 | `routes/complaint-appeal-review` | `app/routes/complaint-appeal-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId` | — | Module and hooks pending |
| 22 | `routes/complaint-appeal-context` | `app/routes/complaint-appeal-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/context/:postId` | — | Module and hooks pending |
| 23 | `routes/complaint-appeal-evidence` | `app/routes/complaint-appeal-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/evidence/:attachmentId` | — | Module and hooks pending |
| 24 | `routes/complaint-review-context` | `app/routes/complaint-review-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/context/:postId` | — | Module and hooks pending |
| 25 | `routes/complaint-review-evidence` | `app/routes/complaint-review-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/evidence/:attachmentId` | — | Module and hooks pending |
| 26 | `routes/post-edit` | `app/routes/post-edit.ts` | `routes/locale-boundary` | `posts/:postId/edit` | — | Module and hooks pending |
| 27 | `routes/search` | `app/routes/search.tsx` | `routes/locale-boundary` | `search` | — | Module and hooks pending |
| 28 | `routes/popular` | `app/routes/popular.tsx` | `routes/locale-boundary` | `popular` | — | Module and hooks pending |
| 29 | `routes/unanswered` | `app/routes/unanswered.tsx` | `routes/locale-boundary` | `unanswered` | — | Module and hooks pending |
| 30 | `routes/unread` | `app/routes/unread.tsx` | `routes/locale-boundary` | `unread` | — | Module and hooks pending |
| 31 | `routes/bookmarks` | `app/routes/bookmarks.tsx` | `routes/locale-boundary` | `bookmarks` | — | Module and hooks pending |
| 32 | `routes/filters` | `app/routes/filters.tsx` | `routes/locale-boundary` | `filters` | — | Module and hooks pending |
| 33 | `routes/profile` | `app/routes/profile.tsx` | `routes/locale-boundary` | `users/:userId` | — | Module and hooks pending |
| 34 | `routes/owner-deactivate` | `app/routes/owner-deactivate.ts` | `routes/locale-boundary` | `users/:userId/owner/deactivate` | — | Module and hooks pending |
| 35 | `routes/account-measures` | `app/routes/account-measures.tsx` | `routes/locale-boundary` | `account/measures` | — | Module and hooks pending |
| 36 | `routes/account-measure` | `app/routes/account-measure.tsx` | `routes/locale-boundary` | `account/measures/:measureId` | — | Module and hooks pending |
| 37 | `routes/credential-sign-in` | `app/routes/credential-sign-in.tsx` | `routes/locale-boundary` | `sign-in` | — | Module and hooks pending |
| 38 | `routes/credential-sign-up` | `app/routes/credential-sign-up.tsx` | `routes/locale-boundary` | `sign-up` | — | Module and hooks pending |
| 39 | `routes/forgot-password` | `app/routes/forgot-password.tsx` | `routes/locale-boundary` | `forgot-password` | — | Module and hooks pending |
| 40 | `routes/reset-password` | `app/routes/reset-password.tsx` | `routes/locale-boundary` | `reset-password` | — | Module and hooks pending |
| 41 | `routes/verify-email` | `app/routes/verify-email.tsx` | `routes/locale-boundary` | `verify-email` | — | Module and hooks pending |
| 42 | `routes/resend-verification` | `app/routes/resend-verification.tsx` | `routes/locale-boundary` | `resend-verification` | — | Module and hooks pending |
| 43 | `routes/settings` | `app/routes/settings.tsx` | `routes/locale-boundary` | `settings` | — | Module and hooks pending |
| 44 | `routes/settings-forum` | `app/routes/settings-forum.tsx` | `routes/locale-boundary` | `settings/forum` | — | Module and hooks pending |
| 45 | `routes/settings-user` | `app/routes/settings-user.tsx` | `routes/locale-boundary` | `settings/user` | — | Module and hooks pending |
| 46 | `routes/settings-account` | `app/routes/settings-account.tsx` | `routes/locale-boundary` | `settings/account` | — | Module and hooks pending |
| 47 | `routes/settings-privacy` | `app/routes/settings-privacy.tsx` | `routes/locale-boundary` | `settings/privacy` | — | Module and hooks pending |
| 48 | `routes/settings-administrator` | `app/routes/settings-administrator.tsx` | `routes/locale-boundary` | `settings/administrator` | — | Module and hooks pending |
| 49 | `routes/presence` | `app/routes/presence.ts` | `routes/locale-boundary` | `presence` | — | Module and hooks pending |
| 50 | `routes/notifications` | `app/routes/notifications.tsx` | `routes/locale-boundary` | `notifications` | — | Module and hooks pending |
| 51 | `routes/mentions` | `app/routes/mentions.ts` | `routes/locale-boundary` | `mentions` | — | Module and hooks pending |
| 52 | `routes/attention` | `app/routes/attention.tsx` | `routes/locale-boundary` | `attention` | — | Module and hooks pending |
| 53 | `routes/tags` | `app/routes/tags.tsx` | `routes/locale-boundary` | `tags` | — | Module and hooks pending |
| 54 | `routes/tag` | `app/routes/tag.tsx` | `routes/locale-boundary` | `tags/:tagKey` | — | Module and hooks pending |
| 55 | `routes/admin-users` | `app/routes/admin-users.tsx` | `routes/locale-boundary` | `admin/users` | — | Module and hooks pending |
| 56 | `routes/admin-measures` | `app/routes/admin-measures.tsx` | `routes/locale-boundary` | `admin/measures` | — | Module and hooks pending |
| 57 | `routes/admin-measure` | `app/routes/admin-measure.tsx` | `routes/locale-boundary` | `admin/measures/:measureId` | — | Module and hooks pending |
| 58 | `routes/admin-user` | `app/routes/admin-user.tsx` | `routes/locale-boundary` | `admin/users/:userId` | — | Module and hooks pending |
| 59 | `routes/admin-forum` | `app/routes/admin-forum.tsx` | `routes/locale-boundary` | `admin/forum` | — | Module and hooks pending |
| 60 | `routes/admin-forum-destinations` | `app/routes/admin-forum-destinations.ts` | `routes/locale-boundary` | `admin/forum/destinations` | — | Module and hooks pending |
| 61 | `routes/admin-topic-move` | `app/routes/admin-topic-move.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/move` | — | Module and hooks pending |
| 62 | `routes/admin-forum-content` | `app/routes/admin-forum-content.tsx` | `routes/locale-boundary` | `admin/forum/content` | — | Module and hooks pending |
| 63 | `routes/admin-category` | `app/routes/admin-category.tsx` | `routes/locale-boundary` | `admin/forum/categories/:categoryId` | — | Module and hooks pending |
| 64 | `routes/admin-section` | `app/routes/admin-section.tsx` | `routes/locale-boundary` | `admin/forum/sections/:sectionId` | — | Module and hooks pending |
| 65 | `routes/admin-topic` | `app/routes/admin-topic.tsx` | `routes/locale-boundary` | `admin/forum/topics/:topicId` | — | Module and hooks pending |
| 66 | `routes/admin-forum-inspect` | `app/routes/admin-forum-inspect.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/inspect` | — | Module and hooks pending |
| 67 | `routes/admin-forum-hidden-attachment` | `app/routes/admin-forum-hidden-attachment.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/posts/:postId/attachments/:attachmentId` | — | Module and hooks pending |
| 68 | `routes/admin-history` | `app/routes/admin-history.tsx` | `routes/locale-boundary` | `admin/history` | — | Module and hooks pending |
| 69 | `routes/admin` | `app/routes/admin.tsx` | `routes/locale-boundary` | `admin` | — | Module and hooks pending |
| 70 | `routes/super-admin` | `app/routes/super-admin.tsx` | `routes/locale-boundary` | `super-admin` | — | Module and hooks pending |
| 71 | `routes/super-admin-monitoring` | `app/routes/super-admin-monitoring.tsx` | `routes/locale-boundary` | `super-admin/monitoring` | — | Module and hooks pending |
| 72 | `routes/super-admin-system` | `app/routes/super-admin-system.tsx` | `routes/locale-boundary` | `super-admin/monitoring/system` | — | Module and hooks pending |
| 73 | `routes/super-admin-accounts` | `app/routes/super-admin-accounts.tsx` | `routes/locale-boundary` | `super-admin/monitoring/accounts` | — | Module and hooks pending |
| 74 | `routes/super-admin-security` | `app/routes/super-admin-security.tsx` | `routes/locale-boundary` | `super-admin/monitoring/security` | — | Module and hooks pending |
| 75 | `routes/super-admin-forum` | `app/routes/super-admin-forum.tsx` | `routes/locale-boundary` | `super-admin/monitoring/forum` | — | Module and hooks pending |
| 76 | `routes/super-admin-background` | `app/routes/super-admin-background.tsx` | `routes/locale-boundary` | `super-admin/monitoring/background` | — | Module and hooks pending |
| 77 | `routes/super-admin-localization` | `app/routes/super-admin-localization.tsx` | `routes/locale-boundary` | `super-admin/monitoring/localization` | — | Module and hooks pending |
| 78 | `routes/super-admin-integrations` | `app/routes/super-admin-integrations.tsx` | `routes/locale-boundary` | `super-admin/monitoring/integrations` | — | Module and hooks pending |
| 79 | `routes/super-admin-data` | `app/routes/super-admin-data.tsx` | `routes/locale-boundary` | `super-admin/monitoring/data` | — | Module and hooks pending |
| 80 | `routes/super-admin-files` | `app/routes/super-admin-files.tsx` | `routes/locale-boundary` | `super-admin/monitoring/files` | — | Module and hooks pending |
| 81 | `routes/super-admin-administration` | `app/routes/super-admin-administration.tsx` | `routes/locale-boundary` | `super-admin/monitoring/administration` | — | Module and hooks pending |
| 82 | `routes/super-admin-moderation` | `app/routes/super-admin-moderation.tsx` | `routes/locale-boundary` | `super-admin/monitoring/moderation` | — | Module and hooks pending |
| 83 | `routes/super-admin-notifications` | `app/routes/super-admin-notifications.tsx` | `routes/locale-boundary` | `super-admin/monitoring/notifications` | — | Module and hooks pending |
| 84 | `routes/super-admin-monitor-history` | `app/routes/super-admin-monitor-history.tsx` | `routes/locale-boundary` | `super-admin/monitoring/:area/:monitorKey/history` | — | Module and hooks pending |
| 85 | `routes/super-admin-events` | `app/routes/super-admin-events.tsx` | `routes/locale-boundary` | `super-admin/events` | — | Module and hooks pending |
| 86 | `routes/super-admin-infrastructure` | `app/routes/super-admin-infrastructure.tsx` | `routes/locale-boundary` | `super-admin/infrastructure` | — | Module and hooks pending |
| 87 | `routes/authorization-admin` | `app/routes/authorization-admin.tsx` | `routes/locale-boundary` | `admin/authorization` | — | Module and hooks pending |
| 88 | `routes/under-development` | `app/routes/under-development.tsx` | `routes/locale-boundary` | `under-development` | — | Module and hooks pending |
| 89 | `routes/not-found` | `app/routes/not-found.ts` | `routes/locale-boundary` | `*` | splat | Module and hooks pending |
