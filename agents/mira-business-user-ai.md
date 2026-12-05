Этот файл хранит рабочий контекст Business-Миры для отдельной задачи User AI / Vico Consultant.

# Business-Мира — User AI

## Active — strict full review from zero / point 8 active

By direct owner instruction all previous coordinator/independent review results, SOURCE-CLEAN/PASS claims and old finding lists are excluded from the evidence base of the new #403 review. They may not close a point or narrow the search.

Frozen implementation target: #403 exact `5f4e93397137d3b892f757422d57e3c49a52df59`; current main after points 1–7: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Strict execution rule: point N is completed 100% before point N+1; partial work continues on the same point. Findings never terminate a point. Business-Мира does not classify new observations defect/non-defect; mandatory qualification remains Business-Лёва.

Completed new-review points:
1. exact target/base/merge-base/current-main + full 107-commit/139-path inventory;
2. current process rules read to actual end;
3. current product/source-of-truth restored from zero;
4. PLAN/REVIEW read fully and frozen into 158 atomic requirements;
5. every 139/139 changed path content-inspected and entered into exhaustive factual inventory;
6. all 55/55 production files read to actual end + every changed control-flow hunk audited;
7. exhaustive reverse-consumer census: 196 new export surfaces, 27 existing/integration surfaces, cross-boundary DTO chains, 47 localization keys, 15 CSS classes, 39 schema fields, DB read/write/cleanup/invalidation chains and runtime composition; `UNMAPPED=0`.

Active point: **8 — C1 Consultant admission/API/disclosure/navigation full contour**. Do not start point 9 until every point-8 subcheck is closed.

New review artifacts:
- `stages/user-ai/FULL-COMPLETE-REVIEW-PLAN.md`
- `stages/user-ai/FULL-COMPLETE-REVIEW-REQUIREMENTS.md`
- `stages/user-ai/FULL-COMPLETE-REVIEW-PATH-INVENTORY.md`
- `stages/user-ai/FULL-COMPLETE-REVIEW-PRODUCTION-READ.md`
- `stages/user-ai/FULL-COMPLETE-REVIEW-REVERSE-CONSUMERS.md`

Independent review, coordinator CI/acceptance and merge remain blocked until their later gates in the new plan. Stage 6 inactive; Task #1/#3 separate.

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

## U4 checkpoint 4 — HOLD / correction 1

Implementation PR: **#414**  
Accepted U3 base: `d4be17cf363587c5fe31dffc5db0d648cebcc983`  
Reviewed exact head: `0ab580730ba533fd67085d888e0e262a819fb3cc`  
[Coordinator review](../stages/user-ai/U4-REVIEW.md)

Checkpoint 4: **HOLD** after exhaustive 43-file source review + exact-head runtime cycle.

1. **U4-F01 OPEN — stale session after retrieval.** Search-related, Help hybrid and Consultant perform initial Better Auth resolution and later active-account/binding checks, but do not prove the same persisted exact session still exists after the long lookup. Add cache-disabled fresh exact-session late admission on all three paths; old `authSessionContext` / binding is not fresh proof.
2. **U4-F02 OPEN — cached authorization mistaken for fresh recheck.** `createHyperdriveAuthorization.forUser()` caches one request snapshot. Help post-lookup `requireForumPermission` and Editor final `deps.disclosure()` therefore cannot observe concurrent revoke/downgrade. Keep ordinary request cache, but late U4 gate must use an explicit fresh authorization read (e.g. noncached `resolveUser`/dedicated capability) and regressions with paused lookup + persisted revoke.
3. **U4-F03 OPEN — Search related one-shot latch.** blur/pagehide/hidden/auth invalidation clears cards but sets/keeps `attempted=current attemptKey`; no focus/visible re-arm exists. Hybrid remains disabled on same Search query until navigation. Re-arm only after fresh committed identity observation/revalidation; stale promise must remain fenced.
4. **U4-F04 OPEN — Lint.** `app/forum/retrieval-routes.test.ts:58` has unused `_scope/_query/_signal`; main checks #10090 stops at ESLint.
5. Source review otherwise accepted shared ranking/currentness/public evidence/privacy/fixture-only provider/Help corpus/Editor raw-draft boundary/workflow/type graph; no other confirmed source defect found.
6. Dedicated U4 browser `46671682362` PASS; all actually executing connected regression acceptance PASS.
7. Database initial 2019/2019 assertions had one unrelated byte-identical concurrency unhandled error; same-head database rerun `142731601625` SUCCESS: 125/125 files, 2019/2019 tests, retrieval-index 16/16, retrieval-source 3/3, manifest 77 tables, privileges/provisioning/Worker smokes PASS. Not a U4 correction.
8. Main Typecheck/Test/Build/Drizzle chain remains unproven on this head because F04 lint fails first.
9. U5 blocked; #414 no merge.

### Активное назначение — U4 correction 1 / F01–F04

Ада выполняет **один aggregate correction cycle**, не handoff после первого repaired defect.

1. Implement fresh exact-session post-retrieval guard on Consultant/Search-related/Help using cache-disabled canonical session storage and same initial actor/session identity.
2. Implement fresh late authorization/disclosure for Help/Editor without globally disabling the intentional request cache.
3. Make Search-related recover after blur/visibility/auth invalidation only after fresh committed identity observation/revalidation.
4. Fix U4 lint and recheck every changed test against project lint/type graph.
5. Add realistic concurrency/lifecycle regressions for F01/F02/F03; mocks must not pretend cached authorization is fresh.
6. Re-audit whole U4, all four surfaces and same defect classes; collect/fix every source defect before one handoff.
7. CI/acceptance not launched or analyzed by Ada.
8. Handoff one stable exact #414 head only after complete source-level author self-check.

External provider/U5/U6/production/tasks #1/#3 remain out of scope. Production first-time pgvector capability remains a U6 prerequisite.


## Owner assignment override — U5/U6 → Business-Лёва

Прямое назначение владельца от 01.12.2026:

1. Business-Мира сохраняет текущую ответственность за полный U4 correction/checkpoint до **U4 PASS**.
2. Ада после U4 PASS больше не реализует User AI U5/U6.
3. После U4 PASS задача №2 передаётся **Business-Лёве** для U5 и U6 в принятом stacked порядке.
4. Business-Лёва реализует U5/U6; Business-Мира сохраняет действующую роль координатора задачи №2 и проводит U5/U6 coordinator checkpoints, если владелец явно не изменит эту роль.
5. Технический scope и gates U5/U6 из `stages/user-ai/PLAN.md` не меняются. External provider / Workers AI / production rollout по-прежнему требуют соответствующих stage gates и отдельного разрешения владельца там, где план это требует.
6. Ранее предусмотренная независимая техническая проверка Лёвой финального U1–U6 head больше не является независимой после его авторства U5/U6. Перед final whole-feature acceptance назначить другого independent reviewer.
7. Задачи №1 ChatGPT-control и №3 Admin/Moderation AI не смешивать с этой передачей.

Текущий U4 HOLD/F01–F04 и #414 остаются без изменений до handoff Ады и coordinator PASS.


## U4 checkpoint 5 — HOLD / correction 2

Reviewed correction-1 exact #414 head `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f`. [Review](../stages/user-ai/U4-REVIEW.md)

1. Full correction source-review completed before runtime; F01/F02/F03 source fixes are consistent with the assigned contracts and F04 is source/runtime closed.
2. **U4-F05 OPEN:** main Typecheck fails with four TS2742 declaration-portability errors on exported `loader/action` in `app/routes/consultant.ts` and `app/routes/search-related.ts`. Use explicit portable route return annotations; no undici dependency / tsconfig weakening / casts.
3. **U4-F06 OPEN:** new real-PG Consultant-session and Editor-permission late-admission regressions fail at their positive control because the fixture omits mandatory `authorizationOwnerContext`. Search session, Help session and Help permission cases PASS. Repair the canonical context fixture; do not bypass the real action/disclosure.
4. Main CI #10094: Lint PASS, Typecheck FAIL F05; Test/Build/UI-preview/metadata/Drizzle not reached.
5. DB: 124/125 files, 2022/2024 tests; exactly two F06 failures in retrieval-index, all U3 retrieval + existing U4 fixture tests pass. Post-test manifest/privilege/Worker DB gates not reached.
6. All 24 actually executing connected acceptance SUCCESS, active=0, including dedicated U4 browser #4.
7. One aggregate correction F05–F06 only; no partial handoff.
8. U4 not PASS, #414 no merge. U5/U6 blocked; after U4 PASS ownership remains Business-Лёва.

### Active assignment

Ада fixes F05+F06, preserves F01–F04 correction, re-audits whole U4 and same-class route-export/context-fixture contracts, then hands one stable exact #414 head. Ada does not run/analyze CI/acceptance.


## U4 checkpoint 6 — HOLD / correction 3

Reviewed correction-2 exact #414 head `519e6d53229c1c78e71408e33cece38326d33126`. [Review](../stages/user-ai/U4-REVIEW.md)

1. Correction-2 source delta is only 3 files; F05 route annotations and F06 explicit non-Owner context are source-correct.
2. **U4-F01–F06 CLOSED.**
3. Main Lint PASS; Typecheck PASS (F05 closed).
4. Real PG database full SUCCESS: 125/125 files, 2024/2024 tests; retrieval-index 21/21; U4 late-admission 5/5; manifest 77 tables; privileges/provisioning/credential/Worker smokes PASS (F01/F02/F06 closed).
5. Search re-arm main regression 4/4 PASS (F03 remains closed).
6. **U4-F07 OPEN:** unchanged `db/web-runtime-wiring.test.ts` still expects exactly two forum shared `createWebClient` defaults; U4 correctly added the third `createHyperdriveForumRetrieval` factory. Test-only reverse-consumer correction required; production retrieval wiring must not be reverted.
7. Main Test also had one unchanged `app/admin/visibility-pending.test.tsx > hide post` timing failure. Test and both visibility form implementations are byte-identical to accepted U3, four sibling cases PASS, no U4 causal chain established. Do not assign/touch it in F07.
8. Main #10096: 259/261 files, 3472/3474 tests; Build/UI-preview/metadata/Drizzle skipped because Test failed.
9. Acceptance event: 23/23 workflows SUCCESS, active=0, including dedicated U4 browser #6.
10. U4 not PASS. One correction only: F07.

### Active assignment

Ада updates the stale web-runtime wiring guard to explicitly cover Reader + Retrieval + Writer shared web factories, preserves F01–F06 and production code, scans same-class static wiring guards, then performs whole-U4 author self-check and hands one stable exact #414 head. Ada does not run/analyze CI/acceptance.


## U4 final checkpoint — PASS / ownership transferred

Business-Мира completed the full U4 checkpoint on exact #414 head `f93a602df6634285ab4960151f4fba09e72888cb`. [Review](../stages/user-ai/U4-REVIEW.md)

1. U4-F01–F07 CLOSED.
2. Main CI `46748731760` #10101 SUCCESS: Lint, Typecheck, 261/261 files / 3474/3474 tests, Build, UI preview, migration metadata and Drizzle parity PASS.
3. Database SUCCESS: 125/125 files / 2024/2024 tests; retrieval-index 21/21, retrieval-source 3/3; 77-table manifest, privileges/provisioning/credential and Worker smokes PASS.
4. Exact-head acceptance: 23/23 actually executing workflows SUCCESS, active=0, including U4 browser #8 and U2 Consultant regression #32.
5. The prior unchanged visibility-pending timing failure did not reproduce: the file is now 5/5 PASS without modification.
6. U4 PASS exact head becomes the lower stage for U5; #414 remains stacked draft/no separate merge.

### Transfer

Per direct owner assignment:
- U5/U6 owner: **Business-Лёва**;
- U5 setup PR: **#416**;
- branch: `feature/user-ai-u5`;
- accepted base: U4 `f93a602df6634285ab4960151f4fba09e72888cb`;
- empty setup head: `820a1923408df82f6a271058ae392d6c186beaba`.

Business-Мира remains coordinator of User AI task #2 for U5/U6. The direct owner assignment changed the implementation owner only: Business-Лёва implements U5/U6 and cannot coordinator-approve his own implementation. Business-Мира performs the bounded U5/U6 coordinator checkpoints unless the owner explicitly changes that role.


## Coordination correction — U5/U6

Correction of an invalid inference made after the owner assignment:

1. The owner's instruction “U5 and U6 are done by Business-Лёва” changed the **implementation owner only**.
2. It did **not** remove Business-Мира from the existing coordinator role for User AI task #2.
3. Therefore Business-Мира remains the bounded coordinator for U5 and U6.
4. Business-Лёва remains the author/implementer and cannot coordinator-approve his own work.
5. A different independent reviewer is still required only where the process requires an independent review beyond Business-Мира's coordinator checkpoint, especially the final whole-feature review because Business-Лёва authored U5/U6.
6. U5 stable author handoff is already available at #416 exact head `8867f21b0a310e10143e8a9b6864407031726f86`; Business-Мира proceeds with coordinator review now.


## U5 checkpoint 1 — HOLD / correction 1

Implementation PR: **#416**  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`  
Reviewed exact head: `8867f21b0a310e10143e8a9b6864407031726f86`  
[Coordinator review](../stages/user-ai/U5-REVIEW.md)

Business-Мира completed the whole 33-file U5 source/contract review before CI. Decision: **HOLD**.

1. **U5-F01 OPEN:** provider UX timeout returns while the physical call remains unresolved, but route `finally` completes the durable consultation turn; a second turn can start while the first provider call is still unknown/in-flight. Keep the turn in-progress until physical settlement/reconciliation.
2. **U5-F02 OPEN:** only `accountKey` survives admission-key rotation. `subject/consultation/turn/call` HMAC identities rotate, allowing per-user quota, one-in-flight, replay and occurrence dedupe continuity to reset inside the same daily window. Make identity continuity rotation-safe without storing broad IDs.
3. **U5-F03 OPEN:** no U5 built-Worker + PG17/pgvector + Better Auth + Chromium connected harness exists. U4 browser fixture does not exercise WorkersAiProvider/admission/generation or production `createRequestUserAi` gates. Add triggerable U5 acceptance with mock inference only and real auth/repository/admission/currentness.
4. Current Cloudflare primary docs were checked: selected EmbeddingGemma 2 / Gemma 4 model IDs and direct API shapes remain valid; no model/API source defect found.
5. Generated schema/manifest were structurally compared end-to-end: no drift outside the two intended U5 admission tables and target migration.
6. Translation shared-admission wiring is not a current U5 defect because no external translation provider is active; it remains mandatory U6 pre-activation proof.
7. Coordinator CI/acceptance **not launched** because source findings are already open.
8. U6 blocked; #416 no merge.

### Active assignment

По прямой команде владельца текущий U5 correction F01–F03 переназначен Аде. Ада выполняет один aggregate cycle, re-audits the whole U1–U5 result and same-class unknown-outcome/rotation/connected-boundary cases, then hands one stable exact #416 head to Business-Мира. No partial handoff. Исходное авторство U5 остаётся у Business-Лёвы; U6 этим назначением не переназначен.

## U5 checkpoint 2 — HOLD / correction 2

Implementation PR: **#416**  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`  
Reviewed exact head: `268eeb96bfb0d7cb93444f312f365c030a9612b7`  
[Coordinator review](../stages/user-ai/U5-REVIEW.md)

Business-Мира repeated the complete U5 source/contract review across 45 changed files / 16 commits before coordinator CI. Decision: **HOLD**.

1. F01 original timeout-overlap path is source-corrected; F02 source-corrected; F03 connected harness source-ready but runtime-unverified.
2. **U5-F04 OPEN:** direct Search/Help uses one actor-wide synthetic retrieval consultation, so an unknown Q1 blocks a distinct Q2. Preserve same-query short-window dedupe without cross-query replay classification.
3. **U5-F05 OPEN:** current React Router 8.3.1 owns path-param encoding; pre-encoded U4/U5 topic/section IDs and the old `encodeURIComponent` validator break admitted `:`/non-ASCII IDs.
4. **U5-F06 OPEN:** provider physical-settlement and request-finish DB writes are one-shot and errors are swallowed; without reconciliation, settled/never-dispatched occurrences can remain durable in-progress and leak concurrency.
5. Drizzle/manifest structural comparison found no unintended existing-schema drift.
6. Coordinator CI/database/acceptance not launched because source findings are open.
7. U6 blocked; #416 no merge.

### Active assignment

По прямому owner assignment correction owner остаётся **Ада**. Ада fixes F04–F06 in one aggregate cycle, re-audits the whole U1–U5 result and same-class replay/path-encoding/durable-settlement boundaries, then hands one stable exact #416 head to Business-Мира. No partial handoff. Business-Лёва не меняет этот correction без новой прямой команды; U6 остаётся за ним после U5 PASS.

## U5 checkpoint 3 — HOLD / correction 3

Implementation PR: **#416**  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`  
Reviewed exact head: `b13dd259b555bdff5b046df9b581889d941aa5af`  
[Coordinator review](../stages/user-ai/U5-REVIEW.md)

Business-Мира repeated the full current U5 source/contract checkpoint and completed all available coordinator runtime checks. Decision: **HOLD**.

1. F04–F06 source-closed.
2. **U5-F07 OPEN:** known-settled retryable document failure is completed under a deterministic topic/generation/model/digest occurrence, while the index marks the same generation for retry. The later drain is rejected as duplicate and only deferred, so the planned bounded provider retry cannot occur. Unknown physical calls must remain no-retry; known-settled retryable failures need a safe later attempt.
3. **U5-F08 OPEN:** CI #10122 exact head fails ESLint `no-useless-assignment` at `app/consultant/workers-ai.server.ts:300`; checks tail did not run.
4. **U5-F09 OPEN:** dedicated U5 connected acceptance run #2 and exact-head rerun both time out at `check.py:199` waiting for the first positive grounded Consultant POST response. Database U5 grounded tests pass and U2 connected is green; current F03 harness lacks enough safe phase diagnostics to locate request-not-sent/requestfailed/Workerd-hang sub-cause. Do not raise timeout; instrument safely, determine the boundary and fix it.
5. Database job: 126/126 files / 2090/2090 tests PASS plus migration/manifest/privilege/Worker smokes.
6. U6 blocked; #416 remains draft/no merge.

### Active assignment

Initial correction-3 assignment to Ада was superseded on 03.12.2026 by the technical-escalation routing below after the required F09 repository-local runtime proved unavailable in her environment. The aggregate F07–F09 package remains indivisible; Business-Лёва now owns completion and returns one stable exact #416 head to Business-Мира.

## U5 correction 3 — technical escalation routing, 03.12.2026

1. Ада did not hand off correction 3. #416 remains at checkpoint-3 HOLD head `b13dd259b555bdff5b046df9b581889d941aa5af`.
2. Detached WIP candidate `38d876511fc1b824011a72ee058246abd9f94672` is exactly three commits ahead and changes 16 paths. It contains F07/F08 source work plus privacy-safe F09 diagnostics/readiness work, but F09 runtime cause is not established and the whole author self-check is incomplete.
3. Ада's environment cannot execute the required repository-local Workerd + PG + Chromium path. GitHub CI/acceptance cannot be used as unfinished-diagnosis tooling under the current process. No separate permitted diagnostic workflow is available through the current GitHub path.
4. Therefore AGENTS.md §9 applies: **Business-Лёва owns the complete F07–F09 technical escalation cycle** from the candidate. Do not split the aggregate package and do not start U6.
5. Required handoff back to Business-Мира: actual F09 boundary established in a permitted repository-local runtime; demonstrated cause fixed without timeout inflation; F07/F08 retained/verified; complete connected F03 matrix and whole U1–U5 author source/blast-radius self-check completed as available; one stable exact #416 head.
6. Business-Мира performs a fresh full exact-head source checkpoint only after that handoff. Coordinator CI/database/U5 connected acceptance only after source-clean. No acceptance is implied by this routing decision.

## U5 final checkpoint 4 — PASS / U6 unblocked

Implementation PR: **#416**  
Accepted U5 exact head: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`  
[Final U5 review](../stages/user-ai/U5-REVIEW.md)

Business-Мира completed the full exact-head source/contract review before coordinator runtime. No open source finding remained; **U5-F01–F09 CLOSED**.

1. Main CI #10130: SUCCESS. Lint/Typecheck PASS; application **262/262 files / 3521/3521 tests**; production build, UI preview, migration metadata and Drizzle parity PASS.
2. Database: SUCCESS; **126/126 files / 2094/2094 tests**; retrieval-index 35/35, retrieval-source 3/3; 79-table manifest, runtime privileges/provisioning/credential and built-Worker smokes PASS.
3. Dedicated U5 connected #4: SUCCESS with full-matrix marker for production composition, privacy, currentness, admission and replay.
4. All **22 actually executing acceptance workflows SUCCESS**; active=0, failures=0. Skipped duplicate dispatches are not evidence.
5. Final PR head re-read unchanged at `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`.
6. #416 stays intermediate stacked draft/no separate merge.
7. **U6 is unblocked; implementation owner Business-Лёва.** Business-Мира remains coordinator.
8. External provider/production binding, secrets, cron and traffic remain behind the separate owner/Stage-6 gate.
9. Final independent whole-feature reviewer after U6 must not be Business-Лёва because he authored U5/U6.

## U6 setup — active implementation

Business-Мира created the stacked U6 implementation setup after U5 PASS:

1. draft PR **#419** — `U6: User AI whole-feature closeout`;
2. branch `feature/user-ai-u6`;
3. base `feature/user-ai-u5` exact accepted U5 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`;
4. empty setup head `ca3b7495d2cfe120333039efc476630ecc7da444`, tree-identical to U5, 0 changed files;
5. implementation owner — Business-Лёва; Business-Мира remains coordinator;
6. U6 external provider/production activation remains prohibited without separate owner/Stage-6 permission.



## U6 checkpoint 1 — HOLD / correction

Implementation PR: **#419**  
Accepted U5 base: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`  
Reviewed exact head: `b489686e8103c661e510759e1a452e098959ca80`  
[Coordinator review](../stages/user-ai/U6-REVIEW.md)

Business-Мира completed the full available U6 source/contract checkpoint before coordinator CI/acceptance. All 15 U6 changed paths, cumulative U1–U6 inventory, D-25–D-32, PLAN/U6 operations and reverse consumers were checked. Decision: **HOLD**.

1. **U6-F01 OPEN:** #419 contains a real but unrelated AUTH-04 email-change verification correction. The defect existed in accepted U5 and is not required for User AI U6 correctness. Remove the production/test auth correction from bounded U6; retain its diagnosis for separate routing.
2. **U6-F02 OPEN:** the shared translation bridge has exact provider-attempt occurrence identity but no stable logical translation-task fence. Retry after a timeout can overlap an unresolved physical call, while reuse of one occurrence would block a legitimate retry after known settlement. Add logical task scope + exact attempt fencing, guaranteed settlement lifetime and provider/real-PG regressions for unknown→retry, known-settled→retry, duplicate attempt, rotation and concurrency/charge invariants.
3. Hebrew mute/current-topic correction, 66-query RU/HE/EN synthetic corpus, no-egress/currentness/downgrade checks and shared account reserve were source-reviewed; no additional confirmed U6 source defect was found in the completed available pass.
4. Author local runtime evidence is not coordinator PASS. Coordinator CI/database/connected acceptance was **not launched** because source findings remain open.
5. Live Cloudflare/Neon account state, model quality/cost/token framing and deployed behavior remain external Stage-6 gates. **Информация не проверена.**
6. One aggregate U6-F01/F02 correction is assigned to **Business-Лёва**. No partial handoff. After a new stable exact #419 head and complete author source/blast-radius self-check, Business-Мира repeats the entire U6 checkpoint.
7. External provider/binding/secret/cron/traffic remains prohibited without separate owner permission. Business-Лёва cannot be final independent whole-feature reviewer.

## U6 checkpoint 2 — PASS / final assembly next

Implementation PR: **#419**  
Accepted exact head: `48b039d640354d3015c3928530d3ec8babae87c5`  
[Full coordinator review](../stages/user-ai/U6-REVIEW.md)

Business-Мира repeated the entire U6 source/contract/whole-feature checkpoint after correction. U6-F01/F02 are CLOSED; no additional confirmed source finding remained.

1. Main CI `47033217690`: SUCCESS. Checks **263/263 files / 3527/3527 tests**; DB **127/127 files / 2101/2101 tests**; build, UI preview, migration metadata, Drizzle parity, 79-table manifest, runtime privileges/provisioning/credentials and Worker smokes PASS.
2. Same-head actual connected runs all SUCCESS: U2 `47033223550`, U4 `47033223382`, U5 `47033223474`, U6 `47033223534`, AUTH-02b `47033223570`, AUTH-05 `47033223487`. Skipped duplicates are not evidence.
3. U6 connected marker and RU/HE/EN synthetic gates pass; unresolved admission count is 0. These do not prove live provider quality/cost.
4. Final #419 head re-read unchanged after runtime.
5. **U6 coordinator PASS**. #419 remains intermediate stacked draft/no separate merge.
6. Next: assemble U1–U6 into the designated first User AI implementation PR, then Business-Мира performs full assembled-head whole-feature source/contract review and routes a different independent reviewer.
7. External Stage 6 remains prohibited without explicit owner permission. **Информация не проверена:** live account quota/plan, real model quality/cost/token framing, deployed runtime/Queue/Hyperdrive/Neon behavior.

## Final stack assembly — complete / author self-check assigned

1. After U6 PASS, Business-Мира fast-forwarded the final U6 head `48b039d640354d3015c3928530d3ec8babae87c5` into the designated first PR branch `feature/user-ai-u1`.
2. Final assembled PR **#403** is open draft, exact same head, target `main`, **98 commits / 131 changed paths**, mergeable/clean.
3. Intermediate #406/#410/#414/#416/#419 are closed/superseded and are not separate merge targets.
4. Current-main divergence at assembly was checked: main `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`; its post-plan changes are in project process/log files and are not reverted by #403. Final whole-feature review will still use current main source-of-truth.
5. Business-Лёва is assigned the final author self-check of all cumulative U1–U6 on #403. Exact contract: [FINAL-AUTHOR-SELF-CHECK.md](../stages/user-ai/FINAL-AUTHOR-SELF-CHECK.md).
6. Business-Мира waits for one stable author handoff, then performs the full assembled-head whole-feature review; final coordinator runtime follows only after SOURCE-CLEAN.
7. Independent reviewer must be another agent because Business-Лёва authored U5/U6. Stage 6 remains inactive.

## Final assembled whole-feature review 3 — HOLD / FINAL-F02-R1 + FINAL-F07-R1

Reviewed exact #403 head: `0b14ca93a592d72f1907a61fe38a9c3df44f32bd`. Current main: `a678051c0403d1734a2aab649b3458c987b4cf22`.

Business-Мира repeated the complete cumulative U1–U6 source/contract/blast-radius review after aggregate correction 2, including all 42 correction paths, affected cumulative invariants, reverse consumers, current source-of-truth, workflow/harness contracts and anti-confirmation checks. [Full review](../stages/user-ai/FINAL-COORDINATOR-REVIEW-3.md).

1. **Decision: HOLD.**
2. **FINAL-F01-R1 CLOSED:** interactive physical pre-egress authority/session/restrictions/source proof now shares one fresh native read-only snapshot; deterministic real-PG controls cover both positive dispatch and late-denial/source mutations.
3. **FINAL-F03 CLOSED:** U2 acceptance checkout now pins the exact PR head with dispatch fallback and all U2–U6 workflows have a static guard.
4. **FINAL-F04 CLOSED:** Watch/Save reads current native state and rechecks it in final output boundary.
5. **FINAL-F05 CLOSED:** current visible best-answer presence is carried as a bounded boolean and revalidated from canonical public source.
6. **FINAL-F06 CLOSED:** current section/category names participate in read-side ranking, rename takes effect without vector reindex, Help service structure remains excluded.
7. **FINAL-F02-R1 OPEN:** category-only placement is labeled as a section and can say a new question can be started “here”, although ordinary CategoryView is browse-only and has no topic composer.
8. **FINAL-F07-R1 OPEN:** real Editor hook forwards syntactically valid 1–8 free-text tag drafts as `tagIds` without proving that they are current existing public tags; brand-new unsent tag draft can therefore cross the Consultant request boundary.
9. No other independent blocking source defect remained after the completed review/negative pass.
10. Final coordinator CI/acceptance was **not launched**.
11. Business-Лёва owns one aggregate residual correction; no partial handoff. Preserve already closed mechanisms, fix F02-R1/F07-R1, scan same-class effects and repeat complete assembled author self-check before one stable #403 handoff.
12. External Stage 6 remains inactive. **Информация не проверена:** live provider/account quota/plan, account logging/data-retention settings, real RU/HE/EN model quality/cost/token behavior and deployed Cloudflare/Neon runtime.

## Final assembled whole-feature review 4 — HOLD / FINAL-F02-R2

Reviewed exact #403 head: `d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`. Source-pass main: `a678051c0403d1734a2aab649b3458c987b4cf22`; final live current main: `999ff99eeaf3bbca320185ded793440b90c471a5`. The exact main delta touches only `AGENT_LOGIC_ERRORS.md` and does not change User AI source-of-truth.

Business-Мира repeated the assembled U1–U6 source/contract/blast-radius review after aggregate correction 3, including the complete 23-file correction delta, all three new cumulative paths, reverse consumers, native loader/UI/DB boundaries, previous source-closed classes and anti-confirmation checks. [Full review](../stages/user-ai/FINAL-COORDINATOR-REVIEW-4.md).

1. **Decision: HOLD.**
2. **FINAL-F07-R1 CLOSED:** Editor serializes only loader-proven current public tag keys; new/private/hidden-only draft values stay local; server revalidates before retrieval and again in final shared snapshot; overflow/outage is unknown/fail-closed.
3. **FINAL-F01-R1/F03/F04/F05/F06 remain CLOSED:** correction does not reopen coherent pre-egress, exact-head workflow, personal-state, best-answer or structure-ranking contracts.
4. Direct FINAL-F02-R1 label/create-overpromise is corrected: category is identified as category, uses browse wording, and is not rewritten to direct-create instruction.
5. **FINAL-F02-R2 OPEN:** a matched category with zero usable child sections is still returned as placement/no-hit browse destination. With create permission this is a dead end: CategoryView has no composer and there is no child section, violating D-31/PLAN requirement for an available creation path.
6. Same-class final-currentness gap is part of F02-R2: late `1 usable section → 0` with unchanged category ID/name leaves the same DTO card, so current equality does not prove destination usability.
7. No other independent blocking source defect remained after the completed correction/blast-radius/negative pass.
8. Final coordinator CI/acceptance was **not launched**.
9. Business-Лёва owns one complete FINAL-F02-R2 correction/self-check cycle; no partial handoff. Preserve all source-closed mechanisms, cover no-hit/contextual allow+deny and late 1→0 usability transition, then hand one stable exact #403 head to Business-Мира.
10. External Stage 6 remains inactive. **Информация не проверена:** live provider/account quota/plan, account logging/data-retention settings, real RU/HE/EN model quality/cost/token behavior and deployed Cloudflare/Neon runtime.



## Прямое правило владельца — квалификация findings через Business-Лёву

Прямая инструкция владельца от 03.12.2026:

1. Business-Мира больше не присваивает самостоятельно найденному состоянию статус «дефект».
2. Каждый новый потенциальный finding сначала передаётся Business-Лёве на техническую квалификацию.
3. Business-Лёва обязан явно ответить: **дефект это или не дефект**; если дефект — **почему именно**, с привязкой к действующему контракту/текущему scope и фактическому поведению.
4. До такой квалификации Business-Мира описывает наблюдение только как потенциальную проблему/вопрос и не оформляет его как blocking defect, correction package или основание для HOLD из-за дефекта.
5. Future-proofing, запас на будущую активацию/расширение и профилактическое усиление отдельно маркируются и не считаются дефектом без указанной квалификации Business-Лёвы.
6. Это правило применяется к дальнейшим coordinator/final reviews User AI #403/#400 до прямой отмены или изменения владельцем.


## Final assembled whole-feature review 5 — HOLD / FINAL-F02-R3

Reviewed exact #403 head: `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`. Current main at closure: `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`. [Full review](../stages/user-ai/FINAL-COORDINATOR-REVIEW-5.md).

1. FINAL-F02-R2 stale empty-category predicate is corrected: zero-section category is excluded from placement, explicit browse is preserved, and final evidence detects late `1→0`.
2. Under the direct owner rule, Business-Мира sent the remaining late-fallback observation to Business-Лёва instead of classifying it independently.
3. Business-Лёва qualified the healthy no-hit late-`1→0` Search-only result as a **current v1 defect**, not future-proofing; contextual Home alone is not the same defect. [Qualification](../stages/user-ai/FINAL-F02-LATE-FALLBACK-QUALIFICATION.md).
4. **FINAL-F02-R3 OPEN:** after final snapshot invalidates the stale category, `app/routes/consultant.ts` uses generic incomplete-disclosure fallback and can emit Search-only even though the same healthy snapshot can produce current Help/create placement required by D-31/PLAN.
5. One bounded correction is assigned to Business-Лёва: preserve/rebuild the current actionable placement path for that confirmed branch, keep stale category suppressed, preserve deny/AP-10, explicit empty-category browse, accepted contextual Home and all previously closed F01-R1/F03–F07 mechanisms.
6. No other potential finding remained after the available correction/blast-radius/anti-confirmation pass.
7. Coordinator CI/acceptance is not launched. Only new SOURCE-CLEAN on a corrected stable #403 head permits runtime.


## Final assembled whole-feature review 6 — SOURCE-CLEAN

Exact #403 head: `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`; current main at closure: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.

1. FINAL-F02-R3 is source-closed after full correction-delta/reverse-consumer/blast-radius review.
2. The only remaining potential observation, loss of optional `moreHref` on healthy late placement replacement, was sent to Business-Лёва under the direct owner rule and qualified **non-defect**.
3. No other potential source finding remained.
4. Review 6 decision: **SOURCE-CLEAN**. [Full review](../stages/user-ai/FINAL-COORDINATOR-REVIEW-6.md) · [qualification](../stages/user-ai/FINAL-MORE-HREF-QUALIFICATION.md).
5. Next gate: coordinator CI + applicable acceptance on the same exact head via the established one-shot labels. Only runtime PASS permits independent whole-feature review by a non-author.


## Final assembled coordinator gate — PASS

Exact #403 head: `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`.

1. Final review 6: SOURCE-CLEAN.
2. Coordinator runtime: CI #10163 / `47244781965` SUCCESS; U2 `47244785465`, U4 `47244785579`, U5 `47244784943`, U6 `47244785622` SUCCESS.
3. Complete two-label census: 27 SUCCESS / 25 expected SKIPPED / 0 FAILURE / 0 active.
4. Coordinator decision: **PASS**.
5. Next gate: independent whole-feature review by a non-author. Business-Лёва is ineligible. Owner merge remains blocked until that gate passes.


## Retrospective finding-family audit — accepted

Business-Лёва completed the owner-requested retrospective audit of all User AI finding families actually routed to him. Source: `stages/user-ai/FINDING-FAMILIES-RETROSPECTIVE-AUDIT.md`.

1. Established denominator: **16 independent families**, with residual suffixes collapsed into their parent family.
2. Classification: **A9 current product/runtime + B4 current test/workflow = 13 current defects; C1 scope/process; D1 future-readiness/hardening; E1 non-defect/overreach**.
3. The three non-current-defect items are:
   - **U6-F01 = C**: unrelated AUTH-04 scope cleanup. Not a User AI product defect, but removing it from bounded U6 was a valid required scope correction.
   - **U6-F02 = D**: future translation bridge hardening. No active production caller/consumer existed and the accepted PLAN did not require that logical-task retry protocol for current v1. Treating it as a current blocking defect was a classification error.
   - **moreHref = E**: non-defect. It was qualification-only and caused no implementation change.
4. Therefore, of the non-current-defect items, **2 reached Business-Лёва as code-correction work, but only 1 was unnecessary current-v1 work: U6-F02**. U6-F01 was still necessary bounded-scope cleanup; moreHref caused no code change.
5. The six additional U5 families audited beyond the owner's mandatory ten were all current A/B defects; they do not increase the false/non-current count.
6. Historical inflated counts that treated residual suffixes as separate defects are invalid. Use independent-family counts only.
7. Direct owner rule remains: Business-Мира does not independently classify new findings as defects; Business-Лёва must first return defect/non-defect + why against current contract/scope.


## Independent review Mark — four observations pending Leva qualification

Frozen #403: `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`.

1. Марк completed the independent U1–U6 review and returned HOLD with four reproduced observations: midnight budget rollover, topic summary missing ordinary visible reply, follow-up `Open it` after one unique result, and explicit response-language summary cancellation.
2. Under the direct owner rule, Business-Мира does not classify any of them independently.
3. All four were sent together to Business-Лёва in #400 comment `7403613287` for separate current-v1 defect/non-defect verdicts and minimal closure only if confirmed.
4. Until that qualification: no correction assignment, no code change, no new runtime gate. Merge remains blocked by unresolved independent HOLD.


## Review 7 — confirmed post-CAS FC-I01 residual / correction assigned

Exact #403 base: `71880f6bf693e6c99519ad8512e63b79570cf267`.

1. Review 7 found one potential same-class midnight seam after the original independent correction. Per owner rule, Business-Мира did not classify it independently.
2. Business-Лёва qualified `startDispatch before midnight → final egress fence crosses 00:00 → physical binding.run after midnight` as a **current v1 defect (A), residual of the same FC-I01 family**. It is not a new independent fifth finding and not Stage-6 work.
3. Actual WorkersAiProvider + WorkersAiAdmissionStore + real PG17 evidence: 2 query/document counterexamples / 6 controls. Full report: `stages/user-ai/FINAL-FCI01-POST-CAS-QUALIFICATION.md`.
4. Review 7 decision: **HOLD** solely on that residual. FC-I02/I03/I04 remain source-clean and are not reopened.
5. One bounded correction is assigned to Business-Лёва: `stages/user-ai/FINAL-FCI01-POST-CAS-CORRECTION.md`. Preserve before-CAS rejection, final current source/authority fence, daily/purpose/user/call/translation-reserve/concurrency limits, unknown outcome, owner/dedupe and no-refund.
6. No coordinator CI/acceptance before a new stable head reaches SOURCE-CLEAN. After coordinator PASS, Марк repeats the independent whole-feature review.
7. Current main `973f808146b25559d1f1f04fb8b51bf538dbebe8` differs from the prior User AI review baseline only by the shared logic journal.


## Review 8 — SOURCE-CLEAN / residual FC-I01 closed

Exact #403 head: `033d4c8a74a3d651960e64716b5e32f29db282f9`; current main: `973f808146b25559d1f1f04fb8b51bf538dbebe8`.

1. Fresh affected source/contract/blast-radius review completed on the one-commit / two-file residual correction.
2. Post-CAS midnight FC-I01 residual is source-closed through conservative current-day carry of prior-window armed/unsettled exposure under the existing account lock.
3. Before-CAS reject, final source/session/authority fence, translation reserve, per-user/call/concurrency, unknown outcome, owner/dedupe and no-refund remain intact.
4. FC-I02/I03/I04 and prior FINAL-F01–F07 mechanisms are unchanged.
5. No additional potential finding remained; no Business-Лёва qualification is pending.
6. Decision: **SOURCE-CLEAN**. Next: coordinator runtime on the same exact head; after PASS, Марк repeats independent whole-feature review.


## Review 8 — COORDINATOR PASS / repeat independent Mark

Exact #403: `033d4c8a74a3d651960e64716b5e32f29db282f9`.

1. Review 8 SOURCE-CLEAN.
2. Coordinator runtime on the unchanged head: CI `47360831091` SUCCESS; U2 `47360838649`, U4 `47360838626`, U5 `47360838799`, U6 `47360838511` SUCCESS.
3. Full two-label census: 27 SUCCESS / 25 expected SKIPPED / 0 FAILURE / 0 active.
4. Coordinator decision: **PASS**.
5. Next gate: repeat independent whole-feature review by Марк on the same exact head. Owner merge remains blocked until that PASS.
