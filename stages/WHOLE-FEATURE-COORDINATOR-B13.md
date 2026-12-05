# Whole-feature coordinator review — B13 final reverse-consumer and cross-block pass

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main rechecked for B13:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Result

**B13 COMPLETE — no new current-task finding.**

The complete B1–B13 source review is therefore **HOLD with exactly 3 confirmed current-task findings**:

1. **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
2. **B8-F01** — published attachment Blob URLs have no final-consumer lifetime and remain live after the published presentation becomes unreachable.
3. **B10-F01** — Owner Overview Refresh test can pass without proving a new route read or fresh observable snapshot.

No coordinator CI/browser acceptance was launched.

## Main movement before B13

The previously checked main was
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`.

Before B13 main advanced by exactly one commit to
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

The complete compare contains one changed file only:
`AGENT_LOGIC_ERRORS.md`.

No product code, PLAN, PROJECT, PROJECT_STATE, ROADMAP, UI/UX contract, route, dependency or workflow changed. Therefore the B1–B12 technical grounds remain applicable. Current AGENTS.md was re-read from the new main before B13.

## Reverse-consumer census

The final pass independently enumerated every new shared production-neutral seam introduced by #373 and all consumers added in the PR.

### Browser address seam

Shared module:
`app/browser-address.ts`.

Production consumers:
1. credential proof capture/scrub;
2. account-security/password-create/email-change browser flows;
3. reset/verify-email routes;
4. permanent post-link copy;
5. authored Markdown link presentation;
6. Admin/topic browser-address consumers.

Preview consumers:
1. Pages location adapter;
2. local HTTP virtual-address resolution;
3. address/credential regressions;
4. anti-drift link proof.

Production default remains native location/history/href/hash behavior.

The reverse census confirms B2-F01 is the remaining current defect in this seam. No second production/default regression was established.

### Provider-navigation seam

Shared module:
`app/auth/provider-navigation.ts`.

Consumers:
1. shared Better Auth client for Google sign-in/link;
2. preview local provider bridge;
3. provider-navigation integration tests.

Without an installed preview owner, native Better Auth redirect behavior remains authoritative. Preview ownership is generation-bound and restored on dispose. No additional current finding.

### Root document seam

Shared module:
`app/root-document.ts`.

Consumers:
1. production Framework `root.tsx`;
2. preview document/meta adapter.

The helper is an extraction of the previous production locale/dir algorithm. Preview document sync now waits for initialized router state, preserves meta inheritance/error-boundary truncation and shares the same locale computation. No additional current finding.

### Attachment URL / byte presentation seams

Shared modules:
1. `app/forum/attachment-url.tsx`;
2. `app/forum/resource-download-link.tsx`.

Production consumers include:
1. published topic attachments;
2. inline Markdown attachments;
3. editor draft/published attachment presentation;
4. Admin topic attachment presentation;
5. Complaint/Appeal evidence links.

Preview consumers include:
1. local attachment URL/Blob registry;
2. draft lifetime provider;
3. guarded local resource downloader;
4. attachment state/publication;
5. runtime providers.

Native production URLs/download links remain the default.

The full reverse census confirms:
1. draft final-consumer lifetime is source-closed;
2. protected download Blob lifetime is bounded by its current native-download interface and runtime disposal;
3. **published reference lifetime remains the one confirmed defect B8-F01** across download/inline/text consumers and route/edit/Hide replacement.

No second attachment defect class was established.

### Browser-safe extracted contracts/errors

The final PR introduces neutral contract/error modules for:
1. AccountState;
2. Admin Forum/History/Users;
3. authorization;
4. Complaints;
5. forum attachment identity/errors;
6. forum domain/storage;
7. forum structure contract;
8. Owner account lifecycle/profile/system;
9. registration settings;
10. topic Move;
11. user locale;
12. user measures;
13. user privacy;
14. content-generation planning.

The PR-added import census was checked across all production and preview consumers.

The dedicated import/error seam contract test verifies the same production constructors/causes/validation behavior for the extracted classes, while B7/B9 exercise the route/application consumers that branch on those identities.

No preview-specific duplicate exception hierarchy or changed production error mapping was found.

### User-measure shared command service

`db/user-measure-service.ts` is the browser-safe extraction of the pre-existing validation/service layer from `db/user-measures.ts`.

The production PostgreSQL module re-exports the same public service/types and supplies its authoritative repository; preview supplies only the command repository capability.

The extracted validation, normalization, fingerprint and input limits are the moved original implementation rather than a second product policy. B9 independently traced create/change/lift/appeal flows and negative states. No new finding.

## Historical defect-class re-census

### R1 — route/server pipeline and root export guard

Rechecked current source against the earlier R1 classes:

1. screen Data Router contains client middleware only;
2. original server middleware uses the separate Static Handler server pipeline;
3. delegated serverLoader/serverAction returns Framework-visible payload semantics rather than transport wrappers;
4. route/error component classification accepts non-null exotic React components;
5. root Layout export/token validation remains a build guard;
6. P0/P1/P3 all use the same corrected adapters.

B1 covered the full current route/export adaptation. No R1-class regression confirmed.

### R2 — document aliases, overlapping history, middleware HTTP, meta

Rechecked the four R2 classes:

1. loader-only document aliases use generic `handle.documentNavigation`;
2. overlapping POP uses monotonically fenced browser-navigation identity so an older completion cannot win;
3. middleware short-circuit/error semantics go through the same Framework-like server boundary;
4. meta receives processed parent matches and committed loader/error data.

The wildcard document case not carrying document intent is already **B2-F01**, not a new R2 ID.

No other current R2-class instance confirmed.

### R3 — browser-address replacement, initial meta, exotic component, fixture cardinality, index alias

Rechecked:

1. browserAddress replace notifies the current public-address state while suppressing proof leakage;
2. document adapter returns before meta/links work until router state is initialized;
3. route classification accepts React exotic components;
4. shipped baseline now has 27 users, giving real Admin Users page 1 = 25 and page 2 = 2 through the shared reader; browser harness traverses the two pages;
5. direct `/index.html` compatibility remains outside the current canonical Pages bootstrap contract unless P6 supplies contrary real deployment evidence.

No new R3-class current-task defect confirmed.

### R4 — mail consumers, relative HTTP, router HTTP errors, Blob lifetime

Rechecked:

1. all five current `AuthMailPurpose` values are exhaustively represented in the typed preview inbox and reach real browser product consumers;
2. relative string fetch/XHR resolves from the current virtual forum document while physical static asset GET/HEAD keeps the Pages document base;
3. Router-generated HTTP route errors are normalized into HTTP Responses while execution failures/aborts remain distinct;
4. attachment lifetime was re-censused across draft/published/protected kinds and all three view modes.

The only remaining R4-class issue is **B8-F01**, the published-reference sibling that prior R4 correction failed to include.

## Test/harness assumption re-census

B10 already scanned direct `fireEvent.click`, submit helpers, `committed`, navigation helpers and internal auth-proof shortcuts.

B11 independently reviewed the Chromium harness and anti-drift structure.

B13 cross-check found no new route/control family whose only acceptance proof is stale DOM, pre-existing router idle state or fixture success text.

The one confirmed test-validity problem remains **B10-F01**.

## Classification of all remaining issues

### Current-task defects

1. B2-F01.
2. B8-F01.
3. B10-F01.

### Unrelated current-Stage defects

None confirmed in B1–B13.

### Future / separate gates, not correction findings

1. real Google OAuth/provider/Queue/R2/Neon/Hyperdrive/Owner-binding and deployed runtime acceptance — Stage 6;
2. broader final UI/UX real-runtime matrix such as intermediate/tablet/zoom/reflow/reduced-motion evidence — separate final product acceptance;
3. optional direct `index.html` alias compatibility — not required by the current Pages bootstrap contract unless P6 demonstrates a real deployment blocker;
4. deployed Pages/source-SHA smoke — P6 after merge/deployment.

These do not enter the correction package.

## Available/unavailable evidence

Available source review is complete for B1–B13 on exact #373 head.

Fresh exact-head execution remains intentionally unavailable at this stage:
1. coordinator CI not run;
2. coordinator Chromium/connected acceptance not run;
3. independent whole-feature review cannot start while current-task findings remain open;
4. deployed Pages smoke belongs to P6 after merge.

Historical exact-head execution supports unchanged mechanisms but is not reported as current-head runtime PASS.

## Final source-review verdict

**HOLD — 3 current-task findings.**

The whole accessible source scope has now been reviewed. No fourth current-task finding was established in the final reverse-consumer/cross-block pass.

The next technical step is one correction package containing exactly B2-F01, B8-F01 and B10-F01, followed by corrected-head blast-radius review under AGENTS.md.
