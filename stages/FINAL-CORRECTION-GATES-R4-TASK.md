# FC-GATE-F03 — technical escalation correction for Leva

Implementation PR #373 current exact:

`15b21a8c808cfadea842b994e43baddf332e6e42`

Parent:
`fbea5ba11317b64b62a7316f42cb12161a7a82eb`.

Verification evidence:
`stages/FINAL-CORRECTION-GATES-R3-VERIFY-RESULT.md`.

## Why this is escalated

Lena's first narrow candidate did not pass mandatory execution verification, and Lena's environment cannot perform the required author execution self-check. Leva has a working exact-checkout project environment and reproduced the failure under the project-pinned toolchain. Per AGENTS.md this is now a technical escalation rather than another blind correction cycle.

No PLAN revision is currently established as necessary. Keep the correction local unless execution/source evidence proves otherwise.

## Confirmed defect

Normal full:

`pnpm typecheck`

executes:

`wrangler types && react-router typegen && tsc -b`

and fails after successful Wrangler generation with:

`app/ui-preview/p0/action-bridge.ts(52,3) TS2322`

The candidate declared:

`cloneRequest(request: ActionFunctionArgs["request"]): ActionFunctionArgs["request"]`

but the actual `request.clone()` expression is typed by generated Workerd globals as a Cloudflare-specialized Request that is not assignable to React Router's public request type.

The prior parent failure at both delegate call sites therefore moved into the helper return; it was not resolved.

The pinned Workerd version is `v1.20260908.1`; its Request typing uses Cloudflare generics for clone. Do not repeat the failed assumption that a return annotation alone preserves/rebinds the React Router specialization.

## Required result

Close FC-GATE-F03 at the actual request/delegate type boundary while preserving the already accepted runtime behavior.

Done criteria:

1. Full project `pnpm typecheck` passes after normal Wrangler generation on the new exact head.
2. Both action and loader delegation remain aligned and type-correct.
3. Preserve:
   - request URL/body/headers/signal;
   - Origin handling;
   - Framework `url`, `pattern`, `params`, `context`;
   - abort behavior;
   - clientAction→serverAction and clientLoader→serverLoader flow;
   - existing Framework-visible payload/error/redirect/status semantics.
4. Do not use a broad unsafe cast whose only purpose is to silence the generated Workerd/React Router mismatch without maintaining the actual boundary contract.
5. Do not alter dependencies, product behavior, schema, PLAN or unrelated preview architecture unless a concrete blocker proves that a local correction is impossible.
6. Run the repository-native targeted regression command already selected during verification:
   `pnpm exec vitest run app/ui-preview/p0/action-bridge.test.ts app/ui-preview/p0/route-adapter.test.ts`
   and any additional directly required test if the chosen correction changes a wider type/runtime boundary.
7. Review the direct blast radius before handoff.
8. Do not launch GitHub `run:ci` or `run:acceptance`; those remain Mira coordinator gates.
9. Return one stable exact #373 head and exact commands/results in #369.
10. If a correct local fix cannot satisfy the public React Router/Workerd contracts without PLAN/architectural change, STOP and return that evidence to Mira instead of adding compensating layers.

After handoff:
Mira performs source/blast-radius review on the new exact head, then full fresh coordinator CI + acceptance. Mark remains reserved for later independent whole-feature review after coordinator PASS.
