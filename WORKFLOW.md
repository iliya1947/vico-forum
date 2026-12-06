Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**ChatGPT-control #399 — FULL REVIEW P0–P14 CLOSED / P15 NOT STARTED / HOLD.** Exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` and current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d` remained stable through P14. P14 performed a fresh 37/37 workflow census and established the finite later repository/local runtime set: main CI + 21 path-applicable acceptance workflows; no workflow was run. One external current-stage process finding is open: **P14-F01** — label-triggered CI and 17/21 applicable acceptance workflows default-checkout the PR merge ref, so their label results are not exact-head evidence under current AGENTS. A nonblocking exact-head route exists: CI's existing dispatch mode re-resolves/checks out the expected #399 head; the 17 existing acceptance workflows can be dispatched against the frozen feature branch after immediate head recheck; AUTH-02b, AUTH-05, Forum-control and Forum-structure F5/F6 explicitly checkout PR head under `run:acceptance`. The new Forum-control workflow is not dispatchable pre-merge because it is not yet on default branch, but its label route is exact-head-safe. Production/deploy/recovery workflows remain Stage 6 and are excluded from P18. Existing source/test findings P3-F01/F02, P4-F01/F02, P5-F01/F02, P7-F01, P10-F01, P13-F01/F02/F03/F04 remain open; P10-D01 is documentation drift. No correction handoff before P16. Independent review and CI/acceptance remain blocked. Результатов прошлой проверки не существует.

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

**Следующая — Мира (ChatGPT-control), только после команды разработчика:** P15 — полный fresh whole-feature seam matrix / current-main drift / 128-path closure. Повторно доказать, что все 128 changed paths и 33 reverse-consumer seam groups замкнуты на требования и уже проверенные P1–P14 контуры; проверить межконтурные цепочки, current-main drift и отсутствие непроверенного material blast radius. Нельзя использовать исторические PASS/old review как evidence. Не начинать P16, пока P15 не закрыт на 100%.

## Независимая финальная проверка

Лёва участвовал в реализации G/H/I. Независимую финальную проверку A–I по назначению Миры выполнил Марк.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — previous coordinator/independent review results are explicitly excluded from the evidence base by direct owner instruction. New strict full review is running from zero on frozen #403 exact `5f4e93397137d3b892f757422d57e3c49a52df59` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Sequential rule: point N must be 100% complete before N+1. **Points 1–10 are complete**: exact target/107-commit/139-path census; current process/product/technical contracts; 158 atomic requirements; exhaustive 139-path inventory; complete 55/55 production read + changed-control-flow audit; exhaustive reverse-consumer census with 196 new export surfaces, 27 legacy/integration surfaces, 47 localization keys, 15 CSS classes and 39 schema fields, `UNMAPPED=0`. Point 8 C1: `stages/user-ai/FULL-COMPLETE-REVIEW-C1.md`; point 9 C2: `stages/user-ai/FULL-COMPLETE-REVIEW-C2.md` (14/14 state-lifecycle subchecks). Point 10 UI/UX/a11y: `stages/user-ai/FULL-COMPLETE-REVIEW-UI-UX-A11Y.md` (19/19 source checks, 30/30 panel keys EN/RU/HE). Active point: **11 — localization full contour**. Previous Review 10 findings/verdicts do not close or direct any point of this review. New observations are not classified by Business-Мира; owner-rule qualification remains Business-Лёва only. Independent review and CI/acceptance remain blocked until the new source review reaches the applicable gate. Plan: `stages/user-ai/FULL-COMPLETE-REVIEW-PLAN.md`; requirements: `stages/user-ai/FULL-COMPLETE-REVIEW-REQUIREMENTS.md`; path ledger: `stages/user-ai/FULL-COMPLETE-REVIEW-PATH-INVENTORY.md`; production read: `stages/user-ai/FULL-COMPLETE-REVIEW-PRODUCTION-READ.md`; reverse consumers: `stages/user-ai/FULL-COMPLETE-REVIEW-REVERSE-CONSUMERS.md`.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — correction 5 / stable author handoff

- Единственный implementation merge target — draft **#403**, `feature/user-ai-u1`, stable exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**, current main **`9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`**; 104 commits / 137 paths.
- Business-Лёва исправил весь **FINAL-F02-R3** одним aggregate commit / 5 files. Здоровый no-hit late `1→0` возвращает current placement из того же final native snapshot; stale category не публикуется. Deny/AP-10/unavailable, contextual Home, explicit empty-category browse и закрытые F01-R1/F03–F07 сохранены. [Final author result / evidence / census / limits](stages/user-ai/FINAL-AUTHOR-RESULT.md).
- Assembled author source/contract/blast-radius self-check и same-class final-fallback scan завершены. Local unit **3619**, PostgreSQL **2158**, U2 **15/15**, U4/U5/U6, final types/lint/schema/build **PASS**. Это author evidence, coordinator closure нового head ещё нет; [review-5 HOLD](stages/user-ai/FINAL-COORDINATOR-REVIEW-5.md) относится к predecessor `10de1d9`.
- **Следующая — Business-Мира:** весь assembled review нового exact head → только SOURCE-CLEAN разрешает coordinator runtime → после PASS independent whole-feature reviewer-неавтор. Лёва автор и не eligible для independent review. Implementation frozen до нового correction package.
- GitHub CI/acceptance автор не запускал и не анализировал. #406/#410/#414/#416/#419 closed/superseded; Stage 6, Task #1/#3 и final permanent docs PR отдельно.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: correction 5 завершён, stable #403 **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`** передан Business-Мире для whole-feature review. [Author result](stages/user-ai/FINAL-AUTHOR-RESULT.md). Task #1/#3 remain separate.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.


57. Final correction 5 coordinator source/blast-radius review on #399 exact `1341954ddbdc86672bc4de9388a7b863aaef2080`: **SOURCE-CLEAN**. Correction delta independently verified as one commit / one path `tests/browser/forum-control/worker-entry.ts` (+21/-5). FC5-01 PASS: the only newly created symptom Error in the caught transport branch now preserves the caught error as `cause`; neighboring caught-error branches either rethrow the same error or intentionally return a status without manufacturing a new error. FC5-02 PASS: pinned `pg@8.23.0` / `pg-pool@3.14.0` verified from repository lock state and upstream tagged source; `Pool.query` delegates to `Client.query(text, values, callback)` and settles/releases through that callback, while direct Client/PoolClient query without callback returns a Promise. The fixture now settles exactly the supplied completion channel for both category failure and retained-result substitution. Canonical read_category uses Pool.query; structure preparation uses connected Client promise queries; retained payload read is compatible with the Promise branch. Same-class scan found no second replacement completion handler: neighboring database query spies are observation-only. R3-04 correlation/refusal/unknown semantics and R3-05 typed revalidation/withholding paths remain unchanged. Current main exactly `f40bc6e76cad778b2cf768e22d03c7d269beae61`; #399 head rechecked unchanged. No CI/acceptance run in this source-review step. Next gate: coordinator runtime on the same head; Stage 6 inactive.


58. Final correction 5 coordinator runtime gate on #399 exact `1341954ddbdc86672bc4de9388a7b863aaef2080`: **HOLD / FC6-01**. Main CI `47232531073` SUCCESS (checks + database; lint/typecheck PASS). 21 applicable acceptance first-run census = 20 SUCCESS + only Forum-control run `47232536130` FAILURE; two Manual controls SUCCESS; 22 opposite-label duplicates SKIPPED; labels auto-cleared. FC5-01 runtime-closed by lint success. FC5-02 runtime-closed because both Forum-control attempts pass `r3-native-revalidation-outage-and-recovery`. Initial Forum-control job `144703076696` ended with one registered-but-unaccepted row (11/10/10/10/10/10). After complete census and source diagnosis, one targeted same-head rerun job `144706285678` was executed; it independently failed later after `r2-nonwrite-poll-correlation`, again with exactly one registered-but-unaccepted row (20/19/19/19/19/19) and terminal-status-timeout. No third rerun. Confirmed current-task defect FC6-01: repository/local private-GitHub acceptance lifecycle can strand a valid ordinary request after durable registration. Exact lower-level loopback transport stall cause is not established by secret-safe logs; production/domain defect is not proven. Concurrent sibling load and one-off runner incident were ruled out as sufficient explanations by isolated rerun; failure point moved, so one canonical reader is not implicated. Aggregate correction package [FINAL-CORRECTION-6](stages/FINAL-CORRECTION-6.md) assigned to Лена. Head/main rechecked unchanged; Stage 6 inactive.


## User AI — review 6 in progress

- User AI: review 6 на stable #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`; FINAL-F02-R3 source-correct по coordinator correction/blast-radius pass. Business-Лёва завершил [квалификацию moreHref](stages/user-ai/FINAL-MORE-HREF-QUALIFICATION.md): **не дефект** указанного healthy no-hit replacement; D-31 current Help/create сохранён, обязательной same-term Search ссылки для каждого no-hit нет. Код не менялся. Следующая — Business-Мира: exact-head/current-main re-read и closure review 6; только её SOURCE-CLEAN допускает runtime. Task #1/#3 remain separate.
- Current work file: [FINAL-COORDINATOR-REVIEW-6.md](stages/user-ai/FINAL-COORDINATOR-REVIEW-6.md).


59. Final correction 6 coordinator runtime gate on #399 exact `50d787685748c40a881979b7ced53b3330f1306e`: **HOLD / FC7-01**. Main CI `47237811619` SUCCESS. Primary applicable acceptance census = 20 SUCCESS + Forum-control `47237829431` FAILURE. Delayed duplicate label delivery created an extra wave; duplicate Forum-control `47238043463` independently failed at the identical point, while duplicate control-workflow failures are label-removal 404 noise rather than implementation checks. Both Forum-control attempts pass the former FC6 registered→unaccepted transport-stall regions and complete private-GitHub request/webhook/receipt cycles. Deterministic failure is after `stage-g-native-measure-appeal-outcomes-replay`, before FC-F01 completion, with identical DB counters. Per-hop mapping localizes it to `assert_read_replay(first_split, first_split_args,...)` after hide_post. `first_split_args` is an ordinary post cursor, so fresh hidden-tombstone projection means stale/projection-changed; only `first_split_cursor` is the attachment continuation that must be denied. Coordinator-PASS head `8300941...` had the correct stale expectation; FC4 changed it incorrectly. Full same-class assert_read_replay census found no second current-task defect. Production/domain source remains correct; Stage 6 inactive. FC7 package assigned to Лена.


60. Final correction 7 coordinator source/blast-radius review on #399 exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`: **SOURCE-CLEAN**. Delta is one commit / one path `tests/browser/forum-control/check.py` (+5/-3). Exact patch restores the FC-F01 ordinary saved-page replay after Hide to `stale/projection-changed`; the two actual attachment-continuation checks are strengthened to require `denied/resource-unavailable`, no protected result and schema validation, including Hide→Restore ABA. The replay helper is unchanged. All 12 current assert_read_replay call sites were enumerated; only the intended FC-F01 call changed versus the already-reviewed FC6 head, so category outage/recovery, retained payload, Attention, protected inspection/prepare/status and user-list replay semantics remain unchanged. Compare confirms no production/domain file changed; FC5 worker fixture and FC6 Connection:close remain intact. Head/main rechecked stable. No CI/acceptance run in this source-review step. Next separate gate: coordinator runtime on the same exact head; Stage 6 inactive.


## User AI — final review 6 SOURCE-CLEAN

- Exact #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`; [review 6](stages/user-ai/FINAL-COORDINATOR-REVIEW-6.md).
- FINAL-F02-R3 source-closed; `moreHref` qualified non-defect by Business-Лёва.
- Next: coordinator runtime on the same exact head; Stage 6 inactive.


## User AI — coordinator PASS

- Exact #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`: SOURCE-CLEAN + CI/acceptance PASS. [Review 6](stages/user-ai/FINAL-COORDINATOR-REVIEW-6.md).
- CI #10163 SUCCESS; U2/U4/U5/U6 SUCCESS; full label-wave census 27 SUCCESS / 25 SKIPPED / 0 failures / 0 active.
- Next: independent whole-feature reviewer-неавтор. Stage 6 inactive.


## User AI — independent whole-feature review

- Final assembled implementation PR: #403 `feature/user-ai-u1`, frozen exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**, 104 commits / 137 paths.
- Business-Мира final review 6: **SOURCE-CLEAN**; coordinator runtime on same exact head: **PASS**. Main CI #10163 / `47244781965` SUCCESS; U2 `47244785465`, U4 `47244785579`, U5 `47244784943`, U6 `47244785622` SUCCESS; complete label-wave census 27 SUCCESS / 25 expected SKIPPED / 0 FAILURE / 0 active.
- Business-Лёва is ineligible for independent review because he authored U5/U6 and final corrections. Ада is also ineligible because she authored earlier assembled stages/corrections.
- Марк завершил независимую проверку U1–U6 на том же коммите. **Independent HOLD.** Четыре наблюдения переданы Бизнес-Мире. Следующий шаг — техническая квалификация с Бизнес-Лёвой по действующему правилу владельца. [Отчёт Марка](stages/user-ai/FINAL-INDEPENDENT-REVIEW.md).
- Stage 6 remains inactive. Task #1/#3 and permanent docs remain separate.


61. Final correction 7 coordinator runtime gate on #399 exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`: **COORDINATOR PASS**. Main CI `47244432985` (#10162) SUCCESS. Acceptance was deliberately triggered only after CI completed: one `run:acceptance` event, Manual PR test controls `47245143302` SUCCESS, 21/21 applicable acceptance workflows SUCCESS, opposite CI `47245143497` expected SKIPPED, failures/active zero and label auto-cleared. Forum-control `47245143301` (#72), job `144746405021`, SUCCESS. Log reaches R3 outage/recovery, R2 nonwrite correlation, all A–I markers, `fc-f01-native-attachment-continuation-and-privacy`, `final-read-addressability-and-role-pagination`, `final-positive-canonical-readers-57`, and `original-session-termination`. FC7-01 runtime-closed; FC6 transport correction also remains closed in this successful full run. Frozen exact head rechecked unchanged. Next gate: independent whole-feature review by non-author Ada; Stage 6 inactive.


63. Final independent review 4 coordinator verification complete on #399 exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`: **4/4 CONFIRMED** (R4-01 canonical planning args, R4-02 task-status observation correlation, R4-03 global MCP wait budget, R4-04 Super-admin Overview coverage flags). Same-class census found no fifth current-task defect. All four belong to current repository/local v1; none is future/Stage6. No PLAN revision required. Narrowing: compatibility with inspection artifacts created by a pre-correction deployed version is future rollout compatibility and not a mandatory current closure while Stage 6 is inactive. Next separate step is one aggregate correction package; no implementation assignment in this verification subtask.


64. Final correction 8: after full coordinator verification of independent R4 package, **R4-01–R4-04 assigned to Lena as one aggregate correction cycle**. Base exact #399 `293c6f6075c6db0266fb5e55f6d070b514e532ce`; no PLAN revision, no Stage6/future scope. R4-01 excludes compatibility with hypothetical old deployed inspection artifacts. R4-03 is repository/local MCP wait-boundary correction, not live Site acceptance. Lena must complete all four + same-class author blast-radius self-check before one handoff; coordinator CI/acceptance remain blocked until Mira SOURCE-CLEAN on the new exact head.


## User AI — retrospective finding audit завершён

По поручению владельца Business-Лёва завершил [ретроспективный аудит](stages/user-ai/FINDING-FAMILIES-RETROSPECTIVE-AUDIT.md), не меняя frozen #403 `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`. Полный census 16 families: A9 / B4 / C1 / D1 / E1; current defects A+B=13. Для обязательных 10: A6 / B1 / C1 / D1 / E1. Non-current C/D/E: два обязательных code-correction (U6-F01 scope cleanup, U6-F02 future bridge hardening) и один qualification-only (moreHref). Исторические источники/назначения и границы — в отчёте. #403 по-прежнему ожидает independent review Марка; аудит его не заменяет.


## User AI — independent HOLD / 4 observations qualified

- Frozen implementation remains #403 **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.
- Марк завершил independent whole-feature review U1–U6: **HOLD**, но передал **4 воспроизведённых наблюдения**, а не автоматически подтверждённые defects. [Independent review](stages/user-ai/FINAL-INDEPENDENT-REVIEW.md).
- По owner request **7403613287** Business-Лёва завершил [четыре отдельных qualification verdict](stages/user-ai/FINAL-INDEPENDENT-QUALIFICATION.md): **4/4 current defects, 0 non-defects/future-readiness**. Native PG rollover и controlled action/store cases воспроизведены. Open it verdict ограничен одной однозначной topic-card и существующим selected-value continuation, не general anaphora. Implementation не менялся.
- Следующая — Business-Мира: один bounded correction package и назначение исполнителя по всем четырём verdict. До нового назначения — no implementation change/CI rerun/Stage 6. Independent HOLD remains unresolved, owner merge blocked.


## User AI — independent HOLD / correction assigned

- Frozen base #403: **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.
- Марк independent review: HOLD with 4 reproduced observations.
- Business-Лёва mandatory qualification: **4/4 current v1 defects; 0 non-defects; 0 future-readiness**. [Qualification](stages/user-ai/FINAL-INDEPENDENT-QUALIFICATION.md).
- One aggregate bounded correction package assigned to **Business-Лёва**: [FINAL-INDEPENDENT-CORRECTION.md](stages/user-ai/FINAL-INDEPENDENT-CORRECTION.md).
- Scope only: midnight budget rollover; ordinary visible reply in topic summary; unique-result `Open it` identity; explicit response-language summary override.
- No partial handoff, no Stage-6 activation, no Task #1/#3, no unrelated hardening.
- After one stable corrected #403 head: Business-Мира source/contract/blast-radius review → coordinator runtime if SOURCE-CLEAN → repeat independent whole-feature review by Марк. Owner merge blocked until independent PASS.


65. Final correction 8 coordinator source/blast-radius review: **SOURCE-CLEAN** on #399 exact `f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`, current main `6804f7c279e54f82b4c310e04e9e7f6ec2883212`. All 17 correction paths plus relevant unchanged consumers were reviewed. R4-01: seven canonical planning argument families converge with native execution and persisted manifests reject noncanonical forms; account/complaint/structure paths preserved. R4-02: task-progress observations are durably UUID/digest-bound yet non-deliverable/non-claimable, status recomputes only freshly admitted receipt progress, cursor and permission boundaries remain bound, and no second pre-registration read bypass remains. R4-03: one absolute 8s adapter transport budget covers initial request, sleeps, status, recovery and same-ID redelivery while preserving last proven correlation/state; no late adapter operation is newly started. R4-04: only the two explicit safe native coverage booleans are exposed and force partial coverage; raw retained History/sample content remains excluded. Cross-consumer schema/cursor/fixture census found no additional current-task mismatch. No migrations/dependencies/production config/Stage6 changes. **No coordinator CI/acceptance was run in this source-review step.**


## User AI — FC-I01–I04 author handoff

- Business-Лёва завершил весь назначенный independent correction package одним commit #403 **`71880f6bf693e6c99519ad8512e63b79570cf267`**: 9 files, +337/-16; cumulative 105 commits / 139 paths.
- Source/contract/blast-radius и same-class pass повторены для всего assembled U1–U6. Local unit3649 / PG2165 / U2 15-of-15 / U4/U5/U6 / final types/schema/build и lint PASS. U6 unchanged corpus66, EN/RU/HE22 each; actual-panel response-language supplement PASS.
- [Full author evidence, differential baseline, inventory, census, limits](stages/user-ai/FINAL-AUTHOR-RESULT.md). Первоначальный U2 wrapper error раскрыт, полный frozen-wrapper повтор PASS; implementation tree не менялся.
- Следующая — **Business-Мира**: complete affected-source/contract/blast-radius review exact head. Только SOURCE-CLEAN разрешает coordinator CI + applicable acceptance; только coordinator PASS — repeat independent whole-feature **Марк** того же head. Author не присваивает SOURCE-CLEAN/PASS.
- Stage 6 inactive; Task №1/№3 и permanent product/runtime docs не менялись. Owner merge остаётся blocked до independent PASS.


66. Final correction 8 coordinator runtime gate on #399 exact `f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`: **HOLD / Final correction 9 required**. CI `47299664012` completed FAILURE; acceptance not triggered. Checks job `144927747268`: lint had only an unrelated warning, then typecheck deterministically failed in new R4-04 `stage-c-contract.test.ts` terminalCoverage union (FC9-01); downstream checks after typecheck are therefore unverified. Database job `144927746664`: 127/128 files and 2125/2128 tests PASS; exactly 3 failures in `tests/database/forum-admin-history.test.ts`, all stale manual persisted-manifest fixtures rejected by the intended R4-01 canonicality gate (FC9-02). Production inspection/preflight normalization remains the intended source of canonical persisted args; no production-domain regression proven. Full available failure census completed before handoff. Labels auto-cleared; no rerun on unchanged head. Aggregate package assigned to Лена. [Package](stages/FINAL-CORRECTION-9.md).


## User AI — review 7 HOLD / residual FC-I01 correction active

- #403 frozen exact **`71880f6bf693e6c99519ad8512e63b79570cf267`**, 105 commits / 139 paths; current main `973f808146b25559d1f1f04fb8b51bf538dbebe8`, with User-AI-relevant drift log-only.
- Business-Мира completed the affected source/contract/blast-radius review. FC-I02/FC-I03/FC-I04 are source-clean; the original FC-I01 reserve-before-midnight/startDispatch-after-midnight path is closed.
- Business-Лёва completed mandatory qualification of the remaining post-CAS seam and returned **current v1 defect (A), residual of the same FC-I01 family**: `startDispatch` before midnight → final egress fence crosses 00:00 → physical `binding.run` begins in the new day while its upper-bound charge remains only in the old window. [Qualification](stages/user-ai/FINAL-FCI01-POST-CAS-QUALIFICATION.md).
- Review 7 decision: **HOLD**. One bounded residual correction is assigned to **Business-Лёва**. [Correction package](stages/user-ai/FINAL-FCI01-POST-CAS-CORRECTION.md).
- Required closure: preserve before-CAS rejection and FINAL-F01-R1 egress fence; ensure armed/unsettled prior-window exposure consumes conservative current-day headroom before another admission can reuse it; preserve daily/purpose/user/call/translation reserve/concurrency, unknown outcome, owner/dedupe and no-refund semantics.
- No partial handoff. Coordinator CI/acceptance remains prohibited until one new stable head is SOURCE-CLEAN. Then coordinator runtime; only PASS permits repeat independent whole-feature review by Марк.
- FC-I02/I03/I04 are not reopened. Merge remains blocked; Stage 6 inactive; Task #1/#3 separate.


67. Final correction 9 coordinator source/blast-radius review on #399 exact `db4abecdb5a3bf0fe111a040219bea859ae10982`: **SOURCE-CLEAN**. Net delta from failing predecessor is two test files only. FC9-01 exact `OwnerOverview["terminalCoverage"][]` contextual typing closes the TS2322 without casts/type weakening. FC9-02 manual Stage-D single/compound manifest builders now canonicalize forum args before digest/persistence; raw web-route inputs and parity/no-op/History semantics remain. Independent reverse-consumer census covered all current test/fixture artifact builders and typed Overview consumers: Stage E negatives intentional, Stage G account-only, Stage H real preflight, Stage I native inspection, structure helper already canonical, Move literals canonical. No second mismatch found. Main `973f808146b25559d1f1f04fb8b51bf538dbebe8` adds only AGENT_LOGIC_ERRORS.md relative to prior reviewed main. No CI/acceptance in this step. Next gate: coordinator CI, then acceptance only after CI SUCCESS.


## User AI — post-CAS FC-I01 qualification complete

- По запросу Business-Миры `7406953182` Business-Лёва квалифицировал `startDispatch → final fence → physical binding.run` UTC rollover: **current v1 defect (A), residual той же FC-I01 family**. Не новая fifth finding family и не Stage-6 readiness.
- Frozen #403 остаётся **`71880f6bf693e6c99519ad8512e63b79570cf267`**. Actual provider + real PG17: query/doc **2 counterexamples / 6 controls**; before-CAS reject и same-day caps подтверждены. [Full verdict / protocol / evidence / minimal closure](stages/user-ai/FINAL-FCI01-POST-CAS-QUALIFICATION.md).
- Нужна current-window coverage для armed/unsettled old exposures; bounded conservative rollover accounting может закрыть seam без lock через inference, нового provider call или await после final source proof. Это qualification proposal, не новая implementation.
- Следующая — Business-Мира: один bounded residual correction package/назначение. До него код frozen, coordinator CI/acceptance не запускается, SOURCE-CLEAN и owner merge закрыты. FC-I02/I03/I04 не переоткрыты; Task №1/№3 отдельно.


68. Final correction 9 coordinator runtime gate on #399 exact `db4abecdb5a3bf0fe111a040219bea859ae10982`: **COORDINATOR PASS**. CI `47319514203` final SUCCESS. Database SUCCESS closes FC9-02; pinned TypeScript 5.9.3 typecheck SUCCESS closes FC9-01. Initial checks job had one unrelated timeout in unchanged `app/admin/visibility-pending.test.tsx`; test + both visibility forms are byte-identical to current main and prior green `293c6f...`, where the same file passed 5/5. One targeted same-head rerun of the failed checks job succeeded; no code/head change and no second rerun. Acceptance then ran once: 21/21 applicable SUCCESS + Manual PR controls SUCCESS, expected opposite-label CI SKIPPED, 0 failures/active. Forum-control `47321608395` and SA08 `47321608305` SUCCESS. Labels empty, head unchanged. Next separate gate: neutral repeat independent whole-feature review by Mark on the same exact head.


69. Independent whole-feature review 5 assigned to Марк on frozen #399 exact `db4abecdb5a3bf0fe111a040219bea859ae10982`, current main `973f808146b25559d1f1f04fb8b51bf538dbebe8`. Assignment is deliberately neutral and requires a fresh whole-feature A–I review against current contracts/source; prior findings/corrections/coordinator conclusions are not supplied as the expected answer. Mark is non-author of the implementation/corrections on this head. Implementation frozen; no CI/acceptance/Stage6 action by reviewer. Next after Mark's complete aggregate verdict: Mira verification/routing.


## User AI — FC-I01 residual author handoff

- Весь [post-CAS correction](stages/user-ai/FINAL-FCI01-POST-CAS-CORRECTION.md) завершён Business-Лёвой. Published stable exact #403 **`033d4c8a74a3d651960e64716b5e32f29db282f9`**, tree `800403f9da662a35277cbc8acff945588a181dfa`; один commit / 2 files / +267/-17, cumulative 106 commits / 139 paths.
- Carry old armed/unsettled exposure под account lock сохраняет current account/purpose/call/subject/reserve headroom и no-refund. Before-CAS guard, unknown exclusion, owner/dedupe и FINAL-F01-R1 final fence unchanged.
- Local unit3649 / PG2185 / focused90 / U5/U6 / final types/schema/build и lint PASS. Native actual-adapter regressions: 27/27; baseline17FAIL/10PASS. U6 unchanged corpus66. [Full author proof/inventory/census/limits](stages/user-ai/FINAL-AUTHOR-RESULT.md). U2/U4 не выдаются за новое browser acceptance.
- Следующая — **Business-Мира**: fresh complete affected source/contract/blast-radius review exact head → только SOURCE-CLEAN coordinator CI/applicable acceptance → только coordinator PASS repeat independent whole-feature **Марк** того же head.
- No self-acceptance; owner merge blocked. Stage 6/Task №1/№3 не расширены; concurrent service updates сохранены.


70. Independent review 5 coordinator verification COMPLETE on frozen #399 `db4abecdb5a3bf0fe111a040219bea859ae10982`, main `973f808146b25559d1f1f04fb8b51bf538dbebe8`: **R5-01–R5-04 = 4/4 CONFIRMED current-task; 0 future-only; no fifth finding**. R5-01 loses permitted semantic History values/context in model projections; R5-02 mixes one-based MCP Complaint pages with zero-based native pages across top-level and nested readers; R5-03 connected.additional skips pre-transport input validation and mislabels known pre-registration HTTP 400 as outcome-unknown; R5-04 structure ID admission uses code points while prepared selector/attempted-target validation uses UTF-16 length, rejecting valid persisted/native non-BMP IDs after preparation. Same-class census completed; no PLAN revision or Stage6 action. No implementation change or CI. Next separate step: one aggregate correction package + one implementer handoff.


## User AI — review 8 SOURCE-CLEAN

- Frozen #403 exact **`033d4c8a74a3d651960e64716b5e32f29db282f9`**, 106 commits / 139 paths; current main **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.
- Business-Мира completed the fresh affected source/contract/blast-radius review of the residual FC-I01 correction. The two-file delta closes the post-CAS midnight seam with conservative current-day carry under the existing account lock; before-CAS reject, final source/authority fence, translation reserve, per-user/call/concurrency, unknown outcome, owner/dedupe and no-refund semantics remain intact.
- FC-I02/I03/I04 and prior FINAL-F01–F07 mechanisms are unchanged by the correction. No additional potential finding remains in affected scope. [Review 8](stages/user-ai/FINAL-COORDINATOR-REVIEW-8.md).
- Decision: **SOURCE-CLEAN**.
- Next gate: coordinator CI + applicable acceptance on this exact unchanged head via one-shot `run:ci` / `run:acceptance`. Only runtime PASS permits repeat independent whole-feature review by Марк. Merge blocked; Stage 6 inactive.


## User AI — repeat independent HOLD / квалификация R2-01–R2-03 завершена

- Frozen #403 exact **`033d4c8a74a3d651960e64716b5e32f29db282f9`**, 106 commits / 139 paths. Review 8 и прежний author handoff сохранены в профильных отчётах; новые CI/acceptance Лёва не запускал и не анализировал.
- Марк подтвердил закрытие FC-I01–FC-I04, но repeat independent review 2 завершил **HOLD** по трём новым наблюдениям. [Independent report](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2.md).
- По назначению Business-Миры `7422874294` Business-Лёва независимо квалифицировал весь пакет: **3 current-v1 defects / 0 non-defects / 0 future-readiness-only**. [Вердикты, contract/source chains, 48 local diagnostic rows, census и bounded scope](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md).
- R2-01: source-unavailable нельзя превращать в verified no-hit; native Search/Help lexical fallback сохраняется. R2-02: exact translation-help scenario и same-class report overlap теряются до specialized instruction. R2-03: штатные 202 markers теряются в client/store/panel; timeout→explicit next turn делает in-progress достижимым без двойного submit.
- Implementation/source/tests/workflows не менялись. Current main **`9f8053057c8beb840c096c0c335e15e582813cfd`**: от `973f808...` только +3 journal rows, без contract/runtime drift.
- **Следующая — Business-Мира:** назначить отдельный единый bounded correction package по всем трём семьям. До назначения implementation frozen; owner merge blocked, Stage 6 inactive; Task #1/#3 отдельно. Это qualification handoff, не исправление и не whole-feature acceptance.

81. Whole-feature review 7 Block 3 (auth/transport/replay) COMPLETE-CLEAN on frozen #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Fresh census covered Better Auth OAuth exact-Owner/source-session/grant lifecycle, refresh/revoke/sign-out/replacement-session behavior, opaque private-GitHub webhook authority, durable registration/claim/replay, unknown reconciliation, status/revalidation, finished-receipt rebind and optional OIDC Actions recovery. New current-task defects 0; external/current-Stage blockers requiring repository correction 0. Tool-level Site scope-upgrade behavior and exposed-edge/pre-auth budget availability remain already-planned Stage-6 external verification (информация не проверена), not correction findings. Overall HOLD remains only WF7-B1-01/02. Next Block 4 tests/fixtures + final cross-stage census; no correction/CI/acceptance yet.

## User AI — R2 aggregate correction author handoff (05.12.2026)

- Stable draft #403 exact `5f4e93397137d3b892f757422d57e3c49a52df59`, one commit / 15 paths against assigned `033d4c8a74a3d651960e64716b5e32f29db282f9`. All three correction families implemented together; no unrelated task/provider/schema/Stage 6 changes.
- [Final author result and limits](stages/user-ai/FINAL-AUTHOR-RESULT.md): verification-state propagation, specialized Help arbitration, typed replay status + localized UI; both scopes and negative/neighboring regression controls. Isolated method-body assertions 116/116; full pinned project and connected execution unverified. No author CI/acceptance.
- **Next — Business-Мира:** affected source/contract/blast-radius review. Current main AGENTS.md §94 mandates independent review before coordinator CI/acceptance for this assembled full-cycle #403; stale correction assignment order does not override it. No merge before all gates pass.

82. Предыдущая запись о COMPLETE Block 4 / Whole-feature review 7 признана недействительной: был выполнен только частичный статический аудит выбранных tests/fixtures/CI surfaces, без полного census всего назначенного Block 4. Статус возвращён в IN PROGRESS/HOLD; WF7-B1-01/02 остаются подтверждёнными, но correction handoff запрещён до завершения полного Block-4 scope.

83. Full whole-PR review restart, Contour R1 (complete read plane) finished on frozen #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: 57/57 read tools wired; source/native/projection/revalidation/cursor-limit and direct DB/unit + full 2789-line connected browser evidence checked. Four current-task read findings confirmed: prior WF7-B1-01/02 revalidated; WF7-R1-03 Attention drops native canonical `submittedByUserId`; WF7-R1-04 full Admin History drops native/UI `actorId` + persisted `reason`. Same-class census found no additional read defect; future/Stage6 correction findings 0. This is not a whole-PR verdict. Next fresh contour R2 writes/preflight/preparation/causal/receipt; no correction/runtime yet.

84. Full #399 review restart — Contour R2 complete write plane finished on frozen `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, main `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`: **COMPLETE/CLEAN**, new current-task findings 0, future/Stage6 correction findings 0. Census covered all 43 writes = 25 Forum/Help/Structure/Move + 13 Account + 5 Complaints; inspection→canonical prepare→grant-bound immutable manifest→coordinate-only registration→ordered claim→causal reducer→fresh native admission→canonical effect/History+receipt transaction→status/reconciliation. Compound stop-on-first-failure and bulk independent-target continuation verified. Stage-E, Stage-G parity/full DB, Stage-H DB, Stage-I lifecycle plus previously full-read forum-admin-history/browser evidence and fixture-authority classification checked; no stale R2 expectation or mock-success proof found. Whole review remains HOLD only from R1 findings; next fresh R3 auth/transport/replay.

85. Full #399 review restart — Contour R3 auth/transport/replay/recovery finished on frozen `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, main `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`: **COMPLETE/CLEAN**, new current-task findings 0, future/Stage6 correction findings 0. Fresh census covered pinned Better Auth 1.7.7 OAuth exact Owner/source-session/grant lifecycle, code/refresh/revoke/sign-out/replacement-session behavior, private-GitHub raw-HMAC + numeric identity trust, opaque refs, durable register/accept/single-claim/replay, unknown reconciliation, finished minimal-receipt rebind and one-shot OIDC Actions recovery. Current OpenAI docs verify provided/static OAuth clients and additional-scope reauthorization; exact eventual Vico Site/plugin live behavior remains Stage-6 acceptance (информация не проверена). Production Worker forum-control remains structurally inactive. Whole review HOLD remains R1 four findings; next R4 complete changed-test/fixture/workflow/CI + final A–I seam census.

86. Full #399 review restart — Contour R4 + aggregate closure on frozen `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, main `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`: **WHOLE-PR REVIEW COMPLETE/HOLD**. Exact diff = 568 commits / 128 paths; all 35 changed test/browser/fixture paths classified, all 37 workflows applicability-censused, production reverse consumers and schema/ACL CI seams checked. R4 found 0 new current-task product defects and 0 future/Stage6 correction findings. Native DB tests prove the four R1 fields exist while Stage-C/browser evidence either explicitly strips or fails to assert them: Forum/revision author identity, Owner authoritySource, Attention submittedByUserId, Admin History actorId/reason. Fixture authority census found no mock-success path. Current PR runtime applicability = Main CI + 21 run:acceptance workflows; not run because HOLD. Aggregate current defects remain exactly WF7-B1-01/02 + WF7-R1-03/04. Next separate task = one four-finding correction package; no CI/acceptance yet.

87. Whole-PR review 7 aggregate correction package создан после полного R1–R4/A–I closure. Frozen rejected #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; current main `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`. В пакет входят только четыре подтверждённых current-task defect: Forum/revision canonical author identity, targeted Owner authoritySource, Attention submittedByUserId, Admin History actorId/reason; future/Stage6 0. Исполнитель — Лена по D-22, один correction cycle/one stable handoff. Test freshness обязательна: исправить stale Stage-C expectations и добавить connected positive assertions, чтобы acceptance не мог снова пройти при потере этих semantics. No CI/acceptance before Mira + independent source reviews.

88. Previous R4/aggregate COMPLETE claim withdrawn as invalid. The semantic R1–R4 work produced useful evidence and four confirmed read findings, but the review method did not prove exhaustive coverage of all 128 changed paths and material reverse consumers/dependencies. Therefore the four findings are not yet proven exhaustive and the correction handoff was premature. Correction package withdrawn; implementation remains frozen; next step is an explicit 128-path coverage ledger + completion of every unchecked/unproven path before any new aggregate defect package.

89. По прямому указанию владельца прежние review results #399 полностью исключены из доказательной базы нового whole-PR review. R1–R4, старые coordinator/independent verdicts и прежние findings не наследуются как факты и не используются для направления текущего поиска; даже четыре последних read finding подлежат повторной независимой установке. Новый review начинается с нуля на frozen `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: 128/128 changed paths + semantic chains + material reverse consumers/dependencies + tests/fixtures/workflows, без зачёта старого покрытия.

90. Уточнение owner directive: прежние findings #399 не используются даже как список/подсказка во время нового review, чтобы не создавать confirmation bias и не сужать поиск. Текущий проход строится только от актуальных TASK/PLAN/source/diff/contracts. Сопоставление со старой историей разрешено только после полного независимого завершения нового 128/128 review.

91. Новый полный план review #399 создан с нуля: `stages/FULL-WHOLE-PR-REVIEW-PLAN.md`. План требует five-dimensional closure: 128/128 changed paths, 100% requirements, semantic chains, material reverse dependencies, evidence/test/fixture/workflow validity. Создан `stages/FULL-WHOLE-PR-REVIEW-LEDGER.md`: 128 строк, все UNREVIEWED/OPEN. Review не начат; старые findings/reviews исключены из активного input до fresh aggregate finding freeze P16.
