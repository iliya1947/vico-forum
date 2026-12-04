# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main; intermediate PRs superseded.
- Stable exact для текущего independent whole-feature review:
  `837f8b15e998cf0306b95d9dd378929450a423c2`.
- Активный следующий gate — независимая проверка Марка всего P0–P5 на этом exact head.
- Независимый reviewer устанавливает PASS/HOLD самостоятельно по текущему source-of-truth; результаты прошлых агентских review/correction/coordinator циклов не являются техническими предпосылками его вывода.
- Актуальное назначение и handoff contract — [WORKFLOW.md](WORKFLOW.md) и [stages/INDEPENDENT-WHOLE-FEATURE-R2-TASK.md](stages/INDEPENDENT-WHOLE-FEATURE-R2-TASK.md).

## Критерий завершения

Критерии всей feature — PLAN §14–18. После independent whole-feature PASS на том же stable exact head владелец выполняет merge #373. Затем P6 проверяет фактически опубликованный Pages/source SHA и выполняется отдельный documentation closeout. Independent HOLD возвращает полный подтверждённый blocker package координатору до любых исправлений.
