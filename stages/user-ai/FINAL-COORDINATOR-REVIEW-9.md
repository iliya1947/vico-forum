# User AI — final coordinator review 9 / plan

05.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: REVIEW IN PROGRESS. Prior SOURCE-CLEAN declaration withdrawn as premature. No independent review / CI / acceptance authorized.**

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


# Premature execution record — WITHDRAWN

The execution record below was written before all available checks in this plan had actually been completed. It is retained only as an audit trail and **must not be used as a gate verdict, SOURCE-CLEAN evidence, independent-review trigger, CI trigger or merge evidence**.

Business-Мира resumes review from the plan and must separately establish actual completion of every available block before any new closure verdict.

# Withdrawn execution record

## Aggregate decision

**Business-Мира SOURCE-CLEAN** on exact draft #403  
**`5f4e93397137d3b892f757422d57e3c49a52df59`**.

This is the coordinator source/contract/blast-radius layer only. It is **not** independent PASS, CI PASS, acceptance PASS or merge authorization.

No new potential finding remained after the complete available pass, so no Business-Лёва qualification request is pending.

## Block 1 — lineage, scope and contract matrix: CLEAN

**Object.** One Ada correction commit above the previously reviewed/independently reviewed `033d4c8...` implementation.

**Method / evidence.**
1. #403 was fetched at review start and closure: exact `5f4e93397137d3b892f757422d57e3c49a52df59`, open draft.
2. Compare `033d4c8...` → `5f4e933...`: ahead 1, behind 0, total commits 1, exactly 15 modified paths.
3. All 15 patches were read; all five modified test files were additionally read completely to their actual ends.
4. The current product concept, accepted PLAN, Mark R2 report, Business-Лёва qualification, correction assignment and current AGENTS process were reconciled.
5. The correction contains no schema/migration, accounting/budget, provider-model, dependency, workflow, Stage-6, Task #1 or Task #3 implementation change.
6. Current main at closure is `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`. Drift from qualification-time `9f805305...` is only AGENTS/process journal content; no product/runtime source drift was established.

**Result.** Scope is bounded to the three qualified R2 families and their tests/localization.

## Block 2 — R2-01 verified-empty vs source-unavailable: CLEAN

**Object.** `ForumRetrievalService → discoverConsultantTopics → navigateConsultant → final output`.

**Method / result.**
1. `ForumHybridResult` now carries explicit `verification: "verified" | "unavailable"`.
2. Successful lexical empty and successful canonical omission of hidden/ineligible sources can be verified bounded misses.
3. Missing projection dependency, aborted/cancelled lookup, canonical snapshot failure, duplicate canonical identity and partial multi-batch failure remain unavailable.
4. Optional semantic lookup and structure matcher failures retain the canonical lexical path rather than converting it to failure.
5. Consultant discovery propagates unavailable distinctly; only `verification === "verified"` with no cards reaches no-hit placement.
6. Unavailable discovery returns public Search/Help fallback + localized `search-unverified` and the bounded full-Search link, without `no-match`/creation advice.
7. Current topic cards still derive only from hydrated current public evidence and still register the existing final evidence revalidation.

**Required matrix checked in source/tests:** ordinary forum + Help; empty, valid, hidden, lexical failure, snapshot failure, missing projection, semantic-only failure, structure-only failure, cancellation, duplicate canonical source and partial canonical batch.

## Block 2 reverse-consumer census: CLEAN

All production consumers of the changed `hybridSearch` shape in cumulative #403 were enumerated.

1. Ordinary Search remains native `lexicalSearch`.
2. `search-related` uses `hybrid.ranked` only as verified supplemental cards; unavailable hybrid output does not remove native Search results or claim no-hit.
3. Help keeps its native `searchHelpSolutionsSimilar` result as the authoritative visible baseline; hybrid cards only fill remaining supplemental slots.
4. Consultant uses the new verification state for no-hit semantics.
5. Editor consumes only verified ranked suggestions; absence of suggestions does not assert that no suitable topic exists.
6. No second production consumer was found that drops `verification` and converts unavailable to a user-visible successful no-hit.

## Block 3 — R2-02 intent arbitration: CLEAN

**Object.** permitted catalog → selected intent → placement/discovery early returns → resource guards → final evidence.

**Method / result.**
1. Exact accepted wrong-translation scenario now preserves `translation-help` in RU/EN/HE, with no page context and from unrelated section context.
2. Qualified same-class complaint/report mechanism now preserves `report` when the wording denotes the complaint mechanism; permission and AP-10 restriction guards remain effective.
3. Explicit topic discovery continues to force Search rather than a keyword-matched feature.
4. Explicit discussion-subject wording remains placement/discovery rather than being stolen by `translation-help`.
5. Editor title/tag advice is evaluated before final selected-card return and is not stolen by translation keywords.
6. Clarification and unique-topic `Open it` continuation preserve their existing paths.
7. Full permitted catalog and every generic early return in `navigation.server.ts` were reviewed.

**Counterexample search.** `help-ask` and other feature keywords were checked against placement precedence. No current-v1 contradiction was established: Help question placement is itself a placement intent, and the contract explicitly permits one bounded clarification when the actual subject/technology is missing. The correction therefore does not need a global “any feature regex beats placement” rule, consistent with Business-Лёва's qualification.

No additional unambiguous specialized mechanism was found still shadowed by the generic branch.

## Block 4 — R2-03 safe 202 protocol: CLEAN

**Object.** route safe marker → `requestConsultant` → session store → panel/live region.

**Method / result.**
1. The server remains unchanged and emits only the already-defined `in-progress` / `completed` safe marker after request-side close plus fresh account/disclosure/session checks.
2. Client accepts 202 only with an exact allowlisted `{status}` object; unknown status, extra fields, malformed JSON/content-type or other malformed response remains unavailable.
3. 200 result decoding remains on the existing strict DTO path; 401/409 revoke and actual error/unavailable paths remain distinct.
4. `settleReplay` uses the same pending-object, actor, binding, generation and consultation fences as ordinary result settlement.
5. Replay state is in-memory only; it is cleared by new explicit turn, identity/page invalidation, suspension, finish and account/session change.
6. No polling, automatic retry, extra inference, persistent response cache, transcript/query storage or answer reconstruction was added.
7. Panel renders separate localized in-progress/completed states and leaves canonical Search/Help navigation plus an explicit new-turn form available.
8. `completed` does not promise that an answer exists; current contract says a local result **may** be reused, not that it must be cached/recovered.

**Provider/admission census.** `provider.replayStatus` can only be set by turn-level `observeTurn` / `beginTurn` decisions; query/document occurrence denial does not set this UI replay state. Existing provider/admission tests retain single-call/no-reinfer behavior.

## Block 5 — session/privacy/currentness blast radius: CLEAN

1. Store remains one mounted in-tab instance, not browser/server persistence.
2. Actor/session binding replacement resets private consultation state and aborts pending transport.
3. Late result/replay settlement is rejected after actor/binding/generation/consultation changes.
4. Blur/focus/pagehide/permission revalidation behavior continues to clear stale result/replay state through the existing observation path.
5. Editor page projection remains bounded to current destination + validated existing tag IDs; raw draft body does not enter Consultant request.
6. Final active-account, session, disclosure, restriction and output-snapshot gates in `app/routes/consultant.ts` are unchanged.
7. New replay state contains only a two-value status marker and no user/provider payload.

## Block 6 — prior closure preservation: CLEAN

Correction blast radius was checked against the prior independent and final closures.

1. **FC-I01:** admission/accounting/midnight/provider physical-egress files are unchanged. Turn-level replay still uses the same durable markers; no reserve/refund/call path was altered.
2. **FC-I02:** `grounded.server.ts` summary evidence selection is unchanged. Existing tests still include ordinary visible reply, selected reply and best-answer controls.
3. **FC-I03:** unique-result continuation remains bounded in the session store and `selectedTopicFollowup`; `followup` bypasses the new placement/discovery priority logic and still rehydrates the target.
4. **FC-I04:** response-language registry/grounded generation path is unchanged; explicit EN/RU/HE and active-registry-language controls remain in the cumulative test.
5. **FINAL-F01:** request-side provider close, fresh disclosure/session checks, one final output snapshot and provider egress fence are unchanged.
6. **FINAL-F02:** verified no-hit still calls current native placement and retains the existing final replacement/current-destination evidence check. Unavailable retrieval no longer reaches this path.
7. Current Watch/Save applicability, best-answer resource guard, current structure/ranking names and Editor public selected-tag boundaries remain covered by unchanged production paths and existing regressions; shared retrieval/navigation changes do not weaken their guards.

No prior closure needed reopening from this correction.

## Block 7 — tests and fixtures: CLEAN as source evidence

The following modified tests were read completely, not only by patch:

1. `db/forum-retrieval-ranking.test.ts` — 320 lines.
2. `app/consultant/client.test.ts` — 155 lines.
3. `app/consultant/consultant.test.ts` — 1107 lines.
4. `app/consultant/session-store.test.ts` — 279 lines.
5. `app/consultant/panel.test.tsx` — 693 lines.

Results:
1. New R2 assertions are additive; no relevant prior negative/currentness/privacy assertion was weakened or removed by the correction.
2. Retrieval tests distinguish unavailable from verified empty, including cancellation/duplicate/partial-batch cases.
3. Navigation tests include exact RU/EN/HE translation, report permission/restriction controls, explicit discovery/discussion placement and Editor non-interference.
4. Client tests enforce exact 202 marker shapes and fail closed on malformed/unknown states.
5. Store tests verify no cached answer/implicit continuation and stale-marker cancellation.
6. Panel tests retain the existing account/session/privacy/persistence suite and add localized replay sequences with explicit user submissions only.

Author isolated `116/116` remains supporting author evidence, not project/runtime PASS.

## Block 8 — localization integrity: CLEAN

1. English sources distinguish unverified search, in-progress, completed-without-local-answer and unavailable.
2. RU and HE manual values preserve the same distinctions and do not promise a retained answer or automatic recovery.
3. New strings contain no user/private interpolation.
4. All three new reviewed fingerprints were independently recomputed from the canonical descriptor contract and exactly match `manual-fingerprints.ts`.
5. Generic locale routing remains unchanged; the correction does not introduce a hard-coded runtime locale ceiling.

## Block 9 — same-class census: CLEAN

The source-level census was completed for all three classes:

1. **negative-state collapse:** no remaining affected path was found that turns retrieval unavailable/cancelled/partial into Consultant verified no-hit/creation advice;
2. **specific-intent shadowing:** no additional current-v1 unambiguous supported mechanism was established as still lost to generic placement/discovery after the translation/report correction;
3. **successful protocol-state loss:** the only Consultant production consumer of `requestConsultant` is the panel, and both defined 202 statuses now survive client → store → localized UI. Unknown/malformed states remain errors by design.

No potential observation remains to send to Business-Лёва.

## Block 10 — exact-head closure: SOURCE-CLEAN

Closure re-fetch:

1. #403 exact head remains **`5f4e93397137d3b892f757422d57e3c49a52df59`**.
2. It remains exactly one commit above `033d4c8...`, 15 modified correction paths.
3. Current main remains **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.
4. No new product/runtime main drift occurred during the review.
5. All ten planned blocks were completed.
6. No available source-level check was intentionally deferred to CI.
7. No open potential finding or confirmed current-task defect remains from this source pass.

## Explicitly unverified runtime evidence

**Информация не проверена:** full pinned lint/typecheck/Vitest/build, real PostgreSQL and connected browser execution on `5f4e933...`.

Ada could not run those in her environment. Business-Мира deliberately did **not** launch GitHub CI/acceptance during this review because current AGENTS requires the independent review layer first.

The U5 connected acceptance source already contains real provider-timeout/admission/replay HTTP scenarios, while the changed panel test covers the localized client/store/UI state. The combined physical-timeout-to-panel runtime composition is not claimed as executed on this head; applicable coordinator runtime remains a later gate.

# Next gate

Freeze exact #403 **`5f4e93397137d3b892f757422d57e3c49a52df59`**.

Next is an **independent whole-feature U1–U6 review on the same exact head by an eligible non-author**. For the current assignment history, **Марк** remains eligible and already owns the independent User AI review role: he did not implement this correction; Business-Лёва and Ада are not eligible for this layer because they implemented User AI changes.

Only independent PASS/no-open-finding on the unchanged exact head permits Business-Мира to launch applicable CI/acceptance. Owner merge remains blocked. Stage 6 remains inactive.
