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
- **P2 whole-stage coordinator PASS** exact `57637a768ce71161289b20c7e088a9e54c19b015`; CI `46567840604` — checks/database SUCCESS, 291/291 test files, 3655/3655 tests, production/UI-preview builds PASS.
- Активно: **P3 interaction matrix → Лена (coordinator HOLD Typecheck correction)**, Draft #412 exact `93cdc8c4b20c2f6cdd56f8d21f720681c71515f6`. CI `46765082339`: Lint SUCCESS, database SUCCESS, Typecheck FAILURE with 240 diagnostics fully reduced to five current P3 root causes; downstream Test/build skipped.
- Оставшаяся последовательность задачи фиксирована в [WORKFLOW.md](WORKFLOW.md): P3 → P4 → P5.
- P3 coordinator checkpoint HOLD pending Lena Typecheck correction and full same-head CI rerun; P4/P5 не начаты. Production/deploy/Stage 6 в эту задачу не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
