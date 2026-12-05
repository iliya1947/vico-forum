# Whole-feature coordinator review — B1 generated routes, imports and Framework adaptation

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B1:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B1 SOURCE PASS.**

Confirmed current-task findings in B1: **0**.

This is source/review evidence only. No current-head CI, build or browser execution was launched at this checkpoint.

## 1. Generated route authority

`app/routes.ts` remains the only route-config source.

`createPreviewRouteManifest` derives the descriptor tree from that config and preserves:
- route ID;
- file;
- path;
- index;
- caseSensitive;
- children.

It rejects duplicate IDs, route files outside `app`, missing route files and index routes with children.

`createPreviewRouteModuleSource` derives every import from that generated tree. The full P1/final configuration supplies no handwritten module-ID list; therefore every current generated route module is included automatically. The bounded P0 list remains diagnostic-only.

No `app/routes.ts` change exists between the last executed full-build exact `3f3d739e...` and the current head.

## 2. Export boundary

The build plugin runs `assertPreviewRouteExports` for every included route module.

The current validator:
- accepts the Framework/runtime exports the preview explicitly handles;
- rejects unknown runtime exports instead of silently dropping them;
- rejects wildcard/namespace exports it cannot inspect safely;
- allows only the known route-local helper exports on their exact modules;
- token-checks the Framework root `Layout` so document-shell changes cannot silently bypass preview adaptation.

The route generator/export validator did not change after the previously executed full-build exact `3f3d739e...`.

The only current route source changed after that exact is `app/routes/verify-email.tsx`. Its runtime exports remain only:
- `headers`;
- `loader`;
- default component.

No new unsupported route runtime export was introduced.

Current source search also confirmed:
- no current route `clientLoader`;
- no current route `clientMiddleware`;
- current `clientAction` routes are category/section/topic editor flows;
- current server middleware is the locale boundary.

Those concrete call sites were inspected against the generic adapter.

## 3. Component / ErrorBoundary adaptation

The Data Router wrapper supplies Framework component props:
- loaderData;
- actionData;
- params;
- matches.

The ErrorBoundary wrapper supplies:
- error;
- loaderData;
- actionData;
- params;

while preserving `useRouteError()` inside the original boundary.

The current correction broadens route component/ErrorBoundary classification from JavaScript functions to any non-null React component export so React exotic components such as `memo` are not misclassified as resource modules. Resource classification remains limited to leaf modules without a component and with loader/action behavior.

No current route was found whose actual export shape conflicts with this classification.

## 4. Client/server handler and middleware separation

Screen Data Router routes contain client middleware only.

The server/resource tree contains server middleware only.

For direct server handlers, one Static Handler request runs the applicable server middleware pipeline.

For a real client handler, the original client function remains authoritative over whether it invokes `serverLoader`/`serverAction`. Delegation:
- uses the same normalized route URL/params/pattern/context;
- clones the Request before client code can consume its body;
- runs the original server handler through the same server middleware path;
- memoizes a repeated `serverLoader`/`serverAction` call;
- preserves redirect/error propagation and action status.

The actual current category/section editor clientAction re-exports and topic clientAction were checked. They fit this generic bridge; no feature-specific duplicate action exists in the adapter.

## 5. Entry argument normalization

All opted-in Data Router entry arguments normalize only the physical origin into the virtual forum origin while retaining:
- pathname;
- normalized Framework `url.search`;
- hash;
- params;
- pattern;
- context;
- Request body/signal.

A missing browser-generated Origin is supplied only for mutable same-origin operations. An explicitly foreign Origin remains unchanged for the original product guard.

This is generic Framework adaptation, not a feature-specific route rewrite.

## 6. Root/document behavior

The actual root product component remains the real `App`/Outlet. Only the Framework document `Layout` is adapted because the embedded Vite iframe already owns html/head/body.

The preview document adapter:
- uses the shared `rootDocumentLocale` helper used by production Layout;
- waits for initialized router state before publishing route head state;
- truncates active matches at the rendered error boundary;
- supplies current loaderData/params/location/matches/error to current meta functions;
- applies current route meta inheritance semantics;
- restores the preview document head on disposal.

Current routes export meta only as functions; no current route exports `links`.

React Router 8 source/docs were checked for the relevant behavior: active error-boundary matches and leaf meta replacement/inheritance align with the adapter for the current route export shapes.

Current route `headers` exports are server-rendering HTTP response contracts. They are not a second product UI behavior to mount in the embedded document; direct/local HTTP result semantics are reviewed separately in B3.

## 7. Browser-safe import graph

The final public preview Vite config uses:
- the full generated route plugin;
- the browser-graph guard;
- source/provenance plugin.

The browser-graph guard fails on reachable Node/Cloudflare/pg/Hyperdrive infrastructure and on external module imports.

The last executed full-build exact `3f3d739e...` has a verified successful `checks` job. The current CI workflow's `checks` job includes lint, typecheck, full tests, production build, P0 build/browser smoke, P1 all-route import build/browser proof, final UI-preview build and final preview Chromium acceptance.

Between that executed exact and current exact, the route generator/export/browser-graph code is unchanged. New runtime imports added by the four correction commits were inspected:
- React/React Router/shared browser modules;
- preview-local modules;
- one value import from `auth-mail-contract.server.ts`.

That auth-mail contract module is browser-neutral validation/types only and imports no Node/Cloudflare/DB/provider constructor. Its `.server` suffix alone is not treated as infrastructure, consistent with PLAN §7.

No new reachable prohibited infrastructure dependency was found by source inspection.

## 8. Execution boundary

Fresh execution of current exact is intentionally not launched here:
- current AGENTS.md places coordinator CI/acceptance after completed Mira whole-feature review and independent review;
- the local coordinator environment still has no exact checkout path available.

Therefore B1 is **SOURCE PASS**, not a claim that current-head typecheck/build/browser execution has already passed.

## Next block

B2 — URL, navigation, Pages codec and history.
