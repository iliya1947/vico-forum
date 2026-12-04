# Mira verification — Final independent review 4

Назначение файла — независимая coordinator-проверка findings R4-01–R4-04 Марка перед единым correction handoff.

Implementation PR: #399.
Exact reviewed head: `293c6f6075c6db0266fb5e55f6d070b514e532ce`.
Current main: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.
Stage 6 inactive.

## Итог

**R4-01–R4-04: 4/4 CONFIRMED current-task defects.**

Дополнительный same-class census завершён: пятого подтверждённого current-task finding не установлено. Пересмотр принятого `PLAN.md` не требуется. Ни один finding не является future/Stage-6 groundwork.

Одна граница отчёта Марка уточнена: backward compatibility с inspection artifacts, созданными **до будущего deploy исправления**, сейчас не является обязательным current closure — внешний канал ещё не активирован, Stage 6 paused. Это не снимает сам R4-01.

## R4-01 — CONFIRMED

Current planning path обязан фиксировать тот же конкретный параметр, который затем исполняет canonical writer.

Установленная цепочка:
- `preflight.normalizeInspectionArguments()` отдельно канонизирует account/complaint и только structure-name arguments; остальные forum operations проходят через `normalizeStructureInspectionArguments()`, который возвращает их без изменения.
- Inspection для locale/visibility/Help moderation валидирует нативным normalizer, но сохраняет исходные args.
- `prepare_task` строит duplicate identity из `[operation, step.args]`.
- Runtime execution затем канонизирует:
  - `correct_topic_title_locale`, `correct_post_locale` через `normalizeCorrectedSourceLocale`;
  - `hide_topic`, `restore_topic`, `hide_post`, `restore_post` через trimmed result `validateVisibilityCommand`;
  - `set_help_solution_moderation` outdated reason через NFKC/trim/whitespace collapse `normalizeHelpModerationReason`.

Следствие: синтаксически разные args могут описывать один доменный шаг, но пройти duplicate-task-step и попасть владельцу в immutable confirmation manifest как два разных шага.

Same-class census execution-side argument transforms:
- account, complaints и structure уже имеют planning normalizers;
- forum-specific transforms выше дают ровно семь затронутых operations;
- соседние Help signal/duplicate outcomes используют exact enums/IDs и не дали второго normalization mismatch.

Классификация: **current-task defect** — нарушает конкретность/каноничность подтверждаемой задачи и duplicate semantics v1.

Current closure должен согласовать inspection → manifest/identity → execution для новых/current artifacts и проверить все семь operations. Отдельная поддержка artifacts, сохранённых старой версией через будущий deploy, сейчас не обязательна.

## R4-02 — CONFIRMED

В `overview-ingress.server.ts` для `read_task_status` выполняется `inspectTaskProgress(taskId, grant)` **до** `register()`. Если у task уже существует хотя бы одна command row, ingress сразу возвращает `taskProgress(...)`.

Установленные последствия:
- observation `requestId` этого read не записывается в `forum_control_request`;
- повтор того же UUID с другим task/cursor не проходит обычный digest conflict path;
- при потере fast-path response MCP сохраняет локально созданный UUID, но `read_request_status` не может найти его;
- `taskProgress()` повторно проверяет admission/progress, но это не создаёт correlation row для самого read request.

До первой command row `inspectTaskProgress` возвращает null, поэтому тот же tool идёт через обычный `register()`; семантика requestId меняется в зависимости от состояния task.

Same-class scan ingress pre-registration branches: другого read-tool fast path, обходящего durable request registration, не установлено.

Классификация: **current-task defect** — нарушает действующий UUID/digest/replay/status correlation contract.

## R4-03 — CONFIRMED

В local MCP adapter `worker-entry.ts`:
- `deadline = Date.now() + 8000`;
- первый `await transport(...request...)` выполняется **до** любой проверки deadline;
- внутри polling loop deadline проверяется только между awaits;
- уже начатые `status`, recovery и re-delivery awaits не ограничены оставшимся общим временем.

GitHub client при этом ограничивает **каждый** внешний fetch собственным `AbortSignal.timeout(5000)`, а `find/publish` выполняют несколько последовательных token/repository/issue/comment запросов. Поэтому несколько индивидуально допустимых subrequests могут суммарно превысить заявленный общий 8-second synchronous wait.

Это подтверждает класс Марка без необходимости live GitHub timing.

Same-class scope: общий `call()` обслуживает reads, inspections, planning и writes, поэтому это один cross-cutting wait-budget defect, а не отдельные findings по tool names. Separate status tool не использует этот polling loop.

Классификация: **current-task repository/local-acceptance defect**. Это не утверждение о deployed Site latency: реальная Site/platform acceptance остаётся Stage 6. Но текущая repository acceptance обязана честно моделировать bounded synchronous tool wait.

## R4-04 — CONFIRMED

Native `OwnerOverview` содержит независимые:
- `recentUnavailable`;
- `sampleCoverageUnavailable`;
- `recording`;
- `terminalCoverage`.

`PostgresOwnerOverview.readCurrent()` реально устанавливает первые два флага. Источники `recent` и `sample-coverage` не входят в `areaSources`, поэтому их отказ сам по себе не меняет area status.

Forum-control projection:
- передаёт `recentUnavailable` в `flattenMonitors`, но generic safe filter отбрасывает любой key, совпавший с `/recent/i`, поэтому этот безопасный boolean исчезает;
- `sampleCoverageUnavailable` вообще не передаётся в flatten input;
- top-level `partial` затем зависит от `monitors.partial` и area truncation/status, поэтому оба отказа могут остаться `partial:false`.

Same-class OwnerOverview flag census:
- `recording` передаётся;
- `terminalCoverage` передаётся и его degraded/limited statuses участвуют в partial;
- дополнительных explicit coverage/unavailability flags в `OwnerOverview` нет.

Классификация: **current-task defect** — v1 прямо включает Super-admin Overview/Monitoring и требует сохранять source/time/coverage/degradation facts.

## Correction boundary

Следующий отдельный шаг — сформировать один aggregate correction package по R4-01–R4-04.

Не расширять его:
- Stage 6 / live Site / production resources;
- backward compatibility старых pre-deploy inspection artifacts;
- новый generic executor или новые domain capabilities;
- несвязанные Monitoring/transport refactors.

После correction новый exact #399 head снова проходит полный coordinator source/blast-radius cycle до любого CI.
