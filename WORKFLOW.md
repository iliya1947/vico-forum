Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**ChatGPT-control #399 — Final correction 6 / coordinator SOURCE-CLEAN.** Stable exact `50d787685748c40a881979b7ced53b3330f1306e`. Correction delta is one commit / one path `tests/browser/forum-control/check.py` (+3/-0): the local GitHub fixture now explicitly sends `Connection: close`, matching its existing HTTP/1.0 close-after-reply behavior. Independent pinned-source review confirmed the relevant CPython and KJ/workerd connection lifecycle; no production/domain source, timeout, assertion, fault flag, recovery semantic or acceptance route changed. Historical socket reuse was not packet-captured, but the source-level mismatch is real and explains the observed between-calls stall class. Current main `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc` differs from the package baseline only in `AGENT_LOGIC_ERRORS.md`. Stage 6 inactive.

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Stage C реализовал Лёва; coordinator checkpoint Миры — PASS.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Stage D implementation PR — #407, ветка `feature/chatgpt-forum-control-stage-d`, base `feature/chatgpt-forum-control-stage-c`; coordinator PASS на `28aba9411c47839258048fad5cec0ec25027ceed`.
- Stage E implementation PR — #408, ветка `feature/chatgpt-forum-control-stage-e`, base `feature/chatgpt-forum-control-stage-d`; coordinator PASS на `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`.
- Stage F implementation PR — #409, ветка `feature/chatgpt-forum-control-stage-f`, base `feature/chatgpt-forum-control-stage-e`; coordinator PASS на `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
- Stage G implementation PR — #411, ветка `feature/chatgpt-forum-control-stage-g`, base `feature/chatgpt-forum-control-stage-f`; setup head `adcb94ac63a9554425822c4e10bda9fb6e6f01a7`.
- Исходную реализацию Stage G выполнил Лёва; handoff exact head `85981e283e268b3ac3622a259ea28136e7fc540a`.
- Coordinator checkpoint G — **PASS** on `0fb128d554cd22b95ef0f33f71f1a162f4030c97`: exhaustive source review clean; CI `46720509588` SUCCESS; Forum-control acceptance `46720508680` SUCCESS; all 10 sibling connected/regression acceptance SUCCESS. G-F01–G-F13 closed.
- Stage H implementation PR — #415, ветка `feature/chatgpt-forum-control-stage-h`, base `feature/chatgpt-forum-control-stage-g`; author handoff head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
- Исходную реализацию Stage H выполнил Лёва, correction — Лена; coordinator PASS H на `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
- Stage I — #417, `feature/chatgpt-forum-control-stage-i`, base H; автор Лёва; coordinator PASS на `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.
6. Stage I coordinator checkpoint: **PASS** на exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Main CI `46957673938` — SUCCESS; Forum-control same-head rerun job `143742974312` — SUCCESS; все 12 фактически запущенных sibling acceptance — SUCCESS. Первый Forum-control attempt не воспроизвёлся; его точная нижележащая причина secret-safe harness не раскрывает.
7. Final correction predecessor `6ad83844780c81d7016752d651c1c7d2a8ecb907` был HOLD из-за FC-F02 (stale manual Move fixture).
8. Final corrected head `e6b02386a4c6f65e28376cd95919a42e0220e2fd`: **COORDINATOR PASS**. FC-F02 source-closed; CI `47030229458` SUCCESS; 21/21 applicable acceptance SUCCESS; failures отсутствуют.
9. Final correction 2 exact `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`: coordinator Pass 1/3 **PASS** for R2-01/R2-02. Source + blast-radius review found no new defect.
10. Final correction 2 Pass 2/3: **R2-03 PASS; R2-05 HOLD / R2-05-F01**. Durable account causal failure now owns a command row before causal/native admission, proven no-effect failure is persisted after rollback, replay remains terminal, later same-target step skips and independent bulk target continues. For R2-05, committed receipts expose `requestId` and status lookup recovers canonical target under fresh permission/rebind checks, but generic negative receipts intentionally/actually omit target both in stored `writeReceipt` and `readPublishedWrite`; task status therefore cannot identify the affected/attempted object for a finished negative step after private manifest loss.
11. Final correction 2 Pass 3/3 + cross-stage census: **R2-04 PASS; original R2-06 PASS; R2-06-F01 CONFIRMED**. R2-04 worst-case GitHub reconciliation is bounded by `maxReceiptGitHubSubrequests=21` and `taskProgressPageSize=2`, so at most 42 external GitHub fetches are used per status page, with eight reserved under the current Workers Free 50/request limit; pagination preserves exact coordinates and all callers/fixtures were checked for the two-step page. R2-06 poll-failure path now returns structured safe correlation and same-ID status recovery. Same-class census found initial-response loss for non-write requests still rethrows despite locally known UUID; outer MCP adapter replaces it with generic error, losing recovery correlation. Current main remained `34ba66a583c1920dec2483a3ac1f2a5cc62575e0` during that review. Aggregate source review complete: only R2-05-F01 and R2-06-F01 remained open; no CI run.
12. Final correction 3 exact `8300941444c1ba9599a381cc0cea77447c4340a9`: **COORDINATOR PASS**. Source/blast-radius review closed R2-05-F01 and R2-06-F01 with no new current-task defect. Coordinator runtime gate then ran on the same unchanged SHA: Main CI `47054967892` SUCCESS; all 21 applicable connected/browser acceptance workflows SUCCESS, including Forum-control local OAuth Chromium `47054968212`, AP-10 `47054968456`, SA08 `47054968283`, Forum structure `47054968272`, Complaints AccountState `47054968398` and the remaining applicable regression surfaces. Duplicate workflow events created by the two one-shot labels resolved as SKIPPED by design; failures and active runs are zero. Labels auto-cleared. Next gate is independent whole-feature review on this exact head.

## Следующий переход

**Следующая — Мира.** Coordinator runtime gate on unchanged exact `50d787685748c40a881979b7ced53b3330f1306e`: run applicable `run:ci` + `run:acceptance`, inspect the complete census, and specifically verify the full Forum-control flow no longer strands a registered row. If the same-class failure persists, stop and obtain bounded secret-safe per-hop evidence instead of another blind rerun. Stage 6 inactive.


## Независимая финальная проверка

Лёва участвовал в реализации G/H/I. Независимую финальную проверку A–I по назначению Миры выполнил Марк.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — final assembled review 5: **HOLD** on frozen #403 `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`. Лёва по обязательной квалификации подтвердил один residual той же F02-family: **FINAL-F02-R3**, healthy no-hit late `1→0` после правильной invalidation stale category деградирует в Search-only и теряет применимый D-31 creation path. Contextual Home сам по себе не defect. [Review 5](stages/user-ai/FINAL-COORDINATOR-REVIEW-5.md) · [Квалификация](stages/user-ai/FINAL-F02-LATE-FALLBACK-QUALIFICATION.md). Correction owner — Business-Лёва; coordinator CI не запускать до нового SOURCE-CLEAN.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — final review 5 HOLD / FINAL-F02-R3

- Implementation #403 `feature/user-ai-u1`, draft, frozen exact **`10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`**; 103 commits / 137 paths. Current main at closure — **`9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`**; later baseline changes are log-only and do not change User AI source.
- Business-Мира completed review 5 by exact lineage from full review 4 plus the complete one-commit correction delta, changed tests, reverse consumers and affected assembled invariants. [Full review](stages/user-ai/FINAL-COORDINATOR-REVIEW-5.md).
- Original FINAL-F02-R2 stale-category predicate is corrected: empty category is excluded from placement, explicit browse stays valid, and late `1→0` is detected.
- Per owner rule the remaining observation was not self-classified. Business-Лёва [qualified it](stages/user-ai/FINAL-F02-LATE-FALLBACK-QUALIFICATION.md) as a **current v1 defect**: healthy no-hit `1→0` can end Search-only after stale-card invalidation even though the same final snapshot can compute current Help/create. F01 currentness does not cancel D-31. Contextual Home alone is an accepted browse intermediary and is not the same defect.
- **FINAL-F02-R3 OPEN:** preserve/rebuild a current actionable placement path for that confirmed healthy no-hit late-`1→0` branch; stale category must stay suppressed. Preserve create deny/AP-10, explicit empty-category browse, nonempty category browse, contextual Home and all source-closed F01-R1/F03–F07 mechanisms.
- Correction owner — **Business-Лёва**. One bounded correction/self-check cycle only, no partial handoff. Same-class final-fallback scan + complete assembled author source/contract/blast-radius self-check, then one stable #403 head back to Business-Мира.
- Coordinator CI/acceptance intentionally not launched on `10de1d9`. Only new SOURCE-CLEAN review permits runtime; only coordinator PASS permits independent whole-feature review by a non-author. Stage 6, Task #1/#3 and final permanent docs PR remain separate.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: final review 5 HOLD on frozen #403 `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`; открыт один подтверждённый Лёвой residual **FINAL-F02-R3**. Следующая — Business-Лёва для bounded correction; затем Business-Мира повторяет SOURCE-CLEAN review. Task #1/#3 remain separate.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.


57. Final correction 5 coordinator source/blast-radius review on #399 exact `1341954ddbdc86672bc4de9388a7b863aaef2080`: **SOURCE-CLEAN**. Correction delta independently verified as one commit / one path `tests/browser/forum-control/worker-entry.ts` (+21/-5). FC5-01 PASS: the only newly created symptom Error in the caught transport branch now preserves the caught error as `cause`; neighboring caught-error branches either rethrow the same error or intentionally return a status without manufacturing a new error. FC5-02 PASS: pinned `pg@8.23.0` / `pg-pool@3.14.0` verified from repository lock state and upstream tagged source; `Pool.query` delegates to `Client.query(text, values, callback)` and settles/releases through that callback, while direct Client/PoolClient query without callback returns a Promise. The fixture now settles exactly the supplied completion channel for both category failure and retained-result substitution. Canonical read_category uses Pool.query; structure preparation uses connected Client promise queries; retained payload read is compatible with the Promise branch. Same-class scan found no second replacement completion handler: neighboring database query spies are observation-only. R3-04 correlation/refusal/unknown semantics and R3-05 typed revalidation/withholding paths remain unchanged. Current main exactly `f40bc6e76cad778b2cf768e22d03c7d269beae61`; #399 head rechecked unchanged. No CI/acceptance run in this source-review step. Next gate: coordinator runtime on the same head; Stage 6 inactive.


58. Final correction 5 coordinator runtime gate on #399 exact `1341954ddbdc86672bc4de9388a7b863aaef2080`: **HOLD / FC6-01**. Main CI `47232531073` SUCCESS (checks + database; lint/typecheck PASS). 21 applicable acceptance first-run census = 20 SUCCESS + only Forum-control run `47232536130` FAILURE; two Manual controls SUCCESS; 22 opposite-label duplicates SKIPPED; labels auto-cleared. FC5-01 runtime-closed by lint success. FC5-02 runtime-closed because both Forum-control attempts pass `r3-native-revalidation-outage-and-recovery`. Initial Forum-control job `144703076696` ended with one registered-but-unaccepted row (11/10/10/10/10/10). After complete census and source diagnosis, one targeted same-head rerun job `144706285678` was executed; it independently failed later after `r2-nonwrite-poll-correlation`, again with exactly one registered-but-unaccepted row (20/19/19/19/19/19) and terminal-status-timeout. No third rerun. Confirmed current-task defect FC6-01: repository/local private-GitHub acceptance lifecycle can strand a valid ordinary request after durable registration. Exact lower-level loopback transport stall cause is not established by secret-safe logs; production/domain defect is not proven. Concurrent sibling load and one-off runner incident were ruled out as sufficient explanations by isolated rerun; failure point moved, so one canonical reader is not implicated. Aggregate correction package [FINAL-CORRECTION-6](stages/FINAL-CORRECTION-6.md) assigned to Лена. Head/main rechecked unchanged; Stage 6 inactive.
