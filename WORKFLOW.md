Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage G #411 — coordinator HOLD on `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`.** Exhaustive whole-Stage pre-correction re-audit completed: no additional confirmed current-Stage-G defects. G-F01–G-F05 CLOSED; **G-F06 OPEN with confirmed root cause**: final browser scenario inherits an exhausted disposable Better Auth `/oauth2/token` rate-limit bucket and its 21st token request receives 429 before sign-out. New real-PG canonical `/sign-out` regression PASS; production OAuth/sign-out defect not confirmed. Correction owner — Лена; test/fixture budget isolation only. [Review](stages/G/REVIEW.md). Stage H blocked.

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

Лена исправляет **только G-F06 local fixture budget isolation**. Exhaustive re-audit confirms this is the sole current Stage-G blocker; Better Auth budget ledger leaves token as the only overflow (21 requests against 20/60s; final scenario after deliberate reset uses 2 token requests).  независимый final-session scenario не должен наследовать уже исчерпанный `no-trusted-ip|/oauth2/token` bucket предыдущих сценариев, при этом native OAuth token limiter остаётся включённым и production semantics не меняются. После correction final connected path обязан пройти live mint → canonical `/sign-out` → old access 401 → replacement Owner non-revival → exact `400 invalid_grant` old refresh → no-external guard → `original-session-termination`. После одного stable exact head — полный coordinator checkpoint Миры. CI/acceptance Лена не запускает и не анализирует. Stage H не начинать до PASS G; после PASS G Мира активирует H для Лёвы, после PASS H — I для Лёвы.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — technical plan принят: PASS; stacked U1 → U6. U1 и U2 coordinator checkpoints — PASS; U3 в draft PR `#410` на checkpoint 1 HOLD, активна bounded F01 correction у Ады. Координатор — Business-Мира. Задача ведётся отдельно от ChatGPT-control и Admin/Moderation AI.
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U2 accepted / U3 correction 1 handoff

**Самостоятельная задача №2: U3 correction F01/F02 передана Business-Мире на checkpoint 2. HOLD не снят.**

- Coordinator: Business-Мира.
- Accepted plan: `stages/user-ai/PLAN.md`; plan review: `stages/user-ai/REVIEW.md`.
- Delivery mode: stacked U1 → U6.
- Implementer: Ада.
- First/final assembly PR: `#403`, branch `feature/user-ai-u1`.
- U1 accepted exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; **PASS**.
- U2 PR #406 accepted exact head: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`; **PASS**.
- U3 draft PR: `#410`, branch `feature/user-ai-u3`, base accepted U2.
- Previous reviewed U3 head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`; checkpoint 1 HOLD. [Review](stages/user-ai/U3-REVIEW.md).
- New stable exact head: `83cf92398ffb644b1345f1e97aca6d8e582036d9`. [Author result/evidence/limits](stages/user-ai/U3-RESULT.md).

F01: remove solution-moderation status from SQL and nested public DTO; explicitly allowlist five ordinary-public post fields. Real PG regression authored using canonical Help moderation writer, both retrieval scopes, input/document and ready-index evidence, unchanged generation/digests/provider call count; canonical outdated presentation unchanged. F02: both navigation tests synchronize on the identified page's rendered requesting/pending state, control deferred actions and resolve them inside async RTL act; production component unchanged. All old lifecycle assertions retained. Exact four changed files independently hash-verified and transpiled; 80 isolated runtime/SQL-contract/transpile assertions PASS. Full source recheck and 1,293-blob tree comparison; no migration/schema/grants/production UI or U2 changes.

### Next

Business-Мира repeats the full U3 exact-head checkpoint on `83cf92398ffb644b1345f1e97aca6d8e582036d9`: real PG17/pgvector new moderation-privacy regression, navigation tests and all applicable CI/direct/generic/regression acceptance, migration metadata and Drizzle parity. Collect all findings before decision. F01/F02 remain open pending coordinator evidence. Ада CI/acceptance не запускала и не анализировала.

**Информация не проверена:** actual new PG17 and React Router/RTL/Vitest regression execution, pinned dependency full typecheck/build and actual production migrator first-time pgvector install capability (U6 prerequisite). No production actions, no merge, no U4 until PASS.

## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI ведётся отдельной Business-Мирой как самостоятельная задача №2; план Лёвы принят, stacked U1 → U6 выбран; U1 и U2 приняты, U3 в #410 на checkpoint 1 HOLD с bounded F01 correction у Ады. Общий смешанный embedded-AI technical planning не возобновляется. Admin/Moderation AI остаётся отдельной задачей №3. ChatGPT-control ведётся текущей Мирой отдельно.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
