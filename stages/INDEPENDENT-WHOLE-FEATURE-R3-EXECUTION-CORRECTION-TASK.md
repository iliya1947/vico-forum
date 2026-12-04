# R3 execution-gate correction — R3-G01 + R3-G02

Implementation PR #373 current exact:
`91cf4b0387b03549e346e2d745614a3e1cbf32d5`

Coordinator execution evidence:
- `stages/INDEPENDENT-WHOLE-FEATURE-R3-EXECUTION-GATE.md`

## Required result

Diagnose and close **both** current execution-gate blockers R3-G01 and R3-G02 as one package.

Do not hand back after the first fix.

## Scope

1. **R3-G01** — repeated full-suite failure in the real Settings registration interaction:
   `P3 canonical Auth and mail interactions > honors both closed signup flags on real screens without disabling existing sign-in`.

2. **R3-G02** — full-suite failure in Owner global History clear-filter navigation:
   `P3 real Owner interactions > navigates the original Overview, all twelve Monitoring areas, adjacent History and canonical contextual links`.

First establish the root cause of each failure against the last clean comparable parent and the current corrected exact head. Then apply the smallest technically correct fix that closes both blockers and their direct blast radius.

Do not treat either failure as future-only work. Do not hide failures by weakening assertions, adding retries/delays, or bypassing the real shared UI/route/action paths unless evidence establishes that the test itself is wrong.

If diagnosis shows that fixing either blocker requires a material PLAN/architecture change, stop before that change and return the concrete conflict/evidence to Mira.

## Done criteria

Return one stable #373 exact head where:
- both R3-G01 and R3-G02 have an established cause and are corrected;
- targeted regression coverage demonstrates each repaired path;
- author self-check covers the direct blast radius and the unified correction package;
- no unrelated product/schema/dependency/public-contract changes are introduced.

Do not launch coordinator CI/acceptance labels. Mira repeats whole corrected-head source/blast review before any fresh execution gate.
