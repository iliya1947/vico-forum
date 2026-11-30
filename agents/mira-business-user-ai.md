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

## U2 — coordinator HOLD, checkpoint 6 complete

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `8eb76fe66c263359ad95aca5f8599c171d1f1a04`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD** after full exact-head cycle.

1. Correction от checkpoint 5 — один commit, только workflow + direct fixture + new native-browser helper; production U2/U1 unchanged.
2. Main CI `46521049739` — full PASS: checks + database.
3. Все фактически выполнявшиеся generic/regression acceptance на exact head PASS, включая AUTH-02b/05, AP-10, SA01/03/04-J12/K5/L3/M2/N/S, SA05/06/07/08, Watch/Bookmarks, Own topic title, Personal Mute/Block.
4. Direct U2 `46521048666` выполнил все 15 groups: **13 PASS / 2 FAIL**.
5. PASS: guest EN/RU/HE, desktop lifecycle, context entries, continuity, logout-local, stale-409, revoked-401, cross-context logout/switch/same-actor-relogin, mobile-rtl-viewport.
6. **F06 auth subcases proven:** logout, A→B и same-actor new-session relogin PASS через real shared-cookie/native-auth/BroadcastChannel path.
7. **F09 OPEN:** обе remaining native groups (`cross-context-same-session`, `permission-downgrade`) падают до lifecycle на `check.py:224 assert not current.pages and not current.service_workers`.
8. Current evidence не разделяет, какая именно половина combined assertion false в момент failure. **Информация не проверена:** конкретный pre-existing Worker URL либо page, появившаяся после initial native-browser assertion.
9. Primary Playwright docs подтверждают, что security invariant должен запрещать app-origin service worker/controller, а не все browser-internal workers целиком.
10. U2-F02 остаётся open до full direct connected PASS; U3 blocked.

## Активное назначение — U2 correction 7 / F09 + remaining F06 proof

Ада выполняет один bounded correction cycle.

1. Production Consultant/session code не менять без нового runtime evidence.
2. Разделить native default-context page/service-worker preconditions и получить точную диагностику.
3. Fresh native profile должен исключать Vico/app-origin HTTP(S) page и Vico/app-origin service worker/controller; browser-internal worker сам по себе не должен валить группу.
4. Safe internal/blank startup page, если Chrome её создаёт, обрабатывать явно и детерминированно; arbitrary HTTP(S) page не игнорировать.
5. Проверять existing/new service workers по Vico base origin. Любой Vico-origin worker — hard failure.
6. После app navigation доказать отсутствие Vico SW control/from-service-worker response и сохранить external-network routing/observation.
7. Сохранить actual Openbox/Xvfb minimize/restore + passive trusted lifecycle evidence.
8. Довести same-session return и permission downgrade до фактического connected proof.
9. Сохранить все 13 PASS groups, F05/F07, credential/context/mobile assertions без ослабления.
10. Полный author self-check всего U2 result и direct fixture; CI/acceptance не запускать и не анализировать.
11. После одного stable exact head Business-Мира повторяет полный checkpoint. U3 blocked.

External provider, production resources, secrets и Stage 6 не активированы.
