# R16 — Build, P5 cutover, CI/workflows and publication safety

Exact implementation head: `9206ffe586479c1149f4409e4222490507a78136`  
Current main rechecked before closure: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`  
Merge base: `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`

## Verdict

**R16 COMPLETE / PASS.** No new current-task finding was confirmed. Existing R4–R13 findings remain open and unchanged.

This is a source/workflow review only. Coordinator CI, Chromium/browser acceptance, Pages deployment and P6 deployed smoke were not run or claimed.

## Object and finite census

R16 checked the final folded P5 build/publication boundary on the stable exact head:

1. Final `app/ui-preview` tree: **128 paths**; one canonical public root entry `index.html` → `main.tsx` → `vite.config.ts`.
2. PR #373 total changed-file census remains **295 files**; R16-relevant changed set contains **132 preview/build/workflow/script/package files**.
3. Exact tree contains **36 workflow files**. Every workflow was scanned for `deploy-pages`, `upload-pages-artifact`, `configure-pages`, `ui-preview:build` and `github-pages` publication markers.
4. Result: only `.github/workflows/ui-preview-pages.yml` contains the Pages configure/upload/deploy chain. `ci.yml` and `ui-preview-browser.yml` build the canonical preview only for verification; neither can publish Pages.
5. P0/P1 retain separate diagnostic entries/configs and output only to `dist/ui-preview-p0` and `dist/ui-preview-p1-import`. Their HTML explicitly identifies them as not published. No Pages workflow references either diagnostic build.
6. The previous parallel product files `preview-app.tsx`, `preview-app.test.tsx` and `preview-i18n.ts` are absent from the exact tree and deleted in #373. The old `preview-app.tsx` was a 2178-line independent scenario/router/product layer with its own identity, permission/can* projections, fixtures and action behavior.
7. Main-before-#373 consumers of that layer were re-censused from current-main search. Product entry `app/ui-preview/main.tsx`, its test, and responsive browser fixture were the code consumers. On the exact head the old app/test are deleted and `tests/browser/responsive/main.tsx` imports the canonical `app/ui-preview/main` instead. No second product runtime remains.

## Build and package boundary

- Canonical `ui-preview:build` remains `vite build --config app/ui-preview/vite.config.ts` and emits only `dist/ui-preview`.
- Compared with the merge base, package dependencies, devDependencies, Node engine and pnpm version are unchanged.
- The only package-script additions are the unpublished P0/P1 diagnostic builds.
- Canonical Vite config uses `base: "./"`, generated real routes/browser graph/source plugins and a single `dist/ui-preview` output.
- P0/P1 have separate roots/output directories and are not wired into the Pages build.
- No migration, dependency, route-registration, permission/schema or Stage-6 external activation is introduced by this boundary.

## Source provenance and build identity

- `build/source.ts` records the exact git `HEAD`, dirty state and fixture schema version into the virtual source module and emitted `source.json`.
- Dirty detection includes tracked/untracked repository source while excluding disposable outputs (`dist`, `node_modules`, `work`, Python cache).
- `.github/scripts/ui-preview-source.mjs` fails unless `sourceSha` is a 40-hex exact expected SHA, `dirty === false`, and fixture schema is a positive integer.
- Both PR CI and Pages publication verify `source.json` against the exact checkout SHA.
- The controller displays the embedded source SHA/schema from the same generated module.
- `previewBuildKey()` derives the loaded module entry basename from the built document. The Pages codec carries this opaque key in embedded/share URLs; stale bookmark keys are validated but rewritten to the currently loaded document key.
- Canonical Vite production build has no custom output-name override. Current Vite 8 documentation confirms production build assets are content-hashed; the current build-key scheme therefore binds the embedded iframe URL to the deployed bundle generation.

## Exact-head PR checks

### Main CI

Both `checks` and `database` jobs:

- run only for coordinator label/manual dispatch;
- resolve the open PR through GitHub API before checkout;
- compare actual head SHA and base ref with the event/manual expected values;
- publish no checkout output when the PR is closed, moved, retargeted, missing data or API resolution fails;
- checkout exactly the verified head.

`checks` builds the canonical UI preview, verifies exact clean source metadata, runs the P4 artifact acceptance when the gate is eventually authorized, and uploads an ordinary Actions artifact named with the verified head. It does not deploy Pages.

### Dedicated preview acceptance

`ui-preview-browser.yml` independently resolves an open PR's actual head, requires equality with the event/manual expected SHA, and checks out that exact SHA before building. It does not publish Pages.

## Publication safety

`ui-preview-pages.yml`:

1. triggers on `push` to `main` or manual dispatch;
2. additionally guards the build job with `github.ref == 'refs/heads/main'`, so a manual run selected on a feature/service branch cannot build/deploy canonical Pages;
3. checks out exactly `github.sha`;
4. builds only the canonical `dist/ui-preview`;
5. verifies exact SHA/clean-tree/schema provenance before configuring/uploading the Pages artifact;
6. deploy job has `needs: build`; a failed build/provenance check cannot replace the accepted Pages artifact;
7. immediately before deploy, reads the live `refs/heads/main` SHA and only enables deployment when it still equals the run's source SHA;
8. serializes only publication, not build, with one `ui-preview-pages` concurrency group, `queue: max`, `cancel-in-progress: false`;
9. has exactly one `deploy-pages` action in the complete exact-head workflow census.

Current official GitHub Actions documentation was rechecked on 2026-12-06: job-level concurrency supports `queue: max` (up to 100 pending jobs/runs), and custom Pages workflows use the checkout → build → upload-pages-artifact → deploy-pages model. The current workflow's queue setting is valid.

The stale-run ordering is safe for the required boundary: builds may complete independently, but each serialized deploy rechecks live `main` immediately before publication. A superseded source does not execute `deploy-pages`; an older failed build also cannot deploy.

## Negative and boundary checks

Confirmed fail-closed/source-safe cases:

- feature/service branch manual Pages dispatch: build job is skipped by the explicit main ref guard;
- old/re-run main SHA after main advances: live-main check suppresses deploy;
- missing current-main lookup or GitHub API failure: shell exits non-zero before deploy;
- dirty or wrong-source artifact: provenance verification fails before Pages artifact upload;
- failed canonical build: deploy is blocked by `needs: build`;
- P0/P1 diagnostics: no Pages consumer exists;
- previous parallel Preview product: deleted, with its external responsive consumer cut over to the canonical entry;
- no second workflow can invoke Pages deployment.

## Tests / actuality

The following source-level guards were inspected rather than merely counted:

- `.github/scripts/ci-exact-head.test.mjs` executes the resolver shell and rejects moved/closed/retargeted/missing/API-failure cases for both CI jobs.
- `.github/scripts/ui-preview-publication.test.mjs` executes the publication shell and checks current-main, superseded-source, missing-main, API-failure and provenance cases.
- `app/ui-preview/build/source.test.ts` exercises exact HEAD, untracked/modified dirty detection and disposable-output exclusions.

Actual execution of those tests belongs to the later coordinator CI gate and is intentionally not claimed here.

## Stage / scope classification

- P6 verification of the actually published Pages URL/SHA is explicitly post-merge and remains future gate, not a #373 source defect.
- Stage-6 production/DB/provider/Owner-binding/deployment work remains future scope.
- Final broad real-runtime UI/UX acceptance remains a separate product gate.
- No unrelated current-Stage defect was confirmed in R16.

## Findings and same-class census

New R16 findings: **0**.  
Same-class census required for a new R16 defect: not applicable.

Open fresh-review set remains:

- R4-F01
- R5-F01
- R5-F02
- R6-F01
- R9-F01
- R10-F01
- R11-F01
- R12-F01
- R13-F01

## Unavailable / intentionally deferred checks

- No coordinator CI was launched.
- No Chromium/browser acceptance was launched.
- No GitHub Pages deployment was launched.
- P6 deployed Pages smoke is not applicable before merge/deployment.

These are expected later gates and do not make the R16 **source review** incomplete.

## Closure

All R16 checklist items from `WHOLE-FEATURE-FULL-REVIEW-PLAN.md` have a fresh exact-head result. Census counts reconcile, publication paths are finite, future-scope items are separated, and no R16 current-task defect remains unclassified.

**R16 COMPLETE / PASS. STOP before R17.**
