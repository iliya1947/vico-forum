# Лёва — R2 unified correction ACTIVE

Implementation #373 correction base:
`837f8b15e998cf0306b95d9dd378929450a423c2`

Assignment:
`../stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md`.

Fix all four confirmed current-task blockers in one package:

- R2-F01 — Pages-safe handling of current internal redirect-only navigation routes;
- R2-F02 — overlapping browser POP/history race;
- R2-F03 — middleware short-circuit HTTP error classification parity;
- R2-F04 — React Router 8.3.1 MetaFunction matches/meta semantics.

Do not hand back findings/fixes piecemeal. Complete all four and their direct blast radius first.

Stay within the accepted P0–P5 PLAN. If the correction genuinely requires a PLAN/architecture change, STOP before implementing that change and return the concrete conflict/evidence to Mira.

Before handoff provide:
- targeted regressions for all four;
- full repository unit suite;
- normal full typecheck and applicable lint;
- production + UI preview builds;
- applicable local preview/browser acceptance;
- direct diff/blast review;
- exact final #373 head and exact commands/results.

Do not launch GitHub CI/acceptance labels.

After stable author handoff: STOP for Mira corrected-head review.
