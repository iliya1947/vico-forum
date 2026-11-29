Этот файл хранит рабочий контекст Business-Миры для отдельной задачи User AI / Vico Consultant.

# Business-Мира — User AI

Назначение владельца: координатор **задачи №2** из трёх направлений #300 — User AI.

## Не входит

1. ChatGPT-control (`#399/#402`) — ведёт отдельная Мира.
2. Admin/Moderation AI — отдельная задача №3.
3. Старый общий embedded-AI technical planning — не использовать как объединённый план.

## Действующий вход

1. `research/user-ai-product-concept.md` — согласованный product contract.
2. D-25–D-32 и актуальные решения по разделению задач.
3. Актуальные `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md` и профильные source-of-truth из `main`.
4. `research/user-ai-product-scope.md`, `research/embedded-ai-concept-v1.md` и `stages/embedded-ai/SCOPE.md` — superseded для задачи №2.

## Активное назначение — U1 correction 3

Technical plan Лёвы принят: **PASS**. [План](../stages/user-ai/PLAN.md) · [Plan review](../stages/user-ai/REVIEW.md)

Delivery mode: stacked U1 → U6. Реализатор — Ада. Первый/final assembly PR — `#403`, branch `feature/user-ai-u1`, base `main` `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

[Coordinator review](../stages/user-ai/U1-REVIEW.md):

1. Head `f17bd79edb3c2b35aee47ac5669513dbd404bfda` — HOLD по U1-F01 lint.
2. Head `d6578d092a62db52606bc5099b9e5d37f82e0b92` — Lint PASS; HOLD по U1-F02 TS6307.
3. Ада исправила U1-F02 bounded correction одной include-строкой в `tsconfig.node.json`.
4. Новый head `52749be1ebd137358093a3b4b3e01645f33e7030`: Lint **PASS**, Typecheck **PASS**, значит U1-F01 и U1-F02 закрыты.
5. `Test` CI `46205410492` — **FAIL** только на U1-F03: strict route-shape fixture `app/routes/not-found.test.ts` не включает новый `consultant → routes/consultant.ts`. Всего 1 failed / 3369 passed tests.
6. Все connected acceptance и database job exact head `52749be1...` завершились **PASS**. Подтверждённых runtime/source regressions нет; единственный failure — unit `Test` / U1-F03.
7. `main` остаётся на принятой базе `99b40480cb4d777298aafb1ffae7f28cf0c6085d`; U2 не начат.

Текущий переход:

1. Ада исправляет только U1-F03: добавляет exact Consultant route в ordered strict fixture между Search и Popular, не ослабляя `toEqual` и catch-all invariant.
2. Ада выполняет source self-check correction diff и передаёт новый stable exact head Business-Мире.
3. CI/acceptance Ада не запускает и не анализирует.
4. Business-Мира заново запускает применимые checks и повторяет coordinator checkpoint всего U1.
5. U2 остаётся заблокирован до PASS U1.

Business-Мира не затрагивает ChatGPT-control и Admin/Moderation AI. External provider, production resources, secrets и Stage 6 не активированы.
