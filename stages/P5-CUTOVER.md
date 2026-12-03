# P5 — atomic cutover: author handoff

Base: accepted P4 #418, exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.
Implementation: [PR #420](https://github.com/iliya1947/vico-forum/pull/420), corrected stable exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`. P5-F01 author correction/self-check complete; Mira corrected-head checkpoint is pending. This is not coordinator PASS.

## Source boundary

- `ui-preview:build` has one canonical public entry at `app/ui-preview/main.tsx`. It installs local fetch/XHR before loading the original-route runtime. The P3 candidate entry/config/script are removed; P0/P1 diagnostic proof artifacts remain unpublished CI checks.
- Deleted the old `preview-app.tsx`, its separate-behavior tests and `preview-i18n.ts`, including copied screens/routes/manual capabilities/form and auth blockers. The retained product-independent CSS styles only the external controller.
- The external controller chooses raw actor/scenario, virtual path, locale, theme and viewport. It neither registers forum routes nor implements product actions. Path/share/refresh use the existing Pages codec. Locale/path navigate the existing router; viewport does not reset the session. Theme changes work in both the controller and real forum UI.
- Actor/scenario/reset dispose the old iframe before creating a fresh generation. The entry also cancels a boot still awaiting route imports. Local dispatch cancellation, Blob revocation, restored native transports and unrelated storage preservation are checked at the browser boundary.
- The responsive engineering harness now starts the canonical runtime for header/editor cases. Its standalone raw-history stress fixture is dynamically separated so it cannot capture native fetch before preview transport. History receives the current actor contract and opens the current Quick actions disclosure. The old one-line inner auth assertion was stale against SET-02's explicit `flex-wrap: wrap`; checks retain outer nowrap, viewport containment, hit testing and intact avatar. The old horizontal-only history assertion was stale against AP-07's explicit `.message-history-source { white-space: pre-wrap }` in accepted P4; the current ADMIN_PANEL contract preserves exact stored text. The probe now checks exact bytes/spacing, soft wrapping, containment and closing the disclosure, without adding preview styles or changing production CSS.
- No product source/defaults changed in P5: application changes are confined to `app/ui-preview/`; production routes, views and neutral seams remain the accepted P4 source.

## Artifact and publication boundary

- Build embeds the actual checkout SHA, dirty flag and fixture schema version in the controller and `source.json`. Tracked changes and untracked source mark the artifact dirty; disposable build/scratch outputs do not. Verification refuses a mismatched SHA, dirty checkout or missing schema.
- Pages is main-only for push and dispatch. Build checks out `github.sha`, validates metadata and uploads one complete artifact. The deploy job checks live main immediately before publication and skips superseded builds; API failure fails closed. Existing deployment concurrency remains. Feature/service branches cannot enter the publication job.
- Required CI retains full existing checks/database gates, P0/P1 proofs and generated-route/export/capability/browser-graph tests. It additionally validates canonical artifact provenance, runs the Chromium artifact/controller suite and preserves a SHA-named review artifact. The separate Mira-owned acceptance workflow uses that same canonical build.

## Initial P5 author verification (before P5-F01)

- Full local serial unit suite: **298/298 files, 3824/3824 tests**, 502.04s, on `615207604b9e1f9c2305f0c25f456e80a1705f9e`. The final commit changes only the responsive Python probe and its README; unit/TypeScript/product inputs are identical. The 16-test reduction from accepted P4 is deletion of 17 old separate-preview tests and addition of one source-provenance contract test.
- Typecheck (Wrangler types, route typegen, tsc), targeted lint of changed TypeScript/JS, production build and offline exact-head/publication tests **28/28** passed on the identical application/check source.
- Final exact-head canonical Vite build and metadata verification PASS: source SHA equals final head, dirty=false, fixtureSchemaVersion=1.
- Final exact-head Chromium artifact acceptance **7/7**: six accepted P4 groups plus actual controller share/path, theme in both directions, locale/RTL, viewport, pending-upload reset cleanup and guest protected refusal. **Zero page errors / unexpected network**.
- Final-head responsive EN/320 smoke **3/3**, zero page errors / blocked requests. Full responsive matrix was not run; this is not a visual owner acceptance.
- `git diff --check` PASS. Generated build/dependency/scratch files were not committed.

The first local full unit attempt used two workers concurrently with builds/browser checks and failed seven existing P3 waits (intermediate navigation/action state). The complete repeated suite ran alone with one worker and passed, with unchanged unit test code/timeouts. The initial failed attempt is not reported as PASS; no separate product-race fix or exact environmental cause is claimed.

## Remaining checkpoint

Mira owns bounded P5 review and GitHub CI/acceptance. Leva has not launched or analyzed GitHub gates. No fold, merge, deployment, P6 or independent whole-feature review is included in this handoff. The later independent reviewer must differ from Leva, who authored P4/P5.


## Coordinator P5 full source review — HOLD

Stable reviewed implementation: #420 exact `f2e3072aae269b182fc436b0c3f3ee55e5bc7c1f`, base accepted P4 #418 `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.

Mira completed the entire bounded P5 source/blast-radius pass before handoff: all 27 changed files, canonical cutover/runtime, publication/provenance/CI wiring, responsive/browser harness changes, P4 anti-drift adaptation, stale-reference scan and whole-diff boundary. No GitHub CI/acceptance was launched.

### Confirmed current-task finding — P5-F01: Pages iframe build cache key was lost at cutover

Current `main` source of truth `docs/UI_UX_PASS.md` requires the embedded Pages iframe URL to contain a build-specific cache key derived from the current hashed preview bundle, so a newly deployed Pages controller cannot reuse stale iframe HTML that references a replaced hashed asset.

Accepted predecessor P4 still had that behavior in the old controller: `previewBuildKey` was taken from the current module-script URL and appended to the iframe bootstrap as `&build=...`.

P5 deletes that controller and creates the canonical controller in `app/ui-preview/controller.tsx`. Its iframe `src` now comes only from `createPagesAddressCodec(...).href(...)`; the current codec emits/accepts only `embed/path/actor/scenario`. No build-specific cache token exists anywhere in the P5 `app/ui-preview` graph, and the current Chromium controller acceptance does not assert one. Therefore the P5 cutover regresses an active Pages-preview cache-safety contract even though local Chromium 7/7 passes.

There is also a documentation/plan inconsistency that must be reconciled before finalizing the fix: canonical PLAN §9.1 describes the public bootstrap as carrying only actor/scenario/path (plus embed), while current main `UI_UX_PASS.md` explicitly requires the build-specific iframe cache key. Main source-of-truth requirement cannot be silently dropped; if PLAN needs amendment, Leva owns that technical-plan correction before/with implementation.

Required result:
- reconcile PLAN §9.1 with the active main UI/UX cache-safety contract;
- restore a build-specific iframe cache-busting boundary in the single canonical preview without reintroducing the parallel Preview product;
- keep actor/scenario/path/share/refresh/Back/Forward behavior and strict bootstrap validation intact;
- add/adjust a permanent source/browser guard so a future cutover cannot silently drop the cache-key contract again;
- no production product/runtime/schema/dependency expansion.

### Completed scan / classification

- **1/3 cutover/runtime:** otherwise PASS.
- **2/3 publication/provenance/CI wiring:** PASS.
- **3/3 browser/responsive + whole blast radius:** complete; no other confirmed P5 defects.
- Old `PreviewController`, `EmbeddedPreview`, preview-i18n, `scenarioId`, legacy `identity=`, P3 build command/artifact references are absent from the P5 head.
- Responsive full product matrix remains the later final UI/UX acceptance boundary defined by current main; its absence from this bounded P5 author handoff is not classified as P5-F02. The changed responsive harness itself was source-reviewed and the author recorded EN/320 smoke only.
- Open P5 findings after the **complete** review pass: **1** (P5-F01).

P5 remains HOLD. Correction handoff is one consolidated package after the complete review, not a first-finding handoff. After Leva publishes a new stable #420 head, Mira must repeat the applicable whole-P5 source/blast-radius review before any fresh `run:ci` / `run:acceptance`.

## P5-F01 — author correction handoff

Corrected stable #420 head: **`a54f8185204e183dba1d430bbb69428e8ee2a8ce`**. Correction delta from reviewed `f2e3072a…`: one commit, six implementation/test files, +100 −12. Base accepted P4 is unchanged. This is author self-check, not coordinator closure/PASS.

### Reconciled contract and source

- PLAN §9.1 now preserves current main `docs/UI_UX_PASS.md:60` iframe cache contract. `build` is an opaque bounded cache token alongside actor/scenario/path, never a product query, actor or fetch target.
- `build-key.ts` derives the token from the current document's module-script asset filename, including its emitted content hash. Both canonical controller and embedded runtime explicitly pass that current key to the one codec; source SHA and incoming URL are not the key source.
- Codec emits the key in iframe/internal-link/share/history URLs. A syntactically valid previous key and a legacy build-less URL remain readable; loaded controller/runtime canonicalize generated/replaced URLs to their current key. Strict unknown-field/duplicate-field checks remain, including duplicate `build`; invalid, empty, path/URL-shaped, control-character, non-ASCII or oversized cache keys are rejected.
- The address port still exposes virtual product URLs to application handlers/proof capture. Native history and public hrefs carry the key; proof scrubbing preserves it without leaking it into the virtual query.
- No production application, schema, dependency, capability, publication/CI workflow or parallel Preview UI was added/changed by this correction. Remaining unchanged P5 scope retains the previous bounded source/verification evidence.

### Verification and limits

- **Regression reproduced first:** the new controller cache-key assertion fails on the original clean `f2e3072a…` artifact at its iframe src (`embed/path/actor/scenario`, missing build). This makes the new permanent guard discriminate the reviewed defect.
- **13/13 codec tests PASS**, including old→current key normalization with unchanged actor/scenario/path/query/hash, build-less URLs, duplicate/unknown/malformed fields, real relative Router Link, native anchors and credential-proof scrubbing.
- **All 47 preview unit files / 498 tests PASS**, serial, 187.79s, on the corrected exact head; no unit timeout changes. The broader original full suite is historical evidence above, not a new corrected-head full-repository run.
- Targeted ESLint and `tsc -b` PASS. Canonical build + source verification PASS on corrected exact head: actual SHA, dirty=false, fixture schema 1.
- **Final corrected-head Chromium 7/7 PASS**, zero page errors/unexpected network. It now verifies current hashed module key on iframe src, ordinary links, copied permalink, browser history/new tab, share URL, stale-key bookmark, refresh and reset/actor replacement, in addition to existing real product interactions.
- Responsive EN/320 smoke **3/3 PASS**, zero page errors/blocked requests; offline exact-head/publication tests **28/28 PASS**; diff check PASS.
- Actual deployed Pages cache behavior, full responsive product matrix, GitHub CI/acceptance and final whole-feature review are not claimed. Mira owns the corrected-head review and execution gates; deployed Pages remains P6.

The omission is recorded in service `AGENT_ERRORS.md` and `AGENT_LOGIC_ERRORS.md`. The general-log row must be carried into main with the separate documentation closeout; it is not mixed into the implementation PR.

**Next:** Mira repeats applicable whole-P5 source/blast-radius review at this corrected head before fresh exact-head `run:ci` / `run:acceptance`. P5 remains HOLD pending that coordinator cycle; no fold/merge/deploy/P6 was performed.


## Coordinator P5-F01 corrected-head review — PASS

- Reverified #420 stable exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`; base accepted P4 remains `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.
- Reviewed correction delta from `f2e3072a…`: exactly one commit, six files, +100 −12. No production product source, schema, dependencies or CI/publication workflow changed by the correction.
- Reconciled PLAN §9.1 now matches current main `docs/UI_UX_PASS.md`: canonical embedded Pages URLs carry an opaque build-specific cache key derived from the current hashed module-script asset.
- `previewBuildKey()` derives only the loaded document entry filename; incoming stale URL/source SHA/actor/scenario cannot choose the current key.
- Canonical controller and embedded runtime both supply the current key to the one Pages codec. Public iframe/internal-link/share/history URLs carry it; application router/loader/action URLs remain virtual through the existing Pages location/browser-address ports.
- Old syntactically valid cache keys and legacy build-less bookmarks remain readable, but generated/replaced URLs canonicalize to the current key. Invalid/empty/path-shaped/non-ASCII/oversized cache keys, duplicate `build` and unknown/duplicate fields remain rejected.
- Browser guard now checks the actual hashed entry key on direct embedded navigation, internal links/new tab/back/forward, copied permalink, controller iframe/share, stale-key bookmark normalization, refresh, reset/actor replacement. The new assertion would fail the reviewed pre-fix artifact because its iframe URL had no `build` field.
- Revalidated whole P5 blast radius against the prior complete 3/3 review: the other P5 files are unchanged; cutover/runtime, publication/provenance/CI and responsive/anti-drift conclusions remain valid. No legacy Preview controller/P3 entry was reintroduced.
- **Corrected-head source/blast-radius review: PASS. Open P5 findings: 0.** GitHub CI/acceptance have not yet been launched on this head.

Next gate: fresh exact-head `run:ci` + applicable `run:acceptance` on unchanged `a54f8185…`. P5 remains HOLD until both execution gates are fully analyzed.


## Coordinator final gate — P5 PASS

- Stable implementation head remained `a54f8185204e183dba1d430bbb69428e8ee2a8ce` throughout fresh execution gates; accepted P4 base remains `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.
- Whole-P5 corrected-head source/blast-radius review was PASS with open findings 0 before execution.
- `run:ci` → CI run `47029855368`: **SUCCESS** on exact head.
  - `checks` job `143991743128`: SUCCESS;
  - `database` job `143991742725`: SUCCESS.
- Exact-head resolver/verified checkout PASS in both CI jobs. Migration/publication guards, lint, typecheck, P0 import/build/Chromium, P1 build/Chromium all PASS.
- Full repository unit suite: **298/298 files, 3832/3832 tests PASS**; `app/ui-preview/p3/forum-interactions.test.tsx`: **59/59 PASS**.
- Production Build, canonical UI-preview Build, exact preview source verification, CI-internal Chromium artifact/controller acceptance, exact-head artifact upload, migration metadata and Drizzle schema parity all PASS.
- CI-internal Chromium acceptance: **7/7 PASS**, including `controller-build-key-share-source-locale-theme-viewport-reset-pending-actor`; `page_errors=[]`, `unexpected_network=[]`.
- CI artifact: `ui-preview-a54f8185204e183dba1d430bbb69428e8ee2a8ce`, artifact id `15683142562`, not expired.
- `run:acceptance` → UI preview browser acceptance run `47029859543`: **SUCCESS**, exact head, **7/7 PASS**, zero page errors/unexpected network. Evidence artifact `ui-preview-browser-a54f8185204e183dba1d430bbb69428e8ee2a8ce`, artifact id `15683755634`, not expired.
- Database job passed PostgreSQL 17 migrations/constraints, schema/privilege/provisioning checks, Worker/Hyperdrive smoke, Complaints HTTP smoke, AccountState and Owner smokes.
- Exact-head workflow inventory contains the expected one-shot control events: primary CI SUCCESS, primary P5 browser acceptance SUCCESS, both Manual PR test controls SUCCESS; opposite-label CI/browser runs SKIPPED as designed. No unexplained failed run exists on this head.
- **Coordinator result: P5 PASS on exact `a54f8185204e183dba1d430bbb69428e8ee2a8ce`. P5 is closed.**
- Next route from AGENTS/PLAN: fold the accepted stacked chain into the first implementation PR, then final author self-check, Mira whole-feature review, independent whole-feature review by an agent other than Leva, owner merge, then P6 deployed Pages smoke/documentation closeout. Fold has not been started in this checkpoint.
