# R4 — Pages URL/address boundary, navigation and history

Implementation PR: **#373**  
Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main baseline: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Verdict

**R4 COMPLETE / HOLD — one confirmed current-task defect class, two same-class instances.**

Canonical R4 source scope from `stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md` was checked anew. No B1–B13 result was used as evidence.

Coordinator Chromium/CI was **not executed** in this block. The applicable browser harness was inspected as source only; actual runtime gates remain blocked until the full R0–R18 coordinator review and independent PASS.

## 1. Method and census boundary

The address census covered:

- React Router `Link` / `NavLink`;
- React Router `Form` / `fetcher.Form` and action targets;
- relative links;
- native anchors;
- `reloadDocument`;
- copy/open/new-tab/share paths;
- redirects;
- resource/download/external/mailto paths;
- wildcard/not-found;
- query/hash;
- locale changes;
- Pages project subpath;
- controller actor/scenario/path/embed/build parameters;
- deep link/refresh/Back/Forward/BFCache;
- stale history race;
- controller ↔ embedded virtual-path synchronization.

Repository-wide consumer census was done by combining the complete #373 patch with repository code search for unchanged runtime consumers. Every changed candidate returned by repository search was re-fetched from exact #373 head before drawing a conclusion. Core address, controller, runtime, path-helper and test/harness files were read directly from exact #373 head.

## 2. Address seam and Pages codec

Reviewed:
- `app/browser-address.ts`;
- `app/ui-preview/p0/pages-address.ts`;
- `app/ui-preview/p0/pages-location.ts`;
- `app/ui-preview/p3/scenarios.ts`;
- `app/ui-preview/controller.tsx`;
- `app/ui-preview/main.tsx`;
- `app/ui-preview/build-key.ts`;
- `app/ui-preview/p3/runtime.ts`.

Confirmed:
1. Product virtual URLs remain `/:locale/...`; Pages placement lives outside the route tree.
2. Pages base is derived from the actual hosted entry URL, not a hard-coded repository name.
3. Bootstrap encodes `embed/path/actor/scenario/build`; product query/hash stay inside `path`.
4. Virtual paths reject non-absolute paths, protocol-relative forms, backslashes and ASCII controls.
5. Controller/embedded parsing rejects unknown fields, duplicate fields and identity mismatches.
6. Actor/scenario/build syntax is bounded and validated.
7. A syntactically valid stale build key may restore an old saved URL, while newly emitted href/history/share uses the current bundle key.
8. Malformed/duplicate build values fail closed.
9. Codec round-trip preserves product pathname/search/hash under arbitrary Pages project subpaths.
10. Root/project-subpath forms are both covered by the codec source tests.

## 3. React Router navigation and forms

The address behavior was compared with the exact upstream **`react-router@8.3.1`** implementation.

### Links / NavLinks

- `pages-location.ts` overrides the router's public `createHref` with the Pages codec.
- React Router `Link` resolves the virtual target first and then asks the navigator for its href.
- Therefore ordinary left click remains SPA/router navigation while rendered href supports copy/open/middle-click/new document through the Pages bootstrap.
- Relative authored screen links are resolved against the current virtual URL before classification.

### reloadDocument

Current runtime occurrence: `app/admin/overview.tsx`.

Exact React Router 8.3.1 source confirms that `reloadDocument` disables SPA click interception but still renders the href obtained from the navigator. Since the preview navigator uses the codec, the current Admin Retry document navigation remains Pages-safe.

Current `<Form reloadDocument>` occurrences: **0**.

### Form / fetcher.Form

Exact React Router 8.3.1 source confirms that, without `reloadDocument`, `<Form>` intercepts submit with `preventDefault()` and routes through `useSubmit`; `fetcher.Form` uses the same router submission surface without navigation.

All current React Router form/fetcher targets remain virtual route targets. The preview is client-mounted, so there is no pre-JS rendered form window in which these forms could perform an unintended physical Pages POST.

### Native forms

The current native-form consumers were checked directly:
- account email/security;
- password creation;
- sign-in/sign-up;
- forgot/reset password;
- resend verification;
- Owner deactivation.

All current native submits call `preventDefault()` before issuing their explicit local fetch/client action. Owner deactivation's visible `action` attribute is therefore not used for document navigation in the mounted preview.

Confirmed native-form address bypasses: **0**.

## 4. Query, hash, locale and browser history

Reviewed implementation and source tests confirm:

1. Virtual search/hash is encoded inside Pages `path`.
2. A real host fragment produced by a native same-document `#fragment` anchor is detected by `hashchange`, folded back into the virtual path and canonicalized to the Pages query form.
3. Existing same-document anchors (skip link, composer, post/reply/solution anchors) therefore stay within the preview address model.
4. Router navigation updates external browser history only after idle committed navigation.
5. New virtual paths push/replace the public Pages URL; same-path state updates preserve the canonical public address.
6. Browser `popstate` decodes the public URL and replays the virtual router location with `replace:true`, avoiding duplicate public history entries.
7. The adapter carries an independent browser-navigation counter so a stale delayed POP completion cannot win after a newer Back/Forward event.
8. Scroll keys are tied to real browser entries and used by Data Router `ScrollRestoration`.
9. Locale switching in the controller replaces the locale segment while preserving product search/hash.
10. Credential proof scrubbing uses the shared address port, preserves React Router history metadata and does not reintroduce the removed token through a later router publication.

## 5. Deep link, refresh, new tab and BFCache source evidence

Read the relevant `tests/browser/ui-preview-p4/check.py` scenarios to the end of their address-specific sections.

The harness source explicitly exercises:
- Pages deep-link bootstrap;
- refresh on a virtual hash target;
- middle-click/new tab on an ordinary router link;
- Back/Forward;
- scroll restoration after Back;
- current build-key assertion on public hrefs;
- real inter-document BFCache restoration in a separate browser context;
- a post-BFCache real Watch form action proving the restored runtime is still live;
- guarded loader-only aliases through authored Markdown;
- native left/middle click and copy/paste of those aliases;
- controller strict duplicate-field rejection;
- locale/path/query/hash controller synchronization;
- stale build-key restore and refresh;
- controller share URL.

These are **source-validity observations only**. They were not executed by Mira in R4 and are not represented as browser PASS.

## 6. Redirect census

Current React Router redirect producers were censused.

Confirmed:
- current product redirects are internal virtual paths/search/hash;
- locale redirects remain virtual;
- notification/profile/settings/admin/create-topic/reply redirects remain virtual;
- the two loader-only compatibility aliases (`post-edit`, `admin-user`) declare `handle.documentNavigation`;
- authored links to those aliases are Pages-encoded before native document opening;
- provider navigation separately validates same-origin callback paths and rejects external/API callback destinations.

Confirmed current external React Router redirect producer: **0**.

Resource-transport redirect semantics belong to R5, but no R4 address-layer external document redirect escape was found.

## 7. Native resources, downloads and external/mailto

Confirmed classifications:
- attachment inline/download/text presentation uses the typed attachment URL provider; preview uses browser-local object URLs rather than physical `/api/...` document navigation;
- complaint evidence uses `ResourceDownloadLink`, which becomes the preview typed download action;
- raw file-like/resource URLs are not converted into screen routes by `previewScreenLinkHref`;
- external origins and `mailto:` remain native;
- controller Share is already a canonical Pages bootstrap URL and intentionally performs a document load;
- profile GitHub URL is constrained to `github.com` and remains external.

No current resource/download/external/mailto URL was incorrectly converted into a virtual screen route.

## 8. Controller generation and message synchronization

Controller messages require both current origin and the current iframe's `contentWindow`.

Restart/actor/scenario change:
- synchronously dispatches `pagehide` to the old embedded runtime;
- the old runtime disposes router/subscriptions/address port;
- increments `boot.generation`;
- renders `<iframe key={boot.generation} ...>`, replacing the iframe element/browsing context.

Therefore an old generation is not accepted merely because its origin matches; after remount its `WindowProxy` is not the current iframe's `contentWindow`.

No confirmed controller-generation message defect was found.

## 9. Confirmed finding

### R4-F01 — user-authored/native same-origin screen URLs can bypass the Pages address boundary

**Classification:** current #373 task defect.

**Contract violated:** PLAN §9.1 requires native same-origin anchors/reloadDocument to pass through the common address boundary while ordinary external/mailto/download links remain native. PLAN also requires internal hrefs to survive copy/open-new-tab on Pages.

Two same-class instances are confirmed on exact head.

#### Instance A — Markdown wildcard/not-found URL

Current `app/forum/markdown.tsx` sends authored hrefs through `browserAddress().linkHref()`.

Current `previewScreenLinkHref()`:
- resolves same-origin authored URLs;
- uses `matchRoutes`;
- intentionally leaves a matched leaf raw when the non-root leaf has no Component/element and is not marked `handle.documentNavigation`.

The current wildcard `routes/not-found` module is loader/ErrorBoundary-only, so a URL such as `/en/no-such-route` matches the application wildcard but is classified like a resource and returned as a raw href.

The Markdown renderer emits that value as a real native `<a target="_blank">`. On Pages this opens the physical same-origin `/en/no-such-route` document path instead of the preview bootstrap URL, bypassing the generated wildcard/not-found route in preview.

Known valid screen routes and the two declared document-navigation aliases do not have this problem.

#### Instance B — profile website URL

Current `app/forum/profile.ts` accepts any syntactically safe absolute `http:`/`https:` website URL without credentials. Unlike GitHub profile URLs, `websiteUrl` is not constrained to an external hostname.

Current `app/forum/profile-view.tsx` renders the accepted website directly as:
`<a href={website} ...>`.

Therefore a valid website URL whose origin is the current Pages origin and whose path is a forum screen/wildcard path bypasses `browserAddress().linkHref()` entirely. A normal click navigates the embedded document to the physical same-origin path instead of the Pages bootstrap URL.

This is a second consumer of the same native-same-origin address-boundary defect class.

### Same-class census result

Current native/user-authored link classes were checked:
- Markdown authored links — affected only for the loader-only wildcard/not-found classification described above;
- profile website — affected;
- profile GitHub — external-only, unaffected;
- current Admin topic permanent anchors — use `browserAddress().href`, unaffected;
- current message permalink copy — uses `browserAddress().href`, unaffected;
- same-document `#fragment` anchors — handled by hash canonicalization, unaffected;
- complaint/attachment downloads — typed resource path, unaffected;
- React Router Links including `reloadDocument` — codec-generated href, unaffected;
- controller Share — already canonical Pages URL, unaffected.

No third confirmed same-class instance was found.

## 10. Required correction evidence for R4-F01

This is recorded now for the eventual single post-R18 correction package; no implementer handoff is issued in R4.

A correction must demonstrate, without feature-specific URL tables, that:
1. an authored same-origin wildcard/not-found forum URL receives a Pages bootstrap href and opens the actual preview not-found route;
2. a profile website URL that targets a same-origin forum screen/wildcard also crosses the common address boundary;
3. external http(s), mailto and native resource/download cases remain native;
4. ordinary router Link/reloadDocument/relative-link behavior remains unchanged;
5. production default address behavior remains unchanged outside preview.

A browser regression for click/open-new-tab of the wildcard authored link is appropriate because the defect is specifically a document-navigation/Pages boundary failure.

## 11. Reverse R4 gap audit

| Required R4 class | Result |
|---|---|
| Link / NavLink | covered |
| Form / fetcher targets | covered |
| relative links | covered |
| native anchors | covered; R4-F01 |
| reloadDocument | covered |
| copy/open/new-tab/share | covered; R4-F01 applies to affected authored native cases |
| redirects | covered |
| resource/download/external/mailto | covered |
| wildcard/not-found | covered; R4-F01 |
| query/hash | covered |
| locale | covered |
| Pages project subpath | covered |
| controller parameters/build key | covered |
| codec round-trip | covered |
| strict malformed/duplicate parsing | covered |
| deep link / refresh | covered |
| Back / Forward | covered |
| BFCache | harness source reviewed; actual execution later gate |
| stale history race | covered in adapter source/test |
| controller ↔ virtual path sync | covered |
| current-task findings | **1 class / 2 instances** |
| unrelated current-Stage findings | 0 |
| future-only findings requiring correction | 0 |

## 12. Closure

R4 source scope is complete on exact #373 head `9206ffe586479c1149f4409e4222490507a78136`.

Block verdict: **HOLD on R4-F01**.

R4 completion does **not** authorize a correction handoff. Per the canonical R0–R18 workflow, the finding remains recorded while Mira continues later blocks; only after R18 may the complete current-task finding set be sent as one correction package.

Post-record stability check: **PASS**. #373 remains `9206ffe586479c1149f4409e4222490507a78136`; current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Evidence was re-read and contains R4-F01 with both confirmed same-class instances. **R4 is closed / HOLD on R4-F01.**
