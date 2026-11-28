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

## Активное назначение — U1 correction 2

Technical plan Лёвы принят: **PASS**. [План](../stages/user-ai/PLAN.md) · [Plan review](../stages/user-ai/REVIEW.md)

Delivery mode: stacked U1 → U6. Реализатор — Ада. Первый/final assembly PR — `#403`, branch `feature/user-ai-u1`, base `main` `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

[Coordinator review](../stages/user-ai/U1-REVIEW.md):

1. Head `f17bd79edb3c2b35aee47ac5669513dbd404bfda` — HOLD по U1-F01 lint.
2. Ада исправила U1-F01 bounded correction; новый head `d6578d092a62db52606bc5099b9e5d37f82e0b92`.
3. Повторный CI `46178325584`: Lint **PASS**, значит U1-F01 закрыт.
4. Тот же CI: Typecheck **FAIL** с U1-F02 / TS6307 — новый `tests/database/owner-authorization.test.ts` импортирует `app/consultant/disclosure.server.ts`, который отсутствует в file graph composite project `tsconfig.node.json`.
5. Предыдущий head подтвердил PASS всех connected acceptance и database job; на текущем head до HOLD уже повторно PASS SA04-M2, AUTH-05, SA04-L3 и Topic Watch. Других подтверждённых runtime/source blockers нет.

Текущий переход:

1. Ада исправляет только U1-F02, сохраняя единый canonical `projectDisclosure` и U1 runtime semantics.
2. Ада выполняет source self-check correction diff и передаёт новый stable exact head Business-Мире.
3. CI/acceptance Ада не запускает и не анализирует.
4. Business-Мира заново запускает применимые checks и повторяет coordinator checkpoint всего U1.
5. U2 остаётся заблокирован до PASS U1.

Business-Мира не затрагивает ChatGPT-control и Admin/Moderation AI. External provider, production resources, secrets и Stage 6 не активированы.
