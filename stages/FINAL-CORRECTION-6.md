# Final correction 6 — connected acceptance transport lifecycle

Назначение файла — единый correction package после завершённого coordinator runtime gate Final correction 5.

Implementation PR: #399.
Failed exact head: `1341954ddbdc86672bc4de9388a7b863aaef2080`.
Current main при формировании пакета: `f40bc6e76cad778b2cf768e22d03c7d269beae61`.
Stage 6 inactive.

## Runtime gate result

Coordinator runtime запущен только после SOURCE-CLEAN Final correction 5.

Полный first-run census на том же exact head:
- Main CI `47232531073` — **SUCCESS**; jobs `checks` и `database` SUCCESS.
- Lint и typecheck — SUCCESS. Тем самым FC5-01 фактически runtime-closed.
- 21 применимый connected/browser acceptance: **20 SUCCESS, 1 FAILURE**.
- Единственный failure — `Forum control local OAuth Chromium acceptance`, run `47232536130`, initial job `144703076696`.
- 20 sibling acceptance workflows SUCCESS.
- Два Manual PR test controls SUCCESS.
- 22 дублирующих workflow от противоположного one-shot label завершились SKIPPED по штатным guards.
- Labels auto-cleared; active runs отсутствуют.

Forum-control initial attempt дошёл до `FORUM_CONTROL_BROWSER r3-native-revalidation-outage-and-recovery`. Значит FC5-02 фактически runtime-closed: прежний hang на category-outage query seam устранён.

После завершения всего census и диагностики без установленного source/product defect Мира сделала один targeted same-head rerun только failed job. Rerun job `144706285678` снова завершился FAILURE. Третьего rerun на неизменённом head не выполнять.

## FC6-01 — local private-GitHub acceptance path can strand a valid request at registered

Оба Forum-control attempts показывают один воспроизводимый класс blocker, но не одну фиксированную reader-точку.

Initial attempt:
- R3 outage/recovery marker пройден;
- затем browser flow остановился раньше `r2-nonwrite-poll-correlation`;
- финальное DB state: `registered=11 accepted=10 started=10 finished=10 published=10 read_ok=10`.

Targeted same-head rerun:
- R3 outage/recovery marker пройден;
- `r2-nonwrite-poll-correlation` тоже пройден;
- позже обычный positive-reader flow остановился на `terminal-status-timeout`;
- финальное DB state: `registered=20 accepted=19 started=19 finished=19 published=19 read_ok=19`.

В обоих случаях один durable request уже зарегистрирован, но не достигает accepted/started/finished. Для зависшего row canonical domain reader не начинает исполнение.

Source/log boundary установлен:
- обычный request идёт через реальный local MCP → Worker request/status route → disposable private-GitHub HTTP seam → webhook → canonical execution;
- на failed paths видны GitHub identity/search operations, после чего request остаётся registered;
- failure происходит в repository/local acceptance surface, а не в Stage-6 external environment;
- correction-5 query/caught-error изменения не являются причиной: их собственный R3 regression marker фактически проходит;
- concurrent sibling workflow pressure не является достаточным объяснением: targeted rerun выполнялся отдельно после завершения остальных runs и снова failed;
- единичный runner incident также не подтверждается: rerun выполнялся новым job на отдельном runner и снова failed;
- failure point перемещается между attempts, поэтому конкретный canonical reader как причина не подтверждён.

**Информация не проверена:** точная нижележащая причина loopback private-GitHub transport stall не раскрыта текущими secret-safe diagnostics. Production GitHub transport defect и production/domain defect не доказаны.

Классификация: **current-task repository/local acceptance-fixture defect**. Это не future/Stage-6 groundwork: обязательный whole-feature acceptance текущей задачи не может получить PASS.

## Correction scope

Исправить FC6-01 одним bounded correction cycle.

Требуемый результат:
1. Довести причину до проверяемой связи и устранить её в минимальном достаточном слое.
2. Длительный Forum-control browser flow не должен оставлять валидный ordinary request в `registered` без дальнейшего принятия из-за локального transport/fixture lifecycle.
3. Сохранить фактический ordinary MCP request/status route и disposable GitHub/webhook seam; acceptance не должен превращаться в fake-success.
4. Не ослаблять timeout, не skip-ать R2/R3 regression и не обходить GitHub/webhook путь прямым созданием terminal result.
5. Сохранить FC5 callback/Promise fix, caught-error cause и R3 unavailable/recovery semantics.
6. Сохранить R2-06 same-ID correlation/recovery semantics.
7. Production/domain code не расширять без отдельного доказанного production defect. Если такое доказательство появится, зафиксировать его до расширения correction scope.

## Required same-class self-check

До handoff проверить весь относящийся local lifecycle как один класс:
- request publication/search → local GitHub comment → webhook acceptance → execute → receipt publication;
- fault/drop/recovery flags и их очистку между фазами;
- status polling и terminal observation;
- local HTTP/Worker transport seams, способные оставить уже зарегистрированный row без acceptance;
- R2-06 initial-response-loss/poll-failure paths;
- R3 native revalidation outage/recovery paths;
- последующий positive reader flow.

Первый найденный локальный дефект не завершает self-check. Если в этом same-class scope найдены дополнительные current-task defects, закрыть их в том же correction cycle до handoff.

## Handoff criterion

Лена передаёт Мире один stable exact #399 head после:
- исправления FC6-01;
- полного source/blast-radius self-check correction diff и same-class lifecycle;
- подтверждения, что исправление не ослабляет acceptance и не активирует Stage 6.

В handoff указать:
- установленную первопричину и почему она объясняет оба failure attempts;
- изменённые пути;
- same-class scan result;
- отдельно, менялся ли production/domain source и на каком доказательстве.

Автор не запускает GitHub CI/browser/connected acceptance. Новый exact head сначала проходит самостоятельный coordinator source/blast-radius review Миры; только после SOURCE-CLEAN Мира запускает новый runtime gate.

Если корректное исправление требует пересмотра технического плана, остановиться и эскалировать Лёве, а не наращивать workaround.
