# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; концепция D-06–D-09 принята.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 #385 принят через **B11** exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- B11 repeat CI `46510432262`: **checks SUCCESS, database SUCCESS**, 285/285 test files, 3615/3615 tests; lint/typecheck, P0/P1 Chromium, production/UI-preview builds, migration/schema/PG17/Worker/Better Auth smokes PASS.
- Активно: **P2-B12 consolidated correction → Лена**. Exact `29288c7a49422cb40c48ab56150a09acbd45b4f3`; accepted B11 parent unchanged. Мира завершила полный доступный B12 source/contract/anti-drift pass: архитектурная граница PLAN PASS, current main complaint route/context inventory не дрейфовал, подтверждён один defect — Typecheck `TS2322` в `complaints-state.ts:336`. CI `46521471416`: `database` SUCCESS; `checks` остановлен на Typecheck, поэтому Test/Build/UI-preview build на этом exact head не проверены. P3/B13 не начинать до нового PASS.

Внутренние B12–B15 — delivery labels внутри уже спланированного P2. После PASS направление не определяется заново.

## 2. Зафиксированная карта оставшегося P2

| Статус | Блок | Группа PLAN / contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | Auth / Authorization / Settings | P1 |
| PASS | B10 Forum | `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext` | B9 |
| PASS | B11 Administration / Structure / Measures | `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext` | B10 |
| **CORRECTION** | **B12 Complaints** | `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext` | B11 |
| queued | B13 Localization | `registryLoaderContext`, `uiTranslationStoreContext`, `contentTranslationPresentationContext`, `contentGenerationAdmissionContext`, `contentGenerationActionContext` | B12 |
| queued | B14 Owner | Owner monitoring/profile/account-lifecycle contexts | B13 |
| queued | B15 Auth-mail / Observability / P2 closeout | `authMailRuntimeContext`, `requestAttemptCollectorContext` + remaining P2 profiles/completeness checks | B14 |

Текущий main context inventory остаётся 38 Worker + 2 Auth contexts; карта покрывает 40/40 без пропусков и двойного владения. Новая обязательная capability main должна давать явный inventory failure и относиться к своей PLAN-группе.

**Переход фиксирован:** B12 → B13 → B14 → B15 → whole-P2 coordinator gate → P3.

## 3. B11 — coordinator PASS

- Exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`, accepted B10 parent `103304000196880be6fefb4c73219e171c3fbbba`.
- Coordinator source review: 8/8 assigned contexts; 31/31 current production methods; bounded 17-path B11 implementation plus локальный browser-safe Measures service seam.
- Первый CI `46504963583` выявил один Typecheck defect только в новом route regression; production code/contract не требовал изменения.
- Лена исправила его одним test-only commit: real destinations-loader union сужается до success branch перед `.items`.
- Repeat CI `46510432262`: **checks SUCCESS, database SUCCESS**, 285/285 files, 3615/3615 tests; все предусмотренные gates зелёные.
- **B11 coordinator PASS.**

## 4. Активный B12 — Complaints

Current production contracts механически сверены перед handoff:
- `ComplaintSubmission` — 1 method;
- `ComplaintQueue` — 8 methods;
- `ComplaintReview` — 6 methods;
- `ComplaintAppeal` — 7 methods;
- всего **22/22 current methods**.

Цель — закрыть Complaints как один связный lifecycle поверх accepted B10/B11 state:

1. Подключить четыре production contexts: submission, queue, review и appeal.
2. Одна controller-local Complaints state должна связывать реальный flow **submission → case/queue/triage/activity/history → review/context/evidence/notes/decision/result → participant appeal → pending/review/context/evidence/resolve/result**.
3. Переиспользовать accepted Forum evidence/attachments, identities/authorization, Measures и Admin History там, где текущие production routes/services реально зависят от них. Не копировать SQL и не создавать второй policy layer.
4. Реальные routes/helpers сохраняют auth, permission, participant/reviewer identity, rate/admission, validation, pagination, version/idempotency/error и private/no-store boundaries. Preview capability возвращает typed fixture/transient state/result, достаточный для настоящего UI flow.
5. Immutable complaint evidence и protected attachment access должны оставаться согласованными с Forum/attachment state; никакого R2/provider/network эмулирования и никаких заявлений о durable transaction/audit parity.

B12 readiness:
- source-driven inventory 22/22 current methods и 4/4 bindings;
- representative **реальные production routes/actions** для submission, queue/triage/settings/activity/history, full review/context/evidence/notes/decision/own result, appeal submission/pending/review/context/evidence/resolve/result;
- coherent read-after-write across Complaints ↔ Forum ↔ Measures/History;
- Guest/inactive/ordinary/participant/reviewer/manager permission and stale/forged/cross-account/idempotency/error boundaries;
- raw baseline immutable; reset/new controller clears transient Complaints state;
- author source self-check Лены; CI запускает только Мира.

Не входят в B12: Localization (B13), Owner (B14), auth-mail/observability/P2 closeout (B15), P3+.

### B12 architecture correction completed (Лена → Мира)

- Corrected #385 exact `29288c7a49422cb40c48ab56150a09acbd45b4f3`, accepted B11 parent `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- The earlier backend-parity implementation violated PLAN §§4/11/17. Removed operation receipt/replay, exact version/CAS checks and increments, rolling rate-budget calculation, grouping/successor persistence algorithm, write-side event journal, and participant notification fanout.
- Four production contexts remain, 22/22 current method names checked against interface declarations with inventory and one binding per context. Original ComplaintsService application body compared byte-for-byte to B11; unchanged. deriveAppealPolicy, actor/session admission, measures, resource membership and privacy remain in use.
- Minimal transient facts cover the next real screen: submitted Case/report and evidence snapshot, displayed weights/priority/activity, note, Decision and Appeal. History is a read-only projection of fixture history and current facts. A single representative affected-author inbox entry enables the original result link; no fanout, replay or persistence guarantee.
- A trusted optional per-operation P2ComplaintFault supplies fixed conflict/unavailable/rate-limited outcomes; the original route formats 409/503/429, including retry hint. Broader fault-profile composition remains B15. No real transaction or rate limit budget is simulated.
- Removed regression assertions for copied backend replay/CAS/successor/quota/fanout behavior. Remaining tests exercise original UI route/resource flows, typed fixed errors, permissions, evidence continuity and reset. Source-reviewed corrected B11→B12 six-path diff; no production code changes beyond type-only service seam. Forum reference clock seam retained for coherent revision/report dates.
- Confirmed error recorded in existing local AGENT_ERRORS.md by Mira; corresponding global journal addition staged in existing docs PR #374, not merged.
- No tests/typecheck/build/browser/CI run by Lena before handoff.

### B12 coordinator checkpoint attempt — FAIL / consolidated correction to Lena

- Coordinator source review of corrected B11→B12 diff on exact `29288c7a49422cb40c48ab56150a09acbd45b4f3`: **PASS**. Current main contracts rechecked: 4/4 complaint contexts and 22/22 methods; forbidden receipt/replay, CAS/version engine, rate-budget and recipient fanout emulation are absent. Production change remains the narrow type-only `ComplaintsRepositoryPort` seam.
- CI `46521471416`: `database` **SUCCESS** including PostgreSQL 17 migrations/schema/privilege/recovery, Workers smoke, Complaints HTTP smoke and AccountState/Owner smokes.
- `checks` **FAILURE** at Typecheck before tests/builds. Exact compiler error: `app/ui-preview/p2/complaints-state.ts(336,13) TS2322` — preview repository `readCase` can return `decision: null`, while current structural `ComplaintsRepositoryPort.readCase` requires a non-null decision object.
- **Consolidated finding — one confirmed defect after full available pass:** `app/ui-preview/p2/complaints-state.ts:336` does not satisfy the new structural `ComplaintsRepositoryPort`: preview `readCase().decision` is correctly nullable for open Cases, while the port inherited from the concrete repository's inferred method type is non-null. Production runtime `DrizzleComplaintsRepository.readCase` itself returns `null` when a Case has no Decision; do not "fix" this by fabricating a Decision, broad cast/any, or by reintroducing backend semantics.
- Required result: make the B12 application-service seam and preview implementation type-correct while preserving the actual open/resolved Case semantics, the unchanged `ComplaintsService` application behavior, and PLAN §§4/11/17 boundary. Keep the correction local to what is necessary for B12.
- Full available coordinator diagnosis also rechecked current `main`: all 4 complaint contexts/22 methods and all complaint routes are unchanged relative to #385; Worker/Auth inventory remains 38+2. No second current-B12 source/contract/anti-drift defect was confirmed.
- **Информация не проверена:** unit tests, production build and UI-preview build on exact `29288c7a...` because CI stopped at Typecheck and the repository has no separate test-only workflow. After Lena's correction/self-check, Mira reruns the complete coordinator CI on the new exact head.
- B13 remains blocked until B12 PASS.

## 5. Следующие группы

### B13 — Localization

Завершить registry + UI translation store + content presentation + generation admission/action как одну Localization-группу. Использовать generic LocaleRegistry и реальные presentation services; EN/RU/HE — acceptance sample, не hard-coded universe. Provider/queue — fixture outcomes по PLAN; внешний вызов запрещён.

### B14 — Owner

Закрыть все Owner monitoring/profile/account-lifecycle contexts на deterministic facts и уже принятых state. Infrastructure остаётся честным Stage-6 placeholder; monitoring GET не активирует внешние сервисы.

### B15 — Auth-mail / Observability / P2 closeout

Подключить локальный/fake auth-mail без provider egress и request-scoped attempt collector без внешнего collector. Закрыть remaining P2 scenario/fault/delay profiles, current-context inventory/completeness checks и author whole-P2 self-check. Затем Мира проводит whole-P2 gate на stable exact head.

## 6. Правило движения

После B12–B15: Лена делает весь назначенный блок и source self-check → Мира проверяет bounded diff, запускает применимый CI и делает checkpoint → при PASS сразу оформляется следующая строка карты. При PLAN defect — эскалация Лёве. После B15 whole-P2 PASS следующий этап по PLAN — **P3 interaction matrix**.
