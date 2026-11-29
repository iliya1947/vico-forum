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

## U2 — coordinator HOLD

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD**.

1. Основной CI run `46220626105` полностью PASS: checks + database.
2. U2-only source scope в целом bounded; persistent storage/provider/retrieval/migrations/write authority не добавлены.
3. U2-only expected actor header принят как correlation guard, не authority; headerless U1 API contract сохранён.
4. **U2-F01:** `ConsultantProvider` смонтирован выше всего localized Outlet и добавляет guest Consultant links на credential lifecycle routes. Это создаёт второй sign-in link на reset-password и воспроизводимо ломает AUTH-02b connected browser contract; тот же workflow на accepted U1 head проходил.
5. **U2-F02:** нет прямого connected Chromium acceptance, который реально открывает новый Consultant panel и проверяет его native browser contracts.
6. `AUTH-02b` run `46220626266` failed; единственный diagnostic rerun failed job на том же head снова упал в том же месте. Это не классифицировано как разовый infrastructure flake.
7. **Информация не проверена** на текущем head: real Chromium mobile visual viewport/keyboard, native modal focus trap и 200% zoom для Consultant panel.

## Активное назначение — U2 correction

Ада исправляет только текущие U2 findings и проводит обязательный полный source-level self-check результата.

1. Исключить credential lifecycle/auth routes (`sign-in`, `sign-up`, `forgot-password`, `reset-password`, `verify-email`, `resend-verification`) из Consultant launcher/dialog mounting, сохранив guest gate на обычных forum surfaces и same-actor continuity на normal forum/settings/locale navigation.
2. Не менять/не ослаблять AUTH-02b fixture ради U2.
3. Добавить bounded U2 connected Worker/Chromium acceptance: guest gate/credential exclusion, signed-in open-close-Finish, continuity/cleanup, context boundaries, RTL/mobile/Escape/focus/visual viewport.
4. Не добавлять provider/retrieval/U3+ и не затрагивать задачи №1/№3.
5. Ада не запускает и не анализирует CI/acceptance; после source self-check передаёт новый stable exact head Business-Мире.
6. Business-Мира на новом exact head заново запускает применимые checks и повторяет полный U2 checkpoint.
7. U3 заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
