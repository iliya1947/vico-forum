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

**Самостоятельная задача №2: correction 6 (F08 correction 2) передана Business-Мире; требуется coordinator checkpoint 6.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer: Ада; author correction handoff complete.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; checkpoint **PASS**.
- U2 draft implementation PR: `#406`, branch `feature/user-ai-u2`, base accepted U1.
- Previous reviewed exact head: `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`, checkpoint 5 **HOLD** ([review](stages/user-ai/U2-REVIEW.md)).
- New stable exact head: `8eb76fe66c263359ad95aca5f8599c171d1f1a04`. [Author result/evidence/limits](stages/user-ai/U2-RESULT.md).

Correction 2 splits real shared-cookie/native-auth/BroadcastChannel (3 groups) from actual OS hide/restore (2 groups; native Chrome with Openbox and CDP no-defaults). Trusted events, observable private gate, canonical response, binding/consultation ID and zero unsolicited turn assertions. All 15 independent groups and ten unaffected strict groups retained; production and U1 unchanged. Local native raw CDP probes 10/10 and reduced-DOM BroadcastChannel probes 6/6, changed Python blocks and workflow syntax PASS; these do not prove connected outcomes. Ada did not run/analyze CI/acceptance.

**Next:** Business-Мира executes applicable coordinator CI/acceptance and one full U2 review on exact head `8eb76fe66c263359ad95aca5f8599c171d1f1a04`, all groups and relevant regressions, collecting all findings. F06/F08/F02 OPEN until proof; no U3 until PASS.

**Информация не проверена:** exact runner Chrome/Playwright 1.62 no_defaults real Worker/PG connected outcomes, full project checks, physical mobile OS keyboard and literal desktop browser zoom.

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
