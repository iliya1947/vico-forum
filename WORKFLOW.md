# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; концепция D-06–D-09 принята.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 Draft #385: принятая основа после B9 — exact `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`.
- B9 CI `46266552862`: **checks SUCCESS, database SUCCESS**, 282/282 test files, 3599/3599 tests, P0/P1 Chromium, production/UI-preview builds, schema/Worker smokes PASS.
- Активно: **P2-B10 coordinator checkpoint → Мира**. Corrected exact `103304000196880be6fefb4c73219e171c3fbbba`; parent B9 exact `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`. P3/B11 не начинать до PASS.

Решение разработчика по гранулярности: для Лены использовать крупные связные блоки. Внутренние метки B10–B15 ниже — **delivery labels внутри уже спланированного P2**, а не новые технические этапы и не повод после каждого PASS заново выбирать направление.

## 2. Зафиксированная карта оставшегося P2

Карта выведена из PLAN §10/§15 и сверена с актуальным `main`: **38 Worker-context + 2 Auth-context**. Покрытие механически проверено: 40/40 context распределены без пропусков и двойного владения.

| Статус | Блок | Группа PLAN / текущие contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | `authRuntimeContext`, `authSessionContext`, `authorizationOwnerContext`, `authorizationContext`, `registrationSettingsContext`, `userLocaleWriterContext`, `userPrivacyContext` | P1 |
| **REVIEW** | **B10 Forum** | `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext` | B9 |
| queued | B11 Administration / Structure / Measures | `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext` | B10 |
| queued | B12 Complaints | `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext` | B11 |
| queued | B13 Localization | `registryLoaderContext`, `uiTranslationStoreContext`, `contentTranslationPresentationContext`, `contentGenerationAdmissionContext`, `contentGenerationActionContext` | B12 |
| queued | B14 Owner | `ownerSystemMonitoringContext`, `ownerSa02MonitoringContext`, `ownerNativeMonitoringContext`, `ownerDataMonitoringContext`, `ownerFilesMonitoringContext`, `ownerLocalizationMonitoringContext`, `ownerIntegrationsMonitoringContext`, `ownerOverviewMonitoringContext`, `ownerProfileContext`, `ownerAccountLifecycleContext` | B13 |
| queued | B15 Auth-mail / Observability / P2 closeout | `authMailRuntimeContext`, `requestAttemptCollectorContext` + оставшиеся PLAN P2 scenario/fault/delay profiles + completeness/gate checks | B14 |

Особые случаи уже учтены в карте:
- `forumReaderContext` имеет раннюю частичную B1-реализацию; **финальное владение полнотой — B10**.
- `registryLoaderContext` уже имеет раннюю минимальную реализацию; **финальное владение Localization-группой — B13**.
- Четыре generic authorization reads (`listRoles/readRole/listUsers/resolveUser`) не образуют отдельный блок. Пока у них нет текущего production-route consumer, они остаются fail-closed. Если к B11 на актуальном main появится реальный consumer, его контракт закрывается в B11.
- Новая обязательная context/capability из main должна ломать inventory/check явно; она относится к соответствующей группе выше, а не создаёт автоматически новый микроблок.

**Переходы фиксированы:** B10 → B11 → B12 → B13 → B14 → B15 → whole-P2 coordinator gate → P3. Этот порядок не переопределяется после каждого PASS. Изменить его можно только при фактическом изменении PLAN/main dependency или подтверждённом техническом blocker, требующем пересмотра плана.

## 3. Активный B10 — Forum capabilities vertical

Цель — завершить одну PLAN Forum-группу поверх accepted B9 state:

1. Довести текущий production `ForumReader` до полного preview contract над raw fixture + controller-local overlay. Все public/private projections должны соглашаться по ID, ownership, lifecycle masking и текущему transient state.
2. Подключить весь текущий production `ForumWriter` method-specific реализацией. Настоящие routes/helpers сохраняют parsing, validation, Origin, auth/RBAC и error mapping. Preview не создаёт вторую policy-систему.
3. Подключить `ForumAttachmentStore` + `PrivateAttachmentBucket` как единый test-storage lifecycle: draft ownership/context/operation, metadata, publication references и bytes согласованы. Это не R2 emulator и не внешний storage.
4. Переиспользовать accepted Auth/Authorization/Settings state, включая privacy/presence. Существующие raw measure restrictions учитываются там, где production Forum/attachment boundary их применяет, но `userMeasureContext` до B11 не объявляется настроенным.
5. Использовать PLAN simulated-save contract: сохранять только transient state, необходимый реальному redirect/revalidation/follow-up reader. Никакого generic success/Proxy, копий route/action, SQL/R2 emulation или baseline mutation.

B10 acceptance как одной единицы:
- representative real production routes/actions по personal/forum/editor/help/visibility/attachments;
- current ForumReader/ForumWriter/ForumAttachmentStore/PrivateAttachmentBucket contracts покрыты типизированно;
- Guest/active/inactive/stale/forged/cross-account boundaries;
- coherent read-after-write и controller/reset isolation;
- author self-check Лены; CI запускает только Мира.

Не входят в B10: Structure/Move/hidden queue, полный Measures, Complaints, Admin readers/history, Localization generation/stores, Owner, auth-mail/observability и P3+.

Если B10 обнаруживает обязательную зависимость, которую нельзя корректно оставить B11+ без нарушения PLAN, Лена **не дробит B10 сама и не расширяет scope**: фиксирует blocker и передаёт Мире/Лёве.

### B10 corrected handoff (Лена → Мира)

- Draft #385 corrected exact `103304000196880be6fefb4c73219e171c3fbbba`, previous review head `e5f085cf78fd0d620ece28c353c71d1b0b00066d`, accepted B9 `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`.
- All three TypeScript diagnostic sites from Mira's two confirmed findings corrected locally: runtime narrowing of attachment-list JSON at both assertions; explicit canonical notification projection with `unavailable: true` only when unavailable. Production types unchanged.
- Added regression for available/hidden/restored notification target. Source recheck: corrected diff contains three P2 paths only; inspected both production contracts and the full 15-path B10 scope for analogous JSON/notification type defects. No additional defect of these classes found. All four capability implementations remain structurally complete.
- No CI, tests, typecheck or build executed by Lena. Mira owns renewed B10 coordinator checkpoint on this exact head; no PASS claimed. B11 on coordinator PASS only. Lena STOP.

## 4. Следующие заранее назначенные группы

### B11 — Administration / Structure / Measures

Закрыть оставшуюся Authorization/Admin-группу текущего P2: Admin Forum/Users/History, structure read/write, topic Move, hidden queue и User Measures. Использовать уже принятые Forum/Auth/Authorization state и реальные production admission/RBAC/Owner/AP-10 boundaries. Не переносить Complaints в этот блок.

### B12 — Complaints

Закрыть четыре complaint capability одним lifecycle-блоком: submission, queue/triage/history/activity, review/context/evidence/decision/notes и appeal/result/reviewer flow. Ссылки на forum evidence и measures используют уже принятые B10/B11 state. Никаких внешних provider/storage гарантий.

### B13 — Localization

Завершить registry + UI translation store + content presentation + generation admission/action как одну Localization-группу. Использовать generic LocaleRegistry и реальные presentation services; EN/RU/HE остаются acceptance sample, не hard-coded universe. Provider/queue — только fixture outcomes по PLAN; внешний вызов запрещён.

### B14 — Owner

Закрыть все Owner monitoring/profile/account-lifecycle contexts на deterministic facts и уже принятых Forum/Admin/Complaints/Localization state. Infrastructure остаётся честным Stage-6 placeholder; monitoring GET не активирует внешние сервисы. Exact Owner binding не заменяется display role/grants.

### B15 — Auth-mail / Observability / P2 closeout

Подключить локальный/fake `authMailRuntimeContext` без provider egress и request-scoped attempt collector без внешнего collector. Закрыть оставшиеся P2 scenario/fault/delay profiles из PLAN, выполнить exact current-context inventory/completeness checks и author whole-P2 self-check. После handoff Мира запускает применимый CI и проводит **whole-P2 coordinator gate** на stable exact head.

## 5. Правило движения по карте

После каждого B10–B15:
1. Лена завершает весь назначенный блок, source self-check и handoff exact head; CI не запускает.
2. Мира проверяет bounded diff/scope, запускает применимый CI и проводит coordinator checkpoint.
3. При PASS Мира **сразу оформляет следующий уже указанный в таблице блок** и обновляет handoff. Никакого повторного «определения следующего блока» нет.
4. Разработчик нужен только для фактического подключения следующего агента либо для решения, которое агентам недоступно.
5. При подтверждённом дефекте PLAN/обязательной зависимости — техническая эскалация Лёве; не импровизировать новый маршрут.

После B15 whole-P2 PASS следующий этап уже задан PLAN: **P3 — interaction matrix**.
