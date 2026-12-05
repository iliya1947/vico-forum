# Whole-feature coordinator review — B3 local HTTP, Static Handler and XHR

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B3:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B3 SOURCE PASS.**

Confirmed new current-task findings in B3: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.

Fresh current-head CI/build/browser execution was not launched in B3.

## 1. Generic fetch dispatcher

The public preview installs the transport before dynamically importing product modules, so module-level clients capture the local boundary rather than native network fetch/XHR.

Current dispatcher behavior was checked for:
- generated route matching rather than endpoint allowlists;
- virtual resolution of string application URLs from the current Memory Router address;
- preservation of physical Pages resolution for native GET/HEAD assets;
- explicit external-origin denial;
- fail-closed behavior before full transport configuration;
- screen-vs-resource separation after configuration;
- generated catch-all handling for unknown internal API/forum resource requests.

The current transport does not send an internal application request to Pages as fallback.

## 2. R4-F02 regression census — relative application HTTP

R4-F02 was independently reproduced on `806f5454...`: relative fetch/XHR addresses resolved against the physical Pages document.

Current source closure is confirmed:
- one `resolveAddress()` seam computes both physical and virtual candidates;
- generated concrete application routes win;
- only the existing GET/HEAD native-asset boundary keeps physical resolution;
- wrapped string fetch uses that resolver;
- preview XHR `open()` uses the same resolver;
- public P0/P1/P3 roots provide the virtual address from the Pages codec.

Current regression tests explicitly compare absolute and relative mention fetch/XHR after virtual navigation and keep a relative asset on the physical Pages base.

No endpoint-specific relative URL rewrite was introduced.

The relevant transport/XHR code has not changed after correction exact `7ec3c5d2...`.

## 3. Request normalization and Origin guard

The local request boundary preserves:
- method;
- pathname/query;
- headers;
- non-GET/HEAD body stream;
- AbortSignal.

For mutable Data Router/browser-generated requests with no Origin, the virtual/current document origin is supplied to the in-process production guard.

An explicitly supplied foreign Origin is retained and reaches the original product guard unchanged.

Current tests cover:
- same-origin POST body and headers;
- explicit foreign Origin refusal;
- FormData/URLSearchParams paths;
- client/server Data Router delegation with independent Request bodies.

## 4. Static Handler / middleware contract

Resource requests use React Router 8.3.1 `createStaticHandler(...).queryRoute` with `generateMiddlewareResponse`, so the actual server middleware chain runs before/after the original resource handler.

The request-lifecycle wrapper fills the SAME supplied `RouterContextProvider` with the current P2 auth/domain capabilities before locale/product middleware, then finalizes that request scope exactly once.

This avoids a second synthetic handler context.

Current integration evidence covers:
- screen navigation and direct auth HTTP sharing one controller-owned state;
- sign-out through direct HTTP affecting the next protected route;
- fresh contexts/attempt collectors;
- one finalization per request scope.

## 5. Response and error normalization

`resourceResponse` preserves an existing `Response` unchanged.

For plain data / React Router `data(value, init)` it preserves status/headers and handles bodyless 204/205/304 correctly.

Unexpected execution exceptions remain rejected execution errors rather than fabricated HTTP success.

React Router 8.3.1 source was checked for the exact public contract used here:
- under `queryRoute(..., generateMiddlewareResponse)`, thrown `data()` is converted to a Response;
- a thrown Response remains that Response;
- non-Response route errors remain thrown.

The preview wrapper therefore preserves thrown HTTP responses and separately normalizes React Router's internal `isRouteErrorResponse` values into HTTP Responses.

## 6. R4-F03 regression census — router-generated HTTP errors

R4-F03 was independently reproduced on `806f5454...`: POST to loader-only `/en/mentions` rejected fetch/XHR instead of returning HTTP 405.

Current source closure is confirmed:
- both the inner middleware callback and outer query catch use the same `httpRouteError` boundary;
- raw Response stays raw;
- React Router internal route errors become an HTTP Response with their status/statusText;
- ordinary exceptions still escape;
- abort is checked before error normalization.

Regression coverage explicitly expects:
- GET mentions 200;
- POST mentions 405 as a fetch Response;
- POST mentions 405 as XHR load with readyState 4;
- unexpected route exception as rejected fetch.

No endpoint-specific 405 patch exists.

The relevant transport code has not changed after `7ec3c5d2...`.

## 7. HTTP statuses, headers and redirect semantics

Current source/tests cover:
- canonical 404;
- real product 405 with `Allow`;
- 204 with no body;
- HEAD with no body;
- typed 503 + `Retry-After`;
- route/middleware response headers;
- manual redirect preserving original Location/headers;
- redirect:error rejection;
- local redirect following without network fallback;
- POST body/header preservation through 307;
- POST→GET behavior where required for 301/302/303;
- external redirect refusal;
- redirect-loop limit.

The follow-up request remains inside the local dispatcher.

## 8. Abort, reset and stale-generation fencing

Each full-preview fetch has a transport-owned AbortController chained to the caller's signal.

Current source/tests confirm:
- caller abort rejects as AbortError;
- dispose aborts in-flight resource work;
- reset aborts old generation requests;
- a handler that resolves after abort cannot trigger a late redirect;
- module-captured old fetch cannot dispatch into a replacement generation or fall through to native backend;
- reset retains function identity for already imported module-level clients while switching request context to the new generation.

## 9. XHR surface against current product usage

The actual current production XHR consumer is the editor attachment uploader.

Its used contract is:
- async `open`;
- `setRequestHeader`;
- `send(File)`;
- `responseType = "text"`;
- upload progress;
- status/responseText/response headers;
- load/error/abort.

The preview facade implements that surface. Unsupported general XHR APIs are not classified as current-stage defects because no current product consumer requires them and PLAN §8.3 scopes the facade to the used upload surface.

Current source/tests confirm:
- upload body and headers reach the actual route;
- HTTP failures use `load` with HTTP status rather than transport error;
- true transport/external failures use `error`;
- caller abort/dispose/reset emits abort and suppresses late completion;
- native assets delegate to the original XHR;
- local application XHR uses the same virtual resolver as fetch.

## 10. Current direct HTTP consumers

The current product direct HTTP consumers were inspected:
- auth verification/signup/account/credential calls;
- attachment XHR;
- mention suggestions;
- online presence;
- complaint activity;
- Owner deactivation.

They use the supported same-origin string URL / standard RequestInit surface. No current consumer depends on unsupported responseURL/redirected/XHR APIs.

Native guarded downloads and attachment presentation are covered further in B8, while their HTTP resource responses already preserve binary Response/status/headers at this boundary.

## 11. Browser/integration evidence boundary

Prior independent R4 browser execution on `806f5454...` proved the old F02/F03 failures and the rest of the transport baseline.

The actual fixes landed in `7ec3c5d2...`. No GitHub check run exists for that exact, and transport/XHR have not changed between `7ec3c5d2...` and current `9206ffe586479c1149f4409e4222490507a78136`.

Therefore B3 is **SOURCE PASS only**:
- current fix semantics and regression tests were independently source-reviewed;
- no current-head runtime/CI PASS is claimed.

Fresh execution remains after complete Mira whole-feature review and independent review under current AGENTS.md.

## Next block

B4 — runtime lifecycle and isolation.
