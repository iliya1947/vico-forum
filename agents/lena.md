# Лена — FC-R1-F03 correction handoff

## Назначение

Исправить **один подтверждённый current-task defect FC-R1-F03** на final implementation PR #373.

Исходный exact head:

`8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`

Источник evidence и done criteria:
`stages/FINAL-CORRECTION-COORDINATOR-PART1-R1.md`.

## Scope

Generic preview adapter должен сохранить React Router Framework 8.3.1 contract для original `clientLoader/clientAction`:

- `serverLoader/serverAction` должны отдавать client handler Framework-visible successful payload, а не внутренний `DataWithResponseInit` / transport wrapper;
- error и redirect semantics должны остаться эквивалентными Framework;
- HTTP status server action должен корректно учитываться в итоговом clientAction result, в том числе когда clientAction преобразует server payload.

Текущий regression, который ожидает внутри clientAction объект `{ data, init }`, закрепляет неверную границу и должен быть заменён проверкой внешне наблюдаемого Framework contract.

## Готовность

- FC-R1-F03 исправлен;
- есть meaningful regressions для payload/error/redirect и non-200 action-status при преобразующем clientAction;
- затронутый adapter/server pipeline blast radius проверен целиком, включая отсутствие регрессии FC-R1-F01/F02;
- выполнен author self-check доступными средствами;
- GitHub CI/acceptance не запускались;
- #373 переведён на один новый stable exact head;
- в #369 зафиксированы exact head, краткий self-check и handoff Мире.

Не менять PLAN и не расширять scope. Если исправление требует пересмотра технического плана либо превращается в новый компенсирующий transport/protocol layer, STOP с конкретным blocker для Миры/Лёвы.
