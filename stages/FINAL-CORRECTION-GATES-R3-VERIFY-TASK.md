# FC-GATE-F03 — execution verification task for Leva

Implementation PR #373 exact:

`15b21a8c808cfadea842b994e43baddf332e6e42`

Parent:
`fbea5ba11317b64b62a7316f42cb12161a7a82eb`.

Purpose: resolve the **verification blocker only**. Do not implement or alter the candidate unless a separate correction assignment is issued.

Context:
- Lena made a one-file, type-only candidate correction for FC-GATE-F03.
- Candidate evidence: `stages/FINAL-CORRECTION-GATES-R3.md`.
- Her available environment had no repo checkout/pnpm/dependencies and no registry DNS, so mandatory execution self-check could not run.
- Mira independently confirmed the diff is exactly one file and the implementation delta is only the `cloneRequest` parameter/return type annotation plus comment; runtime body is unchanged.
- Mira's own container also cannot resolve GitHub, so this execution verification cannot be completed there.
- This is **not** coordinator CI and must not use `run:ci` or `run:acceptance`.

## Required verification

On exact #373 head `15b21a8c808cfadea842b994e43baddf332e6e42` in a real repo/terminal environment:

1. Verify the checkout exact SHA before execution.
2. Run the project's normal full `pnpm typecheck`, including its normal Wrangler type generation.
3. Run the relevant changed-boundary tests for the action/server bridge and route adapter. Choose the repository-native targeted test command(s) that actually exercise:
   - action clientAction→serverAction delegation;
   - loader clientLoader→serverLoader delegation;
   - normalized request/URL/pattern/params/context;
   - existing payload/error/redirect/status semantics where covered by those tests.
4. Do not weaken tests, alter dependencies, modify implementation, or expand scope during this verification task.
5. Do not launch GitHub CI/acceptance labels.
6. If any verification fails, report the exact command, failure, and affected file/line/test; do not fix it in this assignment.
7. If all required verification passes, record exact commands and results in #369 and return control to Mira.

This verification does not replace Mira's subsequent source/blast-radius review or full fresh coordinator gates.
