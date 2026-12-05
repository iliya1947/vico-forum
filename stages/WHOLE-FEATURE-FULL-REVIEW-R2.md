# R2 — full diff census and architecture boundary

Implementation PR: **#373**  
Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main baseline from R0/R1: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Verdict

**R2 PASS — diff census and architecture-boundary scope only.**

This verdict means every changed file has been accounted for and the architecture/scope boundary required by R2 has been reviewed. It does **not** mean the behavior of every changed route/seam is correct; those behavior-specific claims remain owned by R3–R18, especially R15 production-default/reverse-consumer review.

Previous B1–B13 records were not used as evidence.

## 1. Exact GitHub census

The PR diff and GitHub changed-file list reconcile to:
- files: **295 / 295**;
- added: **156**;
- modified: **136**;
- deleted: **3**;
- additions: **27,722**;
- deletions: **3,479**;
- unclassified files: **0**.

Category reconciliation:

| Category | Files | + | - |
|---|---:|---:|---:|
| preview runtime / build / controller | 70 | 10,390 | 39 |
| production shared seam | 5 | 242 | 0 |
| route | 44 | 103 | 89 |
| domain / application | 37 | 189 | 165 |
| DB-neutral contract / application service | 25 | 643 | 87 |
| production DB/composition re-export | 32 | 89 | 485 |
| tests / test-support | 73 | 15,868 | 136 |
| workflow / script | 4 | 194 | 33 |
| build config | 2 | 4 | 1 |
| old-preview deletion | 3 | 0 | 2,444 |
| **Total** | **295** | **27,722** | **3,479** |

## 2. Scope and architecture findings

### 2.1 No second product UI/router layer

The full preview runtime/build/controller source was structurally censused.

Final public preview:
- obtains route descriptors from actual `app/routes.ts`;
- imports actual route modules through the generated registry;
- renders product routes/components through the Data Router adapter;
- uses the outer `controller.tsx` only for actor/scenario/locale/theme/viewport/path/reset/source controls.

No preview runtime defines replacement Home/Topic/Section/Category/Profile/Admin/Settings product screens.

The former parallel layer is deleted:
- `app/ui-preview/preview-app.tsx`;
- `app/ui-preview/preview-app.test.tsx`;
- `app/ui-preview/preview-i18n.ts`.

Consumer census of the old exports on the pre-#373 tree identified the old canonical entry/test/responsive fixture. #373 removes or rewires all of them. The complete added-line diff contains **zero** references to `preview-app`, `preview-i18n`, `EmbeddedPreview`, `PreviewController`, `PreviewIdentity`, `previewTranslationRuntime`, `isPreviewLocale` or `PreviewLocale`.

Result: no old parallel Preview product consumer remains in #373 source.

### 2.2 No second external/backend runtime

The preview runtime source was scanned for SQL/Drizzle/Pool/Worker-binding/external-provider composition.

Result:
- no SQL query implementation in preview runtime;
- no Drizzle/NodePgDatabase/Pool construction in preview runtime;
- no Cloudflare Worker binding/runtime composition in preview runtime;
- no live Google/provider/mail/translation external client;
- no external preview server;
- runtime imports from `db/hyperdrive-*` are type-only;
- the only runtime Hyperdrive imports under `app/ui-preview` are in the dedicated `import-error-seams.test.ts`, where production and neutral constructors are intentionally compared.

The browser graph guard explicitly rejects Node/pg/hyperdrive infrastructure in the emitted browser graph.

### 2.3 P2 is fixture infrastructure, not a replacement product/backend

P2 is large, so its architecture was inspected by subject area rather than accepted by directory name.

Where reusable application validation/service logic exists, #373 uses it:
- Authorization → `AuthorizationCommandService` over a minimal structural repository port;
- Complaints → production `ComplaintsService` over `ComplaintsRepositoryPort`;
- Measures → production `UserMeasuresService` over `UserMeasureCommandRepository`;
- Forum creation/edit validation → extracted `ForumService` normalization/validation functions;
- Localization → existing registry/source/presentation services.

The remaining P2 modules implement bounded in-memory interface-shaped state/projections needed by subsequent real loaders/actions: identities, revisions, transient publication state, settings, attachments, admin/Owner observations and representative failures. They do not expose an alternative route tree or product UI.

R2 therefore confirms the architecture class as test infrastructure/adapters. Whether every simulated policy/result exactly respects its production contract is **not** inferred here and remains R7–R14.

### 2.4 Production shared seams are bounded

Five files are explicit shared seams:
- `app/browser-address.ts`;
- `app/auth/provider-navigation.ts`;
- `app/root-document.ts`;
- `app/forum/attachment-url.tsx`;
- `app/forum/resource-download-link.tsx`.

Their architecture is narrow:
- native address/history remains the production default;
- provider navigation is optional and production has no installed virtual owner;
- root locale/dir logic is extracted from existing root behavior;
- production attachment URL resolution retains guarded HTTP URLs;
- protected resource download remains an ordinary anchor unless a virtual runtime provider is installed.

These seams are necessary to run the same shared product UI under a virtual Pages address/resource environment. R2 does not substitute for the R15 proof that all production consumers/defaults are behaviorally unchanged.

### 2.5 Production behavior changes are explicit, bounded and not hidden as imports

The diff contains several real common-product behavior corrections in addition to import extraction:
- TopicView block-reveal scope reset and read-state submission/revalidation behavior;
- hosted permanent-link presentation;
- fast serial content-generation completion;
- visibility action disabled while revalidation is active;
- verify-email same-route proof lifecycle/navigation;
- guarded loader-only document aliases;
- Markdown editor code-fence trailing newline handling;
- attachment/native-resource presentation.

These are in current-task scope because they are compatibility failures/requirements exposed by running the **actual shared product UI** in the browser preview; they introduce no new route, permission, domain state or product feature. Focused regression tests were added/updated for the affected common paths.

Their broader production correctness is intentionally **pending R15**. R2 does not call these behavior changes regression-safe.

### 2.6 DB changes are extraction/composition changes, not schema expansion

All 57 changed `db/` files were inspected.

The large moves are runtime-neutral extraction:
- existing User Measures command validation/service moved to `user-measure-service.ts`;
- Authorization command validation separated behind a structural command repository;
- Forum create/edit normalization exposed as reusable functions used by the original ForumService;
- Complaint service accepts a structural repository port;
- structure validation/errors, account/auth/forum/attachment/settings/privacy/Owner errors and Owner cursor/lifecycle contracts are moved to neutral files and re-exported by production modules;
- Owner Overview field selection is moved into a shared catalog.

No schema file, migration or SQL-engine dependency is added. The production DB/composition files primarily import/re-export the extracted identities/services.

The only small non-extraction DB expression observed is `rows[0] ?? null → rows.at(0) ?? null` in a complaint read; it does not expand the domain or schema.

### 2.7 No dependency/schema/product-scope expansion

Changed-file census confirms:
- `app/routes.ts` is **not changed**;
- no schema or migration file is changed;
- `pnpm-lock.yaml` is **not changed**;
- no new package dependency is added;
- permission catalog is not changed;
- `package.json` adds only P0/P1 diagnostic build scripts;
- `tsconfig.node.json` only adds the extracted neutral content-generation error module.

Therefore #373 does not add a new product route, permission family, persistence schema, external service, package platform or SQL engine.

### 2.8 Tests and workflows are task-bound

All changed test/test-support files were censused by their test suites/imported surfaces.

They cover:
- generated route/module/export/browser-graph contracts;
- P0/P1 transport/address/document/XHR/resource behavior;
- P2 raw/capability/auth/admin/Owner/localization/attachment contracts;
- P3 source-driven route/action inventory and actual product interactions;
- production regression tests for modified shared seams/behavior;
- responsive fixture migration to canonical preview;
- P4 artifact/browser/no-backend/anti-drift behavior;
- exact-head/source/publication workflows.

`app/ui-preview/p2/registration-test-support.ts` contains no production runtime entry and is referenced only from P2 test files.

The deleted `preview-app.test.tsx` tests the old parallel state-catalog/EmbeddedPreview behavior and is correctly removed with that layer.

### 2.9 Workflow/build changes match P5

Workflow/script changes are bounded to:
- resolving and checking exact PR head;
- P0/P1 diagnostic build/browser proofs;
- final preview artifact/source verification;
- browser acceptance;
- main-only Pages publication and stale-main deploy suppression.

The main Pages workflow no longer publishes feature/service branches. No second deployment platform was added.

## 3. R2 finding classification

Confirmed current-task architecture/scope defects: **0**.

Confirmed unrelated current-Stage defects: **0**.

Future-groundwork-only items requiring correction: **0**.

Deferred verification is not a PASS:
- detailed route/import correctness → R3;
- URL/address behavior → R4;
- HTTP/XHR/network behavior → R5;
- runtime lifecycle → R6;
- fixture/capability semantic correctness → R7–R14;
- production-default and reverse-consumer blast radius → R15;
- workflow/CI/publication semantics → R16;
- browser/anti-drift runtime evidence → R17;
- final future-scope/gap audit → R18.

## 4. Complete 295-file ledger

### preview runtime / build / controller — 70

Новая browser-only composition, generated-route/runtime infrastructure, typed fixtures/adapters и controller #373. Не содержит отдельного product screen/router слоя.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `app/ui-preview/build-key.ts` | added | 7 | 0 |
| 2 | `app/ui-preview/build/browser-graph.ts` | added | 26 | 0 |
| 3 | `app/ui-preview/build/route-exports.ts` | added | 77 | 0 |
| 4 | `app/ui-preview/build/route-manifest.ts` | added | 69 | 0 |
| 5 | `app/ui-preview/build/route-modules.ts` | added | 78 | 0 |
| 6 | `app/ui-preview/build/source.ts` | added | 28 | 0 |
| 7 | `app/ui-preview/controller.tsx` | added | 159 | 0 |
| 8 | `app/ui-preview/main.tsx` | modified | 56 | 22 |
| 9 | `app/ui-preview/p0/action-bridge.ts` | added | 153 | 0 |
| 10 | `app/ui-preview/p0/attachment-fixture.ts` | added | 5 | 0 |
| 11 | `app/ui-preview/p0/attachment-urls.ts` | added | 115 | 0 |
| 12 | `app/ui-preview/p0/document.ts` | added | 120 | 0 |
| 13 | `app/ui-preview/p0/fixture.ts` | added | 209 | 0 |
| 14 | `app/ui-preview/p0/index.html` | added | 13 | 0 |
| 15 | `app/ui-preview/p0/main.ts` | added | 85 | 0 |
| 16 | `app/ui-preview/p0/pages-address.ts` | added | 93 | 0 |
| 17 | `app/ui-preview/p0/pages-location.ts` | added | 187 | 0 |
| 18 | `app/ui-preview/p0/resource-transport.ts` | added | 373 | 0 |
| 19 | `app/ui-preview/p0/route-adapter.ts` | added | 171 | 0 |
| 20 | `app/ui-preview/p0/route-kind.ts` | added | 14 | 0 |
| 21 | `app/ui-preview/p0/routes.d.ts` | added | 9 | 0 |
| 22 | `app/ui-preview/p0/screen-server.ts` | added | 185 | 0 |
| 23 | `app/ui-preview/p0/vite.config.ts` | added | 76 | 0 |
| 24 | `app/ui-preview/p0/xhr-transport.ts` | added | 193 | 0 |
| 25 | `app/ui-preview/p1/attachment-fixture.ts` | added | 205 | 0 |
| 26 | `app/ui-preview/p1/index.html` | added | 11 | 0 |
| 27 | `app/ui-preview/p1/main.ts` | added | 458 | 0 |
| 28 | `app/ui-preview/p1/vite.config.ts` | added | 34 | 0 |
| 29 | `app/ui-preview/p2/account-lifecycle.ts` | added | 112 | 0 |
| 30 | `app/ui-preview/p2/account-security.ts` | added | 160 | 0 |
| 31 | `app/ui-preview/p2/attachment-state.ts` | added | 341 | 0 |
| 32 | `app/ui-preview/p2/authorization-read.ts` | added | 339 | 0 |
| 33 | `app/ui-preview/p2/complaints-state.ts` | added | 433 | 0 |
| 34 | `app/ui-preview/p2/context-inventory.ts` | added | 72 | 0 |
| 35 | `app/ui-preview/p2/credential-lifecycle.ts` | added | 109 | 0 |
| 36 | `app/ui-preview/p2/domain-facts.ts` | added | 509 | 0 |
| 37 | `app/ui-preview/p2/forum-other-writer.ts` | added | 323 | 0 |
| 38 | `app/ui-preview/p2/forum-state.ts` | added | 142 | 0 |
| 39 | `app/ui-preview/p2/forum-writer.ts` | added | 230 | 0 |
| 40 | `app/ui-preview/p2/google-auth.ts` | added | 272 | 0 |
| 41 | `app/ui-preview/p2/help-reader.ts` | added | 145 | 0 |
| 42 | `app/ui-preview/p2/hidden-queue.ts` | added | 76 | 0 |
| 43 | `app/ui-preview/p2/localization-state.ts` | added | 147 | 0 |
| 44 | `app/ui-preview/p2/measure-state.ts` | added | 221 | 0 |
| 45 | `app/ui-preview/p2/owner-data.ts` | added | 120 | 0 |
| 46 | `app/ui-preview/p2/owner-files.ts` | added | 59 | 0 |
| 47 | `app/ui-preview/p2/owner-history.ts` | added | 202 | 0 |
| 48 | `app/ui-preview/p2/owner-integrations.ts` | added | 45 | 0 |
| 49 | `app/ui-preview/p2/owner-localization.ts` | added | 127 | 0 |
| 50 | `app/ui-preview/p2/owner-native.ts` | added | 120 | 0 |
| 51 | `app/ui-preview/p2/owner-overview.ts` | added | 78 | 0 |
| 52 | `app/ui-preview/p2/owner-profile.ts` | added | 93 | 0 |
| 53 | `app/ui-preview/p2/owner-system.ts` | added | 61 | 0 |
| 54 | `app/ui-preview/p2/public-read-context.ts` | added | 278 | 0 |
| 55 | `app/ui-preview/p2/raw-baseline.ts` | added | 319 | 0 |
| 56 | `app/ui-preview/p2/request-attempts.ts` | added | 33 | 0 |
| 57 | `app/ui-preview/p2/request-mail.ts` | added | 34 | 0 |
| 58 | `app/ui-preview/p2/scenario-profile.ts` | added | 75 | 0 |
| 59 | `app/ui-preview/p2/session-context.ts` | added | 960 | 0 |
| 60 | `app/ui-preview/p2/settings-state.ts` | added | 120 | 0 |
| 61 | `app/ui-preview/p2/structure-state.ts` | added | 270 | 0 |
| 62 | `app/ui-preview/p3/preview-mail.ts` | added | 44 | 0 |
| 63 | `app/ui-preview/p3/provider-navigation.ts` | added | 17 | 0 |
| 64 | `app/ui-preview/p3/request-lifecycle.ts` | added | 37 | 0 |
| 65 | `app/ui-preview/p3/resource-download.ts` | added | 47 | 0 |
| 66 | `app/ui-preview/p3/route-inventory.ts` | added | 157 | 0 |
| 67 | `app/ui-preview/p3/runtime.ts` | added | 171 | 0 |
| 68 | `app/ui-preview/p3/scenarios.ts` | added | 58 | 0 |
| 69 | `app/ui-preview/preview.css` | modified | 3 | 12 |
| 70 | `app/ui-preview/vite.config.ts` | modified | 22 | 5 |

### production shared seam — 5

Узкие нейтральные точки расширения, необходимые Pages/browser runtime; production default остаётся native. Фактический production blast radius проверяется отдельно в R15.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `app/auth/provider-navigation.ts` | added | 18 | 0 |
| 2 | `app/browser-address.ts` | added | 37 | 0 |
| 3 | `app/forum/attachment-url.tsx` | added | 96 | 0 |
| 4 | `app/forum/resource-download-link.tsx` | added | 53 | 0 |
| 5 | `app/root-document.ts` | added | 38 | 0 |

### route — 44

Либо browser-safe import extraction, либо bounded document-navigation/resource compatibility для запуска тех же route modules в preview. Новых product routes в app/routes.ts нет.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `app/routes/admin-forum-hidden-attachment.ts` | modified | 1 | 1 |
| 2 | `app/routes/admin-history.tsx` | modified | 1 | 1 |
| 3 | `app/routes/admin-topic.tsx` | modified | 2 | 2 |
| 4 | `app/routes/admin-user.tsx` | modified | 4 | 1 |
| 5 | `app/routes/admin.tsx` | modified | 2 | 2 |
| 6 | `app/routes/attachment-download.ts` | modified | 4 | 4 |
| 7 | `app/routes/attachment-upload.ts` | modified | 5 | 9 |
| 8 | `app/routes/attention.tsx` | modified | 4 | 4 |
| 9 | `app/routes/authorization-admin.tsx` | modified | 7 | 4 |
| 10 | `app/routes/bookmarks.tsx` | modified | 1 | 1 |
| 11 | `app/routes/category.tsx` | modified | 1 | 1 |
| 12 | `app/routes/complaint-appeal-context.ts` | modified | 1 | 1 |
| 13 | `app/routes/complaint-appeal-review.tsx` | modified | 1 | 1 |
| 14 | `app/routes/complaint-review-context.ts` | modified | 1 | 1 |
| 15 | `app/routes/complaint-review.tsx` | modified | 1 | 1 |
| 16 | `app/routes/complaint-submit.ts` | modified | 4 | 4 |
| 17 | `app/routes/credential-sign-up.tsx` | modified | 1 | 1 |
| 18 | `app/routes/filters.tsx` | modified | 1 | 1 |
| 19 | `app/routes/home.tsx` | modified | 1 | 1 |
| 20 | `app/routes/locale-boundary.tsx` | modified | 2 | 2 |
| 21 | `app/routes/mentions.ts` | modified | 1 | 1 |
| 22 | `app/routes/notifications.tsx` | modified | 1 | 1 |
| 23 | `app/routes/owner-deactivate.ts` | modified | 5 | 5 |
| 24 | `app/routes/post-edit.ts` | modified | 3 | 0 |
| 25 | `app/routes/presence.ts` | modified | 3 | 3 |
| 26 | `app/routes/profile.tsx` | modified | 5 | 5 |
| 27 | `app/routes/reset-password.tsx` | modified | 2 | 2 |
| 28 | `app/routes/section.tsx` | modified | 2 | 2 |
| 29 | `app/routes/settings-administrator.tsx` | modified | 1 | 1 |
| 30 | `app/routes/settings-forum.tsx` | modified | 5 | 4 |
| 31 | `app/routes/settings-privacy.tsx` | modified | 2 | 3 |
| 32 | `app/routes/settings-user.tsx` | modified | 2 | 2 |
| 33 | `app/routes/super-admin-background.tsx` | modified | 1 | 1 |
| 34 | `app/routes/super-admin-data.tsx` | modified | 1 | 1 |
| 35 | `app/routes/super-admin-events.tsx` | modified | 1 | 1 |
| 36 | `app/routes/super-admin-files.tsx` | modified | 1 | 1 |
| 37 | `app/routes/super-admin-integrations.tsx` | modified | 1 | 1 |
| 38 | `app/routes/super-admin-localization.tsx` | modified | 1 | 1 |
| 39 | `app/routes/super-admin-monitor-history.tsx` | modified | 1 | 1 |
| 40 | `app/routes/super-admin-system.tsx` | modified | 1 | 1 |
| 41 | `app/routes/super-admin.tsx` | modified | 1 | 1 |
| 42 | `app/routes/topic.tsx` | modified | 2 | 2 |
| 43 | `app/routes/unread.tsx` | modified | 1 | 1 |
| 44 | `app/routes/verify-email.tsx` | modified | 14 | 5 |

### domain / application — 37

Преимущественно browser-safe import extraction и bounded compatibility fixes общего UI/handler поведения, выявленные real-browser composition. Новых permissions/domain states/product features не добавлено; broader regression — R15.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `app/admin/access.server.ts` | modified | 1 | 1 |
| 2 | `app/admin/forum.server.ts` | modified | 2 | 2 |
| 3 | `app/admin/structure-actions.server.ts` | modified | 6 | 7 |
| 4 | `app/admin/structure.server.ts` | modified | 4 | 5 |
| 5 | `app/admin/topic.tsx` | modified | 6 | 4 |
| 6 | `app/admin/users.server.ts` | modified | 1 | 1 |
| 7 | `app/admin/visibility-hide-form.tsx` | modified | 1 | 1 |
| 8 | `app/auth/account-security-view.tsx` | modified | 2 | 2 |
| 9 | `app/auth/auth-client.ts` | modified | 7 | 4 |
| 10 | `app/auth/credential-creation-view.tsx` | modified | 2 | 2 |
| 11 | `app/auth/credential-recovery-client.ts` | modified | 5 | 2 |
| 12 | `app/complaints/appeal-review-view.tsx` | modified | 2 | 1 |
| 13 | `app/complaints/queue-presentation.server.ts` | modified | 1 | 1 |
| 14 | `app/complaints/queue.server.ts` | modified | 4 | 4 |
| 15 | `app/complaints/review-view.tsx` | modified | 3 | 2 |
| 16 | `app/forum/actions.server.ts` | modified | 8 | 9 |
| 17 | `app/forum/attachment-presentation.tsx` | modified | 19 | 9 |
| 18 | `app/forum/content-generation-controls.tsx` | modified | 9 | 9 |
| 19 | `app/forum/editor-attachments.tsx` | modified | 11 | 6 |
| 20 | `app/forum/editor-permission.server.ts` | modified | 2 | 2 |
| 21 | `app/forum/markdown-editor.tsx` | modified | 5 | 2 |
| 22 | `app/forum/markdown.tsx` | modified | 15 | 8 |
| 23 | `app/forum/mutations.server.ts` | modified | 6 | 6 |
| 24 | `app/forum/read-availability.server.ts` | modified | 2 | 2 |
| 25 | `app/forum/topic-move.server.ts` | modified | 5 | 5 |
| 26 | `app/forum/views.tsx` | modified | 26 | 18 |
| 27 | `app/forum/visibility-actions.server.ts` | modified | 2 | 2 |
| 28 | `app/localization/content-generation-action.server.ts` | modified | 2 | 6 |
| 29 | `app/localization/content-generation-error.ts` | added | 6 | 0 |
| 30 | `app/localization/request-context.ts` | modified | 2 | 1 |
| 31 | `app/measures/presentation.server.ts` | modified | 1 | 1 |
| 32 | `app/measures/routes.server.ts` | modified | 5 | 5 |
| 33 | `app/profile/sections.server.ts` | modified | 8 | 8 |
| 34 | `app/root.tsx` | modified | 4 | 25 |
| 35 | `app/styles.css` | modified | 2 | 0 |
| 36 | `app/super-admin/current-loader.server.ts` | modified | 1 | 1 |
| 37 | `app/super-admin/native-loader.server.ts` | modified | 1 | 1 |

### DB-neutral contract / application service — 25

Извлечение существующих errors/validation/application service logic из PostgreSQL composition в runtime-neutral contracts/ports для повторного использования теми же production и preview handlers.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `db/account-state-errors.ts` | added | 28 | 0 |
| 2 | `db/admin-forum-error.ts` | added | 2 | 0 |
| 3 | `db/admin-history-error.ts` | added | 2 | 0 |
| 4 | `db/admin-users-error.ts` | added | 2 | 0 |
| 5 | `db/authorization-error.ts` | added | 13 | 0 |
| 6 | `db/authorization-service.ts` | modified | 29 | 24 |
| 7 | `db/complaint-storage-error.ts` | added | 2 | 0 |
| 8 | `db/complaints-service.ts` | modified | 6 | 3 |
| 9 | `db/forum-attachment-errors.ts` | added | 21 | 0 |
| 10 | `db/forum-attachment-id.ts` | added | 5 | 0 |
| 11 | `db/forum-errors.ts` | added | 9 | 0 |
| 12 | `db/forum-service.ts` | modified | 74 | 60 |
| 13 | `db/forum-storage-error.ts` | added | 6 | 0 |
| 14 | `db/forum-structure-contract.ts` | added | 36 | 0 |
| 15 | `db/owner-account-lifecycle-contract.ts` | added | 63 | 0 |
| 16 | `db/owner-overview-catalog.ts` | modified | 19 | 0 |
| 17 | `db/owner-profile-errors.ts` | added | 13 | 0 |
| 18 | `db/owner-profile-session-cursor.ts` | added | 48 | 0 |
| 19 | `db/owner-system-error.ts` | added | 2 | 0 |
| 20 | `db/registration-settings-error.ts` | added | 6 | 0 |
| 21 | `db/topic-move-error.ts` | added | 1 | 0 |
| 22 | `db/user-locale-error.ts` | added | 2 | 0 |
| 23 | `db/user-measure-service.ts` | added | 226 | 0 |
| 24 | `db/user-measures-error.ts` | added | 14 | 0 |
| 25 | `db/user-privacy-error.ts` | added | 14 | 0 |

### production DB/composition re-export — 32

Production PostgreSQL/composition files переключены на extracted neutral contracts/services и re-export прежних identities; schema/migration surface не меняется.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `db/account-state.ts` | modified | 2 | 27 |
| 2 | `db/attachment-draft-generation.ts` | modified | 2 | 6 |
| 3 | `db/authorization-repository.ts` | modified | 8 | 4 |
| 4 | `db/complaints-repository.ts` | modified | 1 | 1 |
| 5 | `db/forum-attachments.ts` | modified | 5 | 11 |
| 6 | `db/forum-repository.ts` | modified | 2 | 7 |
| 7 | `db/forum-structure.ts` | modified | 2 | 29 |
| 8 | `db/hyperdrive-admin-forum.ts` | modified | 2 | 1 |
| 9 | `db/hyperdrive-admin-history.ts` | modified | 2 | 1 |
| 10 | `db/hyperdrive-admin-users.ts` | modified | 2 | 1 |
| 11 | `db/hyperdrive-complaints.ts` | modified | 2 | 1 |
| 12 | `db/hyperdrive-forum-attachments.ts` | modified | 2 | 6 |
| 13 | `db/hyperdrive-forum-structure-reader.ts` | modified | 2 | 1 |
| 14 | `db/hyperdrive-forum-structure-writer.ts` | modified | 2 | 1 |
| 15 | `db/hyperdrive-forum.ts` | modified | 2 | 6 |
| 16 | `db/hyperdrive-owner-account-lifecycle.ts` | modified | 2 | 6 |
| 17 | `db/hyperdrive-owner-profile.ts` | modified | 2 | 1 |
| 18 | `db/hyperdrive-owner-system.ts` | modified | 2 | 1 |
| 19 | `db/hyperdrive-registration-settings.ts` | modified | 2 | 1 |
| 20 | `db/hyperdrive-topic-move.ts` | modified | 2 | 1 |
| 21 | `db/hyperdrive-user-locale.ts` | modified | 2 | 1 |
| 22 | `db/hyperdrive-user-measures.ts` | modified | 2 | 1 |
| 23 | `db/hyperdrive-user-privacy.ts` | modified | 2 | 6 |
| 24 | `db/owner-account-lifecycle.ts` | modified | 3 | 56 |
| 25 | `db/owner-overview-monitoring.ts` | modified | 2 | 19 |
| 26 | `db/owner-user-history.ts` | modified | 2 | 6 |
| 27 | `db/owner-user-profile.ts` | modified | 5 | 50 |
| 28 | `db/registration-settings.ts` | modified | 8 | 4 |
| 29 | `db/structure-browse.ts` | modified | 1 | 1 |
| 30 | `db/user-measure-policy.ts` | modified | 2 | 6 |
| 31 | `db/user-measures.ts` | modified | 10 | 215 |
| 32 | `db/user-privacy.ts` | modified | 2 | 7 |

### tests / test-support — 73

Проверки новых seams/runtime/adapters, production regressions затронутых common paths и browser/anti-drift harness; отдельной продуктовой реализации не вводят.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `.github/scripts/ci-exact-head.test.mjs` | added | 91 | 0 |
| 2 | `.github/scripts/ui-preview-publication.test.mjs` | added | 55 | 0 |
| 3 | `app/complaints/review-view.test.tsx` | modified | 19 | 2 |
| 4 | `app/forum/attachment-operation.test.tsx` | modified | 9 | 8 |
| 5 | `app/forum/attachment-presentation.test.tsx` | modified | 5 | 4 |
| 6 | `app/forum/content-generation-controls.test.tsx` | modified | 25 | 0 |
| 7 | `app/forum/edit-recovery.test.tsx` | modified | 3 | 2 |
| 8 | `app/forum/markdown.test.tsx` | modified | 31 | 2 |
| 9 | `app/forum/public-read.test.tsx` | modified | 38 | 4 |
| 10 | `app/routes/verify-email.test.tsx` | modified | 23 | 1 |
| 11 | `app/settings/shell.test.tsx` | modified | 57 | 11 |
| 12 | `app/ui-preview/build/browser-graph.test.ts` | added | 38 | 0 |
| 13 | `app/ui-preview/build/import-error-seams.test.ts` | added | 338 | 0 |
| 14 | `app/ui-preview/build/route-exports.test.ts` | added | 50 | 0 |
| 15 | `app/ui-preview/build/route-manifest.test.ts` | added | 61 | 0 |
| 16 | `app/ui-preview/build/route-modules.test.ts` | added | 62 | 0 |
| 17 | `app/ui-preview/build/source.test.ts` | added | 32 | 0 |
| 18 | `app/ui-preview/p0/action-bridge.test.ts` | added | 107 | 0 |
| 19 | `app/ui-preview/p0/attachment-lifetime.test.tsx` | added | 53 | 0 |
| 20 | `app/ui-preview/p0/attachment-urls.test.ts` | added | 70 | 0 |
| 21 | `app/ui-preview/p0/document.test.ts` | added | 208 | 0 |
| 22 | `app/ui-preview/p0/pages-address.test.ts` | added | 216 | 0 |
| 23 | `app/ui-preview/p0/pages-location.test.ts` | added | 71 | 0 |
| 24 | `app/ui-preview/p0/request-context.test.tsx` | added | 261 | 0 |
| 25 | `app/ui-preview/p0/resource-transport.test.ts` | added | 727 | 0 |
| 26 | `app/ui-preview/p0/route-adapter.test.ts` | added | 528 | 0 |
| 27 | `app/ui-preview/p0/route-component.test.tsx` | added | 225 | 0 |
| 28 | `app/ui-preview/p0/screen-server.test.ts` | added | 111 | 0 |
| 29 | `app/ui-preview/p0/xhr-transport.test.ts` | added | 120 | 0 |
| 30 | `app/ui-preview/p1/attachment-fixture.test.ts` | added | 448 | 0 |
| 31 | `app/ui-preview/p2/account-lifecycle.test.ts` | added | 85 | 0 |
| 32 | `app/ui-preview/p2/account-security.test.ts` | added | 279 | 0 |
| 33 | `app/ui-preview/p2/admin-capabilities.test.ts` | added | 215 | 0 |
| 34 | `app/ui-preview/p2/attachment-state.test.ts` | added | 170 | 0 |
| 35 | `app/ui-preview/p2/auth-http.test.ts` | added | 191 | 0 |
| 36 | `app/ui-preview/p2/authorization-management.test.ts` | added | 230 | 0 |
| 37 | `app/ui-preview/p2/authorization-read.test.ts` | added | 310 | 0 |
| 38 | `app/ui-preview/p2/authorization-targeted.test.ts` | added | 293 | 0 |
| 39 | `app/ui-preview/p2/authorization-writers.test.ts` | added | 267 | 0 |
| 40 | `app/ui-preview/p2/complaint-capabilities.test.ts` | added | 330 | 0 |
| 41 | `app/ui-preview/p2/context-inventory.test.ts` | added | 220 | 0 |
| 42 | `app/ui-preview/p2/credential-lifecycle.test.ts` | added | 114 | 0 |
| 43 | `app/ui-preview/p2/credential-sign-in.test.ts` | added | 226 | 0 |
| 44 | `app/ui-preview/p2/domain-facts.test.ts` | added | 247 | 0 |
| 45 | `app/ui-preview/p2/forum-capabilities.test.ts` | added | 311 | 0 |
| 46 | `app/ui-preview/p2/google-auth.test.ts` | added | 340 | 0 |
| 47 | `app/ui-preview/p2/localization-capabilities.test.ts` | added | 187 | 0 |
| 48 | `app/ui-preview/p2/owner-capabilities.test.ts` | added | 144 | 0 |
| 49 | `app/ui-preview/p2/owner-system.test.ts` | added | 58 | 0 |
| 50 | `app/ui-preview/p2/password-change.test.ts` | added | 427 | 0 |
| 51 | `app/ui-preview/p2/public-read-context.test.ts` | added | 190 | 0 |
| 52 | `app/ui-preview/p2/raw-baseline.test.ts` | added | 96 | 0 |
| 53 | `app/ui-preview/p2/registration-sign-up.test.ts` | added | 382 | 0 |
| 54 | `app/ui-preview/p2/registration-test-support.ts` | added | 19 | 0 |
| 55 | `app/ui-preview/p2/request-boundaries.test.ts` | added | 145 | 0 |
| 56 | `app/ui-preview/p2/scenario-profile.test.ts` | added | 80 | 0 |
| 57 | `app/ui-preview/p2/session-context.test.ts` | added | 193 | 0 |
| 58 | `app/ui-preview/p2/session-revocation.test.ts` | added | 345 | 0 |
| 59 | `app/ui-preview/p2/settings-persistence.test.ts` | added | 334 | 0 |
| 60 | `app/ui-preview/p3/forum-interactions.test.tsx` | added | 3308 | 0 |
| 61 | `app/ui-preview/p3/preview-mail.test.ts` | added | 53 | 0 |
| 62 | `app/ui-preview/p3/provider-navigation.test.ts` | added | 48 | 0 |
| 63 | `app/ui-preview/p3/route-inventory.test.ts` | added | 462 | 0 |
| 64 | `tests/browser/responsive/check.py` | modified | 21 | 18 |
| 65 | `tests/browser/responsive/history.tsx` | added | 72 | 0 |
| 66 | `tests/browser/responsive/main.tsx` | modified | 5 | 79 |
| 67 | `tests/browser/responsive/README.md` | modified | 6 | 4 |
| 68 | `tests/browser/responsive/vite.config.mjs` | modified | 2 | 1 |
| 69 | `tests/browser/ui-preview-p0/check.py` | added | 205 | 0 |
| 70 | `tests/browser/ui-preview-p1/check.py` | added | 157 | 0 |
| 71 | `tests/browser/ui-preview-p4/anti_drift.py` | added | 210 | 0 |
| 72 | `tests/browser/ui-preview-p4/check.py` | added | 767 | 0 |
| 73 | `tests/browser/ui-preview-p4/host.py` | added | 42 | 0 |

### workflow / script — 4

Exact-head CI, preview artifact/source verification, browser acceptance и main-only Pages publication.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `.github/scripts/ui-preview-source.mjs` | added | 8 | 0 |
| 2 | `.github/workflows/ci.yml` | modified | 82 | 27 |
| 3 | `.github/workflows/ui-preview-browser.yml` | added | 76 | 0 |
| 4 | `.github/workflows/ui-preview-pages.yml` | modified | 28 | 6 |

### build config — 2

Только diagnostic P0/P1 build scripts и включение extracted neutral module в TS config; dependency/lockfile изменений нет.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `package.json` | modified | 3 | 1 |
| 2 | `tsconfig.node.json` | modified | 1 | 0 |

### old-preview deletion — 3

Удаление прежнего параллельного Preview product/state/i18n слоя и его отдельного теста.

| # | File | Status | + | - |
|---:|---|---|---:|---:|
| 1 | `app/ui-preview/preview-app.test.tsx` | deleted | 0 | 185 |
| 2 | `app/ui-preview/preview-app.tsx` | deleted | 0 | 2178 |
| 3 | `app/ui-preview/preview-i18n.ts` | deleted | 0 | 81 |


## 5. R2 closure criteria

R2 required:
- every changed file classified;
- census reconciled with GitHub;
- every changed file attributable to #373 scope;
- no undeclared product/domain expansion;
- no second product/backend layer;
- production behavior changes identified rather than hidden;
- old preview consumers removed;
- shared seams bounded and necessary at architecture level.

The source/diff review above satisfies those R2 criteria on the recorded exact head.

Final post-commit self-check: **PASS**. The ledger contains 295 rows / 295 unique paths, 0 duplicates, 0 unclassified paths, status totals 156 added / 136 modified / 3 deleted, and arithmetic +27,722 / -3,479. Final stability recheck: #373 remains `9206ffe586479c1149f4409e4222490507a78136`; current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; merge base remains `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`; ahead/behind remains 462/15. **R2 is closed.**
