# WORKFLOW.md — R3 execution-gate correction ready

Implementation #373 open/draft, current exact:
**`91cf4b0387b03549e346e2d745614a3e1cbf32d5`**

Coordinator source/blast review of R3-F01–R3-F04: **PASS**.

Fresh acceptance: **PASS/no fresh failure**.

Fresh CI: **HOLD** at full unit suite:
- R3-G01 — repeated registration settings interaction failure;
- R3-G02 — Owner History clear-filter navigation failure.

Canonical evidence:
- `stages/INDEPENDENT-WHOLE-FEATURE-R3-EXECUTION-GATE.md`.

## Next assignment

**Lena — READY, pending developer activation.**

Unified task:
- `stages/INDEPENDENT-WHOLE-FEATURE-R3-EXECUTION-CORRECTION-TASK.md`

Lena must diagnose both causes first, then close R3-G01 and R3-G02 together. No partial handoff and no coordinator CI/acceptance labels.

Mark STOP. Leva STOP. Ada STOP. Mira waits for the complete Lena author handoff after developer activation.

No independent review, merge, deploy or P6 yet. Service #369 never merges.
