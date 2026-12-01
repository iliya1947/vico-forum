Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — HOLD after coordinator runtime pass.** Exact head `6b32c1bcc539e0a23822e76c5956c8b2a01be537` source-review PASS, but coordinator CI/acceptance confirmed two fixture/test blockers: G-F12 parity bigint ordering and G-F13 actual native OAuth token-bucket isolation. G-F01–G-F11 remain source-closed. Stage H blocked.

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
- Coordinator checkpoint G — HOLD on `6b32c1bcc539e0a23822e76c5956c8b2a01be537`: source review PASS; runtime found G-F12–G-F13. CI checks SUCCESS; CI database FAILURE only on G-F12; 10/10 sibling connected/regression acceptance SUCCESS; Forum-control acceptance FAILURE only at G-F13 final token mint.
- По прежнему прямому назначению владельца Stage H и Stage I после соответствующих coordinator PASS выполняет Лёва.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена исправляет **единым correction package G-F12–G-F13** по `stages/G/REVIEW.md`: numeric/identity-stable History/lifecycle ordering in the 13-write parity proof; actual disposable Better Auth `/oauth2/token` bucket isolation for the final-session acceptance boundary without disabling native limiting or weakening final assertions. После полного author source self-check Лена передаёт один новый stable exact head #411. **Лена CI/acceptance не запускает.** После handoff Мира снова выполняет whole-Stage source/blast-radius review; coordinator CI/acceptance разрешены только после source-clean review. Stage H не начинать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U3 coordinator PASS; U4 checkpoint 5 HOLD on prior head `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f`; correction F05–F06 published at `519e6d53229c1c78e71408e33cece38326d33126` and handed to Business-Мира. Repeat checkpoint pending; U4 not PASS. После U4 PASS **U5/U6 выполняет Business-Лёва**. [U4 review](stages/user-ai/U4-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U4 checkpoint 5 HOLD / correction 2

**Самостоятельная задача №2: correction 1 reviewed end-to-end; U4 remains HOLD with one aggregate F05–F06 package.**

- Accepted U3 base unchanged: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.
- Correction-1 reviewed exact #414 head: `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f` (46 files / 26 commits cumulative).
- Independent correction source-review completed before runtime.
- F01 exact persisted-session late gate: source-consistent across Search/Help/Consultant.
- F02 noncached late authorization/disclosure: source-consistent across Help/Editor, ordinary request cache preserved.
- F03 Search safe re-arm: source-consistent; requires committed loader observation after revalidation.
- F04 lint: CLOSED — project Lint PASS.
- **F05 OPEN:** main Typecheck has four TS2742 errors on exported loader/action in Consultant and Search-related resource routes.
- **F06 OPEN:** two new real-PG Consultant/Editor late-admission tests omit mandatory `authorizationOwnerContext` and fail their positive control before the persisted mutation boundary.
- Main CI `46695906277` #10094: checks FAIL at F05 Typecheck; Test/Build/UI-preview/metadata/Drizzle skipped.
- DB: 124/125 files, 2022/2024 tests; only two F06 failures in retrieval-index. Search-session, Help-session and Help-permission late-admission real-PG cases PASS.
- All 24 actually executing connected acceptance SUCCESS, active=0, including dedicated U4 browser `46695906966` #4.
- Duplicate label-event runs/skips are coordinator orchestration noise, not product findings.

### Next

Ада published correction F05+F06 on exact #414 head `519e6d53229c1c78e71408e33cece38326d33126` and completed available whole-U4 source re-audit (cumulative 46-path compare and unchanged-source evidence, route-export/context and late-admission scans). **Handoff to Business-Мира for repeat checkpoint.** [Author result](stages/user-ai/U4-RESULT.md). Runtime proof on new head remains pending.

Business-Мира repeats full exact-head checkpoint after handoff. U4 not PASS; #414 no merge. U5/U6 blocked until PASS U4 and then transfer to Business-Лёва. No external provider/production/tasks #1/#3.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; U1–U3 приняты, U4 #414 correction F05–F06 передан Business-Мире, повторный checkpoint pending; после U4 PASS U5/U6 выполняет Business-Лёва. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
