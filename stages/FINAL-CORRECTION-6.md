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

## Author result — transport protocol correction / coordinator pending

Implementation #399 stable exact `50d787685748c40a881979b7ced53b3330f1306e` (one commit, only `tests/browser/forum-control/check.py`, +3/-0). Main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc` differs from the package baseline only in AGENT_LOGIC_ERRORS.md.

### Confirmed mechanism and correction

- The local Python GitHub server's single reply helper uses BaseHTTPRequestHandler's default HTTP/1.0, sends Content-Length, then closes the TCP connection without an explicit Connection: close. The helper is identical on the prior coordinator-accepted `8300941` head; hence prior successes do not eliminate an intermittent reuse race. This is not a claim that HTTP/1.0 itself is invalid.
- Pinned lock: Miniflare 5.20260908.0-alpha, workerd 1.20260908.1. [Miniflare core composition](https://github.com/cloudflare/workers-sdk/blob/miniflare@5.20260908.0-alpha/packages/miniflare/src/plugins/core/index.ts) and [outbound interceptor](https://github.com/cloudflare/workers-sdk/blob/miniflare@5.20260908.0-alpha/packages/miniflare/src/workers/core/outbound.worker.ts) route ordinary local HTTP fetch to the internet network service, which allows private addresses. [workerd server](https://github.com/cloudflare/workerd/blob/v1.20260908.1/src/workerd/server/server.c%2B%2B) uses KJ newHttpClient; [dependency pin](https://github.com/cloudflare/workerd/blob/v1.20260908.1/build/deps/gen/deps.MODULE.bazel) is capnproto `7077d443af81e94ea923e41b9990f697058e3b56`.
- At that exact [KJ HTTP source](https://github.com/capnproto/capnproto/blob/7077d443af81e94ea923e41b9990f697058e3b56/c%2B%2B/src/kj/compat/http.c%2B%2B), response parsing discards the HTTP version after checking the prefix; the client marks closed immediately on explicit Connection: close, otherwise watches for EOF asynchronously. canReuse/getClient permits reuse until that close is observed. [Pinned settings](https://github.com/capnproto/capnproto/blob/7077d443af81e94ea923e41b9990f697058e3b56/c%2B%2B/src/kj/compat/http.h) default idleTimeout to five seconds. This creates a concrete protocol mismatch: the server has promised no keepalive, but the client can consider the closing socket reusable before EOF; successive search/identity/publication calls can fail before the request POST arrives. It fits both registered-before-acceptance observations, different request positions and prior intermittent success. The historic socket race itself was not captured in either failure; exact historical causality remains unverified.
- Corrected the common reply helper to explicitly send Connection: close. This is the existing server connection behavior, not a change to application execution, a retry, or a different transport. KJ now receives the close signal before considering reuse.
- Focused local socket experiment (Python 3.13.5, copied exact reply helper, not the full fixture): predecessor actually emits HTTP/1.0 without explicit close and EOF; corrected emits explicit close and EOF. Corrected GET/POST x five actual fixture statuses (200, 201, 500, 502, 503) 10/10: unchanged status, valid Content-Length/JSON, explicit close. urllib.request's outbound webhook/Actions helper separately supplies Connection: close already. No full pinned workerd/DB/Chromium run available locally; the package registry is inaccessible in this container.

### Same-class lifecycle self-check

- Request registration, identity/search/find, opaque publication, webhook HMAC/accept, claim/execute, receipt verification/publication all unchanged. All fixture GitHub normal/error responses share the corrected helper; no other direct response-writing sites.
- Checked first lost initial POST ACK, installation-token fault, R2 held deliveries/poll failure/initial loss, write/receipt ACK loss, Actions-only/race/held callback/recovery-scope controls and R3 held write/budget cases. Flags consumed on the original request or deliberately held for explicit same-ID delivery; fixture_lock is released before loopback webhook IO. No new confirmed same-class flag/lock defect.
- Ordinary pending/status observation remains observation-only; no retry, fallback, timeout, assertion or scenario changes. Exact reverse removal of the three lines restores predecessor check.py byte-for-byte; no other implementation path changed. FC5 error/callback fix and R3 typed outage/recovery retained.
- Correction source and local HTTP primitive verified; exact-runtime full flow remains unverified. Not a declaration of coordinator PASS or proof that every historical failure was caused by socket reuse. No GitHub CI/browser/connected acceptance run or analyzed by author. Stage 6 inactive. Next: Mira independent coordinator source/blast-radius review of this exact candidate, then applicable coordinator runtime if SOURCE-CLEAN. If same-class failure persists, do not rerun blindly or build further workarounds; obtain bounded secret-safe per-hop transport evidence before next correction.



## Coordinator review — SOURCE-CLEAN

Мира независимо проверила stable exact #399 `50d787685748c40a881979b7ced53b3330f1306e`.

- Delta: ровно один commit от `1341954ddbdc86672bc4de9388a7b863aaef2080`, один путь `tests/browser/forum-control/check.py`, +3/-0.
- CPython 3.13.5 source подтверждает: `BaseHTTPRequestHandler.protocol_version = "HTTP/1.0"`; connection по умолчанию закрывается, а explicit `Connection: close` также фиксирует `close_connection = True`.
- Repository lock подтверждает `miniflare@5.20260908.0-alpha` и `workerd@1.20260908.1`; workerd pin указывает на capnproto/KJ commit `7077d443af81e94ea923e41b9990f697058e3b56`.
- В этом KJ response parser проверяет только префикс `HTTP/` и не применяет HTTP/1.0 close-by-default semantics. Без response header `Connection: close` client запускает async EOF watcher; пока EOF не замечен, `canReuse()` может вернуть true и client может попасть обратно в pool. При `Connection: close` `closed = true` устанавливается сразу при разборе response headers, до повторного reuse.
- Это даёт проверяемую source-level causal chain для observed class: предыдущий local GitHub response завершён, следующий последовательный GitHub operation может попытаться использовать уже закрывающийся HTTP/1.0 socket и не дойти до следующего fixture endpoint. Перемещение failure point между attempts и прежние успешные runs совместимы с race.
- Точный socket event в исторических failed runs не был packet-captured, поэтому нельзя утверждать, что историческая причинность доказана прямым наблюдением. Но исправляемый protocol mismatch подтверждён независимо и локально; runtime gate проверит текущий exact head.
- В `check.py` нет второго direct response-writing path: все GitHub fixture success/error responses проходят через общий `reply()`. Добавление header не меняет status/body/Content-Length, не добавляет retry/fallback и не ослабляет assertions/timeouts.
- Production/domain source, MCP request/status path, GitHub/webhook execution route, R2-06 correlation/recovery, R3 outage/revalidation, FC5 callback/Promise fix и fault/drop flags не изменены.
- Старый coordinator-PASS head `8300941...` использовал тот же неявный-close helper; это не опровергает intermittent reuse race.
- Current main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc` отличается от package baseline только одной строкой в `AGENT_LOGIC_ERRORS.md`; релевантный код/контракты main не менялись.
- #399 head повторно проверен неизменным.

Итог: **SOURCE-CLEAN**, открытых current-task source findings нет. GitHub CI/browser/connected acceptance на этом corrected head ещё не запускались. Следующий отдельный gate — coordinator runtime на том же exact head. Если Forum-control снова проявит registered→unaccepted failure, не выполнять дополнительный blind rerun; сначала собрать bounded secret-safe per-hop transport evidence. Stage 6 inactive.


## Coordinator runtime — HOLD / FC7-01

Exact head `50d787685748c40a881979b7ced53b3330f1306e`.

- Main CI `47237811619`: SUCCESS.
- Primary 21 applicable acceptance: 20 SUCCESS, Forum-control `47237829431` FAILURE.
- Delayed label events produced a redundant duplicate wave; Forum-control `47238043463` independently failed at the same later assertion.
- FC6 protocol correction is no longer the current failure point: both attempts pass R3/R2 markers and complete the observed GitHub request→webhook 202→receipt→verify cycles through the failing region.
- New deterministic blocker is FC7-01, documented in [FINAL-CORRECTION-7](FINAL-CORRECTION-7.md): FC4 changed an ordinary page replay expectation from stale to denied even though only its emitted attachment continuation becomes denied after Hide.
- Production/domain defect not confirmed. No additional test trigger/rerun initiated after blocker confirmation. Stage 6 inactive.
