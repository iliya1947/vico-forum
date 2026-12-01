Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — coordinator HOLD on correction head `c17adb3594856bdba4450120cf007ab9db8f2b04`.** G-F01/G-F02/G-F03 CLOSED. Main CI and all applicable regression acceptance SUCCESS; targeted Forum-control fails deterministically because G-F04 local browser fixture does not route ordinary Stage-G canonical web POSTs. [Review](stages/G/REVIEW.md). Correction owner — Лена. Stage H blocked.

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

Лена исправляет **G-F04** в #411 одним bounded correction cycle: local Forum-control acceptance fixture должен реально маршрутизировать Stage-G web-parity POSTs через canonical application routes/writers, без имитации success и без production/domain changes без доказанного production defect. После полного source-level self-check Stage G Лена передаёт Мире новый stable exact head; CI/acceptance Лена не запускает и не анализирует. До PASS G Stage H не начинать. После PASS G Мира создаёт/активирует stacked Stage H для Лёвы, после PASS H — Stage I также для Лёвы.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 и U2 coordinator checkpoints — PASS; U3 в draft PR `#410` на checkpoint 1 HOLD, активна bounded F01 correction у Ады. Координатор — Business-Мира. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 accepted / U3 checkpoint 1 HOLD

**Самостоятельная задача №2: U2 PASS; U3 HOLD; correction package U3-F01/U3-F02 возвращён Аде.**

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

### Full review result

1. All 43 changed files and the complete relevant U3 source classes were reviewed **before CI**: public projection/document/index, migration/schema/manifest/grants, trigger/writer closure, lifecycle, lease/CAS, stale fencing, backfill/cleanup, Help/Search fallback, fake-provider boundary and reverse consumers.
2. **U3-F01 OPEN:** `PublicRetrievalSource.posts[].moderationStatus` exposes protected `needs-review` solution-moderation state through an actorless public projection.
3. Actual PG17/pgvector database suite PASS: 125 files / 2016 tests; retrieval-index 13/13, retrieval-source 3/3.
4. Migration execution, production manifest parity, runtime privilege probes, split-authority provisioning and Worker smokes PASS.
5. All actually executing exact-head generic/regression acceptance PASS.
6. **U3-F02 OPEN:** `app/forum/content-generation-navigation.test.tsx` reproduced the same `translationRequesting` failure twice on the same exact head. Source diagnosis: the test synchronizes on the action callback side effect but not on the new page's rendered React requesting state before resolving the old-page promise. U3 does not change the production component or this test; correction is test-only synchronization.
7. Main checks Lint/Typecheck PASS but Test FAIL on F02; Build/UI preview/migration metadata/Drizzle parity therefore did not run. New correction head must obtain full checks + database PASS.
8. **Информация не проверена:** whether current production `vico_forum_migrator` with actual Neon memberships can perform first-time `CREATE EXTENSION vector`. This is production/U6 prerequisite; do not change roles or perform production migration in U3.
9. U4 remains blocked.

### Active correction package

Ада corrects both findings in one author cycle.

**F01**

1. Remove protected moderation state from the actorless public retrieval projection; removal of `moderationStatus` is preferred because no current U3 document/index consumer needs it.
2. Add real PostgreSQL coverage proving `needs-review` does not occur in returned/serialized public retrieval source or embedding input.
3. Preserve canonical public `outdated` behavior and existing moderation authorization.
4. Re-audit the entire retrieval DTO/query for other permission-only/internal fields and recheck sourceSignature/inputDigest/index reuse.

**F02**

1. Do not modify production content-generation behavior without new independent evidence.
2. Wait for the new topic's rendered `translationRequesting` state before resolving the old topic's promise.
3. Use supported RTL/Vitest async synchronization (`act`/rendered-state wait), not one bare `Promise.resolve()`.
4. Preserve the substantive old-response isolation assertions; do not skip, sleep, or delete them.
5. Recheck the whole navigation test file for the same callback-vs-render assumption.

### Next

Ада performs a full source-level author self-check of the entire U3 result after both corrections and hands one stable exact head to Business-Мира. Ада does not run/analyze CI or acceptance. Business-Мира then repeats the full exact-head U3 checkpoint. U4 не начинать до PASS U3.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран; U1 и U2 приняты, U3 в #410 на checkpoint 1 HOLD с bounded F01 correction у Ады. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
