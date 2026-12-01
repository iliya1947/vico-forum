# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- **P2 whole-stage coordinator gate PASS** exact `57637a768ce71161289b20c7e088a9e54c19b015`; bounded B1–B15 и собранный P2 приняты как основание P3.
- B13 final same-head CI `46546182527`: **checks SUCCESS, database SUCCESS**; 287/287 test files, 3627/3627 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, PG17/Worker/Better Auth/Owner smokes PASS.
- B14 final same-head CI `46563369426`: **checks SUCCESS, database SUCCESS**; 289/289 test files, 3638/3638 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, PG17/Worker/Better Auth/Owner smokes PASS.
- B15 final same-head CI `46567840604`: **checks SUCCESS, database SUCCESS**; 291/291 test files, 3655/3655 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, migration/schema parity and all DB/Worker smokes PASS.
- Активно: **P3 interaction matrix — Мира (corrected-head coordinator checkpoint), Draft #412** exact `93cdc8c4b20c2f6cdd56f8d21f720681c71515f6`. All ten returned lint findings addressed; corrected-head review and full applicable CI pending. P3 HOLD until coordinator PASS.

Внутренние B14–B15 — delivery labels уже спланированного P2. Следующая группа после PASS не определяется заново.

## 2. Зафиксированная карта оставшегося P2

| Статус | Блок | Группа PLAN / contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | Auth / Authorization / Settings | P1 |
| PASS | B10 Forum | Forum contexts | B9 |
| PASS | B11 Administration / Structure / Measures | Admin/Structure/Measures contexts | B10 |
| PASS | B12 Complaints | 4 Complaints contexts | B11 |
| **PASS** | **B13 Localization** | registry/UI/content/generation contexts | B12 |
| **PASS** | **B14 Owner** | Owner monitoring/profile/account-lifecycle contexts | B13 |
| **PASS** | **B15 Auth-mail / Observability / P2 closeout** | `authMailRuntimeContext`, `requestAttemptCollectorContext` + remaining P2 profiles/completeness checks | B14 |

**Переход выполнен:** B14 → B15 → whole-P2 coordinator gate PASS. Следующий bounded stage: **P3**.

## 3. B13 — coordinator PASS

- Stable exact head: `203c1083e03d93183775dff763d11d016e3d39f5`.
- Source review: bounded six-file preview-only diff; пять assigned Localization contexts закрыты typed capabilities, supporting `contentGenerationStatusReaderContext` обоснован реальным topic loader при enabled generation.
- Generic LocaleRegistry сохранён; EN/RU/HE не hard-coded universe. Реальные localization presentation/action services переиспользованы; provider/Queue/persistent backend не эмулируются; transient overlay ограничен generation status.
- Первый CI `46545400042`: checks SUCCESS; database упал на 30s timeout неизменённого `tests/database/localization-l8-corrections.test.ts`, после чего второй параметризованный case увидел оставшееся состояние. B13 этот файл и DB-код не менял; предыдущий B12 run проходил тот же файл.
- Диагностический same-head rerun `46546182527` полностью SUCCESS: checks/database, 287/287 files, 3627/3627 tests, оба build и DB/Worker smokes. Первый run классифицирован как timing-flake существующего DB-теста.
- **B13 coordinator PASS.**

## 4. B14 — Owner / coordinator PASS

Current `main` exact `915460d7ca5e06c3209d36748b055513f5435815`; changes since the B14 assignment affect only `AGENT_LOGIC_ERRORS.md`, so Owner/P2 contracts are unchanged. Source-driven current inventory: **10 Owner contexts / 16 methods**:

- `ownerSystemMonitoringContext` — 3: `readSystem`, `readTimeline`, `recordRequestFailure`;
- `ownerSa02MonitoringContext` — 2: `readSa02Current`, `readSa02History`;
- `ownerNativeMonitoringContext` — 2: `readNativeCurrent`, `readTaskCurrent`;
- `ownerDataMonitoringContext` — 1: `readCurrent`;
- `ownerFilesMonitoringContext` — 2: `readCurrent`, `readCleanup`;
- `ownerLocalizationMonitoringContext` — 1: `readCurrent`;
- `ownerIntegrationsMonitoringContext` — 1: `readCurrent`;
- `ownerOverviewMonitoringContext` — 1: `readCurrent`;
- `ownerProfileContext` — 2: `readTarget`, `readHistory`;
- `ownerAccountLifecycleContext` — 1: `deactivate`.

Цель — закрыть Owner как один связный P2-блок поверх accepted B13:

1. Подключить все 10 current production contexts и 16/16 methods typed adapters без generic success/any.
2. Переиспользовать реальные Super-admin/profile routes, exact-Owner admission, presentation и current P2 domain facts. Не создавать второй Owner UI, второй permission layer или отдельный mutation backend.
3. Monitoring возвращает deterministic truthful facts для существующих 12 measured areas; source quality/coverage/unavailable/disabled должны оставаться честными. Monitoring GET не активирует provider, Queue, R2, cleanup, credentials или внешнюю инфраструктуру.
4. `Infrastructure` остаётся **Under development / Stage 6** placeholder без fake live readings.
5. Owner profile/private History и deactivation используют текущие profile/account-lifecycle contracts. Для связного preview flow разрешён минимальный transient lifecycle result/state, но не production transaction/audit/session-revocation backend parity.
6. Existing Admin/Settings/Attention actions остаются canonical destinations; Monitoring links не получают новую write authority.

### Correction handoff Лена → Мира

- Reviewed predecessor `172344ae9b17a7a4241fed17b9181899c7ac991b` — coordinator HOLD: four Typecheck findings and contradictory Integrations generation configuration.
- Corrected #385 exact head `5bd3e245dda077938c0b352becce275b8dc423cd`; 4-file corrective commit, full accepted-B13→B14 scope remains 24 files / 7 commits, no divergence.
- TS18046: validate the returned event identity as unknown before using it. TS2352: project only allowlisted string fields from typed structure history via checked entries; no unchecked casts.
- Integrations and Overview now derive generation action/admission flags from the actual initialized request contexts. Enabled, disabled and admission-unavailable scenarios have original-loader regression cases; provider/enqueuer/consumer stay false. No change to B13 domain runtime or production routes.
- Rechecked the corrective diff and its affected consumers against the previously reviewed full bounded diff; no additional source blocker identified in the correction.
- Coordinator source review reconfirmed the complete B13→B14 bounded scope: 24 files / 7 commits; no second backend, external provider/Queue/R2/cleanup execution or fake Infrastructure state. Adjacent `runtimeEnabled/runtimeWired` values describe the unconnected background job runtime and remain correctly false.
- Coordinator CI `46563369426` on unchanged exact head `5bd3e245dda077938c0b352becce275b8dc423cd`: checks/database SUCCESS; 289/289 files, 3638/3638 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, migrations/schema parity and all DB/Worker smokes PASS.
- **B14 coordinator PASS.**

B14 readiness:
- 10/10 bindings и 16/16 current methods закрыты typed implementation;
- representative real Owner routes: Overview, System/Accounts/Security/native monitoring areas, scoped/global History/Event log, SA07 areas, Infrastructure placeholder, canonical profile Owner section и deactivation path;
- guest/non-Owner/inactive/Owner admission и private/no-store/error boundaries проходят реальные route guards;
- current/read-after-write facts согласованы там, где deactivation меняет следующий экран; reset/new controller возвращает baseline;
- monitoring scenarios показывают representative available/unavailable/degraded/disabled facts без внешних calls;
- Лена делает source self-check полного B13→B14 bounded diff; PR CI запускает только Мира.

Не входят в B14: auth-mail/attempt collector/P2 closeout (B15), P3 interaction matrix, Stage 6 external infrastructure.

## 5. B15 — Auth-mail / Observability / P2 closeout — coordinator PASS

Current main exact `915460d7ca5e06c3209d36748b055513f5435815`. This group is already fixed by PLAN/WORKFLOW; do not rediscover or split it into a new plan.

Source-driven current inventory:

- `authMailRuntimeContext` → `AuthMailRuntime`: **2 methods** — `sendAuthMail`, `buildActionURL`. Preview must use the existing browser-safe/local contract with fake/local outcomes only; no provider egress, credentials or Stage-6 activation. Reuse actual auth lifecycle routes/callbacks rather than adding preview mail handlers.
- `requestAttemptCollectorContext` → request-scoped `RequestAttemptCollector | null`. Preserve the canonical bounded request semantics: resolved-session attribution only, Owner guard/auth failure observations, capped attempt collection/gaps and one final `flush()`. Preview storage/observation is local test infrastructure only, never Hyperdrive/external telemetry.
- Complete the remaining P2 scenario/fault/delay profiles and current-context completeness checks required by PLAN §10/P2 gate. Do not start P3 interaction-matrix work.

B15 acceptance:
1. Both current contexts are explicitly registered and exercised through real application/auth/Owner boundaries; no generic success/any.
2. Mail supports representative disabled/fake/local success/error outcomes without provider network access and keeps existing validation/action-URL semantics.
3. Attempt collection remains request-scoped, bounded, non-authoritative and unable to change auth/access outcomes; guest/non-Owner/active actor attribution and gap/finalization behavior are coherent.
4. Remaining P2 fault/delay/reset profiles do not leak state across controller reset/actor switch and do not create a second backend.
5. A source-driven completeness check proves every current P2-required context is deliberately supplied or deliberately nullable/disabled.
6. Лена source-checks the full B14→B15 bounded diff and hands the new exact #385 head to Мира. **Do not run PR CI.**
7. After B15 coordinator PASS, Мира performs the already-fixed whole-P2 gate before P3.

### B15 implementation handoff — Лена → Мира

- Exact #385 head `57637a768ce71161289b20c7e088a9e54c19b015`; accepted B14→B15 diff: 10 preview-only files, 4 commits, no divergence.
- Real request-local AuthMailRuntime factory, canonical URL validation/rendering and local fake transport; verification signup/resend invokes mail without changing public outcomes. Disabled, accepted, rejected, unavailable and uncertain profiles; no provider egress or credentials. Owner Integrations reflects the actual mail mode.
- Original RequestAttemptCollector and withAttemptObservation; resolved actor only, unknown ingress, local bounded snapshot/gaps, canonical policy denial deduplication including Google callback, finalization in runRequest finally. No persistent/external telemetry.
- Empty raw fixture, attachment storage/bucket unavailable and abort-aware delayed upload profiles; existing actor, complaint and localization scenarios retained.
- Source registration inventory: 38 Worker + 2 Auth + 2 supporting localization contexts = 42; exact source set matched, no missing or extra bindings. Added explicit all-actor runtime inventory and boundary/scenario regression cases.
- Full bounded diff source-reviewed. CI/tests/typecheck/build were **not executed by Lena**. No checkout available for local execution. Runtime assertions await coordinator verification.
- This is B15 implementation handoff, **not B15/P2 PASS**. P3 browser transport/interaction matrix and additional endpoint interaction coverage are not claimed; P3 not started.
- Coordinator source review of the full B14→B15 diff found no current-stage blocker: production AuthMailRuntime is reused with fake/disabled local transport only; production RequestAttemptCollector is reused with a request-local sink and one finalization; no provider/network/Hyperdrive/Queue/R2 activation or generic success/any was introduced.
- Scope classification checked against PLAN: complete endpoint-by-endpoint mail interaction belongs to P3; B15 appropriately proves representative real-route mail outcomes and the typed context. Attachment unavailable/delay profiles are selected at capability/operation level as PLAN §10.1 allows.
- Context completeness check covers 38 direct Worker registrations + 2 Auth initialization contexts + 2 supporting localization contexts, and resolves all 42 across guest/member/moderator/admin/owner/inactive instances.
- Coordinator CI `46567840604` on unchanged exact head `57637a768ce71161289b20c7e088a9e54c19b015`: checks/database SUCCESS; 291/291 test files, 3655/3655 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, migration/schema parity and all DB/Worker smokes PASS.
- **B15 coordinator PASS.** Whole-P2 gate remains a separate next coordinator step; P3 is not active.

## 6. Whole-P2 coordinator gate — PASS

Stable exact implementation head: `57637a768ce71161289b20c7e088a9e54c19b015`; accepted P1 base: `2d6224010eed6dd55026ee91c061447245ea4909`; current main: `915460d7ca5e06c3209d36748b055513f5435815`.

Coordinator whole-P2 review:

- reviewed the assembled P1→P2 boundary: 67 changed files, of which 58 are P2 preview infrastructure/tests and 9 are narrow shared production seams;
- shared production changes are browser-safe extraction/typing seams (Forum/Complaints/User-measure service contracts, Owner Overview fields/session cursor) and introduce no schema, dependency, route or external-runtime activation; same-head production CI remains green;
- raw baseline and domain-fact integrity reject dangling/cross-domain references, mismatched ownership, stale complaint evidence, private-data leakage and fake Infrastructure facts;
- actor switching does not rewrite topic/post ownership; Guest/member/moderator/admin/Owner/inactive and no-session behavior are explicit, and exact Owner is bound by server ID rather than stored role/header/cookie claims;
- one controller composition root shares the same baseline/forum/settings/authorization/measures/complaints/localization/Owner state across fresh request contexts; transient state resets with a new controller;
- source-driven completeness matches 38 Worker registrations + 2 Auth initialization contexts + 2 required supporting localization contexts = 42 bindings, with typed production capability contracts and fail-closed unknown capability behavior;
- source scan found no broad `any`, DB/Hyperdrive/Cloudflare constructors, provider credentials or external fetch in P2 runtime. The one capability `Proxy` is fail-closed on unknown members; `success:true` is the exact configured Better Auth sign-out envelope and unknown auth endpoints throw;
- representative empty, inactive/restricted, complaint/localization/mail, storage/bucket unavailable and abort-aware delay profiles are capability/operation outcomes, not button-specific fake screens;
- real route/action tests demonstrate storage/transient acknowledgements are sufficient for normal UI results and redirect/read-after-write flows without claiming durable backend parity;
- final same-head CI `46567840604` already covers the assembled P2 and remains applicable: checks/database SUCCESS, 291/291 test files, 3655/3655 tests, lint/typecheck, browser import proofs, production/UI-preview builds and DB/Worker smokes PASS. No duplicate CI rerun was needed on the unchanged exact head.

**P2 coordinator PASS.** Full route/action interaction coverage, actual click matrix and complete pending/error/success coverage remain P3 by PLAN and are not missing P2 work.

## 7. P3 — interaction matrix — author handoff Лена → Мира

- Draft #412, stable exact head `985fc58b12659c1e4058c30bafb0f7cef7135009`, accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`; bounded diff 48 files / 58 commits. P3 author implementation and source self-check complete; coordinator review/checks pending. No merge or publication.
- Prior detailed author checkpoints, including all corrective passes, remain available at [previous WORKFLOW](https://github.com/iliya1947/vico-forum/blob/f708a347aa6ba53ef1995774c0fdc66bfb452232/WORKFLOW.md#7-p3--interaction-matrix--active); superseded active instructions are replaced by this handoff.
- Final source comparison: all 87 generated route IDs (including root) match the 87 representative inventory rows, no missing/extra IDs; all 87 route-module sources inspected for action exports/reexports, matching 29 action routes and 3 clientAction exports. The catalogue has 99 command entries, including Auth GET and explicit refusal. The runtime export/match/response assertions are authored in `app/ui-preview/p3/route-inventory.test.ts`, not executed by the author.
- Composition: P3 candidate entry installs local HTTP transport before importing product modules; one generated route tree, original middleware/loaders/actions/clientAction, P2 controller, real Pages address/document adapter, shared request lifecycle. Product changes are confined to neutral provider navigation and resource/attachment presentation seams; no second UI/router or external backend. P5 entry/cutover unchanged. P2 corrections support actual editor publication/attachment lifecycle, credential/email lifecycle, provider linking, notifications, complaint participants and typed scenarios.
- Review basis: previous complete bounded-diff source reading and contract reconciliation; final exact-head comparison against P2 and PLAN §§14–16; current source export parity, representative route/command mapping, actual interaction scenario groups, corrected harness isolation/release, and dependent original views/handlers/fixtures. PROJECT/PROJECT_STATE blobs unchanged. Confirmed author-review defects were corrected before this handoff; no remaining confirmed P3 blocker identified by author.

### P3 coverage map for coordinator review

| PLAN §14 | Authored evidence in `forum-interactions.test.tsx` and related route/capability checks |
|---|---|
| Public forum | Actual discovery/search/profile links, permanent anchors, list paging, unread acknowledgement, no-data/404/recovery; route-entry catalogue |
| Editor/Help | Real create/reply/edit/title/quote, Simple/Advanced/Preview/Split/Fullscreen, Markdown/code/table/spoiler, mention selection/clipboard, upload pending/error/retry/remove/publication, find/replace/direction/undo/redo/Ctrl+Enter; actual Help creation, similar questions, modes/filters and solution controls |
| Personal | Real Watch/Bookmark/Mute/Block/Reveal, list removal, profile validation/edit, reader/notification state, presence and privacy |
| Auth/Settings | Real credential registration/verification/resend/recovery, Google provider callback outcomes, explicit link/unlink, password creation/change, two-phase email change, session revocation/rate-limit, registration gates, locale/theme/editor/privacy and admin preferences |
| Admin/authorization | Actual structure/category/section/topic controls, move picker, pin/close/visibility/revision inspection, six Owner authorization forms, read-only Admin, search/cursors/History |
| Measures | Active/expired raw profiles, exact target and own list/detail, restrictions, appeal/review and lift/update |
| Complaints/Attention | Submission/triage/priority/notes/decision/appeal/notification/History, actual context and guarded evidence resources, all Help queue modes, duplicate appeals, suspicious upload/security access |
| Owner | Actual unified profile/deactivation dialog, 13 Overview cards including Infrastructure placeholder, 12 measured areas, monitor/history/context links, global/scoped/target History and session pagination |
| Cross-cutting | Locale switch EN/RU/HE and RTL, generation pending/error/fallback, menu/focus and keyboard handlers, guest/inactive/private refusal, reset/remount, attachment bytes and guarded resource success/refusal/session invalidation |

Authored scenario groups and shared-handler contracts are evidence of implementation scope, **not executed PASS results**. Native layout/keyboard/clipboard/dialog mechanics, browser new tab/refresh/Back/Forward, actual artifact and anti-drift acceptance belong to P4. Platform boundaries in jsdom are simulated; no test, typecheck, build, CI, browser or acceptance execution by Лена. No external execution claims.

### P3 coordinator review — HOLD / correction package

Мира завершила полный bounded source-review P2→P3 на exact `985fc58b12659c1e4058c30bafb0f7cef7135009` до запуска CI.

Source verdict before CI:
- all 87 generated route IDs and 29 action-route exports/3 clientAction exports are source-driven and matched by the P3 inventories;
- command catalogue was reconciled against the actual Topic/Help, structure, complaints, measures, settings, authorization and visible Auth surfaces. Automatic translation/read-state intents are emitted by the real mounted components/effects rather than duplicated test handlers;
- interaction scenarios use the real shared routes/UI/client handlers and observe authoritative P2 state/results; no blanket blocker, duplicate preview product layer, broad `any`, generic success, external provider/DB runtime, secrets or Stage-6 activation was found;
- previously logged P3 defects (actor-switch identity, transport-before-import, stale actionData, exceptional cleanup) are corrected in the reviewed head;
- `ui-preview:p3-build` is not part of current CI, but this is **not a P3 blocker**: PLAN assigns real candidate/browser-artifact build acceptance to P4. P4 must make the candidate artifact/build an actual acceptance input.

Coordinator CI `46737231591` on unchanged exact head:
- **database SUCCESS**: clean PostgreSQL 17, schema/privilege/provisioning checks, Worker build/smokes, Complaints, AccountState and Owner smokes all passed;
- **checks FAILURE at Lint**, so Typecheck, P0/P1 proofs, Test and subsequent build steps were skipped and are not evidence yet;
- lint reported 10 errors, all in P3-changed files. One unrelated pre-existing warning in `app/forum/ui.test.tsx` is outside the P3 diff and is not part of this correction.

Complete correction package:
1. `app/forum/markdown.tsx:328` — `no-control-regex` on the new local-forum-link control-character regexp. Preserve the same rejection of control characters and production/preview link semantics without disabling the lint rule.
2. `app/ui-preview/p3/forum-interactions.test.tsx` — seven lint errors:
   - line 180: unused `_url` and `_fileName`;
   - line 181: unused `_url`;
   - line 207: `preserve-caught-error` when combining mount failure with cleanup failure; preserve both failures/causality and the existing exhaustive cleanup guarantee;
   - line 1190: unused `_text`;
   - line 2305: `no-useless-assignment` for initial `postedId`;
   - line 2748: unused `_text`.
3. `app/ui-preview/p3/provider-navigation.test.ts:27,42` — two unused `_path` callback parameters.

No other confirmed current-stage source blocker was found in the complete review. Do not broaden the correction into P4/browser work or unrelated lint cleanup.

After correction:
- Lena self-checks the whole corrective diff and hands the new stable exact #412 head to Mira;
- Lena does **not** run PR CI;
- Mira re-reviews the new exact head, then reruns the full coordinator CI. Because the first checks job stopped at lint, downstream Typecheck/Test/build results remain unknown until that rerun.

**P3 coordinator status: HOLD (reviewed head superseded by correction below).**

### P3 correction handoff — Лена → Мира

- Stable #412 exact `93cdc8c4b20c2f6cdd56f8d21f720681c71515f6`, accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`. Correction diff from reviewed `985fc58b12659c1e4058c30bafb0f7cef7135009`: exactly 3 files, 3 commits, +12 −9; whole P3 48 files / 61 commits.
- All ten returned lint findings addressed: Markdown rejects the identical C0 and DEL characters without control-regex; typed no-op download/revoke/clipboard/navigation mocks preserve signatures, recorded arguments and resolved promises; mount failure AggregateError retains both errors and explicit cleanup cause; reset ID no longer has a dead initial assignment.
- Read all correction hunks and checked against original call sites, applicable ESLint configuration, ES2022 target/lib, and existing assertions. No lint disable, suppressed assertion, runtime policy change, unrelated warning cleanup, or P4 expansion. Remaining P3 files unchanged from coordinator-reviewed head. Error journals updated.
- Author correction self-check completed; no new confirmed correction-scope blocker. **Execution unverified**: Lena did not run lint/typecheck/test/build/CI/browser. First coordinator run stopped before downstream checks; no same-head checks result claimed.
- **Next: Мира**, re-review corrected exact head and rerun applicable full coordinator CI after completing available source checks. P3 HOLD until coordinator PASS. Lena STOP; P4/P5/Stage 6 not started.

