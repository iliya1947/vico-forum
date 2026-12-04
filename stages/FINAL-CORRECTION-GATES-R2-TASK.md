# FC-GATE-F03 — correction task for Lena

Implementation PR #373 source exact:

`fbea5ba11317b64b62a7316f42cb12161a7a82eb`

Full gate evidence:
`stages/FINAL-CORRECTION-GATES-COORDINATOR-R2.md`.

## Result required

Close **FC-GATE-F03** without changing the already accepted preview runtime semantics.

Current fresh primary evidence on the source head:
- acceptance **22/22 SUCCESS**;
- canonical UI preview browser PASS;
- CI database PASS;
- lint PASS;
- CI checks FAIL at `pnpm typecheck`.

The failure is reproducible in two fresh CI runs.

## Defect

File:
`app/ui-preview/p0/action-bridge.ts`.

After `wrangler types`, TypeScript reports `TS2345` at both server delegate call sites (current lines 105 and 143):

- action path: `delegate(id, serverArgs)`;
- loader path: `delegate(id, serverArgs)`.

The bridge constructs normalized/cloned Fetch requests under the Cloudflare ambient Request typing, while `PreviewServerDelegate` requires React Router's public `ActionFunctionArgs` contract. The resulting Request generic specializations are not assignable.

This is a current-task type-contract defect in the preview adapter boundary, not a runtime failure observed by browser acceptance.

## Done criteria

1. Both action and loader server-delegate paths are type-compatible with the current React Router public loader/action args contract after current `wrangler types`.
2. Preserve existing runtime behavior already reviewed and accepted:
   - normalized request URL and Framework `url`;
   - `pattern`, `params`, `context`;
   - request body, headers, signal and Origin behavior;
   - abort semantics;
   - clientAction→serverAction and clientLoader→serverLoader delegation;
   - Framework-visible payload/error/redirect/status behavior.
3. Do not solve the mismatch by a broad unsafe cast that merely suppresses the compiler while discarding the public contract.
4. Keep action and loader delegation aligned; do not patch only one call site.
5. No PLAN/product/schema/dependency/scope expansion.
6. Author self-check must cover the changed boundary. At minimum:
   - full local `pnpm typecheck` after its normal Wrangler type generation;
   - relevant action-bridge/adapter tests needed to verify no behavior regression.
7. Do **not** launch GitHub `run:ci` or `run:acceptance`; those remain Mira gates.
8. Return one new stable exact #373 head plus concise source/self-check evidence in the service PR.

If a correct fix requires changing the technical plan or introducing a compensating layer rather than correcting the type boundary, STOP and return the issue to Mira for technical escalation.

## After handoff

Mira repeats source/blast-radius review on the new exact head, then reruns the **full** fresh CI + acceptance set. The previous CI stopped at typecheck, so later CI checks are not inherited as PASS.
