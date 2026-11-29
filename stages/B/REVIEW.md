Этот файл хранит coordinator review bounded Stage B ChatGPT-control.

# Stage B — coordinator review Миры

Статус: **PASS**

Implementation PR: **#402**  
Stable exact head: `9cca32e66474434abb690482598db4cd44bb3b06`  
Base: accepted Stage A `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`

## Проверенный scope

Stage B из принятого `PLAN.md`: один реальный Admin Overview проходит от tool через локальный GitHub webhook fixture и возвращается через receipt; внешних credentials нет; production ingress выключен штатной конфигурацией.

Source-level coordinator review охватил transport wire, GitHub App boundary, durable request/receipt state, Admin Overview reader/access, Worker composition, migration/runtime grants, DB scenarios и connected browser fixture.

## Source review

Подтверждённых security/scope findings в Stage-B реализации не найдено.

Проверено:
1. GitHub comment несёт только непрозрачные refs/ID и не может сам создать новую команду/actor/args.
2. HMAC проверяется на raw webhook body до parsing; repository/app/installation/bot/inbox binding закрыт.
3. Durable request/receipt state не допускает повторного read при duplicate/redelivery/lost ACK.
4. Revoked/foreign grant блокируется перед acceptance/execution/result release.
5. Status не запускает и не возобновляет операцию.
6. Production Worker без явной injected composition отвечает 404 на forum-control ingress.
7. Stage C+ и write path в Stage B не реализованы.

## B-F01 — закрыт

Предыдущий blocker: migration `0080` увеличил число применённых migration до 81, а `tests/database/migrations.test.ts` ожидал литерал 80.

Correction head `9cca32e66474434abb690482598db4cd44bb3b06` заменил литерал на независимый подсчёт numbered SQL migration files. На exact head подтверждено:
- 81 numbered SQL migration;
- 81 journal entry;
- последний tag `0080_forum_control_request`.

Полный CI `46175882665`: **PASS**.

Успешно прошли оба job, включая:
- frozen install;
- accepted migration history protection;
- lint/typecheck/tests/build/UI preview;
- migration metadata и Drizzle schema parity;
- clean PostgreSQL 17 migrations/constraints;
- production schema manifest parity;
- runtime privilege probes;
- split-authority provisioning;
- web credential diagnostics/recovery/bootstrap;
- Worker/Hyperdrive, Better Auth Complaints, SA04-J12 и SA05-2 smokes.

B-F01 закрыт.

## B-F02 — connected Stage-B acceptance failure

После зелёного CI Мира запустила `run:acceptance` на том же exact head.

Forum-control acceptance:
- workflow `Forum control local OAuth Chromium acceptance`;
- run `46176491366`;
- attempt 1 — **FAIL**;
- повтор того же failed job на неизменном head, attempt 2 — **FAIL**;
- оба раза падает шаг `Run local OAuth fixture through built Worker`.

Установленная граница:
1. `FORUM_CONTROL_BROWSER exact-owner-and-consent` проходит.
2. Следующий Stage-B checkpoint `FORUM_CONTROL_BROWSER canonical-overview-through-github-receipt` не достигается.
3. Следовательно воспроизводимый сбой находится после базового Stage-A Owner/consent flow и до завершения нового Stage-B GitHub/receipt сценария.
4. PostgreSQL service log не содержит DB error/constraint/deadlock/timeout для этого сбоя.
5. Текущий secret-safe browser harness намеренно скрывает внутреннее исключение, поэтому точная failing assertion/внутренняя причина этим evidence **не установлена**. Не приписывать причину по предположению.

Контроль общей регрессии:
- из 20 реально запущенных acceptance-наборов этого label-event **19 PASS**;
- единственный FAIL — Forum-control workflow;
- AP-10, SA01/03/04/05/06/07/08, Auth, Watch, Bookmarks, Mute/Block и другие затронутые connected-наборы зелёные.

B-F02 относится к текущему Stage B, потому что его обязательный результат — реальный Admin Overview через локальный GitHub webhook fixture с receipt — не подтверждён.

## Correction criterion

1. Локализовать точную причину B-F02 внутри bounded post-consent Stage-B path; при необходимости добавить только безопасные phase diagnostics без token/code/cookie/private payload.
2. Исправить подтверждённую причину без ослабления Owner/OAuth/HMAC/GitHub identity, replay/lost-ACK, receipt verification или production-off границ.
3. Сохранить обязательный lost-initial-POST-ACK + webhook/redelivery сценарий; не заменить его более слабой проверкой.
4. Выполнить source self-check correction и передать Мире новый stable exact head #402.
5. CI/acceptance запускает и анализирует Мира.
6. Stage C остаётся заблокирован до полного coordinator PASS Stage B.


## B-F02 diagnostic checkpoint — причина сужена

Diagnostic-only exact head: `fef456028d4b01ab68e4a7f920f632d7a29f16a4`.  
Targeted acceptance: `46195845942` — **FAIL**, как и ожидалось; это диагностический run, не correction PASS.

Безопасные установленные факты:
1. `exact-owner-and-consent` PASS.
2. `tools/list`, read-only write denial и выдача нового read+write+offline grant проходят; code exchange HTTP 200.
3. Вызов `read_admin_overview` возвращает `pending / registered`.
4. Десять последующих status polls остаются `pending / registered / transport=pending`.
5. Ни одного safe GitHub fixture marker не появилось: нет `github-installation-token`, `github-repository`, `github-inbox`, `github-find`, `github-published-request`, `webhook-send` или `github-*-error`.
6. Aggregate disposable DB probe после failure: `registered=1 accepted=0 started=0 finished=0 published=0 read_ok=0 denied=0 unavailable=0`.

Следствие, которое прямо следует из evidence: request durable-регистрируется, но цепочка не достигает ни первого HTTP обращения к локальному GitHub fixture, ни webhook acceptance. Значит текущий B-F02 находится **после DB registration и до первого наблюдаемого GitHub fixture HTTP request / accepted transition**. Admin Overview execution, receipt publication/readback и protected result release ещё не начинались и не могут быть причиной наблюдаемого failure.

Точная внутренняя причина внутри Worker→GitHub adapter/local-fetch стыка ещё не установлена. Лене сначала проверить этот стык и последний рабочий сопоставимый local transport path; исправлять только после подтверждения причины.


## Финальный coordinator cycle — PASS

Проверенный exact head: `8f60bc580fd6daea0f2c4caee78921385187236c`.

### B-F02 — закрыт

Подтверждённая причина: pinned Workers/workerd path отклонял `fetch(..., { redirect: "error" })` до фактического HTTP обращения. Это полностью объясняло ранее установленную цепочку: durable request был зарегистрирован, но local GitHub fixture не видел ни одного request.

Correction:
- GitHub adapter использует Workers-supported `redirect: "manual"`;
- redirect по-прежнему **не следует**: API helper принимает только точный ожидаемый status и fail-closed отклоняет любой 3xx;
- regression coverage проверяет 301/302/303/307/308 для installation-token, repository, inbox, publish/find/verify endpoints.

### Runtime evidence

Основной CI `46207488040`: **PASS** — оба jobs success, включая lint, typecheck, tests, builds, clean PostgreSQL 17, schema/Drizzle parity, runtime privilege/split-authority probes и Worker smokes.

Stage-B-specific acceptance `46207969717`: **PASS**.

Лог подтверждает обязательную цепочку:
1. exact Owner/consent PASS;
2. scoped tool/grant PASS;
3. GitHub App installation token/repository/inbox/find;
4. request publish;
5. webhook HTTP 202;
6. intentionally lost initial POST ACK;
7. request recovery/find без повторного read;
8. receipt publish + verify;
9. canonical Admin Overview returned as `read-ok`;
10. private marker присутствует в защищённой проекции;
11. foreign grant denial;
12. redelivery после завершения не повторяет read;
13. final `canonical-overview-through-github-receipt` PASS;
14. refresh/revoke и original-session termination PASS.

Все реально запущенные connected acceptance-наборы текущего head завершились без failure; duplicate label-event также завершился без failure.

## Итог

**Stage B PASS.**

Result из принятого `PLAN.md` выполнен: один реальный Admin Overview проходит от tool через локальный GitHub webhook fixture и возвращается через verified receipt; внешних credentials нет, production ingress штатно не активирован.

Stage C в этот checkpoint не входит. По прямому назначению владельца следующий Stage C должен быть передан Лёве только отдельным следующим переходом.
