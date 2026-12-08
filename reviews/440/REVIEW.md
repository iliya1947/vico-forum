# Независимая проверка #440 — Лёва

## Результат и основание

**PASS для подготовительного scope** PR [#440](https://github.com/iliya1947/vico-forum/pull/440) на head `75a51d57e5f3cf1012485fc5a6490a460fbacbc9`, base `5cbff55dfbbd66580cb6b034c1402464a211aa57`, tree `a6bd49ec25a9f9ff8d7d2f08f76ca350b1aae650`. Подтверждённых новых дефектов, блокирующих этот подготовительный merge, не найдено. Обязательных незакрытых пунктов в согласованной локальной проверке нет. Решение о merge остаётся за Ильёй.

Назначение и критерии приняты из актуального body служебного #450: весь diff из 13 файлов; редактор, Markdown, контролируемый отказ мониторинга, пользовательские снимки, терминальные состояния задач. Проверка выполнена самостоятельно по исходникам и локальным сценариям; авторские вердикты её не заменяют. #441/#446, эксплуатационные тесты, архивные suite/CI и внешние сервисы исключены. Продуктовый код и CI не изменялись.

Прочитан AGENTS.md из принятой базы `5cbff55dfbbd66580cb6b034c1402464a211aa57` (blob `a5e8820a923f0bdb55569b6e12d02539240f4be6`), PROJECT.md, PROJECT_STATE.md, ROADMAP.md и применимый контракт docs/translation/CONTENT_TRANSLATION.md. Существенные ограничения: проверка на точном head через доступные точки входа; полный пакет findings за проход; отсутствие инфраструктуры Stage 6 само по себе не блокирует подготовительный PR; не восстанавливать удалённые тесты, не мержить. Head/base повторно сверены с GitHub перед передачей, изменения отсутствуют.

## Покрытие всех 13 файлов

| Путь | Проверка и результат |
| --- | --- |
| app/forum/markdown-editor.tsx | Исходники и Chromium на настоящем компоненте. Dirty/отмена, поздний clipboard, queued submit, mentions; отмена и смена контекста/аккаунта/локали, disabled/pending/revision. Обычная публикация проходит, устаревшие продолжения отбрасываются. |
| app/forum/quote-markdown.ts | Оба штатных permalink-формата, включая query+fragment одного post id; распознавание авторства и порядок обхода. Автор цитаты исключён из перевода. |
| app/forum/semantic-markdown.ts | Замена spread на последовательное добавление, порядок дочерних узлов; выполнение через корпус защиты Markdown, таблицы и spoiler. |
| app/forum/technical-markdown.ts | Исходники линейных проходов fence/spoiler/table и сравнение сегментов с базой на корпусе. Различий не найдено. |
| app/localization/content-markdown-translation.ts | Корпус идентификаторов, почты, URL, путей, кода, таблиц, spoiler, направлений и цитат; fast probe совпадает с наличием сегментов, restore выполняется, специальный фрагмент с $& сохраняется буквально. |
| app/markdown-syntax.ts | Сравнение полного результата parseForumMarkdown с базой на корпусе; направления и позиции узлов сохранены. Итеративный postorder проверен по исходникам. |
| app/routes/settings-user.tsx | Настоящие loader/action с request capabilities: обычное сохранение 303 без query-подтверждения, stale actor 409, слишком большая форма 400 без записи. Chromium: языковой раздел и ссылка Owner скрываются при несовпадении аккаунта. |
| app/routes/super-admin-system.tsx | Loader: guest 401, другой пользователь 403 до чтения, Owner получает accountId и private/no-store. Компонент использует общий useOwnerSnapshot; его переключение проверено на current-route. |
| app/super-admin/current-loader.server.ts | Настоящий loadSa02CurrentArea: тот же guard до чтения, viewerId текущего Owner, приватные заголовки; недоступная capability даёт 503. Фильтрация области просмотрена. |
| app/super-admin/current-route.tsx | Chromium на настоящем SuperAdminSa02Current: A→B скрывает snapshot; B→A старый snapshot не восстанавливает; новый объект snapshot восстанавливает отображение. |
| db/owner-localization-monitoring.ts | Настоящий readLocalizationWeb с PostgreSQL 17 и миграциями: обычные body/title eligible и same-locale пары. Управляемые превышения строк, байт и размера исторического Markdown дают OwnerLocalizationUnavailableError. Учёт cumulative units/work и stored translation revalidation проверен в исходниках. |
| db/owner-overview-monitoring.ts | Настоящий PostgresOwnerOverview с PostgreSQL: committed retainedSlots=0; контролируемая ошибка COMMIT удаляет retainedSlots и частичный web snapshot, recording unavailable. |
| db/translation-task-store.ts | Настоящий DrizzleTranslationTaskStore на PostgreSQL с lifecycle constraints и обязательными typed metadata: completed/failed/stale остаются побайтно теми же полями строки после allowance-запроса при более новом head; pending/processing становятся stale без дополнительной попытки. |

## Наблюдаемые локальные результаты

Среда: Node **24.19.0**, установленный pnpm 11.25; в проекте указаны Node 24.21.0 и pnpm 12.3.4. Проверки выполнялись через установленные локальные bin без установки менеджером другой версии. Это отличие среды, а не подтверждение результата на закреплённых версиях.

- `wrangler types && react-router typegen && tsc -b` — exit 0.
- `react-router build` — exit 0 (Vite 8.2.2).
- `eslint .` — exit 1, единственный диагностированный пункт: `db/postgres-deadlines.ts:77:13 @typescript-eslint/no-this-alias`. Файл побайтно совпадает с базой, blob `bec1b457678fc6671acc8d22fb15df6c4346eacb` на обеих сторонах. Это открытый унаследованный lint-долг, не новый дефект #440 и не самостоятельный HOLD.
- Markdown: **441** обычный пример, включая 400 комбинаций технических идентификаторов. Полные AST и technical segments совпали с базой. Единственное отличие translation segments ожидаемое: query permalink цитаты теперь распознаётся как авторская атрибуция, её label перестаёт переводиться. Оба формата цитат и literal $& отдельно проверены.
- Chromium headless **151.0.7922.34**: настоящие React-компоненты, локальная HTTP-страница, настоящий DOM/form.requestSubmit, управляемые clipboard/fetch/timer. Dirty false→true и отмена с восстановлением default; clipboard после cancel/context/new edit не меняет текст; queued submit после cancel/context/disabled/pending/revision/locale/account не отправляется; обычный submit содержит окончательный body. Поздний mention reply не возвращается после смены контекста. Проверены Owner A→B→A/new snapshot и настройки при account mismatch. Необработанных page errors нет.
- PostgreSQL **17**: отдельный временный контейнер на loopback, все Drizzle migrations, только синтетические записи. Для taskstore использовались настоящие generation heads, typed body metadata и ограничения терминальных состояний. Контейнер после проверки остановлен и удалён.
- Мониторинг: обычный SQL выполнялся на PostgreSQL. Проверки row-count 10001 и суммарных bytes 8388609 использовали подстановку только SQL preflight aggregates; это проверяет управляющую ветку отказа, не измеряет производительность большого SQL результата. Проверка revision length использовала обычную прозу длиной 1080000 UTF-16 units в управляемой строке Reader; получен штатный отказ до синхронного разбора.
- Overview: COMMIT failure вводилась в клиенте настоящей локальной readonly-транзакции (SQLSTATE 08006), без разрыва внешней БД; после ошибки нет retainedSlots из незафиксированного снимка.
- Loader/action: настоящие функции маршрутов, RouterContextProvider и Request/FormData с управляемыми capabilities. Это не полный Worker/network e2e.

Локальные одноразовые probes находились в рабочем scratch: check440-markdown.ts, check440-ui.tsx + run440-ui.cjs, check440-db.ts, check440-routes.ts. Для браузерной проверки settings-user серверные exports/imports удалялись из клиентского fixture при bundling; тело компонента не менялось. Серверные функции отдельно вызывались оригинальными. Эти probes не добавлены в продукт и не восстанавливают архивные suites.

## Проверенные свойства и пределы вывода

Markdown: технические фрагменты выбираются линейными проходами, при пересечении сохраняется приоритет самого длинного фрагмента с соответствующего начала; restore использует callback для literal replacement. Кеш наличия сегментов сохраняет и false. Итеративные обходы сохраняют порядок. Корпус даёт регрессионное свидетельство для обычных примеров, а не доказательство эквивалентности для всех возможных строк.

Редактор: generation меняется в layout cleanup при изменении scope/default/revision/disabled/pending и при cancel; deferred submit проверяет также связь form с DOM и scope. Clipboard дополнительно сверяет исходную history и режим. Dirty учитывает текст, изменения вложений и незавершённую публикацию. Browser fixture отключал загрузку вложений; реальная загрузка/хранилище не объявлены проверенными.

Мониторинг: preflight count/bytes и bounded reads выполняются в одном repeatable-read snapshot. Ограничения: 10000 строк, 8 MiB content payload, 1 Mi UTF-16 units на Markdown-документ и 8 Mi units на snapshot; work proxy 32 Mi на документ и 64 Mi на snapshot, пары не более 100000. Charge происходит до первого eligibility parse и перед перепроверкой сохранённого результата, включая повторно разбираемый оригинал. Ветка ошибки не возвращает локально собранные частичные значения. Точечные динамические сценарии отказа перечислены выше; отдельные совокупные work/unit границы и все варианты stored translations проверены по исходникам, а не нагрузкой. Work proxy не гарантирует wall-clock время и не ограничивает публикацию пользователя. Mapping OwnerLocalizationUnavailableError → OwnerSystemUnavailableError → приватный 503 просмотрен в facade/route.

Задачи: проверка terminal outcome перенесена перед superseded generation, SQL stale-update ограничен live pending/processing. Новая генерация не стирает зафиксированное терминальное завершение. Это проверено последовательными транзакционными сценариями; конкурентная эксплуатация и full provider pipeline не запускались.

## Что остаётся Stage 6

Следующие пункты этой проверкой **не подтверждены** и не должны обозначаться как готовность к production:

1. Собранный Worker на целевой инфраструктуре: Hyperdrive/Neon роли, сетевые задержки, настоящие statement/transaction timeouts, лимиты CPU/memory и поведение disconnect/commit failures.
2. Связка браузер → аутентификация/перезагрузка loader → deployed Worker → обе БД. Локальный account-switch fixture не доказывает реальную межвкладочную доставку auth events, сетевое кеширование или работающий OAuth.
3. Реальные R2 upload/attachment lifecycle, наблюдения хранилища и пассивная запись метрик с целевыми правами.
4. Реальная registry/localization DB, provider allowance/consumer/provider pipeline и stored translation validation на целевом наборе данных; сквозная поставка перевода и приёмка мониторинга под реальными ресурсными пределами.
5. Применимые проверки собранного security-пакета на принятом общем head после оставшихся этапов. #441 и отдельное безопасное визуальное подтверждение языка #446 здесь не принимались.

Эти внешние интеграционные пробелы не являются самостоятельными блокерами подготовительного merge #440 по согласованному назначению. При смене head/base требуется пересверка применимости результатов. Следующий шаг: Яна принимает отчёт в #450 и передаёт Илье решение о подготовительном merge, затем организует Stage 6 по действующему плану. Служебный #450 не мержится.
