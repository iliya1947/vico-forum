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
