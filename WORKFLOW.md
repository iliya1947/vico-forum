# WORKFLOW.md — R5 unified correction active

Implementation #373 current stable exact:
**`5ff6fb3b5307d14dd1f30703a900c57e557fa507`**

Fresh corrected-head gates on this exact:
- acceptance: **22/22 SUCCESS**;
- canonical UI preview browser #17: **SUCCESS**;
- CI database: **SUCCESS**;
- CI lint/typecheck/P0/P1 proofs: **PASS**;
- full unit suite: **3850/3852 PASS**, two current-task test/harness findings.

Evidence:
`stages/FINAL-CORRECTION-GATES-R4-COORDINATOR-R2.md`.

## Active: Лёва — one unified correction package

Task:
`stages/FINAL-CORRECTION-GATES-R5-TASK.md`.

Findings:
- **FC-GATE-F04** — same-route ErrorBoundary loaderData expectation contradicts React Router 8.3.1 action-error semantics.
- **FC-GATE-F05** — resource-only dispatcher is incorrectly expected to execute the topic clientAction redirect.

Both were rechecked against the current #369 PLAN and are current-task test/harness defects, not future-only work.

Correction boundary:
- fix current test/harness contract only;
- no runtime/product/PLAN/schema/dependency expansion unless concrete evidence proves a local correction impossible;
- if such evidence appears, STOP and return to Mira instead of adding compensating layers.

Author verification must include the directly affected tests and the full repository unit suite. GitHub `run:ci` / `run:acceptance` remain Mira-only.

After Leva handoff:
Mira source/blast-radius review → full fresh coordinator CI + acceptance → only complete PASS permits neutral Mark independent whole-feature review → owner merge → P6.

Lena STOP. Mark not active. #373 remains open/draft. Service #369 never merges.
