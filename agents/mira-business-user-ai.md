Этот файл хранит рабочий контекст Business-Миры для отдельной задачи User AI / Vico Consultant.

# Business-Мира — User AI

Назначение владельца: координатор **задачи №2** из трёх направлений #300 — User AI.

## Не входит

1. ChatGPT-control (`#399/#402/#405`) — отдельная задача №1.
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
4. `main` на момент PASS остаётся `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
5. U1 отдельно в `main` не merge: это нижняя ступень stacked delivery.

## Активное назначение — U2

Delivery mode: stacked U1 → U6. Реализатор — Ада.

U2 implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: `feature/user-ai-u1` at accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Initial setup head: `ef834af6e7fb488410fcc3e405ffa757d65ed131`

Scope U2:

1. один persistent localized Consultant launcher и один panel/dialog;
2. signed-in UI admission и guest auth gate;
3. session-only in-tab store: close сохраняет текущую consultation, Finish/logout/account switch очищают;
4. никакого localStorage/cookie/server conversation persistence;
5. context-entry wiring из Search/topic/Help/Editor через bounded typed context; raw Editor draft/body/attachments не передавать;
6. localization, RTL, keyboard/focus/accessibility;
7. сохранить U1 protected API/navigation foundation и provider-free behavior.

Не входят U3+ semantic retrieval/index и DB lifecycle, U4 hybrid retrieval, U5 provider/embeddings/generation, production/Stage 6, secrets/paid resources, ChatGPT-control и Admin/Moderation AI.

Текущий переход:

1. Ада реализует bounded U2 в #406 и выполняет обязательный source self-check всего затронутого результата.
2. Ада не запускает и не анализирует CI/acceptance.
3. После stable exact head Business-Мира запускает применимые checks и проводит coordinator checkpoint U2.
4. U3 остаётся заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
