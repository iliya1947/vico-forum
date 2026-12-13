# №015 / U14 — обратная связь Watch и Bookmark без JavaScript

Назначение: независимая функциональная проверка только №015, без изменения продукта. Вход и сдача: [PR #450](https://github.com/iliya1947/vico-forum/pull/450), ветка `service/review-handoffs`.

**Итог: дефект обратной связи подтверждён локально для обеих форм и обоих направлений.** Обычный POST без JavaScript получает штатный HTTP 503 с типизированным результатом операции, но отрисованная страница не сообщает об ошибке. Успешный контроль меняет видимое состояние, последующий GET читает его заново. Потеря или повреждение сохранённых данных этим результатом не доказаны.

## Ревизия и границы

- Проверенный продуктовый SHA: **`00519eb6b26eee4fe212185142b5db96ca57b0f4`** — pin из служебного входа. Локальный `HEAD` соответствует ему; до проверки и после прогона продуктовый diff отсутствовал.
- Служебный head при входе и перед сдачей: `60537d4eda0727532824746a69ea9a1bc1f138f8`. Это ревизия документов, не подмена продуктового pin.
- `AGENTS.md` прочитан из актуального `main` на `647d7e338e25d1e7757fd45eb6d11011dce808a9`. Применены ограничения: независимый результат на точном SHA, реальные пользовательские действия в доступной локальной фикстуре, отдельно пробелы; без продукта, CI, merge и Stage 6. Прямое назначение №015 определяет объём, несмотря на старую общую очередь README.
- Отчёты, реестры находок и выводы других проверяющих по №015 не использованы. При обязательном чтении служебного `WORKFLOW.md` встретилась краткая передача по другому PR #441; она не относится к этому сценарию и не использована как доказательство.
- Только вымышленные тема, автор и `synthetic-user-015`, адрес `test015@example.invalid`. Настоящие аккаунты, данные, внешние сервисы и среды не использовались. Обходы, уязвимости и проверки доступа не выполнялись.

## Ожидаемый результат и источники

1. Пользователь открывает публично читаемую тему под активным тестовым аккаунтом. На экране есть собственные Watch и Bookmark с подтверждённым текущим состоянием. Он нажимает обычную кнопку отправки без JavaScript.
2. При успехе меняется только выбранное личное состояние; новое чтение возвращает подтверждённое значение. Watch и Bookmark независимы. Продуктовый контракт: [PROJECT.md, Watch и Bookmarks](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/PROJECT.md#подписка-на-темы-watch), разделы на строках 28–69; текущее состояние реализации — `PROJECT_STATE.md:69`.
3. При временной недоступности пользователь должен увидеть понятное сообщение о неподтверждённом изменении и способ перечитать состояние, без утверждения о commit/rollback и без автоматического повтора POST. Основания: требование видимого error-state в [docs/UI_UX_PASS.md:129](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/docs/UI_UX_PASS.md#L129), существующие сообщения `topicWatchVerify`, `topicBookmarkVerify` и их описания в [catalog.ts:1838](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/localization/catalog.ts#L1838). Проверку именно обычного POST без JavaScript прямо задаёт это назначение; отдельного развёрнутого no-JS контракта Watch/Bookmark в `PROJECT.md` нет.
4. Отображение ошибки и сохранение состояния — разные свойства. Ответ 503 сам по себе не доказывает, что запись не была выполнена. При следующем чтении состояние определяется reader, а не предположением из кода ответа.

## Метод и воспроизводимость

Новый локальный прогон выполнен 2026-12-12, 23:48:42–23:48:47 UTC. Chromium `154.0.8037.57`, Playwright, контекст с `javaScriptEnabled: false`, viewport 1440×1000. Нажимались реальные `button[type=submit]` в серверной HTML-странице; POST не подменялся запросом из теста. Зафиксированы навигация, тело запроса, статус ответа, видимый текст, `aria-pressed`, все `[role=alert]`, затем отдельная навигация GET. Внешние браузерные запросы блокировались; попыток было **0**.

Сервер слушал только `127.0.0.1:3015`. Временные файлы находились в `/tmp/vico-015`, не в продуктовом diff. Использованы неизменённые продуктовые `TopicRoute`, его `loader`, `action`, `headers`, `ErrorBoundary`, `TopicView`, оба контрола и canonical English catalog. Диспетчеризация и SSR — `createStaticHandler` → `createStaticRouter` → `StaticRouterProvider` установленного React Router `8.3.1`, `renderToString` React `19.3.0`. Vite загружал исходные модули; клиентская гидратация отсутствовала. CSS — продуктовый `app/styles.css`. Это локальный адаптер маршрута, **не built Worker и не полная production-сборка**. Node окружения `24.19.0` отличается от требуемого проектом `24.21.0`; техническая совместимость всего toolchain здесь не подтверждается.

Заменены только входные зависимости контекста: синтетическая сессия, разрешения для представления, реестр локали, original-content presentation и reader/writer. Не создавалась настоящая Better Auth сессия. Reader отдавал одну вымышленную тему и читал личные флаги из серверного `Map`. Для каждого случая — отдельный topic ID. Оба начальных флага задавались `off` либо `on`.

Writer фикстуры реализовывал ровно две операции:

```ts
setTopicWatch({ topicId, actorId, watching }) {
  if (scenario === "fail") throw new ForumStorageUnavailableError();
  state[topicId].watch = watching;
  return watching;
}
setTopicBookmark({ topicId, actorId, bookmarked }) {
  if (scenario === "fail") throw new ForumStorageUnavailableError();
  state[topicId].bookmark = bookmarked;
  return bookmarked;
}
```

Ошибка задавалась **до записи**, последующие readers оставались работоспособными. Штатные 503 и payload создавал настоящий `topicAction` через `runForumMutation`; HTTP-ошибка не дорисовывалась браузерным перехватом. В локальном адаптере forward-ились status и cache headers маршрута. Такой метод изолирует доставку обратной связи от доступности настоящей БД.

Для повторения: открыть `/en/topics/{watch|bookmark}-{fail|success}-{off|on}` в этой фикстуре, нажать соответствующую кнопку, проверить POST-документ и выполнить новый GET того же URL. Переключение второй функции в этих случаях не выполняется.

## Новые наблюдения — восемь прогонов

В каждой строке после POST получен `Cache-Control: private, no-store`; redirect отсутствовал; следующий GET вернул 200. В ошибочных случаях **весь видимый текст страницы совпал с текстом до клика**, `[role=alert]` — 0, сообщений `…change was not confirmed…` и элемента обновления статуса не появилось. Это наблюдалось и по DOM, и на сохранённом снимке страницы.

| Обычное действие | HTTP POST | Видимая обратная связь сразу после POST | Новый GET | Результат в границах фикстуры |
| --- | --- | --- | --- | --- |
| Watch, off → on, отказ | 503 | `Watch topic` / `Not watching this topic.`; ошибки нет | off | Ошибка скрыта; запись не выполнялась по устройству фикстуры |
| Watch, off → on, успех | 200 | `Stop watching` / `Watching this topic.` | on | Успешный контроль прошёл |
| Unwatch, on → off, отказ | 503 | `Stop watching` / `Watching this topic.`; ошибки нет | on | Ошибка скрыта |
| Unwatch, on → off, успех | 200 | `Watch topic` / `Not watching this topic.` | off | Успешный контроль прошёл |
| Save topic, off → on, отказ | 503 | `Save topic` / `This topic is not saved.`; ошибки нет | off | Ошибка скрыта |
| Save topic, off → on, успех | 200 | `Remove bookmark` / `This topic is saved.` | on | Успешный контроль прошёл |
| Remove bookmark, on → off, отказ | 503 | `Remove bookmark` / `This topic is saved.`; ошибки нет | on | Ошибка скрыта |
| Remove bookmark, on → off, успех | 200 | `Save topic` / `This topic is not saved.` | off | Успешный контроль прошёл |

`aria-pressed` во всех восьми случаях совпал с reader: при отказе сохранил начальный флаг, при успехе изменился. Состояние второго контрола во всех восьми POST-документах и свежих GET осталось начальным. Это проверка проекции синтетических флагов, не доказательство независимости реальных DB side effects.

Пример реально отправленных браузером тел (при выключении значение последнего поля `false`):

```text
intent=setTopicWatch&editorActorId=synthetic-user-015&watching=true
intent=setTopicBookmark&editorActorId=synthetic-user-015&bookmarked=true
```

Из журнала сервера после обычного клика:

```json
{"event":"documentResponse","method":"POST","path":"/en/topics/watch-fail-off","status":503,"actionData":{"topic":{"operation":"topicWatch","error":"unavailable"}},"errors":null}
{"event":"documentResponse","method":"POST","path":"/en/topics/bookmark-fail-off","status":503,"actionData":{"topic":{"operation":"topicBookmark","error":"unavailable"}},"errors":null}
{"event":"documentResponse","method":"POST","path":"/en/topics/watch-success-off","status":200,"actionData":{"topic":{"operation":"topicWatch","ok":true,"topicId":"watch-success-off","actorId":"synthetic-user-015","watching":true}},"errors":null}
{"event":"documentResponse","method":"POST","path":"/en/topics/bookmark-success-off","status":200,"actionData":{"topic":{"operation":"topicBookmark","ok":true,"topicId":"bookmark-success-off","actorId":"synthetic-user-015","bookmarked":true}},"errors":null}
```

Во всех четырёх отказах writer был вызван один раз, выбросил типизированную ошибку до изменения `Map`; затем в том же POST выполнялись `readTopicBookmark` и `readTopicWatch`, и ещё раз они выполнялись при отдельном GET. Нет наблюдаемого автоматического повторного POST.

## Цепочка от клика до чтения и первое расхождение

| Переход | Что установлено | Основание |
| --- | --- | --- |
| Экран → отправка | `fetcher.Form` действительно отрисован как обычная HTML-форма `method=post`, с canonical action `/en/topics/:topicId`, intent, actor expectation и желаемым boolean. Без JS браузер отправляет document POST. | Записанные browser requests; [Watch:60](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/topic-watch-control.tsx#L60), [Bookmark:57](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/topic-bookmark-control.tsx#L57) |
| POST → обработчик | Настоящий `topicAction` получает topic/locale, проходит обычные проверки с заданной синтетической сессией и корректной same-origin формой, выбирает нужную ветку и вызывает writer с ожидаемыми actor/topic/value. | `nativePOST` и `writeWatch`/`writeBookmark` в новом журнале; [actions.server.ts:201](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/actions.server.ts#L201), ветки 268–324. Реальная проверка аккаунта БД не выполнялась |
| Writer → квитанция | `ForumStorageUnavailableError` превращается в `{error:"unavailable"}` с 503, затем оборачивается в `operation:"topicWatch"` или `operation:"topicBookmark"`. Это returned data, не thrown route error. | [mutations.server.ts:157](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/mutations.server.ts#L157), actions:293/322; журнал `actionData` есть, `errors:null` |
| Квитанция → document render | React Router сохраняет payload в route action data, выполняет loader; тот независимо читает флаги. Сервер отвечает 503 с обычной страницей темы. | Реальный static handler и новый журнал чтений; [topic.tsx:171](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/routes/topic.tsx#L171), `TopicRoute` на 340–343 |
| **Action data → видимое сообщение** | **Первое доказанное расхождение:** результат доходит до `TopicView`, но эти operation-marked ошибки не становятся ни общим alert, ни входом собственного контрола. На экране исчезает сам факт неуспешной попытки. | [views.tsx:2421](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/views.tsx#L2421) исключает operations, кроме postEdit; на 3255–3259 контролам переданы только topic/actor/locale/state. DOM после 503 подтверждает отсутствие сообщения |
| Следующее чтение | Отдельный GET не содержит action data и показывает значение reader. В success-фикстуре новое значение сохранено в памяти процесса, в fail-фикстуре осталось исходное. | Восемь новых GET и server read logs; это не проверка дискового/DB хранения |

Причина: у интерфейса есть обработка ошибки в клиентском fetcher-пути, но нет соответствующего серверного пути отображения document action. `TopicWatchControl` и `TopicBookmarkControl` начинают SSR с `error=null` / `failed=false`. Ошибка выставляется только в `useEffect`, который требует `submitted.current` из клиентского `onSubmit` и `fetcher.data`; без JavaScript ни один из этих переходов не происходит. Общий обработчик `TopicView` намеренно не берёт специализированные operations, а отдельной передачи action result этим контролам нет. Поэтому статус 503 технически сохранён, но пользователю не объяснён.

В типах `TopicRoute.useActionData` и `TopicViewActionData` также отсутствуют `TopicWatchActionResult` и `TopicBookmarkActionResult`. Это след пропущенного document-пути; **одного расширения TypeScript union недостаточно** — оно не отрисует сообщение.

Альтернативы проверены: форма отправилась; intent/value корректны; writer достигнут; error payload не потерян в обработчике; 503 не превратился в 200; неизвестная ошибка или route ErrorBoundary не сработали; после POST были новые reads; общая видимая ошибка не оказалась просто вне блока кнопки — её нет на всей странице. JS-enabled поведение этим no-JS прогоном не подтверждено.

## Решение причины и критерий приёмки

Предлагается полноценный путь server action result → представление нужной операции:

1. Включить типизированные Watch/Bookmark результаты в route/view action-data contract. Передавать подходящий результат в соответствующий control и синхронно отрисовывать уведомление при SSR. Привязывать результат к текущему actor/topic; при необходимости добавить эти идентификаторы в серверный error envelope. Не считать любой `actionData.error` ошибкой всех контролов.
2. Использовать одно представление результата для fetcher и document POST. Сообщение должно говорить о неподтверждённом изменении выбранной настройки, без формулировки про несохранённый текст редактора и без обещания rollback. Loader остаётся источником подтверждённого текущего флага; ошибка попытки и результат чтения могут отображаться одновременно.
3. Дать рабочий без JS способ перечитать состояние обычным GET: ссылка/GET-форма на тему. Существующий `type="button" onClick={refresh}` сам по себе такого пути не даёт. Повтор записи — только явным действием после чтения; не добавлять автоматический retry POST.
4. Не убирать `operation`, не перенаправлять эту ошибку в reply/editor alert, не маскировать её успешным кодом, не требовать JS для объяснения уже обработанного сервером POST. Схема БД и смысл Watch/Bookmark для этого исправления не требуют изменения.

Критерий: в тех же четырёх отказах no-JS POST-документ сохраняет 503/no-store, содержит локализованную ошибку только нужной операции и работающий GET для проверки состояния. Успешные включение/выключение и новое чтение продолжают показывать подтверждённое значение, без повторного POST и без изменений второго контрола.

## Соседние проверки для будущего исправления

- Повторить все восемь случаев, включая on → off; добавить EN/RU/HE и доступное текстовое сообщение. Сейчас runtime выполнен только в EN, desktop Chromium.
- Включить JS и проверить тот же результат через fetcher, pending, свежую revalidation, отсутствие двух одинаковых alert и автоматического POST retry. До/после гидратации смысл уведомления должен совпадать.
- Разделить отказ до записи и потерю подтверждения после успешной записи; в последнем случае новый GET может показать изменившийся флаг. Отдельно проверить недоступность reader: «статус неизвестен» не должен становиться «выключено».
- Проверить обычное восстановление соединения, явный GET и последующую новую попытку, смену темы/аккаунта: прошлое сообщение не относится к новому контексту. Старые canonical topic URLs и исходные имена полей должны продолжить работать.
- Не приписывать ошибку Watch форме Bookmark/Reply, не нарушить независимость Watch/Bookmark/read-state/уведомлений. DB, notification fanout и bookmarks list требуют отдельных проверок с настоящим локальным PostgreSQL.
- При изменении общего механизма отдельно проверить похожие fetcher-контролы Mute/Block, topic title и удаление из списка Bookmarks. По коду у них есть соседние клиентские пути; в рамках №015 их runtime не проверялся и новый подтверждённый дефект им не присваивается.

## Что не доказано и следующий шаг

Подтверждено: дефект доставки обратной связи в no-JS document path на pin, успешный контроль и повторное чтение синтетического состояния. Подтверждены четыре отказа и четыре успеха; сам дефект остаётся открытым, продукт не исправлялся.

Не проверены настоящие PostgreSQL/Drizzle транзакции, commit/rollback, потеря ACK, перезапуск сервера, долговременное хранение и перенос между устройствами; настоящий Better Auth/Cloudflare Worker, все permissions и lifecycle; bookmark-list reader, уведомления, read markers; другие браузеры, мобильный viewport, RU/HE и JS-enabled путь. Внешняя инфраструктура и Stage 6 намеренно исключены. Эти пункты не объявлены PASS. Локальный результат не означает готовность production или общий PASS U14.

Временные исходники и сырые данные: `/tmp/vico-015/main.mjs`, `fixture.tsx`, `browser.mjs`, `results.json`, `events.jsonl`, восемь HTML и PNG. Они не являются устойчивой ссылкой на сдачу; существенные запросы, ответы, результаты и границы сохранены выше в этом единственном отчёте. SHA-256: `fixture.tsx` — `3978bfed8093f9546e7e4c362c1a6021378365a379577f7fdb936185610cd8c8`, `browser.mjs` — `9606ae2e378221b7b6602492bedf273cbe379c90699f2f9d16240ca243e915f8`, `results.json` — `68bee3957ea1d85425d232c6b5025e673aa2659478a38e2fd09e2af8a173aae3`, `events.jsonl` — `03097098dfc757992fef635ec12fe45ea0a24468d9e4eea8b3ea235fd791c96e`.

Следующий шаг координатора: принять этот ограниченный результат №015 и отдельно назначить исправление серверного отображения ошибок с указанной матрицей регрессии. В этом назначении продуктовые правки, CI и merge не выполнялись.
