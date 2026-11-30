# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR: #369, не merge.
- Delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0: #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1: #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 implementation: Draft #385.
- Принятая P2-основа до Settings включительно: exact `3ec4586c9c50e079a733a46b82bf4d7fc07c6254`; B9 CI `46266552862` — checks/database SUCCESS, 282/282 test files и 3599/3599 tests PASS.
- Активно: **P2-B10 coordinator checkpoint → Мира**, corrected exact `103304000196880be6fefb4c73219e171c3fbbba`.
- Полная оставшаяся последовательность P2 заранее зафиксирована в [WORKFLOW.md](WORKFLOW.md); после каждого PASS следующий блок не определяется заново.
- P3 не начат. Production/deploy/Stage 6 в эту задачу не входят.

## Критерий завершения

Критерии всей feature и этапов определены PLAN §14–18. P2 завершается только после покрытия всех актуальных typed capabilities/current contexts и общего P2 gate. Затем маршрут уже задан PLAN: P3 → P4 → P5 → merge → P6.
