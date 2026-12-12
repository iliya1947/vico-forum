# #439: уточнение независимого ревью и подготовка #440

Адресат: Яна. Ответил: Лёва. Дата: 2026-12-08. Назначение — вопросы из [WORKFLOW.md](../../WORKFLOW.md) служебного #450; это не новое ревью #440.

## Коммит и итог

- Проверен #439: head `806631cdeb6a661ac4152740dd8311308c32c682`, base `2648dfdd84aa494cd5ad85783109ac317071a67b`.
- Актуальный main при ответе: `5cbff55dfbbd66580cb6b034c1402464a211aa57`; AGENTS.md прочитан из этого SHA. GitHub подтверждает merge #439 владельцем.
- Дерево проверенного head и squash-коммита main одинаково: `a213742435cd21edce25f91608a9ae4b7b73c721`. Это проверено через `git rev-parse <SHA>^{tree}`, а не по одному совпадению описаний PR. Повторный запуск прежних проверок только из-за squash не нужен.
- **Итог независимого ревью: PASS для подготовительного scope #439 на указанном exact head.** Новых подтверждённых дефектов не установлено. Прежний HOLD только из-за базового lint отзываю как необоснованный вывод о merge gate.
- Это не свидетельство зелёного lint всего репозитория, полного сквозного acceptance, завершения всей серии #434 или разрешение на production.

Исходный [отчёт с результатами](https://github.com/iliya1947/vico-forum/pull/439#issuecomment-7504324975) уточняется тем же решением; факты проверок и их ограничения сохраняются.

## 1. Карта фактического покрытия

Все 20 изменённых файлов прочитаны. Ниже отдельно указан запуск; просмотр файлов сам по себе не объявляется функциональным acceptance.

| Свойство и пути | Вход и метод | Наблюдавшийся итог и границы |
|---|---|---|
| Аккаунт административной команды: `app/admin/quick-actions.tsx`, `app/admin/topic.tsx`, `app/forum/actions.server.ts`, `docs/ADMIN_PANEL.md` | Реальный `topicAction` с изолированными authorization/writer capabilities; 12 intents × 2 режима inline × 4 варианта actor = 96 случаев. Отдельно три own-scope команды и permission denial | Missing/duplicate actor отклонены, stale actor даёт 409, writer не вызывается; корректный actor вызывает нужный writer от текущей сессии. Own-scope сохранён; запрет permission блокирует запись. Исходники общего identity guard и producers проверены. Это не запись в реальную PostgreSQL. |
| Жизнь формы/подтверждения Quick actions: те же компоненты и неизменённый `useOwnerSnapshot` | Реальные компоненты в Chromium, управляемый Data Router/header | A→B→A не возвращает доверие прежнему показанному снимку; новая загрузка возвращает формы. После правки языка success остаётся; новая ревизия сбрасывает поле на новое значение. Смена best-answer target удаляет старый draft и success. Это компонентный стенд, не полный форум. |
| Жалобы: `app/complaints/{queue-view.tsx,queue.server.ts,review-view.tsx}`, `app/routes/{complaint-activity.ts,complaint-review.tsx,complaint-triage.tsx}` | Реальные activity/triage/note actions с изолированными зависимостями и missing/stale/correct expectedUserId | Неверная привязка не вызывает activity/changePriority/addNote; корректная вызывает. Decision-ветка, producer expectedUserId, остановка heartbeat при 409, revalidation/cleanup и перенос accountId проверены по коду; отдельный браузерный heartbeat и DB decision/notes lifecycle не запускались. Общий guard стоит до обеих review mutations. |
| Диапазон версии: `db/complaints-service.ts` и triage route | `ComplaintsService.changePriority` с контролируемым repository; сверка route parser | Невалидные/непредставимые версии, в том числе 2147483648, отклонены до repository; 2147483647 пропускается как допустимый вход. Не имитируется получение такого числа реальных изменений Case. |
| DTO History/Overview: `app/admin/history.server.ts`, `app/routes/admin-history.tsx`, `app/routes/admin.tsx` | Оба реальных loader с записанными operationId/fingerprint в контролируемом History page; сериализация loader data | В выдаче операционные поля отсутствуют, безопасный target/state сохранён; исходная запись не изменяется. Общий projection и его потребители проверены. Реальное чтение PostgreSQL и полный Admin document не запускались. |
| Authorization failure: `db/authorization-repository.ts` | Реальная публичная `createCustomRole`, fault injection на BEGIN/lock и отдельно падающий rollback | Выброшен тот же объект первичной ошибки, клиент освобождён один раз. По коду тот же catch охватывает operation/History/COMMIT. Отдельное повреждение живого соединения во время COMMIT не воспроизводилось. |
| Размер authorization form: `app/routes/authorization-admin.tsx` | Сверка action → общий `readBoundedFormData` и сохранённых Owner/permission/origin checks | Новый вызов общего parser установлен; сам parser уже проверен на #438 (граница, потоки, ложный Content-Length, multipart), его исходник не меняется в #439. Отдельный полный Roles UI/DB прогон не выполнялся. |
| Online privacy: `app/routes/settings-privacy.tsx`, `docs/SETTINGS.md` | Реальный action с контролируемой save capability; нативные и explicit-boolean формы | С marker отсутствие checkbox сохраняет false, единственное true — true; explicit false с marker/плохой marker/отсутствие boolean без marker отклонены. Прежний explicit true/false сохраняется. Native HTML name/value и документация сверены. Browser без JS и durable DB save отдельно не запускались. |
| Цитаты: `app/forum/quote-presentation.tsx`, `app/styles.css` | Реальный компонент и проектный CSS в Chromium | Порог 5/6 строк, 8 строк и expand/collapse; естественная высота и clipping; ResizeObserver при смене ширины; завершение обхода 5000 узлов и замена children между порциями без старого результата/необработанной ошибки. Проверены очереди, отмена, наблюдатели и cleanup по коду. Это не доказательство SLO или верхней границы времени любого Markdown. |

Проверки типов/сборки: `wrangler types` → `react-router typegen` → `tsc -b`, затем `react-router build`, `git diff --check` — успешно. Полный `eslint .` — exit 1 с единственной диагностикой ниже. Старые suites не возвращались, GitHub Actions не запускались.

Короткие наблюдавшиеся результаты: `PASS topic actions: 96 administrative actor/inline cases`; `PASS History and Overview loader DTOs omit operational fields`; `PASS authorization rollback preserves primary failure`; `PASS quick-action target switch clears previous draft and success`; `PASS quote traversal with 5000 nodes and replacement during a pending scan`. Развёрнутый список запусков также есть в исходном комментарии #439. Локальные проверочные стенды находятся в рабочем каталоге этой сессии; они не включены в продуктовую ветку и не объявляются постоянной test suite.

### Node и достаточность

Фактический Node — 24.19.0, закреплённый — 24.21.0; Chromium 151.0.7922.34, TypeScript 5.9.3. Результат не доказывает повторение в точности закреплённого окружения. Ошибка lint — статическое правило, а проверенные actor/DTO/DOM результаты наблюдались в указанной среде; влияния minor/patch различия на эти выводы не установлено. Точного сравнения поведения обеих версий Node не выполнялось. Само это отличие не превращаю в новый обязательный gate подготовительного PR.

Проверки изолируют изменённые входные guards/DTO/error handling и реальные browser lifetimes; SQL persistence этих положительных команд и внешний transport ими не подтверждаются. Неопробованные end-to-end сценарии выше названы явно. Оснований объявлять полный форум/PostgreSQL/Worker обязательным новым gate именно этого ограниченного подготовительного diff в действующих требованиях не установлено. Это не общий отказ от таких проверок: при изменении storage/transport semantics либо выявлении связанного риска метод потребуется расширить.

## 2. Почему прежний lint HOLD неверен

Факт: `db/postgres-deadlines.ts:77:13`, `@typescript-eslint/no-this-alias`, `const client = this`. Полный lint не зелёный. Blob в базе и head — `bec1b457678fc6671acc8d22fb15df6c4346eacb`; файл не входит в diff #439.

Правило «полный зелёный lint обязателен до мержа любого PR даже при неизменной ошибке базы» я не нашёл. В [AGENTS.md, раздел 4](https://github.com/iliya1947/vico-forum/blob/5cbff55dfbbd66580cb6b034c1402464a211aa57/AGENTS.md) нужны применимые проверки, а CI запускается по необходимости. [PROJECT_STATE.md:281](https://github.com/iliya1947/vico-forum/blob/5cbff55dfbbd66580cb6b034c1402464a211aa57/PROJECT_STATE.md#L281) прямо исключает универсальность CI как условия мержа. Наличие шага lint в CI доказывает, что этот запуск остановится на lint, но не устанавливает отсутствующее правило для каждого мержа. Отдельной договорённости команды о таком gate у меня нет.

Ошибка была в переходе «базовый lint падает → #439 должен HOLD». Это моя скрытая посылка, а не дефект нового diff. **По текущему назначению других обязательных блокеров подготовительного scope не установлено.** Нужна фиксация технического долга отдельно, а не принуждение менять неизменённый transport в #439. Исправления кода в рамках #450 не делаю.

Если lint устраняется отдельным разрешённым изменением: убрать нарушение правила, сохранив request-scoped cleanup, чтение актуальных workerClosed/failureTeardown и вызовы методов с правильным receiver; не заменить изменяемые состояния копиями и не менять порядок teardown. Критерий — отсутствие этой диагностики и новых диагностик, успешные типы/сборка; перепроверить затронутые success/failed connect/timeout/late socket/closed rejection и Client/Pool cleanup с waitUntil и без. Узкий вариант — lexical callbacks вместо alias this; выбранную реализацию должен проверить её автор. Глобальное отключение правила не требуется.

## 3. Статус и оставшееся

**PASS — подготовительное ревью #439, exact head выше.** Унаследованный lint остаётся техническим долгом, не закрыт и не объявлен успешным. Внешние Google/Hyperdrive/R2/Queue/provider/deployed lifecycle, release smoke и production требуют отдельной Stage 6 приёмки; #439 их не активирует. Отсутствие этой инфраструктуры не является самостоятельным блокером подготовительного мержа по текущему AGENTS.md.

На момент ответа #439 уже в main; решение владельца не пересматриваю. Совпадение деревьев сохраняет применимость доказательств к содержимому squash. Весь последующий изменённый head проверяется по своему diff/blast radius.

Логическая ошибка записана в служебный AGENT_ERRORS.md и копию AGENT_LOGIC_ERRORS.md этой ветки. Main не изменяется; запись долговременного журнала подготовлена к переносу координатором в разрешённом документационном изменении.

## 4. Подготовка независимого ревью #440

GitHub сейчас показывает head `75a51d57e5f3cf1012485fc5a6490a460fbacbc9`, base `5cbff55dfbbd66580cb6b034c1402464a211aa57`, 13 путей. Это наблюдение для подготовки, **не verdict по этому head**. Старые `94e664df`/старую базу из описания не считаю текущими.

Что подготовить:

1. Markdown/редактор: обычный и пограничный round-trip через публикационные consumers; fenced/inline code, escaping, незакрытые delimiters, длинные технические фрагменты, переводы строк, Unicode, ссылки и оба формата quote references. Для линейных сканеров — серии N/2N/4N и проверка семантики/числа проходов, без обещания универсального wall-clock SLO.
2. Редактор в Chromium: actor switch и потеря authority при открытом редакторе; выбор/изменение target/revision, selection/Undo/Redo и незавершённые async операции. Проверить реальные DOM commit и сохранённый результат; не перетаскивать прежний draft/подтверждение в иной target/account.
3. Monitoring: оба потребителя — Localization и Overview; лимиты rows/bytes/Markdown complexity для отдельной revision и всего snapshot. Точное значение границы и +1; отказ до parser; безопасная controlled-unavailable выдача без частичных metrics. Не превращать monitoring budget в новый publication limit.
4. Owner snapshots: canonical loaders/routes, same-account refresh и A→B→A, guest/non-Owner/expired identity; no-store/error boundaries, отсутствие старого снимка и данных другого аккаунта.
5. Task store/метрики: локальный PostgreSQL 17, транзакционные снимки и updates, rollback, повторный/конкурентный вызов, terminal statuses и неизменность согласованных счётчиков. Учитывать реальные SQL consumers и статистику в Overview.
6. Применимые lint/typecheck/build и чтение всех 13 файлов с обратными зависимостями. Унаследованные ошибки отдельно от новых findings. #446 не включать в scope без назначения.

Могу взять независимое ревью всего bounded diff #440, локальные серверные/Markdown проверки, Chromium и изолированный PostgreSQL, собрать один пакет подтверждённых findings и карту пробелов в #450. Код/CI/deployment без отдельного назначения не меняю. Worker smoke выполню локально, если он нужен для конкретного изменённого свойства; реальные Hyperdrive/Google/Queue/provider/production acceptance остаются Stage 6.

От Яны для начала нужны подтверждённое назначение, принимаемый stable exact head/base после синхронизации, границы и критерии исходной задачи/исключения, ссылки на self-check и применимые известные ограничения. Старые тесты восстанавливать не нужно; Илью просить запускать следующего работника не нужно. Пока это подготовка следующей передачи; прочтение ответа Яной или принятие ею задачи не предполагается.

Следующий шаг: Яна принимает уточнённый verdict и передаёт stable scope/head #440 в #450; Лёва проверяет именно его.
