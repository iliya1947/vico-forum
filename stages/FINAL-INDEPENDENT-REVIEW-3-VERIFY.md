# Mira verification — Final independent review 3

Назначение файла — проверка Мирой оснований findings R3 перед единым correction handoff.

Implementation PR: #399.
Exact reviewed head: `8300941444c1ba9599a381cc0cea77447c4340a9`.
Current main при проверке Block A: `a678051c0403d1734a2aab649b3458c987b4cf22`; после head, использованного Марком, main изменён только в `AGENT_LOGIC_ERRORS.md`, применимые кодовые/продуктовые контракты не менялись.

## Block A — R3-01…R3-03

### R3-01 — CONFIRMED, current-task defect

`prepare_task` повторно проверяет каждую inspection против одного текущего live state и строит `after` по пересекающимся dependencies, но не проверяет применимость следующего шага к состоянию, которое гарантированно создаст предыдущий шаг этой же задачи.

Для Complaint Case комбинация `decide_complaint -> set_complaint_priority_override` принимается на open Case: обе отдельные inspection валидны. После committed Decision causal reducer переводит Case в `resolved`; следующий priority override затем гарантированно становится неприменимым даже без внешнего изменения. Обратный порядок остаётся применимым.

Это нарушает принятый pre-confirmation contract: до подтверждения должны быть установлены применимость и существенные последствия конкретной задачи. Частичный результат из-за внешней гонки допустим, заранее известная внутренняя несовместимость шагов — нет.

### R3-02 — CONFIRMED, current-task defect

Canonical structure writer нормализует `name` через `validateStructureName(...).trim()`. Inspection/task artifact при этом сохраняет исходные args, а duplicate identity в `prepare_task` и `readPreparedTask` строится из `[op, step.args]` без writer-equivalent normalization.

Следствие: `create_category("Архив")` и `create_category("Архив ")` имеют разные task identities, но writer исполняет обе как имя `"Архив"`. Causal structure reducer сдвигает append position, поэтому обе операции могут пройти. Для `create_section` в одном родителе та же проблема. Это обход собственного `duplicate-task-step` invariant через синтаксически различный, но канонически эквивалентный input.

### R3-03 — CONFIRMED, current-task defect

`replace_role_grants` относится к high-impact Authorization. Preflight показывает `assignmentCount`, но он считает только явные строки `authz_user_roles`. Пользователь без строки получает built-in role `user` неявно и тоже изменит effective role grants при замене grants этой роли. Поэтому `assignmentCount=0` может сочетаться с широким фактическим воздействием.

Одновременно native authorization state содержит `explicitAssignment`, но `read_user_authorization` projection schema его не экспонирует. Model-facing read поэтому не различает raw implicit default-role selection и explicit assignment той же роли, хотя accepted PLAN требует точечные raw role/grants/overrides/effective permissions и high-impact Authorization должен объяснять существенный широкий эффект.

Нужна корректная model-facing семантика affected/default-role impact, не обязательно сохранение конкретного текущего поля `assignmentCount`.

## Block A result

R3-01, R3-02, R3-03 подтверждены как defects текущей ChatGPT-control задачи. Ни один не является Stage-6-only groundwork. Пересмотра принятого технического плана для их закрытия не требуется.

Correction handoff пока не формируется: обязательная coordinator verification R3-04…R3-08 ещё не завершена.

## Block B — R3-04…R3-06

### R3-04 — CONFIRMED, current-task defect

The ingress enforces the shared request budget before request decoding/registration. With `requestLimit === 0`, and likewise when `debitControlBudget(...)` returns false, the Worker returns HTTP 429 before any durable request row can exist.

The connected MCP transport treats every non-2xx response identically: `if (!response.ok) throw`. The outer `call()` catch then returns `outcome-unknown / transport-unavailable` with the locally generated UUID. Thus a proven pre-registration refusal is reported as an uncertain operation even though this particular request cannot have been registered.

The model-facing read schema already admits `unavailable`; the current direct budget test exercises only Worker HTTP 429 and does not verify the ordinary `tools/call` result.

This violates the accepted honest result contract. A known pre-registration budget refusal must remain distinguishable from a lost response after possible registration.

### R3-05 — CONFIRMED, current-task defect

For an already published protected read result, canonical revalidation executes a fresh reader. Any fresh outcome other than `read-ok` — including `unavailable` and `denied` — is converted to `stale / projection-changed`, exactly like a successful re-read whose projection actually differs.

Inspection/preparation/task-page revalidation is even coarser: `revalidateProjection` catches every exception and returns only boolean `false`; the caller then emits the same `stale / projection-changed`.

Therefore at least three materially different facts collapse into one assertion:
1. current source unavailable / could not be checked;
2. current access denied / protected result no longer releasable;
3. successful current read proved the object/projection changed.

The stored protected payload is correctly withheld on revalidation failure, but the reported reason is not factual. Current v1 requires honest denied/conflict/unavailable/unknown reporting and concrete established failure reasons.

### R3-06 — CONFIRMED, current-task defect

`read_measure` is not bounded independently of unrelated retained data:

- `detailForMeasure` first resolves the selected measure's subject, then calls `listForSubject`;
- `listForSubject -> readSubjectMeasures(..., size=undefined)` issues a query whose LIMIT parameter is NULL, so all measures of that user are loaded;
- every returned measure triggers its own restrictions query via `Promise.all(items.map(summary))`;
- only afterwards is the requested measure selected;
- the selected measure's entire `admin_history` is loaded ordered by position, while the forum-control reader truncates `timeline` to 200 only after the DB query has materialized every event.

So one point read has both unbounded data volume and O(number of unrelated measures) SQL fan-out.

`read_user_authorization` likewise calls native `readUserManagementState`, which loads all roles plus all role IDs holding the privileged permission before resolving one target user. The forum-control projection discards those role collections, so work/data for this point read grows with unrelated custom-role configuration without a model-facing need.

This is part of current v1, not a future optimization: the accepted PLAN requires bounded page/operation execution and measurable maximum ordinary-tool cost under the $0 gate. A point reader whose cost grows without a task-local bound cannot provide that guarantee.

The closure need not invent a second authorization or measures backend; it may use narrower native queries/readers, but the exact implementation is left to the implementer.

## Block B result

R3-04, R3-05 and R3-06 are CONFIRMED current-task defects. None requires Stage-6 activation or a revision of the accepted technical plan.

Confirmed so far: R3-01…R3-06.

Correction handoff remains blocked until Block C verifies R3-07/R3-08 and the final cross-stage census is complete.

## Block C — R3-07, R3-08

### R3-07 — CONFIRMED, current-task defect

Native Help Attention для pending duplicate appeal сохраняет два разных факта: у скрытой темы `topicTitle=""` и `topicUnavailable=true`. Обычный web UI использует `topicUnavailable` как authoritative distinction: показывает недоступную тему без ссылки и без заголовка.

Forum-control projection `read_attention_signals` поле `topicUnavailable` не включает. Кроме того, `topicTitle` относится к сокращаемому display text; при исчерпании descriptive budget заголовок видимой темы тоже может стать пустой строкой с `coverage=partial`.

Поэтому model-facing result не позволяет однозначно отличить скрытую тему от доступной темы с усечённым заголовком. Это потеря существующего native availability fact в текущем read scope.

### R3-08 — CONFIRMED, current-task defect

Target-specific Owner profile History возвращает `history.coverage` из `readNativeHistoryCoverage(targetId)`. При наличии moot measure appeal с недоказуемым terminal time там присутствует `moot-terminal-time-unproven` и count.

`read_owner_user_private_profile` сохраняет nested `history.coverage`, но возвращает обычный `resultPage` без `partial` по этому known gap. Generic forum-control read wrapper объявляет top-level `coverage=partial` только по `page.partial` или текстовому truncation.

Итог: один ответ может одновременно содержать доказанный gap в nested History и top-level `coverage=complete`. Это противоречит model-facing coverage semantics.

## Final cross-stage census

Проверены соседние пути тех же классов дефектов после R3-01…R3-08:

- dependent causal reducers Account/Measures/Complaints подтверждают, что R3-01 нельзя закрывать частным hard-code одного Complaint порядка: подготовка должна отклонять **детерминированно несовместимые** последовательности, когда planned predecessor effect сам делает successor неприменимым. Runtime causal/stale semantics для внешних гонок и реально неизвестных эффектов сохраняются;
- account/complaint inspection arguments уже проходят собственную canonical normalization до immutable artifact; подтверждённый raw-vs-writer identity gap R3-02 относится к structure-name path. Другого current-task blocker того же вида в проверенных соседних paths не установлено;
- revalidation/status paths сверены с R3-04/R3-05: новых отдельных классов текущего дефекта сверх уже подтверждённых не установлено;
- point-read boundedness и projection/coverage consumers просмотрены на соседние очевидные повторы.

### R3-C01 — CONFIRMED, additional current-task defect found by coordinator census

Global `read_owner_history` / `read_owner_event_log` helper устанавливает `page.partial` как `Boolean(page.coverage?.length)`.

Native `PostgresOwnerSa02History.readTimeline` при применимом native coverage source вызывает `readNativeHistoryCoverage`. Эта функция возвращает массив с одной записью `{reason:"moot-terminal-time-unproven", count}` даже когда `count === "0"`.

Следствие: наличие самой coverage metadata ошибочно превращается в `coverage=partial` при **нулевом** доказанном gap. Это зеркальная ошибка R3-08: private profile занижает partial при ненулевом gap, global Owner History завышает partial при нулевом gap.

Критерий закрытия: top-level partial должен следовать фактическому ненулевому gap/неполноте, а не наличию metadata container; reason/count должны сохраняться. `count=0` => complete при отсутствии иных причин partial, `count>0` => partial.

## Coordinator verification result

Полный coordinator verification independent review 3 завершён на exact `8300941444c1ba9599a381cc0cea77447c4340a9`.

- R3-01…R3-08: **все CONFIRMED current-task defects**.
- R3-C01: **CONFIRMED additional current-task defect**, найденный финальным coordinator census.
- Итого: **9 confirmed current-task defects**.
- Future/Stage-6-only findings в correction package не входят.
- Пересмотр принятого `PLAN.md` не требуется.
- Других подтверждённых current-task defects по проверенному cross-stage census не установлено.

Correction handoff ещё не выполнен. Следующий отдельный шаг — сформировать один aggregate correction package по всем девяти defects и передать его одному реализатору.
