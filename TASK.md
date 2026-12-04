# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Stable exact `3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`: Лёва завершил unified R2-F01–R2-F04 correction/self-check.
- Мира завершила полный corrected-head source/blast review: **PASS**, open current-task source findings 0.
- Следующий отдельный gate — fresh coordinator CI + acceptance на этом exact head.
- Текущее назначение и дальнейший маршрут — [WORKFLOW.md](WORKFLOW.md).

## Критерий завершения

После fresh coordinator PASS требуется новая independent whole-feature проверка на том же stable exact head. Только independent PASS разрешает owner merge #373; после merge выполняется P6 published Pages/source-SHA smoke и отдельный documentation closeout.
