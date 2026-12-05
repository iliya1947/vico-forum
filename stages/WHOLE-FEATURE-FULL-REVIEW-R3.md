# R3 — generated routes, route modules and Framework/Data Router adaptation

Implementation PR: **#373**  
Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main baseline: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Verdict

**R3 COMPLETE / PASS — source and Framework-contract review only.**

This verdict covers the complete R3 source scope from `stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`: generated route tree, real module resolution, export adaptation, client/server delegation, middleware/error semantics, document/root mapping, browser-safe import boundary and error identity.

It does **not** claim coordinator CI or Chromium acceptance. By the canonical full-review plan, those gates are intentionally deferred until after coordinator R0–R18 and independent PASS; R16 reviews build/workflow/publication source and R17 reviews browser-harness source before those later gates.

No B1–B13 result was used as evidence.

## 1. Full route-tree census

Independent parse of current `app/routes.ts` plus Framework root produced:

- route IDs: **87 / 87**;
- root children: **6**;
- locale-boundary children: **80**;
- index routes: **2** — `routes/locale-negotiation`, `routes/home`;
- wildcard routes: **1** — `routes/not-found`;
- pathless nodes: root only;
- explicit route IDs in current config: **0**;
- explicit `caseSensitive` overrides in current config: **0**;
- duplicate IDs: **0**;
- duplicate files: **0**;
- duplicate sibling paths: **0**.

All 87 module files in this ledger were fetched and read from exact #373 head; no module file was missing.

| # | Route ID | Module file | Parent | Path/index | caseSensitive |
|---:|---|---|---|---|---|
| 1 | `root` | `root.tsx` | `—` | `—` | default false |
| 2 | `routes/locale-negotiation` | `routes/locale-negotiation.ts` | `root` | index | default false |
| 3 | `routes/auth-api` | `routes/auth-api.ts` | `root` | `api/auth/*` | default false |
| 4 | `routes/attachment-upload` | `routes/attachment-upload.ts` | `root` | `api/attachments` | default false |
| 5 | `routes/attachment-download` | `routes/attachment-download.ts` | `root` | `api/attachments/file/:attachmentId` | default false |
| 6 | `routes/api` | `routes/api.ts` | `root` | `api/*` | default false |
| 7 | `routes/locale-boundary` | `routes/locale-boundary.tsx` | `root` | `:locale` | default false |
| 8 | `routes/home` | `routes/home.tsx` | `routes/locale-boundary` | index | default false |
| 9 | `routes/category` | `routes/category.tsx` | `routes/locale-boundary` | `categories/:categoryId` | default false |
| 10 | `routes/section` | `routes/section.tsx` | `routes/locale-boundary` | `sections/:sectionId` | default false |
| 11 | `routes/topic` | `routes/topic.tsx` | `routes/locale-boundary` | `topics/:topicId` | default false |
| 12 | `routes/complaint-submit` | `routes/complaint-submit.ts` | `routes/locale-boundary` | `topics/:topicId/complaints` | default false |
| 13 | `routes/complaint-priority-settings` | `routes/complaint-priority-settings.tsx` | `routes/locale-boundary` | `attention/complaints/settings` | default false |
| 14 | `routes/complaint-triage` | `routes/complaint-triage.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId` | default false |
| 15 | `routes/complaint-activity` | `routes/complaint-activity.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/activity` | default false |
| 16 | `routes/complaint-review` | `routes/complaint-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/review` | default false |
| 17 | `routes/complaint-history` | `routes/complaint-history.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/history` | default false |
| 18 | `routes/complaint-result` | `routes/complaint-result.tsx` | `routes/locale-boundary` | `complaints/:caseId/result` | default false |
| 19 | `routes/complaint-appeal-review` | `routes/complaint-appeal-review.tsx` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId` | default false |
| 20 | `routes/complaint-appeal-context` | `routes/complaint-appeal-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/context/:postId` | default false |
| 21 | `routes/complaint-appeal-evidence` | `routes/complaint-appeal-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/appeals/:appealId/evidence/:attachmentId` | default false |
| 22 | `routes/complaint-review-context` | `routes/complaint-review-context.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/context/:postId` | default false |
| 23 | `routes/complaint-review-evidence` | `routes/complaint-review-evidence.ts` | `routes/locale-boundary` | `attention/complaints/:caseId/evidence/:attachmentId` | default false |
| 24 | `routes/post-edit` | `routes/post-edit.ts` | `routes/locale-boundary` | `posts/:postId/edit` | default false |
| 25 | `routes/search` | `routes/search.tsx` | `routes/locale-boundary` | `search` | default false |
| 26 | `routes/popular` | `routes/popular.tsx` | `routes/locale-boundary` | `popular` | default false |
| 27 | `routes/unanswered` | `routes/unanswered.tsx` | `routes/locale-boundary` | `unanswered` | default false |
| 28 | `routes/unread` | `routes/unread.tsx` | `routes/locale-boundary` | `unread` | default false |
| 29 | `routes/bookmarks` | `routes/bookmarks.tsx` | `routes/locale-boundary` | `bookmarks` | default false |
| 30 | `routes/filters` | `routes/filters.tsx` | `routes/locale-boundary` | `filters` | default false |
| 31 | `routes/profile` | `routes/profile.tsx` | `routes/locale-boundary` | `users/:userId` | default false |
| 32 | `routes/owner-deactivate` | `routes/owner-deactivate.ts` | `routes/locale-boundary` | `users/:userId/owner/deactivate` | default false |
| 33 | `routes/account-measures` | `routes/account-measures.tsx` | `routes/locale-boundary` | `account/measures` | default false |
| 34 | `routes/account-measure` | `routes/account-measure.tsx` | `routes/locale-boundary` | `account/measures/:measureId` | default false |
| 35 | `routes/credential-sign-in` | `routes/credential-sign-in.tsx` | `routes/locale-boundary` | `sign-in` | default false |
| 36 | `routes/credential-sign-up` | `routes/credential-sign-up.tsx` | `routes/locale-boundary` | `sign-up` | default false |
| 37 | `routes/forgot-password` | `routes/forgot-password.tsx` | `routes/locale-boundary` | `forgot-password` | default false |
| 38 | `routes/reset-password` | `routes/reset-password.tsx` | `routes/locale-boundary` | `reset-password` | default false |
| 39 | `routes/verify-email` | `routes/verify-email.tsx` | `routes/locale-boundary` | `verify-email` | default false |
| 40 | `routes/resend-verification` | `routes/resend-verification.tsx` | `routes/locale-boundary` | `resend-verification` | default false |
| 41 | `routes/settings` | `routes/settings.tsx` | `routes/locale-boundary` | `settings` | default false |
| 42 | `routes/settings-forum` | `routes/settings-forum.tsx` | `routes/locale-boundary` | `settings/forum` | default false |
| 43 | `routes/settings-user` | `routes/settings-user.tsx` | `routes/locale-boundary` | `settings/user` | default false |
| 44 | `routes/settings-account` | `routes/settings-account.tsx` | `routes/locale-boundary` | `settings/account` | default false |
| 45 | `routes/settings-privacy` | `routes/settings-privacy.tsx` | `routes/locale-boundary` | `settings/privacy` | default false |
| 46 | `routes/settings-administrator` | `routes/settings-administrator.tsx` | `routes/locale-boundary` | `settings/administrator` | default false |
| 47 | `routes/presence` | `routes/presence.ts` | `routes/locale-boundary` | `presence` | default false |
| 48 | `routes/notifications` | `routes/notifications.tsx` | `routes/locale-boundary` | `notifications` | default false |
| 49 | `routes/mentions` | `routes/mentions.ts` | `routes/locale-boundary` | `mentions` | default false |
| 50 | `routes/attention` | `routes/attention.tsx` | `routes/locale-boundary` | `attention` | default false |
| 51 | `routes/tags` | `routes/tags.tsx` | `routes/locale-boundary` | `tags` | default false |
| 52 | `routes/tag` | `routes/tag.tsx` | `routes/locale-boundary` | `tags/:tagKey` | default false |
| 53 | `routes/admin-users` | `routes/admin-users.tsx` | `routes/locale-boundary` | `admin/users` | default false |
| 54 | `routes/admin-measures` | `routes/admin-measures.tsx` | `routes/locale-boundary` | `admin/measures` | default false |
| 55 | `routes/admin-measure` | `routes/admin-measure.tsx` | `routes/locale-boundary` | `admin/measures/:measureId` | default false |
| 56 | `routes/admin-user` | `routes/admin-user.tsx` | `routes/locale-boundary` | `admin/users/:userId` | default false |
| 57 | `routes/admin-forum` | `routes/admin-forum.tsx` | `routes/locale-boundary` | `admin/forum` | default false |
| 58 | `routes/admin-forum-destinations` | `routes/admin-forum-destinations.ts` | `routes/locale-boundary` | `admin/forum/destinations` | default false |
| 59 | `routes/admin-topic-move` | `routes/admin-topic-move.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/move` | default false |
| 60 | `routes/admin-forum-content` | `routes/admin-forum-content.tsx` | `routes/locale-boundary` | `admin/forum/content` | default false |
| 61 | `routes/admin-category` | `routes/admin-category.tsx` | `routes/locale-boundary` | `admin/forum/categories/:categoryId` | default false |
| 62 | `routes/admin-section` | `routes/admin-section.tsx` | `routes/locale-boundary` | `admin/forum/sections/:sectionId` | default false |
| 63 | `routes/admin-topic` | `routes/admin-topic.tsx` | `routes/locale-boundary` | `admin/forum/topics/:topicId` | default false |
| 64 | `routes/admin-forum-inspect` | `routes/admin-forum-inspect.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/inspect` | default false |
| 65 | `routes/admin-forum-hidden-attachment` | `routes/admin-forum-hidden-attachment.ts` | `routes/locale-boundary` | `admin/forum/topics/:topicId/posts/:postId/attachments/:attachmentId` | default false |
| 66 | `routes/admin-history` | `routes/admin-history.tsx` | `routes/locale-boundary` | `admin/history` | default false |
| 67 | `routes/admin` | `routes/admin.tsx` | `routes/locale-boundary` | `admin` | default false |
| 68 | `routes/super-admin` | `routes/super-admin.tsx` | `routes/locale-boundary` | `super-admin` | default false |
| 69 | `routes/super-admin-monitoring` | `routes/super-admin-monitoring.tsx` | `routes/locale-boundary` | `super-admin/monitoring` | default false |
| 70 | `routes/super-admin-system` | `routes/super-admin-system.tsx` | `routes/locale-boundary` | `super-admin/monitoring/system` | default false |
| 71 | `routes/super-admin-accounts` | `routes/super-admin-accounts.tsx` | `routes/locale-boundary` | `super-admin/monitoring/accounts` | default false |
| 72 | `routes/super-admin-security` | `routes/super-admin-security.tsx` | `routes/locale-boundary` | `super-admin/monitoring/security` | default false |
| 73 | `routes/super-admin-forum` | `routes/super-admin-forum.tsx` | `routes/locale-boundary` | `super-admin/monitoring/forum` | default false |
| 74 | `routes/super-admin-background` | `routes/super-admin-background.tsx` | `routes/locale-boundary` | `super-admin/monitoring/background` | default false |
| 75 | `routes/super-admin-localization` | `routes/super-admin-localization.tsx` | `routes/locale-boundary` | `super-admin/monitoring/localization` | default false |
| 76 | `routes/super-admin-integrations` | `routes/super-admin-integrations.tsx` | `routes/locale-boundary` | `super-admin/monitoring/integrations` | default false |
| 77 | `routes/super-admin-data` | `routes/super-admin-data.tsx` | `routes/locale-boundary` | `super-admin/monitoring/data` | default false |
| 78 | `routes/super-admin-files` | `routes/super-admin-files.tsx` | `routes/locale-boundary` | `super-admin/monitoring/files` | default false |
| 79 | `routes/super-admin-administration` | `routes/super-admin-administration.tsx` | `routes/locale-boundary` | `super-admin/monitoring/administration` | default false |
| 80 | `routes/super-admin-moderation` | `routes/super-admin-moderation.tsx` | `routes/locale-boundary` | `super-admin/monitoring/moderation` | default false |
| 81 | `routes/super-admin-notifications` | `routes/super-admin-notifications.tsx` | `routes/locale-boundary` | `super-admin/monitoring/notifications` | default false |
| 82 | `routes/super-admin-monitor-history` | `routes/super-admin-monitor-history.tsx` | `routes/locale-boundary` | `super-admin/monitoring/:area/:monitorKey/history` | default false |
| 83 | `routes/super-admin-events` | `routes/super-admin-events.tsx` | `routes/locale-boundary` | `super-admin/events` | default false |
| 84 | `routes/super-admin-infrastructure` | `routes/super-admin-infrastructure.tsx` | `routes/locale-boundary` | `super-admin/infrastructure` | default false |
| 85 | `routes/authorization-admin` | `routes/authorization-admin.tsx` | `routes/locale-boundary` | `admin/authorization` | default false |
| 86 | `routes/under-development` | `routes/under-development.tsx` | `routes/locale-boundary` | `under-development` | default false |
| 87 | `routes/not-found` | `routes/not-found.ts` | `routes/locale-boundary` | `*` | default false |

## 2. Manifest and module-registry review

Reviewed in full:
- `app/ui-preview/build/route-manifest.ts`;
- `app/ui-preview/build/route-modules.ts`;
- `app/ui-preview/build/route-exports.ts`;
- current `app/routes.ts`;
- every current route module.

Confirmed:
1. The serializable descriptor preserves `id/file/path/index/caseSensitive/children`.
2. Root is explicitly `root`; ordinary default IDs are normalized route file names without extension.
3. File resolution is constrained to the app directory and unresolved files fail.
4. Duplicate IDs and invalid index children fail.
5. Registry imports exactly the files in the generated descriptor tree; full final/P1 registry has no handwritten route list.
6. P0 intentionally selects a bounded proof subset while retaining the full descriptor manifest.
7. Current tree contains no test route module.
8. A current module missing from the registry or a foreign/duplicate module fails instead of being guessed.

The implementation uses supported `@react-router/dev/routes` only at Vite/build time. Generated browser source contains route descriptors/static dynamic imports, not the dev route-config package or a private Framework compiler manifest.

## 3. Runtime-export census and fail-closed boundary

Every current route module's runtime exports were inspected.

Current special cases:
- `clientAction`: `routes/category`, `routes/section`, `routes/topic`;
- `clientLoader`: none;
- server `middleware`: `routes/locale-boundary`;
- `clientMiddleware`: none;
- `shouldRevalidate`: complaint review/result/appeal review and account/admin measure routes;
- `handle.documentNavigation`: `routes/post-edit`, `routes/admin-user`;
- current route `links`: none;
- root-only `Layout`: current `app/root.tsx`;
- bounded helper exports are allowed only on their declared modules.

No unexpected current runtime export was found.

A separate 87/87 scan found:
- wildcard exports: **0**;
- namespace exports: **0**;
- destructured runtime export declarations: **0**.

`route-exports.ts` fails closed on unsupported runtime exports. `HydrateFallback` is a valid React Router Framework export in v8.3.1 but is intentionally unsupported by this preview contract and therefore causes a build-time failure rather than being silently dropped. No current route exports it.

The root `Layout` source is checked against the expected document-shell token contract. A root Layout change therefore cannot silently disappear from preview.

## 4. Framework/Data Router adaptation

Reviewed in full:
- `app/ui-preview/p0/route-adapter.ts`;
- `app/ui-preview/p0/action-bridge.ts`;
- `app/ui-preview/p0/screen-server.ts`;
- `app/ui-preview/p0/route-kind.ts`;
- current special route modules and shared client-action/revalidation helpers.

Confirmed:
1. Original route IDs, path/index/caseSensitive and `handle` are retained in Data Router route objects.
2. Framework Components receive `loaderData/actionData/params/matches` through one generic wrapper; ErrorBoundary receives `error/loaderData/actionData/params` while `useRouteError` still resolves the same route error.
3. Direct loaders/actions are preserved; real client handlers run when present.
4. `clientAction/serverAction` and generic `clientLoader/serverLoader` use a cloned server request and one memoized delegate promise, so the corresponding server handler cannot run twice through one client delegate.
5. Client consumption of body/headers cannot mutate the server delegate's Request.
6. `request`, virtual `url`, params, pattern, context and AbortSignal are carried independently and consistently.
7. Missing browser Origin is added only for the local virtual request; an explicit foreign Origin remains foreign for the product guard.
8. Server middleware is executed in the local server-handler pipeline and is not also installed as Data Router middleware; client middleware is run through Data Router `runClientMiddleware`.
9. Grouped direct server loaders share one middleware pipeline; client-delegated server handlers use their own selected route pipeline exactly once.
10. Returned data/Response/data(), thrown Response/data()/redirect and middleware short-circuit/error paths retain the Framework/Data Router distinction.
11. Action status is propagated to `shouldRevalidate` for plain client action results, including bodyless 204/205 results.
12. Missing ancestor modules and foreign modules fail instead of being silently omitted.

Current route semantics were independently inspected:
- Category/Section client action delegates to the shared editor client action.
- Topic client action delegates once and applies only its existing hide-topic redirect transform.
- Locale middleware sets `localeContext` before loaders.
- Current `shouldRevalidate` functions implement the existing targeted conflict/stale-measure rules.
- Both current document-navigation aliases retain their `handle`.

## 5. Exact React Router 8.3.1 comparison

The adapter was checked against the **exact upstream tag `react-router@8.3.1`** in the official React Router repository, not against an unspecified current version.

Compared source:
- `packages/react-router/lib/dom/ssr/routeModules.ts`;
- `packages/react-router/lib/dom/ssr/single-fetch.tsx`;
- `packages/react-router/lib/dom/ssr/components.tsx`;
- `packages/react-router-dev/vite/with-props.ts`.

Relevant upstream semantics confirmed:
1. Framework client route module surface contains clientAction/clientLoader/clientMiddleware/ErrorBoundary/HydrateFallback/Layout/default/handle/links/meta/shouldRevalidate; server module adds action/headers/loader/middleware.
2. `clientAction` receives `serverAction`; `clientLoader` receives `serverLoader`.
3. Framework Data Strategy runs client middleware around its strategy.
4. Single-fetch action logic preserves Response/route-error/data-with-init directly and proxies server action status through a `data()` wrapper for an otherwise plain client result. Project action bridge follows the same status model.
5. Framework Meta slices active matches at the error boundary, passes the active error to the meta chain, evaluates parent-to-child and inherits leaf metadata only when a child has no meta export.
6. Framework build transforms default/ErrorBoundary components to provide route-module props; the project's generic wrappers expose the corresponding current props without per-screen code.
7. `headers` is server HTTP/document-response behavior; it is not a Data Router screen RouteObject feature. The project does not falsely treat route `headers` as client UI state.

## 6. Root/document behavior

Reviewed:
- `app/root.tsx`;
- `app/root-document.ts`;
- `app/ui-preview/p0/document.ts`;
- `app/ui-preview/p3/runtime.ts`;
- P0/P1/final Vite configs.

Confirmed:
1. The actual root default App remains the adapted root component.
2. The Framework `Layout` is not nested inside the embedded Data Router.
3. Preview document uses the same extracted locale/dir resolution as production.
4. The same pre-paint theme bootstrap is injected by Vite.
5. Actual current route meta functions are evaluated with Framework-style loaderData/params/location/matches/error semantics.
6. Active meta/links are cut at the error boundary.
7. Current meta descriptors are supported string-title/meta descriptors; no current route exports `links`.
8. Shared `app/styles.css` remains reachable through the real root module; the outer controller also imports it plus `preview.css`.
9. Data Router `ScrollRestoration` is mounted in the runtime instead of running Framework hydration Scripts twice.
10. A changed root Layout fails the build contract rather than being silently lost.

## 7. Browser import graph and server-only boundaries

The current 87 route modules were scanned for runtime imports of:
- `.server` helpers;
- Hyperdrive/PostgreSQL/Node/Cloudflare;
- Worker/provider/bootstrap families.

Every unique runtime `.server` helper reachable directly from current routes was fetched and its runtime imports inspected. Their runtime DB dependencies were then traced through the additional Owner-monitoring layer.

Result:
- no traced route/server-helper chain reaches a runtime `pg` import;
- no traced chain reaches a Hyperdrive constructor;
- no traced chain reaches a Cloudflare/Worker binding;
- no traced chain reaches provider/server bootstrap;
- DB imports used by those helpers are neutral errors/contracts/policies/read shapes and browser-safe helpers;
- Owner monitoring transitive imports resolve to pure catalog/history/operational-fact modules, not PostgreSQL composition.

Root resource routes were checked separately because their dependencies do not all carry a `.server` suffix:
- Auth API uses the injected `AuthRuntime` request context, not Better Auth production composition.
- Attachment routes use injected attachment store/bucket contexts and browser-safe validation.
- Catch-all API is local 404.
- Locale negotiation uses injected registry/session contexts.

The final Vite build contains `previewBrowserGraphPlugin`, which rejects reachable Node/Cloudflare/Vite browser-external/pg/Hyperdrive infrastructure and external HTTP module imports. P0 and P1 remain unpublished diagnostic builds; final emitted-graph execution is intentionally a later coordinator gate, not claimed here.

## 8. Error-class identity

`app/ui-preview/build/import-error-seams.test.ts` was read fully.

It verifies constructor identity across neutral and production exports for the current extracted seams, including forum/account/authorization/content-generation/measures, structure/topic-move, attachments, complaint storage, Owner profile/lifecycle/system, registration settings, user locale/privacy, Admin availability and structure read/write errors.

The source review found no duplicate replacement error class in the route import path that would break existing `instanceof` handling.

## 9. R3 test-evidence source review

The following R3 test sources were read to the end:
- `route-manifest.test.ts`;
- `route-modules.test.ts`;
- `route-exports.test.ts`;
- `action-bridge.test.ts`;
- `route-adapter.test.ts`;
- `route-component.test.tsx`;
- `screen-server.test.ts`;
- `document.test.ts`;
- `browser-graph.test.ts`;
- `import-error-seams.test.ts`.

Their assertions cover current/synthetic negative cases for manifest, module registry, exports, component/error props, client/server delegation, middleware, status/error/redirect behavior, document metadata, browser graph and extracted error identities.

These tests were **not executed by Mira in R3**. That is not being represented as a test PASS. The canonical workflow forbids coordinator CI/runtime gates before independent PASS. Their source validity and coverage are the R3 evidence; later exact-head execution remains governed by the full-review gate sequence.

## 10. Reverse R3 gap audit

Canonical R3 checklist:

| Required R3 item | Result |
|---|---|
| all route IDs | covered 87/87 |
| path/index/pathless/wildcard/caseSensitive | covered |
| module resolution | covered; 87 files read |
| Component/default/ErrorBoundary | covered |
| loader/action/clientLoader/clientAction | covered |
| middleware/clientMiddleware | covered |
| shouldRevalidate/handle/meta/links | covered |
| other current supported exports | covered |
| unsupported runtime exports fail closed | covered |
| params/request/context normalization | covered |
| client↔server exactly once | covered |
| thrown Response/redirect/error semantics | covered |
| root/document behavior | covered |
| IDs for useMatches/useRouteLoaderData | preserved |
| browser import graph source boundary | covered |
| server-only constructors | traced |
| error-class identity | covered |
| no real DB/Worker/provider bootstrap in route graph | covered |
| coordinator emitted-build/Chromium execution | intentionally later gate, not R3 |

## 11. Findings/classification

Confirmed **current-task R3 source defects: 0**.

Confirmed unrelated current-Stage defects found in this R3 pass: **0**.

Future-only items requiring correction now: **0**.

Intentional fail-closed future change cases such as introducing a currently unsupported Framework runtime export are not marked as implemented; they are rejected visibly and therefore are not current defects.

## 12. Closure

R3 source scope is complete on exact #373 head `9206ffe586479c1149f4409e4222490507a78136`.

Post-record stability check: **PASS**. Evidence file re-read contains 87 route rows / 87 unique IDs with no duplicates. #373 remains `9206ffe586479c1149f4409e4222490507a78136`; current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. No implementation-head movement occurred. **R3 is closed.**
