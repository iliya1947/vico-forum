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

## U2 — coordinator HOLD, checkpoint 4 complete

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `e02b26a00d668bb0c1561df87b05350e5eace806`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD** after full exact-head cycle.

1. Main CI `46269407991` — full PASS: checks + database.
2. Все triggered generic/regression acceptance — PASS; active runs отсутствуют, включая AUTH-02b/05, AP-10, SA01/03/04-J12/K5/L3/M2/N/S, SA05/06/07/08, Watch/Bookmarks, Own topic title и Personal Mute/Block.
3. Direct U2 `46269407950` выполнил все 15 независимых groups: 10 PASS, 5 FAIL.
4. **F05 CLOSED:** real 409 и independently seeded real 401 groups PASS, прежнего response-body race нет.
5. **F07 CLOSED:** suite не остановился на failures; все 15 groups выполнены, итог агрегирован только в конце.
6. **F06 OPEN:** source correction freshness barrier проверена без нового production finding, но пять обязательных cross-context scenarios не достигли auth/permission transitions.
7. **F08 OPEN:** все пять cross-context groups timeout на одном общем fixture precondition `check.py:533 page.wait_for_function("!document.hasFocus()")` сразу после попытки activate second page. Logout/switch/relogin/downgrade ещё не выполнялись, поэтому этот failure не является доказанным production defect.
8. Новых подтверждённых production defects после полного source/CI/regression/direct-group review не найдено.
9. U2-F02 остаётся open до full direct connected PASS.
10. **Информация не проверена:** F06 actual cross-context outcomes на этом head, physical mobile OS keyboard и literal desktop zoom.

## Активное назначение — U2 correction 5 / F08 + F06 proof

Ада исправляет bounded connected-browser driver и выполняет полный author self-check всего U2 result.

1. Не менять production freshness code без нового runtime evidence.
2. Убрать недостоверный mandatory precondition `!document.hasFocus()` либо заменить browser primitive на такой, который реально и воспроизводимо создаёт production focus/visibility lifecycle в headless connected Chromium.
3. Не подменять connected check ручным `window.dispatchEvent` или прямым вызовом internal freshness handler.
4. Сохранить independent groups и реально проверить:
   - cross-context logout;
   - A→B switch;
   - logout→login same actor/new session;
   - same active session return;
   - same-session permission downgrade.
5. Auth cases используют реальные same-origin pages/shared cookies/native auth notification path; old private canary должен скрываться без нового Consultant POST.
6. Permission/same-session cases должны упражнять воспроизводимый real browser lifecycle/visibility/focus trigger и canonical revalidation.
7. Сохранить 10 уже проходящих direct groups, F05 409/401 evidence, F07 aggregation, credential/context/RTL strict assertions.
8. Ада снова проверяет весь direct fixture и весь U2 source result, а не только строку 533; CI/acceptance не запускает и не анализирует.
9. После одного stable exact head Business-Мира повторяет полный coordinator cycle до конца.
10. U3 заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
