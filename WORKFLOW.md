# WORKFLOW.md — R3 execution correction candidate / verification HOLD

Implementation #373 open/draft, current exact:
**`806f5454206055158ac0d3aed9d9b00121d22223`**
Parent: `91cf4b0387b03549e346e2d745614a3e1cbf32d5`.

Lena supplied both R3-G01/G02 test synchronization corrections together: [diagnosis, correction and limits](stages/INDEPENDENT-WHOLE-FEATURE-R3-EXECUTION-CORRECTION.md).

**Mira — resolve verification blocker.** Source gaps corrected, but the actual reported failures have not been reproduced and the mandatory causal/targeted execution verification remains incomplete. Lena has no project execution environment. Arrange the required verification with an authorized agent/environment and resolve residual defects before accepting closure. No new coordinator gates launched by Lena.

After confirmed correction/author verification: full corrected-head review → full fresh CI/acceptance → neutral independent whole-feature review → owner merge → P6 → docs.

Lena STOP. #373 HOLD. Service #369 never merges.
