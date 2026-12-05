# Whole-feature coordinator review — B8 attachments, native resources and Blob lifetime

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B8 HOLD.**

Confirmed new current-task findings in B8: **1**.

Cumulative whole-feature finding set:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no consumer lifetime and remain live after the published presentation becomes unreachable.

Fresh current-head CI/browser execution was not launched.

## B8-F01 — published attachment Blob URLs survive route/presentation replacement

### Classification

**Confirmed current-task defect. Not future groundwork.**

Current product/preview behavior already includes:
- published attachment presentation;
- navigation between forum routes;
- edit of a published own post including attachment removal;
- Hide/Restore changing public attachment admission.

The defect occurs inside those current flows.

### Source chain

`createPreviewAttachmentUrls` stores every created Blob URL in one `objectUrls` map keyed by reference+mode.

For draft references it now has `draftLeases`:
- active consumers acquire a lease;
- the last release removes the cache entry and calls `URL.revokeObjectURL`.

Published references do **not** participate in that lifetime:
- `useAttachmentUrl` uses the lease path only when `reference.kind === "draft"`;
- published references call the plain resolver synchronously;
- there is no unmount/replacement release for a published reference;
- `resolveIfAvailable` can stop returning the reference after edit/Hide, but it does not remove/revoke the previously cached URL;
- whole-registry `dispose()` is the only later release.

### Observable current instances

A published attachment shown by the real forum UI creates Blob presentation URLs immediately:
- download mode;
- inline mode for raster;
- text mode for eligible source/text attachments.

After any of these current transitions:
- navigate away from the topic;
- edit the published post and remove that attachment;
- Hide the post/topic so the public attachment becomes unavailable;

the mounted consumer disappears or the admitted reference becomes unavailable, but the previous published Blob URL stays live until the whole preview runtime is destroyed.

Repeated navigation through published attachments or repeated publish/edit/remove flows can therefore accumulate unreachable object URLs in one live preview instance.

If an old published Blob URL was retained/copied, the URL also remains usable inside that runtime after the real preview state no longer admits the public attachment, despite a fresh attachment resolution returning null/404.

### Contract conflict

PLAN §9.2 requires the preview byte/Blob presentation boundary to release object URLs on lifecycle replacement/reset/dispose while preserving URLs still in use.

The current implementation has final-consumer accounting only for draft references, not published references.

### Repeated defect-class analysis

This is the **same Blob lifetime class as R4-F04**.

The defect was not newly introduced by the current correction. The generic published cache already existed before R4. R4-F04 exposed the draft instance. The R4 correction then added a draft-only lease and explicitly left published caching unchanged.

The prior coordinator correction review accepted that narrowed lifetime without completing the same-class census across both attachment reference kinds. That review method was insufficient.

For B8 the census was expanded to:
- reference kind: draft / published / protected resource;
- presentation mode: download / inline / text;
- transitions: remove / publication completion / edit replacement / Hide / route unmount / reset / runtime replacement / dispose.

This method correction is also recorded in `AGENT_ERRORS.md`.

## Upload / cancellation / publication — source review

The preview uses the real `attachment-upload` route and common validation.

Checked:
- authenticated current actor;
- same-origin mutation guard;
- canonical editor context;
- operation UUID and stable attachment UUID;
- declared name/MIME/size and streamed body;
- actual validation/security-event path;
- stable-ID replay;
- storage/journal failure mapping;
- cancel operation terminal/idempotent behavior;
- late actor/session change before physical commit;
- no exposure of private object keys.

P2 supplies only controller-local bucket/journal/storage required by the real route.

Publication through real forum writers consumes the same draft pool:
- create topic;
- create Help question;
- reply;
- published-post edit;
- retained vs new attachment selection.

The immutable raw baseline is not mutated.

No additional current-task defect was confirmed in these paths.

## XHR upload path

The actual editor remains the current XHR consumer.

B3 already source-reviewed the generic XHR transport. B8 additionally followed it through the real attachment action and editor state:
- File body;
- content/name/size/context/operation headers;
- deterministic progress;
- HTTP failure as load result;
- transport failure as error;
- abort on scope/runtime disposal;
- late removed upload ACK cannot reselect the attachment;
- unsettled uploads block publication;
- stable-ID retry and completed-operation restart behavior remain product code.

No B8-specific XHR defect was confirmed.

## Draft Blob lifetime — R4 correction source closure

The R4 draft correction is source-correct:
- draft allocation occurs only for a committed consumer;
- reference+mode consumers share one URL;
- final consumer release revokes the URL;
- availability loss releases the current lease;
- remove and publication completion remove draft consumers;
- reset/unmount/dispose clean remaining leases;
- unrelated still-mounted consumers retain their lease.

The P4 source explicitly checks two repeated draft add/remove cycles and publication transition.

Current-head execution of those new checks is still pending by gate order, so this is **source closure**, not fresh runtime PASS.

## Published download / inline / text semantics

The common product presentation stays mode-aware:
- download → `application/octet-stream`;
- raster inline only for verified png/jpeg/gif/webp;
- text preview only for verified text and bounded size;
- unsupported display type remains download-only;
- file name remains the product download attribute;
- no `&view=` concatenation is applied to Blob URLs.

The real `attachment-download` route still enforces:
- valid attachment ID;
- published membership or owner-bound draft access;
- public hidden/revoked references as not found;
- exact stored byte size;
- safe inline/text types;
- private/no-store + nosniff + sandbox headers;
- safe Content-Disposition.

No second current-task defect was confirmed in mode/MIME/filename handling.

## Hidden attachment resource

The canonical public attachment route becomes 404 when the topic/post is hidden.

The private hidden-attachment route independently requires:
- fresh Admin access;
- visibility capability;
- exact hidden topic/post/attachment membership.

Its bytes come from the same attachment bucket and common delivery code.

The current P3 route-inventory path exercises real visibility mutation, then:
- private hidden resource = 200 for authorized Owner;
- public resource = 404.

No preview-only bypass was found.

## Complaint / appeal evidence resources

The product evidence links use the shared `ResourceDownloadLink`:
- production default remains native resource navigation;
- preview calls the real guarded resource route through local transport;
- bytes are not preloaded into UI DTOs;
- current authorization session is captured and rechecked before and after reading the response;
- guest/member denial does not create a Blob;
- allowed Owner bytes are the same attachment-bucket bytes;
- only octet-stream attachment responses are accepted.

`createP3ResourceDownload` keeps a successful download Blob URL until runtime dispose. I did **not** classify this as an additional blocker: the adapter hands that URL to a browser-native download and has no reliable completion signal at the current interface; PLAN also forbids premature revocation before download completion. Reset/runtime replacement/dispose do revoke these URLs. No access or response-fidelity defect was established.

## Physical byte store / range

P2 physical attachment bytes are connected to metadata/journal state, not a second product backend.

Checked:
- exact stored byte length;
- copied presentation bytes;
- exact-range bucket read;
- invalid range returns no object;
- delete cannot remove a referenced metadata object;
- draft bytes require current actor/context/operation;
- public presentation requires current visible post membership;
- complaint evidence points to the same underlying metadata/object.

No current-task range/store defect was confirmed.

## Test validity / coverage gap

Existing product tests cover:
- upload validation and failure classes;
- stable replay/cancel;
- download MIME/display/private boundaries;
- hidden attachment authorization;
- low-level attachment validation;
- editor upload/remove/retry;
- inline-image authorization.

P2/P3 tests cover connected draft/public bytes, hidden public denial and protected evidence resources.

The current lifetime regression added after R4 covers **draft** final-consumer release only.

It does not cover the corresponding published-reference transition:
- mounted published URL → route unmount;
- mounted published URL → post edit removes attachment;
- mounted published URL → Hide makes public ref unavailable.

That missing same-class case allowed B8-F01 to survive.

## Blast radius / prior execution

Exact R4 base `806f5454206055158ac0d3aed9d9b00121d22223` has successful executed checks including `checks`, `attachments_browser`, `preview_browser` and the main browser suite.

After that exact, attachment-related implementation changes are the R4 draft-lifetime correction:
- `app/forum/attachment-url.tsx`;
- `app/forum/attachment-presentation.tsx`;
- `app/forum/markdown.tsx`;
- `app/ui-preview/p0/attachment-urls.ts`;
- new draft lifetime test;
- P4 draft-lifetime assertions.

The real upload/download routes, P2 attachment store and protected resource-download adapter are unchanged from the executed base.

Old execution can support those unchanged surfaces, but it cannot establish the new current-head lifetime behavior. Fresh current-head execution remains blocked until the complete coordinator + independent source reviews finish.

## Next block

B9 — Admin/authz/measures/complaints/Owner and negative states.

No correction handoff before B13.
