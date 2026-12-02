Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage I — AUTHOR HANDOFF, coordinator review pending.** Draft [#417](https://github.com/iliya1947/vico-forum/pull/417), exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`, base accepted H `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`. Лёва реализовал opt-in Actions reserve, durable account budgets и common acceptance scenarios; author source/blast-radius self-check завершён. Compiler/tests/CI/acceptance не запускались/не анализировались автором; runtime/cost/account UX не подтверждены. [Handoff](stages/I/RESULT.md) · [Stage-6 protocol](stages/I/STAGE6.md). Внешняя активация и сборка stack до I PASS не выполняются.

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
- Stage I — #417, `feature/chatgpt-forum-control-stage-i`, base H; автор Лёва, handoff exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`, coordinator review выполняет Мира.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Мира выполняет полный bounded Stage-I review #417 на exact head `c95c47637037f6b0e86027d06e790de54a1fedaf` по [handoff](stages/I/RESULT.md). После завершения самостоятельной проверки без открытых findings запускает применимые coordinator CI/acceptance, включая migration/ACL, inherited A–H и новый I сценарий/cost samples. При подтверждённых defects — один полный correction package автору. Только после PASS I организовать сборку A–I в #399, final author/whole-feature/independent review и отдельный docs PR. External Stage 6 остаётся отдельно запрещён без явного допуска владельца.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 accepted. U5 checkpoint 2 **HOLD** on exact #416 head `268eeb96bfb0d7cb93444f312f365c030a9612b7`; F01 original timeout path and F02 are source-corrected, F03 connected harness is source-ready but runtime-unverified. One aggregate **F04–F06** correction is assigned to Ада: direct Search/Help query-isolation regression, React Router 8.3 route-param encoding mismatch, and missing durable reconciliation for settlement/admission bookkeeping failures. Coordinator CI/acceptance not launched. U6 blocked. [U5 review](stages/user-ai/U5-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 checkpoint 2 HOLD / correction 2

- Автор исходного U5 — **Business-Лёва**; current correction owner — **Ада**; implementation draft **#416**, `feature/user-ai-u5`.
- Accepted base — U4 `f93a602df6634285ab4960151f4fba09e72888cb`.
- Reviewed stable exact head: `268eeb96bfb0d7cb93444f312f365c030a9612b7`.
- Business-Мира completed the repeated full 45-file source/contract checkpoint before coordinator CI: **HOLD**.
- F01 original premature-turn-completion path is source-corrected; F02 source-corrected; F03 connected harness source-ready but runtime-unverified.
- **U5-F04:** a timed-out direct Search/Help Q1 leaves the actor-wide synthetic retrieval consultation busy and incorrectly blocks a distinct Q2; same-query short-window dedupe must be preserved without cross-query replay classification.
- **U5-F05:** U4/U5 retrieval/grounded code pre-encodes route IDs before React Router 8.3.1 `generatePath` encodes path params; allowed `:`/non-ASCII IDs can be double-encoded or rejected by the client validator.
- **U5-F06:** `complete/endTurn` persistence failures are swallowed with no reconciliation; physically settled/never-dispatched occurrences can remain durable `in-progress` and leak concurrency indefinitely.
- Schema/manifest semantic comparison is clean outside the two intended U5 admission tables.
- Coordinator CI/database/acceptance **not launched** while source findings are open.

### Next

Ада fixes **F04–F06 in one aggregate cycle**, preserves accepted U4 and unrelated U5 provider/privacy/currentness/migration behavior, adds the required same-class regressions, performs a whole U1–U5 author source re-audit and hands one stable exact #416 head. No partial handoff. Business-Мира repeats the full source checkpoint; only source-clean head proceeds to CI/database/U5 connected acceptance. **U6 blocked until U5 PASS.**

External provider/production activation remains forbidden without the separate U6/owner gate. Tasks #1/#3 remain separate.

**Информация не проверена:** live Cloudflare account Free/Paid state and remaining allowance, production pgvector/migrator privileges, real provider latency/quality/token framing and deployed-resource behavior.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 #416 aggregate F01–F03 correction handed off by Ада to Business-Мира, exact head `268eeb96bfb0d7cb93444f312f365c030a9612b7`; prior HOLD, next coordinator checkpoint and applicable checks; U6 blocked. Общий смешанный embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
