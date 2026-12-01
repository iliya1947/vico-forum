Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — coordinator HOLD на exact head `85981e283e268b3ac3622a259ea28136e7fc540a`.** Main CI `46547476611` SUCCESS; generic/regression acceptance SUCCESS. Targeted Forum-control `46547480542` дважды FAIL из-за G-F02 local receipt-publication observation race; connected G markers не достигнуты. Source review подтвердил G-F01 authorization→measure causal dependency gap и G-F03 occupied custom-role slug conflict→stale regression. [Review](stages/G/REVIEW.md). Correction owner — Лена. Stage H заблокирован.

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

Лена исправляет G-F01, G-F02 и G-F03 одним bounded correction cycle в #411, выполняет полный source-level self-check Stage G и передаёт Мире один новый stable exact head. CI/acceptance Лена не запускает и не анализирует. До PASS G Stage H не начинать. После PASS G Мира создаёт/активирует stacked Stage H для Лёвы, после PASS H — Stage I также для Лёвы.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 coordinator checkpoint — PASS на `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; активирован U2 в draft PR `#406`, base `feature/user-ai-u1`; координатор — Business-Мира, реализатор — Ада. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 accepted / U3 coordinator checkpoint

**Самостоятельная задача №2: U2 PASS; активирован stacked U3.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; plan review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; **PASS**.
- U2 PR: `#406`, branch `feature/user-ai-u2`; accepted exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`; coordinator checkpoint **PASS**. Review: `stages/user-ai/U2-REVIEW.md`.
- U3 draft PR: `#410`, branch `feature/user-ai-u3`, base `feature/user-ai-u2` exactly at accepted U2 head.
- U3 setup head: `4a689abd47610961b213e8cc05f71f53bfb9504f`.
- U3 author handoff exact head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`. Source-level author review and available independent checks completed; no acceptance PASS claimed. [Author result, verification and explicit limitations](stages/user-ai/U3-RESULT.md). Business-Мира owns the exact-head coordinator checkpoint now.

U2 final evidence: main CI `46530422211` PASS, direct U2 `46530421977` PASS all 15 groups, all exact-head generic/regression acceptance PASS; F01–F09 CLOSED. #406 remains intermediate draft and is not merged.

### Active U3 scope

1. bounded canonical forum projections/readers for retrieval;
2. derived source/index schema + migrations in existing PostgreSQL web DB;
3. lexical Search/Help fallback foundation;
4. fake/mock provider boundary only; no real external inference;
5. source generation/version, leases, cleanup and bounded backfill;
6. create/edit/hide/restore/best-answer lifecycle integration;
7. current visibility/revision/permission semantics and fail-closed stale/hidden source behavior.

### U3 boundaries

- No U4 hybrid Search/Consultant discovery wiring.
- No U5 Workers AI/embeddings/generation/external provider.
- No U6 rollout/production resources/secrets/paid activation.
- No persistent consultation transcript.
- Do not touch ChatGPT-control or Admin/Moderation AI.

### Next

Business-Мира выполняет полный coordinator checkpoint #410 на переданном exact head, включая actual PG17/pgvector migration, Drizzle generation/schema manifest parity, full typecheck/CI и все требуемые direct/generic/regression acceptance. Непроверенные автором runtime условия перечислены в U3-RESULT.md; не считать их PASS на основании mock-проверок. При FAIL — конкретные findings Аде, correction на U3. Ада не запускает и не анализирует CI/acceptance. U4 не начинать до PASS U3.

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
