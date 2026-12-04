# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Technical plan — PLAN.md.
- P0–P5 stacked implementation assembled into final first implementation [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Initial independent Mark review returned HOLD; correction chain subsequently addressed its findings and coordinator source reviews passed.
- Lena corrected FC-GATE-F01/F02 on exact `fbea5ba11317b64b62a7316f42cb12161a7a82eb`; Mira source/blast-radius review PASS.
- Full fresh primary acceptance on that head is **22/22 SUCCESS** and CI database is SUCCESS. CI checks fails at typecheck on one remaining current-task defect **FC-GATE-F03** in the preview action/loader server-delegate Request type contract after Wrangler type generation.
- FC-GATE-F01 (BFCache Blob observer) and FC-GATE-F02 (publication-test lint) are execution-level closed.
- Лена внесла [FC-GATE-F03 candidate](stages/FINAL-CORRECTION-GATES-R3.md) на exact `15b21a8c808cfadea842b994e43baddf332e6e42`. Source correction готова, но обязательная local execution verification заблокирована окружением; FC-GATE-F03 остаётся HOLD. Мира организует разрешение blocker.
- Current assignments/route: [WORKFLOW.md](WORKFLOW.md). Exact gate evidence: [stages/FINAL-CORRECTION-GATES-COORDINATOR-R2.md](stages/FINAL-CORRECTION-GATES-COORDINATOR-R2.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После corrected full gates PASS нужен independent whole-feature PASS Марка на том же stable exact head. Затем owner merge, P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни prior bounded/coordinator PASS не заменяют эти gates.
