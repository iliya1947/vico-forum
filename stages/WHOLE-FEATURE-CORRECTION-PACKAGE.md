# Whole-feature unified correction package after R0–R18

Implementation under review:
PR #373 exact `9206ffe586479c1149f4409e4222490507a78136`.

Coordinator source verdict:
**HOLD on 9 confirmed current-task defects.**

Canonical final review:
`stages/WHOLE-FEATURE-FULL-REVIEW-R18.md`

## Required result

Correct **all nine** confirmed findings below on one stable implementation head.

This is one correction package. Do not split it into defect-by-defect handoffs.

Implementation technique is not prescribed unless the existing product/PLAN contract fixes the boundary. Do not expand into future Stage work.

---

## R4-F01 — native/user-authored same-origin screen URLs can bypass the Pages address boundary

### Symptom

Two current same-class instances bypass the canonical preview address boundary:

1. Markdown-authored same-origin URLs that resolve only through the wildcard/not-found screen can be left as native root-absolute URLs by `previewScreenLinkHref()`.
2. Profile website URLs are rendered as validated raw HTTP(S) anchors and do not use the browser-address presentation port, so a same-origin forum-screen website target bypasses Pages encoding.

### Required behavior

All same-origin **screen/document** destinations presented by these arbitrary authored/native link classes must cross the common Pages address boundary. Real external HTTP(S), GitHub-profile, mailto and actual native resource/download destinations must retain their native behavior.

### Proven scope / same-class census

Current arbitrary/native authored-link families were re-censused. Confirmed affected instances: **2** above. No third current instance was confirmed.

### Done / regression evidence

Evidence must fail on the reviewed faulty head and prove:

- authored same-origin wildcard/not-found URL opens the real preview 404 through a Pages bootstrap href;
- same-origin profile website screen URL also crosses the common boundary;
- click, copy/paste and new-tab/document navigation remain valid;
- loader-only guarded aliases remain valid;
- external/resource/mailto behavior remains native;
- no feature-specific URL table is introduced.

### Explicitly excluded

No new product routing feature, production redirect topology or future deployment work.

---

## R5-F01 — file-shaped virtual application paths can escape to native Pages fetch

### Symptom

The current full-P1 `nativeAsset()` rule treats a same-origin GET/HEAD file-shaped pathname as native when no route with a literal/concrete path segment matched.

A virtual application URL handled only by dynamic/index/wildcard routing can therefore be delegated to the physical Pages host instead of the generated application route/not-found path.

### Required behavior

Virtual application paths must remain in the generated application dispatcher even when file-shaped. Native delegation must be limited to actual hosted/native artifact/resource destinations rather than inferred solely from a filename-looking path.

### Proven scope / same-class census

One classifier class affects all current file-shaped virtual application paths whose matched route chain lacks a literal segment, including the current locale wildcard/not-found case. No second independent classifier was found.

### Done / regression evidence

Prove at least:

- `/en/no-such.css` remains in-process and reaches the current application 404;
- representative dynamic/index/wildcard file-shaped application paths do not escape;
- actual preview build assets still use native GET/HEAD;
- unknown application/API traffic remains fail-closed;
- production defaults remain unchanged.

### Explicitly excluded

No general-purpose asset server, backend proxy or future CDN/deployment implementation.

---

## R5-F02 — fetch abort ownership ends before Response body consumption

### Symptom

The full-P1 fetch wrapper removes the caller-abort listener and owned AbortController from `activeRequests` when the fetch Promise resolves to a `Response`.

Current consumers can still be reading that response body afterwards:

- local XHR awaits `response.text()`;
- protected resource download awaits `response.blob()`;
- direct fetch consumers can also read a still-readable body.

Reset/dispose or caller abort in that interval no longer owns/cancels the body lifetime.

### Required behavior

The local fetch contract must preserve abort/reset/dispose semantics through current response-body consumption rather than only through response-header resolution.

### Proven scope / same-class census

One request/body-lifetime ownership class. Current concrete consumers include direct response-body reads, local XHR and protected download.

### Done / regression evidence

The faulty head must fail evidence proving:

- caller abort after Response creation but before body read settles aborts/invalidates that read;
- Reset/dispose during that interval cannot complete as a successful read;
- local XHR terminates with abort rather than load/success;
- protected/direct body consumers retain their current success/error semantics when not aborted;
- no external fetch fallback is introduced.

### Explicitly excluded

Hypothetical future streaming APIs not currently consumed by #373.

---

## R6-F01 — Reset/dispose leaves preview-owned scroll sessionStorage behind

### Symptom

The final runtime mounts React Router `ScrollRestoration` with:

`storageKey: "vico-preview-scroll-positions"`

Reset/runtime dispose does not remove that preview-specific sessionStorage key.

A replacement generation on the same origin can therefore inherit persistence owned by the previous preview generation.

### Required behavior

Reset/dispose must clear preview-owned scroll persistence while preserving unrelated/product browser storage.

### Proven scope / same-class census

Fresh preview-specific persistence census found one current storage key requiring explicit generation cleanup: `vico-preview-scroll-positions`.

History-state scroll identity is generation/document state, while theme/editor/admin preference keys are real product/user preferences and intentionally survive.

### Done / regression evidence

Prove:

- Reset removes old preview scroll persistence;
- replacement actor/scenario generation cannot consume old preview scroll positions;
- BFCache behavior remains valid where the document is intentionally preserved;
- unrelated localStorage and production preference keys remain intact.

### Explicitly excluded

Do not clear all origin storage or erase legitimate product preferences.

---

## R9-F01 — incomplete shipped Auth/Settings negative-state profile

### Symptom

The controller/browser composition cannot select several already-existing current product Auth/Settings failure states even though the real routes/clients/views contain those outcomes.

Missing shipped classes:

1. Auth/session and registration-settings storage unavailable.
2. Non-password-change auth lifecycle budget/rate-limited or unavailable outcomes across current verification/recovery/password-create/email-change/Google-unlink flows.
3. Controlled Settings unavailable outcomes for registration/privacy/account/admin-preference capability reads/writes.
4. Aged/not-fresh current session for Account & security.

The current password-change three-attempt local 429 path already exists and is **not** part of the gap. Registry/localization unavailable is also already represented.

### Required behavior

Provide bounded typed preview infrastructure outcomes that drive the **existing real product routes/clients/UI** through these current error states.

### Proven scope / same-class census

One Auth/Settings negative-profile family, enumerated by the four classes above. No need for one scenario per button if a bounded operation/capability selector covers the family.

### Done / regression evidence

Through real product surfaces prove:

- classified Auth/Settings unavailable reaches current safe 503/fail-closed presentation;
- representative non-password-change lifecycle rate-limit/unavailable preserves current result/status semantics;
- browser-selectable not-fresh Account state renders the existing reauthentication/freshness behavior and keeps session revocation fail-closed;
- current password-change 429 and registry-unavailable remain distinct;
- faults are selected at typed infrastructure/capability/operation boundaries, not by controller-injected actionData.

### Explicitly excluded

Real PostgreSQL/Better Auth storage failure, real provider delivery, Google OAuth, anti-bot and deployed Stage-6 fault injection.

---

## R10-F01 — incomplete shipped Forum negative-state profile

### Symptom

The shipped preview has no browser-selectable typed outcome for:

1. `ForumStorageUnavailableError`;
2. `ForumWriteRateLimitError`;
3. `AuthorizationUnavailableError`.

Current product routes/helpers already distinguish these outcomes from ordinary denial and contain current user-visible behavior.

### Required behavior

Provide bounded typed Forum/authorization infrastructure outcomes while preserving each real route/helper's current distinction between full 503, optional-private degradation, 429 mutation feedback and ordinary 401/403.

### Proven scope / same-class census

One Forum negative-profile family with three current capability/error classes:

- storage unavailable;
- write cooldown/rate-limit;
- authorization unavailable.

Current representative write-rate family includes create topic, create reply and Help signal submission.

### Done / regression evidence

Prove through the unchanged real product handlers/UI:

- representative Forum read/write storage-unavailable behavior;
- representative write rate-limit reaches existing real 429/result feedback including retry semantics;
- representative authorization-unavailable reaches current controlled 503/degradation;
- existing 401/403, conflict, localization, attachments and Complaint profiles remain distinct;
- no fake actionData or blanket generic failure.

### Explicitly excluded

Real production DB outage, real RBAC storage failure, production cooldown storage or deployed fault injection.

---

## R11-F01 — final-consumer Object URL lifetime is incomplete

### Symptom

Two current native-resource classes retain Object URLs beyond the final consumer:

1. **Published attachment presentation** — published download/inline/text URLs are cached until whole-runtime dispose; unlike draft refs, they have no lease/ref-count/final-consumer release.
2. **Successful protected one-shot download** — the temporary Object URL is retained in the resource-download Set after save succeeds and is revoked only at whole-runtime dispose.

### Required behavior

Object URLs must remain valid while a current consumer needs them and be released when their final consumer/one-shot operation ends.

### Proven scope / same-class census

Fresh final-runtime census found exactly these two affected ownership instances. Draft presentation lifetime is correct; failed protected save revokes immediately; runtime dispose remains a valid final sweep.

### Done / regression evidence

Prove:

- published download/inline/text URL releases after last live consumer;
- simultaneous consumers of the same published reference/mode do not revoke each other early;
- route/presentation replacement releases obsolete URLs;
- Edit Remove/Save and Hide/unavailability make obsolete published URLs releasable;
- successful protected one-shot download releases its temporary URL after save no longer needs it;
- draft lifetime and complete Reset/runtime final sweep remain correct.

### Explicitly excluded

Production attachment garbage collection, R2 lifecycle, scheduler or durable storage cleanup.

---

## R12-F01 — incomplete protected-administration negative-state profile

### Symptom

The shipped controller cannot review the complete current protected-state matrix.

Missing classes:

1. AP-10 administrative restrictions on Moderator/Admin for:
   - `admin.forum`;
   - `admin.complaints`;
   - `admin.security`;
   - `admin.usersAccess`.
2. Typed unavailable states for current Admin Forum/Users/History, structure/move, Measures, protected unified-profile sections and Owner lifecycle/deactivation.
3. Complaint submit rate-limited.
4. Representative reviewer-side Complaint operation fault.

Current source adapters support more of these states in constructed tests, but controller actor switching rebuilds the generation and does not make the transient AP-10 restricted matrix reviewable as shipped.

The shared AuthorizationUnavailable class remains R10-F01 and must not be duplicated here. Owner Localization unavailable already has a representative shipped path.

### Required behavior

Expose bounded typed protected-state inputs through the existing real Admin/Measures/Complaints/Owner routes/views/capabilities.

### Proven scope / same-class census

One protected-administration negative-profile family with the four missing classes above. Ordinary 401/403, inactive, exact Owner, personal measures, Complaint submit conflict/unavailable and Owner localization outage are already represented and excluded.

### Done / regression evidence

Prove through real current product surfaces:

- at least representative shipped AP-10 restricted states across the four administrative restriction families;
- current typed Admin/Measures/private-profile/Owner-lifecycle unavailable presentation;
- Complaint submit rate-limited;
- at least one reviewer-side Complaint operation fault through its real action/UI;
- existing normal/denied/inactive/Owner and already-shipped fault states remain distinct;
- selection is operation/capability/state driven, not route text/button-name actionData fabrication.

### Explicitly excluded

Real Worker/Neon/Hyperdrive/R2/Queue/provider outage injection, production Owner binding, Stage-6 Infrastructure implementation and deployed acceptance.

---

## R13-F01 — Owner Overview Refresh proof is a false positive

### Symptom

The P3 whole-feature interaction test clicks the actual visible Owner Overview Refresh Link, then treats an already-true `router.state.navigation.state === "idle"` as completion.

The assertion can pass if the Refresh control becomes inert. P4 has no independent Refresh exercise.

### Required behavior

Regression evidence must prove the actual visible Refresh control caused a new relevant route read/revalidation and produced a fresh observable committed result.

### Proven scope / same-class census

Fresh click/commit scan found **one** current false-positive instance: Owner Overview Refresh.

The generic submit helper is not another instance because callers assert concrete results. Navigation helpers require observed transition/new location key or destination/DOM result.

### Done / regression evidence

The corrected evidence must:

- click the real visible Refresh control;
- observe a new read/revalidation or equivalent causal event;
- assert a fresh observable committed snapshot/result;
- fail if the control is inert;
- avoid direct internal shortcuts;
- avoid product behavior changes unless a real product defect is independently demonstrated.

### Explicitly excluded

No new Owner product function or Stage-6 monitoring implementation.

---

## Whole-package done criteria

1. All **9 findings** are corrected on one stable exact implementation head.
2. Same-class coverage above is addressed in the same correction head.
3. Regression evidence is capable of rejecting the reviewed faulty head for each finding.
4. Existing valid behavior from R3/R7/R8/R14/R15/R16/R17 is preserved.
5. Production defaults remain unchanged when preview infrastructure is absent.
6. No unrelated current-Stage issue or future Stage/product work is pulled into the correction.
7. Implementer completes self-check and records one stable exact head.

## Not part of this implementation handoff

- coordinator CI/Chromium/connected acceptance;
- independent whole-feature review;
- P6 deployed Pages smoke;
- Stage-6 external infrastructure;
- broader final real-runtime UI/UX product acceptance.

Those occur only after the corrected-head review gates defined by current AGENTS.md.
