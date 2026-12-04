# WORKFLOW.md — FC-GATE-F03 technical escalation

## Active: Лёва — correction + author verification

Implementation #373 current exact:
`15b21a8c808cfadea842b994e43baddf332e6e42`

Leva's verification-only run reproduced FC-GATE-F03 under the pinned toolchain:
- normal Wrangler generation PASS;
- full `pnpm typecheck` FAIL;
- `app/ui-preview/p0/action-bridge.ts(52,3)` TS2322;
- targeted tests not run after required typecheck FAIL;
- no source changes during verification.

The Lena candidate only moved the mismatch from both delegate call sites into `cloneRequest` return typing; it did not close the defect.

Because Lena cannot perform the required execution self-check and her first candidate failed, this is now a technical escalation under AGENTS.md.

**Leva is active as correction implementer**:
`stages/FINAL-CORRECTION-GATES-R4-TASK.md`.

Scope is FC-GATE-F03 only. No PLAN revision is established. Keep correction local unless evidence proves a wider change is necessary.

Leva must:
- correct the real Workerd/React Router request/delegate type boundary;
- run full `pnpm typecheck`;
- run targeted action-bridge + route-adapter tests;
- review direct blast radius;
- return one stable exact head and evidence;
- not launch GitHub `run:ci` / `run:acceptance`.

Lena remains STOP.

After Leva handoff:
Mira source/blast-radius review → full fresh coordinator CI/acceptance → only complete PASS permits independent whole-feature review Mark → owner merge → P6.

#373 remains open/draft. Service #369 never merges.
