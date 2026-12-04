# WORKFLOW.md — R2 unified correction active

Implementation #373 open/draft.

Correction base:
**`837f8b15e998cf0306b95d9dd378929450a423c2`**

## Active: Лёва — unified correction R2-F01–R2-F04

Assignment:
`stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md`.

Confirmed current-task blockers:
- R2-F01 — redirect-only internal application links can escape the GitHub Pages project base;
- R2-F02 — overlapping browser POP can discard the latest Back/Forward selection;
- R2-F03 — direct middleware HTTP error Response can become ordinary route data;
- R2-F04 — preview MetaFunction matches semantics are incomplete versus React Router 8.3.1.

All four must be completed as **one correction package**. No piecemeal handoff.

Scope stays inside the accepted P0–P5 architecture. If correction genuinely requires PLAN/architecture revision, Leva stops and returns the concrete technical conflict before implementing a workaround.

Required author handoff:
- one stable exact corrected #373 head;
- targeted regression evidence for all four;
- full repository unit suite;
- normal full typecheck/lint;
- production + UI preview builds;
- applicable local browser/preview checks;
- direct blast-radius review;
- exact commands/results.

No GitHub `run:ci` / `run:acceptance`: coordinator gates remain Mira-only.

After Leva handoff:
Mira full corrected-head source/blast review → fresh coordinator CI + acceptance → independent whole-feature review on the same stable exact head.

Mark STOP. Lena STOP. Mira waits for unified author handoff. No merge/deploy/P6. Service #369 never merges.
