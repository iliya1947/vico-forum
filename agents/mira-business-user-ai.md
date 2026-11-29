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

## U2 — coordinator HOLD, полный повторный проход checkpoint 3

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed exact head: `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`  
[Coordinator review](../stages/user-ai/U2-REVIEW.md)

Checkpoint result: **HOLD**.

После замечания владельца предыдущий handoff «исправить только U2-F05» признан неполным и **superseded**. Business-Мира повторно проверила весь U2 result на одном exact head: все 19 U2 files от accepted U1, U2 contract, actor/session lifecycle, dialog/focus consumers, credential isolation, Editor context boundary, persistence boundary, CSS/viewport и весь direct Chromium fixture до фактического конца.

Состояние подтверждённых findings:

1. **U2-F01 CLOSED** — credential lifecycle isolation; AUTH-02b `46262593735` PASS.
2. **U2-F03 CLOSED** — post-turn Escape; direct U2 прошёл прежнюю точку.
3. **U2-F04 CLOSED** — SA05 `46262593948` PASS.
4. **U2-F02 OPEN** — direct U2 acceptance существует, но полный PASS ещё не получен.
5. **U2-F05 OPEN** — connected fixture безусловно читает `response.json()` для 409/401 уже после app-triggered revalidation/navigation; это race fixture, не подтверждённый production defect.
6. **U2-F06 OPEN** — cross-tab/cross-window logout/account switch не имеет identity-freshness barrier: до canonical revalidation старые turns/draft/consultation actor A могут оставаться renderable; текущий direct actor-switch очищает их только после следующего Consultant POST/409.
7. **U2-F07 OPEN** — direct U2 acceptance построен одной fail-fast цепочкой; первый assert останавливает независимые поздние группы. Именно поэтому F03 затем F05 последовательно скрывали actor/401/mobile checks вместо полного coordinator прохода.
8. Основной CI `46262593797` и все generic/regression acceptance на exact head PASS.
9. Активных exact-head runs нет.
10. **Информация не проверена**: physical mobile OS keyboard и literal desktop browser zoom; automation использует reduced viewport/reflow + CDP 2x proxy evidence.

## Активное назначение — единый U2 correction package

Ада получает **один пакет U2-F05 + U2-F06 + U2-F07**. Предыдущий F05-only handoff не исполнять отдельно.

1. F05: устранить race получения evidence 409/401 без отключения/задержки production revalidation, sleep/retry и mocked response; сохранить real stale-actor 409 и real DB-revoked 401.
2. F06: добавить identity/authorization-freshness barrier на возврат/фокус tab/window и поддерживаемые cross-context auth changes. Пока canonical refresh не завершён, старые actor-specific turns/draft/result и stale protected cards не показывать и не отправлять. Same active session/actor после refresh сохраняет consultation; logout/смена actor очищают её до показа новой identity.
3. F06 acceptance: shared-cookie cross-tab/window сценарии A→logout, A→B и logout→повторный login того же A; исходная страница после return/focus не должна показывать A canary до нового Consultant action. Отдельно same active session background→return сохраняет consultation; permission downgrade убирает stale privileged cards после canonical refresh.
4. F07: разделить direct Worker/PostgreSQL/native-auth/Chromium acceptance на независимые группы/jobs: guest EN/RU/HE; signed-in continuity Search/topic/Help/Editor/Settings/locale; logout; отдельный real 409 actor-switch; отдельно seeded real 401 revocation; mobile/RTL/viewport. Failure одной группы не блокирует остальные; собрать все group failures и завершать workflow failure после выполнения всех доступных групп.
5. Не ослаблять assertions; каждая группа получает собственные безопасные preconditions/context либо явно восстанавливает их.
6. Сохранить F03 real Escape assertion, Owner privacy assertions, credential isolation, context-entry canaries, actor-switch 409, 401 revocation и mobile/RTL/viewport evidence.
7. Не добавлять persistence, provider/retrieval/U3+ и не затрагивать задачи №1/№3.
8. Ада проводит **полный author self-check всего U2 результата**, а не только correction lines; CI/acceptance не запускает и не анализирует.
9. После одного нового stable exact head Business-Мира выполняет новый полный coordinator cycle и не возвращает implementation до завершения всего доступного review.
10. U3 заблокирован до PASS U2.

External provider, production resources, secrets и Stage 6 не активированы.
