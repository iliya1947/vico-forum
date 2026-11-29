Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

Stage B принятого `PLAN.md` завершён **PASS** на #402 exact head `8f60bc580fd6daea0f2c4caee78921385187236c`. B-F01 и B-F02 закрыты; CI `46207488040` и Forum-control OAuth/GitHub Chromium acceptance `46207969717` — success. **Stage C активирован** в stacked draft PR `#405` (`feature/chatgpt-forum-control-stage-c`) поверх принятого Stage B. Стартовый head `59d3b0bc40c1dfbb3950b98fa6e37a1a0b8f5036` содержит только пустой технический commit и не меняет implementation diff. Исполнитель Stage C — **Лёва**.

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Исполнитель Stage C — Лёва; после его source-level author self-check следующий checkpoint проводит Мира.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

**Stage C передан Лёве** в `#405`. Результат этапа: полный read contour из принятого плана, закрытые projections/filters и версии, preflight и immutable task plan без запуска write. Лёва выполняет реализацию и source-level author self-check, не запускает и не анализирует CI/acceptance, затем передаёт Мире stable exact head. Stage D не начинать до coordinator PASS Stage C. `#402` не изменять.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; выбран stacked U1 → U6. Активирован U1 в draft implementation PR `#403`; координатор — Business-Мира, реализатор — Ада. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U1 implementation

**Самостоятельная задача №2: correction U1-F02 передана Business-Мире на повторный coordinator checkpoint.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`, base `main` `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
- Stable implementation head: `52749be1ebd137358093a3b4b3e01645f33e7030` (подтверждён в #403).

Текущий scope U1: live session/AccountState guards, current permission/disclosure snapshot, capability-filtered knowledge catalog, server-built canonical links и deterministic navigation без LLM/provider calls.

Не входят: launcher/dialog UI, consultation store, semantic index/retrieval, database migrations, Workers AI, production/Stage 6, U2+, ChatGPT-control и Admin/Moderation AI.

На предыдущем head coordinator HOLD по U1-F02 / TS6307 ([review](stages/user-ai/U1-REVIEW.md)). Ада исправила только `tsconfig.node.json`: добавила `app/consultant/disclosure.server.ts` в include. Source self-check подтвердил одну добавленную строку, включение всех новых node-графов U1 и отсутствие изменений canonical disclosure/runtime. CI/acceptance не запускала и не анализировала; фактический typecheck не проверен. Результат: [`agents/ada.md`](agents/ada.md). Следующий агент — Business-Мира: применимые checks и повторный coordinator checkpoint U1 на новом exact head. U1 PASS не присвоен; U2 не начинать до coordinator PASS.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран, Ада передала реализацию U1 в #403 Business-Мире на coordinator checkpoint. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
