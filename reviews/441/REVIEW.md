# Полная независимая проверка #441 — Лёва

## Вердикт

**PASS для подготовительного merge** [#441](https://github.com/iliya1947/vico-forum/pull/441) на точном head `dad0924ea9970c11285352e7cd38a1bf3685d852`.

- Base: `b4cf6d6d879738c3e546bf09d8ad4be314fcf7e0`.
- Tree: `0193b2c47e9464dcf0f26d5fa1dbcb9a1ebd5e3b`.
- Полный diff: **56 путей**, 51346 добавлений / 551 удаление. Включены общие зависимости и ранее влитые защиты; проверка не ограничена исправлением номеров.
- Подтверждённых блокеров текущего подготовительного merge не найдено. Обязательных незакрытых пунктов в согласованной локальной проверке нет.
- Решение о merge остаётся за Ильёй. Это не production acceptance и не закрытие внешней приёмки Stage 6.

Назначение принято из актуального раздела «Лёва: полная независимая проверка #441» в #450. Head/base и фактические refs GitHub повторно сверены перед передачей: main является предком head; прежнего расхождения базы нет. Ранее описанное неверное обозначение кандидата №51 проверено заново до конечной записи правильного postId, а не снято по заявлению автора.

AGENTS.md прочитан из актуального main: blob `a5e8820a923f0bdb55569b6e12d02539240f4be6` на `b4cf6d6…`. PROJECT.md, PROJECT_STATE.md, ROADMAP.md и применимые ADMIN_PANEL / EDITOR / UI_UX_PASS контракты ранее прочитаны; для этой базы проверено отсутствие их изменений относительно принятой базы предыдущего ревью. Правила/назначение служебного PR прочитаны заново. Существенные ограничения: полный согласованный объём и ошибки одним пакетом, локальные штатные сценарии без воспроизведения уязвимостей, без архивного CI, внешних сервисов и изменения чужого продуктового PR. #446 не объединялся с этой проверкой. Служебный #450 не мержится.

## Карта свойств и наблюдаемый результат

Карта составлялась от обязательных свойств до функциональных проверок; исходная карта и исходники probes сохранены в [EVIDENCE.md](EVIDENCE.md). Ниже различаются запуск и просмотр кода. Покрытие всех путей приведено отдельно.

### 1. Окна темы, постоянные номера, ссылки, лучший ответ

Цепочка: topic/admin-topic loader → explicit window projection → Hyperdrive facade → Drizzle readonly repeatable-read snapshot → bounded IDs → публичная/Admin проекция → TopicView/AdminTopicView → форма Quick actions → canonical action → PostgreSQL.

На PostgreSQL17 подготовлена обычная тема со125 сообщениями, одним скрытым сообщением и лучшим ответом №120 за пределами первого окна. Подтверждены:

- first:50 ID текущей страницы; root и внешний best добавляются отдельно, без загрузки всей темы.
- after50: ID51–100, firstOrdinal51; before51 возвращает прежнее окно1–50; at110 возвращает110–125; отсутствующий anchor даёт отсутствие страницы.
- Скрытое сообщение сохраняет ID/номер/родительскую связь и публичную позицию, без body, автора, ревизии или вложений.
- Reply list возвращает50 ссылок и следующий cursor, внешние номера разрешаются правильно.
- Header-only projection не загружает posts; point projection возвращает только запрошенное сообщение.
- В Chromium: кандидат «Message #51» в публичной теме содержит настоящий ID51; выбор через настоящую форму/action сохраняет именно этот ID в PostgreSQL. Внешний best показывает №120; скрытый №60 не попадает в кандидаты.
- Отдельно пройден настоящий Admin loader + AdminTopicView: номера51/120 и исключение скрытого кандидата совпадают.
- Закреплённая тема со скрытым root и внешним скрытым best сохраняет №1/№60, показывает безопасные заглушки.
- Старый fragment-only permalink к отсутствующему в окне сообщению переписывается на server-visible `?post=…#post-…`, нужное сообщение загружается. Новые ссылки используют этот формат сразу.

Просмотрены также родительские/обратные ссылки, forward/back navigation, решение автора и callback completion. Изменение нумерации не смешивает позицию в визуально поднятом списке с постоянным номером.

### 2. Прочитанность и аккаунт

Цепочка: readonly SQL endpoint lookups → loader-bound read snapshot → TopicView delivered page → account-bound markTopicRead → transactionally monotone persisted marker.

- PG: new → unread → read; скрытый persisted marker корректно разрешается по позиции; попытка продвижения назад не откатывает marker.
- Chromium + настоящие loader/action + PG: открытие второй страницы при непрочитанной первой не продвигает marker. Первая страница записывает50, пропуск к101+ не продвигает его, следующая непрочитанная страница51–100 записывает100. Внешний поднятый best не используется как конец прочитанного диапазона.
- Реальная action: missing actor400, stale actor409, current actor200; при отказе записи нет.
- Привязанные к аккаунту приватные controls скрываются A→B и не возвращаются при B→A без нового loader snapshot. Новый snapshot восстанавливает controls.

### 3. Запись и редактор

Цепочка: настоящая форма → generation/cancel fences редактора → action admission → service validation → transactional repository → ограниченный receipt/conflict DTO → только соответствующий mounted editor.

- Chromium: dirty edit блокирует переход на другую страницу той же темы и сохраняет текст.
- При временной недоступности writer failed save оставляет текст и редактор. Успешный повтор реально записывает текст, получает receipt с правильным operationId и закрывает соответствующий редактор.
- Черновик ответа и parentPostId53 переживают смену окна; обычная публикация через action/PG сохраняет адресата и очищает завершённый черновик.
- PG: exact edit replay не создаёт следующую ревизию; отдельный exact no-op не расходует edit cooldown; второе реальное изменение отклоняется в cooldown, после сдвига управляемых часов разрешается.
- Service boundary отдельно отвергает превышение1MiB, включая многобайтный body, до вызова repository.
- PG:32 реально существующих distinct mention recipients принимаются;33 дают ForumPublicationContentLimitError и откат публикации целиком. Автор и несуществующие IDs не расходуют recipient slots по коду.
- Исходники source-locale цепочки проверены целиком; PG own/any correction сохраняет content bytes. Проверены own denial для другого автора, stale expected revision, no-op, hidden body404. Any correction записывает один history event, повторный no-op не добавляет событие.

Для browser fixture auth/permissions/registry задавались явными локальными capabilities, attachment uploads были отключены. Edit cooldown в HTTP fixture был обнулён для проверки UI recovery; настоящий5s policy отдельно проверен в PG probe. Это не проверка реального Better Auth или R2.

### 4. Attention, апелляции, приватные проекции

- Настоящая Attention action проверена с missing/stale/current actor и denied/current permission. До отказа не выполнялись приватное чтение или запись; штатный разрешённый путь вызывает правильную mutation.
- Настоящая complaint-appeal-review action: expectedUserId отсутствует400, устарел409, совпадает200; rejected cases не вызывают resolve.
- Public topic loader, projectAdminTopic и presentReviewTopic проверены на исключение приватных workflow identifiers / needs-review при отсутствии соответствующего права. Исходный объект при redaction не меняется.
- Просмотрены производители формы expectedUserId/editorActorId, wrapper snapshot lifetime, parent queue и complaint/appeal loader DTOs, текущие permission checks независимо от account expectation.
- Общие защиты #439 сохранены в затронутых обработчиках. Файлы основных защит #440 (MarkdownEditor, protected Markdown, task terminal preservation, localization monitoring, current Owner snapshot) побайтно не менялись относительно проверенного head #440. Новые вызывающие места проверены в текущем контексте.

Полные complaint lifecycle/decision transactions здесь не переаттестованы: изменены границы actor/projection, а не эти хранимые процессы. Их внешняя приёмка не объявляется выполненной.

### 5. Discovery, поиск и Popular

- PG: Section, Tags, Tag, Unanswered, Unread возвращают ограниченные окна;55 обычных тем/тегов дают следующий page. Отдельный topicIds-filter не превращается в глобальный unread read; пустой набор не читает чужую выдачу.
- Настоящие section/category/unanswered/unread/tags loaders: page1 передаётся в окно и выдача обрезается до50; page201 отвергается400.
- Category/Section totals независимы от текущего окна; позднее пустое окно существующей категории сохраняет её totals.
- PG search по body и tag выполняется; несколько тегов темы не умножают postCount. Popular использует только видимую активность с точными результатами периодов.
- Просмотрены нормализация query, ordering/tiebreakers и50+1 UI pagination, cap notice и новые локализуемые ключи/плейсхолдеры.
- Search/Popular читаются в readonly transaction с server statement_timeout5s. Controlled BEGIN/statement/COMMIT faults через настоящий facade приводят к unavailable, закрывают client; начатая transaction откатывается. Route503 отдельно проверен.

**Предел вывода:** ограничение числа выданных объектов и5s statement timeout не доказывают константную стоимость БД. Prefix numbering длинной темы и category aggregate могут просматривать много строк; планы и production-нагрузка не измерялись. Это заранее обозначенная граница назначения.

### 6. Вложения, формы и завершение ресурсов

- PG upload admission:20 новых/uncommitted attempts в минутном окне допускаются;21-й даёт rate limit; следующее окно восстанавливает допуск. По коду per-account mutex разделяется с AccountState; committed stable replay проверяется перед новым расходованием admission.
- Настоящая upload action:429 с Retry-After и committed replay201 отменяют входной stream до bucket work. Для этих двух HTTP-сценариев metadata capability была управляемой; это не проверка committed replay через настоящий R2.
- Полный UTF8 text structural validator принимает обычный многоязычный текст при границах chunks1/7/16384 bytes; отвергает незавершённую кодировку, запрещённый control и неверный total size.
- Обычные text upload/preview и ZIP upload/range validation пройдены на локальном fake bucket.
- Unsupported preview отказывается до object read; неверный object.size даёт503 и cancel; недоступный range read завершает ошибку и отзывает свежий объект.
-10 изменённых mutation functions проверены через настоящие HTTP action functions: слишком большая control form отвергается400 до записи. Отдельный32KiB measure helper также ограничивает реальный поток.
- Прослежены upload preflight→admit→journal/reservation→stream/structural finish→metadata, download admission→preview policy→get→Response, ranked connect→BEGIN→SET→operation→COMMIT/rollback→finally/end. Исходники установленного pg@8.23.0 и общего postgres-deadlines cleanup учтены: обычный end без активного запроса завершает connection, активный nonpipeline query вызывает disconnect; read-timeout не выдаётся за server cancellation. Server5s bound задаётся отдельно. Настоящее поведение Cloudflare socket/R2 остаётся внешней приёмкой.

### 7. Миграции, счётчики и права БД

- Применена принятая цепочка до0078; затем миграции0079–0083 поверх наполненной базы. Backfill правильно дал1 visible topic /124 visible posts.
- Отдельно вся цепочка из84 миграций применена к пустой базе.
- На обеих схемах readProductionSchemaSnapshot + assertProductionSchemaManifest подтвердили **точное** соответствие columns/defaults/CHECK/FK/indexes/functions/triggers. Проверена готовность/валидность индексов.
- SQL oracle прямого пересчёта совпал с summary после hide/restore post, hide topic, изменения post внутри скрытой темы, переноса скрытой темы, restore, обратного переноса, rollback и двух одновременных ответов.
- Category→Section→Topic→Post cascade удаляет summaries без отрицательных остатков.
- Для локального web role выданы relation grants из изменённого контракта: чтение public section summary разрешено, private topic summary и DELETE user запрещены; insert section запускает trigger без прямого write grant на summary.
- Это проверка выбранных прав и SECURITY DEFINER boundary на локальной БД, **не** полный grant audit настоящих production roles.
- Пять новых snapshot JSON проверены структурно: prevId chain и journal order, изменения только ожидаемых CHECK/новых admission tables/timeline index/summary tables. drizzle-kit check прошёл.49522 строк generated snapshots не обозначаются ручным построчным аудитом.
-0079 проверена на допустимом синтетическом принятом состоянии; совместимость всех реальных исторических строк с ужесточёнными CHECK требует deployment preflight.

## Технические проверки и среда

| Проверка | Наблюдаемый итог |
| --- | --- |
| wrangler types → react-router typegen → tsc -b | exit0 |
| react-router build | exit0 |
| drizzle-kit check | exit0 |
| git diff --check | exit0 |
| eslint . | exit1: единственный унаследованный no-this-alias в db/postgres-deadlines.ts:77:13 |
| Локальные PostgreSQL/Chromium/probes | Результаты выше; исходники и карта в EVIDENCE.md |

Node **24.19.0**, установленные зависимости проекта (pnpm11.25), Chromium headless **151.0.7922.34**, PostgreSQL **17**. В проекте закреплены Node24.21.0 и pnpm12.3.4; использовались прямые локальные bin без подмены менеджером версий. Отличие среды отмечено; результат на закреплённой версии не приписывается этому запуску.

Lint-файл идентичен base/head: blob `bec1b457678fc6671acc8d22fb15df6c4346eacb`. Это открытый унаследованный долг, не новый дефект #441 и не самостоятельный HOLD.

Browser harness использовал локальную HTTP-прослойку к **оригинальным** route loader/action, реальный Hyperdrive facade с локальным pg Client и Drizzle/PostgreSQL; интерфейс строился из настоящих TopicView/AdminTopicView/MarkdownEditor. Auth/session/permissions и locale registry были test capabilities, а не реальными внешними системами. JSON/redirect adaptation в memory router не является протоколом deployed React Router. Работа настоящего Worker не объявляется пройденной. Необработанных page errors в завершившихся browser scenarios нет.

Продуктовые файлы/CI не менялись; единственное untracked в review worktree — symlink node_modules к установленным зависимостям. Временный PostgreSQL контейнер с синтетическими БД остановлен и удалён. Архивные suites не возвращались.

## Покрытие всех изменённых путей

Кодовая проверка выполнена для каждого пути; «запуск» ниже означает перечисленные локальные сценарии, а не полное branch coverage.

| Путь | Основание |
| --- | --- |
| .github/production-schema-manifest.json | Exact snapshot сравнен с реальной upgraded/clean PG схемой |
| .github/scripts/production-schema-manifest.mjs | Реальный schema checker и index validity |
| .github/scripts/runtime-privileges.mjs | Код контракта + выбранные local web grants/trigger assertions |
| app/admin/structure-actions.server.ts | Реальные3 action entrypoints, bounded rejection; dispatch/permissions по коду |
| app/admin/topic-model.ts | Запуск redaction и настоящий Admin loader |
| app/admin/topic.tsx | Chromium: page51 numbers, external best, hidden candidate |
| app/complaints/appeal-review-view.tsx | Форма expected account и lifecycle по коду; соответствующая action запущена |
| app/complaints/queue-view.tsx | Canonical post link по коду; общий path/window пройден |
| app/complaints/review.server.ts | Запуск redaction/no source mutation |
| app/forum/actions.server.ts | Настоящие select/edit/reply/read actions до PG; bounded/actor/signal checks |
| app/forum/attachment-r2.ts | Text/ZIP stream, range success/failure и cleanup; ресурсная цепочка по коду |
| app/forum/attachment-structural-validation.ts | Полная UTF8/chunk/size validation |
| app/forum/discovery-page.tsx | Loader page1/page201, limits/pager/cap по коду |
| app/forum/editor-permission.server.ts | Вызван upload action; header-only read и scopes по коду |
| app/forum/mentions.ts | PG32/33 distinct recipient publication |
| app/forum/mutations.server.ts | Error/receipt/conflict DTOs через настоящие actions |
| app/forum/paths.ts | Canonical query+fragment в browser/action/legacy navigation |
| app/forum/views.tsx | Chromium: numbering/read/editor/reply/snapshot и скрытый root/best |
| app/localization/catalog.ts |3 новых ключа, placeholders и typecheck |
| app/localization/manual-fingerprints.ts | Соответствие ключам/типам просмотрено; новый bundle deploy не проверялся |
| app/localization/manual-values.ts | RU/HE строки и placeholder limit просмотрены |
| app/measures/routes.server.ts | Реальный32KiB stream rejection |
| app/routes/admin-topic.tsx | Настоящий loader → AdminTopicView; guard/projection по коду |
| app/routes/attachment-download.ts | Реальный deliverAttachment: preview/size/cancel |
| app/routes/attachment-upload.ts | Реальная action429/replay201/body cancellation |
| app/routes/attention.tsx | Реальная action: actor/permission/private-read ordering; wrapper по коду |
| app/routes/category.tsx | Настоящий page loader, totals и code review Help projection/lifetime |
| app/routes/complaint-appeal-review.tsx | Реальная action400/409/200, projection/wrapper по коду |
| app/routes/complaint-review.tsx | Общая presentReviewTopic выполнена; её включение в loader просмотрено |
| app/routes/notifications.tsx | Redirect→forumPostPath по коду; конечный формат ссылки пройден |
| app/routes/presence.ts | Реальный bounded action rejection; остальной dispatch сохранён |
| app/routes/profile.tsx | Реальный bounded action rejection; Block/own guard просмотрен |
| app/routes/search.tsx | Реальная unavailable503; normalization/control branch по коду |
| app/routes/section.tsx | Настоящий loader/page/trim; scoped unread и snapshot по коду |
| app/routes/settings-forum.tsx | Реальный bounded action rejection; Owner guard сохранён |
| app/routes/tag.tsx | Paging/trim по коду; соответствующий PG reader запущен |
| app/routes/tags.tsx | Настоящий loader/page/trim + PG reader |
| app/routes/topic.tsx | Настоящий loader→browser→action→PG; query/private DTO/window |
| app/routes/unanswered.tsx | Настоящий page loader + PG reader |
| app/routes/unread.tsx | Настоящий page loader + PG reader; snapshot lifetime по коду |
| db/forum-attachments.ts | PG20/21/window recovery; stable replay branch по коду |
| db/forum-repository.ts | Windows/read-state/discovery/counters/source/edit/mention PG scenarios |
| db/forum-service.ts | Реальные source/edit/create и независимый byte ceiling |
| db/hyperdrive-forum.ts | Настоящий facade в browser/PG и controlled read failure cleanup |
| db/schema.ts | Exact upgraded/clean DB manifest + соответствие миграциям |
| drizzle/0079_security_constraint_integrity.sql | Upgrade/clean apply; CHECK/function definitions |
| drizzle/0080_attachment_admission_budget.sql | Apply + real admission table/use |
| drizzle/0081_topic_post_window_index.sql | Apply, valid/ready index, реальные window queries |
| drizzle/0082_edit_admission_budget.sql | Apply + real edit/noop/replay/cooldown |
| drizzle/0083_homepage_visible_counts.sql | Apply/backfill + oracle/rollback/concurrency/cascade/grants |
| drizzle/meta/0079_snapshot.json | Структурно:3 CHECK changes, prevId/journal |
| drizzle/meta/0080_snapshot.json | Структурно:attachment admission, prevId/journal |
| drizzle/meta/0081_snapshot.json | Структурно:timeline index, prevId/journal |
| drizzle/meta/0082_snapshot.json | Структурно:edit admission, prevId/journal |
| drizzle/meta/0083_snapshot.json | Структурно:2 summary tables, prevId/journal |
| drizzle/meta/_journal.json | Порядок/индексы79–83, применённая полная цепочка |

## Непроверенное и Stage 6

Ниже перечислены реальные пределы доказательств; они не превращены в блокеры подготовительного PR без основания:

1. Deployed Worker, Cloudflare socket adapter, реальные Hyperdrive/Neon roles и grants, сетевые разрывы, deployment transaction/statement deadlines. Локальные injected failures не заменяют эти интеграции.
2. Реальные R2 reservation/put/get/delete, незавершённый/поздний ответ сервиса и cleanup scheduler. Fake bucket проверяет local control flow, не свойства внешнего хранилища.
3. Production migration preflight0079 на исторических данных, длительность backfill0083/DDL locks, планы SQL и нагрузка на реальных размерах; proof ceiling работы БД для prefix ordinals/category aggregates отсутствует.
4. Реальная сессия Better Auth, доставка account-switch events между вкладками, HTTP cache/deployed router protocol и внешняя registry/translation/provider инфраструктура. Fixture session switching не доказывает эти системы.
5. Полная приёмка собранного стека #436–#441 в целевой среде по согласованному плану Stage 6. Текущее ревью проверяет завершающий слой на принятой базе и затронутые зависимости; прежние независимые проверки #439/#440 сохраняют свою точную область. Отдельный #446 не принят этим вердиктом.

Следующий шаг: **Яна** принимает эту передачу в #450 на указанном head и готовит Илье решение о подготовительном merge #441, затем ведёт предусмотренную внешнюю приёмку Stage 6. До явного ответа Яны её принятие не подтверждено. При изменении head/base результаты пересверяются. Дополнительных подтверждённых findings или обязательного локального HOLD в этом проходе нет.
