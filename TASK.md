# TASK.md — UI progress preview на общем коде форума

## Цель

Сделать UI progress preview, который запускает в браузере **реальные UI/routes/loaders/actions/application handlers текущего форума** с внутренней тестовой инфраструктурой из репозитория.

Канонический технический документ задачи — [PLAN.md](PLAN.md). Концепция D-06–D-09 принята: для использования достаточно GitHub + браузера; product UI/logic не дублируются; внешние БД/Worker/provider credentials не требуются; durable save необязателен, минимальный transient state разрешён для связного UI flow.

## Текущий статус

- Service PR #369, не merge. Канонический technical plan — PLAN.md.
- P0–P5 собраны в [#373](https://github.com/iliya1947/vico-forum/pull/373), target main.
- Stable exact `3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60` прошёл unified R2 correction/self-check, полный corrected-head review Миры и fresh coordinator CI + acceptance.
- Fresh CI #10171: checks/database PASS; unit **300 файлов / 3875 тестов PASS**; production/preview builds, provenance, canonical Chromium, migration/schema checks PASS.
- Fresh acceptance: **22/22 applicable non-skipped workflows PASS**; canonical UI preview #21 — **9/9**, без page errors/unexpected network.
- Independent R3 review returned HOLD; Mira confirmed R3-F01–F04, excluded F05. Lena transferred [unified source correction](stages/INDEPENDENT-WHOLE-FEATURE-R3-CORRECTION.md) at exact `91cf4b0387b03549e346e2d745614a3e1cbf32d5`. Local execution verification unavailable; Mira resolves outstanding applicable checks and conducts full corrected-head review before fresh gates.
- Лёва реализовывал correction и не может быть независимым reviewer этого head.
- R3 source/blast review accepted F01–F04; coordinator execution gate returned R3-G01/G02. Lena supplied [unified correction candidate](stages/INDEPENDENT-WHOLE-FEATURE-R3-EXECUTION-CORRECTION.md) at `806f5454206055158ac0d3aed9d9b00121d22223`. Causal reproduction and targeted execution verification still blocked; Mira arranges resolution before gate closure.
- Independent R4 HOLD: four current-task defects confirmed. Lena supplied [unified R4 correction candidate](stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION.md) at `7ec3c5d212bc3e0686915bd819a9bc117d056bbf`; applicable execution verification and complete corrected-head review pending.
- R4 corrected-head review confirmed source closure of F01–F04 and returned R4-C01 (all current accepted auth/account mail flows). Lena supplied [unified R4-C01 candidate](stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION-R2.md) at `9206ffe586479c1149f4409e4222490507a78136`; applicable verification and full corrected-head review pending.
- Предыдущие B/R-проходы не считаются нормальной полной whole-feature проверкой. Новая независимая полная проверка R0–R18 выполняется по `stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`; её текущее состояние — в WORKFLOW.md.
- Актуальный маршрут — [WORKFLOW.md](WORKFLOW.md).

## Критерий завершения

После полного whole-feature review Миры и independent whole-feature PASS на том же stable exact head Мира запускает и подтверждает применимые CI/checks и browser/connected acceptance по актуальному `AGENTS.md`. Только после их PASS владелец выполняет merge #373. Затем P6 проверяет фактически опубликованный Pages/source SHA и выполняется отдельный documentation closeout. Independent HOLD возвращает полный подтверждённый blocker package координатору до любых исправлений.
