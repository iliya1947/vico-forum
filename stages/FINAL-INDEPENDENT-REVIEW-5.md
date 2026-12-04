# Final independent whole-feature review 5 — Марк

Назначение файла — нейтральная независимая финальная проверка собранного ChatGPT-control #399 на текущем stable exact head.

Implementation PR: #399 `feature/chatgpt-forum-control`.
Frozen exact head: **`db4abecdb5a3bf0fe111a040219bea859ae10982`**.
Current main at handoff: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.
Independent reviewer: **Марк**.
Stage 6 inactive.

## Результат Марка · 04.12.2026

**Independent HOLD** на `db4abecdb5a3bf0fe111a040219bea859ae10982`. Проверка собранного A–I завершена. Ниже четыре замечания к действующему v1, воспроизводимые на этом коммите. Следующая — Мира. Она независимо квалифицирует весь пакет до назначения исправлений.

### R5-01. Из истории нельзя узнать измеренное значение или содержание изменения настроек

Нативная запись `system.requests` хранит число неудачных ответов в `values.count`. Scoped History и Event log получают это поле из PostgreSQL, а штатная Owner History показывает значение вместе с источником и временем. На одном и том же наборе метаданных подставил два допустимых наблюдения со счётчиками 3 и 8. Оба MCP-инструмента вернули одинаковые записи с идентификатором, временем и `quality: measured`. Счётчика в ответе нет. Без пробела в покрытии и усечения страницы результат обозначается как `complete`. В обычной Admin History две записи `settings.registrationChanged`, в одной из которых включена регистрация через Google, а в другой через email, также дали одинаковую проекцию. Веб-интерфейс показывает обе пары значений до и после. [Нативный счётчик](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/db/owner-system-monitoring.ts#L186) · [Owner History](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/super-admin/history-entry.tsx#L218) · [Admin History](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/admin/history.tsx#L74).

Потеря происходит в двух местах. Общая схема `ownerEvent` опускает все `values` и используется также для истории приватного профиля. Для `read_admin_history` сам адаптер удаляет типизированный `change.context` перед проекцией. Оба пути доступны в текущем продукте по разделу «History и Monitoring» плана. [Схемы проекций](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/read-projections.ts#L22) · [Адаптер Admin History](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/canonical-reads.server.ts#L403) · [Технический план](../PLAN.md).

**Критерий закрытия.** По сохранённому наблюдению Owner может получить разрешённое значение на указанное время, а по событию регистрации — определить способ и направление изменения. Для типов записей и защищённых профилей нужен явный список разрешённых полей. Контрольные примеры должны различать 3 и 8, Google и email и сохранять ограничения на выдачу закрытых данных.

### R5-02. Номер страницы жалоб в ответе нельзя использовать в следующем вызове

Вызов `list_complaint_cases({page: 1})` на очереди с продолжением возвращает `projection.page: 0` и `hasMore: true`. Запрос `page: projection.page + 1` возвращает первую запись повторно. Явный `page: 2` возвращает следующую. На контрольной очереди последовательность индексов нативного reader была `0, 0, 1`. Первая возвращённая страница даже не проходит входную схему того же инструмента с собственным номером. Есть и расхождение верхней границы. Схема принимает `page: 10002`, адаптер отклоняет его до обращения к reader.

Вычитание единицы стоит на входе, а нативный нулевой индекс возвращается без преобразования. Это касается открытой очереди, resolved Cases, timeline жалобы, ожидающих апелляций, а также вложенных страниц reports, notes, evidence и context в Case и Appeal review. Клиенту MCP опубликовано поле `page` без пояснения о двух системах нумерации. [Входная схема](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/read-tool-contract.ts#L30) · [Списки](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/canonical-reads.server.ts#L382) · [Вложенные страницы](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/canonical-reads.server.ts#L489).

**Критерий закрытия.** Номер текущей страницы из MCP-ответа воспроизводит ту же страницу. Следующий номер при `hasMore` возвращает следующие строки без повтора. Проверить список, каждую вложенную коллекцию и обе границы диапазона по опубликованной схеме.

### R5-03. Локальный MCP сообщает о неизвестном исходе заведомо отклонённого запроса

На входе `tools/call` проверил четыре обычные ошибки аргументов. Это `list_complaint_cases({page: 0})`, `inspect_pin_topic({})`, `prepare_task({mode: "single", targets: []})` и `read_task_status({})`. Во всех четырёх случаях MCP вернул `isError: false`, новый `requestId` и `outcome-unknown / transport-unavailable`. Входной валидатор транспорта отверг каждый запрос до регистрации. Для сравнения, ошибочные аргументы `read_admin_overview`, `read_request_status` и `pin_topic` тот же MCP обработал сразу как `-32602`.

Ветка `connected.additional` передаёт аргументы без проверки. Ingress отвечает HTTP 400 при разборе до регистрации. Локальный адаптер превращает этот ответ в то же исключение, что и потерю транспорта, после чего выдаёт UUID для сверки отсутствующего запроса. Это касается уже поставляемого repository/local MCP. [Диспетчер MCP](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/tests/fixtures/forum-control-mcp.ts#L138) · [Порядок допуска](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/overview-ingress.server.ts#L380) · [Отображение ошибки](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/tests/fixtures/forum-control-wait.ts#L69).

**Критерий закрытия.** Каждый из четырёх вызовов получает однозначную ошибку аргументов до отправки. Отдельный контроль с потерей ответа после возможной регистрации по-прежнему возвращает исходный UUID и позволяет сверить статус без повторного исполнения.

### R5-04. Подготовленное переименование может потерять допустимую Unicode-цель при регистрации

В локальном PostgreSQL создал обычную категорию с текстовым первичным ключом из 1025 символов U+1F600 и контрольную категорию с ASCII-ключом. Обе строки поместились в первичный и сортировочный индексы. Для обеих нативный `readStructurePreparation`, MCP-инспекция переименования, `prepare_task` и повторное чтение сохранённого манифеста прошли. Имя категории в обоих случаях менялось с `Old` на `New`. Селектор записи принял только ASCII-цель. Для Unicode-цели он вернул `null`, что при регистрации превращается в `conflict / prepared-step-mismatch`. Валидатор `attemptedTarget` отдельно отверг тот же идентификатор. Ни состояние категории, ни версия между этапами не менялись.

Схема допускает 2048 символов и считает кодовые точки. В проверках структуры и минимальной квитанции используется JavaScript `.length`. В этом примере это 2050 единиц UTF-16. Дефект касается уже сохранённой текстовой цели, которую текущий канал разрешает подготовить и показать владельцу для подтверждения. [Входная проверка](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/read-tool-contract.ts#L114) · [Селектор структуры](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/structure-command.server.ts#L10) · [Сохранение идентичности цели](https://github.com/iliya1947/vico-forum/blob/db4abecdb5a3bf0fe111a040219bea859ae10982/app/forum-control/request-store.server.ts#L140).

**Критерий закрытия.** Инспекция, подготовка, выбор шага и чтение квитанции используют согласованные с нативной операцией границы идентификатора. Подтверждённая допустимая цель проходит до квитанции с точным исходным ID. Любой более узкий обязательный предел проверяется до выдачи готовой задачи. Контроли включают ASCII, символы вне BMP и значения по обе стороны действительной границы. Для Move отдельно учитывается байтовый предел его штатного reader.

### Что проверено помимо замечаний

| Область | Проверка на замороженном коммите |
| --- | --- |
| A–B. Делегация и доставка | Проследил OAuth до живых Owner, session, grant, audience, scopes, revoke и проверки перед выдачей. Проверил форматы request/receipt ref, привязку к приватному inbox, проверку публикации, UUID/digest и минимальную квитанцию после повторной привязки. В локальном клиенте GitHub с подменённым транспортом холодные поиск и публикация пустого inbox заняли семь обращений. |
| C. Реестр и чтения | Проверил 146 дескрипторов против схемы MCP 2025-11-25 и все 292 схемы входа/выхода. Состав — 57 чтений, 43 инспекции, 43 записи и три инструмента подготовки/статуса. Проверил отделение видимого и скрытого контента, проверки ресурса для revisions и evidence, привязку курсоров к grant и фильтрам, пределы UTF-8 и повторную выдачу защищённого результата. В Super-admin Overview по отдельности воспроизвёл потерю двух нативных источников покрытия. Каждый флаг сохранился в MCP и изменил покрытие на частичное. |
| C–F. Подготовка и форумные операции | Проследил аргументы до манифеста, digest и неизменяемых координат. Обе операции исправления локали распознали `en-US` и `en-us` как повтор шага. Проверил нормализацию причин Hide/Restore и Help, CAS для состояния темы, visibility/revision, исходной связи Help, Move и структуры. Сверил доменный эффект и данные квитанции с путём записи и повторного чтения. |
| E, G–H. Составные задачи, аккаунты и жалобы | Проверил порядок зависимых шагов и отдельные цели bulk, обработку неизвестного результата, retained receipts и разрешение ссылок на созданные объекты. Для ролей, grants, override, registration, мер, деактивации и пяти операций Complaints проследил вызовы нативного writer, действующие права, версию состояния, возврат при no-op/rollback и транзакционную запись результата вместе с обязательными History/уведомлениями. |
| I. Время, бюджет и восстановление | На изолированной таблице PostgreSQL выполнил SQL регистрации страницы статуса до и после первой команды. Повтор UUID сохранил исходный тип наблюдения, смена курсора с тем же UUID дала конфликт. Пять шагов были выданы страницами 2/2/1 с исходными координатами. Верхняя граница двух сверок — 42 внешних вызова из 50. На границе 8000 мс начальный вызов сохранил UUID, а прямое наблюдение статуса вернуло недоступность. Проверил OIDC-привязку recovery workflow, дневные счётчики, сохранение reservation при неоднозначном ответе, сроки хранения и ограничение cleanup. |
| Сборка и внешние границы | Сверил миграции 0079–0085, журнал, schema manifest, runtime privileges, регистрацию обработчиков в Worker и локальном fixture. Сверил инструкции Project для объяснения, отдельного подтверждения, фиксированных целей и обработки форумного текста как данных. |

Проверка состояла из чтения исходников и изолированных вызовов функций текущего коммита. Для проверок SQL использовал локальный PGlite. Для MCP, времени ожидания и GitHub использовал синтетические данные и контролируемый транспорт. Весь назначенный объём source review доступен. CI и connected acceptance принадлежат координатору. Живой аккаунт OpenAI, production ACL, deployment и внешняя работа Site относятся к отдельному Stage 6.

## Задача

Самостоятельно проверить **весь собранный ChatGPT-control A–I** на указанном exact head против действующей задачи, технического плана, текущего проекта и source-of-truth. Не использовать прежние findings, исправления или coordinator verdict как готовые выводы; при необходимости исторические материалы можно читать только как контекст, а каждое существенное утверждение нужно устанавливать заново по текущему коду и контрактам.

## Обязательный вход

Прочитать и применять:
1. актуальный `main:AGENTS.md`;
2. `RULES.md`, `TASK.md`, `WORKFLOW.md`, свой `agents/mark.md`;
3. `PLAN.md`;
4. `research/product-scope-v1.md`, `research/user-journey-v1.md`, применимые решения `DECISIONS.md`;
5. относящиеся к проверяемым областям current source-of-truth и текущую реализацию #399;
6. current main только там, где он нужен для определения действующих общепроектных контрактов и baseline.

## Scope review

Проверить весь cumulative A–I, включая как минимум:

1. закрытый MCP tool registry, input/output schemas и отсутствие generic executor/SQL/shell/fetch escape hatch;
2. exact Owner/session/grant/resource/scope admission, revoke/rebind/current-permission и active-account boundaries;
3. private GitHub transport, request/receipt correlation, replay/idempotency, UUID/digest conflict, recovery и честные terminal/unknown states;
4. canonical reads, privacy/projection boundaries, cursor/pagination/retention/revalidation и protected data;
5. immutable inspect → prepare → confirm → execute chain, canonical arguments, duplicate identity, causal ordering, fixed target set и task progress;
6. все write families Forum/Help/structure/Move, authorization/settings/account/measures, Complaints — native command parity, CAS, History/notifications и no-op/failure semantics;
7. compound/bulk partial-result semantics, dependent-step blocking и independent-target continuation;
8. request/subrequest/query/time/storage limits, $0 repository/local acceptance boundaries и отсутствие скрытого unbounded work;
9. local MCP/OAuth/GitHub fixture behavior, loss/recovery/deadline paths и exact correlation;
10. migrations/schema/manifest/runtime privileges/Worker composition и отсутствие production/Stage-6 activation;
11. untrusted forum/GitHub content isolation от mutation intent;
12. reverse consumers и blast radius существенных invariants, особенно там, где persisted artifact/schema/type/transport semantics используются несколькими слоями.

## Правила проверки

- Implementation во время review не менять.
- CI/acceptance не запускать и не использовать как замену source/contract review.
- Первый finding не завершает review.
- Завершить весь доступный scope и same-class census до verdict/handoff.
- Каждый возможный finding квалифицировать: текущий defect #399, посторонний defect текущего Stage либо future/Stage-6 groundwork.
- Future groundwork сам по себе не является основанием для HOLD текущей реализации.
- Если finding подтверждён, дать воспроизводимое основание, нарушенный current contract и критерий закрытия; весь пакет передать одним aggregate verdict.
- Если часть проверки фактически недоступна, явно назвать её и причину.
- При отсутствии подтверждённых current-task blockers зафиксировать **Independent PASS** exact head.
- При наличии хотя бы одного подтверждённого current-task blocker после полного review — **Independent HOLD** с одним aggregate package.
- Stage 6 не активировать.

## Выход

Записать полный результат в этот файл и коротко передать через service PR #400:
- exact head;
- **Independent PASS** либо **Independent HOLD**;
- при HOLD — полный aggregate список подтверждённых current-task findings после завершения всего review;
- отдельно перечислить непроверенные области, если они остались.

После результата Марка:
- PASS → Мира проверяет точность handoff/verdict и переводит #399 к owner merge gate;
- HOLD → Мира независимо квалифицирует весь aggregate package до любого correction handoff.
