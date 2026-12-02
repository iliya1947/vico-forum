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
- Активно: **P4 browser acceptance / anti-drift → Лёва; BLOCKED: Cloud execution environment unavailable.** P3 принят Мирой в [coordinator PASS](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210) на exact `8f1e204f4ec4a422e5313037655192782813af47`. P4 начат локально поверх этого head; implementation PR/head ещё не опубликован. Контекст, границы подтверждённых проверок и точный маршрут возобновления — `stages/P4-ACCEPTANCE.md`. P4 PASS не заявлен; P5 не начат.
- Оставшаяся последовательность задачи фиксирована в [WORKFLOW.md](WORKFLOW.md): P3 → **P4 (Лёва)** → **P5 (Лёва)**.
- P3 coordinator PASS зафиксирован Мирой; активен P4 (Лёва), временно заблокирован недоступной Cloud-средой. После авторской самопроверки P4 → Мира на coordinator gate; P5 (Лёва) только после P4 coordinator PASS. Production/deploy/Stage 6 в текущую реализацию не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
