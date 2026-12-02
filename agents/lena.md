# Лена — UI progress preview

## P3 — fourth consolidated correction assignment

- Draft #412 exact to correct: `d949644d32b0fce119f76262778899d577d15f03`; accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`.
- Read `stages/P3-FOURTH-CORRECTION.md` for the complete assignment.
- Correct **P3-F22…P3-F33 plus P3-X01 together in one bounded pass**. Do not return after the first fixed scenario/shared cause.
- P3-F22…F28: seven direct synthetic actor transitions currently bypass the mounted auth/header/presence lifecycle.
- P3-F29…F31: three Help sequences use loader state before the corresponding current DOM control has committed.
- P3-F32: Owner Monitoring contextual navigation treats router state as sufficient page-render evidence.
- P3-F33: explicit long-post translation uses an insufficient convergence boundary; preserve the real queued/pending contract and do not reopen automatic-generation/product logic without new evidence.
- P3-X01: stabilize the independently flaky SET-02 409 test while preserving one rejected write, conflict presentation and refreshed version/state.
- Current evidence establishes harness/test defects, not new product defects. Do not weaken production auth/presence, Help, Owner or generation behavior to accommodate synthetic shortcuts.
- Before handoff, re-scan the complete interaction test for the two established classes, source-check the complete corrective diff/blast radius, and return one new stable exact #412 head.
- **Do not run CI or browser acceptance. Do not start P4/P5.** Next owner after your handoff is Mira.

## Handoff complete — STOP

- All 13 assigned corrections implemented in #412 exact `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`; complete source-check and scope in `stages/P3-FOURTH-CORRECTION.md`.
- Execution unverified. Next owner: Mira, independent corrected-head review and CI. Lena STOP until new assignment.
