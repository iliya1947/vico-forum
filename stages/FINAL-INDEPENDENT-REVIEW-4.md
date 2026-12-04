# Final independent whole-feature review 4 — Марк

Назначение файла — нейтральная независимая финальная проверка ChatGPT-control #399 после coordinator PASS.

Implementation PR: #399 `feature/chatgpt-forum-control`.
Frozen exact head: **`293c6f6075c6db0266fb5e55f6d070b514e532ce`**.
Current main at handoff: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.
Independent reviewer: **Марк**.
Stage 6 inactive.

## Результат Марка · 04.12.2026

**Independent HOLD на `293c6f6075c6db0266fb5e55f6d070b514e532ce`.** Проверка собранной функции A–I завершена. Четыре воспроизводимых расхождения относятся к действующему контракту. Следующая — Мира. Ей передан весь пакет R4-01–R4-04 для проверки и назначения исправлений.

### R4-01. Подготовка принимает один доменный шаг дважды

Для одной темы две инспекции `correct_topic_title_locale` приняли `en-US` и `en-us`. Нативная команда в обоих случаях применяет `en-US`. Однако `prepare_task` вернул `prepared` с двумя шагами и обоими исходными написаниями. Для двух инспекций с точной копией строки тот же вызов вернул `duplicate-task-step`. Это же различие воспроизведено для локали поста. Для четырёх операций hide/restore и для Help со статусом `outdated` достаточно добавить пробелы по краям одной и той же причины. В этих пяти случаях подготовка тоже приняла пару шагов.

Инспекция проверяет параметры нативным валидатором, затем сохраняет исходные аргументы. По ним подготовка вычисляет идентичность шага и строит описание для подтверждения. При исполнении обработчик снова нормализует параметры, уже с использованием результата. Владелец получает на подтверждение два шага с одним доменным смыслом. [Контракт канонической задачи](../PLAN.md#L37) · [Сохранение инспекции и проверка дублей][preflight] · [Применение нативных параметров][write]

**Критерий закрытия.** Инспекция, манифест, проверка дубликатов и применение используют одинаковые канонические параметры. Для каждой из семи операций эквивалентная пара получает `duplicate-task-step`. У одиночного шага отображаемое значение совпадает с применяемым. Действительно разные значения различимы. Проверка охватывает и уже сохранённые инспекции в пределах их срока жизни.

### R4-02. У запроса страницы исполнения теряется собственный requestId

Когда у задачи уже есть строка команды, `read_task_status` возвращает страницу до регистрации запроса чтения. В локальной проверке диспетчера один UUID чтения с двумя разными собственными задачами последовательно дал HTTP 200 и страницу каждой задачи. Обращений к регистрации было ноль. Отдельный запрос статуса по этому UUID дал HTTP 404. До появления первой команды тот же инструмент проходит обычную регистрацию с проверкой digest.

Если первый ответ потерян, MCP возвращает владельцу UUID наблюдения и `outcome-unknown`. Для этой ветки выданный UUID нельзя сверить через `read_request_status`. Владелец может заново запросить страницу по известному `taskId`. Замечание касается корреляции чтения и конфликта digest. [Правило повторного UUID](../PLAN.md#L52) · [Выбор ветки и регистрация][ingress] · [Проверка digest][register] · [Ответ при потере первого сообщения][loss]

**Критерий закрытия.** Для страницы до и после первого шага повтор с тем же UUID и теми же аргументами относится к исходному наблюдению. Изменение задачи или курсора с прежним UUID даёт `request-id-conflict`. При потере ответа отдельный status узнаёт выданный UUID и сообщает допустимое состояние с повторной проверкой доступа. Чтение статуса не отправляет команду повторно.

### R4-03. MCP может ждать дольше своего восьмисекундного бюджета

Локальный MCP-адаптер выставляет deadline до первого запроса, но проверяет часы только между ожиданиями. Первоначальная доставка, уже начатый опрос, recovery и повтор доставки могут вернуть управление после deadline. В обычной начальной доставке с пустой первой страницей поиск и публикация через реальный клиент GitHub сделали семь последовательных вызовов к локальному ответчику. При модельной задержке 1,5 секунды каждый укладывается в свой пятисекундный тайм-аут, а их сумма составляет 10,5 секунды. С такими логическими часами реальный метод `call` вернул первый `pending` через 10,5 секунды, опросов было ноль. Это расчёт с управляемым временем, а не измерение задержки GitHub.

**Критерий закрытия.** Общий предел ожидания распространяется на весь вызов, включая первую доставку и последующее ожидание. После истечения бюджета вызывающая сторона получает исходный UUID и последнее доказанное состояние. Подтвердить медленную первую доставку и начатый перед дедлайном опрос, включая случай, когда регистрация уже могла состояться. [Контракт ожидания](../PLAN.md#L24) · [Часы и ожидания адаптера][wait] · [Поиск и публикация][github] · [Последовательность в ingress][deliver]

### R4-04. Super-admin Overview скрывает два признака неполного покрытия

Нативный reader независимо считывает последние события и покрытие сохранённых измерений. При недоступности источника он выставляет соответственно `recentUnavailable` или `sampleCoverageUnavailable`. Источники этих двух групп не входят в статусы областей. В MCP первый флаг попадает под фильтр всех ключей с `recent`, а второй вообще не передаётся в проекцию. При прочих равных переключение каждого из флагов дало полностью одинаковый результат вызова `read_super_admin_overview`. У контрольного снимка с измеренными областями и без обрезания фигур во всех трёх случаях получилось `partial: false`. Даже если другой источник уже сделал результат частичным, из него нельзя установить, какое покрытие здесь потеряно.

**Критерий закрытия.** Для каждого из двух отказов результат сообщает, какой источник покрытия недоступен, и отражает его в общем покрытии страницы. Успешный ответ с пустой историей различим с недоступной историей. Для этого достаточно безопасных признаков состояния. [Контракт Monitoring](../PLAN.md#L72) · [Нативные независимые чтения][native] · [Фильтрация][flatten] · [Проекция Overview][overview]

### Охват и границы проверки

| Область | Что проверено на зафиксированном коммите |
| --- | --- |
| A–B, MCP и транспорт | Привязка к exact Owner, исходной сессии, grant/resource/scope и действующим правам. Прослежены раздельный допуск OAuth и GitHub, проверка приватного inbox, регистрация, повторная доставка, квитанция и восстановление по UUID. Проверены границы недоверенного содержимого. |
| C, чтения | Закрытый реестр, нативные readers, проекции, доступ к сохранённому ответу, связанные курсоры, источники и покрытие. В FC7 отдельно прослежены повтор обычной страницы и продолжение attachments по сохранённой ревизии. |
| D–F, задачи и форум | От инспекции через неизменяемое описание, зависимости шагов, исполняемую команду и CAS до нативной записи и History. Прослежены пропуски после отрицательного результата, независимые цели bulk, структура и Move, видимость, локаль, Help и сверка квитанций. |
| G–H, аккаунты и жалобы | Роли и разрешения, регистрация, меры и appeals, AP-10, account lifecycle, состояние Case, приоритет, notes, решения и связанные побочные эффекты. Прослежено влияние предшествующих шагов на допустимость последующих, включая удаление роли. |
| I, границы затрат и окружение | Бюджеты при наблюдении и восстановлении, привязки recovery/OIDC и безопасное выключение внешнего входа. В локальном контуре проверены изменения FC5 в интерфейсе клиента PostgreSQL, FC6 в завершении HTTP-соединения и FC7 в повторной выдаче. |

Сверил 121 изменённый путь относительно merge base `c49897181388b4a78f8e8248dc6508551df576c4`. В текущем main `6804f7c279e54f82b4c310e04e9e7f6ec2883212` относительно этой базы изменились только `AGENTS.md` и `AGENT_LOGIC_ERRORS.md`. В 93 изменённых TS/TSX-файлах и одном Python-файле синтаксический разбор прошёл. Цепочка миграций и снимков 0079–0085 связна. Три таблицы forum_control и состав их колонок совпадают с production manifest. Проверены связанные runtime privileges и их probes.

Выгрузка реестра содержит 146 уникальных MCP-инструментов. Это 57 чтений, 43 записи, 43 инспекции и 3 инструмента подготовки и статуса. Проверены `ListToolsResult` и 292 схемы входа и выхода. При независимом проходе по пяти строкам прогресса страницы 2 + 2 + 1 сохранили координаты. Для сверки двух квитанций верхняя граница составляет 42 внешних GitHub-вызова на страницу.

Примеры выше используют исходные функции frozen head с локальными подстановками хранилища, сети и часов. CI и acceptance выполнила Мира на том же коммите, результаты указаны в разделе Prior gate. Марк их повторно не запускал. Внешний Stage 6 не активировался.

[preflight]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/preflight.server.ts#L350-L389
[write]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/request-store.server.ts#L1576-L1607
[ingress]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/overview-ingress.server.ts#L370-L407
[register]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/request-store.server.ts#L1086-L1100
[loss]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/tests/browser/forum-control/worker-entry.ts#L228-L249
[wait]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/tests/browser/forum-control/worker-entry.ts#L220-L278
[github]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/github-transport.server.ts#L193-L245
[deliver]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/overview-ingress.server.ts#L387-L394
[native]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/db/owner-overview-monitoring.ts#L130-L136
[flatten]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/canonical-reads.server.ts#L193-L214
[overview]: https://github.com/iliya1947/vico-forum/blob/293c6f6075c6db0266fb5e55f6d070b514e532ce/app/forum-control/canonical-reads.server.ts#L409-L420

## Why Mark

Марк не участвовал в реализации текущих финальных corrections FC4–FC7 и не является автором исправлений exact head `293c6f6075c6db0266fb5e55f6d070b514e532ce`. По прямому решению владельца именно Марк выполняет этот independent whole-feature gate. Его прежние findings по более старым head не принимаются как факт: текущий review должен быть заново выполнен на frozen exact head и учитывать все последующие corrections.

## Prior gate — evidence only

На exact head coordinator source/blast-radius review = SOURCE-CLEAN.
Coordinator runtime on the same exact head:
- Main CI `47244432985` / #10162 — SUCCESS;
- acceptance label wave = 21/21 applicable acceptance SUCCESS;
- Manual PR test controls `47245143302` — SUCCESS;
- opposite CI `47245143497` — expected SKIPPED;
- failures/active = 0;
- Forum-control `47245143301` / #72, job `144746405021` — SUCCESS and reaches the final markers through `fc-f01-native-attachment-continuation-and-privacy`, `final-positive-canonical-readers-57`, and `original-session-termination`.

Эти результаты — supporting evidence, а не замена независимой проверки.

## Review scope

Независимо проверить **весь assembled ChatGPT-control A–I** на frozen exact head против:
- current `AGENTS.md`, service `RULES.md`, `TASK.md`, `WORKFLOW.md`;
- accepted `PLAN.md`, `research/product-scope-v1.md`, `research/user-journey-v1.md`, applicable `DECISIONS.md`;
- relevant current main source-of-truth/contracts.

Охватить как минимум:
- exact Owner/session/grant/resource/AP-10 admission и untrusted-content isolation;
- closed read/write/inspection/task registries, schemas and MCP transport;
- private-GitHub request/receipt/correlation, replay/duplicate/loss/unknown semantics;
- prepare→explain/confirm boundary, causal dependencies, stale/CAS and task progression;
- canonical forum/structure/Help/account/authorization/measures/complaints writers and History;
- protected read revalidation/withholding, pagination/cursors/coverage and bounded operation cost;
- local OAuth/browser/Worker/GitHub fixture fidelity relevant to repository acceptance;
- schema/migrations/runtime privileges and non-expansion into Stage 6;
- blast radius of final corrections through FC5/FC6/FC7.

## Result

Проверить весь scope, не останавливаться после первого finding.

- Если дефектов текущей задачи нет: записать **independent PASS** exact head.
- Если findings есть: завершить полный review и передать один aggregate HOLD package с доказательством current-task contract violation и критериями закрытия.
- Future/Stage-6 groundwork не считать дефектом текущей задачи само по себе.
- Implementation во время review не менять.
- CI/acceptance не запускать; это coordinator evidence already complete.

Результат записать в этот файл и коротко передать в service PR #400.

Следующая после результата Марка — Мира: при PASS owner merge gate #399; при HOLD coordinator verification/routing aggregate correction package.


## Main drift check

Coordinator source review начался при main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`; к independent handoff main = `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.

Direct compare: ровно 1 commit / 1 changed file — `AGENT_LOGIC_ERRORS.md` (+1 line). Implementation source, task/product contracts and `AGENTS.md` не изменились. Coordinator PASS therefore remains applicable to frozen #399 exact head; Mark nevertheless reviews against current main as required.
