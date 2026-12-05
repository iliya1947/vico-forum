# User AI — final coordinator review 9 / plan

05.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: PLAN / REVIEW NOT STARTED. No verdict. No CI/acceptance.**

## Frozen review target

1. Exact #403 head: **`5f4e93397137d3b892f757422d57e3c49a52df59`**.
2. Correction parent / last coordinator+independent-reviewed implementation: **`033d4c8a74a3d651960e64716b5e32f29db282f9`**.
3. Correction lineage: exactly **1 commit / 15 modified paths** above `033d4c8...`.
4. Current `main`: **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.
5. Drift from qualification-time main `9f805305...` to current main is limited to **`AGENTS.md` + `AGENT_LOGIC_ERRORS.md`**; no product/runtime source drift is presently established. The changed AGENTS process is binding for this review.
6. Current full-cycle order: **author self-check → Business-Мира review → independent review same exact head → applicable CI/acceptance by Business-Мира → owner merge**.
7. Owner rule remains in force for Business-Мира: any new observation is a **potential finding** until Business-Лёва separately returns defect/non-defect + current-contract reason. No correction package is assigned from an unqualified observation.

## Review method

The correction review is complete against the original task and current contracts, but it is **not** a blind re-read of all unchanged 139 cumulative paths. Under current AGENTS § «Проверка PR», point 9, Business-Мира:

1. compares the new head to the previously reviewed head;
2. establishes direct and reverse blast radius;
3. rechecks all three corrected finding families;
4. rechecks every affected contract criterion and every newly exposed same-class instance;
5. verifies that prior accepted conclusions remain reusable only where their factual basis is unchanged;
6. expands back into previously reviewed scope wherever the correction changes an assumption, shared mechanism, test/fixture or consumer.

For every block below record: **object → method → result → factual evidence → unverified parts**. First finding never ends a block or the review.

## Block 1 — lineage, scope and contract matrix

### Object

Exact correction boundary and the requirements it must satisfy.

### Checks

1. Verify #403 still equals `5f4e933...` before reading and again at closure.
2. Verify parent is exactly `033d4c8...`, ahead by one commit, no hidden merge/rebase.
3. Read all 15 changed patches completely.
4. Confirm no schema, migration, provider model, budget/accounting, dependency, workflow, Stage-6, Task #1 or Task #3 scope entered the correction.
5. Build an explicit matrix from:
   - current `research/user-ai-product-concept.md`;
   - current `stages/user-ai/PLAN.md`;
   - Mark R2-01–R2-03 report;
   - Business-Лёва qualification;
   - assigned correction package;
   - current `AGENTS.md`.
6. Separate mandatory current-v1 behavior from non-goals: universal NLP, persistent response replay, automatic polling/retry, new provider recovery architecture, Stage-6/live-model quality.

### Pass criterion

Every changed behavior has a current-v1 requirement and every assigned requirement maps to concrete production code + tests, with no unexplained scope expansion.

## Block 2 — R2-01: verified-empty vs source-unavailable

### Functional chain

`ForumRetrievalService / hybridSearch` → canonical hydration/current public evidence → `discovery.server` → `navigation.server` → final Consultant result/notice/placement.

### Required cases

In both ordinary forum and Help scope:

1. successful bounded empty result;
2. valid current public topic;
3. lexical reader/storage failure;
4. lexical hit but current public snapshot/hydration failure;
5. hidden/ineligible topic after successful verification;
6. optional semantic/index failure while canonical lexical path is healthy;
7. optional structure matcher failure while canonical read is healthy;
8. missing projection dependency;
9. cancellation/aborted read;
10. partial hydration / ambiguous duplicate canonical identity where applicable.

### Invariants

1. Only a **verified empty** state may justify current no-hit/placement advice.
2. Source-unavailable must not become “no suitable topic exists” or creation advice caused by the failed search.
3. Topic cards still require current public evidence.
4. Search/Help native lexical fallback must survive optional semantic/structure failure.
5. Existing final source/currentness proof and `no-match-read` deny/AP-10 behavior stay intact.
6. Editor suggestions must not fabricate tags/section from unavailable evidence.

### Reverse consumers

Explicitly trace:
- `app/routes/search.tsx`;
- `app/routes/search-related.ts`;
- `app/forum/actions.server.ts` Help paths;
- Consultant discovery/navigation;
- Editor title/tag/placement use of retrieval;
- shared ranking/hydration/output-snapshot consumers.

### Anti-confirmation search

Search for every place where:
- error/unavailable/cancel/partial is collapsed to empty arrays;
- empty arrays are converted to no-match or placement advice;
- new verification state is ignored or destructured away.

## Block 3 — R2-02: specialized Help/navigation intent arbitration

### Functional chain

Input normalization → permitted feature catalog → selected intent → placement/discovery early returns → specialized Help destination/instruction → final disclosure/permission/currentness guards.

### Required cases

1. Exact accepted translation-error scenario without page context: RU / EN / HE.
2. Same scenario from an unrelated section: RU / EN / HE.
3. Short translation-error forms remain correct.
4. Qualified same-class report/complaint-mechanism overlap.
5. Explicit topic discovery/search about translation remains discovery, not forced Help.
6. Generic “where to post X” remains ordinary placement where X is a discussion subject rather than an unambiguous supported mechanism.
7. Generic placement without subject may still clarify.
8. Denied report permission and AP-10 remain denied/guarded.
9. Existing continuation paths, including clarification and `Open it`, are not stolen by the new priority rule.
10. Editor title/tag advisory flows do not accidentally inherit specialized navigation.

### Anti-confirmation search

Enumerate the permitted catalog and every early return before final selected-intent dispatch. Check whether **any other already-supported unambiguous Help/navigation intent** is still shadowed by generic placement/discovery. Do not stop at translation/report examples.

### Pass criterion

Priority changes are narrow: supported mechanism intent wins only when actually selected/unambiguous; ordinary discovery and placement semantics remain unchanged.

## Block 4 — R2-03: safe 202 protocol through client → store → panel

### Functional chain

Existing server marker `202 {status}` → client decoder → typed contract → session store settlement → panel/live-region localization and navigation.

### Required cases

1. exact `in-progress`;
2. exact `completed`;
3. ordinary verified 200 result;
4. real unavailable/503;
5. malformed body;
6. unknown 202 status;
7. provider timeout followed by explicit next user turn yielding in-progress;
8. completed replay after prior turn closes;
9. stale response after actor/session/generation/consultation identity changes;
10. new explicit turn clears obsolete transient status;
11. RU / EN / HE visible messages.

### Invariants

1. Allowlist only the two contract statuses; unknown/malformed stays fail-closed.
2. `in-progress` does not mean the new turn started and does not start polling/retry/inference.
3. `completed` does not promise a recoverable answer.
4. Existing valid local result may be reused only through existing identity/currentness fences.
5. No new persistent private query/transcript/response storage.
6. No server-side answer replay cache.
7. Single physical provider call, unknown-outcome hold, quota/no-refund, dedupe/purpose and final session/disclosure behavior remain unchanged.
8. Direct Search/Help embedding paths do not become consumers of the Consultant 202 DTO.

### Reverse consumers

Search all production consumers of:
- client result union/status types;
- session-store turn settlement/state variants;
- panel result/error/status rendering;
- localization keys introduced by the correction.

## Block 5 — session/privacy/currentness blast radius

Because R2-03 changes `session-store.ts` and R2-01/R2-02 change Consultant orchestration, recheck the affected U1/U2/U4/U5 invariants rather than assuming unchanged tests prove them.

1. Tab-local/session-only state only.
2. Account/session switch invalidation.
3. Actor/consultation/turn/generation fencing of late responses.
4. No private state survives logout/revocation/account change improperly.
5. No raw Editor draft/private provider input appears in new status or logging path.
6. Existing final current-session / permission / disclosure gates remain authoritative.
7. Navigation remains available after status/error without converting safe status into durable pending.

## Block 6 — prior closure preservation

Compare the new head against `033d4c8...` and prove whether each prior closure is unaffected or needs targeted recheck.

Mandatory explicit preservation checks:

1. FC-I01 UTC rollover / post-CAS physical egress accounting.
2. FC-I02 ordinary visible reply in topic summary.
3. FC-I03 unique-result `Open it` identity.
4. FC-I04 explicit response-language override.
5. FINAL-F01 source/session/authority egress fence.
6. FINAL-F02 truthful/usable no-hit placement and late replacement.
7. FINAL-F03–F07 current personal applicability, current best-answer, structure/ranking currentness, Editor selected existing tags and remaining accepted boundaries.

Do not merely say “files unchanged”: for shared mechanisms touched by this correction (retrieval, navigation, store/panel), recheck the relevant interaction even when the original fixing file is unchanged.

## Block 7 — tests and fixtures as evidence, not authority

Read every changed test completely and compare assertions to production behavior.

1. `db/forum-retrieval-ranking.test.ts`.
2. `app/consultant/client.test.ts`.
3. `app/consultant/consultant.test.ts`.
4. `app/consultant/session-store.test.ts`.
5. `app/consultant/panel.test.tsx`.

Checks:

1. tests fail for the intended predecessor behavior in principle, rather than only matching new implementation details;
2. negative controls cannot pass for the wrong reason;
3. mocks/fixtures preserve actual caller and protocol shapes;
4. new tests do not weaken previous assertions;
5. localization/fingerprint assertions represent actual catalog/runtime behavior;
6. no missing production boundary is falsely claimed covered by isolated tests.

Author evidence `116/116` is supporting evidence only; full pinned project/runtime remains unverified until later CI/acceptance.

## Block 8 — localization integrity

For `catalog.ts`, `manual-values.ts`, `manual-fingerprints.ts`:

1. English source keys and RU/HE manual values correspond semantically.
2. Fingerprints match the current canonical source contract and do not accidentally stale unrelated entries.
3. LTR/RTL-safe text and no hard-coded locale ceiling are preserved.
4. Status messages do not overclaim: in-progress, completed-without-local-answer, and unavailable remain factually distinct.
5. No user/private content is interpolated into a durable localization artifact.

## Block 9 — same-class census beyond assigned examples

Before closure, independently search the **three classes**, not only the three historical examples:

1. **negative-state collapse:** unavailable/unknown/cancel/partial → empty/no-hit/success anywhere in the affected retrieval/Consultant chain;
2. **intent shadowing:** a specific already-supported action/help intent selected by the catalog but lost to a generic early return;
3. **successful protocol-state loss:** a defined non-error server outcome later decoded/rendered as generic unavailable/error or dropped by state settlement.

Every new observation is recorded without premature defect classification. Under the direct owner rule, complete the entire observation set first, then send one aggregate qualification request to Business-Лёва if any potential findings remain.

## Block 10 — exact-head closure and gate decision

At the end of the source/contract/blast-radius review:

1. Re-fetch #403 and verify exact head still `5f4e933...`.
2. Re-fetch current `main`; if product/runtime/source-of-truth drift occurred during review, identify which conclusions require re-evaluation.
3. Confirm all ten blocks have recorded object/method/result/evidence/unverified parts.
4. Confirm no available source-level check was deferred to CI.
5. Confirm no open potential finding remains unqualified.
6. Confirm no confirmed current-task defect remains.
7. Record one of:
   - **HOLD** — with the complete aggregate observation/finding package;
   - **SOURCE-CLEAN / coordinator source review complete** — no open source/contract finding.
8. **Do not run CI/acceptance at this point.**

## Gate after Business-Мира review

If Block 10 is source-clean:

1. freeze the same exact #403 head;
2. hand the **whole assembled U1–U6 feature** on that same head to an eligible non-author independent reviewer;
3. current User AI route is **Марк**, because Business-Лёва participated in implementation of U5/U6/final corrections and Ада authored the current correction;
4. independent reviewer must not inherit Business-Мира/author/old CI verdicts as proof;
5. if independent review produces observations, route/qualify them before any CI.

Only when **Business-Мира review + independent review** are complete on the same unchanged head with no open current-task findings may Business-Мира launch applicable `run:ci` / `run:acceptance`.

## Runtime gate plan — later, not part of this source review

When authorized by the completed review layers on the unchanged exact head:

1. Main CI: lint, typecheck, full test/build, migration/schema/database/runtime checks.
2. Applicable User AI connected/browser acceptance: at minimum U2, U4, U5, U6 when path filters execute them.
3. Inspect every run/job to terminal state; expected skipped duplicates are not evidence.
4. Any failure is diagnosed causally and the full failure census is completed before routing correction.
5. Any implementation change restarts the affected review layers under AGENTS point 9 before another CI attempt.
6. Final PASS only if exact head remains unchanged and all mandatory source, independent and runtime gates are complete.

Stage 6 remains inactive. Task #1/#3 remain separate.
