# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Technical plan — PLAN.md.
- Все P0–P5 checkpoints coordinator PASS; accepted stack assembled into final first implementation [#373](https://github.com/iliya1947/vico-forum/pull/373), exact `e5159bc6a460da04813ba8ed52717d9a05602ca9`, target main. Intermediate PRs superseded; main preserved/unmerged.
- Whole-feature coordinator review Миры и fresh exact-head gates завершены PASS. Марк завершил независимую проверку с **HOLD**. Мира классифицировала 11 обязательных defects; Лена передала [единый correction package](stages/FINAL-CORRECTION.md) на exact `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`. Мира на Part 1 выявила FC-R1-F01/F02; Лена передала [единый R1 correction package](stages/FINAL-CORRECTION-R1.md) на exact `8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`. Мира на повторном Part 1 закрыла F01/F02 и вернула FC-R1-F03. Лена передала [R2 correction](stages/FINAL-CORRECTION-R2.md) на exact `f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`. Повторный полный coordinator Part 1, Part 2 и fresh gates pending; HOLD сохраняется.
- Current assignments/route: [WORKFLOW.md](WORKFLOW.md); exact evidence/limits: [stages/FINAL-ASSEMBLY.md](stages/FINAL-ASSEMBLY.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После independent PASS Марка следуют owner merge, затем P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни prior bounded-stage/coordinator PASS не заменяют независимый финальный gate.
