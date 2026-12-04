# R3 correction — coordinator source/blast review

Implementation PR #373 exact:
`91cf4b0387b03549e346e2d745614a3e1cbf32d5`

Parent:
`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

## Result

**SOURCE / BLAST-RADIUS PASS.**

Mira reviewed the complete single correction commit for R3-F01–R3-F04 against current main, AGENTS.md, PROJECT.md, PROJECT_STATE.md, TASK.md, PLAN.md, the R3 triage, affected generic preview boundaries and direct fixture consumers.

No new confirmed current-task defect was found in the corrected source. R3-F05 remains excluded.

## Finding closure

1. **R3-F01 — source closure confirmed.**
   Shared `browserAddress.replace()` now has a generic address-change signal. Controller publication reads the canonical Pages codec URL rather than stale Data Router hash state. The callback is separate from native hash listeners, so proof scrubbing does not become a product hash event. Normal router/history/hash paths remain on the existing adapter.

2. **R3-F02 — source closure confirmed.**
   Document synchronization now returns before initial Data Router initialization. LoaderData/error-aware meta is therefore evaluated only after an initialized snapshot exists. Existing progressive meta/error-boundary logic is unchanged.

3. **R3-F03 — source closure confirmed.**
   Screen/resource classification is centralized in `route-kind.ts`. Original Vite route modules with non-null default exports—including React exotic component objects—remain screens; only modules without a component and with loader/action become resources. Screen adapter and resource transport configure/reset use the same rule. No route-specific table was added.

4. **R3-F04 — source closure confirmed.**
   The shipped raw baseline now contains 27 users, yielding a real 25 + 2 Admin Users cursor flow through the existing shared reader/UI. Added users receive ordinary User role assignments and do not become selectable controller actors. Direct count-sensitive Owner monitoring and authorization-management expectations were updated. A broader scan of P2/P3 baseline consumers found no remaining exact six-user assumption that requires correction.

## Blast radius

Correction commit: 17 modified + 1 added file, no removals.

Product source/schema/dependencies/PLAN are unchanged. Runtime changes are limited to:
- generic Pages address/controller synchronization;
- initial document-meta synchronization guard;
- generic route-kind classification;
- synthetic preview baseline expansion for pagination.

No future-only R3-F05 compatibility work was introduced.

## Execution status

Lena completed source self-check but could not execute local typecheck/lint/tests/build/browser checks in her environment. Mira's source/blast review does **not** convert those unexecuted checks into PASS.

Fresh coordinator CI + acceptance on this exact head are still required before coordinator PASS. Old parent-head execution evidence does not apply.
