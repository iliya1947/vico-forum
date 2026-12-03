Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final independent whole-feature review 3 — Марк назначен.** Coordinator PASS уже зафиксирован на #399 exact `8300941444c1ba9599a381cc0cea77447c4340a9`. Марк выполняет новую независимую проверку всего cumulative A–I с нуля по [FINAL-INDEPENDENT-REVIEW-3.md](stages/FINAL-INDEPENDENT-REVIEW-3.md). Это не fix-verification; прошлые findings не задают направление проверки. Implementation не менять, CI/acceptance не запускать. Stage 6 inactive.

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

**Следующий — Марк.** Завершить полный независимый whole-feature review по [FINAL-INDEPENDENT-REVIEW-3.md](stages/FINAL-INDEPENDENT-REVIEW-3.md) на exact #399 `8300941444c1ba9599a381cc0cea77447c4340a9` и вернуть один aggregate PASS/HOLD после проверки всего доступного scope. После его handoff следующая — Мира для проверки verdict и merge gate либо aggregate correction cycle.

## Независимая финальная проверка

Лёва участвовал в реализации G/H/I. Независимую финальную проверку A–I по назначению Миры выполнил Марк.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U6 accepted; FINAL-F01 correction и повторный полный author self-check complete. Собранный #403 exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc`; следующая — Business-Мира для повторного whole-feature review. [Final author result](stages/user-ai/FINAL-AUTHOR-RESULT.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — FINAL-F01 corrected / whole-feature handoff Business-Мире

- Единственный implementation merge target — **#403**, `feature/user-ai-u1`, draft, corrected exact **`0d98e90ca1077063ad72c5168ad3517c6ecaefcc`**, 100 commits / 133 cumulative paths. Current main checked: `a678051c0403d1734a2aab649b3458c987b4cf22`; main-only changes AGENTS.md / AGENT_LOGIC_ERRORS.md сохранены synthetic merge proof.
- Business-Мира завершила весь source/contract/blast-radius review предыдущего `25a16b2` с **HOLD / FINAL-F01**. [Исходный пакет](stages/user-ai/FINAL-COORDINATOR-REVIEW.md) сохраняется как review того head; автор не присваивает coordinator closure.
- Business-Лёва независимо воспроизвёл stale source/applicability после поздних PostgreSQL gates и исправил весь aggregate class. Собственный same-class census дополнительно подтвердил provider-free privileged catalog при отзыве session/permission и stale input до physical inference egress.
- Финальные native session/AccountState/authority/measures/public resource proofs теперь согласованы в одном свежем read-only snapshot. Все обычные Consultant answers проходят final boundary; actor waits предшествуют final source proof до physical dispatch, synchronous health fences сохранены. Повторного inference/paid fallback нет.
- Повторён полный cumulative U1–U6 author self-check, все 133 paths и обратные consumers. Final full unit 3528 PASS; targeted 176 PASS; deterministic real-PG matrix 77 PASS; types/lint PASS. Полная локальная evidence, initial failures, браузерные результаты и пределы установлены в [FINAL-AUTHOR-RESULT.md](stages/user-ai/FINAL-AUTHOR-RESULT.md); один полностью зелёный final global DB run не заявлен.
- **Следующая — Business-Мира:** повторить весь assembled U1–U6 whole-feature source/contract/blast-radius review exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc` против current main, не только fix verification. Только SOURCE-CLEAN допускает final coordinator runtime на том же stable head. CI/acceptance автор не запускал и не анализировал; old stage PASS не переносится на correction.
- После coordinator PASS — независимый whole-feature reviewer, не участвовавший в реализации. Лёва — автор U5/U6/F01 и не eligible. #406/#410/#414/#416/#419 remain closed/superseded; merge выполняет владелец.
- External provider/translation consumer/binding/secret/cron/traffic остаются отдельным Stage 6; product/runtime docs и prepared common logic-log entries — отдельный final docs PR после acceptance. Task #1/#3 не менялись.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: FINAL-F01 author correction complete; assembled #403 exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc` передан Business-Мире для повторного whole-feature source review, затем final coordinator runtime после SOURCE-CLEAN. Coordinator closure/PASS pending. [Текущий handoff](stages/user-ai/FINAL-AUTHOR-RESULT.md). Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
