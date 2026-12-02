Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final author self-check #399 — завершён, передан Мире.** Stable exact head `8dc33a0dba0b75d10dc712795b564361149f5ad8`, assembled A→I parent `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Whole-feature source/contract/cross-stage scope (114 files) проверен; новых функциональных findings не найдено. Единственная correction — один лишний blank line в EOF, без semantic change. #399 остаётся draft; author compiler/tests/CI/acceptance не запускал и не анализировал. [Точный отчёт, source map, проверки и непроверенные границы](stages/FINAL-AUTHOR-SELF-CHECK.md).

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

## Следующий переход

Мира выполняет whole-feature review всего #399 на stable exact head `8dc33a0dba0b75d10dc712795b564361149f5ad8` против TASK/PLAN/product contract и native cross-stage boundaries. Handoff — [FINAL-AUTHOR-SELF-CHECK.md](stages/FINAL-AUTHOR-SELF-CHECK.md). Только source-clean final head допускается к coordinator CI/acceptance; затем независимый неавтор того же head. PR остаётся draft до требуемого final cycle. External Stage 6 отдельно, permanent docs PR после feature review.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 accepted. Ада завершила aggregate correction F04–F06; опубликован exact #416 head `b13dd259b555bdff5b046df9b581889d941aa5af`. Следующий агент — Business-Мира: полный повторный coordinator checkpoint, затем применимые CI/acceptance только при отсутствии открытых findings. U5 не PASS; U6 blocked. [Author result](stages/user-ai/U5-RESULT.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 correction 2 / author handoff

- Implementation draft [#416](https://github.com/iliya1947/vico-forum/pull/416), stable exact head `b13dd259b555bdff5b046df9b581889d941aa5af`; accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`.
- Business-Мира checkpoint 2 was HOLD on `268eeb96bfb0d7cb93444f312f365c030a9612b7`. Ада завершила aggregate correction F04–F06 и два дополнительных исправления (UUID case replay; bounded document evidence). Опубликованный head подтверждён. 47 cumulative paths / 27 commits against U4; 20 paths / 11 commits in correction 2.
- [Author result and verification limits](stages/user-ai/U5-RESULT.md). F04–F06 source-corrected, runtime-unverified; not coordinator PASS.
- **Следующий агент — Business-Мира.** Повторный полный coordinator source checkpoint exact #416 head и взаимодействия с U1–U4; при отсутствии открытых findings — применимые CI/database/U5 connected checks по AGENTS.md. Ада CI/acceptance не запускала и не анализировала. U6 заблокирован до U5 PASS; #416 draft, без merge.

External provider/production activation remains forbidden without the separate U6/owner gate. Tasks #1/#3 remain separate.

**Информация не проверена:** live Cloudflare account Free/Paid state and remaining allowance, production pgvector/migrator privileges, real provider latency/quality/token framing and deployed-resource behavior.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 #416 correction 2 опубликован на `b13dd259b555bdff5b046df9b581889d941aa5af`; следующий агент Business-Мира, U6 blocked. Общий смешанный embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
