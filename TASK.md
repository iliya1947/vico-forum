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
- Активно: **P3 interaction matrix → Мира (fourth corrected-head checkpoint)**, Draft #412 exact `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`. Review part 1/3 passed for the complete fourth corrective diff. Review part 2/3 found seven additional current-P3 harness defects, P3-F34…P3-F40, in remaining `f.go()` route→DOM boundaries. Part 3/3 outside-contract review remains pending.
- Оставшаяся последовательность задачи фиксирована в [WORKFLOW.md](WORKFLOW.md): P3 → P4 → P5.
- P3 coordinator checkpoint HOLD. No CI is allowed until part 3/3 completes and the full resulting correction package is fixed/re-reviewed. P4/P5 не начаты. Production/deploy/Stage 6 в эту задачу не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
