# P3-FIFTH-CORRECTION.md — residual SET-02 execution blocker

## Scope

- Implementation PR: #412.
- Exact head that exposed the blocker: `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`.
- Accepted P2 base remains `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator CI run: `46959024876`.
- This is a residual of external blocker **P3-X01**, not a new product defect. Canonical residual ID: **P3-X01-R1**.

## Established facts

1. Coordinator source review of the fourth corrected head completed before CI with no open source findings.
2. CI `46959024876`:
   - `database` job — SUCCESS.
   - `checks` job — FAILURE only at `Test`.
   - 295/296 test files passed; 3833/3834 tests passed.
   - sole failure: `app/settings/shell.test.tsx > SET-02 stale Owner registration policy UI > refreshes current version and toggles after a 409 without silently replaying the write`.
   - failure is Vitest's enclosing test timeout: `Test timed out in 5000ms`; observed test duration 5020ms.
   - before Test: migration guards, lint, typecheck, P0 smoke and P1 proof all passed.
   - after Test: checks-job production Build, UI-preview Build, `db:check` and Drizzle parity were skipped.
   - the separate database job passed migrations/schema/privilege probes, production Worker build and its local smokes.
3. The fourth correction changed SET-02 to use two local `waitFor(..., { timeout: 10_000 })` boundaries but left the enclosing `it(...)` on Vitest's default timeout.
4. The current project uses Vitest 5.0.0. Vitest documents a default per-test timeout of 5000ms and supports a local timeout on the individual test. The CI error reports the same 5000ms limit.
5. The previous exact `d949644d32b0fce119f76262778899d577d15f03` same-head rerun completed the whole `app/settings/shell.test.tsx` file successfully in 1394ms, while another run of that same product code had already exposed SET-02 timing sensitivity.
6. Full fourth-correction timeout-budget rescan found no equivalent blocker in `app/ui-preview/p3/forum-interactions.test.tsx`: all fourth-correction 10s waits used by tests are enclosed by explicit 30–120s test budgets. The mismatch is isolated to SET-02.
7. Product `app/routes/settings-forum.tsx` is unchanged by the fourth correction and still implements one conflict-triggered revalidation. Current evidence does not establish a product defect.

## Finding

### P3-X01-R1 — SET-02 inner wait budget exceeds enclosing Vitest test budget

The corrected SET-02 test allows the two required convergence checks up to 10 seconds each, but the enclosing test is still terminated by Vitest after 5 seconds. Under full-suite load the test was killed at 5020ms before its bounded convergence contract could complete or report an assertion failure.

This means P3-X01 is not closed. The fourth correction strengthened the semantic assertions but did not make the test's own execution budget internally consistent.

## Required result

Correct P3-X01-R1 in `app/settings/shell.test.tsx` only unless new evidence establishes a broader necessity.

The corrected test must still prove all of the existing X01 semantics:

1. initial version 7 form and both initial checkbox values;
2. exactly one stale write carrying expectedVersion 7 and the original checked values;
3. actual conflict presentation;
4. exactly one refresh to the current version/state `reads === [7, 8]`;
5. the stale form is detached;
6. refreshed version 8 has Google disabled, email enabled and Save enabled;
7. no silent replay of the rejected write.

The enclosing test budget must be locally compatible with the bounded waits it contains. Do not change global `testTimeout`, add sleeps, retries, assertion weakening, fake success, or product behavior merely to accommodate CI load.

Before handoff:
- re-read the complete SET-02 test after the change;
- verify the timeout hierarchy is internally consistent;
- verify no semantic assertion above was removed or weakened;
- verify the corrective diff is limited to the established blocker unless a broader change is independently justified;
- return one new stable exact #412 head.

**Do not run CI or browser acceptance. Do not start P4/P5.** Mira owns the next source review and execution gate.

## Author correction handoff — Лена → Мира

- Draft #412 exact `626c00b2021e2c35bf98bb6f84ed636992443fe0`, accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`.
- Corrective increment from `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`: one commit, one test file, +1 −1. SET-02 enclosing timeout is now 30s for two sequential 10s waits and remaining setup/interaction/cleanup. Vitest's documented individual test timeout API matches the existing project convention. Global configuration is untouched.
- Read the complete corrected SET-02 test and compared the complete file against the predecessor: reversing the single timeout line gives identical content. All seven X01 semantic criteria, actual conflict/revalidation checks and finally cleanup are preserved. Source verification complete; no product change, sleep or retry.
- Execution unverified. Lena did not run CI, tests, build or browser. **Next: Mira**, independent corrective-diff/blast-radius review and applicable execution gate. P3 HOLD; P4/P5/Stage 6 not started. Lena STOP.


## Coordinator corrected-head source review — PASS

- Reviewed exact #412 head: `626c00b2021e2c35bf98bb6f84ed636992443fe0`; accepted P2 base unchanged.
- Complete predecessor→corrected increment: one commit, one file (`app/settings/shell.test.tsx`), +1 −1.
- Only implementation change: enclosing SET-02 `it(...)` now has local `30_000` timeout. The two existing `waitFor(... timeout: 10_000)` bounds remain unchanged.
- All seven P3-X01 semantic criteria remain present and unchanged: initial v7 state, exactly one stale v7 write with both original checked values, real conflict presentation, exact reads `[7,8]`, detached stale form, exact v8 checkbox/save state, no write replay.
- Timeout hierarchy is internally coherent: 30s encloses two sequential bounded 10s waits plus setup/user interaction/cleanup. This is local to the one affected test; global Vitest configuration is untouched.
- No product code, retries, sleeps, fake success, assertion weakening, or unrelated change.
- Previous same-class scan remains applicable because no other test file changed; no additional timeout-budget mismatch is known.
- **Coordinator source result: PASS.** Next gate is Mira CI on this exact head. Execution is still unverified; P3 remains HOLD.


## Coordinator execution on fifth corrected head — HOLD

- Exact #412 head: `626c00b2021e2c35bf98bb6f84ed636992443fe0`; CI `46964039137`.
- Database job: **SUCCESS**.
- Checks job reached Test after migration guards, lint, typecheck and P0/P1 browser/import proofs all passed.
- Test: **294/296 files PASS; 3831/3834 tests PASS; exactly 3 failures**. Checks-job Build, UI-preview Build, db metadata and Drizzle parity were skipped after Test failure.
- The local 30s timeout fixed **P3-X01-R1** as specified: SET-02 no longer dies at 5s. It ran 10.396s and exposed the deeper residual below.

### P3-X01-R2 — SET-02 collapses two real phases into one assertion snapshot

The second SET-02 wait requires the actual 409 conflict alert and the terminal post-revalidation v8 form/state simultaneously. The product contract is sequential: the action exposes conflict, then the explicit conflict effect revalidates current registration state. Existing built-Worker/Chromium SET-02 acceptance checks the alert first and the refreshed version/state afterwards. Under the full suite the harness observed neither combination before its 10s boundary and failed on missing role=alert.

Classification: required current-stage CI blocker in the test harness; current evidence does not justify changing Settings product behavior.

### P3-F41 — Complaint priority convergence still relies on default 1s wait

The P3 Complaint interaction submits the real priority fetcher form, then a default Testing Library `waitFor` must observe controller version/override, detached old form and current replacement form. Current CI stayed at version 1/null when expecting version 2/priority 3. The unchanged same test passed the predecessor run in 13.935s; connected Complaint acceptance also verifies the real product path.

Classification: current P3 harness timing defect; no product defect established.

### P3-F42 — Help similar-results → create transition lacks terminal readiness boundary

The P3 Help flow submits real similar-question action, waits for results, then immediately uses shared `pressSubmit` whose enabled check has the default 1s budget. Successful similar action can expose its actionData/results while route revalidation is still busy, and product correctly keeps `createHelpQuestion` disabled during that state. Current CI failed on the still-disabled button; the unchanged test passed predecessor CI in 4.701s.

Classification: current P3 harness timing defect; no product defect established.

### Completed scan

- All three CI failures were diagnosed before any new handoff.
- The consecutive Help action→second-submit pattern is unique in the interaction file.
- Other default waits were reviewed at the class level but are not findings without observed or source-proven failure.
- No additional confirmed current-stage blocker was found from these classes.
- No acceptance job ran from this `run:ci` event.
- **P3 remains HOLD. No CI rerun.** A consolidated correction package is intentionally deferred to the next subtask.
