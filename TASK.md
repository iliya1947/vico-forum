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
- Активно: **P3 interaction matrix → Мира (browser/connected acceptance gate)**, Draft #412 exact `8f1e204f4ec4a422e5313037655192782813af47`. Seventh corrected-head source/blast-radius review **PASS** and coordinator CI `46981365279` **PASS**: checks/database SUCCESS, **296/296 test files, 3834/3834 tests**, production Build/UI-preview Build/parity PASS. See `stages/P3-SEVENTH-CORRECTION.md`.
- Оставшаяся последовательность задачи фиксирована в [WORKFLOW.md](WORKFLOW.md): P3 → **P4 (Лёва)** → **P5 (Лёва)**.
- P3 coordinator checkpoint **HOLD** only for applicable browser/connected acceptance on the same exact head. CI gate is complete. Next allowed step is Mira-run `run:acceptance`; no P4 start before acceptance result and P3 coordinator PASS. После P3 coordinator PASS заранее назначен **Лёва на P4**, затем после P4 PASS — **Лёва на P5**. P4/P5 ещё не начаты. Production/deploy/Stage 6 в эту задачу не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
