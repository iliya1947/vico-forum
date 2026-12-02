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
