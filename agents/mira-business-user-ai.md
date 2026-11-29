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

## U2 — coordinator HOLD, checkpoint 3

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD**.

1. Основной CI `46262593797` полностью PASS: checks + database.
2. Все generic/regression acceptance на exact head PASS: AUTH-02b, AUTH-05, AP-10, SA01, SA03, SA04-J12/K5, SA05, SA06, SA07, SA08, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block.
3. **U2-F01 CLOSED:** credential lifecycle isolation сохраняется; AUTH-02b `46262593735` PASS.
4. **U2-F03 CLOSED:** direct U2 acceptance прошёл прежний post-turn Escape blocker и дошёл через desktop Close/Finish, route/locale continuity, context entries и logout до actor-switch.
5. **U2-F04 CLOSED:** SA05 `46262593948` PASS целиком после Owner-specific dialog selectors; production Owner behavior/privacy не менялись.
6. **U2-F02 OPEN до полного direct PASS:** direct U2 run `46262593822` дошёл до actor-switch, но остановился на новом fixture defect U2-F05 до 401/mobile финала.
7. **U2-F05:** `tests/browser/user-ai-u2/check.py::send` безусловно читает `response.json()` после получения 409/401. Production client на 409/401 использует статус и сразу запускает canonical revalidation; на real 409 Playwright потерял response body после navigation/revalidation. Это test-fixture race; подтверждённого production defect по этому failure нет.
8. Активных exact-head runs нет.
9. **Информация не проверена** на этом head: direct U2 сценарии после actor-switch failure — итоговый actor-B UI state, real 401 revocation и mobile/RTL/visualViewport финал; physical mobile OS keyboard и actual desktop browser zoom.

## Активное назначение — U2 correction 3

Ада исправляет только U2-F05 и выполняет полный source-level self-check.

1. Убрать race чтения 409/401 response body после app-triggered revalidation/navigation.
2. Не отключать и не задерживать production revalidation; не добавлять sleep/retry и не мокать response.
3. Если exact JSON error body сохраняется в connected evidence, захватить реальный Worker body до его инвалидирования; либо UI helper проверяет status/headers/request + observable UI outcome, а exact body остаётся проверен отдельным real Worker/source contract.
4. Сохранить stale-actor 409, canonical actor-B identity assertions, DB-revoked 401 и весь late direct-U2 scenario.
5. Не ослаблять F03 real Escape assertion и F04 Owner privacy assertions.
6. Не добавлять provider/retrieval/U3+ и не затрагивать задачи №1/№3.
7. Ада не запускает и не анализирует CI/acceptance; после полного self-check передаёт новый stable exact head Business-Мире.
8. Business-Мира повторяет applicable checks и весь U2 checkpoint на новом exact head.
9. U3 заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
