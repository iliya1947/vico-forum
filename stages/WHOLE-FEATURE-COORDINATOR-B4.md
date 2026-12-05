# Whole-feature coordinator review — B4 runtime lifecycle and isolation

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B4:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B4 SOURCE PASS.**

Confirmed new current-task findings in B4: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin URL matching the real wildcard forum 404 route bypasses the Pages address boundary.

Fresh current-head CI/browser execution was not launched.

## 1. Boot ownership and import order

The public embedded entry installs the preview resource transport before dynamically importing the P3 runtime/product route modules.

That ensures module-level fetch/XHR captures are owned by the preview boundary rather than the native hosted document.

The transport refuses a duplicate full-preview owner on the same Window and fails closed for a captured fetch after disposal.

## 2. Reset / actor / scenario replacement

Controller restart:
- dispatches `pagehide` to the current iframe before replacing it;
- clears ready/locale/mail controller state;
- updates selection;
- increments `boot.generation`.

The iframe is keyed by `boot.generation`, so even a reset with identical actor/scenario/path creates a fresh iframe/document and executes a new boot. Reset is not merely a teardown of the old runtime.

Each embedded boot reconstructs:
- a fresh raw fixture baseline;
- a fresh P2 auth/domain flow;
- a fresh router;
- fresh attachment/download registries;
- fresh synthetic mail inbox.

Actor/scenario changes therefore do not reuse mutable P2 controller state from the old generation.

## 3. Runtime disposal

P3 `dispose()` is idempotent and closes:
- synthetic mail inbox;
- pagehide listener;
- controller message listener;
- router subscription;
- theme subscription;
- provider-navigation port;
- Pages/history/browserAddress adapter;
- Data Router;
- React root;
- resource transport/fetch/XHR;
- attachment object-URL registry;
- protected download object-URL registry;
- document/head adapter.

The outer boot owner also aborts the boot signal and disposes the transport. Double disposal is intentionally harmless.

If reset/pagehide occurs during route-module import, the boot AbortSignal is checked before runtime composition and the old transport is already disposed/fail-closed.

## 4. BFCache boundary

A persisted `pagehide` does not dispose the live runtime; this preserves the same document for BFCache.

A non-persisted `pagehide` disposes it.

The prior independent Chromium R4 run explicitly exercised a real BFCache restoration followed by a product action and the ordinary teardown path. The relevant BFCache/pagehide ownership logic is unchanged since that executed exact.

## 5. Fetch/XHR generation isolation

The full-preview transport owns an AbortController per request.

On reset/dispose:
- old requests are aborted;
- XHRs are aborted;
- old generation IDs cannot dispatch into a replacement generation;
- a handler resolving late after abort cannot follow a redirect;
- a module-captured stale fetch cannot fall through to Pages/backend or into a new generation.

Existing unit tests explicitly cover dispose, remount, reset, stale captured fetch/XHR and late handler completion.

## 6. Browser-address and provider-navigation single owners

`installBrowserAddress` and `installProviderNavigation` both enforce one active owner.

Their restore callbacks remove only themselves:
- an old generation cannot remove a different generation's installed owner;
- disposal returns production/native behavior only when the disposing generation still owns the port.

Pages adapter also unsubscribes router/history listeners and restores `router.createHref`.

## 7. Controller ↔ iframe trust boundary

Controller accepts messages only when:
- origin equals the current hosted origin; and
- `event.source` is the current iframe's `contentWindow`.

Embedded runtime accepts controls only when:
- origin equals its boot origin;
- source is exactly `window.parent`;
- it is actually embedded.

Paths are validated before navigation.

Because reset replaces the iframe by generation key, delayed messages from an old contentWindow fail the controller's source check. Runtime also sets `disposed = true` before removing listeners, so late local publications are suppressed.

## 8. Synthetic mail lifecycle

The new mail bridge added after the prior R4 Chromium run was reviewed separately.

Inbox lifetime is one embedded runtime:
- only accepted canonical auth mail enters it;
- controller receives opaque IDs/recipient/purpose only;
- a replacement mail invalidates the prior same-recipient/purpose ID;
- `clear()` removes all IDs/paths;
- runtime dispose clears the inbox;
- controller restart clears displayed summaries;
- proof-bearing paths are never published as controller/share path.

Unit coverage checks all five purposes, replacement, foreign-origin rejection and clear.

## 9. Theme state

Theme preference is intentionally browser-wide product state, not fixture/private actor state.

Theme subscriptions remove:
- custom preference event;
- storage event;
- media-query listener.

Controller/runtime synchronize theme through source/origin-checked messaging. Reset preserving the selected theme is expected behavior.

## 10. Product-side async cleanup relevant to preview teardown

Current product effects used by the preview were checked for cleanup:
- online presence interval + visibility listener;
- complaint activity interval + visibility listener;
- attachment XHRs;
- editor mention debounce/fetch AbortController;
- editor media-query listener;
- editor form listeners.

Runtime transport disposal provides the final abort fence for any in-flight local HTTP still pending during React unmount.

The delayed preview capability clears its timer and abort listener when its request signal is aborted.

## 11. Browser cleanup evidence

The P4 acceptance source includes explicit teardown probes for:
- delayed attachment XHR abort during pagehide;
- pending delay timer cleanup;
- restoration of original fetch/XHR;
- zero live Blob URLs at runtime teardown;
- emptied React root;
- preservation of unrelated localStorage;
- fresh guest/member generation not inheriting old private forum/editor state;
- controller Reset performing teardown before iframe replacement.

Those lifecycle mechanics were already executed successfully in the prior R4 Chromium review. Current mail additions did not change the teardown core and were separately source-reviewed here.

## 12. Scope boundary

B4 does not claim detailed per-reference Blob lifetime correctness while a runtime remains alive; that belongs to B8 and will be reviewed there.

Likewise fixture/capability semantic integrity belongs to B5.

## Execution boundary

B4 is **SOURCE PASS**. Current exact has not received fresh CI/browser execution after the latest correction sequence.

## Next block

B5 — fixture model, identities and typed capability coverage.
