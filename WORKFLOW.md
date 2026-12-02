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

1. **User AI / Vico Consultant** — U1–U4 accepted. U5 checkpoint 1 **HOLD** on exact #416 head `8867f21b0a310e10143e8a9b6864407031726f86`; aggregate F01–F03 correction reassigned by direct owner instruction to Ада (unknown-timeout turn gate, rotation-safe admission identities, missing U5 connected acceptance). Coordinator CI not launched because source findings are open. U6 blocked. [U5 review](stages/user-ai/U5-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 checkpoint 1 HOLD / correction 1

- Автор U5 — **Business-Лёва**; implementation draft **#416**, `feature/user-ai-u5`.
- Accepted base — U4 `f93a602df6634285ab4960151f4fba09e72888cb`.
- Reviewed stable exact head: `8867f21b0a310e10143e8a9b6864407031726f86`.
- Business-Мира completed full 33-file source/contract checkpoint before CI: **HOLD**.
- **U5-F01:** timeout returns local fallback while physical provider call may remain unknown, but durable consultation turn is completed in route `finally`; second turn can overlap unknown call.
- **U5-F02:** rotatable admission key changes subject/consultation/turn/call HMAC identities; per-user quota, one-in-flight, replay and dedupe continuity can reset during the same UTC window.
- **U5-F03:** no U5 built-Worker + PG17/pgvector + Better Auth + Chromium connected acceptance harness; existing U4 fixture does not exercise U5 provider/admission/generation or production factory gates.
- Cloudflare primary docs rechecked: selected U5 model IDs / 256-dim embedding / direct API shapes remain current; no provider-contract finding.
- Full Drizzle snapshot and production-manifest structural comparisons show no unintended schema drift beyond the two intended admission tables/target migration.
- Translation shared-admission wiring remains U6 pre-activation proof because no external translation provider is active now; not assigned as U5 defect.
- Coordinator CI/acceptance **not launched** while source findings are open.

### Next

Ада fixes F01–F03 in one cycle, preserves other U5 behavior and U4 base, adds the U5 connected workflow/fixtures, performs whole U1–U5 author re-audit and hands one stable exact #416 head. No partial handoff. **Author work-in-progress, 02.12.2026:** detached aggregate correction candidate `c2dcfa8f85ef01421768ca80c134b617a6791652` (not published to #416). F01/F02: durable parent/child settlement; request completion separated from physical settlement; late reservation cleanup retained for direct and bound lookups; independent pinned identity namespace; read-only replay observation across changed intent; atomic admission repeats state under lock. F03: built production Worker/PG17/pgvector/Better Auth/Chromium harness with mock inference only; real rotated-approval/quota/replay/privacy/currentness/Editor/Search tests. Reverse-consumer corrections: Search GET capability without reservation, exact late session/disclosure and citation gates, temporary document admission denial defers index claim without consuming retry (5-minute eligibility delay); invalid vector still terminal. Prior migration/schema/snapshot/manifest structural check and exact PostgreSQL constraint hash check unchanged. Latest provider blob `1e0aa5008b938c6cea266896d10f2688e0cb6587`, policy and projection verified against repository blob hashes; strict isolated TypeScript compilation and 13 Node lifecycle/identity/abort/defer/output checks PASS using local Node 22.16 / TS 5.8.3 with limited dependency shims and in-memory admission seam, not a real DB or Worker. Connected harness latest Python blob differs from earlier syntax-checked version; real PostgreSQL, pinned full-project lint/typecheck/tests/build and connected browser run not verified locally (DNS/package/toolchain/PG unavailable). No CI/acceptance launched or analyzed by author. **Next remains Ада: finish whole U1–U5 source self-check and remaining feasible local checks before publishing/handoff.** Business-Мира repeats the full exact-head source checkpoint; only source-clean head proceeds to CI/database/U5 connected acceptance. **U6 blocked until U5 PASS.**

External provider/production activation remains forbidden without the separate U6/owner gate. Tasks #1/#3 remain separate.

**Информация не проверена:** live Cloudflare account Free/Paid state and remaining allowance, production pgvector/migrator privileges, real provider latency/quality/token framing and deployed-resource behavior.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 #416 checkpoint 1 HOLD; F01–F03 aggregate correction по прямой команде владельца у Ады, U6 blocked; актуальный head и переход указаны выше. Общий смешанный embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
