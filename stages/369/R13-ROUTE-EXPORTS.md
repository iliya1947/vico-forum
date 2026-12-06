Этот файл хранит независимо пересчитанные объявления маршрутов и runtime exports для R13.

# Fresh exact route census — R13

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Источник — app/routes.ts line anchor and original Git modules, no import or execution. Root is implicit. Config nesting applied from one locale boundary. Declaration and named re-export scan derived rows before comparing P3 registry. 
- 87 unique route IDs. 86 loader, 29 server action, 3 clientAction, 1 middleware, 77 headers, 46 meta, 6 shouldRevalidate. 
- All 87 present in existing P3 route registry by ID; no missing/orphan ID. Exact 29 server actions present by ID, no missing/orphan action entry. Command variants and actor/result assertions still independent; source test `route-inventory.test.ts:88–108` compares IDs/count/unique non-empty command strings, not source action branch coverage. Good starting point, not proof of full census.
- Three client actions delegate original category/section/topic server actions: do not count as additional product action variants. Aliases/local GET controls tracked in subject scopes.

| Config line | ID | URL path | Module and export lines |
|---|---|---|---|
| implicit | `root` | `/` | `app/root.tsx`  |
| 4 | `routes/locale-negotiation` | `/` | `app/routes/locale-negotiation.ts` loader L6 |
| 5 | `routes/auth-api` | `/api/auth/*` | `app/routes/auth-api.ts` loader L13, action L14 |
| 6 | `routes/attachment-upload` | `/api/attachments` | `app/routes/attachment-upload.ts` loader L139, action L155 |
| 7 | `routes/attachment-download` | `/api/attachments/file/:attachmentId` | `app/routes/attachment-download.ts` loader L27 |
| 8 | `routes/api` | `/api/*` | `app/routes/api.ts` loader L1, action L5 |
| 9 | `routes/locale-boundary` | `/:locale` | `app/routes/locale-boundary.tsx` loader L74, middleware L64 |
| 10 | `routes/home` | `/:locale/` | `app/routes/home.tsx` loader L18, headers L16, meta L10 |
| 11 | `routes/category` | `/:locale/categories/:categoryId` | `app/routes/category.tsx` loader L56, action L22, clientAction L221, headers L25 |
| 12 | `routes/section` | `/:locale/sections/:sectionId` | `app/routes/section.tsx` loader L31, action L15, clientAction L82, headers L18 |
| 13 | `routes/topic` | `/:locale/topics/:topicId` | `app/routes/topic.tsx` loader L58, action L38, clientAction L330, headers L44 |
| 14 | `routes/complaint-submit` | `/:locale/topics/:topicId/complaints` | `app/routes/complaint-submit.ts` loader L22, action L30, headers L16 |
| 15 | `routes/complaint-priority-settings` | `/:locale/attention/complaints/settings` | `app/routes/complaint-priority-settings.tsx` loader L11, action L19, headers L10 |
| 16 | `routes/complaint-triage` | `/:locale/attention/complaints/:caseId` | `app/routes/complaint-triage.tsx` loader L10, action L16, headers L9 |
| 17 | `routes/complaint-activity` | `/:locale/attention/complaints/:caseId/activity` | `app/routes/complaint-activity.ts` loader L7, action L8, headers L6 |
| 18 | `routes/complaint-review` | `/:locale/attention/complaints/:caseId/review` | `app/routes/complaint-review.tsx` loader L19, action L38, shouldRevalidate L14, headers L13 |
| 19 | `routes/complaint-history` | `/:locale/attention/complaints/:caseId/history` | `app/routes/complaint-history.tsx` loader L9, headers L8 |
| 20 | `routes/complaint-result` | `/:locale/complaints/:caseId/result` | `app/routes/complaint-result.tsx` loader L16, action L25, shouldRevalidate L12, headers L11 |
| 21 | `routes/complaint-appeal-review` | `/:locale/attention/complaints/:caseId/appeals/:appealId` | `app/routes/complaint-appeal-review.tsx` loader L17, action L37, shouldRevalidate L13, headers L12 |
| 22 | `routes/complaint-appeal-context` | `/:locale/attention/complaints/:caseId/appeals/:appealId/context/:postId` | `app/routes/complaint-appeal-context.ts` loader L9, headers L8 |
| 23 | `routes/complaint-appeal-evidence` | `/:locale/attention/complaints/:caseId/appeals/:appealId/evidence/:attachmentId` | `app/routes/complaint-appeal-evidence.ts` loader L8, headers L7 |
| 24 | `routes/complaint-review-context` | `/:locale/attention/complaints/:caseId/context/:postId` | `app/routes/complaint-review-context.ts` loader L10, headers L9 |
| 25 | `routes/complaint-review-evidence` | `/:locale/attention/complaints/:caseId/evidence/:attachmentId` | `app/routes/complaint-review-evidence.ts` loader L15, headers L9 |
| 26 | `routes/post-edit` | `/:locale/posts/:postId/edit` | `app/routes/post-edit.ts` loader L20, headers L14 |
| 27 | `routes/search` | `/:locale/search` | `app/routes/search.tsx` loader L21, headers L15, meta L10 |
| 28 | `routes/popular` | `/:locale/popular` | `app/routes/popular.tsx` loader L20, headers L14, meta L9 |
| 29 | `routes/unanswered` | `/:locale/unanswered` | `app/routes/unanswered.tsx` loader L21, headers L15, meta L10 |
| 30 | `routes/unread` | `/:locale/unread` | `app/routes/unread.tsx` loader L17, headers L15, meta L10 |
| 31 | `routes/bookmarks` | `/:locale/bookmarks` | `app/routes/bookmarks.tsx` loader L45, headers L13, meta L19 |
| 32 | `routes/filters` | `/:locale/filters` | `app/routes/filters.tsx` loader L40, headers L11, meta L16 |
| 33 | `routes/profile` | `/:locale/users/:userId` | `app/routes/profile.tsx` loader L26, action L65, headers L23, meta L24 |
| 34 | `routes/owner-deactivate` | `/:locale/users/:userId/owner/deactivate` | `app/routes/owner-deactivate.ts` loader L74, action L78, headers L14 |
| 35 | `routes/account-measures` | `/:locale/account/measures` | `app/routes/account-measures.tsx` loader L21, headers L10, meta L11 |
| 36 | `routes/account-measure` | `/:locale/account/measures/:measureId` | `app/routes/account-measure.tsx` loader L24, action L33, shouldRevalidate L54, headers L13, meta L14 |
| 37 | `routes/credential-sign-in` | `/:locale/sign-in` | `app/routes/credential-sign-in.tsx` loader L8, headers L6 |
| 38 | `routes/credential-sign-up` | `/:locale/sign-up` | `app/routes/credential-sign-up.tsx` loader L10, headers L8 |
| 39 | `routes/forgot-password` | `/:locale/forgot-password` | `app/routes/forgot-password.tsx` loader L10, headers L9 |
| 40 | `routes/reset-password` | `/:locale/reset-password` | `app/routes/reset-password.tsx` loader L8, headers L8 |
| 41 | `routes/verify-email` | `/:locale/verify-email` | `app/routes/verify-email.tsx` loader L10, headers L9 |
| 42 | `routes/resend-verification` | `/:locale/resend-verification` | `app/routes/resend-verification.tsx` loader L10, headers L9 |
| 43 | `routes/settings` | `/:locale/settings` | `app/routes/settings.tsx` loader L15, headers L13 |
| 44 | `routes/settings-forum` | `/:locale/settings/forum` | `app/routes/settings-forum.tsx` loader L43, action L61, headers L33 |
| 45 | `routes/settings-user` | `/:locale/settings/user` | `app/routes/settings-user.tsx` loader L30, action L51, headers L28 |
| 46 | `routes/settings-account` | `/:locale/settings/account` | `app/routes/settings-account.tsx` loader L45, action L84, headers L30, meta L37 |
| 47 | `routes/settings-privacy` | `/:locale/settings/privacy` | `app/routes/settings-privacy.tsx` loader L23, action L55, headers L20, meta L21 |
| 48 | `routes/settings-administrator` | `/:locale/settings/administrator` | `app/routes/settings-administrator.tsx` loader L26, headers L24 |
| 49 | `routes/presence` | `/:locale/presence` | `app/routes/presence.ts` loader L12, action L16, headers L10 |
| 50 | `routes/notifications` | `/:locale/notifications` | `app/routes/notifications.tsx` loader L19, action L63, headers L13, meta L15 |
| 51 | `routes/mentions` | `/:locale/mentions` | `app/routes/mentions.ts` loader L14 |
| 52 | `routes/attention` | `/:locale/attention` | `app/routes/attention.tsx` loader L45, action L206, headers L25, meta L33 |
| 53 | `routes/tags` | `/:locale/tags` | `app/routes/tags.tsx` loader L19, headers L13, meta L8 |
| 54 | `routes/tag` | `/:locale/tags/:tagKey` | `app/routes/tag.tsx` loader L20, headers L14, meta L9 |
| 55 | `routes/admin-users` | `/:locale/admin/users` | `app/routes/admin-users.tsx` loader L8, headers L6, meta L6 |
| 56 | `routes/admin-measures` | `/:locale/admin/measures` | `app/routes/admin-measures.tsx` loader L16, action L48, shouldRevalidate L71, headers L14, meta L14 |
| 57 | `routes/admin-measure` | `/:locale/admin/measures/:measureId` | `app/routes/admin-measure.tsx` loader L15, action L32, shouldRevalidate L70, headers L13, meta L13 |
| 58 | `routes/admin-user` | `/:locale/admin/users/:userId` | `app/routes/admin-user.tsx` loader L13, headers L7, meta L7 |
| 59 | `routes/admin-forum` | `/:locale/admin/forum` | `app/routes/admin-forum.tsx` loader L7, action L5, headers L6, meta L6 |
| 60 | `routes/admin-forum-destinations` | `/:locale/admin/forum/destinations` | `app/routes/admin-forum-destinations.ts` loader L6, headers L5 |
| 61 | `routes/admin-topic-move` | `/:locale/admin/forum/topics/:topicId/move` | `app/routes/admin-topic-move.ts` loader L7, headers L6 |
| 62 | `routes/admin-forum-content` | `/:locale/admin/forum/content` | `app/routes/admin-forum-content.tsx` loader L18, headers L12, meta L10 |
| 63 | `routes/admin-category` | `/:locale/admin/forum/categories/:categoryId` | `app/routes/admin-category.tsx` loader L7, action L6, headers L5, meta L5 |
| 64 | `routes/admin-section` | `/:locale/admin/forum/sections/:sectionId` | `app/routes/admin-section.tsx` loader L7, action L6, headers L5, meta L5 |
| 65 | `routes/admin-topic` | `/:locale/admin/forum/topics/:topicId` | `app/routes/admin-topic.tsx` loader L17, headers L15, meta L15 |
| 66 | `routes/admin-forum-inspect` | `/:locale/admin/forum/topics/:topicId/inspect` | `app/routes/admin-forum-inspect.ts` loader L18, headers L8, meta L62 |
| 67 | `routes/admin-forum-hidden-attachment` | `/:locale/admin/forum/topics/:topicId/posts/:postId/attachments/:attachmentId` | `app/routes/admin-forum-hidden-attachment.ts` loader L22, headers L16 |
| 68 | `routes/admin-history` | `/:locale/admin/history` | `app/routes/admin-history.tsx` loader L12, headers L11, meta L11 |
| 69 | `routes/admin` | `/:locale/admin` | `app/routes/admin.tsx` loader L25, headers L14, meta L15 |
| 70 | `routes/super-admin` | `/:locale/super-admin` | `app/routes/super-admin.tsx` loader L9, headers L7, meta L8 |
| 71 | `routes/super-admin-monitoring` | `/:locale/super-admin/monitoring` | `app/routes/super-admin-monitoring.tsx` loader L6, headers L5, meta L5 |
| 72 | `routes/super-admin-system` | `/:locale/super-admin/monitoring/system` | `app/routes/super-admin-system.tsx` loader L11, headers L10, meta L10 |
| 73 | `routes/super-admin-accounts` | `/:locale/super-admin/monitoring/accounts` | `app/routes/super-admin-accounts.tsx` loader L6, headers L5, meta L5 |
| 74 | `routes/super-admin-security` | `/:locale/super-admin/monitoring/security` | `app/routes/super-admin-security.tsx` loader L6, headers L5, meta L5 |
| 75 | `routes/super-admin-forum` | `/:locale/super-admin/monitoring/forum` | `app/routes/super-admin-forum.tsx` loader L6, headers L5, meta L5 |
| 76 | `routes/super-admin-background` | `/:locale/super-admin/monitoring/background` | `app/routes/super-admin-background.tsx` loader L8, headers L7, meta L7 |
| 77 | `routes/super-admin-localization` | `/:locale/super-admin/monitoring/localization` | `app/routes/super-admin-localization.tsx` loader L8, headers L7, meta L7 |
| 78 | `routes/super-admin-integrations` | `/:locale/super-admin/monitoring/integrations` | `app/routes/super-admin-integrations.tsx` loader L8, headers L7, meta L7 |
| 79 | `routes/super-admin-data` | `/:locale/super-admin/monitoring/data` | `app/routes/super-admin-data.tsx` loader L8, headers L7, meta L7 |
| 80 | `routes/super-admin-files` | `/:locale/super-admin/monitoring/files` | `app/routes/super-admin-files.tsx` loader L8, headers L7, meta L7 |
| 81 | `routes/super-admin-administration` | `/:locale/super-admin/monitoring/administration` | `app/routes/super-admin-administration.tsx` loader L6, headers L5, meta L5 |
| 82 | `routes/super-admin-moderation` | `/:locale/super-admin/monitoring/moderation` | `app/routes/super-admin-moderation.tsx` loader L6, headers L5, meta L5 |
| 83 | `routes/super-admin-notifications` | `/:locale/super-admin/monitoring/notifications` | `app/routes/super-admin-notifications.tsx` loader L6, headers L5, meta L5 |
| 84 | `routes/super-admin-monitor-history` | `/:locale/super-admin/monitoring/:area/:monitorKey/history` | `app/routes/super-admin-monitor-history.tsx` loader L20, headers L18, meta L18 |
| 85 | `routes/super-admin-events` | `/:locale/super-admin/events` | `app/routes/super-admin-events.tsx` loader L14, headers L13, meta L13 |
| 86 | `routes/super-admin-infrastructure` | `/:locale/super-admin/infrastructure` | `app/routes/super-admin-infrastructure.tsx` loader L7, headers L6, meta L6 |
| 87 | `routes/authorization-admin` | `/:locale/admin/authorization` | `app/routes/authorization-admin.tsx` loader L43, action L60, headers L21, meta L21 |
| 88 | `routes/under-development` | `/:locale/under-development` | `app/routes/under-development.tsx` loader L10 |
| 89 | `routes/not-found` | `/:locale/*` | `app/routes/not-found.ts` loader L3 |
