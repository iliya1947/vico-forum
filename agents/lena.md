# Лена — final correction package FC-R1

## Назначение

Исправить **единым пакетом** два подтверждённых current-task defects на final implementation PR #373.

Исходный exact head:

`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`

Полное evidence и done criteria:
`stages/FINAL-CORRECTION-COORDINATOR-PART1.md`.

## Scope

1. **FC-R1-F01 — Framework middleware semantics.**
   Generic preview adapter должен сохранять различие между server `middleware` и `clientMiddleware`. Client handler не должен запускать server middleware, если не делегирует в server handler; при `serverLoader/serverAction` delegation server middleware должен относиться именно к локальному server-handler pipeline. Direct server loader/action path также должен сохранять server middleware semantics.

2. **FC-R1-F02 — root Layout anti-drift.**
   Build/test contract не должен молча пропускать исчезновение ожидаемого root/document `Layout`. Текущее изменение root-level document contract должно либо оставаться общим для preview, либо останавливать build/guard согласно PLAN §6.3/§13.

## Готовность

- оба findings исправлены;
- добавлены/скорректированы meaningful regressions, которые доказывают требуемые случаи, включая client handler без server delegation и удаление root Layout;
- существующие закрытые correction items не регрессировали в затронутом blast radius;
- выполнена собственная source/test self-check доступными исполнителю средствами, **без запуска GitHub CI/acceptance**;
- #373 переведён на один новый stable exact head;
- в #369 зафиксированы новый exact head, краткий результат self-check и handoff Мире.

Не менять PLAN, не расширять продуктовый scope и не исправлять посторонние/future-only наблюдения. Если выяснится, что корректное исправление требует пересмотра самого технического плана, остановиться и вернуть вопрос Мире для технической эскалации.
