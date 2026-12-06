Этот файл хранит стартовый покомпонентный census R2; классификация по пути не является содержательной проверкой.

# R2 — окончательный census архитектурной границы

Head #373 `9206ffe586479c1149f4409e4222490507a78136`; main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Сверка: 295 записей и 295 уникальных путей. Режим: source architecture assessment, не прохождение UI/CI. См. [итог R2](R2-RESULT.md).

- Workflow/script: 6
- Продуктовый shared seam: 42
- Тест/fixture: 73
- Продуктовый route: 44
- Preview runtime/build: 68
- Удаление legacy: 3
- DB/shared domain: 22
- DB-neutral contract/error: 19
- Production DB adapter: 16
- Config: 2

PATH-165/199/219 перенесены в тестовую инфраструктуру после проверки реальных consumers; PATH ID неизменны. Initial classification и поздние подтверждения хранятся раздельно по истории Git. 

| ID | Начальный класс | Путь | Изменение | Содержательная проверка |
|---|---|---|---|---|
| PATH-001 | Workflow/script | `.github/scripts/ci-exact-head.test.mjs` | added | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-002 | Workflow/script | `.github/scripts/ui-preview-publication.test.mjs` | added | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-003 | Workflow/script | `.github/scripts/ui-preview-source.mjs` | added | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-004 | Workflow/script | `.github/workflows/ci.yml` | modified | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-005 | Workflow/script | `.github/workflows/ui-preview-browser.yml` | added | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-006 | Workflow/script | `.github/workflows/ui-preview-pages.yml` | modified | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-007 | Продуктовый shared seam | `app/admin/access.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-008 | Продуктовый shared seam | `app/admin/forum.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-009 | Продуктовый shared seam | `app/admin/structure-actions.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-010 | Продуктовый shared seam | `app/admin/structure.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-011 | Продуктовый shared seam | `app/admin/topic.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-012 | Продуктовый shared seam | `app/admin/users.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-013 | Продуктовый shared seam | `app/admin/visibility-hide-form.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-014 | Продуктовый shared seam | `app/auth/account-security-view.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-015 | Продуктовый shared seam | `app/auth/auth-client.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-016 | Продуктовый shared seam | `app/auth/credential-creation-view.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-017 | Продуктовый shared seam | `app/auth/credential-recovery-client.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-018 | Продуктовый shared seam | `app/auth/provider-navigation.ts` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-019 | Продуктовый shared seam | `app/browser-address.ts` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-020 | Продуктовый shared seam | `app/complaints/appeal-review-view.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-021 | Продуктовый shared seam | `app/complaints/queue-presentation.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-022 | Продуктовый shared seam | `app/complaints/queue.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-023 | Тест/fixture | `app/complaints/review-view.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-024 | Продуктовый shared seam | `app/complaints/review-view.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-025 | Продуктовый shared seam | `app/forum/actions.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-026 | Тест/fixture | `app/forum/attachment-operation.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-027 | Тест/fixture | `app/forum/attachment-presentation.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-028 | Продуктовый shared seam | `app/forum/attachment-presentation.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-029 | Продуктовый shared seam | `app/forum/attachment-url.tsx` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-030 | Тест/fixture | `app/forum/content-generation-controls.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-031 | Продуктовый shared seam | `app/forum/content-generation-controls.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-032 | Тест/fixture | `app/forum/edit-recovery.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-033 | Продуктовый shared seam | `app/forum/editor-attachments.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-034 | Продуктовый shared seam | `app/forum/editor-permission.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-035 | Продуктовый shared seam | `app/forum/markdown-editor.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-036 | Тест/fixture | `app/forum/markdown.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-037 | Продуктовый shared seam | `app/forum/markdown.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-038 | Продуктовый shared seam | `app/forum/mutations.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-039 | Тест/fixture | `app/forum/public-read.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-040 | Продуктовый shared seam | `app/forum/read-availability.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-041 | Продуктовый shared seam | `app/forum/resource-download-link.tsx` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-042 | Продуктовый shared seam | `app/forum/topic-move.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-043 | Продуктовый shared seam | `app/forum/views.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-044 | Продуктовый shared seam | `app/forum/visibility-actions.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-045 | Продуктовый shared seam | `app/localization/content-generation-action.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-046 | Продуктовый shared seam | `app/localization/content-generation-error.ts` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-047 | Продуктовый shared seam | `app/localization/request-context.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-048 | Продуктовый shared seam | `app/measures/presentation.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-049 | Продуктовый shared seam | `app/measures/routes.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-050 | Продуктовый shared seam | `app/profile/sections.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-051 | Продуктовый shared seam | `app/root-document.ts` | added | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-052 | Продуктовый shared seam | `app/root.tsx` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-053 | Продуктовый route | `app/routes/admin-forum-hidden-attachment.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-054 | Продуктовый route | `app/routes/admin-history.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-055 | Продуктовый route | `app/routes/admin-topic.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-056 | Продуктовый route | `app/routes/admin-user.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-057 | Продуктовый route | `app/routes/admin.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-058 | Продуктовый route | `app/routes/attachment-download.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-059 | Продуктовый route | `app/routes/attachment-upload.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-060 | Продуктовый route | `app/routes/attention.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-061 | Продуктовый route | `app/routes/authorization-admin.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-062 | Продуктовый route | `app/routes/bookmarks.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-063 | Продуктовый route | `app/routes/category.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-064 | Продуктовый route | `app/routes/complaint-appeal-context.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-065 | Продуктовый route | `app/routes/complaint-appeal-review.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-066 | Продуктовый route | `app/routes/complaint-review-context.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-067 | Продуктовый route | `app/routes/complaint-review.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-068 | Продуктовый route | `app/routes/complaint-submit.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-069 | Продуктовый route | `app/routes/credential-sign-up.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-070 | Продуктовый route | `app/routes/filters.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-071 | Продуктовый route | `app/routes/home.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-072 | Продуктовый route | `app/routes/locale-boundary.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-073 | Продуктовый route | `app/routes/mentions.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-074 | Продуктовый route | `app/routes/notifications.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-075 | Продуктовый route | `app/routes/owner-deactivate.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-076 | Продуктовый route | `app/routes/post-edit.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-077 | Продуктовый route | `app/routes/presence.ts` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-078 | Продуктовый route | `app/routes/profile.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-079 | Продуктовый route | `app/routes/reset-password.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-080 | Продуктовый route | `app/routes/section.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-081 | Продуктовый route | `app/routes/settings-administrator.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-082 | Продуктовый route | `app/routes/settings-forum.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-083 | Продуктовый route | `app/routes/settings-privacy.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-084 | Продуктовый route | `app/routes/settings-user.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-085 | Продуктовый route | `app/routes/super-admin-background.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-086 | Продуктовый route | `app/routes/super-admin-data.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-087 | Продуктовый route | `app/routes/super-admin-events.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-088 | Продуктовый route | `app/routes/super-admin-files.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-089 | Продуктовый route | `app/routes/super-admin-integrations.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-090 | Продуктовый route | `app/routes/super-admin-localization.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-091 | Продуктовый route | `app/routes/super-admin-monitor-history.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-092 | Продуктовый route | `app/routes/super-admin-system.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-093 | Продуктовый route | `app/routes/super-admin.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-094 | Продуктовый route | `app/routes/topic.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-095 | Продуктовый route | `app/routes/unread.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-096 | Тест/fixture | `app/routes/verify-email.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-097 | Продуктовый route | `app/routes/verify-email.tsx` | modified | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-098 | Тест/fixture | `app/settings/shell.test.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-099 | Продуктовый shared seam | `app/styles.css` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-100 | Продуктовый shared seam | `app/super-admin/current-loader.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-101 | Продуктовый shared seam | `app/super-admin/native-loader.server.ts` | modified | Source scope assessed: [ledger](R2-VERESK-SEAMS.md) |
| PATH-102 | Preview runtime/build | `app/ui-preview/build-key.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-103 | Тест/fixture | `app/ui-preview/build/browser-graph.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-104 | Preview runtime/build | `app/ui-preview/build/browser-graph.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-105 | Тест/fixture | `app/ui-preview/build/import-error-seams.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-106 | Тест/fixture | `app/ui-preview/build/route-exports.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-107 | Preview runtime/build | `app/ui-preview/build/route-exports.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-108 | Тест/fixture | `app/ui-preview/build/route-manifest.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-109 | Preview runtime/build | `app/ui-preview/build/route-manifest.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-110 | Тест/fixture | `app/ui-preview/build/route-modules.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-111 | Preview runtime/build | `app/ui-preview/build/route-modules.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-112 | Тест/fixture | `app/ui-preview/build/source.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-113 | Preview runtime/build | `app/ui-preview/build/source.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-114 | Preview runtime/build | `app/ui-preview/controller.tsx` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-115 | Preview runtime/build | `app/ui-preview/main.tsx` | modified | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-116 | Тест/fixture | `app/ui-preview/p0/action-bridge.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-117 | Preview runtime/build | `app/ui-preview/p0/action-bridge.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-118 | Preview runtime/build | `app/ui-preview/p0/attachment-fixture.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-119 | Тест/fixture | `app/ui-preview/p0/attachment-lifetime.test.tsx` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-120 | Тест/fixture | `app/ui-preview/p0/attachment-urls.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-121 | Preview runtime/build | `app/ui-preview/p0/attachment-urls.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-122 | Тест/fixture | `app/ui-preview/p0/document.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-123 | Preview runtime/build | `app/ui-preview/p0/document.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-124 | Preview runtime/build | `app/ui-preview/p0/fixture.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-125 | Preview runtime/build | `app/ui-preview/p0/index.html` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-126 | Preview runtime/build | `app/ui-preview/p0/main.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-127 | Тест/fixture | `app/ui-preview/p0/pages-address.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-128 | Preview runtime/build | `app/ui-preview/p0/pages-address.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-129 | Тест/fixture | `app/ui-preview/p0/pages-location.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-130 | Preview runtime/build | `app/ui-preview/p0/pages-location.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-131 | Тест/fixture | `app/ui-preview/p0/request-context.test.tsx` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-132 | Тест/fixture | `app/ui-preview/p0/resource-transport.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-133 | Preview runtime/build | `app/ui-preview/p0/resource-transport.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-134 | Тест/fixture | `app/ui-preview/p0/route-adapter.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-135 | Preview runtime/build | `app/ui-preview/p0/route-adapter.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-136 | Тест/fixture | `app/ui-preview/p0/route-component.test.tsx` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-137 | Preview runtime/build | `app/ui-preview/p0/route-kind.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-138 | Preview runtime/build | `app/ui-preview/p0/routes.d.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-139 | Тест/fixture | `app/ui-preview/p0/screen-server.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-140 | Preview runtime/build | `app/ui-preview/p0/screen-server.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-141 | Preview runtime/build | `app/ui-preview/p0/vite.config.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-142 | Тест/fixture | `app/ui-preview/p0/xhr-transport.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-143 | Preview runtime/build | `app/ui-preview/p0/xhr-transport.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-144 | Тест/fixture | `app/ui-preview/p1/attachment-fixture.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-145 | Preview runtime/build | `app/ui-preview/p1/attachment-fixture.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-146 | Preview runtime/build | `app/ui-preview/p1/index.html` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-147 | Preview runtime/build | `app/ui-preview/p1/main.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-148 | Preview runtime/build | `app/ui-preview/p1/vite.config.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-149 | Тест/fixture | `app/ui-preview/p2/account-lifecycle.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-150 | Preview runtime/build | `app/ui-preview/p2/account-lifecycle.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-151 | Тест/fixture | `app/ui-preview/p2/account-security.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-152 | Preview runtime/build | `app/ui-preview/p2/account-security.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-153 | Тест/fixture | `app/ui-preview/p2/admin-capabilities.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-154 | Тест/fixture | `app/ui-preview/p2/attachment-state.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-155 | Preview runtime/build | `app/ui-preview/p2/attachment-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-156 | Тест/fixture | `app/ui-preview/p2/auth-http.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-157 | Тест/fixture | `app/ui-preview/p2/authorization-management.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-158 | Тест/fixture | `app/ui-preview/p2/authorization-read.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-159 | Preview runtime/build | `app/ui-preview/p2/authorization-read.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-160 | Тест/fixture | `app/ui-preview/p2/authorization-targeted.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-161 | Тест/fixture | `app/ui-preview/p2/authorization-writers.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-162 | Тест/fixture | `app/ui-preview/p2/complaint-capabilities.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-163 | Preview runtime/build | `app/ui-preview/p2/complaints-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-164 | Тест/fixture | `app/ui-preview/p2/context-inventory.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-165 | Тест/fixture | `app/ui-preview/p2/context-inventory.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-166 | Тест/fixture | `app/ui-preview/p2/credential-lifecycle.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-167 | Preview runtime/build | `app/ui-preview/p2/credential-lifecycle.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-168 | Тест/fixture | `app/ui-preview/p2/credential-sign-in.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-169 | Тест/fixture | `app/ui-preview/p2/domain-facts.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-170 | Preview runtime/build | `app/ui-preview/p2/domain-facts.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-171 | Тест/fixture | `app/ui-preview/p2/forum-capabilities.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-172 | Preview runtime/build | `app/ui-preview/p2/forum-other-writer.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-173 | Preview runtime/build | `app/ui-preview/p2/forum-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-174 | Preview runtime/build | `app/ui-preview/p2/forum-writer.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-175 | Тест/fixture | `app/ui-preview/p2/google-auth.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-176 | Preview runtime/build | `app/ui-preview/p2/google-auth.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-177 | Preview runtime/build | `app/ui-preview/p2/help-reader.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-178 | Preview runtime/build | `app/ui-preview/p2/hidden-queue.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-179 | Тест/fixture | `app/ui-preview/p2/localization-capabilities.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-180 | Preview runtime/build | `app/ui-preview/p2/localization-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-181 | Preview runtime/build | `app/ui-preview/p2/measure-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-182 | Тест/fixture | `app/ui-preview/p2/owner-capabilities.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-183 | Preview runtime/build | `app/ui-preview/p2/owner-data.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-184 | Preview runtime/build | `app/ui-preview/p2/owner-files.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-185 | Preview runtime/build | `app/ui-preview/p2/owner-history.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-186 | Preview runtime/build | `app/ui-preview/p2/owner-integrations.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-187 | Preview runtime/build | `app/ui-preview/p2/owner-localization.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-188 | Preview runtime/build | `app/ui-preview/p2/owner-native.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-189 | Preview runtime/build | `app/ui-preview/p2/owner-overview.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-190 | Preview runtime/build | `app/ui-preview/p2/owner-profile.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-191 | Тест/fixture | `app/ui-preview/p2/owner-system.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-192 | Preview runtime/build | `app/ui-preview/p2/owner-system.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-193 | Тест/fixture | `app/ui-preview/p2/password-change.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-194 | Тест/fixture | `app/ui-preview/p2/public-read-context.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-195 | Preview runtime/build | `app/ui-preview/p2/public-read-context.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-196 | Тест/fixture | `app/ui-preview/p2/raw-baseline.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-197 | Preview runtime/build | `app/ui-preview/p2/raw-baseline.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-198 | Тест/fixture | `app/ui-preview/p2/registration-sign-up.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-199 | Тест/fixture | `app/ui-preview/p2/registration-test-support.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-200 | Preview runtime/build | `app/ui-preview/p2/request-attempts.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-201 | Тест/fixture | `app/ui-preview/p2/request-boundaries.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-202 | Preview runtime/build | `app/ui-preview/p2/request-mail.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-203 | Тест/fixture | `app/ui-preview/p2/scenario-profile.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-204 | Preview runtime/build | `app/ui-preview/p2/scenario-profile.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-205 | Тест/fixture | `app/ui-preview/p2/session-context.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-206 | Preview runtime/build | `app/ui-preview/p2/session-context.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-207 | Тест/fixture | `app/ui-preview/p2/session-revocation.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-208 | Тест/fixture | `app/ui-preview/p2/settings-persistence.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-209 | Preview runtime/build | `app/ui-preview/p2/settings-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-210 | Preview runtime/build | `app/ui-preview/p2/structure-state.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-211 | Тест/fixture | `app/ui-preview/p3/forum-interactions.test.tsx` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-212 | Тест/fixture | `app/ui-preview/p3/preview-mail.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-213 | Preview runtime/build | `app/ui-preview/p3/preview-mail.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-214 | Тест/fixture | `app/ui-preview/p3/provider-navigation.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-215 | Preview runtime/build | `app/ui-preview/p3/provider-navigation.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-216 | Preview runtime/build | `app/ui-preview/p3/request-lifecycle.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-217 | Preview runtime/build | `app/ui-preview/p3/resource-download.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-218 | Тест/fixture | `app/ui-preview/p3/route-inventory.test.ts` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-219 | Тест/fixture | `app/ui-preview/p3/route-inventory.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-220 | Preview runtime/build | `app/ui-preview/p3/runtime.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-221 | Preview runtime/build | `app/ui-preview/p3/scenarios.ts` | added | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-222 | Удаление legacy | `app/ui-preview/preview-app.test.tsx` | removed | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-223 | Удаление legacy | `app/ui-preview/preview-app.tsx` | removed | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-224 | Удаление legacy | `app/ui-preview/preview-i18n.ts` | removed | Source scope assessed: [ledger](R2-RUNA-ROUTES.md) |
| PATH-225 | Preview runtime/build | `app/ui-preview/preview.css` | modified | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-226 | Preview runtime/build | `app/ui-preview/vite.config.ts` | modified | Source scope assessed: [ledger](R2-TAKT-PREVIEW.md) |
| PATH-227 | DB/shared domain | `db/account-state-errors.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-228 | DB/shared domain | `db/account-state.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-229 | DB-neutral contract/error | `db/admin-forum-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-230 | DB-neutral contract/error | `db/admin-history-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-231 | DB-neutral contract/error | `db/admin-users-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-232 | DB-neutral contract/error | `db/attachment-draft-generation.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-233 | DB-neutral contract/error | `db/authorization-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-234 | DB/shared domain | `db/authorization-repository.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-235 | DB/shared domain | `db/authorization-service.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-236 | DB-neutral contract/error | `db/complaint-storage-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-237 | DB/shared domain | `db/complaints-repository.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-238 | DB/shared domain | `db/complaints-service.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-239 | DB/shared domain | `db/forum-attachment-errors.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-240 | DB-neutral contract/error | `db/forum-attachment-id.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-241 | DB/shared domain | `db/forum-attachments.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-242 | DB/shared domain | `db/forum-errors.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-243 | DB/shared domain | `db/forum-repository.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) · [EOF](R2-FORUM-REPOSITORY-EOF.md) |
| PATH-244 | DB/shared domain | `db/forum-service.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-245 | DB-neutral contract/error | `db/forum-storage-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-246 | DB-neutral contract/error | `db/forum-structure-contract.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-247 | DB/shared domain | `db/forum-structure.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-248 | Production DB adapter | `db/hyperdrive-admin-forum.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-249 | Production DB adapter | `db/hyperdrive-admin-history.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-250 | Production DB adapter | `db/hyperdrive-admin-users.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-251 | Production DB adapter | `db/hyperdrive-complaints.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-252 | Production DB adapter | `db/hyperdrive-forum-attachments.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-253 | Production DB adapter | `db/hyperdrive-forum-structure-reader.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-254 | Production DB adapter | `db/hyperdrive-forum-structure-writer.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-255 | Production DB adapter | `db/hyperdrive-forum.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-256 | Production DB adapter | `db/hyperdrive-owner-account-lifecycle.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-257 | Production DB adapter | `db/hyperdrive-owner-profile.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-258 | Production DB adapter | `db/hyperdrive-owner-system.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-259 | Production DB adapter | `db/hyperdrive-registration-settings.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-260 | Production DB adapter | `db/hyperdrive-topic-move.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-261 | Production DB adapter | `db/hyperdrive-user-locale.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-262 | Production DB adapter | `db/hyperdrive-user-measures.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-263 | Production DB adapter | `db/hyperdrive-user-privacy.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-264 | DB-neutral contract/error | `db/owner-account-lifecycle-contract.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-265 | DB/shared domain | `db/owner-account-lifecycle.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-266 | DB-neutral contract/error | `db/owner-overview-catalog.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-267 | DB/shared domain | `db/owner-overview-monitoring.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-268 | DB/shared domain | `db/owner-profile-errors.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-269 | DB-neutral contract/error | `db/owner-profile-session-cursor.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-270 | DB-neutral contract/error | `db/owner-system-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-271 | DB/shared domain | `db/owner-user-history.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-272 | DB/shared domain | `db/owner-user-profile.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-273 | DB-neutral contract/error | `db/registration-settings-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-274 | DB/shared domain | `db/registration-settings.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-275 | DB/shared domain | `db/structure-browse.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-276 | DB-neutral contract/error | `db/topic-move-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-277 | DB-neutral contract/error | `db/user-locale-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-278 | DB-neutral contract/error | `db/user-measure-policy.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-279 | DB/shared domain | `db/user-measure-service.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-280 | DB-neutral contract/error | `db/user-measures-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-281 | DB/shared domain | `db/user-measures.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-282 | DB-neutral contract/error | `db/user-privacy-error.ts` | added | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-283 | DB/shared domain | `db/user-privacy.ts` | modified | Source scope assessed: [ledger](R2-SEVER-DB.md) |
| PATH-284 | Config | `package.json` | modified | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
| PATH-285 | Тест/fixture | `tests/browser/responsive/check.py` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-286 | Тест/fixture | `tests/browser/responsive/history.tsx` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-287 | Тест/fixture | `tests/browser/responsive/main.tsx` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-288 | Тест/fixture | `tests/browser/responsive/README.md` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-289 | Тест/fixture | `tests/browser/responsive/vite.config.mjs` | modified | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-290 | Тест/fixture | `tests/browser/ui-preview-p0/check.py` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-291 | Тест/fixture | `tests/browser/ui-preview-p1/check.py` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-292 | Тест/fixture | `tests/browser/ui-preview-p4/anti_drift.py` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) · [Qualification](R2-CONSOLIDATION.md) |
| PATH-293 | Тест/fixture | `tests/browser/ui-preview-p4/check.py` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-294 | Тест/fixture | `tests/browser/ui-preview-p4/host.py` | added | Source scope assessed: [ledger](R2-SITO-TESTS.md) |
| PATH-295 | Config | `tsconfig.node.json` | modified | Source scope assessed: [ledger](R2-ISKRA-WORKFLOWS.md) |
