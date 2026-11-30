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

## U2 — coordinator HOLD, checkpoint 5 complete

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD** after full exact-head cycle.

1. Correction от предыдущего HOLD — один commit, только workflow + direct fixture; production U2/U1 unchanged.
2. Main CI `46512751814` — full PASS: checks + database.
3. Generic/regression acceptance имеет same-head PASS evidence по всем обязательным U2 suites. AP-10 duplicate run `#1822` дал transient local Worker `ECONNRESET`, при этом same-head AP-10 `#1820` полностью PASS; U2/AP-10 production files не менялись.
4. Direct U2 выполнен дважды из-за duplicate label dispatch: `46512749445` (#7) и `46512777514` (#9). Оба выполнили все 15 groups и дали одинаково 10 PASS / 5 FAIL.
5. **F05 CLOSED** и **F07 CLOSED** остаются подтверждёнными: real 409/401 PASS, aggregation доходит до mobile/RTL.
6. **F08 OPEN:** оба direct runs повторили тот же timeout в `background_original` на `page.wait_for_function("!document.hasFocus()")`, теперь line 552, после headed `other.bring_to_front()`.
7. **F06 OPEN:** все пять cross-context scenarios снова не дошли до auth/permission transitions, поэтому production freshness outcome не проверен.
8. Проверены актуальные primary docs Playwright/CDP: Playwright multiple Pages документированы как focused/active independently; `bring_to_front` не даёт контракт потери `document.hasFocus()` у другой Page. Candidate CDP focus-emulation change на runner этого не исправил.
9. U2-F02 остаётся open до full direct connected PASS.
10. **Информация не проверена:** actual F06 outcomes, physical mobile OS keyboard, literal desktop zoom.

## Активное назначение — F08 correction 2 + F06 connected proof

Ада получает один bounded correction cycle.

1. Production Consultant/session code без нового runtime evidence не менять.
2. Удалить `document.hasFocus() === false` как обязательный cross-page acceptance contract; `bring_to_front()` не считать доказательством blur/background.
3. Auth cross-context groups (logout, A→B, same-actor relogin) проверяют собственный real supported path: sibling page/window + shared cookies + native auth + constant BroadcastChannel notification; old private state должен закрыться и canonical identity обновиться без Consultant POST. Focus precondition этим группам не нужен.
4. Same-session return и permission downgrade требуют реально воспроизводимого browser/OS lifecycle trigger. Допустима только passive instrumentation реальных trusted `blur`/`focus`/`visibilitychange` events; ручной `dispatchEvent`/internal handler запрещены.
5. Если используется headed Chromium/Xvfb, нужен actual OS/window activation primitive либо иной browser primitive, который фактически создаёт trusted production lifecycle event; Playwright page switching alone недостаточен.
6. Перед auth/permission assertion production gate должен фактически закрыться: `data-consultant-refreshing` видим, question/private canary скрыты, zero Consultant turn.
7. После return canonical refresh должен доказать same-session continuity или permission downgrade semantics.
8. Сохранить 15 independent groups, real Worker/PostgreSQL/native auth, F05/F07 и 10 текущих PASS groups без ослабления.
9. Полный author self-check всего U2 result; CI/acceptance не запускать и не анализировать.
10. После одного stable exact head Business-Мира снова выполняет полный coordinator cycle. U3 заблокирован.

External provider, production resources, secrets и Stage 6 не активированы.
