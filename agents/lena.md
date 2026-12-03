# Лена — aggregate correction R2-01…R2-06

Текущее назначение — **одним correction pass исправить весь подтверждённый пакет R2-01…R2-06 в #399**.

Базовый exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.

Полный пакет, фактические дефекты и критерии закрытия:
[FINAL-CORRECTION-2.md](../stages/FINAL-CORRECTION-2.md).

## Требуемый результат

1. Закрыты все R2-01…R2-06 одним aggregate correction package; частичный handoff по отдельным findings не делать.
2. Не менять продуктовый scope, Stage 6, external/production configuration и не ослаблять действующие security/authorization/replay/privacy boundaries.
3. После реализации выполнить полный author source/self-check всего correction scope и blast radius, включая поиск аналогичных потребителей того же механизма.
4. Добавить/обновить targeted tests по каждому finding; не запускать coordinator CI/acceptance.
5. Передать Мире один stable exact #399 head, список затронутых файлов, связь изменений с R2-01…R2-06, результаты собственных проверок и фактически непроверенные части.

Если исправление какого-либо R2 требует пересмотра принятого технического плана, не наращивать workaround: остановиться и зафиксировать техническую эскалацию Мире.

Stage 6 не активировать.

## Промежуточное состояние — без handoff

R2-01/R2-02 реализованы в #399, текущий рабочий head `1bb95eb103da3502749c3dee6fb05270fbee8fa0` (не final author handoff).
- `preflight.server.ts`: общий native snapshot revalidation для индивидуальной inspection и выдаваемой страницы immutable manifest; проверка размера всех targets до выдачи usable task, с учётом raw/public target byte ceilings; повторное чтение не создаёт новый manifest. CreatedBy producer разрешается из digest-validated полного снимка той же группы.
- `overview-ingress.server.ts`: проверка planning/inspection projection после verified receipt и до final grant/result release; прежняя повторная bearer admission сохранена.
- `stage-c-contract.test.ts`: normal 22-target pagination, late oversized compound target, protected later page/inspection после изменения допуска.
- `tests/browser/forum-control/check.py`: native Help outdated signal → retained inspection/prepare/page replay и fresh page после Hide; неизменившаяся выдача и последующий Restore.

Авторская проверка этой группы: inspected native Help visibility/decision, artifact binding/retention, request/status common result path, canonical snapshot validation and public account/complaint projection, exact-head changed paths. Relevant Stage G/H/I/OAuth test consumers checked for interface compatibility; global cross-cutting consumer census pending until completion of aggregate package (large multi-fetch exceeded tool call cap; use separate smaller batches). No test/CI/acceptance execution; runtime not verified.

## R2-03…R2-05 — реализация и локальная source-сверка

Рабочий exact head #399: `e3be06e7ec5f729993cd46a00a6b10aa1cf6dfd5`.
- R2-03: `request-store.server.ts` убирает только early causal advancement createdBy из регистрации. Проверка структуры/координат/порядка остаётся перед INSERT, causal verification остаётся в completeTopicFlag (до native effect и повторно под admission locks). Proven rollback оформляется существующим writeReceipt; повтор той же координаты возвращает terminal receipt. Stage-G DB regressions: create/delete/rename failure/skipped grants и независимый registration settings target; семь forged-receipt variants теперь используют отдельные задачи, поскольку повтор terminal failure не может выполнять команду.
- R2-04: `github-transport.server.ts` выделяет существующий bounded receipt reconciliation в ensureReceiptComment без изменения алгоритма и identity checks. Worst-case per receipt: initial verify 4 + two-page find 5 + publish 4 + verify 4 + racing verify 4 = 21 (включая возможное получение installation token перед каждым inbox operation). `task-progress.server.ts` ограничивает страницу двумя steps (42 GitHub fetches, reserve 8 из plan ceiling 50); cursor retains original coordinates. Regression uses actual GitHub client + shared helper and measures 10 unpublished receipts across continuation pages, plus stale-ID/racing branch with token refresh and two full search pages. Existing Stage E pagination contract and browser progress helper adapted to continuation; no weakening of security checks.
- R2-05: `overview-ingress.server.ts` adds canonical requestId only for verified admitted receipt; `task-tool-contract.ts` declares it and requires for committed status, directs owner to read_request_status. Browser rebind regression reconciles two same-op different-target receipts by returned IDs without private args. Same owner/client/repository/issuer/resource binding and retention checks untouched.

Проверено статически: actual exact head/diff, registerWrite→claim→completeTopicFlag→writeReceipt, forged causal/history guards, independent task ordering, native role.deleted event name, bounded GitHub transport branches including token rotation and publication CAS race, withStatusRequest rebound admission and readPublishedWrite receipt requestId. Applicable direct consumers in changed test suite identified; Stage E and browser pagination updated. Runtime and new tests not executed; full aggregate source/blast-radius check still pending.

**Следующий внутренний шаг Лены:** R2-06 — non-write polling correlation; затем полный aggregate source/blast-radius self-check R2-01…R2-06 на одном stable head, передача Мире только после завершения. WORKFLOW assignment remains unchanged; не передавать Мире частичный head.
