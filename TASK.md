# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Technical plan — PLAN.md.
- Все P0–P5 checkpoints coordinator PASS; accepted stack assembled into final first implementation [#373](https://github.com/iliya1947/vico-forum/pull/373), exact `e5159bc6a460da04813ba8ed52717d9a05602ca9`, target main. Intermediate PRs superseded; main preserved/unmerged.
- **Активно: final whole-feature review → Мира.** Лёва завершил final author self-check с явным existing UI/UX observation (responsive 238/240; two failures reproduced on unchanged main).
- Current assignments/route: [WORKFLOW.md](WORKFLOW.md); exact evidence/limits: [stages/FINAL-ASSEMBLY.md](stages/FINAL-ASSEMBLY.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. Следуют whole-feature source review Миры и fresh exact-head gates, независимая technical review другим назначенным reviewer (Лёва — автор P4/P5 и assembler), owner merge, затем P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни prior bounded-stage PASS не заменяют эти gates.
