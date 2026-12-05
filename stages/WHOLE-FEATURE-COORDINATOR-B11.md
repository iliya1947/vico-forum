# Whole-feature coordinator review — B11 browser acceptance and anti-drift

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B11 SOURCE PASS. Fresh exact-head runtime evidence remains pending.**

Confirmed new current-task findings in B11: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime and remain live after published presentation replacement/removal/Hide until whole-runtime dispose.
- **B10-F01** — the Owner Overview Refresh interaction test can pass without proving a new route read or fresh observable snapshot.

No coordinator CI or browser acceptance was launched during this block.

## Scope and authority

B11 follows the finite review map and canonical PLAN P4 boundary.

The P4 preview-specific browser gate requires:
- real Chromium against the built preview artifact under a Pages-like project subpath;
- no backend dependency;
- EN/RU/HE and RTL;
- desktop/mobile;
- auth/private/Owner;
- editor, complaints and attachments;
- deep link/new tab/refresh/Back/Forward/hash;
- reset/actor race/abort/cleanup;
- failure on unexpected backend-like network;
- one-off isolated anti-drift proof that ordinary shared route/UI/handler changes propagate without a second preview screen/router implementation.

The broader final UI/UX product acceptance matrix additionally requires an intermediate/tablet viewport, zoom/reflow, reduced motion and wider visual/accessibility evidence. That is a separate real-runtime/product acceptance gate. GitHub Pages preview explicitly does not substitute for it.

## Static host and network boundary

`tests/browser/ui-preview-p4/host.py` serves only the built artifact below
`/preview-sandbox/`.

It has:
- no SPA fallback;
- no application route handling;
- no Worker/API proxy;
- no database/provider backend.

The Chromium harness independently intercepts browser requests:
- permits only same-origin artifact entry/index/assets GETs;
- records and aborts any other HTTP request;
- records and closes WebSockets;
- fails each completed case if a page error or unexpected network request was observed.

The separate BFCache context remains passive enough to test the native browser cache path while independently recording non-artifact HTTP/WebSocket traffic. Browser-local Blob GETs are the only explicit non-HTTP resource exception.

No path was found where a real backend-like request could silently satisfy a preview interaction.

## Current Chromium harness census — 9 connected cases

### 1. Pages navigation and document history

`pages-deep-link-refresh-new-tab-back-forward` checks:
- direct virtual path with query/hash;
- document reload;
- shared product Link href through the Pages build-key codec;
- middle-click/new document;
- ordinary click;
- Back/Forward;
- below-fold permanent post anchor and scroll restoration;
- relative and absolute application fetch/XHR resolution;
- generated HTTP 405 as an HTTP result rather than a transport failure.

### 2. Native BFCache

`inter-document-bfcache-restores-live-runtime` uses real inter-document history with BFCache enabled.

After POP it does not accept restored DOM alone: it submits the original Watch control and proves the mounted runtime still executes the real action.

### 3. Locale, direction and responsive preview

`en-ru-he-mobile-rtl-real-watch-form` covers:
- EN at 1440px;
- RU at 390px;
- HE at 390px;
- document `lang` / `dir`;
- real localized Watch interaction;
- horizontal-overflow guard.

The outer controller separately selects its real `mobile` viewport and proves a 390px iframe.

The controller also exposes `tablet` at 768px, but PLAN P4 does not require tablet as part of this preview-specific acceptance gate. The required intermediate/tablet product acceptance remains in `docs/UI_UX_PASS.md`; therefore its absence from P4 is not classified as a #373 defect.

### 4. Pages-safe guarded aliases

`guarded-redirect-alias-click-copy-new-tab` authors links through the real editor and checks guarded redirect aliases through:
- generated public href/build key;
- left/middle new-document navigation;
- copy/paste/direct reopening.

### 5. Editor, keyboard/focus and native attachment resources

`editor-modes-keyboard-upload-publish-image-text-download` exercises:
- source focus;
- Simple/Advanced round-trip;
- Split presentation;
- Fullscreen/Escape;
- real XHR draft upload;
- draft removal and Blob revocation;
- real publication;
- authored route link/new tab;
- code clipboard;
- permanent-link clipboard;
- native download filename and exact bytes;
- Blob text preview;
- browser-decoded image.

### 6. Auth/private/Owner/inactive

`canonical-auth-private-settings-owner-inactive` covers:
- guest private denial;
- canonical email sign-in;
- private Bookmarks;
- sign-out and document refresh;
- member denial of Owner surface;
- exact Owner Overview/Infrastructure placeholder;
- real Privacy save;
- inactive account with read surface but no reply editor.

### 7. Complaints

`complaint-submit-review-note-decision` reaches:
- actual report submission;
- visible confirmation;
- Owner review note;
- stale Decision recovery;
- final Decision submit and rendered reasoning.

### 8. Fault, abort, cleanup and actor isolation

`fault-pending-xhr-abort-dispose-blob-cleanup-actor-reset` checks:
- attachment bucket unavailable presentation;
- real delayed upload capability;
- disposal while the request is in flight;
- XHR abort;
- timer cancellation;
- stale captured fetch rejection after disposal;
- runtime Blob cleanup;
- fetch/XHR restoration;
- React-root teardown;
- preservation of unrelated origin storage;
- fresh guest/member instance without abandoned upload/reply state.

### 9. Final outer controller

`controller-build-key-share-source-locale-theme-viewport-reset-pending-actor` checks:
- malformed/ambiguous bootstrap rejection;
- source SHA and current build key;
- current virtual path;
- locale switching;
- theme controller ↔ product synchronization;
- real mobile iframe viewport;
- stale saved build-key recovery;
- document reload;
- Owner actor switch;
- shipped Admin Users multi-page baseline;
- reset-driven disposal during delayed work;
- guest protected route;
- browser-visible synthetic auth-mail flow through real product controls:
  password reset, registration/resend/verification/sign-in,
  Owner password creation and both email-change confirmation phases;
- mail/reset state cleanup.

## Anti-drift experiment

The canonical PLAN requires a **one-off isolated anti-drift experiment**, not a permanent CI mutation test.

`tests/browser/ui-preview-p4/anti_drift.py` satisfies that design:
- creates a disposable detached worktree;
- changes only shared product route/UI/action sources;
- adds one ordinary route only through `app/routes.ts` plus the route module;
- changes a shared Watch button;
- changes a shared product Link;
- changes the canonical Watch handler;
- rebuilds the unchanged preview;
- proves the new route loader/action/meta/middleware/ErrorBoundary and shared control/handler/link changes in Chromium;
- verifies controller path/share propagation and history behavior;
- asserts zero preview screen/router edits;
- removes the worktree.

Historical exact execution on the implementation lineage recorded the experiment PASS with `preview_edits=0`.

That evidence remains materially applicable to the current generic anti-drift claim because the later `806f5454… → 9206ffe5…` corrections did **not** change:
- `anti_drift.py`;
- `app/routes.ts`;
- `app/root.tsx`;
- route manifest/module generation;
- route adapter;
- the Watch product control/handler;
- the shared profile Link surface used by the experiment;
- the final preview Vite route-generation path.

The later changes are scoped to relative HTTP/error normalization, attachment lifetime/presentation and the browser-visible synthetic-mail bridge/controller. Those changes do not create a second route/UI/action registration layer.

Therefore a second one-off anti-drift experiment is not required merely because the head advanced. A fresh exact-head Chromium acceptance remains required later for the changed runtime behavior.

## Permanent anti-drift guards

The one-off experiment is complemented by permanent source/build checks:
- route descriptors derive from `app/routes.ts`;
- generated route modules derive from those descriptors;
- unsupported runtime route exports fail closed;
- capability/context inventory is source-checked;
- browser build graph rejects forbidden Node/Cloudflare/pg/Hyperdrive reachability and emitted external imports;
- runtime browser acceptance fails on unexpected backend-like network.

No permanent snapshot of whole product markup or duplicate preview router list was found.

## Existing findings visible from B11

B11 does not create duplicate findings for already established defects, but their correction acceptance needs browser coverage:

- **B2-F01:** current P4 guarded-alias tests cover known aliases, not an authored same-origin wildcard forum-404 URL. The eventual B2 correction must add browser proof that this class stays on the Pages boundary.
- **B8-F01:** current P4 proves draft Blob release and whole-runtime disposal, but not published Blob release after published presentation replacement/edit removal/Hide. The eventual B8 correction must add a browser lifecycle assertion for the corrected published reference.
- **B10-F01:** current P4 visits Owner Overview but does not independently exercise its Refresh link; B10 remains a P3 test-validity finding until corrected with a non-vacuous observable result.

These are regression obligations of the existing findings, not additional B11 IDs.

## Fresh runtime evidence

The current exact implementation head has not received a fresh coordinator Chromium/CI run in this whole-feature cycle.

This is intentional under current AGENTS.md:
- source review B1–B13 must finish;
- current-task findings must be corrected;
- the corrected stable exact head must complete coordinator re-review and independent review;
- only then may coordinator CI/acceptance run.

Historical browser results and source inheritance support this source review but are not presented as current-head runtime PASS.

## B11 verdict

**SOURCE PASS. No new B11 current-task finding.**

The browser/anti-drift architecture and current source harness cover the PLAN P4 preview-specific gate. Fresh execution remains a later required gate, and the three already-open whole-feature findings remain blocking.

## Next block

B12 — P5 cutover, workflows and production-default blast radius.

No correction handoff before B13.
