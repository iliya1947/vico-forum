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

## U2 — coordinator HOLD, checkpoint 2

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD**.

1. Основной CI `46224128038` полностью PASS: checks + database.
2. Все triggered exact-head connected checks завершены; PASS: AUTH-02b, AUTH-05, AP-10, SA01, SA03, SA04-J12/K5, SA06, SA07, SA08, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block и прочие завершённые checks.
3. **U2-F01 CLOSED:** credential lifecycle routes исключены по framework route ID; AUTH-02b run `46224127825` PASS; existing AUTH-02b fixture не менялся.
4. **U2-F02 OPEN до полного PASS:** direct real Worker/PostgreSQL/native-auth/Chromium acceptance добавлен, но run `46224127910` остановился на U2-F03 до поздних сценариев.
5. **U2-F03:** desktop Consultant после completed turn не закрывается Escape. Initial run и один diagnostic rerun на том же SHA оба упали на `check.py:287` / `close_panel`.
6. **U2-F04:** SA05 run `46224127821` упал на strict `locator('dialog')`: Owner dialog + независимый closed Consultant dialog. Это bounded consumer compatibility; Owner privacy assertion должна остаться, selector должен точно указывать Owner dialog.
7. Активных exact-head runs после diagnostic rerun нет.
8. **Информация не проверена**: поздние U2 direct-acceptance сценарии после точки U2-F03, физическая mobile OS keyboard и actual desktop browser zoom. Fixture даёт viewport/reflow и CDP 2x evidence, но не буквальную физическую среду.

## Активное назначение — U2 correction 2

Ада исправляет только U2-F03/U2-F04 и выполняет полный source-level self-check результата.

1. Обеспечить реальный Escape-close desktop nonmodal Consultant после completed/error turn; не маскировать failure click-ом Close или искусственным focus в acceptance.
2. Сохранить возможность сознательно перевести focus на background surface без последующего самовольного focus stealing.
3. Добавить source/unit regression для post-send focus/Escape lifecycle и сохранить connected browser assertion.
4. Для SA05 сохранить production Owner behavior и privacy invariant; bounded correction — сузить Owner-specific generic dialog selectors к `.owner-deactivation-dialog`/точному role/name, включая более позднюю проверку отсутствия Owner dialog. Не удалять и не ослаблять secret check.
5. Перепроверить весь найденный класс generic dialog consumers.
6. Не добавлять provider/retrieval/U3+ и не затрагивать задачи №1/№3.
7. Ада не запускает и не анализирует CI/acceptance; после self-check передаёт новый stable exact head Business-Мире.
8. Business-Мира на новом exact head заново запускает применимые checks и повторяет полный U2 checkpoint.
9. U3 заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
