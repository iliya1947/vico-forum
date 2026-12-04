# R3 execution correction — coordinator source/blast review

Implementation PR #373 exact:
`806f5454206055158ac0d3aed9d9b00121d22223`

Parent:
`91cf4b0387b03549e346e2d745614a3e1cbf32d5`

## Result

**SOURCE / BLAST-RADIUS PASS FOR THE TEST-SYNCHRONIZATION CANDIDATE. EXECUTION CAUSALITY REMAINS UNVERIFIED.**

Mira reviewed the complete single-commit delta, Lena's diagnosis, both original full-suite failures, the affected real route/forms, and the pinned React Router behavior.

The candidate changes only `app/ui-preview/p3/forum-interactions.test.tsx`:
- adds one bounded helper that observes a real router navigation and then requires the committed post-navigation state;
- strengthens R3-G01 around the real Settings registration form/action;
- strengthens R3-G02 around the real Owner History form/link navigation.

No production route, preview runtime, fixture, PLAN, dependency, schema or public contract is changed.

## Source findings

1. **R3-G01 candidate is source-coherent.**
   The old test could assert external `router.state` before the transition-backed RouterProvider had committed the replacement keyed form. The new assertions prove the actual form state before submission, actual FormData, successful actionData, version increment, keyed form replacement and committed disabled-registration UI.

2. **R3-G02 candidate is source-coherent.**
   The old test could read the old visible History form while router loader state had advanced. The new assertions require the keyed filter form to be replaced after apply and after clear, and verify the exact applied/cleared URL and controls.

3. The helper is narrowly used only by these corrected paths. It performs one real click, observes a non-idle router transition, requires a new location key and idle completion, then lets React `act` finish before DOM assertions. No retries, sleeps, mocked action result or alternate route path were introduced.

4. React Router v8 documents that RouterProvider state updates are transition-backed by default; therefore a gap between external router state and committed UI is a real synchronization concern in this test harness. This supports the correction design, but does not by itself prove that it caused the recorded CI failures.

## Remaining verification requirement

The original task required established cause and closure for both R3-G01 and R3-G02. Lena could not execute the candidate. Therefore:
- **do not claim either gate blocker closed yet**;
- the next required step is execution verification on exact `806f5454206055158ac0d3aed9d9b00121d22223`;
- because no separate targeted GitHub workflow exists for these two Vitest scenarios, the existing exact-head coordinator CI is the available authorized project execution path after this source/blast PASS;
- if the full test step still fails, inspect all failures and return one unified correction package; do not blind-rerun as closure.

No independent review, merge, deploy or P6 before clean fresh gates.
