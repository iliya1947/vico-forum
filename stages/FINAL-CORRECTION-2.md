# Final correction 2 — aggregate package R2-01…R2-06

Назначение файла — единый correction package для финального #399 после independent whole-feature review Марка и независимой coordinator verification Миры.

## База

- Implementation PR: #399.
- Проверенный HOLD exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.
- Все R2-01…R2-06 подтверждены Мирой как дефекты текущей ChatGPT-control задачи.
- Исходный independent report: [FINAL-INDEPENDENT-REVIEW-2.md](FINAL-INDEPENDENT-REVIEW-2.md).
- Исправления выполняются одним aggregate package; не делать частичный handoff по отдельным findings.
- Stage 6, production/external configuration и несвязанный product scope не затрагивать.

## Требуемый результат

Новый stable exact head #399 закрывает все шесть дефектов ниже без ослабления действующих identity/authorization/privacy/replay/CAS/History границ и без расширения продукта.

### R2-01 — stale protected inspection/preparation projection

**Дефект.** Сохранённая inspection/preparation-проекция может повторно выдать защищённые данные после изменения текущей видимости/допуска, хотя новый нативный inspection уже не раскрыл бы их.

**Готово, когда:**
- повторная выдача inspection, preparation и страниц подготовки проверяет актуальный допуск к защищённым полям;
- изменение видимости/допуска не позволяет получить старую защищённую проекцию;
- неизменившийся допустимый снимок сохраняет тот же immutable task/digest;
- есть проверка как минимум на один ресурс, переходящий из разрешённого состояния в запрещённое, и на неизменившийся разрешённый вариант.

### R2-02 — подготовленная задача с непоказываемой поздней целью

**Дефект.** `prepare_task` может сохранить и вернуть usable taskId, хотя цель за пределами первой страницы превышает page ceiling и её невозможно показать владельцу до подтверждения.

**Готово, когда:**
- до выдачи пригодной к исполнению задачи установлено, что каждая цель может быть полностью выдана допустимой последовательностью страниц;
- либо oversized later target приводит к определённому отказу до появления usable executable manifest/task;
- проверка покрывает oversized цель вне первой страницы и нормальный многостраничный task.

### R2-03 — недолговечный terminal outcome зависимого шага блокирует независимую bulk-цель

**Дефект.** Терминальный causal failure зависимого шага может возникнуть до создания durable command row. Клиент получает terminal ответ, но task progress считает координату pending и следующая независимая цель блокируется.

**Готово, когда:**
- для любой допущенной задачи установленный terminal outcome шага сохраняется так, чтобы повторное чтение task status видело его как terminal, а не pending;
- остальные шаги той же составной цели корректно stop/skipped;
- следующая независимая bulk-цель может продолжиться без повторного запуска уже завершённых команд;
- проверка покрывает causal `createdBy` sequence с локальным terminal failure и отдельную независимую цель.

### R2-04 — worst-case task-status page превышает Worker Free subrequest budget

**Дефект.** Страница из 10 завершённых, ещё не опубликованных receipts может потребовать 91 external GitHub subrequest при принятом лимите Workers Free 50/request.

**Готово, когда:**
- худшая допустимая ветка одной `read_task_status` страницы, включая поиск/публикацию/проверку ещё не опубликованных receipts и обязательные GitHub identity checks, гарантированно укладывается в принятый per-request subrequest ceiling;
- продолжения возвращают все шаги ровно по исходным координатам без потери/повтора;
- тест измеряет фактическое число внешних GitHub fetch/subrequests в worst-case unpublished-receipt path, а не только обычный уже-published path.

### R2-05 — receipts-only не позволяет восстановить фактическую цель по одному taskId

**Дефект.** После expiry/rebind task progress оставляет operation/commandId/status, но отбрасывает фактическую canonical target identity и пригодный для индивидуального status lookup requestId.

**Готово, когда:**
- по одному retained `taskId` можно для каждого выполненного шага установить разрешённую минимальную фактическую цель непосредственно либо через выдаваемую пригодную для status lookup ссылку/ID;
- две одинаковые операции на разных объектах остаются однозначно различимы;
- старые приватные аргументы/снимок не возвращаются и rebind не возобновляет исполнение;
- retention/permission admission существующей receipt-модели сохраняются.

### R2-06 — transient poll failure теряет уже известный requestId для read/preparation

**Дефект.** После успешной регистрации read/inspection/preparation и получения pending с UUID временная ошибка следующего status poll превращается connected MCP adapter в generic tool error без известного requestId.

**Готово, когда:**
- после подтверждённой регистрации transient poll failure возвращает структурированный безопасный результат с тем же известным requestId и честным pending/unavailable/outcome state;
- последующий `read_request_status` по этому ID получает исходную запись/квитанцию без создания нового запроса;
- закрытый/revoked доступ не раскрывает защищённый payload;
- проверка покрывает именно non-write read/preparation path после успешной регистрации и сбоя polling.

## Cross-cutting self-check

Перед handoff Лена проверяет весь изменённый correction scope и его blast radius, а не только шесть точечных тестов:

1. сохранить закрытый tool registry, authoritative Owner/grant/session/permission admission и untrusted-content isolation;
2. не ослабить replay/duplicate protection и различение committed/denied/stale/conflict/unavailable/outcome-unknown;
3. сохранить immutable task coordinates/digest и continue-per-independent-target semantics;
4. не раскрыть private preparation args или protected content через retained/status/rebind paths;
5. не создавать новый административный backend, generic executor, SQL/shell/fetch escape hatch или новую Stage-6 зависимость;
6. добавить/обновить targeted tests, которые доказуемо воспроизводят каждый R2 до correction и закрывают его после correction;
7. просмотреть весь затронутый класс потребителей/fixtures на аналогичную ошибку, чтобы не передать следующий одиночный finding отдельным циклом.

## Author handoff

Лена не запускает coordinator CI/acceptance. После полного исправления и self-check она фиксирует:
- один stable exact #399 head;
- изменённые файлы и краткую связь каждого изменения с R2-01…R2-06;
- результаты собственных доступных source/test проверок;
- blast-radius census и фактически непроверенные части, если они есть.

После handoff Мира повторяет whole-feature/source review нового exact head и correction blast-radius. CI/acceptance разрешены только после SOURCE-CLEAN. Затем требуется новая независимая whole-feature проверка stable exact head.
