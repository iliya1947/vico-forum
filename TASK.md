# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR: #369, не merge.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 implementation: Draft #385.
- P2 принят через **B11** exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`; CI `46510432262` — checks/database SUCCESS, 285/285 test files, 3615/3615 tests.
- Активно: **P2-B12 coordinator checkpoint → Мира**. Corrected exact `29288c7a49422cb40c48ab56150a09acbd45b4f3`; accepted parent B11 `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- Оставшаяся последовательность P2 фиксирована в [WORKFLOW.md](WORKFLOW.md): B12 → B13 → B14 → B15 → whole-P2 gate → P3.
- P3 не начат. Production/deploy/Stage 6 в эту задачу не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
