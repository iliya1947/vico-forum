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

## U3 — coordinator HOLD, checkpoint 1 complete

Implementation PR: **#410**  
Branch: `feature/user-ai-u3`  
Base: accepted U2 exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`  
Reviewed exact head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`  
[Coordinator review](../stages/user-ai/U3-REVIEW.md)

Checkpoint result: **HOLD** after full source + runtime cycle.

1. Full 43-file U3 review completed: projection/document/index, migration/schema/manifest/grants, trigger/writer closure, lifecycle, lease/CAS, stale fencing, backfill/cleanup, Help/Search fallback and provider boundary.
2. **U3-F01 OPEN:** `PublicRetrievalSource.posts[].moderationStatus` directly exposes `forum_posts.solution_moderation_status`; canonical public forum hides `needs-review` unless the reader has solution-moderation permission. The public retrieval projection must not contain that protected state.
3. Actual PostgreSQL 17 + pgvector database job PASS fully. Database Vitest: 125 files / 2016 tests PASS; retrieval-index 13/13 and retrieval-source 3/3 PASS.
4. Production schema manifest parity, runtime privilege probes, split-authority provisioning and Worker smokes PASS.
5. All actually executing exact-head generic/regression acceptance PASS; no acceptance failure/active run remains.
6. Main `checks` is not clean: attempt 1 failed one unchanged Settings timing test; the single diagnostic same-head rerun passed Settings 9/9 but failed a different unchanged content-generation navigation timing test. Both test + production blobs are identical to accepted U2, so no causal U3 regression is reproduced. Do not modify those unrelated features under U3.
7. Because Test failed in both attempts, Build/UI preview/migration-metadata/Drizzle-parity steps in `checks` were skipped; the correction head must obtain a normal full CI PASS.
8. **Информация не проверена:** может ли current production `vico_forum_migrator` with its actual Neon role memberships perform first-time `CREATE EXTENSION vector`. This is a U6/production prerequisite; do not change production memberships or run production migration in U3.
9. U4 remains blocked.

## Активное назначение — U3 correction 1 / F01

Ада performs one bounded correction cycle in #410.

1. Keep `PublicRetrievalSource` ordinary-public only.
2. Remove `moderationStatus` from the retrieval source unless a demonstrated U3 consumer requires an already-public subset. No current U3 document/index consumer uses it, so removal is preferred.
3. `needs-review` must never cross the public retrieval projection boundary.
4. Add real PostgreSQL integration coverage: public topic/best answer with `needs-review` → retrieval source/serialized projection and embedding input contain no protected moderation state.
5. Preserve canonical public `outdated` UI behavior; do not alter moderation permission rules.
6. Re-search the entire retrieval DTO/query for permission-only/internal fields after correction, not just this property.
7. Recheck document/index source signatures and fixture expectations for accidental dependency on the removed field.
8. Do not change unrelated Settings/content-generation tests or production code to chase the two differing CI timing failures.
9. Do not add U4/U5 behavior or external provider egress.
10. Do not alter production role memberships or activate pgvector in production.
11. Full author self-check of the entire U3 result on the new exact head; CI/acceptance not launched/analyzed by Ada.
12. Handoff one stable correction head to Business-Мира. U4 blocked.

External provider, production resources, secrets и Stage 6 не активированы.
