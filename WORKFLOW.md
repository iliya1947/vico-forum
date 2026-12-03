# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Лена — единый correction package FC-R1-F01 + FC-R1-F02 для final implementation PR #373.**

Исходный HOLD head: **`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`**.

Источник findings и критериев:
[stages/FINAL-CORRECTION-COORDINATOR-PART1.md](stages/FINAL-CORRECTION-COORDINATOR-PART1.md).

Открыты ровно два подтверждённых current-task defects этого review pass:

- **FC-R1-F01:** generic route adapter смешивает Framework server `middleware` с Data Router/client middleware и тем самым не сохраняет требуемую client/server middleware semantics вокруг `clientLoader/clientAction → serverLoader/serverAction` delegation.
- **FC-R1-F02:** root Layout anti-drift guard не останавливает сборку, если ожидаемый `Layout` удалён целиком.

Лена исправляет **оба дефекта одним пакетом** на #373 и выполняет author self-check всего затронутого correction scope и blast radius. Не менять PLAN, не расширять продуктовый scope, не запускать GitHub CI/acceptance.

После исправления Лена фиксирует новый stable exact head, результаты собственной проверки и возвращает управление Мире через #369. Мира затем заново проверяет весь Part 1 scope на новом head; Part 2 whole-feature blast radius и CI/acceptance до этого не начинаются.

## Зафиксированный результат предыдущего review

Mira Part 1/3: **HOLD** на `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`.

Остальные 9 из 11 обязательных correction items source-level закрыты, но execution evidence для исправленного head ещё не запускался и не заявляется.

## Оставшийся маршрут

FC-R1-F01/F02 correction → author self-check → Mira Part 1 recheck → Part 2 whole-feature blast radius → Part 3 fresh CI/acceptance → independent whole-feature review Марком → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

#373 остаётся open/draft. Merge/P6 запрещены до прохождения gates. Служебный #369 никогда не merge.
