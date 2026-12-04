# WORKFLOW.md — R3 unified correction handoff

Implementation #373 open/draft, corrected exact:
**`91cf4b0387b03549e346e2d745614a3e1cbf32d5`**
Parent: `3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`.

**Mira — ACTIVE.** Lena transferred the entire R3-F01–F04 source correction package; [author self-check, regressions and execution limits](stages/INDEPENDENT-WHOLE-FEATURE-R3-CORRECTION.md). R3-F05 remains excluded.

Source correction and applicable source inspection complete; local execution unavailable in Lena's environment. No new CI/acceptance or deployment. Mira arranges any outstanding applicable author verification, then performs full corrected-head source/blast-radius review before fresh coordinator gates. Old evidence belongs to the parent head. HOLD until the complete required review/verification route is satisfied.

After full coordinator PASS: neutral independent whole-feature review on stable exact head → owner merge → P6 → documentation closeout.

Lena STOP. Service #369 never merges.
