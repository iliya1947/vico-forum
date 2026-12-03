Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final correction #399 — Лена, M-01–M-07 aggregate cycle.** Независимый review Марка HOLD и верификация Миры подтвердили 7/7 current-task defects на исходном head `8dc33a0dba0b75d10dc712795b564361149f5ad8`. Лена исправляет весь пакет одним циклом в существующем #399; partial handoff запрещён. [Correction package](stages/FINAL-CORRECTION.md). Intermediate candidate `d78a7b80d481e814d9a83a319249f8ed52272ab6`: M-01–M-07 source corrections and regression scenarios added (57/57 positive canonical reader coverage in source); final cumulative author audit pending; [Lena WIP](agents/lena.md). No handoff.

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

Разработчик активирует **Лену**. После полного M-01–M-07 correction и author self-check Лена возвращает один stable exact #399 head Мире. Мира затем повторяет source review всего correction/blast radius; CI/acceptance до source-clean нового head не запускать. После coordinator PASS тот же head повторно проверяет Марк.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 accepted. U5 correction 3 **AUTHOR HANDOFF**, exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`: aggregate F07–F09 и whole U1–U5 author self-check завершены Business-Лёвой. Следующая — **Business-Мира**, full exact-head source checkpoint, затем coordinator checks. Local connected F03 и полный PG suite PASS; unit retry/остальные evidence limits указаны в [результате](stages/user-ai/U5-RESULT.md#correction-3). Это не coordinator PASS; U6 blocked.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 correction 3 передан Мире

- Draft [#416](https://github.com/iliya1947/vico-forum/pull/416), stable exact head `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`. Fast-forward четыре commits от checkpoint-3 HOLD `b13dd259b555bdff5b046df9b581889d941aa5af`, включая исходный detached candidate Ады `38d876511fc1b824011a72ee058246abd9f94672`.
- Business-Лёва завершил **весь** технически эскалированный пакет F07–F09 и author self-check накопленного U1–U5: F07 independently verified real PG; F08 pinned lint; F09 actual client loader-observation cancellation и дальнейшая sync Playwright route starvation воспроизведены и исправлены в harness. Production guards/таймауты не ослаблены.
- Локальные connected F03, полный PostgreSQL suite **126/126 files / 2094/2094 tests**, lint/typecheck/production+preview builds, migration/schema/privilege checks — PASS. Application suite: 3520/3521 first run; весь единственный failed file затем **15/15 PASS**. Первоначальные timezone-dependent database failures исчезли при штатном UTC runtime; подробные evidence/versions/границы сохранены в [U5 result](stages/user-ai/U5-RESULT.md#correction-3).
- **Следующая — Business-Мира:** повторить полный source/contract checkpoint всего U5 на этом exact head и взаимодействий U1–U4. Только после source-clean нового head запускать свежие coordinator CI/database/U5 connected checks. Автор GitHub CI/acceptance не запускал и их результаты не анализировал.
- Предыдущий coordinator HOLD и findings остаются историческим review [U5-REVIEW.md](stages/user-ai/U5-REVIEW.md); автор не изменяет его решение и не присваивает себе PASS. **U6 blocked до coordinator PASS U5**, #416 draft/no separate merge.
- Production/provider binding, secrets, cron и traffic не активированы; задачи #1/#3 не изменены. Live account/quality/token/deployed-resource gates остаются U6/owner scope.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 correction 3 передан Business-Мире на exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; полный coordinator checkpoint pending, U6 blocked. Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
