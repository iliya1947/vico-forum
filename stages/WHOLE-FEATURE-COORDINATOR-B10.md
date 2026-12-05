# Whole-feature coordinator review — B10 route/action/control census and test validity

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B10 HOLD.**

Confirmed new current-task findings in B10: **1**.

Cumulative whole-feature finding set:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime and remain live after published presentation replacement/removal/Hide until whole-runtime dispose.
- **B10-F01** — the Owner Overview Refresh interaction test can pass without proving that the visible Refresh control started a new route read or produced a fresh observable snapshot.

Fresh current-head CI/browser execution was not launched.

## Canonical B10 scope

The previous operational checkpoint incorrectly named B10 as localization/translation/storage-failure fidelity.
The finite review map in `stages/WHOLE-FEATURE-COORDINATOR-COVERAGE.md` is authoritative here:
B10 is the route/action/control census and test-validity block.

Localization/translation user behavior was already part of B7. Storage/resource failure fidelity was additionally covered in B8/B9 where applicable.

## Generated route census — 87/87

The current `app/routes.ts` tree is converted by the same build-time
`createPreviewRouteManifest` used by preview.

`P3_ROUTE_PROBES` contains exactly **87 unique route IDs**.

Source review confirmed:
- probe IDs are compared directly with every generated descriptor ID;
- every probe path must actually match its claimed generated route;
- the probe target must expose the real loader;
- root is represented through its actual Home descendant;
- action-only/resource routes have explicit GET/refusal or representative resource probes;
- positive resource/action cases that cannot be represented by a GET probe are exercised separately.

No manually maintained second route tree was found in the route census.

## Action/export census — 29 action entries

`route-inventory.test.ts` derives actual action IDs from imported route modules and requires exact equality with
`P3_ACTION_INVENTORY`.

Current exact counts:
- **29** inventory entries;
- exact equality with actual route `action` exports;
- exact equality of the `clientAction` subset;
- no duplicate inventory route IDs.

The source-driven ID check is sound, but command names inside each inventory row are manual evidence.
Therefore the 99 command variants were independently reconciled below instead of trusting the inventory itself.

## Command census — 99 variants

### Auth API — 18

Reconciled the route adapter chain:
- direct session/runtime endpoints: get-session, change-password, inspect/verify/resend email verification, email signup/sign-in, sign-out;
- credential lifecycle: request/reset password and request/create password;
- own account lifecycle: change email, confirm email change, unlink account;
- Google adapter: sign-in/social, link-social and callback/google.

These are the same 18 families listed in the inventory. Unknown endpoints fail closed.

### Forum/category/section/topic

Category:
- `checkSimilarHelpQuestions`;
- `createHelpQuestion`.

Section:
- route-specific create-topic submission.

Topic has **34** inventoried variants:
- **31** direct branches in `actions.server.ts`;
- **2** delegated visibility branches: `setTopicVisibility`, `setPostVisibility`;
- **1** delegated topic Move branch: `moveTopic`.

The direct branches include publication/edit/title, Watch/Bookmark/Mute/read-state,
close/reopen/pin, locale/history, translation generation, Help signals/duplicates/appeals,
solved/best-answer and solution moderation.

No current topic action branch was found outside this 34-command inventory.

### Complaints / Attention

Reconciled:
- report submission;
- priority settings;
- triage priority;
- activity heartbeat;
- Case note/Decision;
- participant Appeal;
- Appeal resolution;
- Attention accept/reject signal and duplicate-appeal commands.

Complaint resource/context/evidence routes are reads/resources, not missing action entries.

### Profile / Settings / Notifications / Presence

Reconciled:
- profile save and Block;
- Owner deactivation;
- own measure Appeal;
- registration flags update;
- locale save;
- Account password/session controls;
- Privacy save;
- presence heartbeat;
- notification open/read redirect.

Settings Forum authorization forms intentionally target the canonical
`authorization-admin` action and therefore belong to that action inventory rather than a second Settings writer.

### Admin / authorization / measures

Reconciled:
- measure create/change/lift/review;
- seven structure commands across Forum/Category/Section;
- all six authorization-management mutation families.

No extra route-local administrative action family was found.

## Visible controls outside the action catalogue

The action catalogue is not treated as the full interaction catalogue.
Current non-action/control families were separately checked against P3 tests:

- normal Link navigation, aliases, deep links and canonical contextual links;
- GET search/filter forms and reset links;
- pagination for personal/Admin/History surfaces;
- locale switching EN/RU/HE and RTL/document state;
- browser-local theme/editor/Admin preference controls;
- editor mode/toolbar/keyboard/Undo/Redo/focus/Cancel/resume/mobile-menu behavior;
- reply/quote target selection and selected-text quote;
- disclosure/toggle controls including Admin tools, Security technical details, blocked-message Reveal and Show original;
- public/native attachment links and guarded resource download controls;
- clipboard/permanent-link controls and clipboard failure;
- preview reset/dispose and actor/session transitions;
- Owner Overview Refresh.

All families except the Refresh evidence below have assertions that reach a changed destination,
fresh form/DOM, persisted/transient controller fact, bytes, clipboard value, publication result or another concrete observable effect.

## B10-F01 — Owner Overview Refresh test has a vacuous completion assertion

### Classification

**Confirmed current-task test defect. Not future groundwork.**

The current Super-admin Overview already renders a visible current control:

`<Link data-overview-refresh to={routing.superAdmin.overview(locale)}>…</Link>`

The P3 whole-feature test deliberately clicks that real control.

Immediately afterward it only waits for:

`f.router.state.navigation.state === "idle"`.

That condition is already true before the click and does not establish:
- that the click started navigation/revalidation;
- that the Overview loader ran again;
- that a new loader snapshot committed;
- that any visible Overview state was refreshed.

The rest of that test then moves on to unrelated Monitoring/context navigation.

### Why this is a real B10 defect

B10 explicitly requires tests to prove final observable effect rather than merely router idle,
loader state or old DOM.

A regression that made the Refresh Link inert could satisfy the current assertion unchanged.
Therefore the test currently overstates coverage of a visible current control.

This is inside #373's preview acceptance/test scope, not a future product feature.

### Same-class census

The current P3 interaction file was scanned for the same pattern.

Checked:
- every direct `fireEvent.click(...)` followed by its local assertions;
- `clickSubmit(...)` and `pressSubmit(...)` call sites;
- the shared `committed(...)` helper;
- `clickAndCommitNavigation(...)`;
- ordinary navigation helpers.

Result:
- **one** direct click has only the already-idle assertion: Owner Overview Refresh;
- submit helpers had no corresponding idle-only completion case;
- `committed` always includes a caller-supplied concrete assertion;
- `clickAndCommitNavigation` proves an actual navigation start and a new location key;
- ordinary navigation helpers also assert destination and/or rendered current DOM.

The P4 Chromium harness currently visits Owner/Super-admin and Infrastructure, but does not independently exercise the Overview Refresh control.

No second current instance of this exact false-positive class was confirmed.

## Test-shortcut / stale-assertion review

Historical R3/R4 failures were used only as search classes, not as proof.

Rechecked current exact source for:
- internal auth proof shortcuts replacing browser flows;
- router/loader state used as the only proof before a dependent DOM action;
- action result reuse across repeated submits;
- impossible actor/auth methods;
- direct fixture mutation in place of a current user interaction;
- stale keyed forms after revalidation;
- fixed old route/action inventories.

Current P3 mail/account flows use the shared synthetic inbox/browser-visible product paths rather than the old internal proof helper shortcut.
Repeated password attempts require a new action result.
Cross-actor transitions synchronize public guest state and current signed-in DOM before protected navigation.
Paging tests assert unique rendered rows across pages.

Apart from B10-F01, no additional current-task false-positive assertion was confirmed in this block.

## Execution boundary

This is a **source review**, not a fresh exact-head runtime result.

Per current review order:
- no coordinator CI was launched;
- no Chromium acceptance was launched;
- no correction is handed off before B13.

## Next block

B11 — Browser acceptance and anti-drift source/harness review.

No correction handoff before B13.
