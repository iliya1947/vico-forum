Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**ChatGPT-control #399 — Final correction 4 / Лена assigned.** После полного coordinator verification Independent Review 3 подтверждены R3-01–R3-08 и дополнительный R3-C01: всего **9 current-task defects** на base exact `8300941444c1ba9599a381cc0cea77447c4340a9`. Один aggregate correction package: [FINAL-CORRECTION-4.md](stages/FINAL-CORRECTION-4.md). Лена исправляет весь пакет одним циклом и выполняет same-class source/blast-radius self-check. CI не запускать; Stage 6 inactive.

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

**Следующая — Лена.** Реализовать весь [Final correction 4](stages/FINAL-CORRECTION-4.md) в #399 одним correction cycle. После полного author source/blast-radius self-check передать Мире один stable exact #399 head. Частичный handoff по отдельным findings не делать; CI/acceptance не запускать.


## Независимая финальная проверка

Лёва участвовал в реализации G/H/I. Независимую финальную проверку A–I по назначению Миры выполнил Марк.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U6 accepted; FINAL-F01 correction и повторный полный author self-check complete. Собранный #403 exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc`; следующая — Business-Мира для повторного whole-feature review. [Final author result](stages/user-ai/FINAL-AUTHOR-RESULT.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — corrected assembled review HOLD / FINAL-F01-R1 + F02–F07

- Единственный implementation merge target — **#403**, `feature/user-ai-u1`, draft, reviewed exact **`0d98e90ca1077063ad72c5168ad3517c6ecaefcc`**, 100 commits / 133 cumulative paths.
- Current main during review — **`a678051c0403d1734a2aab649b3458c987b4cf22`**. Main-only process/error-log changes do not supply missing User AI runtime behavior.
- Business-Мира repeated the **entire assembled U1–U6 source/contract/blast-radius review** after Business-Лёва's FINAL-F01 correction, including all 133 paths, correction blast radius, current source-of-truth, reverse consumers, workflows and acceptance harnesses. Decision: **HOLD**. [Full review](stages/user-ai/FINAL-COORDINATOR-REVIEW-2.md).
- FINAL-F01 output-side race is corrected by the new coherent read-only output snapshot. **FINAL-F01-R1 remains OPEN:** physical provider pre-egress still proves request authority/session and source/applicability through sequential async reads; reverse authority change during the later source proof is not fenced. Editor semantic egress also does not re-prove its specific `forum.topic.create` permission / `topics.create` restriction before dispatch.
- **FINAL-F02 OPEN:** D-31 no-match/correct-placement/one-clarification contract is incomplete; accepted natural discovery forms can fall to generic Search/Help and no-hit does not derive the correct creation destination.
- **FINAL-F03 OPEN:** U2 acceptance workflow does not pin `pull_request.head.sha`; normal PR-label checkout can test the merge ref instead of exact #403 head.
- **FINAL-F04 OPEN:** contextual Watch/Save does not read current native watch/bookmark state and can offer an already-completed action as new.
- **FINAL-F05 OPEN:** retrieval/card DTOs drop current best-answer presence and expose only solved/unsolved.
- **FINAL-F06 OPEN:** current category/section names do not participate in retrieval ranking despite the accepted no-reindex-on-rename contract.
- **FINAL-F07 OPEN:** Editor `tagIds` duplicate-suppression seam exists server-side but real Help/Section Editor entries never supply current selected tags.
- Business-Лёва owns **one aggregate correction package FINAL-F01-R1 + FINAL-F02–F07**. No partial handoff; after all corrections and same-class scan he repeats the complete assembled author self-check and hands one stable exact #403 head to Business-Мира.
- Final coordinator CI/acceptance was intentionally **not launched** on `0d98e90c`. After corrected handoff Business-Мира repeats the whole assembled review; only SOURCE-CLEAN advances to final runtime.
- #406/#410/#414/#416/#419 remain closed/superseded. Independent reviewer after coordinator PASS must not be Business-Лёва. External provider/binding/secret/cron/traffic remain owner-gated Stage 6.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: corrected assembled #403 exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc` reviewed by Business-Мира: **HOLD** with one aggregate package `FINAL-F01-R1 + FINAL-F02–F07`; coordinator runtime not launched. [Review](stages/user-ai/FINAL-COORDINATOR-REVIEW-2.md). Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
