# Independent whole-feature R2 — coordinator classification

Implementation PR #373 reviewed exact:

`837f8b15e998cf0306b95d9dd378929450a423c2`

Independent report:
`stages/INDEPENDENT-WHOLE-FEATURE-R2.md`.

Mira independently checked all four Mark findings against:
- current main / AGENTS.md;
- service RULES/TASK/WORKFLOW and canonical PLAN;
- exact #373 source at the reviewed head;
- pinned React Router 8.3.1 source tag `react-router@8.3.1` → commit `da2a0f0948af60ba45d9590b427d5e58fe4b0109`.

## Result

**All four findings are confirmed current-task defects.**

None is classified as future-only. None is an unrelated current-Stage defect.

The independent HOLD therefore remains valid.

## R2-F01 — redirect-only internal routes escape the Pages base

**Classification: current-task defect.**

Current `previewScreenLinkHref` deliberately returns the authored href when the matched leaf has no Component/element:

`if (target.pathname !== "/" && !leaf?.Component && leaf?.element == null) return href;`

That rule also catches current real loader-only navigation aliases such as:
- `/:locale/posts/:postId/edit`;
- `/:locale/admin/users/:userId`.

Both are current product routes whose loaders guard and redirect to actual UI destinations. They are not external files/resources.

Therefore a same-origin authored link to these current routes stays root-absolute instead of being encoded through the Pages bootstrap URL. On GitHub Pages subpath it can leave the project directory and 404.

This directly violates current PLAN §9.1/native-address requirements and P4 deep-link/new-tab behavior. It is reproduced on existing routes, not a hypothetical future route.

Correction boundary:
preserve real external/native-resource destinations while ensuring current internal navigation aliases/redirect routes receive the same Pages address treatment as other application routes.

## R2-F02 — overlapping browser POP loses the latest history choice

**Classification: current-task defect.**

Current `onPop` drops every browser POP while `restoringFromBrowser` is true:

`if (restoringFromBrowser) return;`

The first POP starts an async `router.navigate(target, { replace: true })`. If another Back/Forward occurs before that navigation settles, the newer browser choice is ignored. When the older navigation completes, the router subscription can replace the already-selected browser entry with the stale first target.

Although Mark used an isolated delayed route to make the race deterministic, the behavior is in the current generic Pages history adapter and concerns normal browser navigation concurrency.

This is already inside current scope:
- PLAN §9.1 explicitly requires Back/Forward and browser/virtual history agreement;
- P4 explicitly requires Back/Forward plus pending/abort behavior;
- the preview has current delayed/pending infrastructure scenarios and promises generic route behavior.

Therefore this is not a future feature request. The correction must make the latest browser history selection authoritative during overlapping POP/navigation without breaking ordinary PUSH/REPLACE, scroll keys, hash handling or BFCache.

## R2-F03 — early middleware HTTP error becomes loader data on the direct path

**Classification: current-task defect.**

In the current screen-server fallback for a middleware-short-circuited response:

`type: redirected ? "error" : "data"`

Any non-redirect Response — including HTTP 4xx/5xx — is returned to the direct Data Router path as `type:"data"`.

Pinned React Router 8.3.1 then handles `DataStrategyResult { type:"data", result: Response(503) }` as normal data: its `convertDataStrategyResultToDataResult` parses the body and returns `ResultType.data` with the response status/headers. That exactly explains Mark's observed loaderData instead of an ErrorBoundary.

The client-delegated path already uses `readScreenServerResult`, which classifies status >=400 as an error, so the two accepted server execution paths disagree.

This violates current PLAN §6.2 and P1 requirements that middleware/handler response, error, redirect and status semantics be preserved consistently. React Router 8.3.1 route middleware already has a Response contract; supporting it is part of the current generic adapter, not future functionality.

Correction boundary:
make direct and delegated server paths preserve the same Framework semantics for middleware short-circuit success/error/redirect responses, without inventing endpoint-specific behavior.

## R2-F04 — preview MetaFunction matches omit the required `meta` field

**Classification: current-task defect.**

Current `createPreviewDocumentAdapter` builds one static `metaMatches` array containing:
- id;
- pathname;
- params;
- loaderData;
- handle.

It omits `meta`, then passes that incomplete array to every route `meta` function.

Pinned React Router 8.3.1 defines `MetaMatch.meta: MetaDescriptor[]`. Its real `<Meta>` implementation evaluates matched routes in order, initializes each current match with `meta: []`, invokes that route's meta function with matches processed so far, then writes the returned route metadata back to `match.meta`. That permits a child to inherit/compose parent metadata.

The preview therefore does not currently implement the React Router 8.3.1 MetaFunction contract it claims to adapt. A normal typed meta function using `matches[].meta` can build successfully but fail at runtime in preview.

This is current P0–P5 scope because:
- PLAN §6.3 explicitly requires actual route meta exports in the preview document;
- §13 requires module-export/anti-drift compatibility;
- the task promises ordinary shared route/UI changes flow into preview without a second preview implementation.

The fact that current main meta functions do not yet compose `match.meta` does not make this future-only: the accepted current generic adapter contract is already incomplete.

Correction boundary:
match React Router 8.3.1 MetaFunction evaluation/match semantics sufficiently for current supported descriptors, without introducing a second route-specific metadata implementation.

## Package conclusion

Confirmed current-task blockers:
- **R2-F01**
- **R2-F02**
- **R2-F03**
- **R2-F04**

Future-only blockers: **0**.

External current-Stage blockers: **0**.

Do not fix them piecemeal. The next correction handoff must contain all four in one package and preserve the existing P0–P5 architecture/PLAN. If implementation evidence shows a PLAN change is actually required, stop and escalate that technical conflict instead of layering a workaround.

After correction:
author self-check → Mira full corrected-head review/blast radius → fresh coordinator CI/acceptance → independent whole-feature review on the new stable exact head.

No CI/acceptance rerun, merge, deployment or P6 before correction.
