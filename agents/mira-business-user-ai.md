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
4. `main` на момент U1 PASS был `99b40480cb4d777298aafb1ffae7f28cf0c6085d`; последующие изменения `main` не меняют accepted stacked U1/U2 heads.
5. U1 отдельно в `main` не merge: это нижняя ступень stacked delivery.

## Принятый U2

U2 coordinator checkpoint: **PASS** на exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`. [U2 review](../stages/user-ai/U2-REVIEW.md)

1. #406 остаётся open draft и не merge: это промежуточная stacked ступень.
2. Main CI `46530422211` — full PASS: checks + database.
3. Direct U2 `46530421977` — full PASS: все 15 independent groups.
4. Все фактически исполнявшиеся exact-head generic/regression acceptance — PASS; failures/active runs отсутствуют.
5. U2-F01–U2-F09 закрыты на одном final head.
6. Принятый U2 становится lower stage для U3.
7. `main` независимо сдвинулся до `b02a6ca2443285201e5890cef4794e60b6a46420`; это не изменяет accepted stacked base U1→U2 и не является основанием ребейзить промежуточный U3.
8. Физическая mobile OS keyboard и literal desktop zoom не воспроизводятся automation; passing evidence использует reduced viewport/reflow + real CDP 2x proxy.

## Принятый U3

U3 coordinator checkpoint: **PASS** на exact head `d4be17cf363587c5fe31dffc5db0d648cebcc983`. [U3 review](../stages/user-ai/U3-REVIEW.md)

1. #410 остаётся open draft и не merge: промежуточная stacked ступень.
2. Main CI `46646202176` — full PASS: checks + database.
3. Full checks: Typecheck PASS; 257 files / 3440 tests PASS; F02 navigation 2/2 PASS; build, migration guard, db:check и Drizzle schema parity PASS.
4. Real PG17+pgvector: 125 files / 2017 tests PASS; retrieval-index 14/14, retrieval-source 3/3; production schema manifest 77 tables, privileges/provisioning/Worker smokes PASS.
5. Все фактически выполнявшиеся exact-head connected acceptance PASS; после полного coordinator cycle active/failing runs отсутствуют.
6. U3-F01–U3-F03 CLOSED.
7. Принятый U3 становится exact lower stage для U4.
8. **Информация не проверена:** actual production `vico_forum_migrator` first-time `CREATE EXTENSION vector` capability; это U6 prerequisite, не основание менять U3 privileges.

## Активное назначение — U4 Hybrid Search / Consultant discovery

Implementation PR: **#414**  
Branch: `feature/user-ai-u4`  
Base: accepted U3 exact head `d4be17cf363587c5fe31dffc5db0d648cebcc983`  
Setup head: `af2a47b485bd6217c7253a08080aa05e3b469c6f`  
Initial changed files: **0**

Ада реализует bounded U4 по принятому `stages/user-ai/PLAN.md`.

### Обязательный U4 scope

1. Один shared retrieval orchestration path для Search, Help и Consultant discovery; не дублировать ranking/visibility semantics по поверхностям.
2. Canonical lexical Search/Help остаётся baseline и fallback; semantic/hybrid failure не ломает обычный поиск.
3. Hybrid объединяет lexical + current semantic candidates по canonical topic id с bounded deterministic fusion/tie-break. Exact title/tag/error-token lexical hits не должны деградировать.
4. Consultant выдаёт максимум 3 релевантные current public cards; ordinary Search сохраняет более полную bounded выдачу и не искусственно урезается до Consultant cap.
5. Не добивать выдачу слабыми semantic-only результатами ради количества.
6. Перед выдачей rehydrate/revalidate current public visibility/revision/evidence; hidden/stale/invalid derived evidence исключается fail-closed и не возвращается из cache.
7. Reason/explanation карточки строить только из проверенного title/tag/visible excerpt/best-answer evidence; не генерировать моделью и не придумывать соответствие.
8. Help сохраняет свой canonical corpus и lexical behavior; hybrid не расширяет Help за пределы допустимого corpus.
9. Editor placement/tag/title suggestions идут через существующий Consultant panel и bounded typed context. Raw draft/body, attachments, DOM и privileged/private records не передавать в shared retrieval.
10. Сохранить U1 disclosure/session/navigation и U2 consultation lifecycle без расширения write authority.
11. Query/vector fixture boundary в U4 остаётся локальным/mockable. **Никаких Workers AI, real provider calls, external inference, paid fallback, secrets или production rollout** — это U5/U6.
12. Не затрагивать задачи №1 ChatGPT-control и №3 Admin/Moderation AI.

### Author self-check U4

1. Проверить весь U4 result относительно accepted U3, а не только новые orchestration files.
2. Проверить Search, Help, Consultant и Editor direct + reverse consumers, включая empty/no-hit, exact lexical, stale/hidden, solved/unsolved, best answer, Help scope, locale/mixed/code-token fixtures и fallback.
3. Проверить caps/ranking/tie-break/no-weak-padding на контрпримерах; отдельно доказать, что Search и Consultant имеют разные presentation caps при общей retrieval реализации.
4. Проверить currentness на всех output paths: candidate id → canonical rehydration → evidence/reason/link.
5. Проверить отсутствие private/moderation/account/session/staff/raw-editor data в shared semantic/query context.
6. Проверить, что U4 не добавил U5 provider/egress и не требует production secrets/resources.
7. Искать весь класс дефектов и основания для опровержения, не останавливаться на первом finding; исправить все source defects до handoff.
8. CI/acceptance не запускать и не анализировать.
9. Передать Business-Мире один stable exact head #414 после полного source-level self-check.

U5 не начинать до coordinator PASS U4; #414 не merge.


## U4 author handoff received for review — 01.12.2026

Exact draft #414 head `0ab580730ba533fd67085d888e0e262a819fb3cc`, accepted base `d4be17cf363587c5fe31dffc5db0d648cebcc983`, 43 changed files. [Author result / limits](../stages/user-ai/U4-RESULT.md). Available whole-result author source-level check completed, including correction package and connected fixture source; isolated TS/harness checks only. No coordinator PASS yet. Next action Business-Мира: complete independent checkpoint 4 source review against U4 scope, collect all defects in one package if any, then applicable exact-head CI and connected acceptance by project rules. New local-only workflow `user-ai-u4-browser.yml` uses synthetic embeddings and disposable PG17+pgvector; verify U2 and other affected existing consumers as well. No U5 until PASS; no merge or production action.
