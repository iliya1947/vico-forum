# FC-GATE-F04 + FC-GATE-F05 — unified R5 correction task

Implementation PR #373 current stable exact:

`5ff6fb3b5307d14dd1f30703a900c57e557fa507`

Coordinator gate evidence:
`stages/FINAL-CORRECTION-GATES-R4-COORDINATOR-R2.md`.

## Required result

Close the two remaining current-task test/harness defects found by the fresh full unit suite, without expanding preview runtime behavior or adding future-stage functionality.

This is one correction package. Finish both findings and the applicable author verification before handoff.

## FC-GATE-F04 — ErrorBoundary loaderData contract

Failing test:
`app/ui-preview/p0/route-component.test.tsx`
`passes thrown action HTTP error and retains loaded data at the boundary`.

Fresh CI observed correct 409/error/params but no same-route loaderData.

Pinned React Router 8.3.1 behavior:
- an action error records the original action route;
- processing clears prior loaderData for that throwing action route;
- Framework ErrorBoundary loaderData comes from the normal route loader-data state;
- router regression coverage preserves applicable **ancestor** loaderData on bubbled action errors, not the throwing route's own loaderData.

Required outcome:
- keep meaningful Framework ErrorBoundary coverage for error/status/params;
- align loaderData coverage with the actual React Router 8.3.1 contract;
- if loaderData preservation remains tested, cover the applicable ancestor case rather than asserting same-route preservation;
- do not add runtime code merely to satisfy the old incorrect expectation.

## FC-GATE-F05 — clientAction redirect exercised through wrong boundary

Failing test:
`app/ui-preview/p3/route-inventory.test.ts`
`uses canonical visibility POST to open the private hidden-attachment resource`.

Fresh CI observed 200 where the test expected 302.

Established architecture:
- `createPreviewResourceRoutes` is resource/server-only and intentionally never runs client handlers;
- the topic server action returns the successful mutation result;
- the real topic `clientAction` delegates to that server action and then redirects a successfully hidden topic to the protected inspector.

Required outcome:
- exercise the redirect assertion through the current screen/clientAction path that actually owns that behavior;
- preserve the resource-only dispatcher boundary;
- preserve meaningful proof that the private hidden attachment is readable after the hide operation and the public attachment path is 404;
- do not fake the redirect or duplicate route/clientAction behavior in the test harness.

## Scope boundary

Expected correction is in current tests/harness usage only.

Do not change product behavior, preview runtime, PLAN, schema, dependencies or unrelated tests merely to make the suite green.

If source/execution evidence shows either finding cannot be corrected without changing runtime/architecture, STOP and return the concrete blocker to Mira before implementing such a change.

## Author verification

On the new exact #373 head:

1. Run the two directly affected test files.
2. Run the complete repository unit suite that previously produced 3850/3852 PASS.
3. Run applicable lint/typecheck if the changed test/harness code participates in them.
4. Review direct blast radius and confirm no existing assertion was weakened beyond correcting the invalid boundary/contract.
5. Record exact commands and results.
6. Do not launch GitHub `run:ci` or `run:acceptance`.

Return one stable exact #373 head plus concise evidence in #369.

After handoff:
Mira source/blast-radius review → full fresh coordinator CI + acceptance → only complete PASS permits neutral independent whole-feature review by Mark.
