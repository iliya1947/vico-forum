Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final correction #399 — runtime HOLD / FC-F02.** Exact head `6ad83844780c81d7016752d651c1c7d2a8ecb907`: source review M-01–M-07 + FC-F01 был SOURCE-CLEAN, но coordinator runtime gate выявил один confirmed current-task test-fixture regression `FC-F02`. CI `47026191785`: `checks` SUCCESS, `database` FAILURE (5 Move tests). Все 20 sibling applicable acceptance SUCCESS; Forum-control initial failure в `47026195348` не воспроизвёлся — same-head failed-job rerun `143982715436` SUCCESS. [Review](stages/FINAL-CORRECTION-REVIEW.md).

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
7. Final correction runtime gate на `6ad83844780c81d7016752d651c1c7d2a8ecb907`: **HOLD / FC-F02**. Production M-03 semantics используют `forum-structure:read`, но ручной Move test helper в `tests/database/forum-admin-history.test.ts` остался на legacy `forum-structure`, поэтому 5 Move tests детерминированно получают `prepared-step-mismatch`. Остальной runtime пакет зелёный после diagnostic Forum-control rerun.

## Следующий переход

Следующая команда владельца активирует **Лену на единый FC-F02 correction cycle в #399**. Scope: синхронизировать ручные prepared-Move fixtures с `forumStructureReadDependency`, просканировать остальные test/fixture reverse consumers M-03, не откатывать production split `forum-structure:read` ↔ `forum-structure`, выполнить полный author self-check и вернуть один stable exact head. После этого Мира повторяет source/blast-radius review; coordinator CI + applicable acceptance запускаются только на новом source-clean head. Stage 6 не активировать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U5 accepted; U5 exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`, F01–F09 CLOSED. **U6 checkpoint 1: HOLD** on exact #419 `b489686e8103c661e510759e1a452e098959ca80`. Full source/contract review completed before coordinator CI; aggregate **U6-F01–F02** correction assigned to Business-Лёва. [U6 review](stages/user-ai/U6-REVIEW.md) · [U6 result](stages/user-ai/U6-RESULT.md) · [U5 review](stages/user-ai/U5-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U6 checkpoint 1 HOLD / correction

- U5 coordinator PASS: exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; F01–F09 CLOSED. [Accepted review](stages/user-ai/U5-REVIEW.md).
- U6 draft [#419](https://github.com/iliya1947/vico-forum/pull/419), base accepted U5; reviewed stable exact **`b489686e8103c661e510759e1a452e098959ca80`**. Автор — Business-Лёва.
- Business-Мира completed the full available U6 source/contract checkpoint across all 15 U6 paths and cumulative U1–U6 inventory before coordinator runtime. Decision: **HOLD**. [Full review](stages/user-ai/U6-REVIEW.md).
- **U6-F01 OPEN:** unrelated AUTH-04 email-change production/test correction is a real baseline auth defect but not required to complete User AI U6; remove it from bounded #419 and preserve its diagnosis for separate routing.
- **U6-F02 OPEN:** shared translation admission has exact attempt occurrence but no stable logical translation-task fence. A retry can issue a second physical call while the prior attempt remains unknown, or, if the same occurrence is reused, block a legitimate retry after known settlement. Add task-scope fencing, exact-attempt identity, guaranteed settlement lifetime and real-PG/provider retry regressions.
- Hebrew mute/context correction, 66-case RU/HE/EN synthetic corpus, no-egress/currentness/downgrade checks, shared reserve and inactive production provider state were source-reviewed; no additional confirmed U6 source defect found in the available checkpoint.
- Author local runtime evidence is not coordinator PASS. One all-green author full-DB invocation was not established; coordinator CI/database/connected acceptance **not launched** because source findings are open.
- **Correction owner — Business-Лёва.** One aggregate U6-F01/F02 cycle; no partial handoff. Return one stable exact #419 head after complete author source/blast-radius recheck.
- External provider/binding/secret/cron/traffic remains prohibited without separate owner/Stage-6 permission.
- After new handoff Business-Мира repeats the full exact-head U6 source checkpoint; only SOURCE-CLEAN proceeds to coordinator checks. Independent final whole-feature reviewer must not be Business-Лёва.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 final PASS on exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; F01–F09 CLOSED. U6 checkpoint 1 **HOLD** on exact #419 `b489686e8103c661e510759e1a452e098959ca80`; aggregate U6-F01/F02 correction assigned to Business-Лёва. [Review](stages/user-ai/U6-REVIEW.md). Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
