Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — HOLD, correction in progress (Лена).** G-F01–G-F06 source-closed on reviewed `90b50e87`; G-F07–G-F11 remain one open package. WIP exact head `9e493e8377092b6d811bb84fe08f4145d15753af`: implementation blocks G-F07–G-F11 recorded, including remaining F08 parity; whole-stage author self-check pending. No handoff or CI/acceptance. Stage H blocked.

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
- Coordinator checkpoint G — HOLD on `90b50e87ab55c6a9fc3144620eedb4c6fd7e3822`; exhaustive source/contract review completed before CI. Five current blockers G-F07–G-F11 are handed to Lena as one correction package. CI/acceptance not launched.
- По прежнему прямому назначению владельца Stage H и Stage I после соответствующих coordinator PASS выполняет Лёва.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена продолжает **единый correction package G-F07–G-F11** по `stages/G/REVIEW.md`. Implementation blocks G-F07–G-F11 recorded in [CORRECTION.md](stages/G/CORRECTION.md). Следующая подзадача по команде владельца — полный cumulative Stage G author source self-check against PLAN/product/current source of truth, including all 11 findings, changed files and reverse consumers, regression/fixture/schema/type contracts, receipt/replay/reference/privacy boundaries and browser budget ledger. Исправить все подтверждённые дефекты до handoff. Один final stable exact head передаётся Мире только после завершения всего пакета. CI/acceptance запрещены до полного source-review Миры без открытых findings; Stage H не начинать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U3 coordinator PASS; U4 draft #414 remains active with Ада, current WIP exact head `c4a4fbda8421eb17b06e89ad77500408368cfebb`, accepted U3 base unchanged. Shared core + fixture adapter + Search/Help/Consultant/Editor surface integration published; full reverse-consumer, regression and author self-check pending. [U4 progress](stages/user-ai/U4-RESULT.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U3 accepted / U4 active

**Самостоятельная задача №2: U3 coordinator PASS; U4 передан Аде.**

- U1 PASS: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.
- U2 PASS: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.
- U3 PASS: `d4be17cf363587c5fe31dffc5db0d648cebcc983`; #410 остаётся intermediate draft.
- U3 main CI `46646202176`: checks + database SUCCESS.
- Project suite: 257/257 files, 3440/3440 tests; F02 navigation 2/2; build/db:check/Drizzle parity PASS.
- Real PG17+pgvector: 125/125 files, 2017/2017 tests; retrieval-index 14/14, retrieval-source 3/3; manifest/privileges/provisioning/Worker smokes PASS.
- U3-F01–F03 CLOSED; all actually executing exact-head connected acceptance SUCCESS; after duplicate coordinator trigger cycle active/failing runs = 0.
- U4 draft PR: **#414**, branch `feature/user-ai-u4`, base `d4be17cf363587c5fe31dffc5db0d648cebcc983`, WIP head `c4a4fbda8421eb17b06e89ad77500408368cfebb` (34 changed files). Not a handoff. [Implementation progress](stages/user-ai/U4-RESULT.md).

### Next

Ада реализует bounded U4: one shared hybrid retrieval path for Search/Help/Consultant; lexical fallback preserved; deterministic bounded fusion and no weak padding; Consultant <=3 current public cards while Search keeps fuller results; current visibility/revision revalidation and truthful evidence reasons; Editor placement/tag/title suggestions through existing panel with typed bounded context only. No real provider/Workers AI/external inference, no U5 generation, no U6 production/resources/secrets, no tasks #1/#3.

Текущий WIP: shared retrieval + runtime context + progressive Search POST + guarded Help + Consultant discovery и Editor suggestions интегрированы; native lexical выдача сохранена. Добавлены regression fixtures, локализация EN/RU/HE, guards stale UI/session/permission. Следующий блок: полная проверка всего U4 diff, reverse consumers, недостающие UI lifecycle и connected fixture coverage, исправление всех выявленных дефектов и повторная самопроверка. No coordinator handoff until complete.

После полного source-level author self-check Ада передаёт один stable exact head #414 Business-Мире; CI/acceptance Ада не запускает и не анализирует. U5 blocked until U4 coordinator PASS.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран; U1–U3 приняты, U4 активен в #414 у Ады. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
