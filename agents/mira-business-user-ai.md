Этот файл хранит рабочий контекст Business-Миры для отдельной задачи User AI / Vico Consultant.

# Business-Мира — User AI

Назначение владельца: координатор **задачи №2** из трёх направлений #300 — User AI.

## Не входит

1. ChatGPT-control (`#399/#402/#405/#407`) — отдельная задача №1.
2. Admin/Moderation AI — отдельная задача №3.
3. Старый общий embedded-AI technical planning — не использовать как объединённый план.

## Действующий вход

1. `research/user-ai-product-concept.md` — согласованный product contract.
2. D-25–D-32 и актуальные решения по разделению задач.
3. Актуальные `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md` и профильные source-of-truth из `main`.
4. `stages/user-ai/PLAN.md` — принятый technical plan; `stages/user-ai/REVIEW.md` — PASS.
5. `research/user-ai-product-scope.md`, `research/embedded-ai-concept-v1.md` и `stages/embedded-ai/SCOPE.md` — superseded для задачи №2.

## Принятый U1

U1 coordinator checkpoint: **PASS** на exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`. [U1 review](../stages/user-ai/U1-REVIEW.md)

1. CI run `46214454363` — success: checks и database PASS.
2. Все exact-head connected acceptance — PASS; active/failing runs отсутствуют.
3. U1-F01, U1-F02 и U1-F03 закрыты на одном final head.
4. `main` на момент U1 PASS и текущей U2 HOLD-проверки остаётся `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
5. U1 отдельно в `main` не merge: это нижняя ступень stacked delivery.

## Принятый U2

U2 coordinator checkpoint: **PASS** на exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`. [U2 review](../stages/user-ai/U2-REVIEW.md)

1. #406 остаётся open draft и не merge: это промежуточная stacked ступень.
2. Main CI `46530422211` — full PASS: checks + database.
3. Direct U2 `46530421977` — full PASS: все 15 independent groups.
4. Все фактически исполнявшиеся exact-head generic/regression acceptance — PASS; failures/active runs отсутствуют.
5. U2-F01–U2-F09 закрыты на одном final head.
6. Принятый U2 становится lower stage для U3.
7. `main` независимо сдвинулся до `b02a6ca2443285201e5890cef4794e60b6a46420`; это не изменяет accepted stacked base U1→U2 и не является основанием ребейзить промежуточный U3.
8. Физическая mobile OS keyboard и literal desktop zoom не воспроизводятся automation; passing evidence использует reduced viewport/reflow + real CDP 2x proxy.

## Активное назначение — U3

Implementation PR: **#410**  
Branch: `feature/user-ai-u3`  
Base: accepted U2 exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`  
Setup head: `4a689abd47610961b213e8cc05f71f53bfb9504f`  
Implementer: **Ада**

U3 scope по принятому `PLAN.md`:

1. bounded canonical forum projections/readers для общего retrieval;
2. derived source/index schema и миграции в существующей PostgreSQL web-БД;
3. lexical fallback Search/Help foundation;
4. fake/mock provider boundary только для тестов/архитектуры, без external inference;
5. source versions/generations, lease, cleanup и bounded backfill;
6. create/edit/hide/restore/best-answer source lifecycle;
7. current visibility/revision/permission semantics и fail-closed stale/hidden sources.

Не входит в U3:

1. U4 hybrid Search + Consultant discovery wiring;
2. U5 Workers AI/embeddings/generation/external provider;
3. U6 rollout, production resources, secrets, paid activation;
4. persistent consultation transcript;
5. задачи №1 ChatGPT-control и №3 Admin/Moderation AI.

Порядок:

1. Ада реализует весь bounded U3 scope в #410.
2. Перед handoff выполняет полный source-level author self-check всего U3 result, включая migrations/schema/grants, lifecycle writers/readers, backfill/lease/cleanup и reverse consumers.
3. Ада не запускает и не анализирует CI/acceptance.
4. Передаёт Business-Мире один stable exact head #410 и author evidence.
5. Business-Мира делает полный exact-head coordinator checkpoint U3.
6. U4 заблокирован до PASS U3.

External provider, production resources, secrets и Stage 6 не активированы.
