# Лёва — FC-GATE-F03 technical escalation correction

## Active assignment

Implement and author-verify the narrow FC-GATE-F03 correction on #373 from exact:

`15b21a8c808cfadea842b994e43baddf332e6e42`

Task:
`../stages/FINAL-CORRECTION-GATES-R4-TASK.md`.

Verification evidence:
`../stages/FINAL-CORRECTION-GATES-R3-VERIFY-RESULT.md`.

Current confirmed failure:
`pnpm typecheck` → `app/ui-preview/p0/action-bridge.ts(52,3) TS2322` after normal Wrangler generation.

The previous return-type annotation did not resolve the Workerd/React Router Request generic mismatch.

Required:
- local correction at the actual type boundary;
- preserve accepted runtime semantics and both action/loader paths;
- full author `pnpm typecheck`;
- targeted `action-bridge.test.ts` + `route-adapter.test.ts`;
- direct blast-radius review;
- exact head + commands/results handoff.

Do not:
- launch GitHub coordinator CI/acceptance;
- broaden product/PLAN/schema/dependencies without concrete necessity;
- hide the mismatch with a broad unsafe cast;
- perform independent whole-feature review.

If local correction is not technically sound without architectural/PLAN change, STOP with evidence for Mira.
