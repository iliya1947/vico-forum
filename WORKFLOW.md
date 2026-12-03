Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Final correction #399 — COORDINATOR PASS.** Stable exact head `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. M-01–M-07, FC-F01 и FC-F02 закрыты; source/blast-radius review PASS. Main CI `47030229458` SUCCESS (`checks` + `database`); 21/21 фактически исполнявшихся applicable acceptance SUCCESS, включая Forum-control `47030231924` с первой фактической попытки. Failures отсутствуют. [Review](stages/FINAL-CORRECTION-REVIEW.md).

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
7. Final correction predecessor `6ad83844780c81d7016752d651c1c7d2a8ecb907` был HOLD из-за FC-F02 (stale manual Move fixture).
8. Final corrected head `e6b02386a4c6f65e28376cd95919a42e0220e2fd`: **COORDINATOR PASS**. FC-F02 source-closed; CI `47030229458` SUCCESS; 21/21 applicable acceptance SUCCESS; failures отсутствуют.

## Следующий переход

Следующий отдельный этап — **независимый whole-feature review #399** на том же stable exact head `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. Reviewer должен быть неавтором проверяемой реализации; Лёва как автор G/H/I не подходит. Перед активацией reviewer Мира оформляет нейтральный handoff без передачи собственных технических выводов как исходной посылки. Stage 6 не активировать.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U5 accepted; U5 exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`. **U6 correction 1 author handoff:** #419 `48b039d640354d3015c3928530d3ec8babae87c5`. U6-F01/F02 addressed by Business-Лёва; closure/PASS belongs to a new checkpoint of Business-Мира. [Current U6 result](stages/user-ai/U6-RESULT.md) · [Previous HOLD review](stages/user-ai/U6-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U6 correction 1 / повторный checkpoint Миры

- Draft [#419](https://github.com/iliya1947/vico-forum/pull/419), base exact accepted U5 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; новый stable exact **`48b039d640354d3015c3928530d3ec8babae87c5`**. Автор correction — Business-Лёва.
- Предыдущий `b489686` получил HOLD. [Coordinator review](stages/user-ai/U6-REVIEW.md) не переписан: closure F01/F02 присваивает только повторная проверка Миры.
- **F01 author correction:** AUTH-04 source/test восстановлены до accepted U5; bounded U6 больше их не меняет. Реальная baseline diagnosis сохранена для [отдельного маршрута](research/auth-04-json-cast-baseline.md).
- **F02 author correction:** stable task scope + exact attempt, mandatory event lifetime до dispatch, owned settlement/reconciliation, no-refund. Existing opaque scope column используется без schema/migration changes. Unknown retry differential before FAIL / after PASS; provider/census 39 tests и real-PG admission 63 tests PASS.
- U2 native / U4 / U5 full F03 / U6 connected повторно PASS. Полный current author regression и limits — в [U6 result](stages/user-ai/U6-RESULT.md); [operations](stages/user-ai/U6-OPERATIONS.md) обновлён. U6 net 18 paths; cumulative U1–U6 131 paths.
- **Следующая — Business-Мира задачи №2:** повторить полный exact-head U6 source/contract/whole-feature checkpoint и reverse/same-class consumers; только SOURCE-CLEAN переходит к coordinator CI/database/connected checks. Автор GitHub CI/acceptance не запускал/не анализировал. Coordinator PASS pending.
- Production provider/consumer/binding/secret/cron/traffic inactive; external Stage 6 отдельно. #419 stacked draft/no separate merge. Final independent reviewer должен быть другим агентом из-за авторства Лёвы в U5/U6.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 accepted на #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; U6 correction 1 передана в #419 `48b039d640354d3015c3928530d3ec8babae87c5`, следующий gate — полный повторный checkpoint Business-Миры. [Result](stages/user-ai/U6-RESULT.md). Общий mixed embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
