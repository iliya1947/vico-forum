# Лёва — R5 unified correction FC-GATE-F04 + FC-GATE-F05

## Active assignment

Correct #373 from stable exact:

`5ff6fb3b5307d14dd1f30703a900c57e557fa507`

Task:
`../stages/FINAL-CORRECTION-GATES-R5-TASK.md`.

Coordinator evidence:
`../stages/FINAL-CORRECTION-GATES-R4-COORDINATOR-R2.md`.

Scope:
- FC-GATE-F04: correct the invalid same-route ErrorBoundary loaderData test contract against pinned React Router 8.3.1;
- FC-GATE-F05: test the topic hide redirect through the actual screen/clientAction boundary while keeping resource dispatch server-only.

This is a test/harness correction package. Do not expand runtime/product/PLAN/schema/dependencies unless concrete evidence proves the local correction impossible; in that case STOP with evidence.

Before handoff:
- run both affected test files;
- run the full unit suite;
- run applicable lint/typecheck for changed code;
- review direct blast radius;
- record exact commands/results and stable exact head.

Do not launch GitHub coordinator CI/acceptance.

After handoff Leva STOP; Mira owns source review and fresh gates.
