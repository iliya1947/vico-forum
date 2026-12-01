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

## U3 — coordinator HOLD, checkpoint 1 + supplemental F02 evidence

Implementation PR: **#410**  
Branch: `feature/user-ai-u3`  
Base: accepted U2 exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`  
Reviewed exact head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`  
[Coordinator review](../stages/user-ai/U3-REVIEW.md)

Checkpoint result: **HOLD** after full source review and complete coordinator runtime cycle.

1. Full 43-file U3 source review was completed before CI: public projection/document/index, migration/Drizzle/manifest/grants, SECURITY DEFINER trigger + writer closure, lifecycle, lease/CAS/stale fencing, bounded backfill/cleanup, Help/Search fallback, fake-provider boundary and reverse consumers.
2. **U3-F01 OPEN:** actorless `PublicRetrievalSource.posts[].moderationStatus` exposes permission-gated `needs-review` solution-moderation state. Remove/sanitize protected moderation state at the public projection boundary; current U3 document/index consumers do not require it.
3. Real PostgreSQL 17 + pgvector database job PASS fully. Database Vitest: 125 files / 2016 tests PASS; retrieval-index 13/13 and retrieval-source 3/3 PASS.
4. Production schema manifest parity, runtime privilege probes, split-authority provisioning and Worker smokes PASS.
5. All actually executing exact-head generic/regression acceptance PASS; no active acceptance remains.
6. **U3-F02 OPEN:** `app/forum/content-generation-navigation.test.tsx` now reproduced the same failure twice on this exact head. The test waits for a plain submission callback but not for the new page's `translationRequesting` React state to commit, then resolves the old-page promise and uses only one bare microtask before a synchronous DOM assertion.
7. U3 does not modify the content-generation test or production component. F02 correction is **test synchronization only**; production `content-generation-controls.tsx` must not change without new independent evidence.
8. Main checks: Lint + Typecheck PASS, Test FAIL on F02; therefore Build/UI preview/migration metadata/Drizzle parity are not proven on this head. Correction head must obtain a normal full checks + database PASS.
9. **Информация не проверена:** can current production `vico_forum_migrator`, with its actual Neon memberships, perform first-time `CREATE EXTENSION vector`. This remains a production/U6 prerequisite; no production role or migration action in U3.
10. U4 remains blocked.

## U3 checkpoint 2 — HOLD / active correction 2

Implementation PR: **#410**  
Accepted U2 base: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`  
Reviewed correction head: `83cf92398ffb644b1345f1e97aca6d8e582036d9`  
[Coordinator review](../stages/user-ai/U3-REVIEW.md)

Checkpoint 2 remains **HOLD**.

1. F01 source correction is correct in reviewed delta: moderation status is absent from SQL/public retrieval DTO and nested posts are explicit ordinary-public allowlist.
2. Real PG17+pgvector database job PASS: 125 files / 2017 tests; retrieval-index 14/14 including the new moderation-privacy case; retrieval-source 3/3.
3. F02 source correction is test-only and production component remains unchanged, but its real React/Vitest execution is not reached because main checks stop at Typecheck.
4. All actually executing connected acceptance in the cycle PASS.
5. **U3-F03 OPEN:** the new F01 regression directly accesses `solutionModerationStatus` on `ForumThreadPost` after `find(id)` without narrowing the visible/hidden union. Both main CI runs `46566269799` and `46566292393` reproduce TS2339 at `tests/database/forum-retrieval-index.test.ts:215`.
6. Build/UI preview/migration metadata/Drizzle parity and F02 main-suite runtime remain unproven on this head because Typecheck fails first.
7. U4 remains blocked; #410 remains draft and unmerged.

### Активное назначение — U3-F03

Ада performs one bounded test-only correction:
1. narrow the found answer to a visible post before accessing moderation fields (or equivalent type-safe assertion);
2. do not widen public post types, hidden tombstones, readers or production UI;
3. preserve canonical Help writer + stored `needs-review` proof and the complete F01 privacy assertions;
4. recheck the whole new regression for the same union-narrowing class;
5. full U3 source-level author self-check and one stable exact head;
6. CI/acceptance not launched or analyzed by Ada.

External provider, production resources, secrets and U6 rollout remain inactive. Production first-time pgvector migrator capability is still an external U6 prerequisite.
