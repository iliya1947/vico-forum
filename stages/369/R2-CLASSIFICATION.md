Этот файл хранит стартовый покомпонентный census R2; классификация по пути не является содержательной проверкой.

# R2 — архитектурные границы и каждый changed path, в работе

Head #373 `9206ffe586479c1149f4409e4222490507a78136`; main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Сверка: 295 строк и 295 уникальных путей из [реестра baseline](PATHS.md). Ни один путь ещё не закрыт по содержимому.

- Workflow/script: 6
- Продуктовый shared seam: 42
- Тест/fixture: 70
- Продуктовый route: 44
- Preview runtime/build: 71
- Удаление legacy: 3
- DB/shared domain: 22
- DB-neutral contract/error: 19
- Production DB adapter: 16
- Config: 2

Первичная классификация выполнена по каталогам, сигнатурам тестов и виду изменения; она должна быть подтверждена чтением каждого файла/удалённого контракта и его итогового diff. При расхождении реклассифицировать с доказательством. Для каждого пути заполнять связь с REQ, фактический эффект, production default, material reverse consumers и что осталось. Удалённые файлы проверяются по исходной стороне diff и по отсутствию оставшихся callers. Не переходить к R3, пока не закрыт весь обязательный R2.

| ID | Начальный класс | Путь | Изменение | Содержательная проверка |
|---|---|---|---|---|
| PATH-001 | Workflow/script | `.github/scripts/ci-exact-head.test.mjs` | added | UNREVIEWED |
| PATH-002 | Workflow/script | `.github/scripts/ui-preview-publication.test.mjs` | added | UNREVIEWED |
| PATH-003 | Workflow/script | `.github/scripts/ui-preview-source.mjs` | added | UNREVIEWED |
| PATH-004 | Workflow/script | `.github/workflows/ci.yml` | modified | UNREVIEWED |
| PATH-005 | Workflow/script | `.github/workflows/ui-preview-browser.yml` | added | UNREVIEWED |
| PATH-006 | Workflow/script | `.github/workflows/ui-preview-pages.yml` | modified | UNREVIEWED |
| PATH-007 | Продуктовый shared seam | `app/admin/access.server.ts` | modified | UNREVIEWED |
| PATH-008 | Продуктовый shared seam | `app/admin/forum.server.ts` | modified | UNREVIEWED |
| PATH-009 | Продуктовый shared seam | `app/admin/structure-actions.server.ts` | modified | UNREVIEWED |
| PATH-010 | Продуктовый shared seam | `app/admin/structure.server.ts` | modified | UNREVIEWED |
| PATH-011 | Продуктовый shared seam | `app/admin/topic.tsx` | modified | UNREVIEWED |
| PATH-012 | Продуктовый shared seam | `app/admin/users.server.ts` | modified | UNREVIEWED |
| PATH-013 | Продуктовый shared seam | `app/admin/visibility-hide-form.tsx` | modified | UNREVIEWED |
| PATH-014 | Продуктовый shared seam | `app/auth/account-security-view.tsx` | modified | UNREVIEWED |
| PATH-015 | Продуктовый shared seam | `app/auth/auth-client.ts` | modified | UNREVIEWED |
| PATH-016 | Продуктовый shared seam | `app/auth/credential-creation-view.tsx` | modified | UNREVIEWED |
| PATH-017 | Продуктовый shared seam | `app/auth/credential-recovery-client.ts` | modified | UNREVIEWED |
| PATH-018 | Продуктовый shared seam | `app/auth/provider-navigation.ts` | added | UNREVIEWED |
| PATH-019 | Продуктовый shared seam | `app/browser-address.ts` | added | UNREVIEWED |
| PATH-020 | Продуктовый shared seam | `app/complaints/appeal-review-view.tsx` | modified | UNREVIEWED |
| PATH-021 | Продуктовый shared seam | `app/complaints/queue-presentation.server.ts` | modified | UNREVIEWED |
| PATH-022 | Продуктовый shared seam | `app/complaints/queue.server.ts` | modified | UNREVIEWED |
| PATH-023 | Тест/fixture | `app/complaints/review-view.test.tsx` | modified | UNREVIEWED |
| PATH-024 | Продуктовый shared seam | `app/complaints/review-view.tsx` | modified | UNREVIEWED |
| PATH-025 | Продуктовый shared seam | `app/forum/actions.server.ts` | modified | UNREVIEWED |
| PATH-026 | Тест/fixture | `app/forum/attachment-operation.test.tsx` | modified | UNREVIEWED |
| PATH-027 | Тест/fixture | `app/forum/attachment-presentation.test.tsx` | modified | UNREVIEWED |
| PATH-028 | Продуктовый shared seam | `app/forum/attachment-presentation.tsx` | modified | UNREVIEWED |
| PATH-029 | Продуктовый shared seam | `app/forum/attachment-url.tsx` | added | UNREVIEWED |
| PATH-030 | Тест/fixture | `app/forum/content-generation-controls.test.tsx` | modified | UNREVIEWED |
| PATH-031 | Продуктовый shared seam | `app/forum/content-generation-controls.tsx` | modified | UNREVIEWED |
| PATH-032 | Тест/fixture | `app/forum/edit-recovery.test.tsx` | modified | UNREVIEWED |
| PATH-033 | Продуктовый shared seam | `app/forum/editor-attachments.tsx` | modified | UNREVIEWED |
| PATH-034 | Продуктовый shared seam | `app/forum/editor-permission.server.ts` | modified | UNREVIEWED |
| PATH-035 | Продуктовый shared seam | `app/forum/markdown-editor.tsx` | modified | UNREVIEWED |
| PATH-036 | Тест/fixture | `app/forum/markdown.test.tsx` | modified | UNREVIEWED |
| PATH-037 | Продуктовый shared seam | `app/forum/markdown.tsx` | modified | UNREVIEWED |
| PATH-038 | Продуктовый shared seam | `app/forum/mutations.server.ts` | modified | UNREVIEWED |
| PATH-039 | Тест/fixture | `app/forum/public-read.test.tsx` | modified | UNREVIEWED |
| PATH-040 | Продуктовый shared seam | `app/forum/read-availability.server.ts` | modified | UNREVIEWED |
| PATH-041 | Продуктовый shared seam | `app/forum/resource-download-link.tsx` | added | UNREVIEWED |
| PATH-042 | Продуктовый shared seam | `app/forum/topic-move.server.ts` | modified | UNREVIEWED |
| PATH-043 | Продуктовый shared seam | `app/forum/views.tsx` | modified | UNREVIEWED |
| PATH-044 | Продуктовый shared seam | `app/forum/visibility-actions.server.ts` | modified | UNREVIEWED |
| PATH-045 | Продуктовый shared seam | `app/localization/content-generation-action.server.ts` | modified | UNREVIEWED |
| PATH-046 | Продуктовый shared seam | `app/localization/content-generation-error.ts` | added | UNREVIEWED |
| PATH-047 | Продуктовый shared seam | `app/localization/request-context.ts` | modified | UNREVIEWED |
| PATH-048 | Продуктовый shared seam | `app/measures/presentation.server.ts` | modified | UNREVIEWED |
| PATH-049 | Продуктовый shared seam | `app/measures/routes.server.ts` | modified | UNREVIEWED |
| PATH-050 | Продуктовый shared seam | `app/profile/sections.server.ts` | modified | UNREVIEWED |
| PATH-051 | Продуктовый shared seam | `app/root-document.ts` | added | UNREVIEWED |
| PATH-052 | Продуктовый shared seam | `app/root.tsx` | modified | UNREVIEWED |
| PATH-053 | Продуктовый route | `app/routes/admin-forum-hidden-attachment.ts` | modified | UNREVIEWED |
| PATH-054 | Продуктовый route | `app/routes/admin-history.tsx` | modified | UNREVIEWED |
| PATH-055 | Продуктовый route | `app/routes/admin-topic.tsx` | modified | UNREVIEWED |
| PATH-056 | Продуктовый route | `app/routes/admin-user.tsx` | modified | UNREVIEWED |
| PATH-057 | Продуктовый route | `app/routes/admin.tsx` | modified | UNREVIEWED |
| PATH-058 | Продуктовый route | `app/routes/attachment-download.ts` | modified | UNREVIEWED |
| PATH-059 | Продуктовый route | `app/routes/attachment-upload.ts` | modified | UNREVIEWED |
| PATH-060 | Продуктовый route | `app/routes/attention.tsx` | modified | UNREVIEWED |
| PATH-061 | Продуктовый route | `app/routes/authorization-admin.tsx` | modified | UNREVIEWED |
| PATH-062 | Продуктовый route | `app/routes/bookmarks.tsx` | modified | UNREVIEWED |
| PATH-063 | Продуктовый route | `app/routes/category.tsx` | modified | UNREVIEWED |
| PATH-064 | Продуктовый route | `app/routes/complaint-appeal-context.ts` | modified | UNREVIEWED |
| PATH-065 | Продуктовый route | `app/routes/complaint-appeal-review.tsx` | modified | UNREVIEWED |
| PATH-066 | Продуктовый route | `app/routes/complaint-review-context.ts` | modified | UNREVIEWED |
| PATH-067 | Продуктовый route | `app/routes/complaint-review.tsx` | modified | UNREVIEWED |
| PATH-068 | Продуктовый route | `app/routes/complaint-submit.ts` | modified | UNREVIEWED |
| PATH-069 | Продуктовый route | `app/routes/credential-sign-up.tsx` | modified | UNREVIEWED |
| PATH-070 | Продуктовый route | `app/routes/filters.tsx` | modified | UNREVIEWED |
| PATH-071 | Продуктовый route | `app/routes/home.tsx` | modified | UNREVIEWED |
| PATH-072 | Продуктовый route | `app/routes/locale-boundary.tsx` | modified | UNREVIEWED |
| PATH-073 | Продуктовый route | `app/routes/mentions.ts` | modified | UNREVIEWED |
| PATH-074 | Продуктовый route | `app/routes/notifications.tsx` | modified | UNREVIEWED |
| PATH-075 | Продуктовый route | `app/routes/owner-deactivate.ts` | modified | UNREVIEWED |
| PATH-076 | Продуктовый route | `app/routes/post-edit.ts` | modified | UNREVIEWED |
| PATH-077 | Продуктовый route | `app/routes/presence.ts` | modified | UNREVIEWED |
| PATH-078 | Продуктовый route | `app/routes/profile.tsx` | modified | UNREVIEWED |
| PATH-079 | Продуктовый route | `app/routes/reset-password.tsx` | modified | UNREVIEWED |
| PATH-080 | Продуктовый route | `app/routes/section.tsx` | modified | UNREVIEWED |
| PATH-081 | Продуктовый route | `app/routes/settings-administrator.tsx` | modified | UNREVIEWED |
| PATH-082 | Продуктовый route | `app/routes/settings-forum.tsx` | modified | UNREVIEWED |
| PATH-083 | Продуктовый route | `app/routes/settings-privacy.tsx` | modified | UNREVIEWED |
| PATH-084 | Продуктовый route | `app/routes/settings-user.tsx` | modified | UNREVIEWED |
| PATH-085 | Продуктовый route | `app/routes/super-admin-background.tsx` | modified | UNREVIEWED |
| PATH-086 | Продуктовый route | `app/routes/super-admin-data.tsx` | modified | UNREVIEWED |
| PATH-087 | Продуктовый route | `app/routes/super-admin-events.tsx` | modified | UNREVIEWED |
| PATH-088 | Продуктовый route | `app/routes/super-admin-files.tsx` | modified | UNREVIEWED |
| PATH-089 | Продуктовый route | `app/routes/super-admin-integrations.tsx` | modified | UNREVIEWED |
| PATH-090 | Продуктовый route | `app/routes/super-admin-localization.tsx` | modified | UNREVIEWED |
| PATH-091 | Продуктовый route | `app/routes/super-admin-monitor-history.tsx` | modified | UNREVIEWED |
| PATH-092 | Продуктовый route | `app/routes/super-admin-system.tsx` | modified | UNREVIEWED |
| PATH-093 | Продуктовый route | `app/routes/super-admin.tsx` | modified | UNREVIEWED |
| PATH-094 | Продуктовый route | `app/routes/topic.tsx` | modified | UNREVIEWED |
| PATH-095 | Продуктовый route | `app/routes/unread.tsx` | modified | UNREVIEWED |
| PATH-096 | Тест/fixture | `app/routes/verify-email.test.tsx` | modified | UNREVIEWED |
| PATH-097 | Продуктовый route | `app/routes/verify-email.tsx` | modified | UNREVIEWED |
| PATH-098 | Тест/fixture | `app/settings/shell.test.tsx` | modified | UNREVIEWED |
| PATH-099 | Продуктовый shared seam | `app/styles.css` | modified | UNREVIEWED |
| PATH-100 | Продуктовый shared seam | `app/super-admin/current-loader.server.ts` | modified | UNREVIEWED |
| PATH-101 | Продуктовый shared seam | `app/super-admin/native-loader.server.ts` | modified | UNREVIEWED |
| PATH-102 | Preview runtime/build | `app/ui-preview/build-key.ts` | added | UNREVIEWED |
| PATH-103 | Тест/fixture | `app/ui-preview/build/browser-graph.test.ts` | added | UNREVIEWED |
| PATH-104 | Preview runtime/build | `app/ui-preview/build/browser-graph.ts` | added | UNREVIEWED |
| PATH-105 | Тест/fixture | `app/ui-preview/build/import-error-seams.test.ts` | added | UNREVIEWED |
| PATH-106 | Тест/fixture | `app/ui-preview/build/route-exports.test.ts` | added | UNREVIEWED |
| PATH-107 | Preview runtime/build | `app/ui-preview/build/route-exports.ts` | added | UNREVIEWED |
| PATH-108 | Тест/fixture | `app/ui-preview/build/route-manifest.test.ts` | added | UNREVIEWED |
| PATH-109 | Preview runtime/build | `app/ui-preview/build/route-manifest.ts` | added | UNREVIEWED |
| PATH-110 | Тест/fixture | `app/ui-preview/build/route-modules.test.ts` | added | UNREVIEWED |
| PATH-111 | Preview runtime/build | `app/ui-preview/build/route-modules.ts` | added | UNREVIEWED |
| PATH-112 | Тест/fixture | `app/ui-preview/build/source.test.ts` | added | UNREVIEWED |
| PATH-113 | Preview runtime/build | `app/ui-preview/build/source.ts` | added | UNREVIEWED |
| PATH-114 | Preview runtime/build | `app/ui-preview/controller.tsx` | added | UNREVIEWED |
| PATH-115 | Preview runtime/build | `app/ui-preview/main.tsx` | modified | UNREVIEWED |
| PATH-116 | Тест/fixture | `app/ui-preview/p0/action-bridge.test.ts` | added | UNREVIEWED |
| PATH-117 | Preview runtime/build | `app/ui-preview/p0/action-bridge.ts` | added | UNREVIEWED |
| PATH-118 | Preview runtime/build | `app/ui-preview/p0/attachment-fixture.ts` | added | UNREVIEWED |
| PATH-119 | Тест/fixture | `app/ui-preview/p0/attachment-lifetime.test.tsx` | added | UNREVIEWED |
| PATH-120 | Тест/fixture | `app/ui-preview/p0/attachment-urls.test.ts` | added | UNREVIEWED |
| PATH-121 | Preview runtime/build | `app/ui-preview/p0/attachment-urls.ts` | added | UNREVIEWED |
| PATH-122 | Тест/fixture | `app/ui-preview/p0/document.test.ts` | added | UNREVIEWED |
| PATH-123 | Preview runtime/build | `app/ui-preview/p0/document.ts` | added | UNREVIEWED |
| PATH-124 | Preview runtime/build | `app/ui-preview/p0/fixture.ts` | added | UNREVIEWED |
| PATH-125 | Preview runtime/build | `app/ui-preview/p0/index.html` | added | UNREVIEWED |
| PATH-126 | Preview runtime/build | `app/ui-preview/p0/main.ts` | added | UNREVIEWED |
| PATH-127 | Тест/fixture | `app/ui-preview/p0/pages-address.test.ts` | added | UNREVIEWED |
| PATH-128 | Preview runtime/build | `app/ui-preview/p0/pages-address.ts` | added | UNREVIEWED |
| PATH-129 | Тест/fixture | `app/ui-preview/p0/pages-location.test.ts` | added | UNREVIEWED |
| PATH-130 | Preview runtime/build | `app/ui-preview/p0/pages-location.ts` | added | UNREVIEWED |
| PATH-131 | Тест/fixture | `app/ui-preview/p0/request-context.test.tsx` | added | UNREVIEWED |
| PATH-132 | Тест/fixture | `app/ui-preview/p0/resource-transport.test.ts` | added | UNREVIEWED |
| PATH-133 | Preview runtime/build | `app/ui-preview/p0/resource-transport.ts` | added | UNREVIEWED |
| PATH-134 | Тест/fixture | `app/ui-preview/p0/route-adapter.test.ts` | added | UNREVIEWED |
| PATH-135 | Preview runtime/build | `app/ui-preview/p0/route-adapter.ts` | added | UNREVIEWED |
| PATH-136 | Тест/fixture | `app/ui-preview/p0/route-component.test.tsx` | added | UNREVIEWED |
| PATH-137 | Preview runtime/build | `app/ui-preview/p0/route-kind.ts` | added | UNREVIEWED |
| PATH-138 | Preview runtime/build | `app/ui-preview/p0/routes.d.ts` | added | UNREVIEWED |
| PATH-139 | Тест/fixture | `app/ui-preview/p0/screen-server.test.ts` | added | UNREVIEWED |
| PATH-140 | Preview runtime/build | `app/ui-preview/p0/screen-server.ts` | added | UNREVIEWED |
| PATH-141 | Preview runtime/build | `app/ui-preview/p0/vite.config.ts` | added | UNREVIEWED |
| PATH-142 | Тест/fixture | `app/ui-preview/p0/xhr-transport.test.ts` | added | UNREVIEWED |
| PATH-143 | Preview runtime/build | `app/ui-preview/p0/xhr-transport.ts` | added | UNREVIEWED |
| PATH-144 | Тест/fixture | `app/ui-preview/p1/attachment-fixture.test.ts` | added | UNREVIEWED |
| PATH-145 | Preview runtime/build | `app/ui-preview/p1/attachment-fixture.ts` | added | UNREVIEWED |
| PATH-146 | Preview runtime/build | `app/ui-preview/p1/index.html` | added | UNREVIEWED |
| PATH-147 | Preview runtime/build | `app/ui-preview/p1/main.ts` | added | UNREVIEWED |
| PATH-148 | Preview runtime/build | `app/ui-preview/p1/vite.config.ts` | added | UNREVIEWED |
| PATH-149 | Тест/fixture | `app/ui-preview/p2/account-lifecycle.test.ts` | added | UNREVIEWED |
| PATH-150 | Preview runtime/build | `app/ui-preview/p2/account-lifecycle.ts` | added | UNREVIEWED |
| PATH-151 | Тест/fixture | `app/ui-preview/p2/account-security.test.ts` | added | UNREVIEWED |
| PATH-152 | Preview runtime/build | `app/ui-preview/p2/account-security.ts` | added | UNREVIEWED |
| PATH-153 | Тест/fixture | `app/ui-preview/p2/admin-capabilities.test.ts` | added | UNREVIEWED |
| PATH-154 | Тест/fixture | `app/ui-preview/p2/attachment-state.test.ts` | added | UNREVIEWED |
| PATH-155 | Preview runtime/build | `app/ui-preview/p2/attachment-state.ts` | added | UNREVIEWED |
| PATH-156 | Тест/fixture | `app/ui-preview/p2/auth-http.test.ts` | added | UNREVIEWED |
| PATH-157 | Тест/fixture | `app/ui-preview/p2/authorization-management.test.ts` | added | UNREVIEWED |
| PATH-158 | Тест/fixture | `app/ui-preview/p2/authorization-read.test.ts` | added | UNREVIEWED |
| PATH-159 | Preview runtime/build | `app/ui-preview/p2/authorization-read.ts` | added | UNREVIEWED |
| PATH-160 | Тест/fixture | `app/ui-preview/p2/authorization-targeted.test.ts` | added | UNREVIEWED |
| PATH-161 | Тест/fixture | `app/ui-preview/p2/authorization-writers.test.ts` | added | UNREVIEWED |
| PATH-162 | Тест/fixture | `app/ui-preview/p2/complaint-capabilities.test.ts` | added | UNREVIEWED |
| PATH-163 | Preview runtime/build | `app/ui-preview/p2/complaints-state.ts` | added | UNREVIEWED |
| PATH-164 | Тест/fixture | `app/ui-preview/p2/context-inventory.test.ts` | added | UNREVIEWED |
| PATH-165 | Preview runtime/build | `app/ui-preview/p2/context-inventory.ts` | added | UNREVIEWED |
| PATH-166 | Тест/fixture | `app/ui-preview/p2/credential-lifecycle.test.ts` | added | UNREVIEWED |
| PATH-167 | Preview runtime/build | `app/ui-preview/p2/credential-lifecycle.ts` | added | UNREVIEWED |
| PATH-168 | Тест/fixture | `app/ui-preview/p2/credential-sign-in.test.ts` | added | UNREVIEWED |
| PATH-169 | Тест/fixture | `app/ui-preview/p2/domain-facts.test.ts` | added | UNREVIEWED |
| PATH-170 | Preview runtime/build | `app/ui-preview/p2/domain-facts.ts` | added | UNREVIEWED |
| PATH-171 | Тест/fixture | `app/ui-preview/p2/forum-capabilities.test.ts` | added | UNREVIEWED |
| PATH-172 | Preview runtime/build | `app/ui-preview/p2/forum-other-writer.ts` | added | UNREVIEWED |
| PATH-173 | Preview runtime/build | `app/ui-preview/p2/forum-state.ts` | added | UNREVIEWED |
| PATH-174 | Preview runtime/build | `app/ui-preview/p2/forum-writer.ts` | added | UNREVIEWED |
| PATH-175 | Тест/fixture | `app/ui-preview/p2/google-auth.test.ts` | added | UNREVIEWED |
| PATH-176 | Preview runtime/build | `app/ui-preview/p2/google-auth.ts` | added | UNREVIEWED |
| PATH-177 | Preview runtime/build | `app/ui-preview/p2/help-reader.ts` | added | UNREVIEWED |
| PATH-178 | Preview runtime/build | `app/ui-preview/p2/hidden-queue.ts` | added | UNREVIEWED |
| PATH-179 | Тест/fixture | `app/ui-preview/p2/localization-capabilities.test.ts` | added | UNREVIEWED |
| PATH-180 | Preview runtime/build | `app/ui-preview/p2/localization-state.ts` | added | UNREVIEWED |
| PATH-181 | Preview runtime/build | `app/ui-preview/p2/measure-state.ts` | added | UNREVIEWED |
| PATH-182 | Тест/fixture | `app/ui-preview/p2/owner-capabilities.test.ts` | added | UNREVIEWED |
| PATH-183 | Preview runtime/build | `app/ui-preview/p2/owner-data.ts` | added | UNREVIEWED |
| PATH-184 | Preview runtime/build | `app/ui-preview/p2/owner-files.ts` | added | UNREVIEWED |
| PATH-185 | Preview runtime/build | `app/ui-preview/p2/owner-history.ts` | added | UNREVIEWED |
| PATH-186 | Preview runtime/build | `app/ui-preview/p2/owner-integrations.ts` | added | UNREVIEWED |
| PATH-187 | Preview runtime/build | `app/ui-preview/p2/owner-localization.ts` | added | UNREVIEWED |
| PATH-188 | Preview runtime/build | `app/ui-preview/p2/owner-native.ts` | added | UNREVIEWED |
| PATH-189 | Preview runtime/build | `app/ui-preview/p2/owner-overview.ts` | added | UNREVIEWED |
| PATH-190 | Preview runtime/build | `app/ui-preview/p2/owner-profile.ts` | added | UNREVIEWED |
| PATH-191 | Тест/fixture | `app/ui-preview/p2/owner-system.test.ts` | added | UNREVIEWED |
| PATH-192 | Preview runtime/build | `app/ui-preview/p2/owner-system.ts` | added | UNREVIEWED |
| PATH-193 | Тест/fixture | `app/ui-preview/p2/password-change.test.ts` | added | UNREVIEWED |
| PATH-194 | Тест/fixture | `app/ui-preview/p2/public-read-context.test.ts` | added | UNREVIEWED |
| PATH-195 | Preview runtime/build | `app/ui-preview/p2/public-read-context.ts` | added | UNREVIEWED |
| PATH-196 | Тест/fixture | `app/ui-preview/p2/raw-baseline.test.ts` | added | UNREVIEWED |
| PATH-197 | Preview runtime/build | `app/ui-preview/p2/raw-baseline.ts` | added | UNREVIEWED |
| PATH-198 | Тест/fixture | `app/ui-preview/p2/registration-sign-up.test.ts` | added | UNREVIEWED |
| PATH-199 | Preview runtime/build | `app/ui-preview/p2/registration-test-support.ts` | added | UNREVIEWED |
| PATH-200 | Preview runtime/build | `app/ui-preview/p2/request-attempts.ts` | added | UNREVIEWED |
| PATH-201 | Тест/fixture | `app/ui-preview/p2/request-boundaries.test.ts` | added | UNREVIEWED |
| PATH-202 | Preview runtime/build | `app/ui-preview/p2/request-mail.ts` | added | UNREVIEWED |
| PATH-203 | Тест/fixture | `app/ui-preview/p2/scenario-profile.test.ts` | added | UNREVIEWED |
| PATH-204 | Preview runtime/build | `app/ui-preview/p2/scenario-profile.ts` | added | UNREVIEWED |
| PATH-205 | Тест/fixture | `app/ui-preview/p2/session-context.test.ts` | added | UNREVIEWED |
| PATH-206 | Preview runtime/build | `app/ui-preview/p2/session-context.ts` | added | UNREVIEWED |
| PATH-207 | Тест/fixture | `app/ui-preview/p2/session-revocation.test.ts` | added | UNREVIEWED |
| PATH-208 | Тест/fixture | `app/ui-preview/p2/settings-persistence.test.ts` | added | UNREVIEWED |
| PATH-209 | Preview runtime/build | `app/ui-preview/p2/settings-state.ts` | added | UNREVIEWED |
| PATH-210 | Preview runtime/build | `app/ui-preview/p2/structure-state.ts` | added | UNREVIEWED |
| PATH-211 | Тест/fixture | `app/ui-preview/p3/forum-interactions.test.tsx` | added | UNREVIEWED |
| PATH-212 | Тест/fixture | `app/ui-preview/p3/preview-mail.test.ts` | added | UNREVIEWED |
| PATH-213 | Preview runtime/build | `app/ui-preview/p3/preview-mail.ts` | added | UNREVIEWED |
| PATH-214 | Тест/fixture | `app/ui-preview/p3/provider-navigation.test.ts` | added | UNREVIEWED |
| PATH-215 | Preview runtime/build | `app/ui-preview/p3/provider-navigation.ts` | added | UNREVIEWED |
| PATH-216 | Preview runtime/build | `app/ui-preview/p3/request-lifecycle.ts` | added | UNREVIEWED |
| PATH-217 | Preview runtime/build | `app/ui-preview/p3/resource-download.ts` | added | UNREVIEWED |
| PATH-218 | Тест/fixture | `app/ui-preview/p3/route-inventory.test.ts` | added | UNREVIEWED |
| PATH-219 | Preview runtime/build | `app/ui-preview/p3/route-inventory.ts` | added | UNREVIEWED |
| PATH-220 | Preview runtime/build | `app/ui-preview/p3/runtime.ts` | added | UNREVIEWED |
| PATH-221 | Preview runtime/build | `app/ui-preview/p3/scenarios.ts` | added | UNREVIEWED |
| PATH-222 | Удаление legacy | `app/ui-preview/preview-app.test.tsx` | removed | UNREVIEWED |
| PATH-223 | Удаление legacy | `app/ui-preview/preview-app.tsx` | removed | UNREVIEWED |
| PATH-224 | Удаление legacy | `app/ui-preview/preview-i18n.ts` | removed | UNREVIEWED |
| PATH-225 | Preview runtime/build | `app/ui-preview/preview.css` | modified | UNREVIEWED |
| PATH-226 | Preview runtime/build | `app/ui-preview/vite.config.ts` | modified | UNREVIEWED |
| PATH-227 | DB/shared domain | `db/account-state-errors.ts` | added | UNREVIEWED |
| PATH-228 | DB/shared domain | `db/account-state.ts` | modified | UNREVIEWED |
| PATH-229 | DB-neutral contract/error | `db/admin-forum-error.ts` | added | UNREVIEWED |
| PATH-230 | DB-neutral contract/error | `db/admin-history-error.ts` | added | UNREVIEWED |
| PATH-231 | DB-neutral contract/error | `db/admin-users-error.ts` | added | UNREVIEWED |
| PATH-232 | DB-neutral contract/error | `db/attachment-draft-generation.ts` | modified | UNREVIEWED |
| PATH-233 | DB-neutral contract/error | `db/authorization-error.ts` | added | UNREVIEWED |
| PATH-234 | DB/shared domain | `db/authorization-repository.ts` | modified | UNREVIEWED |
| PATH-235 | DB/shared domain | `db/authorization-service.ts` | modified | UNREVIEWED |
| PATH-236 | DB-neutral contract/error | `db/complaint-storage-error.ts` | added | UNREVIEWED |
| PATH-237 | DB/shared domain | `db/complaints-repository.ts` | modified | UNREVIEWED |
| PATH-238 | DB/shared domain | `db/complaints-service.ts` | modified | UNREVIEWED |
| PATH-239 | DB/shared domain | `db/forum-attachment-errors.ts` | added | UNREVIEWED |
| PATH-240 | DB-neutral contract/error | `db/forum-attachment-id.ts` | added | UNREVIEWED |
| PATH-241 | DB/shared domain | `db/forum-attachments.ts` | modified | UNREVIEWED |
| PATH-242 | DB/shared domain | `db/forum-errors.ts` | added | UNREVIEWED |
| PATH-243 | DB/shared domain | `db/forum-repository.ts` | modified | UNREVIEWED |
| PATH-244 | DB/shared domain | `db/forum-service.ts` | modified | UNREVIEWED |
| PATH-245 | DB-neutral contract/error | `db/forum-storage-error.ts` | added | UNREVIEWED |
| PATH-246 | DB-neutral contract/error | `db/forum-structure-contract.ts` | added | UNREVIEWED |
| PATH-247 | DB/shared domain | `db/forum-structure.ts` | modified | UNREVIEWED |
| PATH-248 | Production DB adapter | `db/hyperdrive-admin-forum.ts` | modified | UNREVIEWED |
| PATH-249 | Production DB adapter | `db/hyperdrive-admin-history.ts` | modified | UNREVIEWED |
| PATH-250 | Production DB adapter | `db/hyperdrive-admin-users.ts` | modified | UNREVIEWED |
| PATH-251 | Production DB adapter | `db/hyperdrive-complaints.ts` | modified | UNREVIEWED |
| PATH-252 | Production DB adapter | `db/hyperdrive-forum-attachments.ts` | modified | UNREVIEWED |
| PATH-253 | Production DB adapter | `db/hyperdrive-forum-structure-reader.ts` | modified | UNREVIEWED |
| PATH-254 | Production DB adapter | `db/hyperdrive-forum-structure-writer.ts` | modified | UNREVIEWED |
| PATH-255 | Production DB adapter | `db/hyperdrive-forum.ts` | modified | UNREVIEWED |
| PATH-256 | Production DB adapter | `db/hyperdrive-owner-account-lifecycle.ts` | modified | UNREVIEWED |
| PATH-257 | Production DB adapter | `db/hyperdrive-owner-profile.ts` | modified | UNREVIEWED |
| PATH-258 | Production DB adapter | `db/hyperdrive-owner-system.ts` | modified | UNREVIEWED |
| PATH-259 | Production DB adapter | `db/hyperdrive-registration-settings.ts` | modified | UNREVIEWED |
| PATH-260 | Production DB adapter | `db/hyperdrive-topic-move.ts` | modified | UNREVIEWED |
| PATH-261 | Production DB adapter | `db/hyperdrive-user-locale.ts` | modified | UNREVIEWED |
| PATH-262 | Production DB adapter | `db/hyperdrive-user-measures.ts` | modified | UNREVIEWED |
| PATH-263 | Production DB adapter | `db/hyperdrive-user-privacy.ts` | modified | UNREVIEWED |
| PATH-264 | DB-neutral contract/error | `db/owner-account-lifecycle-contract.ts` | added | UNREVIEWED |
| PATH-265 | DB/shared domain | `db/owner-account-lifecycle.ts` | modified | UNREVIEWED |
| PATH-266 | DB-neutral contract/error | `db/owner-overview-catalog.ts` | modified | UNREVIEWED |
| PATH-267 | DB/shared domain | `db/owner-overview-monitoring.ts` | modified | UNREVIEWED |
| PATH-268 | DB/shared domain | `db/owner-profile-errors.ts` | added | UNREVIEWED |
| PATH-269 | DB-neutral contract/error | `db/owner-profile-session-cursor.ts` | added | UNREVIEWED |
| PATH-270 | DB-neutral contract/error | `db/owner-system-error.ts` | added | UNREVIEWED |
| PATH-271 | DB/shared domain | `db/owner-user-history.ts` | modified | UNREVIEWED |
| PATH-272 | DB/shared domain | `db/owner-user-profile.ts` | modified | UNREVIEWED |
| PATH-273 | DB-neutral contract/error | `db/registration-settings-error.ts` | added | UNREVIEWED |
| PATH-274 | DB/shared domain | `db/registration-settings.ts` | modified | UNREVIEWED |
| PATH-275 | DB/shared domain | `db/structure-browse.ts` | modified | UNREVIEWED |
| PATH-276 | DB-neutral contract/error | `db/topic-move-error.ts` | added | UNREVIEWED |
| PATH-277 | DB-neutral contract/error | `db/user-locale-error.ts` | added | UNREVIEWED |
| PATH-278 | DB-neutral contract/error | `db/user-measure-policy.ts` | modified | UNREVIEWED |
| PATH-279 | DB/shared domain | `db/user-measure-service.ts` | added | UNREVIEWED |
| PATH-280 | DB-neutral contract/error | `db/user-measures-error.ts` | added | UNREVIEWED |
| PATH-281 | DB/shared domain | `db/user-measures.ts` | modified | UNREVIEWED |
| PATH-282 | DB-neutral contract/error | `db/user-privacy-error.ts` | added | UNREVIEWED |
| PATH-283 | DB/shared domain | `db/user-privacy.ts` | modified | UNREVIEWED |
| PATH-284 | Config | `package.json` | modified | UNREVIEWED |
| PATH-285 | Тест/fixture | `tests/browser/responsive/check.py` | modified | UNREVIEWED |
| PATH-286 | Тест/fixture | `tests/browser/responsive/history.tsx` | added | UNREVIEWED |
| PATH-287 | Тест/fixture | `tests/browser/responsive/main.tsx` | modified | UNREVIEWED |
| PATH-288 | Тест/fixture | `tests/browser/responsive/README.md` | modified | UNREVIEWED |
| PATH-289 | Тест/fixture | `tests/browser/responsive/vite.config.mjs` | modified | UNREVIEWED |
| PATH-290 | Тест/fixture | `tests/browser/ui-preview-p0/check.py` | added | UNREVIEWED |
| PATH-291 | Тест/fixture | `tests/browser/ui-preview-p1/check.py` | added | UNREVIEWED |
| PATH-292 | Тест/fixture | `tests/browser/ui-preview-p4/anti_drift.py` | added | UNREVIEWED |
| PATH-293 | Тест/fixture | `tests/browser/ui-preview-p4/check.py` | added | UNREVIEWED |
| PATH-294 | Тест/fixture | `tests/browser/ui-preview-p4/host.py` | added | UNREVIEWED |
| PATH-295 | Config | `tsconfig.node.json` | modified | UNREVIEWED |
