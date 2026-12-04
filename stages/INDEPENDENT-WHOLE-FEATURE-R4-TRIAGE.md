# Independent whole-feature R4 — Mira triage

Reviewed implementation PR #373 exact:
`806f5454206055158ac0d3aed9d9b00121d22223`

Independent report:
`stages/INDEPENDENT-WHOLE-FEATURE-R4.md`

## Result

**All four R4 findings are CONFIRMED current-task defects.**

None is classified as future-only groundwork.

### R4-F01 — CONFIRMED current-task blocker

Password recovery cannot be completed through browser-accessible preview actions.

Established path:
- `forgot-password` and `reset-password` are current generated routes;
- the real forgot-password UI issues the real local password-reset request;
- the preview credential lifecycle creates the synthetic proof in controller-local memory;
- the fake mail runtime returns delivery status but exposes no browser inbox/link;
- the public controller has no mail/proof control;
- the reset-password page requires the proof from the URL fragment;
- current interaction coverage reaches that fragment by directly reading `credentialProofFor(...)` from the test runtime.

This violates the current P3/P4 requirement that existing Auth/Settings account/security interactions be reviewable through actual browser controls. It is not a demand for real external mail delivery.

### R4-F02 — CONFIRMED current-task blocker

Relative application HTTP addresses are resolved against the physical Pages document instead of the virtual forum location.

Established path:
- preview uses a Memory Router, so the physical document location is the Pages/bootstrap address while the application location is virtual;
- wrapped fetch constructs string inputs against `host.document.baseURI`;
- preview XHR constructs URLs against `host.location.href`;
- therefore a relative application address is resolved from Pages, not from the current virtual route.

No current product screen happens to depend on a relative fetch/XHR form for the observed mentions request, but this is still a current-task contract defect, not future-only work:
- PLAN §8 requires one generic local HTTP/address boundary;
- PLAN §2 requires ordinary function changes to appear without a second preview implementation change;
- P4 explicitly requires the anti-drift property for ordinary shared-code changes.

The fix scope is the generic address/transport seam, not the product editor.

### R4-F03 — CONFIRMED current-task blocker

Router-generated resource HTTP errors are not normalized to HTTP Responses.

Established path:
- `/en/mentions` is a current loader-only resource route;
- React Router 8.3.1 `queryRoute` throws its internal route-error response for a mutation request with no action (405);
- React Router's own Framework resource handling converts `isRouteErrorResponse(error)` to an HTTP Response;
- preview `resource-transport.ts` catches only `instanceof Response`, so the Router-generated 405 escapes as a rejected fetch;
- preview XHR consequently reports transport error/status 0 instead of HTTP load/status 405.

This directly violates PLAN §8.2 method/status/error semantics for the current generated resource tree.

### R4-F04 — CONFIRMED current-task blocker

Draft attachment Blob URLs are retained until whole-runtime disposal after the attachment reference is removed/completed.

Established path:
- preview attachment URL registry caches per reference/mode;
- its only release operation is whole-registry `dispose()`;
- real editor removal removes the entry/reference from the current editor but has no invalidation/release path into the URL registry;
- operation completion likewise removes the draft's live references without informing the registry;
- controller reset/pagehide eventually disposes the whole registry, but the open preview instance can accumulate unreachable Blob URLs.

PLAN §9.2 explicitly requires Object URL release on reset/replacement/dispose while preserving still-used URLs. This is current preview lifecycle behavior, not future storage cleanup.

## Triage conclusion

R4 remains **HOLD** with one correction package containing R4-F01 through R4-F04.

The package must not broaden into:
- real external mail/provider delivery;
- product-specific relative URL rewrites;
- endpoint-specific 405 handling;
- production attachment cleanup/storage changes.

Next separate step: prepare one unified correction assignment for the four confirmed blockers. No CI/acceptance rerun before a new stable corrected head and complete coordinator review.
