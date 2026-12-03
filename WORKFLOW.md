# WORKFLOW.md — текущее оперативное состояние

## Активное состояние

**Мира завершила Part 1/3 нового coordinator review исправленного #373 и поставила HOLD.**

Проверенный exact head: **`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`**.

Полный результат Part 1: [stages/FINAL-CORRECTION-COORDINATOR-PART1.md](stages/FINAL-CORRECTION-COORDINATOR-PART1.md).

Открыты **2 current-task defects одним пакетом**:
- **FC-R1-F01:** Framework server `middleware` ошибочно выполняется как Data Router/client middleware; client/server middleware semantics и delegation pipeline не соответствуют PLAN §6.2.
- **FC-R1-F02:** root Layout anti-drift guard срабатывает только если `Layout` ещё экспортируется; удаление Layout молча проходит, поэтому item 9 закрыт не полностью.

Остальные 9 из 11 обязательных correction items source-level закрыты. Execution evidence для них ещё не запускался и не заявляется.

**Part 2 whole-feature blast-radius review и GitHub CI/acceptance не начинаются до исправления FC-R1-F01/F02.**

Следующий отдельный шаг — передать Лене оба findings единым correction package. #373 остаётся open/draft; merge/P6 запрещены.

## Принятые bounded checkpoints (архив)

P0–P5 ранее coordinator PASS и собраны в #373. Старые whole-feature PASS/CI относятся к head `e5159bc6…` и не являются evidence для исправленного head.

## Оставшийся маршрут

FC-R1-F01/F02 correction → author self-check → Mira Part 1 recheck → Part 2 whole-feature blast radius → Part 3 fresh CI/acceptance → independent whole-feature review Марком → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
