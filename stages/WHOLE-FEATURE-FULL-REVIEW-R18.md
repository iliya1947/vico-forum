# R18 — Historical-class re-census, future-scope filter and final gap audit

Implementation PR #373 exact head:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

Merge base:
`34ba66a583c1920dec2483a3ac1f2a5cc62575e0`

## Verdict

**R18 COMPLETE / HOLD.**

The new coordinator R0–R18 source review is now complete on the stable exact head. This is **not** whole-feature PASS and does not authorize independent review, CI, Chromium acceptance, merge, deploy or P6.

Final current-task source finding set: **9 findings**:

1. R4-F01
2. R5-F01
3. R5-F02
4. R6-F01
5. R9-F01
6. R10-F01
7. R11-F01
8. R12-F01
9. R13-F01

New R18 findings: **0**.

Canonical unified correction package:
`stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`

## 1. Historical-class re-census

Every class required by R18 was rechecked against the current exact source rather than accepted from the old B1–B13 records.

### 1.1 Route/export adaptation

Rechecked current generated route/export mechanisms:

- `build/route-manifest.ts` derives IDs/files/path/index/caseSensitive from the actual Framework route config and rejects duplicate/invalid IDs or missing files;
- `build/route-modules.ts` generates imports from the manifest and validates source exports before bundle;
- `build/route-exports.ts` accepts the current Framework contract exports, explicitly bounds helper exports and rejects unsupported/wildcard/destructured runtime exports;
- root Layout adaptation remains explicitly token-checked;
- `route-adapter.ts` preserves component/ErrorBoundary props, loader/action/client loader/client action, middleware, handle and shouldRevalidate semantics;
- resource routes use original server handlers; screen routes delegate original server work through the Static Handler pipeline.

No new route/export adaptation defect was confirmed.

### 1.2 Address/navigation

Rechecked the Pages codec, Data Router history adapter, arbitrary authored-link boundary, redirects, hashes and current native/document consumers.

The current defect remains **R4-F01**:

- Markdown authored same-origin screen URLs use `browserAddress().linkHref()`, whose current classifier can leave a wildcard/not-found file-shaped screen URL native;
- profile website links use the validated HTTP URL directly and therefore bypass the preview address port entirely for same-origin forum-screen targets.

Same-class native/user-authored link recensus did not find a third current instance. GitHub profile links are externally constrained; current internal Links/permalinks/controller Share already use the Pages address boundary.

### 1.3 HTTP/error semantics

Rechecked generated resource matching, screen-vs-resource classification, Static Handler conversion, method/query/headers/body, redirects, HEAD/bodyless response handling, XHR, origin and abort behavior.

Two existing findings remain:

- **R5-F01** — `nativeAsset()` still delegates any same-origin GET/HEAD file-shaped path with no literal/concrete route segment. A virtual application URL that matches only dynamic/index/wildcard routes can therefore escape the generated application/not-found path to native Pages fetch.
- **R5-F02** — the full-P1 fetch wrapper still removes caller/owned abort listeners and removes its AbortController from `activeRequests` as soon as the fetch Promise resolves to a Response. Later body consumption is therefore no longer owned by that request lifetime. Current XHR then awaits `response.text()`; protected resource download awaits `response.blob()`.

No additional HTTP/error defect class was confirmed.

### 1.4 Async DOM commit / races

Fresh recheck covered:

- browser POP generation token in Pages history;
- replacement-generation fencing in the resource transport;
- signal-aware delayed preview capability;
- request-context finalization;
- controller generation replacement and synchronous pagehide disposal;
- P3 navigation helpers and committed result assertions.

The test-false-positive re-census below still isolates one Owner Refresh proof gap. No second async DOM/stale-commit defect was confirmed.

### 1.5 Fixture cardinality and integrity

Fresh recheck confirmed:

- raw baseline identities, actors, roles, assignments, overrides, forum entities, attachments, personal state and domain facts are validated by `assertP2RawBaselineIntegrity` plus domain integrity;
- duplicate/empty identities, broken ownership/references, invalid best-answer/read-state/self-block and credential/account-state inconsistencies are rejected;
- the current baseline deliberately contains enough participant rows to exercise Admin Users multi-page cardinality;
- empty/scenario overlays preserve the same raw identity/structure registry and remove dependent facts together rather than manufacturing screen DTOs.

No fixture-cardinality/integrity defect was confirmed.

### 1.6 Mail consumers

Fresh recheck compared the canonical production mail-purpose union with the shipped preview inbox.

Canonical purposes remain exactly:

- email-verification;
- password-reset;
- password-create;
- email-change-confirmation;
- email-change-verification.

`previewMailLabels` is a complete typed Record over that union. The inbox keeps recipient+purpose distinct, replaces only the same pair, does not expose operation IDs/proof URLs in controller summaries, rejects foreign origin and clears on runtime disposal/reset. Current P4 source exercises all accepted synthetic account-mail flows.

No missing mail-purpose consumer was confirmed. R9-F01 concerns negative Auth/Settings infrastructure outcomes, not a missing sixth mail purpose.

### 1.7 Blob/Object URL lifetime

Fresh exact-source census of final P3 runtime Object URL owners confirms **R11-F01** remains exactly two current runtime classes:

1. `createPreviewAttachmentUrls`
   - draft reference+mode uses lease/ref-count/release and is correct;
   - published reference+mode is cached until whole-runtime disposal and has no final-consumer release.
2. `createP3ResourceDownload`
   - save failure revokes immediately;
   - successful protected one-shot download retains its temporary Object URL until whole-runtime disposal.

No third final P3 Object URL owner was found in the current PR source. Other occurrences are tests/diagnostics/harness instrumentation.

### 1.8 Test false-positive

A fresh direct-click/idle scan of the current P3 whole-feature interaction source again found one real false-positive proof:

- **R13-F01 Owner Overview Refresh** clicks the visible Refresh Link and then waits only for an already-true `navigation.state === "idle"`.

The same scan also flags the generic `clickSubmit` helper syntactically, but that helper only initiates submission; its callers assert concrete actionData/loaderData/DOM/state outcomes. `clickAndCommitNavigation` explicitly observes non-idle transition and a new location key. Other navigation helpers assert destination and rendered result.

Confirmed current false-positive instances: **1**.

### 1.9 Lifecycle cleanup

Fresh recheck covered transport/XHR ownership, request controllers, timers, message/pagehide/hash/pop listeners, router/root, theme/provider ports, mail inbox, document nodes, draft/protected/published Object URLs and preview-specific persistence.

Existing lifecycle findings remain:

- **R5-F02** — response-body lifetime outlives fetch abort ownership;
- **R6-F01** — `ScrollRestoration` owns `sessionStorage["vico-preview-scroll-positions"]`, but Reset/runtime dispose never removes that preview-specific key;
- **R11-F01** — published/protected successful Object URLs outlive final consumers.

No second preview-specific persistent storage key requiring Reset cleanup was confirmed.

### 1.10 Production-default regressions

Fresh recensus of the shared production seams confirms the preview still installs optional ports/providers while native production defaults remain independent:

- `browserAddress()` defaults to native window location/history/href/link behavior;
- provider navigation defaults to Better Auth/native continuation when no preview owner is installed;
- `AttachmentUrlContext` defaults to the original guarded HTTP attachment URL;
- `ResourceDownloadLink` renders a native anchor without the preview provider;
- root locale/dir resolution is shared and contains no preview dependency;
- the PR patch contains **zero** reverse `ui-preview` references from changed production app/db files.

The DB-neutral extracted error/contract modules remain production-owned, not preview runtime imports. No new production-default regression was confirmed.

## 2. Fresh negative-profile re-census

The final scenario catalogue was re-read on exact head.

It still contains normal/empty/measures, Google, five mail transport outcomes, three attachment profiles, two publication profiles, two Complaint submit profiles and localization/generation profiles.

It still does **not** expose the current product negative-state families below, so the existing consolidated findings remain valid.

### R9-F01 — Auth/Settings negative-state profile

Current missing shipped classes remain:

- Auth/session and registration-settings storage unavailable;
- non-password-change auth lifecycle budget/rate-limited or unavailable outcomes;
- Settings controlled unavailable outcomes for registration/privacy/account/admin-preferences capability reads/writes;
- browser-selectable aged/not-fresh current session.

The existing password-change local 429 path remains present and is excluded.

### R10-F01 — Forum negative-state profile

Current missing shipped classes remain:

- Forum storage unavailable, preserving route-specific full-failure vs optional-private degradation semantics;
- Forum write cooldown/rate-limited outcome for current write families;
- AuthorizationUnavailable distinct from ordinary 401/403.

### R12-F01 — protected-administration negative-state profile

Current missing shipped classes remain:

- Moderator/Admin AP-10 administrative restrictions for the current `admin.forum`, `admin.complaints`, `admin.security` and `admin.usersAccess` permission families;
- typed Admin Forum/Users/History, structure/move, Measures, protected unified-profile and Owner-lifecycle unavailable/uncertain states;
- Complaint submit rate-limited;
- representative reviewer-side Complaint operation fault.

The common AuthorizationUnavailable gap remains owned by R10-F01 and is not duplicated. Existing Owner Localization unavailable behavior remains represented and is not added to R12-F01.

No new negative-profile defect class was confirmed.

## 3. Complete changed-file gap audit

PR #373 still contains **295 changed files**.

A fresh path-to-subject mapping was rebuilt for R2–R17. Initial mechanical mapping left a small set of files requiring manual semantic assignment; each was read from exact source.

Final result:

- changed files with at least one subject review block beyond the general R2 diff census: **295/295**;
- changed files with no substantive review block: **0**.

Manual edge assignments included:

- P0 document/index/main/routes declarations/config → R3/R6/R16 as applicable;
- hidden queue → R10/R12;
- public-read context → R8/R10;
- scenario profile → R7/R9–R12;
- preview mail/scenario catalogue → R9–R12;
- request-attempts → R8/R9/R12;
- preview.css → R16/R17.

No changed file remains review-orphaned.

## 4. Cross-block final questions

### Requirement without evidence

R1's fresh matrix contains **163 unique requirement/boundary IDs**, with zero unowned requirements and zero empty implementation/evidence locators.

After R3–R17, every source-checkable family has either:
- current source evidence;
- one of the nine confirmed findings;
- or an explicit later runtime/separate-product gate.

No additional normative requirement without an owner/evidence surface was found.

Runtime execution is intentionally not claimed and remains unavailable until correction + independent review:
- coordinator CI;
- canonical Chromium acceptance;
- anti-drift execution;
- connected/applicable runtime checks.

Broader final Worker/runtime UI/UX product acceptance remains a separate product gate, not #373 source evidence.

### Changed file without a block

**0 / 295.**

### Visible control without proof

Fresh R13 source/control inventory plus R18 false-positive re-census leaves exactly one:

- **R13-F01 Owner Overview Refresh**.

No second unclassified visible control family was confirmed.

### Shared seam without reverse-consumer review

None confirmed.

The shared browser address, root document, provider navigation, attachment URL, protected download, extracted DB-neutral error/contracts and production service refactors are covered by the current R15 reverse-consumer review; R18 additionally rechecked their production-default direction and found zero production→preview reverse references in the changed source patch.

### Finding without same-class census

None.

All nine current findings have a same-class boundary:

- R4-F01 — arbitrary native/user-authored same-origin screen links: 2 confirmed instances;
- R5-F01 — one file-shaped virtual-application/native-asset classifier class;
- R5-F02 — one fetch/body-lifetime ownership class affecting direct body consumers and XHR;
- R6-F01 — one preview-specific persisted scroll key;
- R9-F01 — one Auth/Settings negative-profile family, enumerated by operation/capability class;
- R10-F01 — one Forum negative-profile family with storage/rate/authz classes enumerated;
- R11-F01 — two final P3 Object URL ownership instances under one final-consumer lifetime contract;
- R12-F01 — one protected-administration negative-profile family with restricted/outage/Complaint classes enumerated;
- R13-F01 — one false-positive visible-control proof instance.

### Finding not classified by Stage/scope

None.

Every open finding below is classified as **current #373 task defect**.

## 5. Final Stage/scope classification

### Current #373 defects — correction required

1. R4-F01
2. R5-F01
3. R5-F02
4. R6-F01
5. R9-F01
6. R10-F01
7. R11-F01
8. R12-F01
9. R13-F01

### Unrelated defect of current UI/UX Stage

**None confirmed by R0–R18.**

### Future Stage/product work — not correction-package defects

The following remain outside this #373 correction package:

- real production/Neon/PostgreSQL outage injection;
- deployed Hyperdrive/R2/Queue/provider behavior;
- real Google OAuth/provider credentials and delivery;
- production/deployed Owner binding and separate Owner runtime infrastructure;
- Stage-6 Infrastructure implementation;
- production durable transaction/backup/restore acceptance;
- P6 actually-published Pages/source-SHA smoke after merge;
- broader final real Worker/runtime UI/UX product/visual acceptance;
- public release Stage 7 work.

These boundaries must not be represented as already implemented/accepted, but their absence is not a #373 defect.

## 6. Final source verdict

R0–R18 source review status:

- R0 complete;
- R1 complete;
- R2 complete;
- R3 PASS;
- R4 HOLD;
- R5 HOLD;
- R6 HOLD;
- R7 PASS;
- R8 PASS;
- R9 HOLD;
- R10 HOLD;
- R11 HOLD;
- R12 HOLD;
- R13 HOLD;
- R14 PASS;
- R15 PASS;
- R16 PASS;
- R17 PASS;
- R18 HOLD.

**FINAL COORDINATOR SOURCE VERDICT: HOLD on 9 current-task findings.**

This source review cannot become SOURCE PASS on `9206ffe586479c1149f4409e4222490507a78136`.

The next implementation step, when explicitly authorized, is one unified correction package containing all nine findings. No defect-by-defect handoff is permitted.

After one corrected stable head:
1. Mira performs corrected-head blast-radius review under AGENTS.md;
2. affected R-blocks/same-class censuses are repeated as required;
3. only after coordinator SOURCE PASS is independent whole-feature review permitted;
4. only after independent PASS may Mira run applicable CI/Chromium/connected acceptance.

**STOP after R18. No implementer is READY until explicit developer continuation.**
