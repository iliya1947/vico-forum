# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

State: **R0–R18 COMPLETE. Coordinator source verdict HOLD on 9 current-task findings: R4-F01, R5-F01, R5-F02, R6-F01, R9-F01, R10-F01, R11-F01, R12-F01, R13-F01. Unified correction package prepared, not assigned. No whole-feature PASS yet.**

Canonical full-review plan:
`stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`

Canonical current evidence:
- `stages/WHOLE-FEATURE-FULL-REVIEW-R0.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R1.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R2.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R3.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R4.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R5.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R6.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R7.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R8.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R9.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R10.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R11.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R12.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R13.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R14.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R15.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R16.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R17.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R18.md`

Previous B1–B13 are historical artifacts only. They are not evidence for R0–R18.

Current findings confirmed by the new review:
- **R4-F01** — native/user-authored same-origin screen URLs can bypass the Pages address boundary.
- **R5-F01** — file-shaped virtual application paths can be classified as native assets and escape generated wildcard/screen handling to Pages.
- **R5-F02** — full-P1 fetch detaches caller AbortSignal once Response resolves, so later response-body consumption is no longer abort-coupled.
- **R6-F01** — preview-owned ScrollRestoration sessionStorage survives Reset/dispose.
- **R9-F01** — Auth/Settings shipped negative-state profile is incomplete.
- **R10-F01** — Forum shipped negative-state fault profile is incomplete.
- **R11-F01** — final-consumer Object URL lifetime is incomplete for published attachment presentation and successful protected one-shot downloads.
- **R12-F01** — protected-administration shipped negative-state profile is incomplete: AP-10 privileged restriction states are not browser-reviewable through the controller and representative typed Admin/Measures/unified-profile/Owner-lifecycle outages are absent; Complaint shipped scenarios expose only submit conflict/unavailable, not submit rate-limit or reviewer-side operation faults.
- **R13-F01** — Owner Overview Refresh has no valid observable proof: the current P3 test clicks it and waits only for an already-idle router; P4 has no Refresh exercise.

R7 PASS:
- fixture/domain integrity, identities, reference time, pagination, overlays and transient-state boundaries rechecked.

R8 PASS:
- current context/capability inventory reconciled;
- ForumReader 44/44 and ForumWriter 30/30;
- current typed capability groups checked;
- no broad runtime `any`, silent required defaults or universal-success adapter confirmed.

R9:
- Auth/session/account/settings flow families and five AuthMail purposes rechecked;
- missing negative states consolidated as R9-F01;
- real production DB/provider/anti-bot/deployed fault injection remains Stage 6.

R10:
- public forum/personal/Help/editor/localization rechecked;
- missing Forum storage/authz/rate-limit outcomes consolidated as R10-F01.

R11:
- real upload/validation, draft/published refs, resources, protected evidence and cleanup rechecked;
- draft lifetime correct;
- published/protected successful-download lifetime gap consolidated as R11-F01.

R12:
- current project/Admin/Super-admin/Authorization/Complaints SoT fully read;
- Admin indexes/details/search/pagination, structure/topic/move/moderation/history rechecked;
- all six authorization writes and Admin read-only behavior rechecked;
- Measures active/expired/lifted/appeal/hierarchy/AP-10 source semantics rechecked;
- full Complaint/Attention/Signals/Security chains rechecked;
- unified profile Owner/Admin protected sections and Owner deactivation rechecked;
- exact Owner guard, Overview, all 12 current Monitoring areas, scoped/global History and Infrastructure placeholder rechecked;
- normal guest/user/privileged/Owner/inactive/denied states are connected;
- shipped AP-10 restricted and several typed unavailable states are incomplete only as R12-F01;
- shared AuthorizationUnavailable stays tracked by R10-F01; existing Owner localization unavailable is already represented;
- Stage-6 external infrastructure remains future scope.

R13:
- fresh exact-source census: 87 route IDs, 29 action exports, 3 clientAction exports, 99 mutation variants, 21 resource-only endpoints;
- all 86 route modules and all 138 non-test product .tsx files outside preview were scanned;
- 29 non-action/client-side semantic control families classified, unclassified interaction sites = 0;
- every census class has representative proof except Owner Overview Refresh;
- R13-F01 is current-task proof coverage, not future work; same-class scan found no second idle-only direct-click gap.

R14:
- changed-test audit set: 63 unit/script tests, 9 browser-harness files, 3 workflows, plus shared-seam regression suites;
- no skip/todo/only or required conditional omission confirmed;
- workflow guards execute real failure/success cases;
- P2 constructed failures are unit evidence only and do not falsely count as shipped controller scenarios;
- P3 proof census found no second idle-only control beyond R13-F01;
- each open R4–R13 finding has a recorded faulty-head discrimination requirement for its future regression;
- no stale/obsolete fixture or additional current test-validity defect confirmed;
- **R14 PASS, zero new findings**.

R15:
- exact production blast-radius census: 143 changed non-test app/db files = 86 app + 57 db;
- all shared browser/application seams traced through their production consumers;
- native defaults preserved when preview is absent; custom installers/providers remain preview-owned;
- extracted DB-neutral contracts/errors contain no SQL/Hyperdrive/preview runtime and preserve constructor identity through old-path re-exports;
- Authorization, Forum, User Measures and Complaints service refactors compared against pre-#373 production bodies; validation/repository semantics preserved;
- production race/stale-state changes reviewed as bounded fixes to existing behavior;
- exact react-router@8.3.1 source confirms current loaderData and defaultShouldRevalidate usage;
- no migration, dependency, route registration, permission/schema or Stage-6 external activation;
- **R15 PASS, zero new findings**.

R16:
- one canonical public preview entry; P0/P1 remain unpublished diagnostics;
- old parallel Preview product layer is deleted and its responsive consumer uses the canonical entry;
- package dependency/toolchain surface is unchanged; source SHA/clean-tree/schema provenance and hashed build key are connected to the canonical artifact;
- exact-head PR resolution is enforced before CI/browser checkout;
- all 36 exact-head workflows were scanned; only `ui-preview-pages.yml` can deploy Pages;
- Pages build/deploy is main-only, verifies provenance, suppresses superseded main sources and serializes publication with current valid `queue: max` semantics;
- failed builds cannot deploy; P6 deployed smoke remains post-merge;
- **R16 PASS, zero new findings**.

R17:
- all nine canonical P4 cases were traced to actual controls/paths;
- canonical HTTP/WebSocket boundary aborts unexpected traffic; the deliberate BFCache context observes all traffic and fails on any unexpected request/socket;
- canonical locale options come from runtime activeLocales rather than an EN/RU/HE universe;
- P4 covers desktop/mobile, while the responsive engineering harness retains 320/360/390/479/480/703/704/767/768/1280 across EN/RU/HE;
- auth/private/Owner/editor/attachments/Complaints, success/error/pending lifecycle, navigation/new-tab/refresh/back/forward/hash and reset/abort/cleanup have valid browser source;
- anti-drift changes only shared/product files plus a normal route, with unique markers absent from the unchanged exact head, so unchanged artifact replay cannot pass;
- known breadth gaps stay under existing R6/R9/R10/R11/R12/R13 findings;
- **R17 PASS, zero new findings**.

R18:
- historical route/export, address/navigation, HTTP/error, async-race, fixture-cardinality, mail-consumer, Blob-lifetime, test-false-positive, lifecycle-cleanup and production-default classes re-censused;
- no new R18 finding;
- all 295 changed files have a substantive review block;
- requirement without owner/evidence = 0; changed file without block = 0; shared seam without reverse review = 0;
- only visible-control proof gap is R13-F01;
- every open finding has same-class census and Stage classification;
- all 9 open findings are current #373 defects; unrelated current-Stage defects = 0; Stage-6/P6/final real-runtime UI acceptance remain future/separate;
- final coordinator source verdict **HOLD on 9 findings**;
- canonical unified package: `stages/WHOLE-FEATURE-CORRECTION-PACKAGE.md`.

No coordinator CI/Chromium, independent review, merge/deploy/P6. Correction package is prepared but not assigned. No implementer READY until explicit developer continuation.

Lena STOP. Leva STOP. Ada STOP. Mark STOP.
