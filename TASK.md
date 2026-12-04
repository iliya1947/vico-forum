# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Technical plan — PLAN.md.
- P0–P5 stacked implementation assembled into final first implementation [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Initial whole-feature coordinator review/gates passed on old head, then independent Mark review returned HOLD. Correction chain culminated in R2 exact `f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`.
- Mira completed renewed Part 1 full correction source recheck PASS and Part 2 whole-feature source/blast-radius PASS.
- Fresh Part 3 gates on `f2b8443b…` completed **HOLD**: 22/24 applicable non-skipped workflow runs SUCCESS; two confirmed current-task blockers remain — FC-GATE-F01 BFCache acceptance misclassifies browser-local `blob:` as network egress, FC-GATE-F02 corrected publication test has two lint errors.
- Лена внесла [оба gate corrections](stages/FINAL-CORRECTION-GATES-R1.md) на exact `fbea5ba11317b64b62a7316f42cb12161a7a82eb`; correction review и full fresh gates pending. HOLD сохраняется.
- Current assignments/route: [WORKFLOW.md](WORKFLOW.md). Gate evidence: [stages/FINAL-CORRECTION-COORDINATOR-PART3.md](stages/FINAL-CORRECTION-COORDINATOR-PART3.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После corrected full gates PASS нужен independent whole-feature PASS Марка на том же stable exact head. Затем owner merge, P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни prior bounded/coordinator PASS не заменяют эти gates.
