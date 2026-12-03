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
