# P3-SIXTH-CORRECTION.md — consolidated post-CI harness correction

## Scope

- Implementation PR: #412.
- Exact head to correct: `626c00b2021e2c35bf98bb6f84ed636992443fe0`.
- Accepted P2 base remains `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator CI: `46964039137`.
- Current evidence establishes **three test-harness blockers only**. No product defect is established.
- Primary files:
  - `app/settings/shell.test.tsx`
  - `app/ui-preview/p3/forum-interactions.test.tsx`

## CI facts

- `database` job — SUCCESS.
- `checks` reached Test after migration guards, lint, typecheck and P0/P1 browser/import proofs all passed.
- Test result: **294/296 files PASS; 3831/3834 tests PASS; exactly 3 failures**.
- Checks-job production Build, UI-preview Build, db metadata and Drizzle parity were skipped after Test failure.
- Browser/connected acceptance did not run.

## Findings

### P3-X01-R2 — SET-02 requires transient conflict UI and terminal refreshed state in one snapshot

Observed failure:
- SET-02 ran **10.396s**, so P3-X01-R1's former outer 5s timeout is no longer the blocker.
- The second bounded wait failed on missing `role="alert"`.

Established cause:
- The test requires the transient 409 conflict presentation and the terminal refreshed v8 form/state in the same wait callback.
- Product behavior is sequential: the conflict is presented, then the explicit conflict effect revalidates current registration state.
- Existing built-Worker/Chromium SET-02 acceptance verifies those phases sequentially rather than requiring them to coexist.

Required result:
- Keep the complete X01 contract, but make the harness observe the real conflict phase and terminal refreshed-state phase without requiring transient and terminal UI to coexist.

The corrected test must still prove:
1. initial version 7 form and both initial checkbox values;
2. exactly one stale write carrying expectedVersion 7 and the original checked values;
3. actual conflict presentation;
4. exactly one refresh to the current version/state `reads === [7, 8]`;
5. the stale form is detached;
6. refreshed version 8 has Google disabled, email enabled and Save enabled;
7. no silent replay of the rejected write.

### P3-F41 — Complaint priority mutation convergence still uses the default Testing Library wait budget

Observed failure:
- In the real Complaint interaction, after priority submit the harness expected version 2 / priority override 3 but still observed version 1 / null.
- The post-action convergence wait uses Testing Library's default short budget.
- The same unchanged test passed the predecessor CI; connected Complaint acceptance also verifies the actual priority path.

Established cause:
- The harness does not provide a sufficient bounded convergence boundary for the real fetcher mutation plus resulting loader/DOM replacement under full-suite load.
- No product failure is established.

Required result:
- Preserve the exact real priority mutation semantics and prove the committed replacement state after submit with a bounded harness convergence contract suitable for the existing async path.
- Do not weaken the expected version, override value, stale-form detachment, current form version or selected priority assertions.

### P3-F42 — Help similar-results → create transition can act before terminal publication readiness

Observed failure:
- Similar-question results were already visible, but the real `createHelpQuestion` submit button was still disabled when shared `pressSubmit` checked it.
- The readiness check uses the default short wait budget.
- The unchanged same test passed the predecessor CI.

Established cause:
- Successful similar-question action can expose actionData/results while route revalidation is still busy.
- Product intentionally keeps the create action disabled while that navigation is busy.
- The harness lacks a terminal readiness boundary before the second submit.

Required result:
- Preserve the real two-step Help flow and all draft/result assertions.
- Before submitting `createHelpQuestion`, prove the actual current form/button has reached the product's terminal ready state rather than relying on similar-results visibility alone.

## Completed same-class diagnosis

Coordinator diagnosis covered all three CI failures before this handoff.

- The consecutive Help action → second-submit pattern is unique in the P3 interaction file.
- Other default waits were reviewed at the class level and are **not findings** without observed or source-proven failure.
- No additional confirmed current-stage blocker was found from these classes.
- Do not broaden this package into general timeout inflation or unrelated async refactoring.

## Correction boundaries

- Correct all **three** findings in one package before handoff.
- Keep changes in the two identified test files unless new evidence independently requires broader scope.
- Current evidence does **not** justify product-code changes.
- Do not change global Vitest/Testing Library timeout configuration.
- Do not add arbitrary sleeps, retries, fake success, assertion weakening or product-semantic changes.
- A small shared test helper adjustment is allowed only if it directly and cleanly closes one or more of these three findings without changing unrelated behavior.
- Do not start P4/P5.

## Author self-check / done criteria

Before returning work to Mira:

1. Re-read the complete corrected SET-02 test and verify all seven X01 semantics remain proved.
2. Re-read both corrected P3 interaction flows through their terminal mutation effects, not only the changed lines.
3. Check the full correction diff against all three finding IDs separately.
4. Verify no unrelated product/source behavior was changed.
5. Verify any timeout/readiness boundary is local, bounded and semantically tied to the real transition it proves.
6. Return one stable exact #412 head containing all three corrections.

**Do not run CI, tests, build or browser acceptance. Mira owns the next independent source review and execution gate.**

## Author correction handoff — Лена → Мира

- Draft #412 stable exact `33182e33f827035d183484c9661b68d3192dd33d`; accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`. Increment from `626c00b2021e2c35bf98bb6f84ed636992443fe0`: 3 commits, two test files, +50 −13.
- X01-R2: the existing test loader captures each version and holds only its v8 response on a controlled promise. The actual 409 alert, one original stale write and the in-progress refresh of v7 are observed before releasing that response; a separate terminal wait checks detached v7 form, exact v8 controls, idle/no error, exactly [7,8] reads, and no replay. The gate is released in finally. Three sequential 10s waits have a local 40s enclosing budget. No sleep or fabricated action/DOM result beyond the pre-existing test fixture.
- F41: both priority transitions wait for the exact enabled current CAS form and then the actual v2/v3 loader plus visible, enabled replacement form and selected override. Four waits now allow 10s instead of 1s; enclosing Complaint scenario budget 100s accounts for the added 36s allowance. Full downstream complaint history/appeal and priority assertions unchanged.
- F42: the similar-results -> publish boundary checks navigation/revalidation idle, no route errors, actual current visible form with aria-busy=false, exact result link, retained title/body/tags, and the real enabled createHelpQuestion submit control. Combined 10s wait replaces previous 10s results + default 1s submit wait, no increased enclosing Help budget. Publication/selected-answer/solved/read-back assertions unchanged.
- Source self-check: complete corrected SET-02, both P3 flows through terminal effects and all 3 patches reviewed against the original registration 409 effect/keyed form, Complaint action/keyed fetcher form and Help navigation/MarkdownEditor/submit contracts. Only these two tests changed; no product code, global configuration, sleeps or retries. Main PROJECT/PROJECT_STATE unchanged from full read in prior correction.
- **Execution unverified:** no test/CI/build/browser run by Lena. The controlled conflict/refresh sequence and committed readiness require independent runtime verification. Next: Mira, complete corrected-head source/blast-radius review and applicable CI. P3 HOLD; Lena STOP; P4/P5/Stage 6 not started.


## Coordinator corrected-head review — Мира

- Stable reviewed #412 exact: `33182e33f827035d183484c9661b68d3192dd33d`; accepted P2 base unchanged.
- Predecessor→corrected increment: exactly **3 commits, 2 test files, +50 −13**.
- Reviewed all three commit patches, complete corrected SET-02 scenario, complete affected Complaint priority flow, complete Help similar→publication flow, their shared local helpers and unchanged product route/view contracts.
- X01-R2 preserves the real action and explicit product revalidation, but no longer requires transient alert and terminal refreshed DOM in one snapshot. It still proves initial v7 values, one stale v7 write with both flags, real conflict UI, reads `[7,8]`, stale-form detachment, terminal v8 Google OFF/email ON/save enabled and no replay.
- F41 preserves both actual priority mutations, exact v2/v3 loader facts, keyed form replacement, CAS expectedVersion, selected override and enabled terminal submit. Only local bounded readiness budgets and the enclosing scenario budget changed.
- F42 reacquires the current Help form after the similar-question action and proves terminal route/form/editor readiness plus the real enabled `createHelpQuestion` button before clicking it. Publication, selected-answer, solved-state and read-back assertions remain intact.
- Existing real SET-02 Chromium and Complaint browser acceptance are consistent with the corrected phase boundaries. No product defect was established.
- No product code, schema, dependency, public contract, global timeout/config, arbitrary sleep/retry or assertion weakening was introduced.
- Prior same-class scan remains valid outside the local corrections because no shared helper or unrelated interaction flow changed.
- **Coordinator source/blast-radius review: PASS. Execution unverified.**
- No CI, tests, build or browser acceptance was run in this review subtask. Next allowed action is Mira coordinator CI on this exact head; browser/connected acceptance follows only after the CI gate.


## Coordinator execution result — HOLD / P3-F43…P3-F45

- Coordinator CI `46971568179` tested stable exact `33182e33f827035d183484c9661b68d3192dd33d`.
- Database job: SUCCESS. Checks: all pre-Test guards/static/P0/P1 proofs SUCCESS, then Test FAILURE.
- Test totals: **295/296 files and 3833/3834 tests PASS**; exactly one observed failure.
- The assigned sixth-correction items themselves are execution-confirmed:
  - SET-02 suite 9/9 PASS (X01-R2 closed);
  - Complaint priority corrections passed far enough for the scenario to continue (F41 closed);
  - Help similar→publish scenario PASS in 2.680s (F42 closed).
- Observed failure is later in the same Complaint scenario: after the real note submit, the default 1s terminal wait still sees review version 3 / notes total 0 instead of version 4 / total 1.
- Product/P2 complaint state is unchanged. Preview `addNote` appends the note and increments the Case version; `ComplaintReviewView` posts through a real fetcher and relies on route revalidation for the new loader projection. The predecessor CI ran this complete scenario successfully in 13.935s. No product defect is established.

Complete same-class scan of the remainder of this scenario establishes:
1. **P3-F43** — note mutation → updated review + committed stale Decision form still uses default 1s convergence boundaries.
2. **P3-F44** — Decision mutation → resolved version 5 still uses a default 1s post-fetcher/revalidation boundary.
3. **P3-F45** — Appeal resolve mutation → resolved appeal state still uses a default 1s post-fetcher/revalidation boundary.

The current run stops at F43, so F44/F45 were not runtime-executed in this run; they are source-confirmed current harness defects of the same already-proven mechanism and must not be deferred to later CI runs.

Not promoted:
- priority current/replacement form boundaries are now bounded;
- participant Appeal submit is already bounded at 10s;
- context fetcher GET, notification redirect and local Accept-changes state are different mechanisms without current evidence of failure;
- separate Owner priority-settings scenario passed this CI.

All acceptance workflows awakened by the CI label event skipped; no `run:acceptance` was issued. Downstream checks-job builds/parity were skipped after Test.

**P3 remains HOLD. No CI rerun or browser/connected acceptance before one consolidated correction closes F43–F45 and a renewed coordinator source/blast-radius review passes.**
