# Independent R3 unified correction — R3-F01–R3-F04

Implementation PR #373 correction base:

`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

Coordinator classification:
`stages/INDEPENDENT-WHOLE-FEATURE-R3-TRIAGE.md`.

Independent report:
`stages/INDEPENDENT-WHOLE-FEATURE-R3.md`.

## Required result

Close **all four confirmed current-task defects R3-F01–R3-F04 in one correction package** on #373, without expanding product scope or changing the accepted P0–P5 architecture.

Do not hand back after fixing only part of the package. R3-F05 is explicitly **not** part of this correction.

## R3-F01 — canonical browser address must propagate to controller/share

A shared forum address operation can replace/scrub the visible virtual URL while the controller continues to receive the previous Data Router path.

Required behavior:
- after a shared address replacement such as credential-proof scrubbing, iframe virtual address, controller Forum path and Share current preview agree on the canonical path;
- removed proof/hash data is not reintroduced by controller state;
- ordinary permanent message anchors and normal hash navigation still work.

Relevant boundary:
- `app/ui-preview/p0/pages-location.ts`;
- `app/ui-preview/p3/runtime.ts`;
- controller path synchronization.

## R3-F02 — document meta must not run against uninitialized loader state

The preview document adapter can run route meta before the initial Data Router loaders have completed.

Required behavior:
- direct entry, refresh and ordinary navigation evaluate shared route meta only with the applicable initialized loader/error state;
- loaderData-dependent meta works without preview-specific route code;
- loader failure uses the normal route error/meta boundary behavior.

Relevant boundary:
- `app/ui-preview/p3/runtime.ts`;
- `app/ui-preview/p0/document.ts`.

## R3-F03 — valid Framework component exports must not become resources

Current screen/resource classification relies on `typeof module.default === "function"`, which does not cover valid non-function React component wrappers such as `React.memo`.

Required behavior:
- a valid shared Framework route component remains a screen after direct entry and navigation;
- the same route is not registered as an HTTP resource merely because its component export is not a function object;
- real resource routes remain resources;
- classification stays generic and version-compatible, without route-specific tables.

Relevant boundary:
- `app/ui-preview/p0/route-adapter.ts`;
- `app/ui-preview/p0/resource-transport.ts`.

## R3-F04 — shipped fixture data must make required pagination usable from Pages UI

The public preview baseline currently exposes too few Admin Users rows to exercise the shipped pagination UI; the larger paging dataset exists only inside tests.

Required behavior:
- from the ordinary preview controller and shipped fixture/scenario data, the owner can exercise at least one real second-page flow required by PLAN §10.1/§14;
- pagination uses the actual shared UI/readers, not fabricated page responses or a test-only path;
- fixture expansion remains representative and does not become a second backend.

Relevant boundary:
- P2 raw fixtures/scenarios and their shared readers;
- existing pagination UI.

## Scope boundary

Use the smallest correction that closes these four defects and their direct blast radius.

Do not:
- implement R3-F05 or direct `/index.html` compatibility as part of this package;
- change schema, dependencies, product behavior or public contracts without a proven requirement;
- add route-specific/component-specific preview copies;
- revise PLAN unless evidence shows a real contradiction requiring escalation.

If the accepted PLAN itself must change, stop before that architectural change and return the concrete conflict/evidence to Mira.

## Handoff

Return one stable corrected #373 exact head with:
- all R3-F01–R3-F04 closed together;
- targeted regression evidence for each finding;
- applicable author checks across the direct blast radius;
- no unrelated changes.

Do not run coordinator CI/acceptance labels. After author handoff, Mira performs a fresh full corrected-head source/blast review before any coordinator execution gates.
