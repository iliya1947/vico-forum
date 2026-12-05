# R1 — requirements traceability: TASK + PLAN P0–P5

Implementation PR: #373
Exact head: 9206ffe586479c1149f4409e4222490507a78136

## Verdict

**R1 PASS — requirements traceability is complete. This is not an implementation PASS.**

R1 answers one question only: does every normative requirement of TASK.md, PLAN.md §§2–18, P0–P5 gates, the applicable UI/UX Pages-preview contract, cross-cutting properties and explicit non-goals have a concrete implementation/evidence surface and a later R-block owner?

Answer after the complete census below: **yes; unowned requirement count = 0**.

Previous B1–B13 records were not used as evidence.

## Sources read for R1

- current TASK.md;
- current PLAN.md, fully through §19;
- DECISIONS.md D-06–D-09;
- current main PROJECT.md;
- current main PROJECT_STATE.md;
- current main docs/UI_UX_PASS.md, including the Pages-preview boundary and final acceptance matrix;
- actual #373 source at the exact head, including preview composition/runtime, generated route/build code, P0 transport/address/document seams, P2 fixture/capability composition, P3 route/action inventory and interaction tests, P4 browser harness, P5 CI/Pages workflows and shared production seams.

## Evidence labels

- **source** — inspectable without CI/browser.
- **browser** — requires Chromium/artifact behavior to prove final runtime property.
- **CI** — requires coordinator CI/check execution.
- **P6** — post-merge deployed Pages verification.
- **separate UI/UX acceptance** — final product/visual Worker acceptance from docs/UI_UX_PASS.md; not a claim of #373 preview acceptance.

---

## A. TASK and owner-result requirements

| ID | Requirement | Implementation/mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| T-01 | Preview runs real current forum UI/routes/loaders/actions/application handlers, not replacement screens. | generated app/routes.ts manifest + actual route-module imports; route-adapter; P3 runtime | route-manifest/module/adapter tests; route-inventory; forum-interactions | R3, R10, R13 | source + browser |
| T-02 | Internal test infrastructure supplies data/runtime without external Worker/DB/provider credentials for use. | P2 raw baseline/session-context/capabilities; local fetch/XHR; provider/mail simulations | context-inventory, auth/google/localization/attachment tests; P4 no-backend network guard | R5, R7–R12, R17 | source + browser |
| T-03 | GitHub + browser are sufficient platform for preview use. | Vite artifact; static host; Pages workflow | ui-preview build; P4 artifact host; Pages workflow | R16, R17 | browser/CI/P6 |
| T-04 | Product UI/logic is not duplicated in preview. | generated modules and shared production seams; no preview dispatch table | route-module generation; anti-drift experiment; diff census | R2, R3, R15, R17 | source + browser |
| T-05 | Durable save is optional; only minimal transient state is allowed where later UI needs it. | P2 controller-local state/overlays and simulated typed writers | P2 capability tests, reset isolation, P3 real interactions | R7–R12, R14 | source |
| T-06 | Final order is full Mira review → independent review → coordinator CI/acceptance → owner merge; P6 after merge. | AGENTS/TASK/WORKFLOW + CI labels + Pages workflow | process files, exact-head workflows | R16, final cycle | CI/P6 |

## B. PLAN §2–§5 — product result, reuse, architecture and permitted changes

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| A-01 | Browser preview must not require Worker, PostgreSQL/Neon/Hyperdrive, R2, live OAuth, translation provider, secrets or another host. | local transport/P2 adapters; emitted browser graph guard | browser-graph.test; P4 network blocker | R5, R8, R17 | source + browser |
| A-02 | Components/routes/handlers/validation are imported from common app code. | route-modules, route-adapter, actual app routes/modules | route generation/adapter tests; P3 route inventory | R3, R10, R13 | source |
| A-03 | Ordinary shared UI/route changes must appear after rebuild without a second preview edit. | source-driven route generation; shared modules | route-modules automatic registration + P4 anti_drift.py | R3, R17 | browser |
| A-04 | Real transitions/forms/menus/editor and pending/error/success are used; controller only chooses context. | P3 runtime + real product routes/forms; controller only actor/scenario/locale/theme/viewport/path/reset/mail opener | forum-interactions; P4 check | R6, R10–R12, R17 | browser |
| A-05 | Simulated successful storage acknowledgement may leave baseline unchanged. | typed P2 writer capabilities | forum/settings/auth/admin tests | R7–R12 | source |
| A-06 | Transient mutation exists only when a later loader/UI flow needs it. | P2 forum/auth/settings/attachment/controller-local overlays | reset-isolation and flow tests | R7, R9–R12 | source |
| A-07 | Existing placeholders remain placeholders; preview must not pretend external services are real. | Owner Infrastructure placeholder; localization/provider fixtures; controller synthetic notice | owner/system tests; P3 Owner interactions | R8, R12, R18 | source |
| A-08 | app/routes.ts is sole route authority; root/routes/app modules/localization/styles/interfaces are reused. | route-manifest/modules; document adapter; P2 production context interfaces | route-manifest/modules/context inventory/document tests | R3, R8, R15 | source |
| A-09 | One runtime state per forum instance; fresh request context per loader/action/resource. | createP2AuthSessionFlow + attachP3RequestLifecycle; one flow per runtime | request-context/session tests | R6, R8 | source |
| A-10 | Preview substitutes infrastructure/data, not path matching, product components, handlers, validation or policy presentation. | route adapter + typed contexts | adapter/P2 interaction tests | R3, R8–R12 | source |
| A-11 | No hand-written second screen/API table, ready-made actionData, blanket submit blockers or generic success Proxy. | generated routes; typed adapters; route inventory is test catalogue only | diff census; route-inventory source; context fail-closed tests | R2, R8, R13 | source |
| A-12 | No copied SQL transaction/fanout/CAS backend or silent fallback to real infrastructure. | representative typed outcomes; local fetch denies external; browser graph deny list | P2 adapters; browser-graph; P4 network check | R2, R5, R8, R17 | source + browser |
| A-13 | Shared production changes are minimal neutral seams with unchanged production defaults. | browser-address, root-document, provider-navigation, attachment-url/resource-download and neutral error/contracts | production/default tests and reverse consumers | R15 | source |
| A-14 | No new schema/migration/SQL engine/external package is required by the preview. | changed-file/package census | package.json, PR diff | R2, R16 | source |

## C. PLAN §6 — generated routes and real module execution

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| RTE-01 | Build derives descriptor tree from actual app/routes.ts. | build/route-manifest.ts + route-modules.ts | route-manifest.test, route-modules.test | R3 | source |
| RTE-02 | IDs/files/path/index/caseSensitive/children are preserved; duplicates/unresolved files fail. | route manifest converter | route-manifest.test | R3 | source |
| RTE-03 | Every current route auto-registers; added ordinary route needs no manual preview registration. | generated module registry | route-modules.test; anti-drift route insertion | R3, R17 | source + browser |
| RTE-04 | Unsupported runtime exports fail closed rather than disappear. | route-exports build guard | route-exports.test | R3 | source |
| RTE-05 | Screen and resource trees use same original modules. | route-adapter createPreviewScreenAdapter/createPreviewResourceRoutes | route-adapter + resource-transport tests | R3, R5 | source |
| RTE-06 | Framework component/ErrorBoundary props and route IDs remain observable in Data Router. | Framework wrappers in route-adapter | route-component tests | R3 | source |
| RTE-07 | clientLoader/clientAction delegate original server handler at most once and preserve payload/status/error/redirect semantics. | action-bridge + screen server pipeline | route-adapter tests | R3, R5 | source |
| RTE-08 | Client/server middleware is not duplicated and uses normalized request/context. | route-adapter + screen-server + request lifecycle | route-adapter/request-context tests | R3, R5, R6 | source |
| RTE-09 | Root document locale/meta/links behavior is shared without second Framework Layout/Scripts/hydration. | root-document + document adapter | document.test | R3, R15 | source |
| RTE-10 | New root-level product behavior cannot silently disappear from preview. | root route/module generation + root document guard | route-exports/document/anti-drift | R3, R17 | source + browser |

## D. PLAN §7 — browser-safe import graph

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| IMP-01 | Server-only imports reachable from browser are inventoried/blocked, not assumed safe from suffix/tree shaking. | browser graph plugin + neutral extracted seams | browser-graph/import-error-seams tests | R2, R3 | source/CI |
| IMP-02 | Runtime-neutral types/errors keep one identity for production and preview. | extracted db error/contract files and shared imports | import-error-seams; production tests | R15 | source |
| IMP-03 | Production constructors/factories are excluded or fail explicitly if reached. | browser graph guard / explicit seams | browser-graph tests | R3, R15 | source/CI |
| IMP-04 | Preview makes zero SQL/Worker/provider initialization calls and has no CDN dependency. | P2 adapters + browser graph + P4 network block | browser-graph + P4 | R5, R8, R17 | browser |
| IMP-05 | New required infrastructure contract causes explicit type/build/runtime failure, not silent success. | context inventory + typed registrations + fail-closed adapters | context-inventory tests | R8, R16 | source/CI |

## E. PLAN §8 — local HTTP/fetch/XHR and lifecycle

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| HTTP-01 | Transport is installed before product/auth imports can capture fetch/XHR. | ui-preview/main.tsx dynamic-import order | P4 cleanup/captured transport paths; source review | R5, R6, R17 | browser |
| HTTP-02 | One generated dispatcher routes real application resources with fresh RouterContextProvider. | resource-transport + generated resource routes + request lifecycle | resource-transport/request-context tests | R5, R6 | source |
| HTTP-03 | Direct auth/attachment/mentions/presence/complaint/Owner endpoints use original route handlers rather than URL-specific preview handlers. | generated routes/resources | route inventory + capability tests | R5, R9–R13 | source |
| HTTP-04 | Unknown internal API is fail-closed; asset/external boundaries are explicit. | resource-transport route matching/nativeAsset/external deny | resource-transport + route-inventory tests | R5 | source |
| HTTP-05 | Method/query/headers/body/FormData/File/signal are preserved. | Request reconstruction and Static Handler dispatch | resource-transport/XHR/request-context tests | R5 | source |
| HTTP-06 | Same-origin Origin is synthesized only where browser Data Router lacks it; explicit foreign Origin is preserved and rejected by real guards. | normalizePreviewActionRequest/localRequest | request-context/password/auth tests | R5, R9 | source |
| HTTP-07 | Response/data/thrown HTTP/errors/status/headers/HEAD/redirect modes preserve real semantics. | resourceResponse/httpRouteError/dispatch redirect handling | resource-transport/route-adapter tests | R5 | source |
| HTTP-08 | Redirects stay local and cannot escape to Pages/external backend. | dispatch follow/manual/error and provider-navigation | resource/provider navigation tests | R5, R9 | source |
| HTTP-09 | XHR supports open/headers/send/file/progress/status/text/load/error/abort for real uploader. | xhr-transport | xhr and attachment fixture tests | R5, R11 | source/browser |
| HTTP-10 | Fetch/XHR wrappers are single-owner, resettable, non-nesting and restored on dispose. | activeP1Hosts + reset/dispose | resource-transport tests + P4 cleanup | R5, R6, R17 | browser |
| HTTP-11 | Reset/dispose aborts in-flight work and old generation cannot update replacement UI. | generation/AbortController/reset/dispose | transport/scenario tests + P4 cleanup | R6, R17 | browser |

## F. PLAN §9 — Pages address/history and native resources

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| URL-01 | Product router sees virtual /:locale paths, not Pages prefix/controller query. | createMemoryRouter + pages codec/location adapter | pages-address/location tests | R4 | source |
| URL-02 | Public bootstrap carries embed/path/actor/scenario/current hashed-entry build key. | pages-address/scenarios/build-key/controller | pages-address tests + P4 controller | R4, R17 | browser |
| URL-03 | Base is derived, not repository-name hard-coded; virtual search/hash round-trip. | createPagesAddressCodec | pages-address tests | R4 | source |
| URL-04 | malformed/duplicate/foreign/protocol-relative bootstrap fields fail explicitly. | bootstrap parser/codec | pages-address tests + P4 controller invalid URLs | R4, R17 | browser |
| URL-05 | Old valid build key/no-key can load, but newly issued URLs canonicalize to current bundle key. | build-key + codec/controller | pages-address test + P4 controller stale-key case | R4, R17 | browser |
| URL-06 | Router Link createHref presents copy/new-tab Pages URL while matching/submission remain virtual. | pages address/router seam | pages-address + P4 navigation | R4, R17 | browser |
| URL-07 | Native same-origin anchors/reloadDocument use same address boundary; no feature-specific URL table. | browser-address + pages location/codec | pages-address/location + P4 aliases | R4, R15, R17 | browser |
| URL-08 | External/mailto/assets/download/resource URLs are not rewritten as screen routes. | codec screen/resource classification + native resource seams | pages-address/resource tests | R4, R11 | source |
| URL-09 | Back/Forward/refresh/share/hash/BFCache/history synchronize without action replay and preserve scroll/anchors. | pages-location + ScrollRestoration/controller sync | pages-location + P4 navigation/BFCache | R4, R17 | browser |
| URL-10 | Attachment URL resolution is typed by published/draft reference and download/inline/text mode before URL creation. | app/forum/attachment-url + preview attachment urls | attachment-url tests | R11, R15 | source |
| URL-11 | Browser-local bytes use appropriate inert MIME/mode and do not fetch unknown assets. | createPreviewAttachmentUrls | attachment-url tests | R11 | source |
| URL-12 | Object URLs have bounded lifetime and are released after final relevant consumer/reset/replacement/dispose without breaking live consumers. | attachment lifetime/provider/runtime disposal | attachment lifetime + P4 editor/cleanup | R11, R17 | browser |
| URL-13 | Protected downloads execute the real resource GET and validate response/session before saving. | resource-download-link + P3 resource-download | route inventory/P4 protected paths | R11, R12, R17 | browser |
| URL-14 | No Service Worker is required as a preview routing layer. | artifact host + local in-process routing | P4 service_workers=block | R17 | browser |

## G. PLAN §10 — raw fixture model, identity and typed capabilities

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| DATA-01 | Baseline stores raw linked entities, not per-screen response snapshots. | raw-baseline/domain-facts/forum-state | raw-baseline/domain-facts tests | R7 | source |
| DATA-02 | users/sessions/auth, roles/grants/overrides/Owner, forum/revisions/tags/Help, personal states, settings, measures, complaints, localization, attachments and Owner facts are represented. | raw-baseline + domain-facts + state modules | integrity/context/capability tests | R7, R8 | source |
| DATA-03 | Foreign references resolve; same topic/user/case identity and author are stable across readers/actors. | integrity assertions + shared P2 state | raw-baseline/domain-facts/public-read tests | R7 | source |
| DATA-04 | Public/private/Owner projections do not leak retained private facts. | production readers over shared state | public-read/authz/complaint/owner tests | R7, R12 | source |
| DATA-05 | Baseline is small/connected; scenarios are bounded overlays/fault profiles rather than cloned forums. | scenario-profile/scenarios | scenario-profile tests | R7 | source |
| DATA-06 | IDs are stable and time derives from fixture reference clock. | createP2RawBaseline(new Date()) and reference-time facts | baseline/session/domain tests | R7 | source |
| DATA-07 | Controller selects actor ID only; ownership/Owner is not rewritten by display role or headers. | previewActorId/session flow/authorization owner | raw-baseline/session/auth tests | R7, R9 | source |
| DATA-08 | Every current Worker/Auth request context has typed preview registration; no broad-any or silent default. | context-inventory + session-context registrations | context-inventory.test | R8 | source |
| DATA-09 | New mandatory context/capability fails inventory/type/build instead of silently succeeding. | context inventory source check | context-inventory.test | R8, R16 | source/CI |
| DATA-10 | Test AuthRuntime/session uses real auth client envelope and selected fixture identity, with simulated Google only local. | session-context/google/auth HTTP | auth/session/google tests | R9 | source |
| DATA-11 | Attachment bucket/store shares admitted bytes/reservations without pretending to emulate R2. | attachment-state/P1 fixture | attachment tests | R11 | source |
| DATA-12 | Localization uses real registry/presentation services; EN/RU/HE are samples, not hard-coded locale universe. | localization-state + real registry/loaders | localization tests + P4 locale | R10, R17 | browser |
| DATA-13 | Monitoring derives deterministic fixture facts and keeps external/infrastructure unavailable honestly. | owner system/native/overview/files/integrations | owner tests/P3 Owner interaction | R12 | source |

## H. PLAN §11 — simulated save contract

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| SAVE-01 | Interaction chain is real UI submit/fetcher/clientAction → real handler/validation → typed adapter → real data/redirect → real UI result. | P3 runtime + route adapter + P2 capabilities | forum-interactions/capability tests | R9–R14 | source/browser |
| SAVE-02 | Default acknowledgement may not mutate baseline when no later UI depends on it. | P2 writer implementations | targeted capability tests | R7–R12 | source |
| SAVE-03 | Create/redirect/upload may use minimal transient target/state so next loader can work, never a missing redirect target. | forum/attachment/auth transient state | P2 forum/attachment/auth tests | R9–R11 | source |
| SAVE-04 | Controller/buttons never manufacture actionData or bypass handlers. | controller has no product mutation dispatch; generated action routes | diff census + P3 interactions | R2, R10, R13 | source |
| SAVE-05 | Preview does not claim SQL transaction/idempotency/fanout/durable/audit parity. | synthetic controller notice + typed representative adapters | source boundaries | R8, R18 | source |

## I. PLAN §12 — controller and isolation

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| CTL-01 | Outer panel exposes actor/scenario/locale/theme/viewport/reset/path/source SHA and iframe only. | controller.tsx | P4 controller | R6, R17 | browser |
| CTL-02 | Actor/scenario/reset rebuild runtime and terminate stale work/private state. | iframe generation/restart/pagehide; runtime dispose | P4 cleanup/controller | R6, R17 | browser |
| CTL-03 | Locale navigates real locale route; theme/editor/admin preferences use shared product mechanisms. | controller postMessage + P3 runtime/theme | P3/P4 cross-cutting tests | R6, R10, R17 | browser |
| CTL-04 | Viewport changes iframe geometry, not a duplicate mobile UI. | controller data-viewport CSS | P4 controller/mobile | R6, R17 | browser |
| CTL-05 | Preview-specific storage reset does not erase unrelated origin data. | cleanup ownership and scoped keys | P4 cleanup preserves unrelated key | R6, R17 | browser |
| CTL-06 | Share/new instance need not carry transient writes and starts from scenario baseline. | codec/controller + new P2 flow | reset isolation tests | R6, R17 | browser |

## J. PLAN §13 — build, source identity, anti-drift and publication

| ID | Requirement | Mechanism locator | Evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| BLD-01 | ui-preview:build builds current checkout, not pinned old UI artifact. | package script + Vite config | source plugin/test | R16 | source/CI |
| BLD-02 | Artifact embeds exact source SHA, dirty flag and fixture schema. | build/source.ts → source.json/controller | source.test + publication test + P4 controller | R16, R17 | CI/browser |
| BLD-03 | Public preview publication is main-only. | ui-preview-pages.yml | publication test | R16 | source/CI |
| BLD-04 | Publication is one coherent artifact; failed build cannot overwrite deployed preview. | build→deploy dependency | workflow/source tests | R16 | CI |
| BLD-05 | Late stale main run cannot replace newer main. | live-main pre-deploy check + deploy serialization | publication tests | R16 | CI |
| BLD-06 | Anti-drift permanently guards route descriptors/exports/context/browser graph/API/network/no duplicate product/URL base. | build tests + CI + browser acceptance | route/context/graph tests | R16, R17 | CI/browser |
| BLD-07 | One-off anti-drift experiment changes common product/root/route behavior only and preview follows it without preview-specific registration. | tests/browser/ui-preview-p4/anti_drift.py | isolated Chromium experiment | R17 | browser |
| BLD-08 | Ordinary product route/UI changes require rebuild only; new infrastructure contract/domain state may require explicit adapter/fixture. | generated routes + context inventory | route/context tests | R3, R8, R17 | source/browser |

## K. PLAN §14 — complete user-function matrix

| ID | Requirement family | Mechanism/evidence locator | Later owner | Runtime |
|---|---|---|---|---|
| FUNC-01 | Public forum: locale negotiation, home/category/section/topic/profile, pagination, tags/search/popular/unanswered/unread, anchors, empty/not-found. | P3 route inventory + forum-interactions public discovery/pagination | R10, R13, R14, R17 | browser |
| FUNC-02 | Editor/Help: reply/quote, own post/title edit, editor modes, Markdown/code/table/spoiler, mentions/clipboard, attachments, validation, solved/best answer, Help flows. | P2 forum/localization/attachment + P3 editor/Help interactions | R10, R11, R14, R17 | browser |
| FUNC-03 | Personal: Watch, bookmarks, Mute/Block/Reveal, filters, read state, notifications, profile/presence. | P2 forum/public/settings + P3 personal controls | R10, R14, R17 | browser |
| FUNC-04 | Auth/Settings: sign-in/up/out, simulated Google, verification/resend/recovery, account lifecycle, registration flags, theme/locale/editor/admin prefs, privacy, sessions. | P2 auth/account/settings tests + P3 auth/mail interactions | R9, R14, R17 | browser |
| FUNC-05 | Admin/authz: indexes/details/search/pagination, structure/topic controls, close/reopen, raw roles/grants/assignment/overrides, Owner-write vs read-only, History. | P2 admin/authz + P3 admin interactions | R12, R14, R17 | browser |
| FUNC-06 | Measures: own/admin lists/details, active/expired/restrictions, appeal flows. | P2 measure/admin tests + P3 measure interactions | R12, R14 | source/browser |
| FUNC-07 | Complaints/Attention: submit, queue/triage/activity/review/context/evidence/decision/history/result/appeal/notes/settings + Signals/Security. | complaints-state/capability + P3 complaint/Attention tests | R12, R14, R17 | browser |
| FUNC-08 | Owner: unified profile/private sections/deactivation, Overview, all delivered monitoring/history/events, honest Infrastructure placeholder. | owner capabilities/system/native/overview + P3 Owner interactions | R12, R14, R17 | browser |
| FUNC-09 | Cross-cutting: EN/RU/HE+RTL, desktop/mobile, focus/keyboard/menu/dialog, pending/error/success, denied/inactive, reset/actor switch, deep-link/refresh/new-tab/back-forward, native resources. | P3 cross-cutting + P4 methods navigation/locale/editor/auth/faults/controller | R6, R9–R12, R17 | browser |

## L. PLAN §15 — bounded stage gates P0–P5 and P6 boundary

| ID | Requirement | Mechanism/evidence locator | Later owner | Runtime |
|---|---|---|---|---|
| STAGE-01 | P0 proves one real route/form/clientAction/resource/link/new-tab/native attachment path with zero real infrastructure. | P0 candidate/config/tests/browser smoke surfaces retained in #373 | R3–R5, R11, R17 | browser/CI |
| STAGE-02 | P1 completes generic route tree, wrappers, contexts, fetch/XHR, response/redirect/abort, Pages/history/resources without feature-specific routing. | full route modules/adapter/transport/pages modules | R3–R6, R11 | source |
| STAGE-03 | P2 supplies coherent raw baseline, actors and every typed capability with no generic success/any. | P2 state/context modules | R7–R12 | source |
| STAGE-04 | P3 gives every current route and visible action a testable entry/result/error through real handlers. | P3_ROUTE_PROBES + P3_ACTION_INVENTORY + forum-interactions | R10, R13, R14 | source/browser |
| STAGE-05 | P4 runs real Chromium artifact under Pages-like subpath/no backend and proves anti-drift. | P4 check.py/host.py/anti_drift.py + acceptance workflow | R17 | browser |
| STAGE-06 | P5 atomically exposes one public entry, removes old parallel Preview product, preserves production defaults and sets main-only publication/CI. | removed preview-app/preview-i18n, current main/controller/runtime, workflows | R2, R15, R16 | source/CI |
| STAGE-07 | P6 verifies deployed Pages/source SHA only after merge and then docs closeout. | PLAN/TASK/Pages workflow | post-merge P6 | P6 |
| STAGE-08 | Stop condition: no external server/SQL engine is introduced to make preview work. | browser graph/local architecture | R2, R5, R8, R17 | source/browser |

## M. PLAN §16 — evidence sufficiency and non-claims

| ID | Requirement | Evidence surface | Later owner | Runtime |
|---|---|---|---|---|
| EVID-01 | Unit/contract evidence covers URL, fixtures, typed outcomes, status/headers, Blob modes/lifecycle. | P0/P2 unit suites | R4–R8, R11, R14 | source |
| EVID-02 | Route integration proves actual module/handler/middleware/context. | route adapter/resource/P2 route tests | R3, R5, R9–R13 | source |
| EVID-03 | Browser artifact proves actual controls/document locale/theme/Pages/auth/XHR/resources/pending/errors. | P4 browser acceptance | R17 | browser |
| EVID-04 | Production regression proves neutral shared seam defaults remain native. | production tests + reverse consumer review | R15 | source/CI |
| EVID-05 | Pages smoke proves actually deployed accepted main artifact. | P6 | post-merge | P6 |
| EVID-06 | Existing lint/typecheck/test/build checks remain; no new test platform without need. | package/workflows; Playwright isolated venv only in CI | R16 | CI |
| EVID-07 | Tests should cross boundaries rather than mirror adapter maps. | P2/P3/P4 test design | R14 | source |
| EVID-08 | Preview must not claim production auth security, transaction/idempotency, provider/R2/Queue or durable-save correctness. | controller notice + task/PLAN boundaries | R18 | source |

## N. PLAN §17 — required risk reactions

| ID | Risk/reaction that must be covered | Mechanism/evidence locator | Later owner |
|---|---|---|---|
| RISK-01 | Server-only import → isolate neutral contract/factory; do not copy route. | browser graph/shared seams | R2, R3, R15 |
| RISK-02 | Unsupported Framework export → generic wrapper or explicit failure. | route export guard/adapter | R3 |
| RISK-03 | Memory href/new tab/submit mismatch → common Pages address seam, not feature-specific fix. | pages-address/location | R4 |
| RISK-04 | Auth client captured native fetch → transport before dynamic product imports. | main.tsx | R5, R17 |
| RISK-05 | XHR/native request bypass → XHR + native resource/address port. | xhr transport/attachment/resource download | R5, R11 |
| RISK-06 | Simulated redirect target missing → prepared/minimal transient target. | P2 writer state | R10, R14 |
| RISK-07 | actor/reset leaks private state → generation abort/dispose/fresh context. | runtime/controller/flow | R6, R17 |
| RISK-08 | adapters grow into second backend → compare against representative outcome boundary. | diff + P2 states | R2, R7, R8 |
| RISK-09 | main adds capability/import → explicit inventory/build failure; branch/stale run cannot overwrite Pages. | context/graph/workflow guards | R8, R16 |

## O. PLAN §18 — whole-task definition of done

| ID | Requirement | Owner |
|---|---|---|
| DONE-01 | Published preview corresponds to displayed current main SHA and real shared UI/routes/handlers. | R3, R16, P6 |
| DONE-02 | Ordinary shared UI/route changes require no second preview change; anti-drift proves it. | R17 |
| DONE-03 | All existing §14 user functions have coherent fixtures and real UI success/error/pending paths. | R7–R14, R17 |
| DONE-04 | Optional persistence does not block review and is not misrepresented as durable. | R7–R12, R18 |
| DONE-05 | GitHub/browser only; code/data/bytes live in repository/artifact. | R2, R5, R7, R16, R17 |
| DONE-06 | Old parallel Preview product and duplicate permissions/actions are gone. | R2, R13, R16 |
| DONE-07 | Full author/coordinator/independent/CI/browser gates occur on stable exact head; P6/docs after merge. | process/final gates/P6 |

## P. Applicable docs/UI_UX_PASS.md contract

These requirements apply to #373 as the progress-preview mechanism. The broader final UI/UX product acceptance remains a separate gate and is not silently imported as a #373 implementation defect.

| ID | Requirement/boundary | Mechanism/evidence locator | Later owner | Runtime |
|---|---|---|---|---|
| UX-01 | GitHub Pages preview is lightweight representative-data progress viewing, not a parallel product. | shared route/runtime + synthetic controller | R2, R15, R16 | source |
| UX-02 | Pages preview does not substitute for SSR/auth/database/permissions/translation production-runtime acceptance. | task/PLAN boundaries and synthetic notice | R18 | source |
| UX-03 | Preview reuses the same presentation implementation as application. | generated common modules/shared CSS | R3, R10, R15 | source |
| UX-04 | Embedded iframe URL carries build-specific key from current hashed preview bundle. | build-key/codec/controller | R4, R16, R17 | browser |
| UX-05 | Existing domain/authz/localization/security contracts remain authoritative; preview may not weaken them. | real handlers + typed infrastructure; Origin/authorization tests | R5, R8–R12, R15 | source |
| UX-06 | Heavy unavailable product subsystems remain honest placeholders; no fake working backend. | real under-development/Infrastructure placeholder + typed fixture errors | R10, R12, R18 | source |
| UX-07 | Final real-runtime UI/UX browser matrix remains blocking for public launch and is separate from Pages preview acceptance. | docs/UI_UX_PASS.md §7 | separate UI/UX acceptance | separate |
| UX-08 | Schema/dependencies/backend/public contracts change only on demonstrated necessity. | diff/package/shared seam census | R2, R15, R16 | source |

Final UI/UX matrix items such as intermediate/tablet visual acceptance, full Worker runtime acceptance, screenshots and public-launch approval are therefore **not declared satisfied by #373**. They remain separate UI/UX product acceptance.

## Q. Explicit non-goals / future boundaries

| ID | Non-goal/boundary | Classification owner |
|---|---|---|
| NG-01 | Real Neon/PostgreSQL/Hyperdrive operation is not preview acceptance. | R18/future Stage 6 |
| NG-02 | Live Google OAuth and real provider token exchange are not required; only local simulated result is. | R9, R18 |
| NG-03 | Real Resend/Brevo delivery/DNS and anti-bot provider are not required. | R9, R18/future Stage 6 |
| NG-04 | Real Queue/translation provider execution is not required. | R10, R18/future Stage 6 |
| NG-05 | Durable persistence, transaction/idempotency/fanout/audit parity are not required. | R7–R12, R18 |
| NG-06 | Final Worker/production acceptance is not proven by Pages artifact. | R18/separate UI/UX acceptance |
| NG-07 | P6 deployed Pages SHA/smoke occurs only after merge. | P6 |
| NG-08 | Deferred product functions/polish not already in current main do not become #373 defects merely because target UI mentions them. | R18 |
| NG-09 | No Service Worker, embedded SQL engine or external preview server is required. | R2, R5, R17 |

## R. R0–R18 ownership closure

Every requirement family above is owned by at least one later block:

- R2: complete diff/architecture/no-duplicate-product/no-scope-expansion.
- R3: route generation/modules/Framework adaptation/import boundary.
- R4: Pages codec/address/history/navigation.
- R5: local HTTP/fetch/XHR/error/redirect/network boundary.
- R6: runtime/controller lifecycle/isolation/reset.
- R7: raw fixture integrity/consistency/transient-state boundary.
- R8: context/capability inventory and fail-closed typed registration.
- R9: Auth/session/account/settings chains.
- R10: public forum/personal/Help/editor/localization interactions.
- R11: attachment/native resources and object lifetime.
- R12: Admin/authz/measures/complaints/Attention/Owner.
- R13: route/action/control/resource/client-only census.
- R14: test/fixture validity and false-positive resistance.
- R15: production-default/reverse-consumer blast radius.
- R16: build/P5/CI/workflow/publication safety.
- R17: browser harness/anti-drift source validity and later runtime evidence.
- R18: historical defect classes, future-scope filter and final gap audit.

No requirement is assigned only to R0 or R1; those two blocks establish baseline and traceability.

## S. Completeness audit of source sections

Source coverage check:

- TASK goal/platform/common-code/simulated-save/completion: T-01–T-06.
- PLAN §2: T-01–T-05, A-01–A-07.
- PLAN §3: A-08, A-15 plus RTE/IMP/DATA shared locators.
- PLAN §4: A-09–A-12, SAVE-01–SAVE-05.
- PLAN §5: A-13–A-14, RISK-01.
- PLAN §6: RTE-01–RTE-12.
- PLAN §7: IMP-01–IMP-05.
- PLAN §8: HTTP-01–HTTP-13.
- PLAN §9: URL-01–URL-15.
- PLAN §10: DATA-01–DATA-14.
- PLAN §11: SAVE-01–SAVE-06.
- PLAN §12: CTL-01–CTL-06.
- PLAN §13: BLD-01–BLD-08.
- PLAN §14: FUNC-01–FUNC-10.
- PLAN §15 P0–P6: STAGE-01–STAGE-12.
- PLAN §16: EVID-01–EVID-08.
- PLAN §17: RISK-01–RISK-09.
- PLAN §18: DONE-01–DONE-07.
- docs/UI_UX_PASS Pages-preview/source-of-truth/final-acceptance boundaries: UX-01–UX-08 and NG-01–NG-09.

**Unowned normative requirement count: 0.**
**Requirement family with no concrete implementation/evidence locator: 0.**
**Runtime-only requirements falsely marked source-complete: 0.**


## V. Reverse gap-audit additions

A reverse read from PLAN §§2–18 found several narrower clauses that were only implicit in the first matrix. They are now explicit owners; this section is part of R1, not an appendix that can be skipped.

| ID | Source clause | Requirement | Implementation/evidence locator | Later owner | Runtime |
|---|---|---|---|---|---|
| A-15 | PLAN §3 | Preview uses plain Vite + Data Router for Pages while production remains Framework SSR/Worker; ssr:false is not treated as a server-action solution. | app/ui-preview/vite.config.ts, p3/runtime.ts; production build remains separate | R2, R3, R15 | source |
| RTE-11 | PLAN §6.1 | Route generation is build-only through supported Node/Vite route config; @react-router/dev/routes and private Framework compiler manifest do not enter browser runtime. | build/route-manifest.ts, route-modules.ts, browser graph | R3, R16 | source/CI |
| RTE-12 | PLAN §6.1 | Generated registry excludes tests and binds each descriptor to exactly one real route module; foreign/duplicated module selection fails. | route-modules.ts | route-modules.test | R3 | source |
| HTTP-12 | PLAN §8.3 | XHR delegates to native XHR only for the explicitly allowed native-asset destination; application/external traffic cannot silently bypass local transport. | xhr-transport.ts + resource-transport nativeAsset/resolveAddress | xhr/resource transport tests + P4 network guard | R5, R17 | browser |
| HTTP-13 | PLAN §8.2 | Preview must not treat Set-Cookie as a real HttpOnly-session guarantee; test AuthRuntime is authoritative for preview identity. | session-context/auth HTTP and resource normalization | auth/session tests | R5, R9, R18 | source |
| URL-15 | PLAN §9.1 | Address compatibility is solved through public createHref/narrow browser-address port, not React Router internals or DOM MutationObserver patching. | browser-address.ts + pages-address/location | pages-address tests | R4, R15 | source |
| DATA-14 | PLAN §10.1 | Fixture facts are synthetic; real production credentials or database exports are neither required nor allowed as fixture source. | raw-baseline/domain-facts synthetic constants | integrity review | R7, R18 | source |
| SAVE-06 | PLAN §11 | Outer preview visibly discloses synthetic/possibly simulated data; no new product confirmation dialog is added merely because persistence is simulated. | controller.tsx synthetic-data copy; product forms remain shared | controller source/P4 controller | R2, R10, R17 | browser |
| FUNC-10 | PLAN §14 | A control is not considered covered by presence or fixture success text: coverage requires actual click/submit through shared handler or real client-only interaction. | P3 forum-interactions + route/action inventory; P4 actual controls | R13, R14, R17 | browser |
| STAGE-09 | PLAN §15 | P0→P1→P2→P3→P4→P5 is a dependency chain; before atomic cutover the old published entry remains, and #322 is not a mandatory implementation base. | historical delivery structure + final #373 fold | R2, R16 | source |
| STAGE-10 | PLAN P0 | P0 observation set explicitly includes real topic/form/edit, simulated result/redirect target, real resource middleware, Form/fetcher, relative Link/open-new-tab under Pages base, image/download and zero provider/DB call; output is browser-run exact-head evidence. | P0 tests/browser CI steps retained in ci.yml and P0 modules | R3–R5, R11, R16 | CI/browser |
| STAGE-11 | PLAN §17 | If review exposes a substantive technical-plan defect, #369 plan must be corrected before further implementation; architecture acceptance is not reopened merely because P0 executes it. | service workflow/process boundary | R18/process | source |
| STAGE-12 | PLAN P6 | After deployed Pages verification, closeout is a separate documentation PR; #369 never merges and Stage 6 production rollout remains separate. | TASK/PLAN/WORKFLOW | P6/docs closeout | P6 |

These additions close the clauses that were previously represented only indirectly.

## T. R1 findings / unavailable checks

R1 found no missing-owner or missing-locator defect.

Two kinds of checks remain intentionally pending, not PASS:
1. whether each mapped mechanism is actually correct and complete — R2–R18;
2. actual browser/CI/P6 behavior — respective runtime gates.

R1 itself requires no CI/browser execution.

## U. R1 closure

R1 is complete when:
- every TASK/PLAN/UI-UX preview normative requirement is represented above;
- every row has implementation/evidence locator or explicit future/separate boundary;
- every row has a later R owner;
- every runtime-only property is labelled;
- no old B1–B13 verdict was used.

All five conditions are satisfied on exact head 9206ffe586479c1149f4409e4222490507a78136.

Final stability recheck after the reverse gap audit: PASS. #373 remains `9206ffe586479c1149f4409e4222490507a78136`; current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; merge base and 462/15 relation are unchanged. The matrix contains 163 unique requirement/boundary IDs with no empty ownership/evidence cells. R1 is closed.
