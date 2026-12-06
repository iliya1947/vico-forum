# WORKFLOW.md — Mira whole-feature source review R0–R18 complete / HOLD

Implementation PR #373 is open/draft at stable exact head:

`9206ffe586479c1149f4409e4222490507a78136`

Current main last checked:

`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

Merge base:

`34ba66a583c1920dec2483a3ac1f2a5cc62575e0`

Service PR #369 never merges.

## Current state

The new coordinator whole-feature **source review R0–R18 is complete** on the exact implementation head above.

Previous B1–B13 material is historical only. It is not evidence or verdict authority for this review.

Block results:

- R0 COMPLETE
- R1 COMPLETE
- R2 COMPLETE
- R3 PASS
- R4 HOLD — R4-F01
- R5 HOLD — R5-F01, R5-F02
- R6 HOLD — R6-F01
- R7 PASS
- R8 PASS
- R9 HOLD — R9-F01
- R10 HOLD — R10-F01
- R11 HOLD — R11-F01
- R12 HOLD — R12-F01
- R13 HOLD — R13-F01
- R14 PASS
- R15 PASS
- R16 PASS
- R17 PASS
- R18 HOLD

**Coordinator source verdict: HOLD on exactly 9 current-task findings.**

## Current finding set

1. **R4-F01** — native/user-authored same-origin screen URLs can bypass the Pages address boundary.
2. **R5-F01** — file-shaped virtual application paths can be classified as native assets and escape generated application/not-found handling to Pages.
3. **R5-F02** — full-P1 fetch abort ownership ends when the Response resolves, before current response-body consumers finish.
4. **R6-F01** — preview-owned `vico-preview-scroll-positions` sessionStorage survives Reset/dispose.
5. **R9-F01** — shipped Auth/Settings negative-state profile is incomplete.
6. **R10-F01** — shipped Forum negative-state fault profile is incomplete.
7. **R11-F01** — final-consumer Object URL lifetime is incomplete for published attachment presentation and successful protected one-shot downloads.
8. **R12-F01** — shipped protected-administration negative-state profile is incomplete.
9. **R13-F01** — Owner Overview Refresh lacks valid observable proof and can false-pass on an already-idle router.

R18 found no tenth defect. Its final cross-block audit confirmed:

- all **295/295** changed files have a substantive review block;
- requirement without owner/evidence = 0;
- shared seam without reverse-consumer review = 0;
- unclassified interactive source sites = 0;
- visible-control proof gap = R13-F01 only;
- every finding has a same-class census;
- every finding has current-Stage/future-scope classification;
- unrelated current UI/UX Stage defects confirmed by this review = 0.

All nine findings are classified as **current #373 task defects**.

Stage-6 external infrastructure/provider/Owner binding, P6 deployed Pages smoke and broader final real-runtime UI/UX product acceptance remain future/separate gates and are not correction-package defects.

## Canonical evidence

- `stages/WHOLE-FEATURE-FULL-REVIEW-R0.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R1.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R2.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R3.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R4.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R5.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R6.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R7.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R8.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R9.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R10.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R11.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R12.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R13.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R14.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R15.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R16.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R17.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R18.md`

Canonical unified correction package:

`stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`

It contains all nine findings with symptom, required behavior, proven same-class scope, correction criteria, required regression evidence and explicit future-scope exclusions.

## Current gate

**Lena READY — unified correction of all 9 current-task findings in PR #373 from exact `9206ffe586479c1149f4409e4222490507a78136`.**

Canonical assignment:
`stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`

Required delivery:

1. correct **R4-F01, R5-F01, R5-F02, R6-F01, R9-F01, R10-F01, R11-F01, R12-F01 and R13-F01 as one package**;
2. preserve the package's same-class scope and explicit future-scope exclusions;
3. add/update regression evidence capable of rejecting the reviewed faulty head for every finding;
4. complete the full author self-check for the whole package, not one finding at a time;
5. return one stable exact #373 head and one complete handoff to Mira.

No intermediate defect-by-defect handoff is accepted. If a real technical blocker or required plan redesign appears, Lena records the blocker and returns HOLD rather than silently narrowing the package.

Do **not** run coordinator CI, Chromium/browser acceptance, independent review, merge, deploy or P6 during implementation/self-check. Those remain later gates owned by Mira.

After Lena's complete handoff:

1. Lena STOP;
2. Mira performs corrected-head diff/blast-radius/source review under current AGENTS.md;
3. coordinator SOURCE PASS is required before an independent whole-feature reviewer is assigned;
4. independent PASS on the same exact head is required before Mira launches applicable CI/browser/connected acceptance;
5. only fresh gate PASS can lead to owner merge decision;
6. P6 Pages smoke and docs closeout remain post-merge.

**Lena READY. Leva STOP. Ada STOP. Mark STOP.**
