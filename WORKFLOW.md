# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; концепция D-06–D-09 принята.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 #385 принят через **B10** exact `103304000196880be6fefb4c73219e171c3fbbba`.
- B10 CI `46496300846`: **checks SUCCESS, database SUCCESS**, 284/284 test files, 3609/3609 tests; lint/typecheck, P0/P1 Chromium, production/UI-preview builds, migration/schema/PG17/Worker/Better Auth smokes PASS.
- Активно: **P2-B11 correction → Лена**. Failing exact `5fb3e86be0bb994574f8ffa04622a6a90f76d6ac`; parent — accepted B10 exact `103304000196880be6fefb4c73219e171c3fbbba`. P3/B12 не начинать.

Решение разработчика по гранулярности: для Лены использовать крупные связные блоки. Внутренние метки B10–B15 — **delivery labels внутри уже спланированного P2**, а не новые технические этапы и не повод после каждого PASS заново выбирать направление.

## 2. Зафиксированная карта оставшегося P2

Карта выведена из PLAN §10/§15 и сверена с актуальным `main`: **38 Worker-context + 2 Auth-context**. Покрытие механически проверено: 40/40 context распределены без пропусков и двойного владения.

| Статус | Блок | Группа PLAN / текущие contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | `authRuntimeContext`, `authSessionContext`, `authorizationOwnerContext`, `authorizationContext`, `registrationSettingsContext`, `userLocaleWriterContext`, `userPrivacyContext` | P1 |
| PASS | B10 Forum | `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext` | B9 |
| **CORRECTION** | **B11 Administration / Structure / Measures** | `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext` | B10 |
| queued | B12 Complaints | `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext` | B11 |
| queued | B13 Localization | `registryLoaderContext`, `uiTranslationStoreContext`, `contentTranslationPresentationContext`, `contentGenerationAdmissionContext`, `contentGenerationActionContext` | B12 |
| queued | B14 Owner | `ownerSystemMonitoringContext`, `ownerSa02MonitoringContext`, `ownerNativeMonitoringContext`, `ownerDataMonitoringContext`, `ownerFilesMonitoringContext`, `ownerLocalizationMonitoringContext`, `ownerIntegrationsMonitoringContext`, `ownerOverviewMonitoringContext`, `ownerProfileContext`, `ownerAccountLifecycleContext` | B13 |
| queued | B15 Auth-mail / Observability / P2 closeout | `authMailRuntimeContext`, `requestAttemptCollectorContext` + оставшиеся PLAN P2 scenario/fault/delay profiles + completeness/gate checks | B14 |

Особые случаи:
- `forumReaderContext` финально закрыт B10.
- `registryLoaderContext` имеет раннюю минимальную реализацию; финальное владение Localization-группой — B13.
- Четыре generic authorization reads (`listRoles/readRole/listUsers/resolveUser`) не образуют отдельный блок. Пока у них нет текущего production-route consumer, они остаются fail-closed. Если к B11 на актуальном main появится реальный consumer, его контракт закрывается в B11.
- Новая обязательная context/capability из main должна ломать inventory/check явно; она относится к соответствующей группе карты, а не создаёт автоматически новый микроблок.

**Переходы фиксированы:** B11 → B12 → B13 → B14 → B15 → whole-P2 coordinator gate → P3. Изменить порядок можно только при фактическом изменении PLAN/main dependency или подтверждённом техническом blocker.

## 3. B10 — coordinator PASS

- Exact `103304000196880be6fefb4c73219e171c3fbbba`, parent B9 `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`.
- Coordinator source review подтвердил полное текущее покрытие: 44/44 ForumReader, 30/30 ForumWriter, 10/10 ForumAttachmentStore, 5/5 PrivateAttachmentBucket; B10 scope не расширен.
- Первый CI выявил локальные TypeScript-дефекты; Лена исправила их одним correction commit без изменения production contracts.
- Повторный CI `46496300846` на exact head: **checks SUCCESS, database SUCCESS**, 284/284 files, 3609/3609 tests; все предусмотренные gates зелёные.
- **B10 coordinator PASS.**

## 4. Активный B11 — Administration / Structure / Measures

Цель — закрыть одну заранее заданную PLAN-группу поверх accepted B10:

1. Подключить текущие production capabilities:
   - `adminForumContext`;
   - `adminUsersContext`;
   - `adminHistoryContext`;
   - `forumStructureReaderContext`;
   - `forumStructureWriterContext`;
   - `topicMoveWriterContext`;
   - `hiddenQueueContext`;
   - `userMeasureContext`.
2. Использовать уже принятую controller-local Auth/Authorization/Settings/Forum state; admin/structure/measure изменения должны быть видимы последующим реальным loaders/actions в том же preview flow и сбрасываться новым controller без mutation raw baseline.
3. Сохранять production admission и presentation boundaries: session/account state, свежие RBAC checks, exact Owner binding, AP-10/privileged-user restrictions, same-origin/validation/version/conflict/error mapping остаются в настоящих routes/helpers, а preview capabilities дают только типизированное тестовое состояние/результат.
4. Structure/move/hidden/admin projections должны соглашаться с уже принятым B10 forum state; Measures должны влиять на текущие production boundaries там, где production consumer их реально применяет. Не создавать вторую policy-систему и не копировать SQL.
5. Admin History в preview отражает только детерминированные fixture/transient facts, необходимые текущим production readers; не заявлять production transaction/audit durability parity.

B11 readiness как одной единицы:
- source-driven inventory всех текущих методов восьми capability contracts без generic success/Proxy;
- representative реальные production loaders/actions для Admin Forum/Users/History, structure read/write, topic move, hidden queue и measures;
- coherent read-after-write между B10 Forum и B11 Admin/Structure/Measures;
- Guest/active/inactive, Owner/manager/ordinary, forged/stale/cross-account/version/conflict boundaries;
- raw baseline immutable, новый controller reset;
- author source self-check Лены; CI запускает только Мира.

Не входят в B11: Complaints (B12), Localization (B13), Owner monitoring/profile/lifecycle (B14), auth-mail/observability/closeout (B15), P3+.

Если B11 выявляет обязательный дефект PLAN или зависимость, которую нельзя корректно оставить следующей группе, Лена не дробит/расширяет маршрут самостоятельно: фиксирует blocker и передаёт Мире/Лёве.

### B11 implementation handoff (Лена → Мира)

- Draft #385 exact `5fb3e86be0bb994574f8ffa04622a6a90f76d6ac`, accepted parent B10 `103304000196880be6fefb4c73219e171c3fbbba`.
- Eight contexts wired; source inventory 31/31 methods (4 AdminForum, 1 AdminUsers, 1 AdminHistory, 2 StructureReader, 7 StructureWriter, 1 TopicMoveWriter, 4 HiddenQueueReader, 11 UserMeasureCapability). Inventory regression parses actual TypeScript production declarations.
- Shared controller state: category/section ordering and versions, topic moves and public projections, private visibility queue/revisions/attachments, transient History including existing RBAC/settings/moderation operations, measure/appeal transitions, raw authority floors and live effective permission filtering. Guest/stale and current account checks at administrative capability boundaries.
- Production UserMeasuresService extracted to browser-safe dependency seam; source comparison confirmed validation/fingerprint body and PostgreSQL repository body unchanged. No SQL copied into preview. No claim of durable audit parity.
- Authored original-route regressions for Admin Forum/Users/History, seven structure commands, move context/destination/action, hidden queue/inspection/attachments, measure issue/change/lift/appeal/review, live publication/upload/admin permission restrictions, reset and session boundaries.
- Source self-check: compared exact B10→B11 changes (17 paths, nine commits), mechanically matched production method names and verified eight bindings. Tests, typecheck, build, browser and CI were **not executed** by Lena. Runtime results unverified; no PASS claimed.
- Mira owns B11 coordinator checkpoint on this exact head and B12 assignment only on PASS. Lena STOP.

### B11 correction handoff (Мира → Лена)

- Coordinator review target: #385 exact `5fb3e86be0bb994574f8ffa04622a6a90f76d6ac`; accepted parent B10 `103304000196880be6fefb4c73219e171c3fbbba`.
- Source review: B11 remains bounded to 17 paths; eight assigned contexts are wired and the production-contract inventory is 31/31 methods. The `db/user-measure-service.ts` extraction is a browser-safe seam of the existing validation/fingerprint service; no SQL/repository behavior change was established.
- Mira CI `46504963583`: `database` **SUCCESS**; `checks` **FAIL** at Typecheck. Lint passed; later checks/tests/builds were skipped because Typecheck stopped the job. All database/schema/PG17/Worker/Better Auth smoke steps completed SUCCESS.
- Confirmed B11 defect: `app/ui-preview/p2/admin-capabilities.test.ts:88` accesses `.data.items` from the real `admin-forum-destinations` loader without narrowing its union return type, which also includes `StructureInlineError`. Correct the regression so it soundly proves the successful destination-page branch before reading `items`; do not weaken production route types and do not use broad `any`.
- Re-check the directly affected route/result contract and the full B11 source diff for analogous unsafe union access. Keep correction local to B11; do not start B12/P3 or alter PLAN/public contracts.
- Source self-check only; **do not run CI**. Handoff the new exact #385 head to Mira.


## 5. Следующие заранее назначенные группы

### B12 — Complaints

Закрыть четыре complaint capability одним lifecycle-блоком: submission, queue/triage/history/activity, review/context/evidence/decision/notes и appeal/result/reviewer flow. Ссылки на forum evidence и measures используют уже принятые B10/B11 state. Никаких внешних provider/storage гарантий.

### B13 — Localization

Завершить registry + UI translation store + content presentation + generation admission/action как одну Localization-группу. Использовать generic LocaleRegistry и реальные presentation services; EN/RU/HE остаются acceptance sample, не hard-coded universe. Provider/queue — только fixture outcomes по PLAN; внешний вызов запрещён.

### B14 — Owner

Закрыть все Owner monitoring/profile/account-lifecycle contexts на deterministic facts и уже принятых Forum/Admin/Complaints/Localization state. Infrastructure остаётся честным Stage-6 placeholder; monitoring GET не активирует внешние сервисы. Exact Owner binding не заменяется display role/grants.

### B15 — Auth-mail / Observability / P2 closeout

Подключить локальный/fake `authMailRuntimeContext` без provider egress и request-scoped attempt collector без внешнего collector. Закрыть оставшиеся P2 scenario/fault/delay profiles из PLAN, выполнить exact current-context inventory/completeness checks и author whole-P2 self-check. После handoff Мира запускает применимый CI и проводит **whole-P2 coordinator gate** на stable exact head.

## 6. Правило движения по карте

После каждого B11–B15:
1. Лена завершает весь назначенный блок, source self-check и handoff exact head; CI не запускает.
2. Мира проверяет bounded diff/scope, запускает применимый CI и проводит coordinator checkpoint.
3. При PASS Мира сразу оформляет следующий уже указанный в таблице блок. Никакого повторного определения направления нет.
4. Разработчик нужен только для фактического подключения следующего агента либо для решения, которое агентам недоступно.
5. При подтверждённом дефекте PLAN/обязательной зависимости — техническая эскалация Лёве.

После B15 whole-P2 PASS следующий этап уже задан PLAN: **P3 — interaction matrix**.
