# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Stable exact `837f8b15e998cf0306b95d9dd378929450a423c2`: Лёва завершил единый test/harness correction FC-GATE-F04/F05. Runtime/product/PLAN/schema/dependencies не менялись.
- Local author checks: affected files 107/107, полный unit-набор 298 файлов / 3853 теста, normal full typecheck и targeted lint — PASS.
- Текущее назначение — Мира: source/blast-radius review и full fresh coordinator gates. Author PASS не заменяет coordinator/independent whole-feature review.
- Актуальные назначения: [WORKFLOW.md](WORKFLOW.md). Причины, diff и exact commands/results: [stages/FINAL-CORRECTION-GATES-R5.md](stages/FINAL-CORRECTION-GATES-R5.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После corrected full gates PASS нужен independent whole-feature PASS Марка на том же stable exact head. Затем owner merge, P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни prior bounded/coordinator PASS не заменяют эти gates.
