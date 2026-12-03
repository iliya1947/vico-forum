# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Лена — correction package FC-R1-F03 на final implementation PR #373.**

Исходный exact head: **`8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`**.

Полный evidence и критерии:
[stages/FINAL-CORRECTION-COORDINATOR-PART1-R1.md](stages/FINAL-CORRECTION-COORDINATOR-PART1-R1.md).

Открыт один подтверждённый current-task defect:

- **FC-R1-F03:** локальный `serverLoader/serverAction` delegation сейчас отдаёт original `clientLoader/clientAction` transport/`data()` wrapper вместо Framework-visible serialized payload и не сохраняет React Router 8.3.1 action-status semantics для итогового `clientAction` результата.

Лена исправляет этот defect как один bounded correction package на #373 и выполняет author self-check всего затронутого adapter/server-delegation blast radius.

Критерий готовности:
- `serverLoader/serverAction` видимы original client handler так же, как в React Router Framework 8.3.1: successful payload, error/redirect semantics;
- non-200 server action status сохраняется на итоговом результате clientAction, включая случай, когда clientAction преобразует server payload;
- meaningful regressions проверяют Framework-visible поведение, а не внутренний transport wrapper;
- FC-R1-F01/F02 и остальные закрытые Part 1 items не регрессировали в затронутом scope;
- PLAN не меняется; GitHub CI/acceptance не запускаются;
- после self-check фиксируется новый stable exact head и handoff Мире через #369.

Если корректное исправление требует изменения технического PLAN или дальнейшего наращивания компенсирующих слоёв вместо восстановления Framework contract, остановиться и вернуть конкретный blocker Мире для технической эскалации.

## Зафиксированный review

Mira Part 1 R1 recheck: **HOLD — FC-R1-F03** на `8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`.

FC-R1-F01 и FC-R1-F02 source-level закрыты. Остальные исходные Part 1 correction items также source-level закрыты. Fresh execution evidence на R1 head не запускался.

Актуальный `main` при handoff: `999ff99eeaf3bbca320185ded793440b90c471a5`; с предыдущего проверенного main изменён только `AGENT_LOGIC_ERRORS.md`, product/preview code не менялся.

## Оставшийся маршрут

FC-R1-F03 correction → author self-check → Mira full Part 1 recheck → Part 2 whole-feature blast radius → Part 3 fresh CI/acceptance → independent whole-feature review Марком → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

#373 остаётся open/draft. Merge/P6 запрещены до прохождения gates. Служебный #369 никогда не merge.
