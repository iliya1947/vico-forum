# WORKFLOW.md — independent R2 HOLD classified

Implementation #373 open/draft, reviewed stable exact:
**`837f8b15e998cf0306b95d9dd378929450a423c2`**

Mark completed the independent whole-feature P0–P5 review:
`stages/INDEPENDENT-WHOLE-FEATURE-R2.md`.

Mira completed independent verification/classification:
`stages/INDEPENDENT-WHOLE-FEATURE-R2-COORDINATOR.md`.

## Current result: HOLD

All four Mark findings are confirmed **current-task defects**:

- **R2-F01** — current redirect-only internal routes can escape the GitHub Pages project base and 404.
- **R2-F02** — overlapping browser POP events can discard the latest Back/Forward choice.
- **R2-F03** — middleware-short-circuit HTTP error Response is classified as loader data on the direct server path.
- **R2-F04** — preview document meta adapter omits React Router 8.3.1 `MetaMatch.meta` semantics.

Classification:
- current-task blockers: **4**;
- external current-Stage blockers: **0**;
- future-only blockers: **0**.

R2-F02/F03/F04 were reproduced with isolated generic-contract cases, but they are not future-only: each violates an explicit current PLAN contract for history, middleware response semantics or Framework meta adaptation.

## Next separate step

Mira prepares **one unified correction package R2-F01–R2-F04**. Do not hand findings out individually.

Correction must stay within the accepted P0–P5 architecture. If a PLAN change proves necessary, stop and escalate the technical conflict rather than adding compensating layers.

After correction:
author self-check → Mira full corrected-head source/blast review → fresh coordinator CI + acceptance → independent whole-feature review on the new stable exact head.

Mark STOP. No CI/acceptance rerun, merge/deploy/P6 now. Service #369 never merges.
