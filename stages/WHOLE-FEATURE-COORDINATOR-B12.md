# Whole-feature coordinator review — B12 P5 cutover, workflows and production-default blast radius

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B12 SOURCE PASS. Fresh exact-head CI/acceptance remains pending.**

Confirmed new current-task findings in B12: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime and remain live after published presentation replacement/removal/Hide until whole-runtime dispose.
- **B10-F01** — the Owner Overview Refresh interaction test can pass without proving a new route read or fresh observable snapshot.

No coordinator CI, browser acceptance, Pages deployment or P6 work was launched during this block.

## 1. Canonical cutover / one public preview entry

The final tree has one canonical public preview build:
- package command: `ui-preview:build`;
- Vite config: `app/ui-preview/vite.config.ts`;
- public bootstrap: `app/ui-preview/main.tsx`;
- artifact: `dist/ui-preview`.

The removed parallel product layer is absent from the final tree:
- no `preview-app.tsx`;
- no `preview-app.test.tsx`;
- no `preview-i18n.ts`.

Legacy product-layer identifiers such as `PreviewController`, `EmbeddedPreview`, `PreviewTopic`, `scenarioId` and legacy `identity=` appear only in deleted PR lines, not in current added implementation.

P0/P1 remain explicitly diagnostic and unpublished:
- `ui-preview:p0-build` → `dist/ui-preview-p0`;
- `ui-preview:p1-import-build` → `dist/ui-preview-p1-import`.

The Pages publication workflow builds only `ui-preview:build`, so the diagnostic entries do not form alternate published products.

## 2. No second product router/screen/action layer

The canonical runtime:
- generates route descriptors from `app/routes.ts`;
- imports the original route modules;
- adapts original Framework loaders/actions/components;
- uses the shared product controls and handlers;
- provides only test infrastructure/capabilities around those original routes.

The old copied Preview screens/manual product UI were removed rather than retained behind a second entry.

B10 already reconciled all 87 generated route IDs and all 29 action entries / 99 command variants. B12 additionally checked the cutover tree and PR added lines for reintroduced legacy preview product identifiers; no current duplicate screen/router/action registration was found.

The remaining P0/P1/P2/P3 modules are infrastructure, diagnostics, fixture/capability adapters and the generic generated-route runtime. They are not separately published product screens.

## 3. Production-default seams

The shared seams introduced to make the original product browser-hostable remain neutral when preview is not installed.

### Browser address

`app/browser-address.ts` defaults to:
- `window.location.href` for reads;
- native `history.replaceState`;
- unchanged native href strings;
- native hashchange observation.

Preview installs a temporary port and disposal restores that exact native default.

The credential-proof path therefore retains the previous production behavior: the implementation moved from direct `window.location/history` calls to the native default port without changing the effective production operation.

### Root document locale

`app/root-document.ts` is an extraction of the previous locale/dir calculation from `root.tsx`.

Framework production `Layout` still:
- reads the same route loader data;
- selects the first resolved locale;
- defaults to `en/ltr`;
- renders the same document shell.

No preview runtime is imported by the production root.

### Provider navigation

`app/auth/provider-navigation.ts` has no owner by default.

Without a preview owner, `completeProviderNavigation(...)` returns success and Better Auth retains native provider navigation behavior. The production auth client therefore preserves the old success contract.

The preview installs the provider redirect bridge only inside its runtime and restores it on disposal.

The current test also explicitly verifies that after restoring the bridge, the production default returns to native behavior.

### Attachment URLs

`app/forum/attachment-url.tsx` defaults to the original guarded HTTP shape:
- published: `/api/attachments/file/:id?post=:postId`;
- draft: operation/context guarded URL;
- inline/text append the existing `view` mode.

Production components now pass typed references into this resolver, but with no preview provider they receive the same native HTTP URLs that were previously assembled inline.

Existing attachment-presentation tests assert those native production URL results.

The B8-F01 lifetime problem is specifically the preview's published Blob consumer lifetime; it does not show a production-default URL regression and remains its existing finding.

### Protected resource downloads

`ResourceDownloadLink` defaults to a normal native anchor when no preview download provider exists.

Only the preview runtime installs a transient local resource downloader. No production resource transport is replaced.

### Reverse dependency direction

A scan of all added production-side PR lines found no production application import/reference to:
- `app/ui-preview/*`;
- preview virtual modules;
- P0/P1/P2/P3 runtime modules.

The dependency direction remains preview → shared production seams, not production → preview implementation.

## 4. Package/build/type/lint surface

`package.json` adds only the two diagnostic preview build scripts in addition to the canonical preview build.

No dependency or devDependency version changed as part of this cutover; the lockfile is not changed by #373.

`tsconfig.node.json` only includes the extracted client-safe localization error module needed by the refactored import boundary.

The exact-head CI workflow retains:
- lint;
- typecheck;
- full unit/application tests;
- production build;
- database/migration/schema checks;
- Worker/Hyperdrive smoke.

Preview-specific build/import/browser checks are additive to those production checks rather than replacing them.

## 5. Exact-head CI / acceptance trigger contract

Both primary CI jobs resolve the live PR before checkout and require:
- PR is still open;
- live head SHA equals the event/manual expected SHA;
- live base ref equals the expected base;
- explicit checkout of the resolved head SHA.

The database job uses the same exact-head resolver.

The browser acceptance workflow:
- runs only for `run:acceptance` or explicit dispatch;
- resolves the open PR;
- requires the live head to equal the expected head;
- checks out that explicit SHA before build.

The one-shot label control removes consumed `run:ci` / `run:acceptance` labels. Opening a PR or merely updating its head does not automatically assert a new accepted result.

No source evidence was found that a label-triggered run silently tests the PR merge ref instead of the intended exact head.

## 6. Artifact provenance

The canonical build records:
- actual Git HEAD SHA;
- dirty flag;
- fixture schema version.

`.github/scripts/ui-preview-source.mjs` rejects:
- malformed SHA;
- SHA mismatch;
- dirty source checkout;
- missing/invalid fixture schema.

The CI artifact is named by the verified PR head.

The build-specific iframe cache key is derived from the currently loaded hashed module-script filename, not from the incoming URL, source SHA, actor or scenario.

The Pages codec:
- emits the current key in generated iframe/share/history/public screen URLs;
- accepts old syntactically valid/build-less saved URLs;
- canonicalizes generated replacements to the current key;
- rejects duplicate/unknown/malformed cache fields.

This preserves the active UI/UX Pages cache-safety contract fixed by P5-F01.

## 7. Main-only Pages publication

`.github/workflows/ui-preview-pages.yml`:
- triggers push publication only from `main`;
- allows manual dispatch but the build job additionally requires `github.ref == refs/heads/main`;
- checks out exactly `github.sha`;
- verifies source metadata against that SHA;
- uploads one complete `dist/ui-preview` artifact;
- serializes deploy jobs;
- immediately before deployment reads the current live `main` SHA;
- deploys only if live `main` still equals the source SHA;
- fails closed on missing/API-failed main lookup.

A repository-wide current-main code search found only this workflow using `actions/deploy-pages`; there is no second Pages deploy workflow available to a feature/service branch.

The current GitHub Actions concurrency contract was externally rechecked against official GitHub documentation before classification. `queue: max` is currently a supported concurrency property and is compatible with `cancel-in-progress: false`; it is therefore not a workflow defect.

## 8. Existing findings versus B12

B2-F01, B8-F01 and B10-F01 remain blocking current-task findings, but none is a new P5 cutover/publication/default-seam defect:

- B2-F01 is the authored wildcard screen-link Pages-address boundary.
- B8-F01 is the published preview Blob final-consumer lifetime.
- B10-F01 is a vacuous interaction-test assertion.

Their correction blast radius must later include the B12 shared-seam/publication assumptions where applicable, but B12 does not duplicate them under new IDs.

## Fresh execution boundary

Historical P5 exact-head CI and browser acceptance are evidence of the bounded P5 checkpoint, not fresh runtime evidence for the final folded #373 head.

Current whole-feature review order still requires:
- complete B13;
- one consolidated correction package for all current-task findings;
- corrected-head coordinator re-review;
- independent whole-feature review;
- coordinator exact-head CI/acceptance.

Therefore B12 records source PASS only.

## B12 verdict

**SOURCE PASS. No new B12 current-task finding.**

Cutover is single-entry, production defaults remain neutral, provenance/build-key and exact-head controls are present, and canonical Pages publication is main-only with stale-build suppression.

## Next block

B13 — final reverse-consumer and cross-block pass.

No correction handoff before B13.
