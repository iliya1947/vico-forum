Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

Stage B принятого `PLAN.md`: correction B-F01 на #402 exact head `9cca32e66474434abb690482598db4cd44bb3b06` прошёл полный CI `46175882665` — **PASS**. Coordinator checkpoint остаётся **HOLD** из-за B-F02: обязательный Forum-control local OAuth/GitHub Chromium acceptance `46176491366` воспроизводимо FAIL на attempt 1 и rerun attempt 2 после успешного Owner/consent checkpoint, до `canonical-overview-through-github-receipt`. Остальные 19 реально запущенных acceptance-наборов PASS. Лена подготовила diagnostic-only head `fef456028d4b01ab68e4a7f920f632d7a29f16a4`; причина пока не установлена. Ожидается targeted diagnostic acceptance Миры. Stage C заблокирован.

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Исполнитель Stage B — Лена (GPT-6.2); следующий checkpoint после её author self-check — Мира.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Мира — targeted diagnostic acceptance на #402 exact head `fef456028d4b01ab68e4a7f920f632d7a29f16a4` с новым secret-safe выводом. Передать Лене первый failing phase, относящиеся safe MCP/GitHub markers и aggregate DB-state. Лена затем локализует и исправляет подтверждённую причину B-F02, не ослабляя transport/security/lost-ACK boundaries. Контекст: последний раздел `agents/lena.md`. Диагностический head не является исправлением B-F02; CI/acceptance запускает и анализирует только Мира. **Stage C зарезервирован за Лёвой, но до PASS Stage B не активируется.**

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
