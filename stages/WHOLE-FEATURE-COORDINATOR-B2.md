# Whole-feature coordinator review — B2 URL, navigation, Pages codec and history

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B2:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B2 HOLD.**

Confirmed current-task findings in B2: **1**.

No correction handoff is made yet. Per current AGENTS.md and the developer's whole-feature instruction, Mira continues B3–B13 and will hand off the complete confirmed current-task finding set in one package.

## B2-F01 — authored same-origin wildcard URL bypasses the Pages address boundary

Classification: **current-task defect**.

### Contract

PLAN §9.1 requires:
- internal virtual URLs to remain ordinary forum paths;
- public/copy/new-tab hrefs to use the Pages bootstrap codec;
- native same-origin anchors / reloadDocument to pass through the same address boundary;
- external/mailto/download links to remain native;
- no feature-specific URL table.

The actual product has a real wildcard document route:
- `routes/not-found` at `*`;
- its loader throws the canonical 404;
- its `ErrorBoundary` is the shared `ForumRouteError`.

That route is part of the current generated route tree and P3 route inventory.

### Actual behavior

`ForumMarkdown` presents authored anchors through `browserAddress().linkHref(href)`.

In preview, `linkHref` delegates to `previewScreenLinkHref`.

`previewScreenLinkHref`:
1. resolves the authored URL against the current virtual address;
2. matches the generated route tree;
3. leaves a same-origin target unchanged when the matched leaf has no Component/element and does not declare `handle.documentNavigation === true`.

The wildcard `routes/not-found` has:
- no component;
- no element;
- no `documentNavigation` handle.

Therefore an authored current-origin URL such as `/en/missing-page` matches the real wildcard route but is returned unchanged instead of being encoded through `codec.href(...)`.

On GitHub Pages, a native/new-tab/copy navigation to that root-absolute URL leaves the preview entry rather than opening the real forum wildcard/error boundary. Relative authored missing URLs can likewise resolve against the physical Pages document instead of the virtual forum document after being returned unchanged.

Expected product behavior is the forum's canonical 404 screen on the generated wildcard route.

### Scope census for the same class

Loader-only document/navigation entries were checked:

- locale negotiation `/` — handled by the explicit root-path branch;
- `post-edit` compatibility alias — declares generic `handle.documentNavigation = true`;
- `admin-user` compatibility alias — declares generic `handle.documentNavigation = true`;
- wildcard `routes/not-found` — missing document-navigation classification and exhibits the defect.

Other loader-only/action-only entries inspected in this class are real resources/API routes and correctly remain native/resource URLs.

The defect is therefore bounded to the wildcard document route class rather than a failure of all native links.

### Missing test evidence

Current unit/browser acceptance covers:
- known authored application screen links;
- guarded loader-only aliases;
- external/mailto/asset/resource preservation;
- click/middle-click/copy-paste for guarded aliases;
- canonical direct 404 navigation through the controller/router.

It does **not** cover an authored same-origin URL whose generated match is the wildcard forum 404 route.

This explains why the existing checks can pass while the contract remains violated.

## Other B2 checks

### Pages codec

Source review confirms:
- project base derives from the actual hosted entry;
- actor/scenario/build token validation;
- duplicate/unknown bootstrap field rejection;
- virtual query/hash round trip;
- current build key canonicalization of stale/build-less saved URLs;
- no hard-coded repository/project pathname.

### React Router href seam

The adapter overrides the public `router.createHref` only. Normal Router navigation continues to use virtual targets.

Current unit evidence covers relative `Link` output through the codec while router matching remains virtual.

Current native `reloadDocument` use is an ordinary React Router Link, so its rendered href crosses the same `createHref` seam; no feature-specific route patch exists.

### Native hash and proof scrubbing

The shared `browserAddress` port preserves production defaults and in preview:
- reads the virtual address;
- converts copy/native hrefs through the codec;
- performs history replace without Data Router revalidation;
- exposes same-route hash observation.

Credential verification/reset/password-create/email-change consumers use that common port.

Current source/unit/browser evidence covers:
- capture + immediate proof scrub;
- no proof in controller/share URL after scrub;
- subsequent same-route mail proof delivery;
- native same-document hash canonicalization;
- no accidental reintroduction of a scrubbed proof by a same-path router publication.

### Browser history / scroll / BFCache

The Pages adapter:
- mirrors virtual PUSH/REPLACE into hosted history;
- translates POP into virtual replace navigation;
- fences overlapping POP completion;
- keeps per-browser-entry scroll keys;
- preserves Back/Forward entry count;
- canonicalizes native document fragments back into the virtual path.

P4 browser acceptance contains explicit scenarios for:
- deep link + refresh;
- new tab from generated public href;
- Back/Forward;
- permanent virtual hash and scroll restoration;
- overlapping delayed POP;
- inter-document BFCache restore followed by a real product action.

Those were executed successfully on the earlier reviewed/executed exact. Current-head source changes in this area were separately inspected; fresh current-head browser execution is not claimed.

### Controller / share / locale

The controller:
- keeps actor/scenario/path/build in canonical public/share state;
- removes only `embed` from share links;
- uses active locale registry values rather than a fixed locale universe;
- preserves path suffix/query/hash across locale changes;
- validates manual path navigation;
- keeps controller and iframe path synchronized through origin/source-checked postMessage.

P4 authored checks include stale build-key recovery, controller share URL, locale switch, deep path/hash and iframe/source synchronization.

### Provider navigation

The local Google-provider completion accepts only the local canonical callback, rejects foreign/API destinations, follows one local callback through the installed transport and hands the resulting ordinary virtual destination back to the same router.

No external provider navigation is introduced by B2.

## Execution boundary

Fresh current-head CI/acceptance is not launched at this checkpoint.

B2 verdict is based on current exact source plus applicable previously executed evidence for unchanged surfaces. The confirmed B2-F01 source defect alone is sufficient for HOLD regardless of runtime execution.

## Next block

B3 — local HTTP, Static Handler and XHR.
