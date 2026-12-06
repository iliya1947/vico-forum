# WORKFLOW.md — Mira new full whole-feature review R0–R18 prepared

Implementation #373 open/draft, stable exact:
**`9206ffe586479c1149f4409e4222490507a78136`**

Current main checked:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Main moved since B12 only by a log-only `AGENT_LOGIC_ERRORS.md` commit; no product/PLAN/source-of-truth basis changed.

Previous B1–B13 files are **not accepted as results of a valid complete review**. They are artifacts of earlier incomplete/unreliable passes that repeatedly missed defects. They provide no PASS/HOLD authority and no evidence for the new R0–R18. Every R-block must be checked anew and receive new evidence on the stable exact head. Old B1–B13 may only be consulted as historical notes about previously inspected areas and discovered defect classes. The correction handoff remains withdrawn until R0–R18 is completed and the final defect package is established.

## Current checkpoint

R0 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R0.md`.
R1 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R1.md`.
R2 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R2.md`.
R3 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R3.md`.
R4 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R4.md`.
R5 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R5.md`.
R6 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R6.md`.
R7 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R7.md`.
R8 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R8.md`.
R9 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R9.md`.
R10 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R10.md`.
R11 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R11.md`.
R12 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R12.md`.
R13 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R13.md`.

**Mira — R0 COMPLETE. R1 COMPLETE. R2 COMPLETE. R3 COMPLETE / PASS. R4 COMPLETE / HOLD on R4-F01. R5 COMPLETE / HOLD on R5-F01 and R5-F02. R6 COMPLETE / HOLD on R6-F01. R7 COMPLETE / PASS. R8 COMPLETE / PASS. R9 COMPLETE / HOLD on R9-F01. R10 COMPLETE / HOLD on R10-F01. R11 COMPLETE / HOLD on R11-F01. R12 COMPLETE / HOLD on R12-F01. R13 COMPLETE / HOLD on R13-F01. STOP before R14.**

Historical incomplete-pass records (NOT accepted as completed full-review evidence):
- Block 1 baseline + finite B1–B13 coverage map.
- B1 generated routes/imports/Framework adaptation — prior note only.
- B2 URL/navigation/Pages codec/history — prior note only; finding requires new R0–R18 revalidation.
- B3 local HTTP/Static Handler/XHR — prior note only.
- B4 runtime lifecycle/isolation — prior note only.
- B5 fixture model/identities/typed capabilities — prior note only.
- B6 Auth/session/Account/Settings chains — prior note only.
- B7 public forum/personal/editor/Help — prior note only.
- **B8 attachments/native resources/Blob lifetime — prior note only; finding requires new R0–R18 revalidation.**
- **B9 Admin/authz/measures/complaints/Owner/negative states — prior note only.**
- **B10 route/action/control census and test validity — prior note only; finding requires new R0–R18 revalidation.**
- **B11 browser acceptance and anti-drift source/harness review — prior note only.**
- **B12 P5 cutover, workflows and production-default blast radius — prior note only.**
- **B13 final reverse-consumer and cross-block pass — prior note only.**

Current finding set:
- **B2-F01** — authored same-origin wildcard forum 404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime; route unmount/edit removal/Hide leaves obsolete published object URLs alive until whole-runtime dispose.
- **B10-F01** — Owner Overview Refresh test clicks the visible control but proves only an already-idle router state; it does not prove a new route read or fresh observable snapshot.

B8 also confirmed:
- real attachment upload/download/validation path;
- connected P2 bucket/journal/publication state;
- XHR upload semantics;
- R4 draft lease source closure;
- safe MIME/text/inline/download presentation;
- private hidden-attachment resource;
- guarded complaint/appeal evidence resource;
- reset/runtime dispose cleanup.

B8-F01 is the same lifetime class as R4-F04. The previous R4 correction/review narrowed the fix to draft refs and left published caching unchanged. Same-class census is now reference-kind × mode × lifecycle-transition, and the coordinator error is logged.

B9 source review confirmed the current Admin, authorization, AP-10 measures, Complaints/Attention, exact-Owner profile/deactivation and all delivered Super-admin Monitoring/History boundaries against the current product contracts. No new current-task finding was confirmed. Stage-6 external infrastructure/Google/Owner-binding/runtime work was explicitly excluded as future scope, and the investigated natural-expiry measure-appeal status difference matches production raw-status semantics.

B10 followed the canonical finite review map, not the mistaken prior checkpoint label. The generated route census is 87/87; actual action exports reconcile to 29 inventory entries and 99 independently checked command variants. Visible non-action controls were separately reviewed. One test-validity defect was confirmed: the Owner Overview Refresh click can pass on the pre-existing idle state without proving navigation/revalidation or a fresh rendered snapshot. A same-class scan of direct clicks and submit helpers found no second current instance.

B11 reviewed the complete current Chromium artifact harness, strict static host/network boundary, controller scenarios and isolated anti-drift experiment. The nine browser cases structurally cover the PLAN P4 preview-specific desktop/mobile, locale/RTL, auth/private/Owner, editor/attachments, Complaints, navigation/BFCache, reset/abort/cleanup and controller boundaries. The isolated anti-drift experiment remains applicable to its generic claim because its route-generation/product mutation surfaces are unchanged on the current head; PLAN requires it as one-off evidence, not a permanent CI mutation. No new B11 current-task finding was confirmed. Fresh exact-head Chromium/CI execution remains pending under the current full-cycle order. The broader intermediate/tablet final UI/UX acceptance is a separate real-runtime product gate and is not promoted into a #373 defect.

B12 independently rechecked the final folded cutover rather than inheriting the bounded P5 verdict. The final tree has one canonical public preview entry/build and no old parallel Preview product layer; P0/P1 remain unpublished diagnostics. Shared production seams keep native defaults for browser address, root document locale, Better Auth provider navigation, attachment URLs and protected resource downloads, with no reverse production dependency on preview implementation. Package/dependency surface is unchanged apart from diagnostic scripts. CI/browser workflows pin an open PR's exact head before checkout. Preview artifact provenance requires exact clean SHA/schema and the current hashed-entry build key. Pages publication is main-only, rechecks live main before deploy and has no second deploy-pages workflow. GitHub's current official workflow syntax was rechecked for the deployment concurrency queue; `queue: max` is valid and is not a finding. No new B12 current-task defect was confirmed.

Existing B2-F01, B8-F01 and B10-F01 remain open. Their corrections must preserve or add appropriate browser regression evidence; B11/B12 do not duplicate them under new IDs.

B13 completed the reverse-consumer census for every shared seam introduced/extracted by #373 and re-censused the historical R1–R4 defect classes. No fourth current-task defect was confirmed. The final B1–B13 source verdict is HOLD on exactly B2-F01, B8-F01 and B10-F01. No unrelated current-Stage defect was confirmed. Stage-6 external runtime, final broader UI/UX acceptance, optional direct `index.html` compatibility and P6 deployed Pages smoke remain separate/future gates.

Canonical records now include:
- `stages/WHOLE-FEATURE-COORDINATOR-B8.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B9.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B10.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B11.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B12.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B13.md`;
- `stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`.

The existing consolidated correction package is **not assigned and is not accepted as complete**. B2-F01, B8-F01 and B10-F01 are only previously reported candidate findings; they must be independently revalidated inside the new R0–R18, and additional defects may exist.

Execution rule: **Each R-block must be completed to 100% before moving to the next one.** If one response is insufficient, continue the same R-block in subsequent messages; intermediate checkpoints are not a completed verdict. After a block is fully closed, stop and wait for the developer's explicit command before starting the next block.

R0–R13 are fully closed on exact `9206ffe586479c1149f4409e4222490507a78136`.

R12 freshly checked the entire current Admin/authorization/Measures/Complaints/Attention/Owner surface against current project, Admin, Super-admin, Authorization and Complaints contracts. **R12 is HOLD on R12-F01** for the incomplete shipped protected-administration negative-state profile; Stage-6 DB/provider/Owner-binding/deployment work remains explicitly future scope.

R13 freshly rebuilt the complete route/action/control census from current source rather than inheriting B10. Exact source counts: **87 route IDs, 29 action exports, 3 clientAction exports, 99 mutation/command variants, 21 resource-only endpoints**. All 86 route modules were read; all 138 non-test product .tsx files outside the preview implementation were scanned for visible/client-side interactions. The non-action interaction surface was classified into **29 finite semantic source-control families with 0 unclassified interaction sites** after route-action submits were excluded from double-counting. Route probes are 87/87 exact and dispatch through the real route/resource adapter with actor/status/Location/MIME evidence where applicable. Mutation commands were reverse-traced from actual handlers, including 31 direct topic branches + 2 visibility delegates + 1 move delegate = 34 topic variants, seven Admin structure intents and all 18 Auth wildcard commands.

**R13 is HOLD on one current-task finding R13-F01:** the visible Owner Overview Refresh link is clicked by the current P3 interaction test, but its only immediate completion assertion is an already-true router `navigation.state === "idle"`; it does not prove a navigation/revalidation, fresh Overview read or changed observable snapshot. The current P4 Chromium harness contains no Overview Refresh exercise. A fresh same-class scan found no second current idle-only direct-click proof gap: navigation helpers require actual transition/location evidence and other interactions require concrete DOM/data/resource outcomes. This is current #373 proof scope, not future groundwork.

The open fresh-review findings are **R4-F01, R5-F01, R5-F02, R6-F01, R9-F01, R10-F01, R11-F01, R12-F01 and R13-F01**. No correction handoff is authorized until R18. Coordinator CI/Chromium execution is not claimed and remains behind the later independent-review gate. Next block is **R14 — full audit of current tests and fixtures**, but it must not start until the developer explicitly continues. Previous B1–B13 remain historical pointers only. No implementer is READY.

Mark remains STOP / not READY.
No CI/acceptance, merge, deploy or P6.

Lena STOP. Leva STOP. Ada STOP. Mark STOP. Service #369 never merges.
