> **WITHDRAWN / INVALID HANDOFF.** This correction package was created from a prematurely declared whole-PR review closure. It must not be implemented. The four findings below remain confirmed evidence, but are not yet proven exhaustive. A new correction package may be issued only after the reopened whole-PR review completes an exact 128-path coverage ledger and all remaining scope.

Этот файл фиксирует единый correction package после завершённого fresh whole-PR review 7 ChatGPT-control #399.

# Whole-PR review 7 — aggregate correction package

## Основание

Implementation PR #399 frozen exact **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**.  
PR base **`c49897181388b4a78f8e8248dc6508551df576c4`**.  
Current main при назначении **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.

Fresh whole-PR review 7 завершён полностью по четырём контурам R1–R4 и финальной A–I seam matrix. Подтверждены ровно четыре current-task defects:

- WF7-B1-01;
- WF7-B1-02;
- WF7-R1-03;
- WF7-R1-04.

Новых future/Stage-6 correction findings нет. Correction package не расширяет продуктовый scope и не меняет принятый технический план.

Полный review и доказательства: [FINAL-WHOLE-FEATURE-REVIEW-7.md](FINAL-WHOLE-FEATURE-REVIEW-7.md).

Исполнитель всего пакета — **Лена** по действующему D-22. Пакет неделимый: один correction cycle, один stable author handoff.

## Требуемый результат

Один новый stable exact head #399 закрывает все четыре finding и исправляет stale/missing model-facing tests, которые сейчас позволяют зелёному runtime не обнаруживать эти дефекты.

### WF7-B1-01 — сохранить canonical Forum author identity

**Дефект.** Model-facing Forum reads теряют уже разрешённую canonical Vico identity:

- `read_topic` получает native topic/post `authorId`, но projection оставляет только имя/deleted marker;
- protected `read_post_revisions` получает `authorId`, `authorName` и optional `authorIdentityKind:"deleted"`, но generic revision projection их отбрасывает.

**Готово, когда:**

1. Видимая тема и каждый видимый post в `read_topic` сохраняют canonical `authorId` вместе с существующими разрешёнными author presentation fields.
2. Protected visible-post revision output сохраняет `authorId`, `authorName` и optional deleted-author marker из native protected reader.
3. Hidden tombstones, скрытые source/body/attachment данные и иные privacy boundaries не расширяются.
4. Не добавляются presentation-only поля вроде avatar/image, если они не нужны для точной canonical identity.
5. Closed output schemas/byte limits/revalidation согласованы с новым разрешённым полем.
6. Model-facing tests больше не ожидают удаления `authorId`; отдельные regressions доказывают сохранение identity для обычного и deleted author.
7. Connected browser acceptance проверяет фактическое наличие canonical author identity хотя бы на одном real built-Worker/PostgreSQL path для topic/post и protected revision path.

### WF7-B1-02 — сохранить trusted Owner authority source

**Дефект.** `read_user_authorization` использует authoritative `resolveUser(userId)`, но model-facing projection удаляет existing `authoritySource:"owner"`. В результате raw role/grants/overrides и catalog-wide effective Owner permissions видны, а authoritative причина их расхождения теряется.

**Готово, когда:**

1. Targeted authorization output сохраняет только существующий trusted closed authority-source marker, достаточный для различения server-bound Owner projection от обычной raw authorization.
2. Raw role/grants/overrides и effective permissions остаются раздельными, как требует current authorization contract.
3. Не раскрываются `VICO_OWNER_USER_ID`, email/provider identity, OAuth/session данные, binding secrets или иной bootstrap metadata.
4. Обычные non-Owner target projections не получают ложный Owner marker.
5. Closed schema/revalidation/serialization отражают marker без создания нового authority source.
6. Есть model-facing regression exact-Owner target + non-Owner negative control; connected acceptance проверяет marker на real local exact-Owner path.

### WF7-R1-03 — сохранить Attention submitter/appellant canonical user ID

**Дефект.** Native Help Attention signal/appeal cases содержат `submittedByUserId` и `submittedByName`, обычный Attention UI использует точный ID, но `read_attention_signals` удаляет ID. Текущий Stage-C test прямо закрепляет это удаление.

**Готово, когда:**

1. Signal/appeal records в `read_attention_signals` сохраняют canonical `submittedByUserId` вместе с существующим `submittedByName`.
2. Review-status/system rows без submitter не получают выдуманную identity; native `null`/absence сохраняется честно.
3. Existing permission, visibility, grouping, pagination и private explanation boundaries не меняются.
4. Closed schema/revalidation/byte handling согласованы.
5. Stage-C stale expectation заменён на положительное требование ID; native DB Attention tests остаются source-of-truth.
6. Connected acceptance проверяет точный submitter/appellant ID на real protected Attention read.

### WF7-R1-04 — сохранить Admin History actor ID и persisted reason

**Дефект.** Native `AdminHistoryEvent` содержит `actorId`, `actorLabel`, typed change/context и optional persisted `reason`. Ordinary protected Admin History UI показывает exact actor и применимый reason, но `read_admin_history` удаляет `actorId` и `reason`. Stage-C test сейчас прямо ожидает удаления reason.

**Готово, когда:**

1. Model-facing ordinary Admin History сохраняет canonical `actorId` и optional persisted `reason` вместе с существующими typed event fields.
2. Сохраняется distinction между одинаковыми actor labels через exact ID.
3. Reason передаётся только там, где он реально хранится native History; отсутствующий reason не синтезируется.
4. Existing internal `operationId`, `fingerprint`, arbitrary raw payload и другой неразрешённый operational/private context остаются исключены.
5. Permission/no-store/history retention и byte/schema boundaries не ослабляются.
6. Stage-C stale expectation заменён на positive actor/reason contract; regressions покрывают event с reason и event без reason.
7. Connected acceptance проверяет exact actor ID + persisted reason на real Admin History path.

## Test freshness / same-class requirements

Correction считается закрытой только если тесты больше не защищают superseded поведение.

1. Исправить stale/missing expectations в `app/forum-control/stage-c-contract.test.ts`.
2. Проверить direct reverse-consumers общих read shapes/projections/schema descriptors и обновить только реально затронутые expectations.
3. Сохранить уже существующие native DB tests как источник истины:
   - post revision author lifecycle;
   - Help Attention submitter identity;
   - Admin History actor/reason semantics;
   - authorization raw/effective distinction.
4. Добавить/обновить connected Chromium assertions так, чтобы зелёный Forum-control acceptance не мог пройти при повторной потере любого из четырёх исправленных semantic fields.
5. Провести fresh same-class census по соседним identity/semantic fields этих четырёх read families. Если найдётся ещё один дефект того же текущего класса, не передавать partial handoff: закрыть его в этом же correction cycle только если он подтверждён как current-task по AGENTS.md.
6. Не превращать native UI-only/presentation данные в обязательный ChatGPT payload без текущей необходимости.

## Preserve

- exact Owner/session/grant/resource/current-permission/AP-10 boundaries;
- existing protected-read permissions, hidden-source/tombstone privacy и no-store;
- closed tool registry, отсутствие generic SQL/shell/fetch/execute;
- native readers/writers/History как source of truth, без второго admin backend;
- current pagination/cursor/result-byte behavior вне необходимого изменения размера разрешённой projection;
- replay/stale/outcome-unknown semantics и все 43 write paths;
- current OAuth/private-GitHub/recovery trust model;
- все ранее закрытые corrections вне фактического blast radius;
- никаких migrations/dependency upgrades/public architecture changes без установленной необходимости;
- никаких production bindings, secrets, deploy, external Site/OAuth activation или иных Stage-6 действий;
- никаких unrelated refactors/future groundwork.

## Author self-check перед handoff

Лена до handoff:

1. Исправляет **весь пакет WF7-B1-01 + WF7-B1-02 + WF7-R1-03 + WF7-R1-04 одним cycle**.
2. Сопоставляет новый exact head с frozen base `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` и перечисляет полный changed-path set correction.
3. Делает source/contract/blast-radius census всех затронутых projection/schema/revalidation/native-reader/fixture/browser consumers.
4. Повторно проверяет same-class identity/semantic family, чтобы не оставить ещё один экземпляр того же подтверждённого класса.
5. Проверяет, что новые поля реально происходят из existing authoritative native DTO, а не из model input, transport/GitHub text или synthetic reconstruction.
6. Проверяет privacy и byte-limit последствия добавленных fields, включая поведение у границы result size.
7. Выполняет доступную локальную самопроверку затронутого scope и честно перечисляет непроверенные runtime части.
8. **Не запускает и не анализирует coordinator GitHub CI/acceptance.**
9. Возвращает один stable exact #399 head и aggregate author result в #400; partial handoff после отдельного finding не принимается.

После author handoff Мира выполняет полный correction source/contract/blast-radius review нового exact head. Затем требуется независимая non-author проверка того же stable head. Только когда обе review layers закрыты без findings, Мира запускает Main CI и 21 applicable acceptance workflow на том же exact head.

Stage 6 inactive.
