# Independent R2 correction — coordinator source/blast review PASS

Implementation PR #373 stable exact:

`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

Correction parent:
`837f8b15e998cf0306b95d9dd378929450a423c2`.

Current main during review:
`973f808146b25559d1f1f04fb8b51bf538dbebe8`.

## Main drift

Main advanced one commit from the prior reviewed baseline. The only changed file is
`AGENT_LOGIC_ERRORS.md` (+1 line). No runtime, product, route, workflow, PLAN,
dependency or source-of-truth behavior relevant to #373 changed.

Current `AGENTS.md`, `PROJECT.md` and `PROJECT_STATE.md` were reread before this
service update.

## Corrected diff

One implementation commit, **11 files / +395 -31**:

- shared routes:
  - `app/routes/post-edit.ts`
  - `app/routes/admin-user.tsx`
- generic preview adapters:
  - `app/ui-preview/p0/pages-location.ts`
  - `app/ui-preview/p0/screen-server.ts`
  - `app/ui-preview/p0/document.ts`
- regression/integration/browser harness:
  - `app/ui-preview/p0/pages-location.test.ts`
  - `app/ui-preview/p0/screen-server.test.ts`
  - `app/ui-preview/p0/document.test.ts`
  - `app/ui-preview/p3/route-inventory.test.ts`
  - `tests/browser/ui-preview-p4/check.py`
  - `tests/browser/ui-preview-p4/anti_drift.py`

No schema, dependency, lockfile, config or PLAN change.

## R2-F01 — PASS at source/blast level

The former classifier inferred “resource” from lack of a screen component. The correction
instead makes the two current guarded document aliases declare shared route intent through
the existing React Router `handle` channel:

- post edit compatibility alias;
- old Admin user-detail compatibility alias.

The generic Pages link mapper consumes only `handle.documentNavigation === true`; it still
leaves external URLs and loader-only native resources untouched.

Checked blast radius:
- current loader-only redirect routes were enumerated;
- the only other componentless redirect entry is the root locale-negotiation index, whose
  `/` path is already handled by the existing root exception;
- existing product `useMatches` consumers read loaderData only and do not branch on route
  handle presence;
- actual alias loader/permission/redirect behavior is unchanged;
- actual current attachment/resource path remains native in the P3 integration regression.

This is shared route metadata, not a preview path/ID/destination table.

## R2-F02 — PASS at source/blast level

The adapter no longer drops a POP merely because another browser restoration is in flight.
Each POP increments a browser-navigation sequence and invokes the existing Data Router
navigation, allowing React Router cancellation to supersede the earlier pending navigation.

Only the latest completion may clear restoration/scroll state. A second POP back to the
currently rendered route is intentionally still forwarded while an older different
navigation is pending, so it can cancel that pending work.

Reviewed effects:
- no history entry is pushed by browser restoration;
- latest browser-selected URL remains authoritative;
- latest browser scroll key is used for the replacement Data Router location;
- stale navigation completion cannot clear newer restoration state;
- existing same-path scrub, hash notification, PUSH/REPLACE and disposal logic is retained.

Unit coverage exercises Back/Back and Back/Forward, query/hash, neighboring entry integrity
and scroll keys. The anti-drift browser experiment repeats both races on an ordinary shared
route whose delayed loader does not require a preview edit.

## R2-F03 — PASS at source/blast level

The short-circuit branch now reuses the existing `readScreenServerResult` contract instead
of classifying every non-redirect Response as Data Router data.

Consequences independently checked in source:
- 4xx/5xx independent middleware responses become route errors with status/statusText/body;
- redirects keep the existing redirect/replace/revalidation interpretation;
- 204/205 mutation short-circuits retain action status via `data(undefined, status)`;
- ordinary handler/context data still uses the existing generated-results path;
- direct and client-delegated server paths now share the same HTTP interpretation;
- the original Response is cloned for parsing, preserving the response returned by the
  pipeline.

No endpoint-specific result mapping was added.

Targeted coverage includes direct/delegated GET+POST 503, redirect controls, typed 422
handler data, successful independent-body refusal and 204/205 action status. The isolated
ordinary-route browser experiment verifies the 503 ErrorBoundary path.

## R2-F04 — PASS at source/blast level

The document adapter now mirrors the pinned React Router 8.3.1 `<Meta>` evaluation
relevant to this preview:

- active matches stop at the rendered error boundary;
- every match enters its meta function with `meta: []`;
- processed parent metadata is written back to the corresponding match before descendants;
- a route without a meta export inherits the previous leaf metadata;
- the same active route error is supplied to the processed matches;
- undefined MetaFunction output becomes empty metadata;
- inactive descendant meta/links do not run after the error boundary.

Pinned reference independently checked:
`react-router@8.3.1` commit
`da2a0f0948af60ba45d9590b427d5e58fe4b0109`,
including `getActiveMatches`, `Meta` and `MetaMatch`.

Existing title/meta/link/JSON-LD behavior remains. The anti-drift experiment adds a normal
typed shared route using `matches.flatMap(match => match.meta)` and parent root metadata,
with no preview-specific route/meta implementation.

## Test/harness review

The added tests are regression evidence, not substitutes for runtime behavior:

- F01 browser proof publishes the Markdown link through the real reply form and checks
  click/middle-click/copied href against the real guarded aliases;
- F02 unit and Chromium proofs exercise actual browser/Data Router overlap;
- F03 unit and Chromium proofs exercise the generic middleware pipeline;
- F04 unit and anti-drift proofs exercise a normal typed shared MetaFunction;
- existing P4 cases remain and the new alias case is additive;
- anti-drift still requires zero preview edits for the ordinary changed/new shared route.

No assertions from the previous corrected head were removed to make these results pass.

## Author evidence (not coordinator gates)

Leva reports on the exact head:
- targeted surface: 162/162 PASS;
- full units: 300 files / 3875 tests PASS;
- full typecheck/lint and changed-source lint PASS;
- production + preview builds/provenance PASS;
- canonical Chromium 9/9, zero page errors/unexpected network;
- isolated anti-drift/shared-route experiment PASS.

These results support the source review but do not replace fresh coordinator CI/acceptance.

## Coordinator result

**CORRECTED-HEAD SOURCE / BLAST-RADIUS PASS**

Confirmed open current-task source findings: **0**.

The four R2 blockers are closed at source/blast level. No future-only or external
current-Stage issue was introduced by the correction.

Next separate gate:
full fresh coordinator `run:ci` + `run:acceptance` on exact
`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`.

No CI labels were launched during this source-review step. No merge, deployment or P6.
