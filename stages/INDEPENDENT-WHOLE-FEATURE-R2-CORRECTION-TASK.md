# Independent R2 unified correction — R2-F01–R2-F04

Implementation PR #373 correction base:

`837f8b15e998cf0306b95d9dd378929450a423c2`

Confirmed blocker classification:
`stages/INDEPENDENT-WHOLE-FEATURE-R2-COORDINATOR.md`.

Independent reproductions:
`stages/INDEPENDENT-WHOLE-FEATURE-R2.md`.

## Required result

Close **all four confirmed current-task defects in one correction package** without changing the accepted P0–P5 architecture or expanding product scope.

Do not hand back a partial fix after one or two findings. Complete all four, their direct blast radius, and applicable author verification before handoff.

## R2-F01 — internal redirect-only routes must remain inside Pages

Current real application routes such as:
- `/:locale/posts/:postId/edit`;
- `/:locale/admin/users/:userId`

have loader/redirect behavior but no screen component. Their authored links currently bypass the Pages bootstrap transformation and can escape the project subpath.

Required behavior:
- current same-origin application navigation routes, including redirect-only aliases, produce usable Pages-safe links for click/copy/new-tab;
- actual external links and native file/resource destinations retain their intended behavior;
- no route-specific duplicate navigation implementation.

Relevant current boundary:
`app/ui-preview/p0/pages-location.ts`.

## R2-F02 — latest browser POP wins during overlap

The current generic history adapter can ignore a second Back/Forward event while an earlier POP-triggered router navigation is still pending.

Required behavior:
- if browser history changes again before the previous POP navigation settles, the latest browser-selected entry becomes authoritative;
- public URL, rendered route and subsequent history stay consistent;
- preserve ordinary PUSH/REPLACE, hash handling, scroll-key restoration, deep-link/new-tab and BFCache behavior;
- avoid feature-specific history special cases.

Relevant current boundary:
`app/ui-preview/p0/pages-location.ts`.

## R2-F03 — middleware short-circuit HTTP errors preserve Framework semantics

On the direct screen-server path a middleware-short-circuit non-redirect `Response` is currently surfaced as `type:"data"`, so e.g. HTTP 503 can become loaderData. The delegated clientLoader/clientAction path already treats the corresponding HTTP error as an error.

Required behavior:
- direct and delegated paths agree on middleware short-circuit semantics;
- HTTP error Response status/body reach the route error path, not ordinary loader/action data;
- redirect behavior remains correct;
- ordinary successful handler data remains correct;
- preserve generic React Router 8.3.1 semantics rather than endpoint-specific branching.

Relevant current boundaries:
- `app/ui-preview/p0/route-adapter.ts`;
- `app/ui-preview/p0/screen-server.ts`.

Pinned reference:
React Router `react-router@8.3.1`, commit `da2a0f0948af60ba45d9590b427d5e58fe4b0109`.

## R2-F04 — MetaFunction matches contract

The preview document adapter currently passes route matches without the React Router 8.3.1 `MetaMatch.meta` field and does not provide the same progressive parent-meta evaluation contract as Framework `<Meta>`.

Required behavior:
- supported route `meta` functions receive matches compatible with the pinned React Router 8.3.1 contract;
- parent metadata composition/inheritance works for a normal shared route without preview-specific duplicate meta code;
- current title/meta/link/script descriptor behavior remains valid;
- ordinary current/future shared route meta changes should flow through the generic adapter without a route-specific preview implementation.

Relevant current boundary:
`app/ui-preview/p0/document.ts`.

## Scope boundary

Expected scope is the preview generic adapters/tests and only the smallest directly required shared seams.

Do not:
- change product behavior to hide preview defects;
- add route-specific hardcoded fixes for these examples;
- change schema/dependencies/public product contracts;
- revise PLAN unless implementation evidence proves the accepted contract itself is impossible or contradictory;
- add compensating layers instead of repairing the existing generic boundary.

If a PLAN/architecture change is genuinely required, **STOP before implementing it** and return the concrete conflict/evidence to Mira.

## Author verification before handoff

At minimum, provide evidence that covers all four defects and direct regression surface:

1. targeted regression coverage for R2-F01–F04;
2. full repository unit suite;
3. normal full typecheck and applicable lint;
4. production build and UI preview build;
5. applicable local preview/browser acceptance covering Pages navigation/history and document behavior;
6. direct diff/blast-radius review confirming no unrelated product/runtime/schema/dependency change;
7. exact final #373 head and exact commands/results.

Do **not** add `run:ci` or `run:acceptance` labels and do not use GitHub coordinator gates. Those remain Mira-only after source/blast review.

## Handoff

Return one stable exact corrected #373 head with all four findings closed or one concrete blocker explaining why the unified correction cannot be completed within the accepted PLAN.

After author handoff:
Mira full corrected-head source/blast review → fresh coordinator CI + acceptance → new independent whole-feature review on that same stable exact head.
