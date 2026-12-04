# R3 correction — fresh coordinator execution gate

Implementation PR #373 exact:
`91cf4b0387b03549e346e2d745614a3e1cbf32d5`

Parent:
`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

## Gate result

**HOLD.**

Fresh acceptance workflows completed without a fresh failure, including the canonical **UI preview browser acceptance — SUCCESS**.

Fresh CI:
- `database` — **SUCCESS**;
- `checks` — **FAILURE** at full `pnpm test`;
- lint, typecheck, P0 import/build/Chromium proof and P1 import/build/Chromium proof all passed before the failing test step;
- later build/artifact/schema steps were skipped because the test step failed.

Full unit result:
- **299 files passed / 1 failed**;
- **3875 tests passed / 2 failed**.

## Current-task blockers

Both failures are in `app/ui-preview/p3/forum-interactions.test.tsx`.

1. **R3-G01 — registration settings interaction is not stable on the corrected exact head.**

   Test:
   `P3 canonical Auth and mail interactions > honors both closed signup flags on real screens without disabling existing sign-in`

   Expected both registration flags to become `false` after submitting the real Settings form; loader data remained `true/true`.

   This same test already failed in the earlier CI run on this exact corrected head (`47374656065`), while the parent exact head had a clean CI success (`47314752749`).

   Classification: **current-task blocker**. It is reproduced on the corrected head and blocks the required full CI gate. It is not future-only work.

2. **R3-G02 — Owner global History clear-filter navigation is unstable in the fresh full-suite run.**

   Test:
   `P3 real Owner interactions > navigates the original Overview, all twelve Monitoring areas, adjacent History and canonical contextual links`

   After clicking the real clear-filter link, router search remained
   `?area=forum&monitor=forum.content` instead of becoming empty.

   This failure did not appear in the earlier corrected-head CI run, so source cause is not yet established.

   Classification: **current-task gate blocker pending correction/diagnosis**, not future-only work. It prevents a clean required CI run.

## Causal boundary

The coordinator source/blast review of R3-F01–R3-F04 remains valid; no source defect was found there.

However, parent head `3f3d739…` had a clean CI success, while the corrected head has now produced two non-clean full-suite runs, one with the same registration failure repeated. Therefore a blind rerun is not accepted as closure.

No merge, independent review, deploy or P6 while these gate blockers remain open.
