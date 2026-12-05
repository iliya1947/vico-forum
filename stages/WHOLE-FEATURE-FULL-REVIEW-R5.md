# R5 — Local HTTP transport, Static Handler, fetch/XHR and HTTP semantics

Implementation PR: **#373**  
Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main baseline: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Verdict

**R5 COMPLETE / HOLD — two confirmed current-task defect classes.**

Canonical R5 source scope from `stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md` was checked anew. No B1–B13 result was used as evidence.

Coordinator CI/Chromium was **not executed**. Existing unit/browser harnesses were inspected as source only; runtime gates remain behind the later independent-review gate.

## 1. Fresh review boundary

R5 covered the complete current local HTTP surface:

- request method/query/headers/body;
- URLSearchParams/FormData/File/raw body transport;
- Origin/same-origin preservation;
- generated screen-vs-resource classification;
- React Router Static Handler + server middleware;
- status/headers/body;
- plain data / `data(value, init)` / Response / thrown Response/data / unexpected errors;
- redirects, redirect mode and redirect-loop bound;
- 404/405/HEAD/204;
- abort/signal and reset/dispose generation fencing;
- unknown internal API fail-closed behavior;
- native static-asset delegation;
- XMLHttpRequest open/headers/send/File/upload progress/status/response/load/error/abort/cancellation.

Primary implementation files read completely:
- `app/ui-preview/p0/resource-transport.ts`;
- `app/ui-preview/p0/xhr-transport.ts`;
- `app/ui-preview/p0/screen-server.ts`;
- `app/ui-preview/p0/route-adapter.ts`;
- `app/ui-preview/p0/action-bridge.ts`;
- `app/ui-preview/p0/route-kind.ts`;
- `app/ui-preview/main.tsx`;
- `app/ui-preview/p3/runtime.ts`;
- `app/ui-preview/p3/request-lifecycle.ts`.

Applicable source tests were read, including complete:
- `resource-transport.test.ts`;
- `xhr-transport.test.ts`;
- `request-context.test.tsx`;
- `screen-server.test.ts`;
- `route-adapter.test.ts`;
- `action-bridge.test.ts`;
- R5-relevant sections of `p3/route-inventory.test.ts`;
- R5-relevant sections of `tests/browser/ui-preview-p4/check.py`.

Exact upstream `react-router@8.3.1` Static Handler/queryRoute implementation was checked from the React Router repository where semantics were material.

## 2. Generated route/resource census

`app/routes.ts` was re-read on exact head and all **86 route modules** were classified from their current exports. Root remains the 87th route ID already covered by R3.

Fresh R5 resource-only census: **21 modules**:

1. `routes/locale-negotiation`
2. `routes/auth-api`
3. `routes/attachment-upload`
4. `routes/attachment-download`
5. `routes/api`
6. `routes/complaint-submit`
7. `routes/complaint-activity`
8. `routes/complaint-appeal-context`
9. `routes/complaint-appeal-evidence`
10. `routes/complaint-review-context`
11. `routes/complaint-review-evidence`
12. `routes/post-edit`
13. `routes/owner-deactivate`
14. `routes/presence`
15. `routes/mentions`
16. `routes/admin-user`
17. `routes/admin-forum-destinations`
18. `routes/admin-topic-move`
19. `routes/admin-forum-inspect`
20. `routes/admin-forum-hidden-attachment`
21. `routes/not-found`

Each lacks a route component/default export and has a real loader and/or action, matching `isResourceModule()`.

The remaining current route modules are screen routes; direct full-P1 HTTP to a screen route fails closed rather than falling through to network.

## 3. Bootstrap and shared route tree

Confirmed:

1. Embedded `main.tsx` installs `installPreviewResourceTransport()` **before** dynamic import of `p3/runtime`.
2. The statically imported `p3/scenarios.ts` contains only codec/runtime-neutral values and type-only P2 imports; it does not import the product client graph or capture fetch/XHR.
3. P3 then imports every route from the generated manifest, constructs the screen adapter and resource adapter from the same modules, and calls `transport.configure(resourceRoutes, modules)`.
4. Resource IDs are auto-derived by `isResourceModule`; there is no second manual HTTP path table.
5. A concrete application request made before full configuration fails closed.
6. Retained module-level fetch/XHR functions do not fall through after disposal; the wrapper remains fail-closed for a retained disposed fetch.

## 4. Request semantics

### Method/query/headers/body

Confirmed by source and tests:

- query/path are preserved through virtual-address resolution and request normalization;
- method is preserved;
- headers are copied;
- body stream is preserved for non-GET/HEAD requests;
- GET/HEAD receive no request body;
- URLSearchParams bodies survive and are read by real handlers;
- Data Router FormData is preserved through clientAction/serverAction cloning;
- File upload is sent by the real editor through XHR and forwarded as a Blob/File body to the real attachment route;
- multipart/raw body bytes and content headers are not replaced by feature-specific preview parsing.

### Origin

- Missing Origin on a mutable same-origin request is supplied with the Pages document origin.
- Explicit foreign Origin is retained rather than rewritten.
- Real `requireSameOrigin` guards therefore continue to reject foreign Origin.
- GET/HEAD are not given an artificial Origin.

### Fresh context

Each local HTTP request receives a fresh `RouterContextProvider`. Ancestor middleware and the selected handler share that same context for one request; concurrent resource requests, screen loads and actions receive distinct contexts.

## 5. Static Handler / middleware / result encoding

The resource transport uses React Router's public `createStaticHandler().queryRoute()` and `generateMiddlewareResponse`.

Checked against exact `react-router@8.3.1`:

- returned Response remains Response;
- thrown Response remains HTTP Response;
- thrown `data()` is converted by the React Router resource middleware pipeline to Response;
- plain successful values are serialized by the public queryRoute resource pipeline;
- `data(value, init)` retains status/headers through the pipeline;
- internal Router 404/405 errors are distinguishable as `RouteErrorResponse`;
- an unexpected non-HTTP exception is rethrown rather than fabricated as 200.

A preliminary hypothesis that `httpRouteError()` discarded thrown application `data()` was rejected after checking the exact 8.3.1 source: the public middleware pipeline converts that thrown data to Response before the preview error wrapper receives it.

A structural `resourceResponse()` collision with a plain current payload containing both `data` and `init` was also checked. None of the 21 current resource handlers returns such a plain payload. This is therefore not a current #373 defect.

## 6. Redirect semantics

Confirmed:

- internal redirect Location is preserved;
- `redirect:"manual"` returns the redirect response;
- `redirect:"error"` rejects;
- ordinary `follow` redispatches locally through the generated route tree;
- external redirect target is rejected rather than contacted;
- 303 converts non-HEAD to GET;
- 301/302 convert POST to GET;
- 307/308 preserve method/body;
- Content-Type/Content-Length are removed when conversion changes the request to GET;
- same caller signal is carried to redirect follow-up requests;
- loop count is bounded at 20;
- stale generation cannot dispatch a late redirect after reset/dispose.

Current provider navigation intentionally uses a manual local `/api/auth/callback/google` redirect and validates the returned Location before virtual-router navigation. It does not depend on Response.url/redirected.

No current production consumer uses `Response.url`, `Response.redirected`, `Response.type` or `bodyUsed`; lack of extra native metadata emulation is not a current correction item.

## 7. 404 / 405 / HEAD / bodyless responses

Confirmed correct classes:

- `/api/*` catch-all returns real 404;
- unsupported current methods preserve real route 405/Allow behavior;
- direct HTTP to current screen routes fails closed instead of reaching Pages;
- HEAD is accepted by exact React Router Static Handler and the preview removes a returned response body while preserving status/statusText/headers;
- raw and typed 204 are bodyless;
- 205/304 typed bodies are also suppressed by `resourceResponse`;
- current 204 resources include presence and complaint activity.

No current loader uses 205/304 as an application result.

## 8. Current direct HTTP consumers

Exact-head source census confirmed current direct `fetch()` consumers in:

- Auth client;
- credential recovery;
- account security;
- attachment operation cancel;
- editor mentions;
- online presence heartbeat;
- complaint activity heartbeat;
- Owner deactivation.

The one current XMLHttpRequest consumer is the real editor attachment upload.

Their current application targets are represented by the generated route tree; none requires native backend access.

## 9. XMLHttpRequest surface

Confirmed current XHR behavior:

- asynchronous `open`;
- method and virtual URL resolution;
- repeated request headers;
- `send(File)`;
- deterministic Blob/File upload progress;
- local fetch dispatcher rather than native network for application URLs;
- status/statusText/responseText/response headers;
- load for HTTP results including non-2xx;
- error for transport failure;
- abort and one terminal abort callback;
- reset/dispose abort active XHR;
- unsupported non-text response types fail explicitly;
- same-origin native static assets may delegate to original XHR under the same asset classifier as fetch;
- external XHR is denied.

P4 browser harness source uses the real editor file input/XHR path; actual Chromium execution is not claimed in R5.

## 10. Abort/reset/stale-generation behavior

Confirmed current behavior:

- each full-P1 fetch has an owned AbortController;
- caller abort propagates while the dispatcher/handler is pending;
- reset/dispose abort active fetch and XHR;
- requests queued before reset cannot start in a replacement generation;
- a stale handler completion cannot resolve the already-aborted fetch;
- a late old redirect cannot be followed in the new generation;
- reset preserves captured wrapper function identity while replacing handler/modules/context;
- the current `attachment-delayed` scenario waits on `request.signal` before its first write and throws if aborted;
- controller reset/actor replacement disposes the old flow, so old work cannot mutate the replacement generation.

The wrapper currently detaches its abort controller once the fetch Promise resolves to a Response. The WHATWG Fetch Standard specifies that an abort after a Response object exists errors a still-readable response body stream. Current protected download/XHR consumers do consume bodies after receiving the Response. This is recorded below as R5-F02 because the signal lifetime does not match the current R5 contract even though current consumers also fence their UI result after abort.

## 11. Native delegation boundary

Current final artifact policy in `tests/browser/ui-preview-p4/check.py` permits real network only for:
- the preview entry/index document;
- its `assets/` files;
- GET only.

There are no current repository `public/` files for the preview.

The transport, however, classifies as native any same-origin GET/HEAD URL which:
- has no matched static route segment; and
- ends in a file-like `name.ext`.

That classifier runs before resource-ID dispatch.

This creates R5-F01 below.

## 12. Confirmed findings

### R5-F01 — file-shaped virtual application paths can bypass generated 404/screen fail-closed handling and reach native Pages fetch

**Classification:** current #373 task defect.

Current code:

`nativeAsset(url, method)` returns true for any same-origin GET/HEAD file-shaped pathname with no `hasConcreteMatch()`.

`dispatch()` checks this native-asset condition **before** generated resource dispatch.

Current generated application tree includes:
- `:locale`;
- its wildcard `*` → `routes/not-found`.

For a current URL such as:

`/en/no-such.css`

the generated match is the locale boundary plus current wildcard/not-found route. Those matched route paths contain only dynamic/wildcard segments, so `hasConcreteMatch()` is false. The file extension makes `nativeAsset()` true. The request is therefore delegated to original native fetch instead of executing current `routes/not-found` and returning the in-process 404.

Same class also affects file-shaped paths that otherwise resolve only through dynamic/index/wildcard application routing.

This is **not future groundwork**: `routes/not-found` and the full-P1 dispatcher are current #373 implementation, and the wrong branch is reachable on the current generated tree.

It also conflicts with the current P4 artifact-network boundary, which treats locale/API/backend-shaped network as unexpected and allows only the entry/index and `assets/` artifact path.

Existing unit examples that deliberately delegate arbitrary `/asset.css` / `/static/example.css` do not establish that those paths are actual current build artifacts; the current repository has no preview public files.

**Required correction evidence later:** distinguish actual hosted artifact/native resource URLs from virtual application URLs without a feature-specific route table, and prove at least:
- current `/en/no-such.css` remains in-process and returns the current not-found result;
- current concrete file-shaped app routes remain in-process;
- actual preview artifact assets still use native loading;
- `/api/*.ext` remains in-process and fail-closed;
- external origin remains blocked;
- production defaults remain unchanged.

### R5-F02 — fetch AbortSignal ownership ends when Response headers resolve, so later body consumption is no longer abort-coupled

**Classification:** current #373 task defect.

Current full-P1 wrapper:
1. creates an owned AbortController;
2. races `dispatch(...)` against cancellation;
3. returns the Response when dispatch resolves;
4. in `finally`, removes the caller-signal listener and removes the controller from active requests.

The returned Response body is not wrapped/fenced by the caller signal.

Normative Fetch behavior keeps abort meaningful after the fetch Promise has fulfilled: if a Response object exists and its body stream is still readable, abort errors that response body stream. Primary source checked: WHATWG Fetch Standard, `https://fetch.spec.whatwg.org/`, current on 2026-12-05.

Current consumers make this reachable:
- `createP3ResourceDownload(...)` awaits `fetch(..., {signal})` and then awaits `response.blob()`; its UI aborts the supplied controller on unmount.
- local XHR awaits the wrapped fetch and then awaits `response.text()`; XHR abort/reset/dispose can occur during that body-consumption interval.

The consumers additionally check abort/disposed/current-session state before committing UI/save results, so this finding is about the required HTTP/abort semantics and unnecessary continued body consumption, not a claim that a stale UI commit was proven.

**Required correction evidence later:** prove caller abort/reset/dispose after Response creation but before body consumption settles causes body consumption to abort and cannot continue as a successful read, for both direct fetch and the local XHR surface.

## 13. Checked hypotheses that are not current findings

1. **Thrown `data()` losing status/body:** rejected against exact React Router 8.3.1.
2. **Plain current resource payload accidentally matching `{data,init}`:** no current resource output of that shape.
3. **External provider network escape:** current provider callback is local and external fetch/redirect targets are denied.
4. **Delayed attachment committing into a replacement generation:** current delayed capability is signal-aware before write and replacement generation owns a fresh flow.
5. **Response.url/redirected incompatibility:** no current application consumer uses those properties.
6. **Arbitrary future streaming/body behaviors beyond current consumers:** not used as a correction reason.

## 14. Reverse R5 gap audit

| R5 class | Result |
|---|---|
| method | covered |
| query | covered |
| headers | covered |
| raw body | covered |
| URLSearchParams | covered |
| FormData | covered |
| File/Blob | covered |
| Origin / same-origin | covered |
| screen vs resource | covered |
| server middleware | covered |
| fresh request context | covered |
| Response | covered |
| plain value | covered |
| data(value, init) | covered |
| thrown Response/data | covered |
| unexpected error | covered |
| status/headers/body | covered |
| redirects manual/error/follow | covered |
| redirect method rewrite/replay | covered |
| redirect loop | covered |
| external redirect denial | covered |
| 404 | covered; **R5-F01** |
| 405 | covered |
| HEAD | covered |
| 204/bodyless | covered |
| caller abort | covered; **R5-F02** |
| reset/dispose abort | covered |
| stale generation | covered |
| unknown internal API | covered |
| native asset delegation | covered; **R5-F01** |
| XHR open | covered |
| XHR request headers | covered |
| XHR send(File) | covered |
| XHR upload progress | covered |
| XHR status/response | covered |
| XHR load/error/abort | covered |
| XHR cancellation | covered; **R5-F02** |
| current-task findings | **2 classes** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 15. Closure

R5 source scope is complete on exact #373 head `9206ffe586479c1149f4409e4222490507a78136`.

Post-review stability check:
- #373 remains `9206ffe586479c1149f4409e4222490507a78136`;
- current main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Block verdict: **HOLD on R5-F01 and R5-F02**.

No correction handoff is authorized. Findings remain recorded until R18, when the complete current-task finding set may be assembled into one correction package.
