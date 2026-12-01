Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — G-F01/G-F02/G-F03 correction handed off to Мира.** Stable exact head `c17adb3594856bdba4450120cf007ab9db8f2b04`, accepted F base unchanged. [Correction evidence](stages/G/CORRECTION.md). Coordinator checkpoint pending; Stage H blocked.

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
- Coordinator checkpoint G — HOLD на `85981e283e268b3ac3622a259ea28136e7fc540a`; по новой прямой команде владельца correction G-F01/G-F02/G-F03 передан Лене одним package. Лёва correction #411 не выполняет.
- По прежнему прямому назначению владельца Stage H и Stage I после соответствующих coordinator PASS выполняет Лёва.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена завершила correction G-F01/G-F02/G-F03 одним package и передала Мире stable exact head `c17adb3594856bdba4450120cf007ab9db8f2b04`. **Следующий владелец — Мира:** полный exact-head coordinator checkpoint #411, включая prescribed CI и local connected acceptance. [Correction evidence](stages/G/CORRECTION.md). CI/acceptance не проверены автором. До PASS G Stage H не начинать. После PASS G Мира создаёт/активирует stacked Stage H для Лёвы, после PASS H — Stage I также для Лёвы.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 и U2 coordinator checkpoints — PASS; U3 в draft PR `#410` на checkpoint 1 HOLD, активна bounded F01 correction у Ады. Координатор — Business-Мира. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 accepted / U3 checkpoint 1 HOLD

**Самостоятельная задача №2: U2 PASS; U3 checkpoint 1 HOLD; F01 correction возвращена Аде.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; plan review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; **PASS**.
- U2 PR #406 accepted exact head: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`; **PASS**.
- U3 draft PR: `#410`, branch `feature/user-ai-u3`, base accepted U2.
- Reviewed U3 exact head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.
- Coordinator checkpoint 1: **HOLD**. [Review](stages/user-ai/U3-REVIEW.md)

### Checkpoint 1 result

1. Full 43-file source review completed before decision.
2. **U3-F01 OPEN:** public retrieval projection currently contains protected `needs-review` solution-moderation state through `posts[].moderationStatus`; canonical public UI hides this state without moderation permission.
3. Actual PG17/pgvector database suite PASS: 125 files / 2016 tests; U3 index 13/13, source 3/3.
4. Migration execution, production manifest parity, runtime privilege probes, split-authority provisioning and Worker smokes PASS.
5. All actually running exact-head generic/regression acceptance PASS.
6. Main checks had two distinct single-test timing failures across initial attempt and one diagnostic rerun, both in unchanged non-U3 surfaces. No causal U3 regression reproduced; do not change those unrelated features under U3. The new correction head must still obtain a full normal CI PASS.
7. **Информация не проверена:** ability of current production `vico_forum_migrator` with actual Neon memberships to perform first-time `CREATE EXTENSION vector`. Production role changes/migration remain out of U3 and require later production authorization.
8. U4 remains blocked.

### Active correction

Ада corrects F01 in #410:

1. remove protected moderation state from `PublicRetrievalSource`; removal of `moderationStatus` is preferred because no current U3 document/index consumer uses it;
2. prove with PostgreSQL integration coverage that `needs-review` cannot appear in retrieval source serialization or embedding input;
3. preserve canonical public `outdated` behavior and existing moderation permissions;
4. re-audit the complete retrieval DTO/query for other permission-only/internal fields;
5. preserve migration/index/lease/backfill/provider boundaries;
6. do not touch unrelated Settings/content-generation code;
7. do not add U4/U5 or external provider behavior;
8. complete full U3 author self-check and hand one stable exact head to Business-Мира; no CI/acceptance by Ada.

U4 не начинать до coordinator PASS U3.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран; U1 принят на exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`, U2 активирован для Ады в #406. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
