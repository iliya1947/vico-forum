# WORKFLOW.md — текущее оперативное состояние

## Active correction

Final implementation #373 source exact:

`fbea5ba11317b64b62a7316f42cb12161a7a82eb`

**Лена активна на FC-GATE-F03.**

Detailed task:
`stages/FINAL-CORRECTION-GATES-R2-TASK.md`.

Fresh source-head evidence:
- primary acceptance **22/22 SUCCESS**;
- canonical UI preview browser PASS;
- CI database SUCCESS;
- lint PASS;
- CI checks HOLD at typecheck.

Open current-task defect:
**FC-GATE-F03** — React Router/Cloudflare Request type-contract mismatch in `app/ui-preview/p0/action-bridge.ts` at both server delegate call sites after `wrangler types`.

FC-GATE-F01 and FC-GATE-F02 are closed and are not reopened by this assignment.

Duplicate Manual PR test-control 404s are repeated-label process artifacts and not #369 implementation defects.

## Lena handoff contract

- Correct FC-GATE-F03 on #373.
- Preserve accepted runtime behavior and keep action/loader paths aligned.
- Complete author self-check, including full local typecheck and relevant changed-boundary tests.
- Do not launch coordinator GitHub CI/acceptance labels.
- Return one new stable exact head and concise evidence.
- No unrelated/future-only fixes or PLAN expansion.

## After correction

Mira source/blast-radius recheck → full fresh `run:ci` + `run:acceptance` → only complete PASS permits neutral independent whole-feature review Mark → owner merge → P6.

#373 remains open/draft. Service #369 never merges.
