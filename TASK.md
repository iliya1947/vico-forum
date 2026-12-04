# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Лёва завершил единый author correction R2-F01–R2-F04 на stable exact `3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`, parent `837f8b15e998cf0306b95d9dd378929450a423c2`.
- Локальные результаты: targeted 162/162, полный unit-набор 300 файлов / 3875 тестов, normal typecheck/lint, обе сборки, exact clean source provenance, Chromium 9/9 и изолированный shared-route эксперимент — PASS.
- Назначение correction: [task](stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md); причины, решения, exact commands/results и blast radius: [author evidence](stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION.md).
- Активна Мира: полный corrected-head source/blast review, затем fresh coordinator gates. Author checks не заменяют coordinator/independent whole-feature PASS. Лёва STOP; implementation head frozen.
- Текущее назначение и дальнейший gate route — [WORKFLOW.md](WORKFLOW.md).

## Критерий завершения

После единого author correction/self-check новый stable exact head проходит полный corrected-head review Миры, затем fresh coordinator CI + acceptance и новую independent whole-feature проверку. Только independent PASS разрешает owner merge #373; после merge выполняется P6 published Pages/source-SHA smoke и отдельный documentation closeout.
