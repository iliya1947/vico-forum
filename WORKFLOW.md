Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage H — AUTHOR HANDOFF, coordinator review pending.** Лёва реализовал Complaints slice в draft [#415](https://github.com/iliya1947/vico-forum/pull/415), exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`, stacked on accepted G `0fb128d554cd22b95ef0f33f71f1a162f4030c97`. Все пять writes используют canonical native writers с atomic events/notifications/task receipt; source-level self-check завершён. CI/typecheck/acceptance автор не запускал и не анализировал; runtime не подтверждён. [Полный handoff](stages/H/RESULT.md). Stage I остаётся заблокирован до H coordinator PASS.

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
- По прежнему прямому назначению владельца Stage H и Stage I после соответствующих coordinator PASS выполняет Лёва.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Мира выполняет полный bounded coordinator review Stage H #415 на stable exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c` по [handoff](stages/H/RESULT.md), затем применимые CI/checks только по завершении самостоятельной проверки без открытых findings. Непроверенные runtime части явно перечислены в handoff. При findings — один завершённый correction package автору. Stage I активируется отдельно только после coordinator PASS H; промежуточный merge не выполняется.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U3 coordinator PASS; U4 checkpoint 6 HOLD on prior head `519e6d53229c1c78e71408e33cece38326d33126`; F01–F06 CLOSED; test-only F07 correction published at `f93a602df6634285ab4960151f4fba09e72888cb` and handed to Business-Мира. Repeat checkpoint pending; U4 not PASS. После U4 PASS **U5/U6 выполняет Business-Лёва**. [U4 review](stages/user-ai/U4-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U4 checkpoint 6 HOLD / correction 3

**Самостоятельная задача №2: correction 2 reviewed end-to-end; F01–F06 CLOSED; U4 remains HOLD only on F07.**

- Accepted U3 base unchanged: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.
- Reviewed exact #414 head: `519e6d53229c1c78e71408e33cece38326d33126` (46 cumulative changed paths / 27 commits).
- Correction-2 independent source-review completed before runtime; only 3 files changed from checkpoint 5.
- F05 CLOSED: project Typecheck PASS with portable explicit Response annotations.
- F06 CLOSED: real-PG fixture now has explicit non-Owner `authorizationOwnerContext`; full late-admission group 5/5 PASS.
- F01/F02 CLOSED: exact-session revocation and persisted permission downgrade real-PG scenarios all PASS.
- F03 remains CLOSED: Search re-arm main regression 4/4 PASS.
- F04 remains CLOSED: Lint PASS.
- Database job SUCCESS: 125/125 files, 2024/2024 tests; retrieval-index 21/21; 77-table manifest, privileges/provisioning/credential and Worker smokes PASS.
- **F07 OPEN:** pre-existing `db/web-runtime-wiring.test.ts` still hard-codes 2 shared forum `createWebClient` defaults; U4 correctly adds the third Retrieval factory. Test-only reverse-consumer correction; production wiring must stay.
- Main #10096 Test also had one unchanged visibility-pending hide-post timing failure. Test and forms are byte-identical to accepted U3, 4 sibling cases PASS, no U4 cause established; do not modify it in F07.
- Main #10096: Lint/Typecheck PASS; Test 259/261 files and 3472/3474 tests; Build/UI-preview/metadata/Drizzle skipped after Test failure.
- Acceptance label cycle: 23/23 workflows SUCCESS, active=0, including dedicated U4 retrieval browser #6.

### Next

Ада published F07 correction at stable exact #414 head `f93a602df6634285ab4960151f4fba09e72888cb` and completed available whole-result author re-audit (complete cumulative diff/blob-tree identity checks, same-class reverse-consumer scan, independent red/green and mutation checks). **Handoff to Business-Мира for repeat checkpoint.** [Author result](stages/user-ai/U4-RESULT.md). Pinned project execution on the new head remains unverified.

Business-Мира then repeats the full exact-head checkpoint. U4 not PASS; #414 no merge. U5/U6 remain blocked until PASS U4 and then transfer to Business-Лёва. No external provider/production/tasks #1/#3.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; U1–U3 приняты, U4 #414 F01–F06 CLOSED, test-only F07 correction передан Business-Мире, повторный checkpoint pending; после U4 PASS U5/U6 выполняет Business-Лёва. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
