# R6 — Runtime lifecycle, isolation and controller

Implementation PR: **#373**  
Exact implementation head: **9206ffe586479c1149f4409e4222490507a78136**  
Current main baseline: **a990bff7d1f41933733c8d6cbcee2d66f7286b6d**

## Verdict

**R6 COMPLETE / HOLD — one confirmed current-task defect class: R6-F01.**

R6 was checked anew from the current exact implementation source. Previous B1–B13 material was not used as evidence.

Coordinator CI/Chromium was **not executed**. Existing unit/browser tests were inspected as source only; runtime execution remains behind the later independent-review gate.

## 1. Scope and census

R6 covered the complete lifecycle/controller surface required by the full-review plan:

- bootstrap ordering before product/auth imports;
- fetch/XHR installation ownership and remount protection;
- dispose ownership;
- request generation fencing;
- request/timer/subscription cleanup;
- attachment/download object-URL cleanup;
- Reset;
- actor/scenario replacement;
- locale/theme/viewport controller behavior;
- iframe controller origin/source boundary;
- stale private state;
- preview-specific persistent state;
- controller separation from ownership/permissions/action results.

Primary implementation inspected:
- app/ui-preview/main.tsx
- app/ui-preview/controller.tsx
- app/ui-preview/p3/runtime.ts
- app/ui-preview/p3/request-lifecycle.ts
- app/ui-preview/p3/scenarios.ts
- app/ui-preview/p3/preview-mail.ts
- app/ui-preview/p3/provider-navigation.ts
- app/ui-preview/p3/resource-download.ts
- app/ui-preview/p0/resource-transport.ts
- app/ui-preview/p0/xhr-transport.ts
- app/ui-preview/p0/pages-location.ts
- app/ui-preview/p0/attachment-urls.ts
- app/ui-preview/p0/document.ts
- app/ui-preview/p1/main.ts
- app/ui-preview/p0/main.ts
- app/browser-address.ts
- app/auth/provider-navigation.ts
- app/theme.ts
- app/forum/resource-download-link.tsx
- app/forum/attachment-url.tsx
- app/ui-preview/p2/session-context.ts
- app/ui-preview/p2/scenario-profile.ts

Current browser timer/subscription consumers were also checked:
- app/forum/online-presence-heartbeat.tsx
- app/complaints/queue-view.tsx
- app/profile/lifecycle-control.tsx
- app/forum/markdown-editor.tsx
- app/forum/content-generation-controls.tsx

Applicable tests/harness source inspected:
- p0/resource-transport.test.ts
- p0/xhr-transport.test.ts
- p0/pages-location.test.ts
- p0/attachment-lifetime.test.tsx
- p0/document.test.ts
- p3/preview-mail.test.ts
- p3/provider-navigation.test.ts
- lifecycle-relevant sections of p3/forum-interactions.test.tsx
- lifecycle/controller sections of tests/browser/ui-preview-p4/check.py

Exact upstream React Router **8.3.1** ScrollRestoration implementation was checked from the official remix-run/react-router tag because storage ownership is material to R6.

## 2. Bootstrap and transport installation

Confirmed:

1. Embedded app bootstrap parses only the preview bootstrap/codec before product loading.
2. installPreviewResourceTransport() runs before dynamic import of p3/runtime.
3. p3/runtime is the module that imports product auth/navigation/routes/UI graph, so module-level product clients cannot capture the native pre-preview fetch first.
4. P1 transport installation has a per-Window ownership guard. A second full transport installation throws instead of nesting wrappers.
5. Existing tests prove duplicate installation leaves the owned fetch/XHR identities intact, dispose is idempotent, and a fresh remount receives fresh wrappers.

No current R6 defect was found in bootstrap ordering or wrapper stacking.

## 3. Dispose ownership and global ports

The current global seams use identity-aware ownership:

- fetch restores original fetch only when host.fetch is still this wrapper;
- XHR restores original XMLHttpRequest only when the host still owns this facade;
- browserAddress restores native address only when the installed port is still the same port;
- provider navigation clears its singleton only when the current owner is the installed callback.

Runtime dispose is idempotent and removes its message/pagehide listeners, router subscription, theme subscription, provider-navigation port, Pages adapter, router/root, transport, attachment URLs, protected-download URLs and document head nodes.

No current same-runtime second owner was found for router.createHref or document presentation; hypothetical future layering is not a current-task finding.

## 4. Generation and stale work

Two current generation mechanisms are present:

1. Full transport reset increments its generation, aborts active fetch/XHR, replaces handler/modules/context without replacing captured wrapper identities, and blocks queued/late old-generation dispatch.
2. Public controller Reset/actor/scenario replacement increments iframe React key generation and destroys the old browsing context after dispatching pagehide. The old embedded runtime therefore cannot share P2 state, module singletons or route state with the replacement.

main.tsx installs its pagehide cancellation before dynamic runtime import, so Reset during unfinished boot still aborts/disposes the already-installed transport. mountP3Runtime additionally checks the bootstrap AbortSignal after generated route imports before mounting the router.

Controller state clears ready locales and synthetic mail on restart. Late child messages are accepted only when event.source is the **current iframe contentWindow**, so a detached old iframe cannot publish path/theme/mail into the replacement controller after frame replacement.

No stale-generation current-task defect was confirmed.

## 5. Requests, timers and subscriptions

Confirmed cleanup paths:

- full transport owns AbortControllers for active local fetch;
- XHR facade tracks active requests and aborts them on reset/dispose;
- Router dispose owns screen navigation/load cancellation;
- request middleware finalizes request-attempt scope in finally;
- delayed attachment scenario owns one request-bound timer and removes it on resolve/abort;
- protected ResourceDownloadLink owns an AbortController and aborts it on unmount;
- runtime root unmount triggers product effect cleanup;
- presence heartbeat clears interval + visibility listener;
- complaint activity clears interval + visibility listener; its final fire-and-forget send is immediately inside the still-owned transport and is aborted by following transport dispose if still active;
- Owner deactivation aborts its active request on unmount and clears its timeout in finally;
- Markdown mention lookup clears its timeout and aborts its request on effect cleanup;
- content-generation polling clears its timeout on effect cleanup.

The editor's zero-delay publication replay is guarded by the connected form/current editor scope before replay; the controller Reset also removes the iframe browsing context immediately after synchronous old-runtime disposal. No stale UI/write path from that callback was confirmed.

## 6. Object URL lifecycle at runtime boundary

R6 checked runtime-level cleanup, not the finer per-consumer lifetime that belongs to R11.

Confirmed:

- createPreviewAttachmentUrls.dispose() revokes every still-owned attachment object URL and clears maps/leases;
- createP3ResourceDownload.dispose() revokes every still-owned protected download object URL;
- LocalDownload aborts an in-flight resource download on unmount;
- controller Reset causes old root unmount plus both object-URL registries to dispose;
- P4 acceptance source instruments URL.createObjectURL/revokeObjectURL and explicitly expects zero live object URLs after synthetic pagehide disposal;
- P1 diagnostic reset retires the previous attachment generation only after replacement URLs are installed.

Published attachment URLs intentionally remaining alive until whole-runtime dispose are not reclassified here; final-consumer lifetime is the separate R11 matrix.

## 7. Controller: actor, scenario, locale, theme and viewport

Confirmed:

- actor/scenario controls recreate the iframe environment rather than mutating product role/permission props;
- each embedded runtime constructs a fresh raw baseline and P2 auth/session flow for the selected actor/scenario;
- locale uses ordinary virtual router navigation and preserves path/query/hash suffix;
- locale options come from current locale-boundary loader data and are cleared during restart;
- theme uses the shared production theme preference functions inside the iframe and controller mirrors real theme changes;
- viewport changes iframe width only: desktop, 768px tablet, 390px mobile;
- Reset keeps controller-selected path/theme/viewport while rebuilding runtime data, consistent with transient-state reset rather than origin-wide storage deletion.

The controller source contains no direct role/grant/ownership flags and does not manufacture actionData/action results.

## 8. Iframe boundary and private state

Child → parent messages require both:
- event.origin === current preview origin;
- event.source === current iframe contentWindow.

Parent → child control messages use the exact origin as targetOrigin. Embedded runtime also requires event.source === window.parent and rejects standalone/self messages.

Synthetic mail publishes only opaque ID + recipient + canonical purpose. Proof-bearing paths remain inside the runtime inbox; controller path publication refuses token-bearing credential locations.

Actor replacement creates a fresh iframe/P2 flow. Existing browser harness source verifies that a fresh Guest does not inherit previous member/Owner private UI or abandoned attachment state.

No second current R6 isolation defect was confirmed.

## 9. Preview-specific persistent-state census

Current preview-owned persistent keys/markers were censused from the exact PR diff and runtime source.

### Production/user preference state — intentionally preserved

These are **not preview-specific** and PLAN §12 says they use production mechanisms:
- vico-theme
- per-account editor preference keys
- normal product/admin browser preferences

Reset must not clear all origin storage; existing browser harness deliberately proves an unrelated localStorage key survives cleanup.

### Preview-specific history state

Pages adapter uses iframe history.state field:
- vicoPreviewScrollEntry

It belongs to the current iframe history. Full controller Reset replaces the iframe browsing context, so this field does not provide a persistent cross-generation store.

### Preview-specific sessionStorage

Runtime mounts React Router ScrollRestoration with:
- storageKey = **vico-preview-scroll-positions**

React Router 8.3.1 useScrollRestoration reads this key from sessionStorage and writes saved positions to the same key on pagehide.

There is **no removeItem/cleanup for this key** in runtime dispose, controller Reset, Pages adapter dispose or other current preview cleanup.

This is R6-F01.

## 10. R6-F01 — Reset does not clear its preview-specific scroll sessionStorage key

**Classification:** current #373 task defect.

PLAN §12 explicitly requires:

- Preview-specific keys are isolated.
- Reset clears only its own keys and runtime state, not all data of the origin.

The current runtime explicitly owns the sessionStorage key **vico-preview-scroll-positions** through React Router ScrollRestoration, but Reset/dispose never removes it.

This is a real persistent state surface, not a hypothetical future key: exact React Router 8.3.1 source reads the configured key on mount and writes it on pagehide.

A BFCache pagehide is specifically allowed to keep the runtime alive; ScrollRestoration still saves its positions. A subsequent controller Reset rebuilds the iframe but does not delete this same-origin preview session key, so the replacement generation can read state owned by the previous generation.

The existing P4 cleanup harness proves that unrelated localStorage survives and that timers/transports/Blob URLs are cleaned, but it does **not** assert deletion of the preview scroll sessionStorage key.

**Required correction evidence later:**
- Reset/dispose removes preview-owned scroll persistence without clearing unrelated/product storage;
- fresh actor/scenario generation cannot read the retired generation's preview scroll cache;
- ordinary in-generation Back/Forward scroll restoration remains functional;
- BFCache behavior remains correct;
- production theme/editor/admin preference keys remain untouched.

### Same-class census

No second current preview-specific persistent key requiring explicit Reset cleanup was confirmed.

- vicoPreviewScrollEntry is iframe history state and dies with the iframe generation.
- vico-theme/editor/admin keys are production/user preference state and intentionally survive.
- outer controller URL selection is controller state/share state, not hidden preview storage.

Therefore R6 has **one** confirmed current-task defect class.

## 11. Test/fixture validity for R6

Existing source evidence is meaningful for:
- duplicate transport prevention;
- reset generation abort;
- stale captured fetch fail-closed behavior;
- XHR abort/dispose;
- draft object-URL release;
- document adapter head cleanup;
- provider navigation ownership;
- synthetic mail clear;
- browser Reset restoring fetch/XHR, cancelling delayed timer, revoking object URLs, unmounting root, preserving unrelated storage;
- actor replacement with no stale private/upload state;
- controller locale/theme/viewport/reset flows.

Gap confirmed with R6-F01: no current test asserts preview-specific scroll sessionStorage cleanup across Reset/BFCache.

Actual unit/browser execution is deliberately not claimed in R6.

## 12. Reverse R6 gap audit

| R6 class | Result |
|---|---|
| transport before product/auth imports | covered |
| no nested fetch/XHR wrapper | covered |
| dispose ownership | covered |
| reset/remount wrapper identity | covered |
| generation fencing | covered |
| active fetch cancellation | covered |
| active XHR cancellation | covered |
| request timer cancellation | covered |
| product interval/listener cleanup | covered |
| product timeout cleanup/guards | covered |
| router/root subscriptions | covered |
| attachment object URLs at runtime dispose | covered |
| protected-download object URLs | covered |
| Reset | covered; **R6-F01** |
| actor switch | covered |
| scenario switch | covered |
| locale | covered |
| theme | covered |
| viewport | covered |
| iframe origin boundary | covered |
| iframe source boundary | covered |
| stale private data | covered |
| preview-specific storage | covered; **R6-F01** |
| controller permission/result separation | covered |
| current-task findings | **1 class** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 13. Closure

R6 source scope is complete on exact #373 head **9206ffe586479c1149f4409e4222490507a78136**.

Block verdict: **HOLD on R6-F01**.

No correction handoff is authorized. R4-F01, R5-F01, R5-F02 and R6-F01 remain recorded while the new review continues. The complete package is formed only after R18.

**STOP before R7.**
