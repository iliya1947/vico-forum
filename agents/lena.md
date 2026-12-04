# Лена — FC-GATE-F03 correction

## Назначение

Исправить **FC-GATE-F03** на #373 from exact:

`fbea5ba11317b64b62a7316f42cb12161a7a82eb`

Detailed correction task:
`../stages/FINAL-CORRECTION-GATES-R2-TASK.md`.

Fresh gate diagnosis:
`../stages/FINAL-CORRECTION-GATES-COORDINATOR-R2.md`.

## Scope

Current blocker:
`app/ui-preview/p0/action-bridge.ts` fails full typecheck after `wrangler types` at both server delegate call sites because the normalized/cloned Cloudflare-ambient Request typing is not assignable to React Router's public loader/action argument contract.

Required result:
- close the type-contract mismatch for **both action and loader delegation**;
- retain all already accepted runtime semantics;
- no broad unsafe cast that only hides the mismatch;
- no unrelated product/PLAN/schema/dependency changes.

## Author self-check

Before handoff:
- run full local `pnpm typecheck`;
- run relevant action-bridge/adapter tests needed for the changed boundary;
- review direct blast radius.

Do not launch GitHub `run:ci` / `run:acceptance`.

Return:
- one new stable exact #373 head;
- concise source/self-check evidence in #369.

If the correct solution requires PLAN revision or a compensating architectural layer, STOP and return to Mira rather than expanding the implementation.
