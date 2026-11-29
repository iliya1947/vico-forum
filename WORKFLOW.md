Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage D в #407 передан на coordinator checkpoint Мире.** Stacked base — принятый Stage C #405 exact head `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`; initial setup head #407 `afc4a4d43034d2badea44c532e771e1f946f3345`. Исполнитель — Лена. Stage D реализует первый канонический одиночный write Pin/Unpin и доказуемую квитанцию без расширения на Stage E+.

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Stage C реализовал Лёва; coordinator checkpoint Миры — PASS.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Stage D implementation PR — #407, ветка `feature/chatgpt-forum-control-stage-d`, base `feature/chatgpt-forum-control-stage-c`.
- Исполнитель Stage D — Лена.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

## Следующий переход

Лена завершила реализацию и source-level author self-check Stage D в #407 на exact head `4b997a3c5a74a5c316673a9a0c02ce34b91308a1` (base accepted C `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`). **Передано Мире на coordinator checkpoint.** [Результат и границы проверки](agents/lena.md). Мира запускает применимые CI/connected acceptance и проверяет весь bounded Stage D на этом stable head. Runtime/typecheck/acceptance Леной не проверены; CI не запускала и не анализировала. Stage E не начинать до coordinator PASS.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 coordinator checkpoint — PASS на `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; активирован U2 в draft PR `#406`, base `feature/user-ai-u1`; координатор — Business-Мира, реализатор — Ада. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 implementation

**Самостоятельная задача №2: checkpoint 2 HOLD, bounded correction возвращена Аде.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer/correction owner: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; coordinator checkpoint: **PASS**.
- U2 implementation PR: `#406`, branch `feature/user-ai-u2`, base accepted U1.
- Previous HOLD head: `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`.
- Reviewed correction head: `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`.
- Coordinator checkpoint 2: **HOLD**. [Review](stages/user-ai/U2-REVIEW.md)

Основной CI `46224128038` полностью PASS; active exact-head runs отсутствуют. U2-F01 закрыт: все шесть credential lifecycle routes исключены, AUTH-02b `46224127825` PASS без изменения existing fixture. Direct U2 Worker/PostgreSQL/native-auth/Chromium acceptance добавлен, но run `46224127910` дважды на одном SHA остановился на post-turn desktop Escape-close defect U2-F03. SA05 `46224127821` выявил U2-F04: generic Owner-dialog locator теперь видит одновременно Owner dialog и closed Consultant dialog.

Ада выполняет bounded correction 2:

1. исправляет post-send focus/Escape lifecycle так, чтобы desktop nonmodal Consultant закрывался Escape в real Chromium и при этом не крал сознательно переведённый background focus;
2. сохраняет connected assertion без click/focus workaround;
3. обновляет Owner-specific generic dialog selectors SA05 до точного Owner dialog, не ослабляя privacy/absence assertions и не меняя production Owner behavior;
4. перепроверяет весь найденный класс generic dialog consumers;
5. выполняет полный source-level self-check и передаёт новый stable exact head Business-Мире без запуска/анализа CI.

**Информация не проверена**: direct U2 browser scenarios после текущей точки U2-F03, физическая mobile OS keyboard и actual desktop browser zoom; viewport/reflow + CDP 2x остаются proxy evidence. U3 не начинать до PASS U2.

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
