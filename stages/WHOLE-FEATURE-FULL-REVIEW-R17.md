# R17 — Browser acceptance harness and anti-drift source validity

Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main at review start: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Verdict

**R17 COMPLETE / PASS.** No new current-task finding was confirmed.

This block validates the harness source only. No coordinator Chromium, CI, anti-drift execution or Pages deployment was run or claimed. Existing open findings from R4–R13 remain blocking for the eventual correction cycle and are not duplicated under R17 IDs.

## Finite harness census

Canonical P4 harness:

- `tests/browser/ui-preview-p4/check.py`
- `tests/browser/ui-preview-p4/host.py`
- `tests/browser/ui-preview-p4/anti_drift.py`

Changed responsive engineering harness, rechecked because #373 cut it over to the canonical preview entry:

- `tests/browser/responsive/check.py`
- `tests/browser/responsive/main.tsx`
- `tests/browser/responsive/history.tsx`
- `tests/browser/responsive/vite.config.mjs`
- `tests/browser/responsive/README.md`

The canonical P4 acceptance has **9 case methods**:

1. `navigation`
2. `cached_document_history`
3. `locale_mobile`
4. `editor_attachments`
5. `redirect_aliases`
6. `auth_private_owner`
7. `complaints`
8. `faults_and_cleanup`
9. `controller`

## Actual control/path proof

Every P4 case was traced to the concrete control/path it exercises; none is a markup-only placeholder.

### navigation

- opens a real topic deep link with query + permanent-message hash;
- reloads the artifact and proves the same virtual path;
- follows the real author profile link;
- middle-clicks that link into a new document;
- executes real local fetch/XHR resource handling for relative and absolute mentions paths, including generated 405;
- performs browser Back/Forward;
- rechecks a below-the-fold permanent-message hash through reload and history restoration.

### cached_document_history

- uses inter-document browser navigation and requires an actual BFCache restoration (`pageshow.persisted === true`);
- after restoration clicks the real Watch submit control and requires its observable state to change;
- returns forward to the second document and proves that document is also restored.

A restored DOM without a working action therefore cannot satisfy this case.

### locale_mobile

- opens canonical product topic routes in EN/RU/HE;
- checks actual document `lang` and `dir`;
- clicks the real localized Watch fetcher form;
- checks horizontal containment at desktop/mobile widths.

### editor_attachments

- uses the actual reply editor;
- clicks Advanced/Simple, Split and Full screen;
- verifies focus and source preservation;
- uploads real File objects through the original XHR upload boundary;
- removes draft attachments and observes their Blob URL release;
- publishes a reply through the actual product form;
- middle-clicks an authored internal search link;
- uses real code-copy and permanent-message-copy controls;
- downloads the text attachment and verifies exact bytes/filename;
- opens its Preview link and validates the browser-local Blob document;
- verifies the fixture image is decoded from a Blob URL.

### redirect_aliases

- authors the guarded alias as Markdown through the real reply form;
- verifies generated public Pages-safe href;
- exercises both native click/middle-click and copy/paste/new-document paths;
- checks the real guarded redirect destination for post-edit and legacy Admin-user aliases.

### auth_private_owner

- verifies guest private Bookmarks denial and no private content leak;
- performs real synthetic email/password sign-in and sign-out through product UI;
- opens Bookmarks through the product link;
- verifies member denial of Super-admin;
- verifies Owner Super-admin and Infrastructure placeholder navigation;
- mutates Privacy through its real form;
- verifies inactive actor keeps public read but loses reply UI.

### complaints

- submits a real complaint form;
- opens the real protected review path;
- saves a reviewer note through the original action;
- accepts the current case version and resolves the case through the original decision action.

### faults_and_cleanup

- selects shipped attachment-unavailable and delayed-upload scenarios;
- starts the actual delayed XHR capability;
- disposes via `pagehide` before commit;
- requires upload abort, timer cleanup, transport restoration, Blob cleanup and root removal;
- proves an unrelated localStorage key survives;
- starts fresh guest/member instances and proves old private/upload/transient state is absent.

### controller

- rejects malformed/duplicated bootstrap identity fields without mounting an iframe;
- changes real controller Locale, Theme, Viewport, Actor and Scenario controls;
- uses the real Forum path + Go control;
- validates source SHA and hashed build key;
- validates stale saved build-key recovery;
- exercises real Admin Users cursor paging;
- triggers controller Reset during a delayed attachment operation and checks synchronous disposal;
- exercises guest Account denial;
- uses the shipped synthetic auth-mail UI and the original forgot/reset, sign-up/verification/resend/sign-in, password-create and two-phase email-change product flows;
- validates that proof-bearing credential links are scrubbed from controller/share/iframe addresses.

No P4 case is satisfied merely by checking that a control exists.

## Network boundary

### Canonical P4 context

The main `Acceptance` context registers:

- `context.route("**/*", allow_artifact_only)`;
- `context.route_web_socket("**/*", block_socket)`.

Only same-origin GETs for the Pages root/index and built `assets/` are continued. Any locale/API path, mutation, external provider/CDN request or socket is recorded and aborted. `finish()` also requires the unexpected-network list to remain empty.

`host.py` serves only `/preview-sandbox/` from the built artifact, with no SPA fallback, application endpoints, proxy, Worker or database.

### BFCache secondary context

The BFCache case intentionally does not install request interception because it is testing real inter-document cache restoration. It instead observes every request and socket. Any non-artifact/external/mutating HTTP request or any WebSocket is appended to the same acceptance failure list, and the case explicitly asserts that list remains empty before completion.

This secondary context is **verdict fail-closed**: unexpected backend-like network makes the acceptance fail. It is not transport-preventive for that one BFCache experiment. The canonical PLAN P4 gate requires the browser acceptance to fail on unexpected backend network calls; it does not require all bytes to be blocked before dispatch. Therefore this deliberate BFCache observation mode is not a current defect.

### Responsive harness

Every responsive browser context installs its own `**/*` route guard. Only same-origin GET is allowed; external or mutating requests are recorded and aborted. The final process exits nonzero if any blocked request, page error or case failure exists.

Same-class browser-context census:

- canonical P4 main context — aborting HTTP + WebSocket boundary;
- canonical P4 BFCache context — passive observation, acceptance-fail boundary;
- anti-drift — uses the canonical `Acceptance` main context;
- responsive contexts — aborting route guard.

No unobserved browser context was found.

## Locale/RTL and locale-universe validity

The P4 and responsive tests intentionally enumerate EN/RU/HE as representative required samples. That enumeration does not define the product locale universe.

Canonical preview behavior is registry-driven:

- the real `routes/locale-boundary.tsx` obtains `activeLocales` from the request's loaded locale registry;
- P3 runtime forwards those active locale records to the controller;
- the controller renders its Locale options from received `activeLocales`;
- the controller does not contain an EN/RU/HE option table.

Current product registry includes active EN/RU/HE and an inactive KA fixture, demonstrating that active/inactive locale state is registry metadata rather than a three-language type universe.

`tests/browser/responsive/history.tsx` is an explicitly fixed, isolated history-layout fixture and uses HE as the representative RTL sample. It does not drive the canonical preview or application locale registry. Header/editor geometry in the same responsive harness uses the canonical preview runtime and actual EN/RU/HE resources.

No current hard-coded locale-universe defect was confirmed.

## Desktop/mobile/intermediate coverage

Canonical P4 directly covers:

- desktop 1440;
- mobile 390;
- EN/RU/HE and RTL.

The changed responsive engineering harness now imports the canonical preview entry for header/editor checks and has a full width set:

`320, 360, 390, 479, 480, 703, 704, 767, 768, 1280`

across EN/RU/HE. In full mode it covers guest/member/Owner headers, Simple/Advanced editor modes, in-page/fullscreen menus and the exact history-layout fixture. Full matrix size is 240 cases.

The current #373 PLAN P4 preview gate itself requires desktop/mobile; the broader final UI/UX product acceptance requires an intermediate/tablet viewport and remains a separate real-runtime/owner product gate. The responsive harness nevertheless retains explicit breakpoint/intermediate engineering coverage. No R17 defect exists here.

## Required product areas

Source mapping confirms real browser paths/controls for:

- Auth/private state;
- Owner/Super-admin;
- editor;
- attachments/resources;
- Complaints review;
- success paths;
- denial/error paths;
- delayed/pending lifecycle;
- navigation/new-tab/refresh/back/forward/hash;
- Reset/actor/scenario replacement;
- abort/timer/Blob/transport cleanup.

Known breadth gaps are already represented by existing fresh-review findings and are not new R17 defects:

- R6-F01 — ScrollRestoration sessionStorage survives Reset/dispose;
- R9-F01 — incomplete Auth/Settings negative-state profile;
- R10-F01 — incomplete Forum negative-state profile;
- R11-F01 — incomplete final-consumer Object URL lifetime for published/protected successful resources;
- R12-F01 — incomplete protected-administration/Measures/Complaint negative-state profile;
- R13-F01 — Owner Overview Refresh lacks observable proof and has no independent P4 exercise.

R4-F01/R5-F01/R5-F02 also remain relevant to future regression additions after correction.

## Anti-drift source validity

The one-off experiment runs in a detached disposable worktree. It changes only shared/product files:

- `app/routes.ts`;
- `app/root.tsx`;
- `app/forum/topic-watch-control.tsx`;
- `app/forum/views.tsx`;
- `app/forum/actions.server.ts`;
- adds ordinary product route `app/routes/p4-drift.tsx`.

It does **not** edit preview route/screen/adapter files.

The experiment changes multiple independent common-product surfaces:

- shared Watch button attribute/text;
- shared Watch action result;
- shared profile link destination;
- root metadata;
- generated ordinary route;
- route loader/action/middleware/error boundary;
- browser-address replacement on that ordinary route.

It then rebuilds the unchanged canonical preview build system and exercises the changed shared behavior through the preview.

### Negative-control proof

The exact unmodified #373 head was checked for the experiment's unique markers:

- no `p4-drift` route;
- no `data-p4-shared-button="changed"`;
- no `P4 shared watch button`;
- no forced Watch 403 marker.

The anti-drift acceptance's first changed-surface expectation requires the unique `data-p4-shared-button=changed` control and changed label; later expectations require the new generated route and changed action/link behavior. An unchanged preview artifact from the exact head cannot satisfy these expectations. Thus the experiment cannot pass merely by replaying the pre-experiment artifact.

The new route is intentionally untracked in the disposable worktree; the script separately reports it and its route registration is changed in tracked `app/routes.ts`. No preview-specific source is written.

The PLAN requires this as a one-off anti-drift experiment, not a permanent mutation in normal CI.

## Current execution gate

Actual coordinator browser acceptance is **not authorized now**:

- the new R0–R18 source review is not yet complete;
- open current-task findings remain;
- independent review of the corrected future head has not occurred.

Per AGENTS.md, coordinator CI/browser acceptance is only run after source review, corrections, independent PASS and zero open current-task findings.

## New findings

New R17 findings: **0**.

Open fresh-review set remains:

- R4-F01
- R5-F01
- R5-F02
- R6-F01
- R9-F01
- R10-F01
- R11-F01
- R12-F01
- R13-F01

## Closure

All R17 source-validity checklist items have a fresh exact-head result. The canonical browser cases execute actual controls/paths, unexpected network cannot yield acceptance PASS, locale selection remains registry-driven, required viewport/product/lifecycle areas have valid harness source, and the anti-drift experiment is coupled to unique shared-product changes that the unchanged artifact cannot satisfy.

**R17 COMPLETE / PASS. STOP before R18.**
