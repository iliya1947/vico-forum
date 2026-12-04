# R4 corrected-head fresh coordinator gates — HOLD

Implementation PR #373 stable exact:

`5ff6fb3b5307d14dd1f30703a900c57e557fa507`

Current main during this gate:
`6804f7c279e54f82b4c310e04e9e7f6ec2883212`.

Main movement since the prior source review is log-only and does not change the applicable implementation/rules.

## Launch discipline

Mira launched the two one-shot commands sequentially to avoid the previous repeated-label duplication:

1. added `run:ci`;
2. waited until the control workflow consumed and removed it;
3. added `run:acceptance`;
4. waited until that label was consumed and removed.

No repeated label was added.

The opposite-label workflow shells created by GitHub are expected and their gated jobs were skipped. The real CI run is #10166; the acceptance-label CI shell #10167 has both CI jobs skipped.

## Fresh acceptance

Acceptance event: **22/22 applicable non-skipped workflows SUCCESS**.

Canonical UI preview browser acceptance:
- run `47274866079` / #17 — **SUCCESS**.

All connected acceptance workflows triggered by the acceptance label completed successfully. No acceptance failure is open on this exact head.

## Fresh primary CI

Primary CI:
- run `47274820324` / #10166 — **FAILURE**.

Jobs:
- database `144845914721` — **SUCCESS**;
- checks `144845915175` — **FAILURE**.

Checks completed successfully through:
- accepted migration history protection;
- lint;
- full typecheck after Wrangler generation;
- shared P0 error identity;
- isolated P0 browser import build;
- P0 Chromium real-route import smoke;
- P1 complete browser route import build;
- P1 Chromium full Framework module import proof.

Therefore the prior FC-GATE-F03 type-contract defect is execution-level closed on this exact head.

The full unit-test step then failed:
- test files: **296 passed / 2 failed / 298 total**;
- tests: **3850 passed / 2 failed / 3852 total**.

Because CI is fail-fast, these later checks did not execute:
- production build;
- UI preview build;
- preview artifact source verification;
- CI-owned canonical preview Chromium artifact/controller acceptance;
- exact-head artifact preservation;
- migration metadata validation;
- Drizzle schema parity.

The successful database job does not substitute for those skipped checks. A full fresh CI is required again after correction.

## FC-GATE-F04 — ErrorBoundary same-route loaderData test contract

Failing test:
`app/ui-preview/p0/route-component.test.tsx`
`passes thrown action HTTP error and retains loaded data at the boundary`.

Observed:
- status 409: correct;
- hook status 409: correct;
- params: correct;
- same-route `loaderData`: absent/undefined.

The test expected the same action route's prior loader data to remain.

Classification: **current-task test-contract defect**.

Evidence from the exact React Router 8.3.1 source (tag commit `da2a0f0948af60ba45d9590b427d5e58fe4b0109`):
- Framework ErrorBoundary props read loader data through the route's normal loader-data hook;
- on an action error, the router records the original action route id in the pending action result;
- during loader-data processing it explicitly clears prior loader data for that throwing action route;
- React Router's regression coverage preserves **ancestor** loaderData on bubbled action errors, not the throwing route's own loaderData.

Therefore the current test asserts semantics that do not match the pinned router contract. This is not evidence that the R4 Request clone correction broke runtime behavior.

Correction must retain meaningful ErrorBoundary coverage for error/status/params and align loaderData expectations with React Router 8.3.1. If loaderData preservation is meant to be covered, it must test the applicable ancestor case rather than invent same-route preservation.

## FC-GATE-F05 — resource dispatcher test expects clientAction redirect

Failing test:
`app/ui-preview/p3/route-inventory.test.ts`
`uses canonical visibility POST to open the private hidden-attachment resource`.

Observed:
- expected 302;
- received 200.

Classification: **current-task harness-boundary defect**.

The test's `dispatch()` constructs a StaticHandler from `createPreviewResourceRoutes`. By design and PLAN, resource routes execute original server handlers and **never client handlers**.

The real topic route's server action returns the successful mutation response. Its separate `clientAction` calls the server action and, after a successful topic-hide result, returns the redirect to the protected inspector.

The test comment says it is proving the real clientAction redirect, but the test invokes the resource-only dispatcher. A 200 server result on that path is therefore consistent with the intended resource boundary; expecting the client redirect there is incorrect.

Correction must test the canonical screen/clientAction path when asserting the post-hide redirect, while preserving the resource-only server-action boundary. The subsequent private hidden-attachment resource success and public-resource 404 checks must remain meaningful.

## Consolidated gate result

- R4 source/blast-radius review: **PASS**.
- FC-GATE-F03 typecheck correction: **execution-level closed**.
- Fresh acceptance: **PASS, 22/22**.
- Fresh CI database: **PASS**.
- Fresh CI checks: **HOLD** at full unit suite.
- Confirmed current-task findings: **exactly 2**:
  - FC-GATE-F04;
  - FC-GATE-F05.
- No acceptance defect confirmed.
- No independent whole-feature review is allowed yet.
- No merge/P6.

Next separate step:
one consolidated correction handoff for **FC-GATE-F04 + FC-GATE-F05**. After a new stable exact head: Mira source/blast-radius review → full fresh CI + acceptance → only complete coordinator PASS permits neutral Mark independent whole-feature review.
