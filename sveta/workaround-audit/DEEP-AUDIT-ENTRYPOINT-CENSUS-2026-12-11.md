# Сверка входов с чек-листом аудита

Пин `00519eb6b26eee4fe212185142b5db96ca57b0f4`: перечень **точных регистраций**, не браузерная приёмка. [Рабочий чек-лист](DEEP-AUDIT-SCENARIO-CHECKLIST-2026-12-11.md). Каждый зарегистрированный вход нужно связать с точным сценарием, отделяя loader/document/data от кнопки/action и результата. Не считать целиком проверенным wildcard или мульти-intent из-за одной успешной ветки. U35 и недоступные внешние проверки отдельно.

## Регистрации в app/routes.ts (86)

| Строка | Маршрут в регистре | Модуль |
|---|---|---|
| 4 | `/` | `routes/locale-negotiation.ts` |
| 5 | `api/auth/*` | `routes/auth-api.ts` |
| 6 | `api/attachments` | `routes/attachment-upload.ts` |
| 7 | `api/attachments/file/:attachmentId` | `routes/attachment-download.ts` |
| 8 | `api/*` | `routes/api.ts` |
| 9 | `:locale` | `routes/locale-boundary.tsx` |
| 10 | `:locale/` | `routes/home.tsx` |
| 11 | `categories/:categoryId` | `routes/category.tsx` |
| 12 | `sections/:sectionId` | `routes/section.tsx` |
| 13 | `topics/:topicId` | `routes/topic.tsx` |
| 14 | `topics/:topicId/complaints` | `routes/complaint-submit.ts` |
| 15 | `attention/complaints/settings` | `routes/complaint-priority-settings.tsx` |
| 16 | `attention/complaints/:caseId` | `routes/complaint-triage.tsx` |
| 17 | `attention/complaints/:caseId/activity` | `routes/complaint-activity.ts` |
| 18 | `attention/complaints/:caseId/review` | `routes/complaint-review.tsx` |
| 19 | `attention/complaints/:caseId/history` | `routes/complaint-history.tsx` |
| 20 | `complaints/:caseId/result` | `routes/complaint-result.tsx` |
| 21 | `attention/complaints/:caseId/appeals/:appealId` | `routes/complaint-appeal-review.tsx` |
| 22 | `attention/complaints/:caseId/appeals/:appealId/context/:postId` | `routes/complaint-appeal-context.ts` |
| 23 | `attention/complaints/:caseId/appeals/:appealId/evidence/:attachmentId` | `routes/complaint-appeal-evidence.ts` |
| 24 | `attention/complaints/:caseId/context/:postId` | `routes/complaint-review-context.ts` |
| 25 | `attention/complaints/:caseId/evidence/:attachmentId` | `routes/complaint-review-evidence.ts` |
| 26 | `posts/:postId/edit` | `routes/post-edit.ts` |
| 27 | `search` | `routes/search.tsx` |
| 28 | `popular` | `routes/popular.tsx` |
| 29 | `unanswered` | `routes/unanswered.tsx` |
| 30 | `unread` | `routes/unread.tsx` |
| 31 | `bookmarks` | `routes/bookmarks.tsx` |
| 32 | `filters` | `routes/filters.tsx` |
| 33 | `users/:userId` | `routes/profile.tsx` |
| 34 | `users/:userId/owner/deactivate` | `routes/owner-deactivate.ts` |
| 35 | `account/measures` | `routes/account-measures.tsx` |
| 36 | `account/measures/:measureId` | `routes/account-measure.tsx` |
| 37 | `sign-in` | `routes/credential-sign-in.tsx` |
| 38 | `sign-up` | `routes/credential-sign-up.tsx` |
| 39 | `forgot-password` | `routes/forgot-password.tsx` |
| 40 | `reset-password` | `routes/reset-password.tsx` |
| 41 | `verify-email` | `routes/verify-email.tsx` |
| 42 | `resend-verification` | `routes/resend-verification.tsx` |
| 43 | `settings` | `routes/settings.tsx` |
| 44 | `settings/forum` | `routes/settings-forum.tsx` |
| 45 | `settings/user` | `routes/settings-user.tsx` |
| 46 | `settings/account` | `routes/settings-account.tsx` |
| 47 | `settings/privacy` | `routes/settings-privacy.tsx` |
| 48 | `settings/administrator` | `routes/settings-administrator.tsx` |
| 49 | `presence` | `routes/presence.ts` |
| 50 | `notifications` | `routes/notifications.tsx` |
| 51 | `mentions` | `routes/mentions.ts` |
| 52 | `attention` | `routes/attention.tsx` |
| 53 | `tags` | `routes/tags.tsx` |
| 54 | `tags/:tagKey` | `routes/tag.tsx` |
| 55 | `admin/users` | `routes/admin-users.tsx` |
| 56 | `admin/measures` | `routes/admin-measures.tsx` |
| 57 | `admin/measures/:measureId` | `routes/admin-measure.tsx` |
| 58 | `admin/users/:userId` | `routes/admin-user.tsx` |
| 59 | `admin/forum` | `routes/admin-forum.tsx` |
| 60 | `admin/forum/destinations` | `routes/admin-forum-destinations.ts` |
| 61 | `admin/forum/topics/:topicId/move` | `routes/admin-topic-move.ts` |
| 62 | `admin/forum/content` | `routes/admin-forum-content.tsx` |
| 63 | `admin/forum/categories/:categoryId` | `routes/admin-category.tsx` |
| 64 | `admin/forum/sections/:sectionId` | `routes/admin-section.tsx` |
| 65 | `admin/forum/topics/:topicId` | `routes/admin-topic.tsx` |
| 66 | `admin/forum/topics/:topicId/inspect` | `routes/admin-forum-inspect.ts` |
| 67 | `admin/forum/topics/:topicId/posts/:postId/attachments/:attachmentId` | `routes/admin-forum-hidden-attachment.ts` |
| 68 | `admin/history` | `routes/admin-history.tsx` |
| 69 | `admin` | `routes/admin.tsx` |
| 70 | `super-admin` | `routes/super-admin.tsx` |
| 71 | `super-admin/monitoring` | `routes/super-admin-monitoring.tsx` |
| 72 | `super-admin/monitoring/system` | `routes/super-admin-system.tsx` |
| 73 | `super-admin/monitoring/accounts` | `routes/super-admin-accounts.tsx` |
| 74 | `super-admin/monitoring/security` | `routes/super-admin-security.tsx` |
| 75 | `super-admin/monitoring/forum` | `routes/super-admin-forum.tsx` |
| 76 | `super-admin/monitoring/background` | `routes/super-admin-background.tsx` |
| 77 | `super-admin/monitoring/localization` | `routes/super-admin-localization.tsx` |
| 78 | `super-admin/monitoring/integrations` | `routes/super-admin-integrations.tsx` |
| 79 | `super-admin/monitoring/data` | `routes/super-admin-data.tsx` |
| 80 | `super-admin/monitoring/files` | `routes/super-admin-files.tsx` |
| 81 | `super-admin/monitoring/administration` | `routes/super-admin-administration.tsx` |
| 82 | `super-admin/monitoring/moderation` | `routes/super-admin-moderation.tsx` |
| 83 | `super-admin/monitoring/notifications` | `routes/super-admin-notifications.tsx` |
| 84 | `super-admin/monitoring/:area/:monitorKey/history` | `routes/super-admin-monitor-history.tsx` |
| 85 | `super-admin/events` | `routes/super-admin-events.tsx` |
| 86 | `super-admin/infrastructure` | `routes/super-admin-infrastructure.tsx` |
| 87 | `admin/authorization` | `routes/authorization-admin.tsx` |
| 88 | `under-development` | `routes/under-development.tsx` |
| 89 | `*` | `routes/not-found.ts` |

## Явные intent в app/forum/actions.server.ts (33 явно названных значения)

Ниже первое совпадение условия по явно названному значению, перепроверено по исходнику; это **не полный список действий**. Отдельно добавить делегированные Move/visibility, маршруты Section/Help и post-edit, обычный reply без явного intent и клиентские UI-переходы. Better Auth wildcard и фоновые входы также не следуют из этой выборки. Проверять только штатные функциональные сценарии разрешённого объёма, не выводить из этого план атак.

| Intent | Строка первого явного условия |
|---|---|
| `checkSimilarHelpQuestions` | 94 |
| `createHelpQuestion` | 119 |
| `setTopicMute` | 241 |
| `setTopicBookmark` | 268 |
| `setTopicWatch` | 297 |
| `editTopicTitle` | 325 |
| `closeTopic` | 355 |
| `reopenTopic` | 355 |
| `correctPostSourceLocale` | 381 |
| `readPostHistory` | 381 |
| `pinTopic` | 390 |
| `unpinTopic` | 390 |
| `confirmHelpDuplicate` | 391 |
| `removeHelpDuplicate` | 391 |
| `acceptHelpDuplicateAppeal` | 392 |
| `rejectHelpDuplicateAppeal` | 392 |
| `markSolutionNeedsReview` | 393 |
| `markSolutionOutdated` | 393 |
| `clearSolutionModeration` | 394 |
| `markTopicRead` | 422 |
| `generateTopicTitleTranslation` | 432 |
| `generatePostBodyTranslation` | 433 |
| `generateExplicitPostBodyTranslation` | 434 |
| `submitHelpSignal` | 509 |
| `withdrawHelpSignal` | 534 |
| `acceptHelpSignal` | 542 |
| `rejectHelpSignal` | 542 |
| `appealHelpDuplicate` | 594 |
| `markSolved` | 618 |
| `selectBestAnswer` | 657 |
| `correctTitleSourceLocale` | 673 |
| `editPost` | 740 |
| `reply` | 777 |
