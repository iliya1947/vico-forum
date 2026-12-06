Этот файл хранит новый exact-head реестр каждого export в исходных модулях маршрутов; это не запуск браузера.

# R3 — 87 модулей: исходные exports и классификация

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`, [дерево routes](R3-ROUTES.md). Прочитаны 86/86 указанных module files и implicit root. Раздача и независимые обзоры: Руна (L4–25), Вереск (L26–47), Север (L48–69), Сито (L70–89), Искра (root и общая сверка). Не использовано ни одной строки прежних #369 R3 как нового доказательства. Отметка значения и строки относятся к самому module (не к строке app/routes.ts).

- Роли: Root=1, Document alias=3, HTTP resource=15, Screen=67, Wildcard 404=1.
- Экспорты: Layout=1, D=68, L=86, A=29, helper=6, middleware=1, Meta=46, H=77, E=62, CA=3, SR=6, handle=2; ещё 3 explicit type-only в profile. Нет named Component, clientLoader, clientMiddleware, links или неизвестных текущих runtime exports.
- Ключ: D/default, L/loader, A/action, CA/clientAction, M/middleware, H/headers, Meta/meta, E/ErrorBoundary, SR/shouldRevalidate. helper — известный named export, не самостоятельный Framework handler.
- Document aliases: locale-negotiation (explicit root case, no handle), post-edit и admin-user (documentNavigation handle). Это loader-only переходы, не отдельные UI views. Auth/attachment/API endpoints — настоящие resources. `*` not-found — 404 не «резервный экран». `.ts` в admin-topic-move и admin-forum-inspect не делает их resources — re-export настоящего default screen. Protected loader, status и redirect остаются исходными.
- Alias проверки: category/section/topic actual action handlers и настоящие editor client actions, measure revalidate re-exports, re-export метаданных/заголовков Admin и Owner, reset-password переиспользует существующие loader/headers. Типы и импортированный, но не экспортируемый helper не стали route methods.
- Preview принимает названия H, но не копирует host/Framework SSR headers-hook как Data Router property. Нужно отдельно квалифицировать local handler-response headers и отсутствие Framework wire aggregation, не считать preview доказательством SSR headers, браузерной cache/privacy политики или deployed transport.

| app/routes.ts line | ID | Module | Роль | Экспорты и строки |
|---|---|---|---|---|
| implicit | `root` | `app/root.tsx` | Root | Layout7, D32 |
| 4 | `routes/locale-negotiation` | `app/routes/locale-negotiation.ts` | Document alias | L6 |
| 5 | `routes/auth-api` | `app/routes/auth-api.ts` | HTTP resource | L13, A14 |
| 6 | `routes/attachment-upload` | `app/routes/attachment-upload.ts` | HTTP resource | L139, A155 |
| 7 | `routes/attachment-download` | `app/routes/attachment-download.ts` | HTTP resource | L27, helper65 |
| 8 | `routes/api` | `app/routes/api.ts` | HTTP resource | L1, A5 |
| 9 | `routes/locale-boundary` | `app/routes/locale-boundary.tsx` | Screen | middleware64, L74, D195 |
| 10 | `routes/home` | `app/routes/home.tsx` | Screen | Meta10, helper15, H16, L18, D32, E37 |
| 11 | `routes/category` | `app/routes/category.tsx` | Screen | A22, H25, L56, D196, E219, CA221 |
| 12 | `routes/section` | `app/routes/section.tsx` | Screen | A15, H18, L31, D74, E80, CA82 |
| 13 | `routes/topic` | `app/routes/topic.tsx` | Screen | A38, H44, L58, D316, E322, CA330 |
| 14 | `routes/complaint-submit` | `app/routes/complaint-submit.ts` | HTTP resource | H16, L22, A30 |
| 15 | `routes/complaint-priority-settings` | `app/routes/complaint-priority-settings.tsx` | Screen | H10, L11, A19, D34, E35 |
| 16 | `routes/complaint-triage` | `app/routes/complaint-triage.tsx` | Screen | H9, L10, A16, D26, E27 |
| 17 | `routes/complaint-activity` | `app/routes/complaint-activity.ts` | HTTP resource | H6, L7, A8 |
| 18 | `routes/complaint-review` | `app/routes/complaint-review.tsx` | Screen | H13, SR14, L19, A38, D71, E72 |
| 19 | `routes/complaint-history` | `app/routes/complaint-history.tsx` | Screen | H8, L9, D17, E18 |
| 20 | `routes/complaint-result` | `app/routes/complaint-result.tsx` | Screen | H11, SR12, L16, A25, D37, E81 |
| 21 | `routes/complaint-appeal-review` | `app/routes/complaint-appeal-review.tsx` | Screen | H12, SR13, L17, A37, D49, E50 |
| 22 | `routes/complaint-appeal-context` | `app/routes/complaint-appeal-context.ts` | HTTP resource | H8, L9 |
| 23 | `routes/complaint-appeal-evidence` | `app/routes/complaint-appeal-evidence.ts` | HTTP resource | H7, L8 |
| 24 | `routes/complaint-review-context` | `app/routes/complaint-review-context.ts` | HTTP resource | H9, L10 |
| 25 | `routes/complaint-review-evidence` | `app/routes/complaint-review-evidence.ts` | HTTP resource | H9, L15 |
| 26 | `routes/post-edit` | `app/routes/post-edit.ts` | Document alias | handle11, H14, L20, E36 |
| 27 | `routes/search` | `app/routes/search.tsx` | Screen | Meta10, H15, L21, D55, E60 |
| 28 | `routes/popular` | `app/routes/popular.tsx` | Screen | Meta9, H14, L20, D48, E53 |
| 29 | `routes/unanswered` | `app/routes/unanswered.tsx` | Screen | Meta10, H15, L21, D44, E49 |
| 30 | `routes/unread` | `app/routes/unread.tsx` | Screen | Meta10, H15, L17, D50, E55 |
| 31 | `routes/bookmarks` | `app/routes/bookmarks.tsx` | Screen | H13, Meta19, helper24, L45, D81, E86 |
| 32 | `routes/filters` | `app/routes/filters.tsx` | Screen | H11, Meta16, helper18, L40, D85, E88 |
| 33 | `routes/profile` | `app/routes/profile.tsx` | Screen | H23, Meta24, L26, A65, D132, E135, type19–21 |
| 34 | `routes/owner-deactivate` | `app/routes/owner-deactivate.ts` | HTTP resource | H14, L74, A78 |
| 35 | `routes/account-measures` | `app/routes/account-measures.tsx` | Screen | H10, Meta11, L21, D30, E33 |
| 36 | `routes/account-measure` | `app/routes/account-measure.tsx` | Screen | H13, Meta14, L24, A33, D49, E52, SR54 |
| 37 | `routes/credential-sign-in` | `app/routes/credential-sign-in.tsx` | Screen | H6, L8, D20 |
| 38 | `routes/credential-sign-up` | `app/routes/credential-sign-up.tsx` | Screen | H8, L10, D33 |
| 39 | `routes/forgot-password` | `app/routes/forgot-password.tsx` | Screen | H9, L10, D16 |
| 40 | `routes/reset-password` | `app/routes/reset-password.tsx` | Screen | H8, L8, D10 |
| 41 | `routes/verify-email` | `app/routes/verify-email.tsx` | Screen | H9, L10, D19 |
| 42 | `routes/resend-verification` | `app/routes/resend-verification.tsx` | Screen | H9, L10, D17 |
| 43 | `routes/settings` | `app/routes/settings.tsx` | Screen | helper12, H13, L15, D24, E43 |
| 44 | `routes/settings-forum` | `app/routes/settings-forum.tsx` | Screen | H33, L43, A61, D139, E150 |
| 45 | `routes/settings-user` | `app/routes/settings-user.tsx` | Screen | H28, L30, A51, D92, E197 |
| 46 | `routes/settings-account` | `app/routes/settings-account.tsx` | Screen | H30, Meta37, L45, A84, D152, E246 |
| 47 | `routes/settings-privacy` | `app/routes/settings-privacy.tsx` | Screen | H20, Meta21, L23, A55, D114, E134 |
| 48 | `routes/settings-administrator` | `app/routes/settings-administrator.tsx` | Screen | H24, L26, D88, E173 |
| 49 | `routes/presence` | `app/routes/presence.ts` | HTTP resource | helper9, H10, L12, A16 |
| 50 | `routes/notifications` | `app/routes/notifications.tsx` | Screen | H13, Meta15, L19, A63, D108, E113 |
| 51 | `routes/mentions` | `app/routes/mentions.ts` | HTTP resource | L14 |
| 52 | `routes/attention` | `app/routes/attention.tsx` | Screen | H25, Meta33, L45, A206, D277, E281 |
| 53 | `routes/tags` | `app/routes/tags.tsx` | Screen | Meta8, H13, L19, D29, E34 |
| 54 | `routes/tag` | `app/routes/tag.tsx` | Screen | Meta9, H14, L20, D42, E47 |
| 55 | `routes/admin-users` | `app/routes/admin-users.tsx` | Screen | H6, Meta6, L8, D26, E29 |
| 56 | `routes/admin-measures` | `app/routes/admin-measures.tsx` | Screen | H14, Meta14, L16, A48, D66, E69, SR71 |
| 57 | `routes/admin-measure` | `app/routes/admin-measure.tsx` | Screen | H13, Meta13, L15, A32, D65, E68, SR70 |
| 58 | `routes/admin-user` | `app/routes/admin-user.tsx` | Document alias | H7, Meta7, handle10, L13, E29 |
| 59 | `routes/admin-forum` | `app/routes/admin-forum.tsx` | Screen | A5, H6, Meta6, L7, D13, E14 |
| 60 | `routes/admin-forum-destinations` | `app/routes/admin-forum-destinations.ts` | HTTP resource | H5, L6 |
| 61 | `routes/admin-topic-move` | `app/routes/admin-topic-move.ts` | Screen | H6, L7, D24, E25 |
| 62 | `routes/admin-forum-content` | `app/routes/admin-forum-content.tsx` | Screen | Meta10, H12, L18, D38, E83 |
| 63 | `routes/admin-category` | `app/routes/admin-category.tsx` | Screen | H5, Meta5, A6, L7, D14, E15 |
| 64 | `routes/admin-section` | `app/routes/admin-section.tsx` | Screen | H5, Meta5, A6, L7, D14, E15 |
| 65 | `routes/admin-topic` | `app/routes/admin-topic.tsx` | Screen | H15, Meta15, L17, D126, E129 |
| 66 | `routes/admin-forum-inspect` | `app/routes/admin-forum-inspect.ts` | Screen | H8, L18, D61, Meta62, E63 |
| 67 | `routes/admin-forum-hidden-attachment` | `app/routes/admin-forum-hidden-attachment.ts` | HTTP resource | H16, L22 |
| 68 | `routes/admin-history` | `app/routes/admin-history.tsx` | Screen | H11, Meta11, L12, D24, E38 |
| 69 | `routes/admin` | `app/routes/admin.tsx` | Screen | H14, Meta15, L25, D44, E45 |
| 70 | `routes/super-admin` | `app/routes/super-admin.tsx` | Screen | H7, Meta8, L9, D19, E23 |
| 71 | `routes/super-admin-monitoring` | `app/routes/super-admin-monitoring.tsx` | Screen | H5, Meta5, L6, D10, E13 |
| 72 | `routes/super-admin-system` | `app/routes/super-admin-system.tsx` | Screen | H10, Meta10, L11, D21, E35 |
| 73 | `routes/super-admin-accounts` | `app/routes/super-admin-accounts.tsx` | Screen | H5, Meta5, L6, D9, E12 |
| 74 | `routes/super-admin-security` | `app/routes/super-admin-security.tsx` | Screen | H5, Meta5, L6, D9, E12 |
| 75 | `routes/super-admin-forum` | `app/routes/super-admin-forum.tsx` | Screen | H5, Meta5, L6, D9, E10 |
| 76 | `routes/super-admin-background` | `app/routes/super-admin-background.tsx` | Screen | H7, Meta7, L8, D20, E21 |
| 77 | `routes/super-admin-localization` | `app/routes/super-admin-localization.tsx` | Screen | H7, Meta7, L8, D19, E20 |
| 78 | `routes/super-admin-integrations` | `app/routes/super-admin-integrations.tsx` | Screen | H7, Meta7, L8, D14, E15 |
| 79 | `routes/super-admin-data` | `app/routes/super-admin-data.tsx` | Screen | H7, Meta7, L8, D14, E15 |
| 80 | `routes/super-admin-files` | `app/routes/super-admin-files.tsx` | Screen | H7, Meta7, L8, D18, E19 |
| 81 | `routes/super-admin-administration` | `app/routes/super-admin-administration.tsx` | Screen | H5, Meta5, L6, D9, E10 |
| 82 | `routes/super-admin-moderation` | `app/routes/super-admin-moderation.tsx` | Screen | H5, Meta5, L6, D9, E10 |
| 83 | `routes/super-admin-notifications` | `app/routes/super-admin-notifications.tsx` | Screen | H5, Meta5, L6, D9, E10 |
| 84 | `routes/super-admin-monitor-history` | `app/routes/super-admin-monitor-history.tsx` | Screen | H18, Meta18, L20, D44, E58 |
| 85 | `routes/super-admin-events` | `app/routes/super-admin-events.tsx` | Screen | H13, Meta13, L14, D27, E35 |
| 86 | `routes/super-admin-infrastructure` | `app/routes/super-admin-infrastructure.tsx` | Screen | H6, Meta6, L7, D11, E21 |
| 87 | `routes/authorization-admin` | `app/routes/authorization-admin.tsx` | Screen | H21, Meta21, L43, A60, E97, D99 |
| 88 | `routes/under-development` | `app/routes/under-development.tsx` | Screen | L10, D28 |
| 89 | `routes/not-found` | `app/routes/not-found.ts` | Wildcard 404 | E1, L3 |
