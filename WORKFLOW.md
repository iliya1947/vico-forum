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
- Активно: **P3 interaction matrix → Лена (ACTIVE, Draft #412)**.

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

## 7. P3 — interaction matrix — ACTIVE

P3 is the already-defined PLAN stage, not a newly determined slice. Lena owns the complete P3 bounded stage.

Required result:
- complete PLAN §14 interaction/route-action coverage inventory against the accepted P2 foundation;
- every current route and visible action gets a representative path/actor/scenario plus verifiable input/result/error or expected refusal;
- remove only blockers that prevent the real shared routes/UI/client handlers from operating on P2 test infrastructure;
- success/pending/error must come from infrastructure outcomes or real client-only behavior, not duplicate preview screens/actions.

Boundary:
- base is exact P2 `57637a768ce71161289b20c7e088a9e54c19b015`;
- P4 browser acceptance/anti-drift and P5 cutover are not part of P3;
- no Stage 6 external infrastructure;
- use a separate P3 implementation PR based on the accepted P2 head when creation is authorized by the developer;
- Lena performs author/source self-check and hands the stable exact P3 head to Mira; PR CI is run only by Mira.

### P3 runtime composition — prior implementation checkpoint

- Draft #412, branch `feature/ui-progress-preview-p3`, accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.
- Exact head `dbe3a2e96561b997c5c09bd40175eaabdec25360`: total P3 diff 17 files / 5 commits, no divergence. This step 16 files / 3 commits.
- 87 route-entry cases remain matched to generated IDs and concrete paths. Route probes now use the actual P3 root middleware + fresh providers rather than a separately initialized test context. Corrected previous hidden-topic test expectation: original clientAction returns inspector redirect, not server-action JSON.
- Unpublished `pnpm ui-preview:p3-build` candidate at `dist/ui-preview-p3`: original generated routes, one P2 controller, shared existing P1 fetch/XHR dispatcher, root middleware initializes supplied context from request metadata (does not consume body), awaits downstream and finalizes in finally. 42/42 existing context registrations remain exact. Native Pages address/document adapter retained. Baseline/actor and 21 capability scenarios selected by validated bootstrap fields. New document resets local state; no new published entry.
- Native attachment port now resolves admitted current draft/published references against the same P2 metadata/bytes, including uploaded bytes and unavailable profiles. Existing production resolver still returns the same HTTP URLs; nullable presentation only represents unavailable local bytes and reuses existing translated unavailable message. P0/P1 fixed-list resolver still throws on missing references as before. Blob URLs released at document disposal.
- Added source-level integration checks for screen→HTTP sign-out→protected route, per-request finalization, upload→Blob→cancel/reset and storage/bucket fault. No executed tests, typecheck, candidate build, Chromium or CI by Lena. Source registration/diff and affected direct contracts checked; browser bundle/runtime correctness not verified. Do not claim P3 PASS or that every visible control works.
- Next within P3: close actual Better Auth native redirect/navigation and missing credential lifecycle endpoints (password reset/create, email change, explicit Google link/unlink); handle native private evidence/hidden attachment links through existing authorized handlers; finish every visible action's input/result/error/pending coverage including actual client controls. Then full P3 self-check and handoff to Mira. No P4/P5/Stage 6.

### P3 credential capability — prior checkpoint

- Exact Draft #412 head `dec1fac46fdae83a1668c43dd18f1589fbf0f192`, accepted P2 base unchanged. This step adds four files / three commits to prior P3 composition.
- Local credential capability now handles the four canonical request/reset/create password endpoints via existing Auth route; rejects old native GET token callback; request-reset remains neutral, own creation requires fresh current identity/session; controller-local proof expiry/consumption, password overlay and revocation flow; canonical deliverLifecycleMail reused. Existing Settings reader sees updated methods/credential state, sign-in consumes the same local account overlay.
- Three authored regression cases cover neutral request/own refusal, path/method/destination boundaries and credential creation through real Auth and Settings route. Source contracts inspected; tests/typecheck/build/CI not executed by Lena. Full browser flow is not yet demonstrated.
- Local mailbox capture + additional recovery regressions attempted as one package, tool blocked that call. No claim that mailbox was written. Browser access to synthetic mail links still needs a preview-controller-only path, not exposed HTTP proofs or persisted bootstrap.
- Next: finish remaining Auth lifecycle (email change, explicit Google link/unlink, native navigation and preview mail interaction), private native resources, then all other P3 interactions. The credential part is partial, not an author PASS or P3 handoff. Preserve prior runtime composition scope; no P4/P5/Stage 6.

### P3 Auth account lifecycle and provider navigation — prior checkpoint

- Current exact Draft #412 head `3868bd8badb7a14811155a617212ae81c5e2a504`. Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015` unchanged. Whole P3 diff: 28 files / 13 commits; this step 11 files / 5 commits.
- Local account capability handles canonical change-email, confirm-email-change, unlink-account; shares production wire validation and mail rendering. Two phases, bound own identity/session and freshness, duplicate email conflict, current identity projection, other-session revocation and proof invalidation. Unlink retains a verified password method. Same local identity visible in Settings, Auth, baseline-backed readers and transient identity reads. Original fixture object is not mutated.
- Explicit Google link-social + original local callback now bind the actual current account/session and preserve current identity, with provider denial and stale/foreign identity refusal. The local adapter tracks linked method availability; no real provider called.
- P3 opts into deferred local provider redirect (default P2 envelopes unchanged). Shared Auth client remains Better Auth; optional provider-navigation port is absent in production. P3 consumes the actual resource callback with redirect:manual, uses its real Location for virtual router navigation and revalidation, disposes the port with the runtime.
- Six authored regression cases (3 account lifecycle, 3 local navigation), source contracts and exact diff inspected; no test execution, typecheck, build, browser acceptance or CI by Lena. Do not claim browser success or whole Auth/P3 PASS. Native protected resources and all remaining interactions still require coverage.
- Outstanding: synthetic mail link access in browser (prior mailbox tool call blocked; do not claim solved), native private evidence/hidden attachment links, complete action/control coverage matrix including actual client-side interactions, full P3 source self-check. No P4/P5/Stage 6 or coordinator handoff yet.

### P3 protected resource interaction — prior checkpoint

- Current exact Draft #412 head `b7942a5642c501678b4961d434e12c33337391c3`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015` unchanged. Whole P3 diff 34 files / 16 commits; this step 8 files / 3 commits.
- Both real Complaint review and Appeal review evidence controls use an optional shared resource-download boundary. Production retains the original href and anchor; the preview supplies a link-styled download button with pending/error state, avoiding native Pages navigation. Actual guarded resource GET dispatch supplies bytes, binary MIME and attachment disposition; the preview does not access evidence storage directly or synthesize success. Completion is bound to the initiating session object/generation, not only a reused session ID. Object URLs released at runtime disposal.
- Source inspection established hiddenAttachmentPath has no current production screen caller; the actual hidden attachment GET already has a P3 route-entry probe and hide→private GET/public denial case. Do not invent a hidden-inspector product control. Both Complaint evidence endpoints have added authorized byte equality, member/guest denial and unavailable bucket cases; stale completion and real review control click/pending/failure cases added. The preview download button is intentionally a command, not a navigable URL.
- Exact changed sources and direct contracts inspected. Tests authored but not executed; browser download behavior and build/typecheck not verified. No CI by Lena.
- Remaining P3: fill the full action/control inventory and actual interaction cases (public navigation and forum/editor/personal/administration/complaints/Owner controls), resolve outstanding local mail interaction path without exposing proof in product responses, complete author self-check. P3 ACTIVE, no handoff, P4/P5 or Stage 6.

### P3 forum/editor and personal interactions — prior checkpoint

- Current exact Draft #412 head `d0a83cf9b89a06916aa008de0a6b658666b16ea8`; accepted P2 base unchanged. Whole diff 38 files / 19 commits; this increment 5 files / 3 commits.
- Confirmed current preview address defect: native Copy message link and rendered Markdown message permalinks escaped the Pages virtual address. Both now use the existing BrowserAddress port at presentation. Original canonical attributed quote Markdown and production/default URLs remain unchanged; external and unrelated Markdown links are not rewritten.
- Added two actual component regression cases for native copy and quote link presentation. Added three integrated real-screen P3 interaction cases in `app/ui-preview/p3/forum-interactions.test.tsx`: original section create -> topic -> editor Advanced/Preview/Split/Markdown/Simple/fullscreen + code/table/spoiler -> title edit -> attributed quote/reply -> own post revision + reader history/search; Watch/Bookmark/Mute, removal through private lists, profile Block/Reveal and actual notification open; guest refusal and empty section. Uses generated routes, actual modules, P3 root lifecycle, local resource transport and one P2 state, not test replacement product handlers.
- Source controls, form envelopes, native address seams and P2 fixture transitions inspected; no tests, CI, typecheck, build or Chromium executed. Do not claim successful runtime evidence or full editor/personal coverage; authored cases require execution.
- Remaining P3: finish editor attachments/mentions/clipboard/validation and Help interactions beyond existing P2 handler cases; public navigation and remaining Auth/Settings (including local mail browser path), admin/authorization/measures/complaints/Owner visible actions; complete route/action coverage inventory and author self-check. No P4/P5 or handoff yet.

### P3 attachments, mentions and Help interactions — prior checkpoint

- Draft #412 exact `60826a805b40d1a7a6fb46dbf630e0de9be403ee`, accepted P2 base unchanged. Whole diff 39 files / 21 commits; increment 4 files / 2 commits.
- Native Markdown profile links (including mentions) now use existing BrowserAddress presentation seam, alongside message permalinks. Canonical mention/quote source and production URLs preserved; external and unrelated links unchanged. Relative fetch string inputs explicitly resolve against hosted document base before generic resource dispatch.
- Added two integrated actual-UI cases: mention suggestion via real mentions GET and selection, paste/copy code, delayed real XHR upload, invalid PNG refusal, Retry/Remove, successful selected-file publication and byte equality; actual Help question form, similar results, publication, reply, best-answer selection, confirmation and solved-list read. Existing Markdown link regression extended to mention links. Actual controls and direct handler/reader contracts reviewed, but these cases have not been executed. No CI/typecheck/build/Chromium.
- Limitation: ordinary new reply/mention notification creation is not implemented by the accepted P2 transient forum writer; existing inbox/read transitions work with fixture notices. Assess this against P3 coherent interaction requirements rather than claiming delivery. Full editor validation/attachment scenario coverage and public navigation not yet established.
- Next: public navigation, remaining Auth/Settings (including synthetic mail browser interaction), administrative/authorization/measures/complaints/Owner actions, complete action coverage inventory and full author self-check. No P4/P5/handoff yet.

### P3 ordinary notifications and public navigation — prior checkpoint

- Draft #412 exact `d0bfcad820ce573cb22ed08b0e2b0f6e9ae33301`; accepted P2 base unchanged. Whole diff 42 files / 24 commits; increment 4 files / 3 commits.
- Local ForumWriter now records ordinary notices from topic/reply publication and published edits. Uses original publishedMentionRecipients parser; reply candidate union = topic author, parent author, watchers; reply wins over mention for the same recipient/post. Controller-local consumed suppression pairs prevent later revision backfill after Mute/Block; notices retain read status and replay remains idempotent. Existing complaint notices, production SQL, application actions and authorization unchanged. The shared reader exposes these same transient facts.
- Added original route-action case for topic mention, reply/mention precedence, no self/quote/code notification, revision-only new mentions, repeat/removed/reintroduced mention, foreign inbox denial, open/read, muted/blocked no-backfill and later new reply. Added actual-screen recipient inbox case (publish -> switch through local auth -> open notice -> canonical post anchor) and public home/category/section/topic/profile, tags/popular/unanswered/unread, search success/no-data, history back and 404 recovery.
- Reviewed changed source and direct contracts against current PROJECT/PROJECT_STATE and editor contract. No tests, typecheck, build, CI or browser executed. Actual browser behavior, full navigation/pagination/locale matrix and complete P3 acceptance not established. This is local in-memory simulated persistence, not proof of production delivery/concurrency.
- Next P3: complete Auth/Settings browser interactions, including synthetic mail path; admin/authorization/measures/complaints/Owner visible actions; explicit action/control inventory and full author self-check. No P4/P5/handoff yet.

### P3 Settings and session consistency — prior checkpoint

- Draft #412 exact `96510de00cce3ea22ca3af3e08dcdf8baaf37897`; accepted P2 base unchanged. Whole diff 44 files / 27 commits; increment 5 files / 3 commits.
- Account & security lists/revokes the same merged raw/established session rows exposed to Owner. Initial fixture actor remains selected as before, repeated credential sign-in allocates a distinct session generation; sign-out or revocation cannot resurrect retired IDs. Security reads use the current projected identity and authorization checks reject revoked IDs. Production Settings/actions and Auth security policy unchanged.
- Updated obsolete P2 unsupported-link-social assertion: link-social is now the actual supported local P3 path. Added original Settings action regression for three live sessions, single/all-others revoke, current/foreign/stale refusal, fresh login and unaffected Owner session.
- Added actual screen scenarios for theme, editor/code preferences, locale redirect and current session locale, Privacy OFF→ON→heartbeat→OFF with actual presence exclusion, Account revoke and invalid-password error, Owner registration flags and administrator density/entry navigation. Verified fixture privacy starts OFF. Source-only changes; no execution of tests/typecheck/build/CI/browser by Lena. No full Auth/Settings PASS.
- Synthetic mail browser inbox remains unresolved (previous tool restriction); do not claim access to mail or proof handling in the actual browser. Remaining Auth actual sign-in/up/out and provider/lifecycle interaction cases need review. Next bounded slice: administrative/authorization controls, measures, complaints and Owner; finish all outstanding P3 action/control inventory and author self-check before handoff. P4/P5 and Stage 6 not started.

### P3 ordinary Admin and authorization controls — prior checkpoint

- Draft #412 exact `94eea691cb10f9ef622fc01657e8729a72baed86`; accepted P2 base unchanged. Whole diff 44 files / 30 commits; increment one file / three commits.
- Reused original P2 admin/authorization capabilities and route-action cases; no new admin screen or production writer. Added three integrated actual-control scenarios: create/rename/reorder categories/sections, reparent section through destination picker, move topic through existing inline context and picker, public reader/admin section/History consistency and search; pin/unpin/close/reopen, title/body source correction, revision disclosure, hide/restore post and topic, guarded inspection and History; six canonical Owner authorization forms, assigned-role delete conflict, deny/allow/inherit overrides, restore original role and delete custom role, Admin directory/profile navigation and read-only non-Owner projection plus forbidden Forum & roles entry.
- Fixed prior authored Privacy heartbeat request path to actual `/en/presence` (not `/api/presence`). Read current Admin Panel and Authorization contracts to end; checked affected actual forms, route exports, DTOs, fixture state and existing typed writers. No tests, typecheck, build, CI or browser executed. These are authored scenarios, not proven runtime PASS.
- Remaining: administrative Help moderation and pagination/denied transitions not comprehensively exercised by new screen cases; complete measures, complaints/attention, Owner interactions; unresolved synthetic mail browser path and outstanding Auth/cross-cutting interactions; finish explicit control/action inventory and full author self-check. P3 ACTIVE; no handoff/P4/P5/Stage 6.

### P3 measures and appeals — prior checkpoint

- Draft #412 exact `c99f97251faa1fdd03ff9145a51ee81bfce481c6`; accepted P2 base unchanged. Whole diff 46 files / 32 commits; increment five files / two commits.
- Added selectable scenario `measures` (22 P3 profiles): shared raw active member has independent active profile-edit restriction and expired topic-creation restriction with a historically submitted pending appeal. Existing measure reader derives moot status; baseline unchanged. Raw integrity now admits chronologically valid expired measures, still rejects non-finite dates or expiry before/equal creation. No product route/permission/service changes.
- Added scenario integrity/own-loader regression and actual screen interaction case for exact target search, missing restriction refusal, group/indeterminate checkbox controls, custom duration, creation redirect, own active/expired list and detail, restriction on publishing, three sequential appeals (reject, accepted change, accepted lift), explicit change/lift, queue navigation, independent measures and significant History, non-manager denial. Actor switching uses existing local Auth endpoints/provider result, not fixture identity rewrites. Existing P2 action cases remain.
- Read current PROJECT/PROJECT_STATE to end and used unchanged Admin/Authorization contract from prior checkpoint. Checked changed source, measure forms/DTOs, typed validation and transport contracts. No tests, typecheck, build, CI or browser executed. Runtime behavior and all pending/error cases remain unverified. No full P3 PASS.
- Next: Complaints/Attention real controls, Owner, outstanding Auth/mail/browser and cross-cutting interactions, full action inventory and author self-check. No P4/P5/Stage 6 or handoff.

### P3 Complaints and participant appeals — source checkpoint, ACTIVE

- Draft #412 exact `5ba35835ba228fb821bf364845db95cc4c5071a7`; accepted P2 base unchanged. Whole diff 48 files / 35 commits; increment three files / three commits.
- Local Complaints state groups fresh reports of the same revision, retains same-revision duplicate membership and predecessor/evidence identity, advances Case and global priority-settings versions, rejects stale priority/decision/settings submissions, retains priority and review-start activity events, and creates a distinct result notice per affected author/reporter for new decisions and appeal results. These are transient UI facts, not native transaction, full retry-receipt, budget or delivery parity. Production routes/services unchanged.
- Added real submission → reviewer queue → review/context → priority manual/auto → note/stale acknowledgement → decision → History → reporter notification → appeal submission → reviewer resolution → appeal notification/result; Owner settings update and original report-form conflict/unavailable cases. Added actual route-action grouping, duplicate and stale-form refusal, both reporters' inbox tests. Existing protected evidence/action coverage retained.
- Read current COMPLAINTS.md to end and confirmed PROJECT/PROJECT_STATE unchanged from previous full read. Checked changed source against existing route/form/service contracts; no tests, typecheck, build, CI or browser executed. Runtime behavior unverified; no complete Complaints/Attention or P3 PASS. Remaining Attention Help Signals/Security interactions, baseline complaint/appeal evidence button coverage, Owner and outstanding Auth/mail/cross-cutting cases; full explicit action inventory and author self-check. No handoff/P4/P5/Stage 6.

### P3 Help Signals / Security Attention — source checkpoint, ACTIVE

- Draft #412 exact `f390dc33c44679e7a504c173f83ba3a665798459`; accepted P2 base unchanged. Whole diff 48 files / 37 commits; increment one existing interaction file / two commits / 233 added lines. No product or capability change.
- Added real Attention group/card navigation for all six Help groups, member denial, accepted needs-details/duplicate/review and rejected outdated signal, stale review conflict, review-status guidance and answer anchor, direct solution moderation and duplicate confirmation/removal, rejected and accepted participant duplicate appeals, empty and previous-page paths. Signal submission/withdrawal are exercised via the canonical topic action; source search found no current visible submission/withdrawal controls, so no fabricated preview UI.
- Added real editor suspicious attachment rejection → Security event, protected member denial, Owner mode navigation, technical detail disclosure, placeholder groups, empty/previous page, and actual authorization override granting only Security read to the member while Help remains forbidden.
- Reviewed the incremental source against original Attention loader/action, cards, topic actions/quick forms, local Help writer/reader, attachment inspection/recording, authorization and P3 router composition. Tests authored but not executed; no CI, typecheck, build or browser execution by Lena. Runtime and complete pending/error coverage remain unverified. No P3 PASS or handoff.
- Next: Owner interactions, remaining Auth/mail and cross-cutting cases, explicit full action/control inventory and whole P3 author self-check. No P4/P5 or Stage 6.

### P3 Owner interactions — source checkpoint, ACTIVE

- Draft #412 exact `5cc835da37ca9cf96aa3d433b6bac00027b9fa4f`; accepted P2 base unchanged. Whole diff 48 files / 41 commits; increment one existing interaction file / four commits / +328 −7. Production code and P2 runtime unchanged.
- Added three integrated original-screen cases: canonical Owner entries from Admin and own profile; Overview 13 areas and source disclosure, all twelve measured Monitoring destinations, monitor-scoped links, refresh/contextual Admin/Settings/Attention destinations and Infrastructure placeholder; global History filtering and invalid-scope denial; actual unified-profile deactivation dialog cancellation/pending/success, duplicate-submit protection, neutral public identity, inactive sign-in denial, exact Owner admission and the same deactivation fact in private/scoped/global History; filtered global History pagination and cursor binding plus target session/history pagination and cross-target cursor denial with validated extended raw fixture.
- Corrected previous Security scenario's actor-switch defect: the initial controller selects Owner, credential sign-in switches to member, then existing local Google callback returns to the selected Owner. Raw Owner has no password; provider fixture result is selected by controller actor. Recorded this confirmed logical error in both mandated journals.
- Read current SUPER_ADMIN.md in full; PROJECT/PROJECT_STATE blob SHAs unchanged. Inspected changed source and actual Owner views, route loaders, resource action, auth adapter, fixture and cursor contracts. Tests authored but not executed; no CI, typecheck, build or browser execution by Lena. Native dialog top-layer/focus behavior remains browser acceptance, jsdom only has the presentation shim. No full runtime or P3 PASS, no handoff.
- Next: remaining Auth/mail and cross-cutting interactions, explicit action/control inventory and whole P3 author self-check. No P4/P5 or Stage 6.

### P3 Auth/mail interactions — source checkpoint, ACTIVE

- Draft #412 exact `7ba129fc2269034420d6b6a1d72c4b6431bc08d6`; accepted P2 base unchanged. Whole diff 48 files / 44 commits; increment one existing interaction file / three commits / +325 −4. Production code and P2 runtime unchanged.
- Added actual header/signup, pre-verification sign-in refusal, resend/replaced-proof refusal, explicit verify confirmation and separate credential sign-in returning to original topic, sign-out and private denial. Forgot/reset uses replacement fragment on mounted screen; previous credential and revoked sessions are checked. All five local mail choices have neutral acknowledgment coverage (accepted in lifecycle cases, disabled/rejected/unavailable/uncertain in parameterized cases); no external delivery is claimed.
- Added real Google sign-up (existing/new/provider-denied), both closed registration flags with existing sign-in still available, Google link/unlink, password creation/change, two-phase email change, revoke-all-other sessions, password attempt rate-limit feedback. P3 auth test harness selects existing local provider navigation and Pages address codec/adapter, not mock forms or fabricated action outcomes. Synthetic proof hooks supply the mail landing addresses within one controller, not actual inbox delivery or a durable cross-reload mail flow.
- Verified PROJECT/PROJECT_STATE blobs unchanged, read current SETTINGS.md and original route/client/forms, proof issuance/consumption, account mutation/session capability, provider and virtual address contracts. Source increment inspected; no CI/test/build/browser execution by Lena. Full runtime outcome, native navigation and all remaining cross-cutting scenarios not verified; no P3 PASS or handoff.
- Next: cross-cutting interaction cases, explicit action/control inventory and whole P3 author self-check. No P4/P5 or Stage 6.

### P3 cross-cutting interactions — source checkpoint, ACTIVE

- Draft #412 exact `77b6512ae592955ef312cfb7bd3fd23e9bcf7434`; accepted P2 base unchanged. Whole diff 48 files / 47 commits; increment one existing interaction file / three commits / +274 −5. No production or P2 runtime changes.
- Added real header EN→RU→HE locale switching with document adapter and virtual Pages path/anchor, original disclosure and independent content lang/dir, alias/unknown/degraded registry routing, content-storage fallback, automatic short translation and explicit long-post submit with pending/unavailable/budget/admission outcomes and disabled/status-unavailable presentation. No translated completion manufactured.
- Added real protected Complaint review and appeal evidence button clicks with P3 resource download provider, real admitted bytes, unavailable feedback and Blob cleanup; original public attachment and editor outage presentation plus text-only recovery. Added mobile menu branch handlers, reply target, cancel/resume focus and reset/remount with inactive actor and discarded transient publication. Existing editor keyboard/clipboard and P1 route/address/transport contract cases remain.
- PROJECT/PROJECT_STATE blobs unchanged. Read current TRANSLATION_ARCHITECTURE, LOCALES, CONTENT_TRANSLATION and relevant actual route/client/capability sources. Inspected increment and selectors/contracts. No CI/test/build/browser execution by Lena. jsdom cases do not prove native viewport/layout, browser keyboard traversal, new-tab/refresh or browser Back/Forward; these are P4 acceptance. Runtime outcomes unverified; no P3 PASS or handoff.
- Next: explicit route/action/control inventory across every current production route, identify and close remaining concrete coverage gaps; whole P3 author self-check on exact head before handoff. No P4/P5 or Stage 6.

### P3 route/action inventory — source checkpoint, ACTIVE

- Draft #412 exact `1ef503783f84a3ff0530ef0b7bffecaf5780da7d`; accepted P2 base unchanged. Whole diff 48 files / 53 commits; increment three existing P3 files / six commits / +235 −1. No product/P2 runtime changes.
- Compared current app/routes.ts route modules to P3_ROUTE_PROBES: 87 route IDs including root, 87 entries, no missing/extra IDs. Added P3_ACTION_INVENTORY (29 action-export routes, three clientAction exports, 99 command catalogue entries including Auth get-session and refusal). New test compares actual imported module exports to inventory. Evidence strings identify authored test groups, not executed results or proof of every individual control.
- Closed confirmed gaps: actual own-profile cancel/validation/save and reread, actual unblock through Filters user list, all seven Help discovery modes, all four filter controls/reset, composer cancellation, guest/private denial; separate direct topic rejectHelpSignal and rejectHelpDuplicateAppeal action cases (not conflated with Attention), unknown API POST 404.
- Current PROJECT/PROJECT_STATE blobs unchanged; inspected original routes/actions, profile/Filters/Help views and raw fixtures, and incremental source. No test/typecheck/build/CI/browser execution by Lena. Export parity assertion is authored, not run.
- Remaining before handoff: finish per-control evidence and gap closure (particularly positive cursor paging in bookmarks/filters, Admin list/History and notifications; editor/client-only variants and access/failure cases need final source reconciliation), then whole P3 author self-check across all 48 changed files against accepted base and PLAN §14–16. Do not treat the action catalogue's existence as the complete P3 gate. No P3 PASS, no handoff, no P4/P5 or Stage 6.

### P3 positive pagination and remaining client interactions — source checkpoint, ACTIVE

- Draft #412 exact `4481fd228f94d3ee2a2c4bde9ce1b3df21414b93`; accepted P2 base unchanged. Whole diff 48 files / 55 commits; increment one existing P3 interaction file / two commits / +311. Production/P2 runtime unchanged.
- Added valid related raw fixture records (51 extra users/topics, corresponding posts/revisions/notifications and personal pairs, 26 extra sections). Actual list controls traverse positive second/third pages and return to first for Bookmarks, both Filters tabs, Notifications, Admin Users, Categories, Sections and Topics, with distinct IDs, totals/cursors, malformed personal cursor denial, unblock on older page and notification-to-anchor read acknowledgement. Admin History uses 26 actual canonical create-category action calls in the same local controller; no fabricated history events.
- Added real permalink copy success/failure with the Pages codec, selected-text Quote and missing-selection feedback, actual editor keyboard formatting, mode-switch Undo/Redo, find/replace, explicit direction/auto and Ctrl+Enter publication. Clipboard capability is simulated only at the platform boundary. Actual native layout/clipboard/keyboard behavior remains P4.
- PROJECT/PROJECT_STATE unchanged; read current ADMIN_PANEL and EDITOR contracts to end, inspected original route/view/action, paging and editor source plus incremental diff. No CI/test/typecheck/build/browser execution by Lena; runtime outcome unverified.
- Next: whole P3 author self-check against accepted P2 base and PLAN §14–16, including all 48 changed files, test harness, test assertions, actual route/action/control completeness and production defaults. Do not assume authored scenarios or earlier source checkpoints prove success. Close any confirmed current-stage defects before handing off to Mira. P3 ACTIVE; no P4/P5/Stage 6.

### P3 whole-diff source reading and harness correction — author review ACTIVE

- Draft #412 exact `a0d074db95c0e6b48fdbb45b83cec4a71cbd9361`, accepted P2 base unchanged. Read all 48 changed files' diffs/new sources, including the complete 2,760-line interaction test and route inventory/test, and reconciled a substantial subset of original handlers/views, fixture integrity, pagination, locale, Auth and Help contracts. This is a reading checkpoint, not a completed whole-stage self-check.
- Confirmed and corrected a test harness initialization defect against PLAN §8.1: cached route modules were imported before local fetch installation, even though the Better Auth singleton is created at module initialization. The test-only hoisted fail-closed fetch bridge is installed before module imports, points at the active real transport for each mount and is disconnected on close; production runtime remains unchanged. Logged in both error journals. Source inspected at the new exact head; execution not verified.
- PROJECT/PROJECT_STATE blobs unchanged; PLAN and AGENTS read to end. No tests, typecheck, build, CI or browser runs by Lena.
- Remaining: complete original-control/expected-result reconciliation across the remaining interaction scenarios, including failure/pending branches and coverage catalogue; inspect the new harness for cleanup/isolation and all changed dependent contracts, fix confirmed P3 defects, then conclude exact-head self-check before handoff. No PASS, handoff, P4/P5 or Stage 6.

### P3 interaction outcome and harness isolation correction — author review ACTIVE

- Draft #412 exact `985fc58b12659c1e4058c30bafb0f7cef7135009`; base remains accepted P2 `57637a768ce71161289b20c7e088a9e54c19b015`. Whole diff 48 files / 58 commits; exact increment from `a0d074db95c0e6b48fdbb45b83cec4a71cbd9361` one test file / two commits / +135 −75. No production/runtime changes in this increment.
- Confirmed and corrected partial setup/unmount cleanup defect: each acquired resource now registers its release, all releases run in reverse order even if one throws, afterEach provides fallback; restore browser storage, address, transport/bridge, provider and document lifecycle. Removed duplicated per-case storage cleanup. Submit helpers require connected, visible, enabled controls; repeated password failures must produce a fresh action result.
- Added actual read-state writer acknowledgement and disappearance from Unread list; positive image/inline/download and published text-preview Blob href checks; original appeal context expansion before resolution. Source compared with TopicView, attachment presentation, P2 raw facts/readers and Complaint appeal view. Native browser behavior remains P4.
- Reconciled additional actual Admin/Measures/Owner, Editor, Help, Complaint and Auth handler/view/fixture contracts. Both error journals updated. PROJECT/PROJECT_STATE unchanged. No CI/test/typecheck/build/browser execution; no runtime PASS.
- Remaining: final consolidated source-only gate across the route/action/control catalogue and whole diff at this corrected head, explicitly separating P4 browser acceptance. P3 ACTIVE; no handoff or P4/P5/Stage 6.
