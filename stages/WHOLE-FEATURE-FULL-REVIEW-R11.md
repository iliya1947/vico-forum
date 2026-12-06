# R11 — Attachments and native resources

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R11 COMPLETE / HOLD — one consolidated current-task finding: R11-F01.**

This block was checked fresh from current `main`, exact #373 source, current product contracts and the current service PLAN. Previous B/R records were not used as evidence.

No implementation correction was made. Coordinator CI/Chromium was **not executed**; existing tests/harnesses were inspected only as source.

## R11-F01 — final-consumer Object URL lifetime is incomplete for published attachments and protected resource downloads

### Classification

**Current-task defect in #373.**

This is not production R2 cleanup, durable attachment garbage collection, Worker deployment or Stage-6 infrastructure.

The current preview PLAN explicitly defines native attachment presentation as a mode-aware browser port and R11 explicitly requires the lifetime matrix:

`reference kind × mode × consumer count × lifecycle transition`

with the mandatory property:

> an active consumer remains valid; when the last consumer disappears, the resource is released.

The final P3 runtime does not satisfy that property for two current native-resource classes.

### Instance A — published attachment presentation URLs

Current shared product presentation uses `useAttachmentUrl(reference, mode)`.

For draft references the preview provides `DraftAttachmentUrlLifetime.acquire()`, reference-counts each `reference + mode` pair and revokes the Blob URL after the final release.

For published references, `useAttachmentUrl` calls the resolver directly. `createPreviewAttachmentUrls()` caches the resulting Blob URL in `objectUrls` and has no published-reference lease/ref-count/release path.

Consequences inside one still-live preview runtime:

- route/presentation unmount removes the UI consumer but does not revoke the published Blob URL;
- a post attachment removed by Edit loses its current published reference, but the prior Blob URL remains retained;
- Hide makes the public attachment reference unavailable to the current resolver, but a previously created published Blob URL remains retained;
- switching between pages/presentations does not release the old URL;
- download/inline/text are separate cache keys and can all remain retained;
- a published attachment used both as a Markdown inline image and attachment display has multiple current consumers, but there is no final-consumer accounting for that reference/mode.

The resolver does correctly re-check current attachment admission before returning a URL on a later render. The defect is the lifetime of URLs already created, not the current metadata admission check.

Whole-runtime `dispose()` eventually revokes these URLs, but that is later than the required final-consumer lifecycle boundary.

### Instance B — successful protected one-shot downloads

Complaint Case/Appeal evidence uses the shared `ResourceDownloadLink` in preview.

`createP3ResourceDownload()` correctly:
- dispatches the real guarded GET;
- verifies current session continuity;
- requires 200, octet-stream and attachment disposition;
- builds a Blob from the admitted response;
- creates a Blob URL;
- triggers the browser save.

On success the Blob URL is added to an internal Set but is not released after the one-shot save operation completes. It is revoked only when the whole resource-download host is disposed.

After a successful one-shot download there is no remaining UI consumer that needs this URL, so retaining it until runtime disposal violates the same final-consumer lifetime rule.

Save failure does revoke immediately; whole-runtime dispose also revokes all retained successful downloads. The missing case is successful operation completion.

### Same-class census

Fresh census of final P3 runtime Object URL ownership found two runtime classes:

1. `createPreviewAttachmentUrls`
   - draft presentation: **correct final-consumer lease/release**;
   - published presentation: **R11-F01**;
2. `createP3ResourceDownload`
   - failed save: immediate revoke;
   - successful one-shot protected download: **R11-F01**;
   - whole-runtime dispose: final sweep works.

Other PR `createObjectURL` occurrences are tests, diagnostics or harness instrumentation and do not create a third final P3 runtime ownership class.

### Required correction evidence later

A corrected head must demonstrate, through the same production UI/native ports:

1. published `download`, `inline` and `text` URLs are released when their final live consumer disappears;
2. multiple simultaneous consumers of the same published reference/mode do not revoke the URL while another consumer is still mounted;
3. route/presentation replacement releases no-longer-used published URLs;
4. Edit Remove/Save and Hide make obsolete published URLs releasable at the corresponding current-reference transition;
5. a successful protected one-shot download releases its temporary Blob URL after it is no longer needed;
6. Reset/runtime dispose still performs the complete final sweep;
7. draft lifetime remains correct;
8. no production R2/scheduler/storage cleanup is introduced.

Implementation technique is not prescribed; only the lifecycle contract is required.

## 1. Product/source-of-truth boundary

Before R11 source review, current project and attachment-related SoT were read from current `main`:

- `PROJECT.md`;
- `PROJECT_STATE.md`;
- `docs/EDITOR.md`;
- `docs/ADMIN_PANEL.md`;
- `docs/moderation/COMPLAINTS.md`;
- `docs/auth/AUTHORIZATION.md`.

Fresh scope classification:

- attachment UI, temporary operation semantics, published/private presentation, current authorization, protected resources and local preview lifetime are current #373 scope;
- real Cloudflare R2, deployment bindings, production cleanup scheduling and durable orphan cleanup are Stage 6 / future infrastructure and are not R11 defects.

## 2. Real upload route and validation

Fresh source review confirmed the preview uses the existing `routes/attachment-upload.ts`, not a preview upload endpoint.

The route preserves:
- current authenticated session;
- same-origin mutation guard;
- typed editor context/draft/attachment IDs;
- real editor-write authorization;
- active-account and current measure admission;
- stable-ID committed replay;
- current upload/cancel route methods and status mapping;
- current store and bucket interfaces.

The actual upload path calls `storePrivateAttachmentStream`.

Current production validation is therefore reused:
- default maximum 50,000,000 bytes;
- declared length is not trusted without matching streamed bytes;
- prefix sniffing;
- forbidden executable extensions/MIMEs/signatures;
- binary signature/extension/MIME consistency;
- text/source handling;
- ZIP/container structural validation;
- invalid/unsupported/suspicious rejection;
- safe text response type;
- no active HTML/SVG/script rendering.

No duplicate/weakened preview validator was found.

## 3. Upload progress / retry / remove / cancel

Fresh `editor-attachments.tsx` review confirmed:
- upload starts immediately through XHR;
- upload progress is exposed by the real editor UI;
- stable attachment ID and operation ID are retained for ambiguous retry;
- determinate rejections can be removed locally;
- pending/ambiguous uploads block publication until resolved or removed;
- Cancel aborts active XHRs, retires the current operation through the real DELETE action and moves the editor to a fresh operation;
- late progress/ACK from removed/cancelled work does not repopulate current selection;
- account/scope changes fence stale completions;
- published-edit terminal generation loss can create a fresh operation and retry retained File bytes;
- local Remove intent survives subsequent published rebase.

The relevant existing tests were inspected as source; they were not executed in R11.

No new upload-operation defect was confirmed.

## 4. Draft attachment references

Fresh source review confirmed current draft references bind:
- authenticated actor;
- editor context;
- operation/generation;
- attachment ID.

P2 `presentationAsset()` refuses:
- missing actor;
- wrong/stale scope;
- completed/cancelled generation;
- missing/non-type-checked metadata;
- missing/inconsistent bytes.

Draft Blob presentation uses current admitted bytes and a ref-counted lease per reference/mode.

Fresh lifetime source test demonstrates two consumers sharing one draft URL, retaining it while one consumer remains and revoking it after the final consumer disappears.

Draft lifetime is **not** part of R11-F01.

## 5. Published references / publication / Edit Remove

Fresh P2 source review confirmed publication is a real connected reference transition:
- selected draft IDs must belong to the current generation;
- retained IDs must belong to the current published set;
- publication moves selected refs into the published post set;
- completed operation becomes terminal;
- Edit with `retainedAttachmentIds: []` removes the published reference;
- `readPublishedAttachment` and native `presentationAsset` both check current published membership and current public visibility.

Source integration coverage also shows:
- before publication, guest cannot read draft bytes;
- after publication, the public route can read the published ref;
- Hide makes the public route unavailable;
- Edit Remove makes the public route unavailable;
- fresh preview controller resets transient publication state.

The metadata/reference transition itself is connected. The remaining Blob URL lifetime after those transitions is R11-F01.

## 6. Native presentation modes

Fresh shared presentation review confirmed:
- `download`: octet-stream Blob/download semantics;
- `inline`: only type-checked PNG/JPEG/GIF/WebP;
- `text`: only detected text, bounded to 1 MB;
- unsupported preview mode returns no current presentation;
- raster original opens in a separate inert Blob tab;
- text/source preview is plain text;
- unknown/non-previewable types remain download-only;
- filename is rendered direction-safely in UI;
- production resource response uses safe Content-Disposition where applicable;
- CSP sandbox, no-store and nosniff are retained by the HTTP resource route.

Different modes intentionally use different Blob URLs.

No mode/MIME presentation defect was confirmed apart from R11-F01 lifetime.

## 7. Byte/range semantics

The preview bucket implements the current typed `PrivateAttachmentBucket` interface.

Fresh source review confirmed:
- reservation ownership;
- one physical reservation/write identity;
- exact declared byte length;
- stale actor cannot commit a delayed PUT;
- `get({range:{offset,length}})` validates safe integer bounds;
- returned body is exactly the requested slice while reporting full object size;
- referenced payloads are not deleted through the transient failed-upload cleanup seam.

The current download/evidence routes request the complete verified object using that typed range interface.

No range defect was confirmed.

## 8. Upload fault profiles

Current preview scenarios cover:
- bucket unavailable;
- attachment storage unavailable;
- delayed upload.

Fresh source review confirmed:
- unavailable scenarios do not manufacture native bytes;
- delayed upload observes the current request signal before commit;
- XHR termination during controller/page disposal is wired through the real local transport;
- Reset/new controller does not retain transient draft bytes/selection.

The broader body-abort defect after a fetch has already resolved to `Response` remains the separately confirmed **R5-F02**. It is not duplicated as R11-F02.

## 9. Suspicious upload / Security event

Fresh P3 and upload-route source review confirmed:
- a type/signature mismatch is rejected by the real validator;
- suspicious rejection calls `recordSecurityEvent`;
- the Security event uses a stable server-derived evidence key and bounded durable fields;
- the rejected file does not become a draft/published attachment;
- ordinary member cannot open Security/Attachments;
- the independently authorized Security surface exposes the event to an admitted actor.

No Security-event attachment defect was confirmed.

## 10. Hidden published attachment resource

Fresh source review covered:
- `routes/admin-forum-hidden-attachment.ts`;
- `readHiddenAttachment`;
- current P2 hidden queue capability.

The private resource requires:
- current active session;
- independent current `forum.content.visibility.manage`;
- exact topic/post/attachment relationship;
- current post/topic hidden state;
- current type-checked published attachment membership.

Fresh source integration sequence confirms:
- after Hide: private hidden resource 200, public attachment resource 404;
- ordinary member: private hidden resource 403;
- after Restore: public resource 200, private hidden resource 404.

No hidden-resource authorization defect was confirmed.

The stale previously-created public Blob lifetime after Hide is part of R11-F01.

## 11. Complaint Case / Appeal retained evidence

Fresh source review confirmed Case evidence is a retained private snapshot of the attachment reference at Case creation.

The current Case/Appeal evidence routes:
- require current reviewer admission;
- use independent appeal-review permission where appropriate;
- resolve exact case/appeal/evidence membership;
- read the exact retained byte size from the private bucket;
- require returned body and size to match;
- return `application/octet-stream`;
- force attachment Content-Disposition with bounded ASCII fallback plus RFC5987-style encoded filename;
- use private/no-store, nosniff and CSP sandbox;
- return controlled 503 on bucket/storage failure.

Fresh connected source flow confirms:
- an attachment can be published, captured as complaint evidence, then removed from the current post;
- the public attachment route becomes 404 after the edit;
- the retained Case evidence still returns the original bytes through the guarded resource;
- foreign evidence ID is rejected;
- Appeal evidence uses the retained same bytes;
- appeal-only reviewer admission remains independent from ordinary Case review.

No evidence-retention/access defect was confirmed.

The temporary Blob created by the preview's successful evidence download is part of R11-F01.

## 12. Protected download UI

The production default remains a native resource link.

Only the virtual preview host provides `ResourceDownloadProvider`, which:
- turns the protected resource into an in-app button rather than leaking a Pages navigation;
- prevents duplicate concurrent clicks;
- owns an AbortController;
- aborts unfinished operation on component unmount;
- reports real failure in the current UI.

`createP3ResourceDownload` consumes the real guarded route response and verifies the initiating preview session remains current before creating/saving a Blob.

No bypass or fabricated success was found.

Successful temporary Blob lifetime is R11-F01.

## 13. Reset/dispose/stale generation

Fresh final-runtime review confirmed:
- P3 owns one attachment presentation registry and one protected-download host;
- full runtime dispose revokes every URL still tracked by both;
- pagehide/reset also aborts local transport and delayed upload work;
- new actor/controller starts from fresh transient attachment state;
- unrelated origin data is not the attachment runtime's cleanup target.

Therefore whole-runtime cleanup works.

R11-F01 is specifically the earlier final-consumer cleanup boundary inside a still-live runtime.

## 14. Tests/harness actuality observed during source review

No tests were executed.

Source inspection found:
- draft lifetime unit coverage asserts final-consumer release;
- published URL tests assert only reuse plus whole-registry dispose;
- protected resource tests assert successful Blob revocation only after `download.dispose()`;
- P3 interaction harness supplies a no-op presentation `revokeObjectURL`, so it cannot detect published presentation cleanup;
- current P4 browser source checks draft URLs disappear on Remove and all URLs disappear on final pagehide/reset, but does not check published URL release after route replacement/Hide/Edit Remove or immediate post-download release.

These source observations support the implementation finding but R14 remains the dedicated full test/fixture actuality block.

## 15. Current-Stage / future-scope filter

The following are **not R11 defects**:
- real Cloudflare R2 credentials/binding;
- production bucket provisioning;
- durable orphan scheduler/cleanup worker;
- production filesystem/object lifecycle parity;
- deployed Pages/Worker resource smoke;
- future malware scanner/provider integration;
- final Stage-5 broad visual acceptance.

R11-F01 is entirely local to the current #373 preview browser lifetime port.

## 16. Reverse-gap / same-class closure

| R11 class | Fresh result |
|---|---|
| upload route | connected to production route |
| validation | production validator reused |
| progress | connected |
| retry | connected |
| remove | connected |
| cancel | connected |
| stale upload completion | fenced |
| draft reference admission | connected |
| draft Blob lifetime | final-consumer release works |
| published reference admission | connected |
| published download/inline/text | connected |
| published Blob final-consumer lifetime | **R11-F01** |
| filename/MIME/inert preview | connected |
| range semantics | connected |
| bucket/storage/delay faults | connected |
| suspicious Security event | connected |
| hidden private resource | connected |
| Complaint Case evidence | connected |
| Complaint Appeal evidence | connected |
| protected download admission | connected |
| protected successful one-shot Blob lifetime | **R11-F01** |
| Reset/runtime dispose | complete final sweep |
| body abort after resolved Response | already **R5-F02**, not duplicated |
| new current-task findings | **1 consolidated finding: R11-F01** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 17. Closure

R11 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **HOLD on R11-F01**.

Current fresh-review finding set:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- R9-F01;
- R10-F01;
- **R11-F01**.

No correction handoff is authorized before R18.

**STOP before R12.**
