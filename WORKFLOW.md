Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final correction 3 — coordinator SOURCE-CLEAN.** Повторный exact-head source/blast-radius review #399 `8300941444c1ba9599a381cc0cea77447c4340a9` завершён. R2-05-F01 и R2-06-F01 закрыты; полный correction blast-radius census новых current-task defects не выявил. Current main отличается от прежнего baseline только записью в `AGENT_LOGIC_ERRORS.md`; применимые кодовые/продуктовые контракты задачи не изменились. Coordinator CI/acceptance ещё не запускались. Stage 6 inactive.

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
12. Final correction 3 exact `8300941444c1ba9599a381cc0cea77447c4340a9`: **COORDINATOR SOURCE-CLEAN** after two focused passes plus final blast-radius census. R2-05-F01 PASS: negative retained receipts now carry server-derived `attemptedTarget` from the immutable prepared coordinate; createdBy consumers use the canonical committed producer command ID, failed creates identify subject/slug/container instead of inventing a created object, and expiry/rebind/status lookup retain current permission/session/grant admission without old private args. R2-06-F01 PASS: initial non-write response loss preserves the locally known UUID and returns schema-valid `outcome-unknown/transport-unavailable`; registered read/inspection/preparation paths can reconcile through `read_request_status` without redispatch, while post-registration poll loss retains `pending/status-unavailable`. The receipts-only `read_task_status` shortcut has no new durable request row and remains a safe stateless status read by existing `taskId`; it does not create a false registered-operation claim. Final consumer/schema/ingress/fixture census found no new current-task defect and no hidden redispatch/payload leak. CI/acceptance not yet run.

## Следующий переход

**Следующая — Мира (ChatGPT-control), coordinator runtime gate.** На том же stable exact #399 head `8300941444c1ba9599a381cc0cea77447c4340a9` запустить применимые coordinator CI и browser/connected acceptance. Если все applicable checks SUCCESS и head не изменился — зафиксировать coordinator PASS и передать тот же exact head на новую независимую whole-feature проверку. Stage 6 не активировать.

## Независимая финальная проверка

Лёва участвовал в реализации G/H/I. Независимую финальную проверку A–I по назначению Миры выполнил Марк.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U5 accepted; U5 exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`. **U6 correction 1 author handoff:** #419 `48b039d640354d3015c3928530d3ec8babae87c5`. U6-F01/F02 addressed by Business-Лёва; closure/PASS belongs to a new checkpoint of Business-Мира. [Current U6 result](stages/user-ai/U6-RESULT.md) · [Previous HOLD review](stages/user-ai/U6-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — final assembly complete / author self-check pending

- U1–U6 stage-level coordinator checkpoints complete. U6 PASS exact `48b039d640354d3015c3928530d3ec8babae87c5`. [U6 review](stages/user-ai/U6-REVIEW.md).
- Final stacked head was fast-forwarded into the designated first implementation PR **#403**, branch `feature/user-ai-u1`. #403 is draft, exact `48b039d640354d3015c3928530d3ec8babae87c5`, **98 commits / 131 changed paths**, target `main`, mergeable state clean.
- Current main at assembly was `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. The 21-commit divergence from the original plan baseline affects only project process/log files (`AGENTS.md`, `AGENT_LOGIC_ERRORS.md`); #403 does not revert them. Final review still treats current main as authoritative.
- Intermediate U2–U6 PRs **#406/#410/#414/#416/#419 are closed/superseded** after their commits became contained by the assembled first branch; they are not separate merge targets.
- #403 title/body now describe the whole User AI feature and preserve the external Stage-6 prohibition.
- **Active assignment: Business-Лёва performs the final author self-check of the entire assembled U1–U6 result on #403.** Exact scope and mandatory checks: [FINAL-AUTHOR-SELF-CHECK.md](stages/user-ai/FINAL-AUTHOR-SELF-CHECK.md). This is author verification, not independent review.
- If Business-Лёва finds defects, he aggregates the complete pass, corrects them, repeats the whole self-check and hands one stable exact #403 head. No partial handoff.
- After author handoff Business-Мира performs the full assembled-head whole-feature source/contract review. Only SOURCE-CLEAN proceeds to final coordinator runtime on #403.
- Final independent reviewer must be another agent because Business-Лёва authored U5/U6. External provider/translation consumer/binding/secret/cron/traffic remains behind separate owner Stage-6 permission.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U1–U6 stage-level acceptance complete and stack assembled into #403 exact `48b039d640354d3015c3928530d3ec8babae87c5`. Active next step: Business-Лёва final author self-check of the assembled result, then Business-Мира whole-feature review. [Task](stages/user-ai/FINAL-AUTHOR-SELF-CHECK.md). Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
