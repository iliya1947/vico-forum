# Whole-feature coordinator review — baseline and finite coverage map

Implementation PR: #373  
Stable exact head: `9206ffe586479c1149f4409e4222490507a78136`  
PR target/base metadata: `main` / `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`  
Current main checked for this review: `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Block 1 result

**PASS — baseline and review scope are fixed. No implementation verdict is made by this block.**

Current main and #373 are historically diverged, but the main-only delta relevant to the review contains only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`. No current-main product/runtime/route/PLAN source changed outside #373. Therefore the exact implementation head remains reviewable, while the current AGENTS.md review policy applies.

The whole-feature review is not a review of the latest correction only. #373 contains:

- **295 changed files**;
- **250 commits**;
- **+27,722 / -3,479** lines by GitHub PR file census;
- generated route scope: **87 route IDs including root** (86 configured entries + root);
- P3 representative route inventory: **87 route probes**;
- P3 action catalogue: **29 action route entries / 99 command variants**.

## Authoritative scope

Apply, in this order where they overlap:

1. current `AGENTS.md`;
2. service `RULES.md`;
3. `TASK.md`;
4. current `WORKFLOW.md`;
5. canonical `PLAN.md`;
6. current `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`;
7. `docs/UI_UX_PASS.md` where PLAN explicitly depends on the UI/UX preview/product contract;
8. actual #373 diff, current route tree, dependencies and tests.

Current product phase: pre-release; Stage 0–5 repository/local-CI complete; Stage 6 external integration paused; UI/UX product pass is current standalone priority.

## Explicit non-scope / future boundaries

These are not defects of #373 by themselves:

- real Neon/PostgreSQL/Hyperdrive production operation;
- live Google OAuth;
- real Resend/Brevo delivery or DNS;
- real Queue/translation provider execution;
- durable production save parity where PLAN permits representative/transient outcomes;
- P6 deployed Pages SHA/smoke before #373 merge;
- deferred visual polish or future product functions not currently implemented in main.

They become current-task defects only if preview falsely claims them, unexpectedly depends on them, leaks into them, or fails to represent an existing current product function required by PLAN.

## Finite review blocks

Each block must record checked objects, method, result/evidence and unavailable parts. A finding does not end the block or the whole pass.

### B1 — Generated routes, imports and framework adaptation
- `app/routes.ts` is sole route authority.
- route IDs/tree/index/pathless/wildcard/case sensitivity.
- module registry and unsupported export detection.
- real Component/ErrorBoundary/loader/action/clientLoader/clientAction/middleware delegation.
- normalized Framework entry arguments and client/server separation.
- root/document/meta/links behavior.
- browser-safe import graph and fail-closed infrastructure constructors.

### B2 — URL, navigation, Pages codec and history
- virtual ↔ Pages codec, build key and strict bootstrap parsing.
- Router Link/createHref, relative links, Form/fetcher targets.
- native same-origin anchors/reloadDocument address boundary.
- external/mailto/download distinction.
- query/hash/deep link/share/new tab/refresh.
- Back/Forward/BFCache/history races and path/controller synchronization.
- project-subpath behavior and locale preservation.

### B3 — Local HTTP, Static Handler and XHR
- method/query/headers/body/FormData/File/signal/Origin.
- resource versus screen route trees and middleware.
- plain/data/Response/thrown response/error normalization.
- 404/405/HEAD/204/status/headers/redirects and redirect loop boundary.
- abort/stale generation behavior.
- unknown internal API fail-closed behavior.
- XHR open/headers/send/progress/abort/load/error and native delegation allowlist.

### B4 — Runtime lifecycle and isolation
- transport installed before route/auth imports.
- one wrapper per runtime; reset/remount/StrictMode/dispose.
- generation fencing, requests/timers/subscriptions cleanup.
- actor/scenario/locale/theme/viewport/reset behavior.
- controller ↔ iframe source/origin checks.
- preview storage/key isolation and stale private state.

### B5 — Fixture model, identities and typed capability coverage
- referential integrity and stable IDs.
- Guest/member/privileged/Owner identities, raw permissions and exact Owner binding.
- no actor-driven ownership rewriting.
- current context/capability inventory versus actual production contexts.
- public/private/Owner projections.
- scenarios/faults/delays without generic fake-success fallback.
- cross-reader consistency, pagination/cardinality and transient-state boundaries.

### B6 — Auth, session and Account/Settings chains
- sign-up/sign-in/sign-out and simulated Google.
- verification/resend, forgot/reset, password creation/change.
- two-phase email change; Google link/unlink.
- own sessions/session rotation/revocation.
- registration flags, account status/inactive cases.
- all five current AuthMailPurpose values; accepted and non-accepted outcomes.
- no internal proof helper as browser acceptance substitute.
- proof capture/scrub and clean controller/share state.

### B7 — Public forum, personal and editor/Help interactions
- Home/category/section/topic/profile/search/tags/popular/unanswered/unread/not-found.
- create topic/reply, quote/reply relations, own post/title edit.
- solved/best answer and Help modes/signals/duplicate flows.
- Watch/bookmarks/Mute/Block/Reveal/read state/notifications/presence.
- Editor modes/Markdown/code/table/spoiler/clipboard/mentions.
- translation generation/status/original presentation.
- actual handler/result/revalidation/redirect rather than fixture-only success text.

### B8 — Attachments/native resources/lifetime
- upload and cancellation through real attachment action.
- download/inline/text modes and protected evidence downloads.
- published versus draft resources.
- XHR progress/error/abort.
- Blob URL registry, sharing and final-consumer release.
- remove/replacement/reset/dispose and stale-generation behavior.
- MIME/filename/range/private access boundaries.

### B9 — Admin, authorization, measures, complaints and Owner
- Admin indexes/details/search/pagination/structure/topic/visibility/history.
- role/grant/assignment/override reads and Owner-only writes.
- measures own/admin details, restrictions, expiry, appeals.
- complaint submission/queue/priority/activity/review/context/evidence/decision/history/result/appeal/notes.
- Attention Signals/Security.
- unified profile protected sections/deactivation.
- all existing Super-admin monitoring areas, events/history and truthful Infrastructure placeholder.
- permission denied/inactive/restricted/error variants.

### B10 — Route/action/control census and test validity
- all **87 route IDs** have representative route result/refusal.
- all **29 action entries / 99 command variants** are reconciled against current route exports and visible controls.
- visible current controls not represented by action catalogue are separately enumerated.
- tests prove final observable effect, not merely loaderData/router idle/old DOM.
- stale/obsolete assertions, impossible fixtures, direct internal shortcuts and false positives.
- all instances of any newly found defect class are checked before handoff.

### B11 — Browser acceptance and anti-drift
- actual Chromium harness scope: EN/RU/HE+RTL, desktop/mobile/intermediate as applicable.
- public/auth/private/Owner, editor, complaints, attachments.
- pending/error/success, keyboard/focus and relevant responsive boundaries.
- deep link/new tab/refresh/Back/Forward/hash/reset/actor race/abort/cleanup.
- unexpected backend-like network fails the run.
- anti-drift experiment proves shared button/link/handler and newly added ordinary route propagate without preview screen/router duplication.

### B12 — P5 cutover, workflows and production-default blast radius
- one public preview entry; old Preview product layer removed.
- no duplicate product screens/actions/manual can* rules/blanket blockers.
- shared production seams preserve production defaults.
- package/build/type/lint surfaces.
- main-only Pages publication, exact-source/provenance/build-key behavior.
- CI/acceptance trigger and exact-head pinning rules.
- no feature/service branch overwrite of canonical Pages.

### B13 — Final reverse-consumer and cross-block pass
- reverse-consumer census for every shared mechanism introduced or changed by #373.
- revisit all defect classes previously seen in R1–R4: route/export adaptation, address/navigation, HTTP/error semantics, async DOM commit/races, fixture cardinality, mail consumers, Blob lifetime and test harness assumptions.
- classify every finding as current-task, unrelated current-Stage, or future.
- all current-task findings from the completed pass form one correction package.

## Completion gate for Mira review

Mira whole-feature source review reaches PASS only when:

- B1–B13 are completed on the same stable exact head;
- no confirmed current-task source finding remains;
- all available non-CI review work is complete;
- unavailable checks are explicitly identified.

Only then may the independent reviewer be activated on that same exact head. Coordinator CI/acceptance remains after independent PASS under current AGENTS.md.

## Exact changed-file census

### .github — 6

- `.github/scripts/ci-exact-head.test.mjs` — added, +91/-0
- `.github/scripts/ui-preview-publication.test.mjs` — added, +55/-0
- `.github/scripts/ui-preview-source.mjs` — added, +8/-0
- `.github/workflows/ci.yml` — modified, +82/-27
- `.github/workflows/ui-preview-browser.yml` — added, +76/-0
- `.github/workflows/ui-preview-pages.yml` — modified, +28/-6

### app/ui-preview — 125

- `app/ui-preview/build-key.ts` — added, +7/-0
- `app/ui-preview/build/browser-graph.test.ts` — added, +38/-0
- `app/ui-preview/build/browser-graph.ts` — added, +26/-0
- `app/ui-preview/build/import-error-seams.test.ts` — added, +338/-0
- `app/ui-preview/build/route-exports.test.ts` — added, +50/-0
- `app/ui-preview/build/route-exports.ts` — added, +77/-0
- `app/ui-preview/build/route-manifest.test.ts` — added, +61/-0
- `app/ui-preview/build/route-manifest.ts` — added, +69/-0
- `app/ui-preview/build/route-modules.test.ts` — added, +62/-0
- `app/ui-preview/build/route-modules.ts` — added, +78/-0
- `app/ui-preview/build/source.test.ts` — added, +32/-0
- `app/ui-preview/build/source.ts` — added, +28/-0
- `app/ui-preview/controller.tsx` — added, +159/-0
- `app/ui-preview/main.tsx` — modified, +56/-22
- `app/ui-preview/p0/action-bridge.test.ts` — added, +107/-0
- `app/ui-preview/p0/action-bridge.ts` — added, +153/-0
- `app/ui-preview/p0/attachment-fixture.ts` — added, +5/-0
- `app/ui-preview/p0/attachment-lifetime.test.tsx` — added, +53/-0
- `app/ui-preview/p0/attachment-urls.test.ts` — added, +70/-0
- `app/ui-preview/p0/attachment-urls.ts` — added, +115/-0
- `app/ui-preview/p0/document.test.ts` — added, +208/-0
- `app/ui-preview/p0/document.ts` — added, +120/-0
- `app/ui-preview/p0/fixture.ts` — added, +209/-0
- `app/ui-preview/p0/index.html` — added, +13/-0
- `app/ui-preview/p0/main.ts` — added, +85/-0
- `app/ui-preview/p0/pages-address.test.ts` — added, +216/-0
- `app/ui-preview/p0/pages-address.ts` — added, +93/-0
- `app/ui-preview/p0/pages-location.test.ts` — added, +71/-0
- `app/ui-preview/p0/pages-location.ts` — added, +187/-0
- `app/ui-preview/p0/request-context.test.tsx` — added, +261/-0
- `app/ui-preview/p0/resource-transport.test.ts` — added, +727/-0
- `app/ui-preview/p0/resource-transport.ts` — added, +373/-0
- `app/ui-preview/p0/route-adapter.test.ts` — added, +528/-0
- `app/ui-preview/p0/route-adapter.ts` — added, +171/-0
- `app/ui-preview/p0/route-component.test.tsx` — added, +225/-0
- `app/ui-preview/p0/route-kind.ts` — added, +14/-0
- `app/ui-preview/p0/routes.d.ts` — added, +9/-0
- `app/ui-preview/p0/screen-server.test.ts` — added, +111/-0
- `app/ui-preview/p0/screen-server.ts` — added, +185/-0
- `app/ui-preview/p0/vite.config.ts` — added, +76/-0
- `app/ui-preview/p0/xhr-transport.test.ts` — added, +120/-0
- `app/ui-preview/p0/xhr-transport.ts` — added, +193/-0
- `app/ui-preview/p1/attachment-fixture.test.ts` — added, +448/-0
- `app/ui-preview/p1/attachment-fixture.ts` — added, +205/-0
- `app/ui-preview/p1/index.html` — added, +11/-0
- `app/ui-preview/p1/main.ts` — added, +458/-0
- `app/ui-preview/p1/vite.config.ts` — added, +34/-0
- `app/ui-preview/p2/account-lifecycle.test.ts` — added, +85/-0
- `app/ui-preview/p2/account-lifecycle.ts` — added, +112/-0
- `app/ui-preview/p2/account-security.test.ts` — added, +279/-0
- `app/ui-preview/p2/account-security.ts` — added, +160/-0
- `app/ui-preview/p2/admin-capabilities.test.ts` — added, +215/-0
- `app/ui-preview/p2/attachment-state.test.ts` — added, +170/-0
- `app/ui-preview/p2/attachment-state.ts` — added, +341/-0
- `app/ui-preview/p2/auth-http.test.ts` — added, +191/-0
- `app/ui-preview/p2/authorization-management.test.ts` — added, +230/-0
- `app/ui-preview/p2/authorization-read.test.ts` — added, +310/-0
- `app/ui-preview/p2/authorization-read.ts` — added, +339/-0
- `app/ui-preview/p2/authorization-targeted.test.ts` — added, +293/-0
- `app/ui-preview/p2/authorization-writers.test.ts` — added, +267/-0
- `app/ui-preview/p2/complaint-capabilities.test.ts` — added, +330/-0
- `app/ui-preview/p2/complaints-state.ts` — added, +433/-0
- `app/ui-preview/p2/context-inventory.test.ts` — added, +220/-0
- `app/ui-preview/p2/context-inventory.ts` — added, +72/-0
- `app/ui-preview/p2/credential-lifecycle.test.ts` — added, +114/-0
- `app/ui-preview/p2/credential-lifecycle.ts` — added, +109/-0
- `app/ui-preview/p2/credential-sign-in.test.ts` — added, +226/-0
- `app/ui-preview/p2/domain-facts.test.ts` — added, +247/-0
- `app/ui-preview/p2/domain-facts.ts` — added, +509/-0
- `app/ui-preview/p2/forum-capabilities.test.ts` — added, +311/-0
- `app/ui-preview/p2/forum-other-writer.ts` — added, +323/-0
- `app/ui-preview/p2/forum-state.ts` — added, +142/-0
- `app/ui-preview/p2/forum-writer.ts` — added, +230/-0
- `app/ui-preview/p2/google-auth.test.ts` — added, +340/-0
- `app/ui-preview/p2/google-auth.ts` — added, +272/-0
- `app/ui-preview/p2/help-reader.ts` — added, +145/-0
- `app/ui-preview/p2/hidden-queue.ts` — added, +76/-0
- `app/ui-preview/p2/localization-capabilities.test.ts` — added, +187/-0
- `app/ui-preview/p2/localization-state.ts` — added, +147/-0
- `app/ui-preview/p2/measure-state.ts` — added, +221/-0
- `app/ui-preview/p2/owner-capabilities.test.ts` — added, +144/-0
- `app/ui-preview/p2/owner-data.ts` — added, +120/-0
- `app/ui-preview/p2/owner-files.ts` — added, +59/-0
- `app/ui-preview/p2/owner-history.ts` — added, +202/-0
- `app/ui-preview/p2/owner-integrations.ts` — added, +45/-0
- `app/ui-preview/p2/owner-localization.ts` — added, +127/-0
- `app/ui-preview/p2/owner-native.ts` — added, +120/-0
- `app/ui-preview/p2/owner-overview.ts` — added, +78/-0
- `app/ui-preview/p2/owner-profile.ts` — added, +93/-0
- `app/ui-preview/p2/owner-system.test.ts` — added, +58/-0
- `app/ui-preview/p2/owner-system.ts` — added, +61/-0
- `app/ui-preview/p2/password-change.test.ts` — added, +427/-0
- `app/ui-preview/p2/public-read-context.test.ts` — added, +190/-0
- `app/ui-preview/p2/public-read-context.ts` — added, +278/-0
- `app/ui-preview/p2/raw-baseline.test.ts` — added, +96/-0
- `app/ui-preview/p2/raw-baseline.ts` — added, +319/-0
- `app/ui-preview/p2/registration-sign-up.test.ts` — added, +382/-0
- `app/ui-preview/p2/registration-test-support.ts` — added, +19/-0
- `app/ui-preview/p2/request-attempts.ts` — added, +33/-0
- `app/ui-preview/p2/request-boundaries.test.ts` — added, +145/-0
- `app/ui-preview/p2/request-mail.ts` — added, +34/-0
- `app/ui-preview/p2/scenario-profile.test.ts` — added, +80/-0
- `app/ui-preview/p2/scenario-profile.ts` — added, +75/-0
- `app/ui-preview/p2/session-context.test.ts` — added, +193/-0
- `app/ui-preview/p2/session-context.ts` — added, +960/-0
- `app/ui-preview/p2/session-revocation.test.ts` — added, +345/-0
- `app/ui-preview/p2/settings-persistence.test.ts` — added, +334/-0
- `app/ui-preview/p2/settings-state.ts` — added, +120/-0
- `app/ui-preview/p2/structure-state.ts` — added, +270/-0
- `app/ui-preview/p3/forum-interactions.test.tsx` — added, +3308/-0
- `app/ui-preview/p3/preview-mail.test.ts` — added, +53/-0
- `app/ui-preview/p3/preview-mail.ts` — added, +44/-0
- `app/ui-preview/p3/provider-navigation.test.ts` — added, +48/-0
- `app/ui-preview/p3/provider-navigation.ts` — added, +17/-0
- `app/ui-preview/p3/request-lifecycle.ts` — added, +37/-0
- `app/ui-preview/p3/resource-download.ts` — added, +47/-0
- `app/ui-preview/p3/route-inventory.test.ts` — added, +462/-0
- `app/ui-preview/p3/route-inventory.ts` — added, +157/-0
- `app/ui-preview/p3/runtime.ts` — added, +171/-0
- `app/ui-preview/p3/scenarios.ts` — added, +58/-0
- `app/ui-preview/preview-app.test.tsx` — removed, +0/-185
- `app/ui-preview/preview-app.tsx` — removed, +0/-2178
- `app/ui-preview/preview-i18n.ts` — removed, +0/-81
- `app/ui-preview/preview.css` — modified, +3/-12
- `app/ui-preview/vite.config.ts` — modified, +22/-5

### app/routes — 45

- `app/routes/admin-forum-hidden-attachment.ts` — modified, +1/-1
- `app/routes/admin-history.tsx` — modified, +1/-1
- `app/routes/admin-topic.tsx` — modified, +2/-2
- `app/routes/admin-user.tsx` — modified, +4/-1
- `app/routes/admin.tsx` — modified, +2/-2
- `app/routes/attachment-download.ts` — modified, +4/-4
- `app/routes/attachment-upload.ts` — modified, +5/-9
- `app/routes/attention.tsx` — modified, +4/-4
- `app/routes/authorization-admin.tsx` — modified, +7/-4
- `app/routes/bookmarks.tsx` — modified, +1/-1
- `app/routes/category.tsx` — modified, +1/-1
- `app/routes/complaint-appeal-context.ts` — modified, +1/-1
- `app/routes/complaint-appeal-review.tsx` — modified, +1/-1
- `app/routes/complaint-review-context.ts` — modified, +1/-1
- `app/routes/complaint-review.tsx` — modified, +1/-1
- `app/routes/complaint-submit.ts` — modified, +4/-4
- `app/routes/credential-sign-up.tsx` — modified, +1/-1
- `app/routes/filters.tsx` — modified, +1/-1
- `app/routes/home.tsx` — modified, +1/-1
- `app/routes/locale-boundary.tsx` — modified, +2/-2
- `app/routes/mentions.ts` — modified, +1/-1
- `app/routes/notifications.tsx` — modified, +1/-1
- `app/routes/owner-deactivate.ts` — modified, +5/-5
- `app/routes/post-edit.ts` — modified, +3/-0
- `app/routes/presence.ts` — modified, +3/-3
- `app/routes/profile.tsx` — modified, +5/-5
- `app/routes/reset-password.tsx` — modified, +2/-2
- `app/routes/section.tsx` — modified, +2/-2
- `app/routes/settings-administrator.tsx` — modified, +1/-1
- `app/routes/settings-forum.tsx` — modified, +5/-4
- `app/routes/settings-privacy.tsx` — modified, +2/-3
- `app/routes/settings-user.tsx` — modified, +2/-2
- `app/routes/super-admin-background.tsx` — modified, +1/-1
- `app/routes/super-admin-data.tsx` — modified, +1/-1
- `app/routes/super-admin-events.tsx` — modified, +1/-1
- `app/routes/super-admin-files.tsx` — modified, +1/-1
- `app/routes/super-admin-integrations.tsx` — modified, +1/-1
- `app/routes/super-admin-localization.tsx` — modified, +1/-1
- `app/routes/super-admin-monitor-history.tsx` — modified, +1/-1
- `app/routes/super-admin-system.tsx` — modified, +1/-1
- `app/routes/super-admin.tsx` — modified, +1/-1
- `app/routes/topic.tsx` — modified, +2/-2
- `app/routes/unread.tsx` — modified, +1/-1
- `app/routes/verify-email.test.tsx` — modified, +23/-1
- `app/routes/verify-email.tsx` — modified, +14/-5

### app/forum — 20

- `app/forum/actions.server.ts` — modified, +8/-9
- `app/forum/attachment-operation.test.tsx` — modified, +9/-8
- `app/forum/attachment-presentation.test.tsx` — modified, +5/-4
- `app/forum/attachment-presentation.tsx` — modified, +19/-9
- `app/forum/attachment-url.tsx` — added, +96/-0
- `app/forum/content-generation-controls.test.tsx` — modified, +25/-0
- `app/forum/content-generation-controls.tsx` — modified, +9/-9
- `app/forum/edit-recovery.test.tsx` — modified, +3/-2
- `app/forum/editor-attachments.tsx` — modified, +11/-6
- `app/forum/editor-permission.server.ts` — modified, +2/-2
- `app/forum/markdown-editor.tsx` — modified, +5/-2
- `app/forum/markdown.test.tsx` — modified, +31/-2
- `app/forum/markdown.tsx` — modified, +15/-8
- `app/forum/mutations.server.ts` — modified, +6/-6
- `app/forum/public-read.test.tsx` — modified, +38/-4
- `app/forum/read-availability.server.ts` — modified, +2/-2
- `app/forum/resource-download-link.tsx` — added, +53/-0
- `app/forum/topic-move.server.ts` — modified, +5/-5
- `app/forum/views.tsx` — modified, +26/-18
- `app/forum/visibility-actions.server.ts` — modified, +2/-2

### app/auth — 5

- `app/auth/account-security-view.tsx` — modified, +2/-2
- `app/auth/auth-client.ts` — modified, +7/-4
- `app/auth/credential-creation-view.tsx` — modified, +2/-2
- `app/auth/credential-recovery-client.ts` — modified, +5/-2
- `app/auth/provider-navigation.ts` — added, +18/-0

### app/admin — 7

- `app/admin/access.server.ts` — modified, +1/-1
- `app/admin/forum.server.ts` — modified, +2/-2
- `app/admin/structure-actions.server.ts` — modified, +6/-7
- `app/admin/structure.server.ts` — modified, +4/-5
- `app/admin/topic.tsx` — modified, +6/-4
- `app/admin/users.server.ts` — modified, +1/-1
- `app/admin/visibility-hide-form.tsx` — modified, +1/-1

### app/complaints — 5

- `app/complaints/appeal-review-view.tsx` — modified, +2/-1
- `app/complaints/queue-presentation.server.ts` — modified, +1/-1
- `app/complaints/queue.server.ts` — modified, +4/-4
- `app/complaints/review-view.test.tsx` — modified, +19/-2
- `app/complaints/review-view.tsx` — modified, +3/-2

### app/localization — 3

- `app/localization/content-generation-action.server.ts` — modified, +2/-6
- `app/localization/content-generation-error.ts` — added, +6/-0
- `app/localization/request-context.ts` — modified, +2/-1

### app/measures — 2

- `app/measures/presentation.server.ts` — modified, +1/-1
- `app/measures/routes.server.ts` — modified, +5/-5

### app/profile — 1

- `app/profile/sections.server.ts` — modified, +8/-8

### app/settings — 1

- `app/settings/shell.test.tsx` — modified, +57/-11

### app/super-admin — 2

- `app/super-admin/current-loader.server.ts` — modified, +1/-1
- `app/super-admin/native-loader.server.ts` — modified, +1/-1

### app/other — 4

- `app/browser-address.ts` — added, +37/-0
- `app/root-document.ts` — added, +38/-0
- `app/root.tsx` — modified, +4/-25
- `app/styles.css` — modified, +2/-0

### db — 57

- `db/account-state-errors.ts` — added, +28/-0
- `db/account-state.ts` — modified, +2/-27
- `db/admin-forum-error.ts` — added, +2/-0
- `db/admin-history-error.ts` — added, +2/-0
- `db/admin-users-error.ts` — added, +2/-0
- `db/attachment-draft-generation.ts` — modified, +2/-6
- `db/authorization-error.ts` — added, +13/-0
- `db/authorization-repository.ts` — modified, +8/-4
- `db/authorization-service.ts` — modified, +29/-24
- `db/complaint-storage-error.ts` — added, +2/-0
- `db/complaints-repository.ts` — modified, +1/-1
- `db/complaints-service.ts` — modified, +6/-3
- `db/forum-attachment-errors.ts` — added, +21/-0
- `db/forum-attachment-id.ts` — added, +5/-0
- `db/forum-attachments.ts` — modified, +5/-11
- `db/forum-errors.ts` — added, +9/-0
- `db/forum-repository.ts` — modified, +2/-7
- `db/forum-service.ts` — modified, +74/-60
- `db/forum-storage-error.ts` — added, +6/-0
- `db/forum-structure-contract.ts` — added, +36/-0
- `db/forum-structure.ts` — modified, +2/-29
- `db/hyperdrive-admin-forum.ts` — modified, +2/-1
- `db/hyperdrive-admin-history.ts` — modified, +2/-1
- `db/hyperdrive-admin-users.ts` — modified, +2/-1
- `db/hyperdrive-complaints.ts` — modified, +2/-1
- `db/hyperdrive-forum-attachments.ts` — modified, +2/-6
- `db/hyperdrive-forum-structure-reader.ts` — modified, +2/-1
- `db/hyperdrive-forum-structure-writer.ts` — modified, +2/-1
- `db/hyperdrive-forum.ts` — modified, +2/-6
- `db/hyperdrive-owner-account-lifecycle.ts` — modified, +2/-6
- `db/hyperdrive-owner-profile.ts` — modified, +2/-1
- `db/hyperdrive-owner-system.ts` — modified, +2/-1
- `db/hyperdrive-registration-settings.ts` — modified, +2/-1
- `db/hyperdrive-topic-move.ts` — modified, +2/-1
- `db/hyperdrive-user-locale.ts` — modified, +2/-1
- `db/hyperdrive-user-measures.ts` — modified, +2/-1
- `db/hyperdrive-user-privacy.ts` — modified, +2/-6
- `db/owner-account-lifecycle-contract.ts` — added, +63/-0
- `db/owner-account-lifecycle.ts` — modified, +3/-56
- `db/owner-overview-catalog.ts` — modified, +19/-0
- `db/owner-overview-monitoring.ts` — modified, +2/-19
- `db/owner-profile-errors.ts` — added, +13/-0
- `db/owner-profile-session-cursor.ts` — added, +48/-0
- `db/owner-system-error.ts` — added, +2/-0
- `db/owner-user-history.ts` — modified, +2/-6
- `db/owner-user-profile.ts` — modified, +5/-50
- `db/registration-settings-error.ts` — added, +6/-0
- `db/registration-settings.ts` — modified, +8/-4
- `db/structure-browse.ts` — modified, +1/-1
- `db/topic-move-error.ts` — added, +1/-0
- `db/user-locale-error.ts` — added, +2/-0
- `db/user-measure-policy.ts` — modified, +2/-6
- `db/user-measure-service.ts` — added, +226/-0
- `db/user-measures-error.ts` — added, +14/-0
- `db/user-measures.ts` — modified, +10/-215
- `db/user-privacy-error.ts` — added, +14/-0
- `db/user-privacy.ts` — modified, +2/-7

### tests/browser — 10

- `tests/browser/responsive/check.py` — modified, +21/-18
- `tests/browser/responsive/history.tsx` — added, +72/-0
- `tests/browser/responsive/main.tsx` — modified, +5/-79
- `tests/browser/responsive/README.md` — modified, +6/-4
- `tests/browser/responsive/vite.config.mjs` — modified, +2/-1
- `tests/browser/ui-preview-p0/check.py` — added, +205/-0
- `tests/browser/ui-preview-p1/check.py` — added, +157/-0
- `tests/browser/ui-preview-p4/anti_drift.py` — added, +210/-0
- `tests/browser/ui-preview-p4/check.py` — added, +767/-0
- `tests/browser/ui-preview-p4/host.py` — added, +42/-0

### root/other — 2

- `package.json` — modified, +3/-1
- `tsconfig.node.json` — modified, +1/-0

