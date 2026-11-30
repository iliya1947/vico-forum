# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; концепция D-06–D-09 принята.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 #385 принят через **B11** exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- B11 repeat CI `46510432262`: **checks SUCCESS, database SUCCESS**, 285/285 test files, 3615/3615 tests; lint/typecheck, P0/P1 Chromium, production/UI-preview builds, migration/schema/PG17/Worker/Better Auth smokes PASS.
- Активно: **P2-B12 coordinator checkpoint → Мира**. Exact `46951fd55abae06b229b79b5b4f64f34ad5ac89d`; parent — accepted B11 exact выше. P3/B13 не начинать до PASS.

Внутренние B12–B15 — delivery labels внутри уже спланированного P2. После PASS направление не определяется заново.

## 2. Зафиксированная карта оставшегося P2

| Статус | Блок | Группа PLAN / contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | Auth / Authorization / Settings | P1 |
| PASS | B10 Forum | `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext` | B9 |
| PASS | B11 Administration / Structure / Measures | `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext` | B10 |
| **REVIEW** | **B12 Complaints** | `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext` | B11 |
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

### B12 implementation handoff (Лена → Мира)

- Draft #385 exact `46951fd55abae06b229b79b5b4f64f34ad5ac89d`; accepted parent B11 `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- Four contexts wired once each; all 22 method names matched to current declarations (1 submission, 8 queue, 6 review, 7 appeal). Existing source-driven inventory extended. Compared 47 production Complaints/Attention/notification source paths to current main; contract/source differences limited to previously accepted neutral error imports and re-exports.
- One controller-local Complaint state: grouped reports and predecessor links, retained revision/attachment evidence, priority and activity, protected projections, notes, immutable initial Decision, participant Appeal policy and result notification projection. Uses existing Forum identities/revisions/attachments/notifications and B11 Measures admission. Complaints do not issue measures or append Admin History.
- Reuse original ComplaintsService through structural repository dependency (type-only import); its application validation/admission body is unchanged by exact source comparison. Reuse deriveAppealPolicy. Fresh request actor rechecked on adapter entry and after asynchronous application permission resolution. No SQL, R2/provider emulation or claims of production durability.
- One necessary shared preview change: Forum clock anchored to controller reference time, used by Complaints to keep new report timestamps consistent with transient source revisions; no production clock change.
- Authored original-route regressions for lifecycle with actual attachment upload, publication/edit/removal and retained-only download; grouping/duplicate/successor and three appeals; independent appeal-only access, identity/pagination, owner/manager/member/guest/inactive, forged/stale actor, current Measures, notifications and reset. Source checked route parameter shapes, loader result contracts, fixture IDs and read/write relationships.
- Exact bounded diff: six paths, five commits. Source-only verification; no CI/typecheck/build/browser/tests run by Lena. Runtime results unverified; no PASS claimed.
- Mira owns B12 coordinator checkpoint. B13 only on PASS. Lena STOP.

## 5. Следующие группы

### B13 — Localization

Завершить registry + UI translation store + content presentation + generation admission/action как одну Localization-группу. Использовать generic LocaleRegistry и реальные presentation services; EN/RU/HE — acceptance sample, не hard-coded universe. Provider/queue — fixture outcomes по PLAN; внешний вызов запрещён.

### B14 — Owner

Закрыть все Owner monitoring/profile/account-lifecycle contexts на deterministic facts и уже принятых state. Infrastructure остаётся честным Stage-6 placeholder; monitoring GET не активирует внешние сервисы.

### B15 — Auth-mail / Observability / P2 closeout

Подключить локальный/fake auth-mail без provider egress и request-scoped attempt collector без внешнего collector. Закрыть remaining P2 scenario/fault/delay profiles, current-context inventory/completeness checks и author whole-P2 self-check. Затем Мира проводит whole-P2 gate на stable exact head.

## 6. Правило движения

После B12–B15: Лена делает весь назначенный блок и source self-check → Мира проверяет bounded diff, запускает применимый CI и делает checkpoint → при PASS сразу оформляется следующая строка карты. При PLAN defect — эскалация Лёве. После B15 whole-P2 PASS следующий этап по PLAN — **P3 interaction matrix**.
