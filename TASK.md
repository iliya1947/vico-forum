# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Stable exact `837f8b15e998cf0306b95d9dd378929450a423c2` прошёл author correction verification, Mira source/blast-radius review и полный fresh coordinator gate cycle.
- Fresh CI #10168: checks/database PASS; unit 298 файлов / 3853 теста PASS; production/preview builds, provenance, canonical Chromium, migration/schema checks PASS.
- Fresh acceptance: 22/22 applicable non-skipped workflows PASS; canonical UI preview #19 — 8/8 P4 cases, без page errors/unexpected network.
- Текущее продолжение — отдельная подготовка нейтральной independent whole-feature проверки Марка на том же stable exact head.
- Актуальные назначения: [WORKFLOW.md](WORKFLOW.md). Coordinator evidence: [stages/FINAL-CORRECTION-GATES-R5-EXECUTION.md](stages/FINAL-CORRECTION-GATES-R5-EXECUTION.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После coordinator PASS нужен independent whole-feature PASS Марка на том же stable exact head. Затем owner merge, P6 deployed Pages/source-SHA smoke и отдельный documentation closeout. Ни self-check, ни coordinator PASS сами по себе не заменяют independent review, owner merge и P6.
