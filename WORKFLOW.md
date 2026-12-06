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
R14 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R14.md`.
R15 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R15.md`.
R16 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R16.md`.
R17 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R17.md`.
R18 canonical evidence: `stages/WHOLE-FEATURE-FULL-REVIEW-R18.md`.

**Mira — R0 COMPLETE. R1 COMPLETE. R2 COMPLETE. R3 COMPLETE / PASS. R4 COMPLETE / HOLD on R4-F01. R5 COMPLETE / HOLD on R5-F01 and R5-F02. R6 COMPLETE / HOLD on R6-F01. R7 COMPLETE / PASS. R8 COMPLETE / PASS. R9 COMPLETE / HOLD on R9-F01. R10 COMPLETE / HOLD on R10-F01. R11 COMPLETE / HOLD on R11-F01. R12 COMPLETE / HOLD on R12-F01. R13 COMPLETE / HOLD on R13-F01. R14 COMPLETE / PASS. R15 COMPLETE / PASS. R16 COMPLETE / PASS. R17 COMPLETE / PASS. R18 COMPLETE / HOLD. **Coordinator source review R0–R18 COMPLETE / HOLD on 9 current-task findings.****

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

R0–R18 are fully closed on exact `9206ffe586479c1149f4409e4222490507a78136`.

R12 remains **HOLD on R12-F01** for the incomplete shipped protected-administration negative-state profile; Stage-6 DB/provider/Owner-binding/deployment work remains future scope.

R13 rebuilt the route/action/control census from current source: **87 route IDs, 29 action exports, 3 clientAction exports, 99 mutation variants, 21 resource-only endpoints**, with all 86 route modules and all 138 non-test product .tsx files outside preview scanned. **R13 is HOLD on R13-F01** because Owner Overview Refresh is clicked but only an already-idle router state is asserted; P4 has no independent Refresh exercise.

R14 completed the dedicated test/fixture actuality audit. Audit set: **63 changed unit/script tests, 9 browser-harness files, 3 changed workflows**, plus affected shared-seam regressions. **R14 PASS, zero new findings.** It records faulty-head discrimination requirements for every open finding.

R15 completed the production-default and reverse-dependency blast-radius audit from the exact #373 diff. Finite production census: **143 changed non-test production app/db files = 86 app + 57 db**. Browser address, root document, provider navigation, attachment URL, protected resource presentation, DB-neutral error/contract extraction and authorization/forum/measures/complaints service refactors were traced through all current production consumers. Without preview installation the shared browser seams retain native identity/HTTP behavior; all custom installers/providers are owned by `app/ui-preview`. Extracted DB-neutral modules contain no PostgreSQL/Drizzle/Hyperdrive/preview runtime dependency and old production modules re-export the same constructors, preserving error identity. Base-vs-head comparison confirmed existing production validation/repository semantics for Authorization, Forum, User Measures and Complaints. Production race/stale-state changes were separately reviewed and remain bounded to existing contracts. React Router version-sensitive behavior was checked against exact `react-router@8.3.1`: `useMatches().loaderData` and call-site `defaultShouldRevalidate` are supported. No migrations, route-registration change, dependency change, new permission, schema or Stage-6 external activation is introduced. **R15 PASS, zero new findings.**

R16 independently rechecked the final P5 build/publication boundary: one canonical public preview entry; P0/P1 remain unpublished diagnostics; the old 2178-line parallel `preview-app.tsx` product layer and its consumers are removed/cut over; package dependencies are unchanged; exact source SHA/clean-tree/schema provenance and current hashed-entry build key are wired through canonical builds; CI/browser workflows resolve exact PR heads; all 36 exact-head workflows were censused and only `ui-preview-pages.yml` can configure/upload/deploy Pages; Pages is main-only, rechecks live main immediately before serialized deploy, and failed/superseded builds cannot replace the accepted artifact. Current official GitHub Actions concurrency syntax was rechecked: `queue: max` is valid. **R16 PASS, zero new findings.** P6 deployed smoke remains post-merge/future gate.

R17 rechecked the complete canonical P4 harness, the cut-over responsive engineering harness and the one-off anti-drift source. All nine P4 cases execute actual product controls/paths; the canonical context aborts unexpected HTTP/WebSocket traffic, while the deliberate BFCache context passively observes all traffic and still fails acceptance on any unexpected request/socket; responsive contexts abort external/mutating requests. Locale selection in the canonical preview is driven by runtime `activeLocales`, not an EN/RU/HE universe. P4 covers desktop/mobile and the responsive harness retains the 320/360/390/479/480/703/704/767/768/1280 breakpoint matrix. Anti-drift edits only shared/product files plus a normal generated route, and unique changed markers are absent from the unchanged exact head, so an unchanged artifact cannot satisfy the experiment. Existing coverage gaps remain represented only by the already-open R6/R9/R10/R11/R12/R13 findings. **R17 PASS, zero new findings.** Actual Chromium/CI remains unauthorized until the future corrected head completes independent review.

The open fresh-review set remains **R4-F01, R5-F01, R5-F02, R6-F01, R9-F01, R10-F01, R11-F01, R12-F01 and R13-F01**.

R18 final historical-class/cross-block audit confirmed **no additional findings**. All 295 changed files have a substantive review block; requirement-orphan count = 0; shared-seam reverse-review gaps = 0; visible-control proof gap = R13-F01 only; every finding has a same-class census and Stage classification. Final coordinator source verdict is **HOLD on exactly 9 current-task findings: R4-F01, R5-F01, R5-F02, R6-F01, R9-F01, R10-F01, R11-F01, R12-F01, R13-F01**. Unified package is now canonical at `stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`. Previous B1–B13 remain historical pointers only.

No coordinator CI/Chromium, independent review, merge, deploy or P6 is authorized. The unified correction package is prepared but **not assigned**; no implementer is READY until explicit developer continuation.

Mark remains STOP / not READY.
No CI/acceptance, merge, deploy or P6.

Lena STOP. Leva STOP. Ada STOP. Mark STOP. Service #369 never merges.
