# Independent R4 unified correction — R4-F01–R4-F04

Implementation PR #373 correction base:

`806f5454206055158ac0d3aed9d9b00121d22223`

Coordinator classification:
`stages/INDEPENDENT-WHOLE-FEATURE-R4-TRIAGE.md`.

Independent report:
`stages/INDEPENDENT-WHOLE-FEATURE-R4.md`.

## Required result

Close **all four confirmed current-task defects R4-F01–R4-F04 in one correction package** on #373.

Do not hand back after fixing only part of the package. Keep the accepted P0–P5 architecture and do not expand product scope.

## R4-F01 — password recovery must be completable through browser-accessible preview actions

Current preview can submit the real forgot-password flow, but the synthetic proof/link needed for the real reset-password step is not reachable through the shipped browser experience.

Required behavior:
- from the shipped preview, using browser-accessible actions, a test user can complete the current forgot-password → reset-password flow;
- the real shared auth/settings UI and handlers remain in use;
- the reset form receives the required synthetic proof through a preview/test-infrastructure path available to the browser;
- no real mail provider, external delivery, production token or second product-specific reset implementation is introduced.

Relevant boundary:
- preview credential/mail test infrastructure;
- controller/browser test surface only as needed to expose the synthetic recovery transition;
- existing shared forgot/reset routes and UI.

## R4-F02 — relative application HTTP URLs must resolve from the virtual forum location

Relative application fetch/XHR addresses currently resolve from the physical Pages/bootstrap document instead of the active virtual forum route.

Required behavior:
- equivalent root-absolute and relative application HTTP addresses resolve against the same current virtual forum location and reach the same generated route/resource handling;
- this remains correct after virtual navigation;
- Pages/bootstrap/assets continue to resolve against the physical Pages base where appropriate;
- the correction is generic and does not rewrite individual product endpoints.

Relevant boundary:
- generic preview address/transport seam for fetch and XHR;
- virtual location / Pages location separation.

## R4-F03 — Router-generated HTTP errors must remain HTTP results

A Router-generated resource 405 currently escapes the preview dispatcher as a transport rejection.

Required behavior:
- a mutation request to a current loader-only resource exposes HTTP 405 as a normal fetch Response;
- the same request through preview XHR produces an HTTP load result with status 405 rather than transport error/status 0;
- generic Router-generated HTTP error responses are normalized consistently;
- abort/cancellation and genuinely unexpected execution errors keep their existing distinct semantics.

Relevant boundary:
- generic resource dispatch/response normalization;
- preview XHR mapping of HTTP responses.

## R4-F04 — obsolete attachment Blob URLs must be released during the live preview lifecycle

Removed/completed draft attachment references currently keep their generated Blob URLs until whole-runtime disposal.

Required behavior:
- Blob URLs that are no longer reachable after attachment removal or operation completion are released without waiting for whole-runtime dispose;
- URLs still required by an active view/download are not revoked prematurely;
- repeated add/remove flows in one live preview instance do not accumulate obsolete object URLs;
- production attachment storage/cleanup behavior is not changed.

Relevant boundary:
- preview attachment URL registry/lifecycle;
- editor attachment reference removal/completion integration.

## Scope boundary

Use the smallest correction that closes these four defects and their direct blast radius.

Do not:
- add real external mail/provider delivery;
- change product code merely to replace relative URLs with hard-coded absolute endpoints;
- add endpoint-specific 405 handling;
- introduce production attachment cleanup/storage work;
- change schema, dependencies, public product contracts or unrelated UI behavior without a proven requirement;
- weaken existing checks to hide a failure.

If evidence shows that closing a finding requires a material PLAN/architecture change, stop before that change and return the concrete conflict/evidence to Mira.

## Handoff

Return one stable corrected #373 exact head with:
- R4-F01–R4-F04 closed together;
- targeted regression evidence for each repaired path;
- applicable author self-check over the direct blast radius and the unified correction;
- no unrelated changes.

Do not run coordinator CI/acceptance labels. After author handoff, Mira performs a fresh full corrected-head source/blast review before any coordinator execution gates.
