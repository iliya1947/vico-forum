Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage F активирован в #409.** Stage E #408 принят coordinator PASS на exact head `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`. #409 — `feature/chatgpt-forum-control-stage-f`, base `feature/chatgpt-forum-control-stage-e`, initial setup head `eca3263c31b622a2e14f7445cfff12caec69dada`. Исполнитель Stage F — Лена. [Stage E review](stages/E/REVIEW.md)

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
- Stage F implementation PR — #409, ветка `feature/chatgpt-forum-control-stage-f`, base `feature/chatgpt-forum-control-stage-e`.
- Исполнитель Stage F — Лена.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена завершила Stage F implementation и source-level author self-check. #409 stable exact head `591bd5bdf0305831d0e50872a23382d985a5e0b8`, accepted E base unchanged. Все 25 connected writes реализованы; [авторский результат](stages/F/IMPLEMENTATION.md). **Следующий владелец — Мира:** выполнить prescribed exact-head CI и local connected acceptance, провести coordinator checkpoint по PLAN; подтверждённые дефекты вернуть Лене либо зафиксировать PASS. Compilation/CI/runtime/acceptance information not verified by author. Stage G/H/I и production Stage 6 не начинать до соответствующих переходов.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 coordinator checkpoint — PASS на `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; активирован U2 в draft PR `#406`, base `feature/user-ai-u1`; координатор — Business-Мира, реализатор — Ада. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 implementation

**Самостоятельная задача №2: checkpoint 5 HOLD; F08 correction 2 + F06 connected proof возвращены Аде.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer/correction owner: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; coordinator checkpoint: **PASS**.
- U2 implementation PR: `#406`, branch `feature/user-ai-u2`, base accepted U1.
- Reviewed exact head: `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`.
- Coordinator checkpoint 5: **HOLD**. [Review](stages/user-ai/U2-REVIEW.md)

Main CI `46512751814` PASS. Direct U2 runs `46512749445` and `46512777514` оба выполнили все 15 groups: 10 PASS, те же 5 FAIL. F08 correction с headed Chromium/Xvfb не устранил неверный precondition: все пять failures timeout на `background_original: page.wait_for_function("!document.hasFocus()")` до auth/permission transitions. F06 поэтому не закрыт. F05/F07 остаются CLOSED.

Primary Playwright docs фиксируют, что multiple Pages ведут себя как focused/active pages; `bring_to_front` не является контрактом, что другая Page потеряет `document.hasFocus()`. Поэтому следующий correction не должен строиться вокруг cross-page `hasFocus`.

Ада выполняет один bounded cycle: auth cross-context cases проверяет через real shared-cookie/native-auth/BroadcastChannel path без focus precondition; same-session return и permission downgrade — через реально воспроизводимый browser/OS lifecycle с passive trusted-event observation и production gate, без manual `dispatchEvent`/internal handlers. Production freshness code без нового runtime evidence не менять. Сохранить 15 independent groups и все strict assertions. После полного source-level self-check всего U2 передать stable head Business-Мире; CI/acceptance не запускать и не анализировать.

AP-10 duplicate run `#1822` имел transient local Worker `ECONNRESET`; same-head AP-10 `#1820` PASS. Это не подтверждённый U2 source defect.

**Информация не проверена:** F06 connected outcomes, physical mobile OS keyboard и literal desktop zoom. U2-F02 открыт; U3 не начинать до PASS.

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
