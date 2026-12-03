# Final correction coordinator review — Part 1 R1 recheck

Проверен final implementation PR #373 exact:

`8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`

Parent correction head: `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`.

Scope: повторная source-level проверка всех 11 обязательных Part 1 correction items и blast radius FC-R1-F01/F02. Part 2 whole-feature review и GitHub CI/acceptance в этот pass не входят.

## Handoff integrity

- #373 остаётся open/draft на exact `8fa09e20…`.
- R1 correction — один commit поверх `1c0d8dd1…`, 1 ahead / 0 behind.
- Изменения R1 ограничены generic route adapter/server pipeline/root export guard и относящимися P0/P1/P3 call sites/tests.
- PLAN не менялся.

## Итог

**HOLD — 1 current-task defect.**

FC-R1-F02 закрыт. Исходная проблема FC-R1-F01 с смешиванием server middleware в client/Data Router pipeline также закрыта на уровне разделения middleware: screen routes несут только `clientMiddleware`, а original server `middleware` выполняется через отдельный public `createStaticHandler.query` pipeline.

Однако новый server-delegation path оставляет ещё одно нарушение того же обязательного Framework contract.

### FC-R1-F03 — serverLoader/serverAction возвращают client handler неправильную форму результата

Текущий `createPreviewScreenAdapter.delegate()` возвращает в `previewLoader/previewAction` сырой `DataStrategyResult.result` из server handler pipeline.

Если original server loader/action возвращает `data(payload, {status, headers})`, client `serverLoader()/serverAction()` получает `DataWithResponseInit` wrapper. Новый regression в `route-adapter.test.ts` прямо закрепляет эту форму, ожидая от `serverAction()` объект `{data, init}`.

Это не соответствует React Router Framework 8.3.1:

- в public route-module type contract `ClientLoaderFunctionArgs.serverLoader` и `ClientActionFunctionArgs.serverAction` возвращают `Promise<SerializeFrom<T>>`;
- Framework Single Fetch после server round-trip вызывает `unwrapSingleFetchResult(...)`, который для успешного route result возвращает именно `routeResult.data`, а error/redirect выбрасывает;
- для action HTTP status переносится отдельно: `singleFetchActionStrategy` получает server response status и при необходимости применяет его к **итоговому результату clientAction**, а не заставляет clientAction разбирать transport wrapper.

Следствие: preview сейчас меняет значение, которое original client handler видит от `serverLoader/serverAction`. Текущий product `topic.clientAction` случайно терпит обе формы, потому что вручную проверяет `"data" in result`, но generic adapter contract не может зависеть от такой компенсации. Client handler, который преобразует server result, также может потерять исходный action status.

Это current-task defect PLAN §6.2: original client handler и его server delegation входят в обязательный generic adapter contract; wrapper не должен менять payload/return value/thrown redirect/status.

**Критерий исправления:** локальная server delegation должна предоставлять original clientLoader/clientAction ту же успешную data-форму, error/redirect semantics и action-status semantics, которые даёт Framework 8.3.1. Regression должен проверять не transport wrapper внутри client handler, а Framework-visible payload; отдельно проверить clientAction, который преобразует server result, при non-200 server action status.

## Остальные Part 1 items

Source-level PASS на этом exact head:

1. Backend duplication — shared validation + representative outcomes, без прежнего receipt/fanout/replay backend.
2. Route entry arguments — virtual hosted URL, params, pattern и shared context проходят новый server/client path согласованно.
3. Client/server middleware separation — исходная FC-R1-F01 часть исправлена; остаётся только FC-R1-F03 result boundary выше.
4. BFCache — persisted pagehide сохраняет runtime.
5. Markdown Pages links — authored internal screen links используют Pages/address boundary.
6. Hash/scroll — Data Router restoration и anchor/history boundary сохранены.
7. Locale controller — active registry locales + query/hash preservation.
8. Strict bootstrap — исходный query валидируется до normalization, failure видим.
9. Root Layout anti-drift — **FC-R1-F02 закрыт:** root assertion теперь обязателен даже при полном удалении/unexport Layout; regressions присутствуют.
10. Pages publication concurrency — serialized non-cancelling deploy + current-main SHA guard не затронуты R1.
11. P3 timing — committed router/revalidation synchronization не удалена; R1 меняет adapter wiring, но не возвращает прежние default-wait mutation assertions.

Execution PASS для нового head не заявляется: tests/build/CI/acceptance ещё не запускались по правилам gate.

## Blast radius

Проверены новые screen/resource adapter call sites P0/P1/P3, P3 request lifecycle, direct grouped server handlers, delegated client handlers, redirect/short-circuit/error paths и root export guard. Дополнительных current-task source findings в доступном Part 1 scope не выявлено.

## Следующий gate

Part 1 остаётся HOLD. Part 2 whole-feature review и GitHub CI/acceptance не начинаются.

Следующая отдельная подзадача — передать Лене **один** correction finding FC-R1-F03. После её нового stable exact head Мира снова проверяет весь Part 1 scope и blast radius.
