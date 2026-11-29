Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage E в #408 передан Мире на coordinator checkpoint.** Stage D #407 принят coordinator PASS на exact head `28aba9411c47839258048fad5cec0ec25027ceed`. #408 — `feature/chatgpt-forum-control-stage-e`, base `feature/chatgpt-forum-control-stage-d`, initial setup head `29b0970b3cb18ad977d1cc100ce46527ae5f786b`. Исполнитель Stage E — Лена. [Stage D review](stages/D/REVIEW.md)

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Stage C реализовал Лёва; coordinator checkpoint Миры — PASS.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Stage D implementation PR — #407, ветка `feature/chatgpt-forum-control-stage-d`, base `feature/chatgpt-forum-control-stage-c`; coordinator PASS на `28aba9411c47839258048fad5cec0ec25027ceed`.
- Stage E implementation PR — #408, ветка `feature/chatgpt-forum-control-stage-e`, base `feature/chatgpt-forum-control-stage-d`.
- Исполнитель Stage E — Лена.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена завершила реализацию и source-level author self-check Stage E в #408 на exact head `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f` (base accepted D `28aba9411c47839258048fad5cec0ec25027ceed`). **Передано Мире на coordinator checkpoint.** [Результат и границы проверки](agents/lena.md). Мира запускает применимые CI/connected acceptance и проверяет весь bounded Stage E на stable exact head. Runtime/typecheck/acceptance Леной не проверены. Stage F не начинать до coordinator PASS.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 coordinator checkpoint — PASS на `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; активирован U2 в draft PR `#406`, base `feature/user-ai-u1`; координатор — Business-Мира, реализатор — Ада. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 implementation

**Самостоятельная задача №2: checkpoint 3 HOLD; после полного повторного review Аде возвращён единый пакет F05+F06+F07.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer/correction owner: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; coordinator checkpoint: **PASS**.
- U2 implementation PR: `#406`, branch `feature/user-ai-u2`, base accepted U1.
- Reviewed exact head: `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`.
- Coordinator checkpoint 3 after full re-review: **HOLD**. [Review](stages/user-ai/U2-REVIEW.md)

Предыдущий handoff «только U2-F05» superseded. Полный повторный проход всего U2 на том же exact head выявил единый remaining package:

1. **U2-F05** — race connected fixture при чтении 409/401 response body после штатной revalidation/navigation.
2. **U2-F06** — отсутствует identity-freshness barrier для cross-tab/cross-window logout/account switch; старый actor-specific private state может оставаться видимым до canonical refresh/следующего 409.
3. **U2-F07** — direct U2 acceptance fail-fast одной цепочкой и после первого failure не выполняет независимые поздние группы.

F01/F03/F04 закрыты; main CI `46262593797` и generic/regression acceptance PASS.

Ада выполняет **один** bounded correction package F05+F06+F07 и полный source-level self-check всего U2 результата:

- сохранить real 409/401 без production timing workaround;
- скрывать старое actor/private state и protected cards до identity/authorization refresh; same active session сохраняет consultation, logout/switch очищают, включая logout→login того же actor;
- добавить cross-tab/window shared-cookie cases и permission-downgrade case;
- разделить direct acceptance на независимые группы/jobs с агрегированием всех failures: guest EN/RU/HE; continuity Search/topic/Help/Editor/Settings/locale; logout; отдельный 409; отдельный 401; mobile/RTL/viewport;
- сохранить real Worker/PostgreSQL/native auth/Chromium и все прежние strict assertions;
- CI/acceptance не запускать и не анализировать.

**Информация не проверена**: physical mobile OS keyboard и literal desktop browser zoom; текущая automation использует bounded viewport/reflow + CDP 2x. U3 не начинать до PASS U2.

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
