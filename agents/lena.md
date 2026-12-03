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

**Следующий внутренний шаг Лены:** R2-03/R2-04/R2-05: durable terminal outcome, worst-case GitHub subrequest budget, retained request/target identity. Затем R2-06 и полный aggregate self-check. WORKFLOW assignment remains unchanged; не передавать Мире частичный head.
