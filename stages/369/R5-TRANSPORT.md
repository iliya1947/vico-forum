Этот файл хранит начало R5 и актуальные границы проверки транспортного слоя preview.

# R5 — COMPLETE / HOLD по трём source-contract findings

R4 завершён с HOLD; исправления пока не назначаются. Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Проверять local HTTP/fetch/XHR и StaticHandler целиком, включая native/unknown resource boundaries, request normalization/origin/method/body, preserved status/headers/data, redirect, abort/response lifecycle, unsupported/late behavior. Продолжить с полной точной переписи handlers, callers и тестов, не засчитывать старые R5 результаты и не выполнять CI. Для выявленных проблем только defensive diagnosis без эксплуатирующих входов или воспроизведений.

## Exact source corpus, первый проход

Локальный read-only Git object сверён на полный SHA. В `app` + `workers`, без test/spec, найдены 43 текстовых сигнала прямого fetch/XHR/sendBeacon/captured transport (включая diagnostics и infrastructure). Это не автоматический verdict; сгруппировать lexical hit с его реальным consumer и handler. All producer paths:

| Исходник | Строки |
|---|---|
| `app/auth/account-security-view.tsx` | 37 |
| `app/auth/auth-client.ts` | 4,19,53 |
| `app/auth/credential-recovery-client.ts` | 13 |
| `app/complaints/queue-view.tsx` | 56 |
| `app/forum/editor-attachments.tsx` | 151,154,216,235 |
| `app/forum/markdown-editor.tsx` | 466 |
| `app/forum/online-presence-heartbeat.tsx` | 18 |
| `app/profile/lifecycle-control.tsx` | 58 |
| `app/ui-preview/p0/resource-transport.ts` | 98 |
| `app/ui-preview/p0/xhr-transport.ts` | 6,23,78,148,150,178,181,188,189 |
| `app/ui-preview/p1/main.ts` | 112,121,144,177,229,242,254,265,275,285,311,319,332,351,354 |
| `app/ui-preview/p3/resource-download.ts` | 4,23 |
| `app/ui-preview/p3/runtime.ts` | 51,141 |
| `workers/app.ts` | 218 |

- Auth account/settings uses original POST with actor/session, no-store/referrer and error redirect (`app/auth/account-security-view.tsx:37–45`), signup and verification share real local resource (`auth-client.ts:4,17–29,49–63`), recovery uses its own scope/session (`credential-recovery-client.ts:9–22`). Better Auth SDK instantiated at module evaluation, so bootstrap installation ordering is meaningful; no actual Google provider run.
- Mentions uses fixed locale-relative real resource and AbortSignal in `forum/markdown-editor.tsx:462–476`; no false candidate list on missing/error/abort. Complaint activity/presence/Owner and editor attachment callers reviewed in separate scopes.
- P1 diagnostic paths are not the final public runtime; Worker app factory remains the production caller in its own mode. The maintained reference to a production fetch is not an executed browser capability by itself.

### R5-F01 — нативная делегация шире подтверждённой границы статических ресурсов

Source contract finding. Exact `p0/resource-transport.ts:113–128,182–210,228–248,282–285`: dispatch protects concrete generated API routes and denies cross-origin at initiation, but native asset acceptance is based on unmatched file-shaped same-origin GET/HEAD. That accepts more than a verified artifact/static-resource class; direct native delegation uses fetch redirect mode untouched, so final redirect destination is not gated by the preview's local redirects/origin checks. An app-looking fallback could be misclassified, and the code does not establish a closed native egress boundary. This is a source boundary observation, not evidence an actual Pages host redirected to an external destination or an instruction to reproduce it. Та же исходная классификация передаётся native XHR (`xhr-transport.ts:77–105`). Критерий: реально ограничить native delegation множеством ожидаемых static resources и не позволять её redirects обходить запрет внешних вызовов. Policy не должна превращать unknown virtual/local request в успех. Текущие тесты внешнего отказа покрывают in-process redirect branch, не потенциальный native follow.

### R5-F02 — отменённая XHR-операция может перезаписать responseText после abort

Source contract finding. `p0/xhr-transport.ts:150–167` проверяет active/signal перед публикацией заголовков, но сначала присваивает результат асинхронного чтения body в общее поле responseText и **после** этого проверяет позднюю отмену. Если отмена происходит после headers и во время чтения body, поздний результат способен менять состояние отменённой операции и при повторном `open` того же объекта — уже состояние нового запроса. `abort:170–174` не обнуляет уже заполненные response поля; [WHATWG XHR abort/error steps](https://xhr.spec.whatwg.org/#the-abort()-method) заменяют response сетевой ошибкой и очищают статус. Fetch wrapper заканчивает отправлять abort после получения Response (`resource-transport.ts:267–292`), значит на прекращение body read полагаться нельзя. Наблюдение по исходникам; текущий editor создаёт свежий XHR на попытку и не читает статус/body в onabort, поэтому текущая пользовательская регрессия не воспроизводилась и не доказана. Критерий: связать headers/body с идентичностью операции, проверять перед каждой публикацией состояния, отменить downstream чтение где применимо, сбросить response на abort и по-прежнему дать один terminal event. Нынешний test aborts before headers, не покрывает late-body phase.

### R5-F03 — typed bodyless contract подтверждён только helper-тестом, не реальным StaticHandler

Source contract finding (без найденного текущего route outage). PLAN §8.2 требует сохранять actual typed result status/headers и bodyless responses. `resourceResponse:27–42` поддерживает прямое synthetic `data/init` 204/205/304; тест L713–725 вызывает helper напрямую. Реальный [pinned React Router 8.3.1 queryRoute](https://raw.githubusercontent.com/remix-run/react-router/react-router@8.3.1/packages/react-router/lib/router/router.ts) преобразует branded returned или thrown typed results в JSON Response до точки нормализации preview. [Fetch Standard — initialize a response](https://fetch.spec.whatwg.org/#initialize-a-response) не допускает body для 204/205/304, поэтому этот current declared generic contract не доказан и не соответствует source sequence. В 86 route modules найденные текущие 204 в presence и complaint activity — нативные пустые Response, их не считать дефектом. Критерий: проверить требуемую семантику при прохождении настоящего StaticHandler, а не обходящего его helper; если форма исключается официальным route contract, явно ограничить проверяемый тип вместо обещания общего случая. Exact runtime test не запускался.

### Source границы без дополнительных подтверждённых дефектов

- `resource-transport:130–166` использует настоящие generated resource handlers с новым provider, сохраняет собственные status/headers нативного Response, локально превращает ordinary data в response, типизированные ошибки отличает от неожиданных (не success), HEAD removes body. P0 diagnostic bounded fetch не выдаётся за canonical P3.
- Local redirect policy follows same-origin, caps hops, retains redirect status/method except documented POST-to-GET/303 behavior. Manual локальный response readable by intended provider; это не полная браузерная Fetch parity. Восстановление Request для redirect не перенесло все browser-only fetch options, но подтвердившийся current consumer failure не выявлен. Native delegation flaw отдельный F01.
- XHR facade intentionally async/text-only, real blob mode is via native download port; captured production editor uploads send File + exact operation context through real attachment HTTP, status 201 meaningful, typed refusal/410/error outcomes preserved. Текущие abort/source tests проверяют delayed admission and pre-header cancellation; post-admission side-effect rollback и terminal body phases отдельно не доказаны.

См. закрытие всей матрицы и остатки runtime в [R5-RESULT](R5-RESULT.md). R6 начат, ни один CI/acceptance не запускался.
