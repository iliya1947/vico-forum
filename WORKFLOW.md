Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage H #415 — HOLD on runtime blockers H-F01–H-F02; runtime review is NOT complete.** Exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c` passed exhaustive source review, but Forum-control browser stopped in seed before Stage-H flow and all 10 new H DB tests stopped in setup. H-F01/H-F02 are blocker-unblocking corrections, not a proven final defect list. Stage I blocked.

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
- Исходную реализацию Stage H выполнил Лёва. По прямой команде владельца **текущий H-F01–H-F02 correction package передан Лене**; это не меняет авторство уже выполненной Stage-H реализации и само по себе не переназначает Stage I.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

**Лена** исправляет единый blocker-unblocking H-F01–H-F02 package в #415. H-F01 включает все raw attachment timestamp schema drifts в browser seed и Stage-H DB evidence fixture: обязательные `created_at` нужны и для `forum_attachments`, и для `forum_post_attachments`. H-F02 исправляет Complaint authorization capability и UUID typing так, чтобы все 10 H DB tests действительно стартовали. После полного source/blast-radius self-check Лена передаёт один stable exact head без запуска/анализа coordinator CI. Мира затем повторяет whole-Stage source review и только после source-clean запускает runtime, который обязан фактически достигнуть ранее заблокированных H DB/browser сценариев. H-F01/H-F02 не считать окончательным defect list до завершения этого runtime. Stage I не начинать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 coordinator PASS. U4 accepted exact #414 head `f93a602df6634285ab4960151f4fba09e72888cb`; F01–F07 CLOSED. **U5 active under Business-Лёва** in draft #416, base accepted U4, empty setup head `820a1923408df82f6a271058ae392d6c186beaba`; U6 blocked until independent PASS U5. [U4 review](stages/user-ai/U4-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U4 PASS / U5 active

**Самостоятельная задача №2: U4 accepted; ownership transferred to Business-Лёва for U5/U6.**

### U4 final

- Accepted U3 base: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.
- U4 coordinator PASS exact #414 head: `f93a602df6634285ab4960151f4fba09e72888cb`.
- F01–F07 CLOSED.
- Main CI `46748731760` #10101: checks + database **SUCCESS**.
- Main suite: **261/261 files, 3474/3474 tests PASS**; F07 wiring 2/2; unchanged visibility-pending 5/5; Lint/Typecheck/Build/UI-preview/migration metadata/Drizzle all PASS.
- Real PG: **125/125 files, 2024/2024 tests PASS**; retrieval-index 21/21; retrieval-source 3/3; manifest 77 tables; runtime privileges/provisioning/credential/Worker smokes PASS.
- Connected acceptance: **23/23 actually executing workflows SUCCESS**, active=0, failures=0; dedicated U4 browser #8 and U2 Consultant regression #32 included.
- #414 remains intermediate stacked draft/no separate merge.

### U5

- Owner: **Business-Лёва**.
- Draft implementation PR: **#416**.
- Branch: `feature/user-ai-u5`.
- Base: `feature/user-ai-u4` exact accepted U4 `f93a602df6634285ab4960151f4fba09e72888cb`.
- Empty setup head: `820a1923408df82f6a271058ae392d6c186beaba`; changed files 0.
- Scope: mockable Workers AI adapters, translation-priority/account-wide hard admission, bounded public evidence/provider input, grounded current-topic short explanation, stale/false-source rejection, privacy-safe egress and U4 fallback.
- No production/external rollout authorization is implied. U6 remains blocked until independent coordinator PASS U5.
- Business-Лёва cannot be the independent coordinator/final reviewer of his own U5/U6 work; reviewer must be assigned separately.

Business-Мира's direct User AI assignment ended at U4 PASS unless explicitly reassigned. Ада has no U5/U6 assignment. Tasks #1/#3 remain separate.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U1–U4 приняты; U4 PASS на `f93a602df6634285ab4960151f4fba09e72888cb`. U5/U6 переданы Business-Лёве; U5 активен в draft #416 на empty setup head `820a1923408df82f6a271058ae392d6c186beaba`; независимый U5 reviewer ещё не назначен. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
