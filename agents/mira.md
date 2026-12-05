# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

State: **R0 COMPLETE. R1 COMPLETE. R2 COMPLETE / PASS (diff census + architecture boundary only). R3 not started. No whole-feature verdict yet.**

Previous B1–B13 material is retained only as historical notes from incomplete/unreliable passes. It is not accepted as complete-review evidence and carries no PASS/HOLD authority for the new review.

Previously reported candidate findings:
- **B2-F01:** authored same-origin wildcard forum-404 URL bypasses Pages address boundary.
- **B8-F01:** published attachment Blob URLs remain alive after route/presentation replacement, edit removal or Hide because only draft refs have consumer leases.
- **B10-F01:** Owner Overview Refresh test accepts an already-idle router as success and does not prove a fresh route read/rendered snapshot.

B8 verified upload/cancel/publication, XHR, draft lifetime, MIME/modes, hidden attachment resource, protected complaint evidence, connected bucket/range state and reset/dispose.

B8-F01 repeats the R4-F04 lifetime class. It existed before R4; the correction added draft-only lifetime and the previous coordinator review accepted unchanged published caching without same-class census. This is logged in AGENT_ERRORS and the review method is expanded to every reference kind/mode/lifecycle transition.

B9 checked the current Admin/authz/AP-10/Complaints/Attention/exact-Owner and Super-admin Monitoring/History surfaces against the current product contracts. No new current-task finding was confirmed. External Google/Owner binding, production infrastructure/provider/runtime work and the wider Owner lifecycle not delivered by SA-01–SA-08 remain future Stage-6 scope, not #373 defects.

B10 used the canonical route/action/control census: 87/87 generated route probes, 29 action entries and 99 command variants were reconciled to current source; visible non-action control families were separately checked. One new current-task test defect was confirmed: the Owner Overview Refresh click is followed only by an already-true idle assertion, so the test can pass without proving refresh. Same-class scan found no second current click/submit instance.

B11 reviewed the current P4 Chromium harness, static host/network isolation, controller browser flows and one-off anti-drift experiment. Nine browser cases structurally cover the PLAN P4 preview-specific gate; unexpected backend-like network fails the harness. The isolated anti-drift proof remains applicable because its route-generation/product mutation surfaces are unchanged on the current implementation head. No new B11 current-task finding was confirmed. Fresh exact-head browser execution remains pending. Intermediate/tablet belongs to the separate final UI/UX product acceptance rather than the PLAN P4 preview-specific gate.

B12 independently rechecked the folded P5 cutover. There is one canonical public preview build/entry; old Preview product files are absent; P0/P1 are unpublished diagnostics. Shared browser-address/root/provider/attachment/download seams preserve native production defaults and production source has no reverse dependency on preview modules. Exact-head CI/acceptance resolution, clean-SHA/schema provenance, hashed build-key handling, main-only Pages publication and stale-main suppression are present. Current GitHub Actions docs were checked for `queue: max`; the workflow syntax is valid. No new B12 current-task finding was confirmed.

Existing B2-F01/B8-F01/B10-F01 remain open and require appropriate regression evidence after correction.

B13 completed the reverse-consumer census across all shared seams and rechecked the historical R1–R4 defect classes. No fourth current-task finding and no unrelated current-Stage blocker was confirmed. Final source verdict remains HOLD on exactly the three findings above. Main moved after B12 only by a log-only AGENT_LOGIC_ERRORS.md commit, so earlier technical grounds remain valid.

Reports:
- `stages/WHOLE-FEATURE-COORDINATOR-B8.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B9.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B10.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B11.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B12.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B13.md`
- `stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`

Fresh current-head runtime execution remains blocked by review order.

The prior handoff to Lena was withdrawn because Mira had not freshly completed the whole-feature verification in the current review session. Existing B2-F01/B8-F01/B10-F01 belong to the previous review and must be independently revalidated in the new R0–R18. Next: complete the new whole-feature verification before any correction handoff. Lena/Mark remain STOP; CI/acceptance blocked.


## New full-review plan

Canonical plan for the next Mira review:
`stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`.

It is the first review that is intended to qualify as a valid complete whole-feature review. Previous B1–B13 are only historical artifacts of incomplete/unreliable passes and are not treated as prior complete-review results. They may only point to places and defect classes that must be checked again. Current #373 head at plan creation: `9206ffe586479c1149f4409e4222490507a78136`; current main: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. The 462-ahead / 15-behind compare is relative to moving main and does not imply new code on the unchanged implementation head.

Lena/Mark/Leva/Ada STOP. CI/acceptance blocked until the full review order in AGENTS.md is satisfied.


R0 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R0.md`. R0 closed on #373 exact `9206ffe586479c1149f4409e4222490507a78136`, current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`, merge base `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. R1 has not started.

R1 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R1.md`. It maps 163 unique TASK/PLAN/UI-UX preview requirement/boundary IDs to implementation/evidence surfaces and R2–R18 owners; no old B1–B13 verdict was used. Stability recheck retained #373 exact `9206ffe586479c1149f4409e4222490507a78136` and main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. R2 has not started.

R2 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R2.md`. It reconciles 295/295 files (156 added, 136 modified, 3 deleted, +27,722/-3,479), 0 unclassified/duplicate paths; no second product/backend layer or undeclared schema/dependency/product expansion was confirmed. Shared/common production behavior changes are in-scope compatibility changes but remain unproven for production regression safety until R15.

R3 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R3.md`. R3 independently covers 87/87 route IDs/modules, route/export fail-closed behavior, generic Framework/Data Router adaptation, exact `react-router@8.3.1` route-module/single-fetch/meta semantics, root/document composition, browser-safe route import boundary and shared error identity. Current-task R3 source findings: 0. Actual coordinator CI/Chromium gates are not claimed; they remain blocked until independent PASS.

R4 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R4.md`. R4 fully covers Pages codec/address/history, Link/NavLink/Form/fetcher/native anchors/reloadDocument/copy-new-tab-share/redirects/resources/query/hash/locale/project-subpath/controller build key/deep-link/refresh/Back/Forward/BFCache/stale-history/controller sync. Verdict: COMPLETE / HOLD on **R4-F01**, one current-task native same-origin address-boundary defect class with two confirmed instances (Markdown wildcard/not-found and profile website URL). No implementer handoff; R5 has not started.


R5 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R5.md`. R5 independently covers the full generated local HTTP surface: fresh 21-resource-route census, Static Handler/middleware, method/query/headers/body/FormData/File, Origin, status/headers/body, plain/data/Response/thrown semantics, redirects, 404/405/HEAD/204, abort/reset/stale generation, unknown API, native delegation and the full current XHR surface. Verdict: COMPLETE / HOLD on **R5-F01** (file-shaped virtual application paths may be delegated to native Pages fetch before wildcard/screen handling) and **R5-F02** (fetch AbortSignal is detached once Response resolves, so later body consumption is not abort-coupled). No implementer handoff; R6 has not started. #373 remains exact `9206ffe586479c1149f4409e4222490507a78136`; main remains `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.
