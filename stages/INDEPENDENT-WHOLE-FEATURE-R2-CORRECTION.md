# Independent R2 — unified author correction

Implementation #373 stable exact: **`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`**.
Parent/correction base: `837f8b15e998cf0306b95d9dd378929450a423c2`.
Assignment: [INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md](INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md).

All four findings are addressed in one package. This is author correction/self-check, not coordinator or independent whole-feature PASS.

## Independently checked causes and corrections

### R2-F01 — document-navigation aliases

Both current alias modules have a loader and no default component. The old link classifier therefore left their authored URLs at the host root. A component's absence does not distinguish a redirecting document entry from a native resource. An ErrorBoundary is also insufficient: a resource may declare one, while a redirect alias need not.

The two shared alias modules now declare `handle.documentNavigation: true`. The generic Pages link boundary consumes this metadata through the existing generated route tree/handle support. No paths, route IDs, redirect destinations or guards are duplicated in preview. The only shared changes are these two additive declarations; actual loader/headers/permission/redirect logic is unchanged. A new loader-only document alias can declare the same intent in its own shared module, without updating a preview route table.

Synthetic boundary coverage includes an alias without an ErrorBoundary and a native resource with one, plus external/mailto/file preservation. Integration tests import the actual two modules via the current manifest. Chromium publishes ordinary Markdown links through the real reply form and checks both aliases with native click, middle-click/new-tab and opening the copied public href. Each public href stays inside the project base and reaches the original guarded redirect target. Existing attachment/native resource checks remain.

### R2-F02 — overlapping browser history

The old `restoringFromBrowser` guard discarded a later POP. Its earlier navigation then replaced the browser's newly selected history entry with stale state. The adapter now forwards every new browser choice to the existing Data Router navigation/cancellation machinery. A local navigation sequence prevents an older completion from clearing the newer POP's restoration/scroll state. A POP back to the currently rendered virtual path must still cancel a pending different navigation.

Unit tests cover Back/Back and Back/Forward while B is pending in A→B→C, including query/hash, independent scroll-entry keys, unchanged history length and the next neighboring entry. The real Chromium shared-route experiment repeats both overlaps with a 500 ms loader and waits for its stale completion before asserting the final URL/DOM and subsequent history. Existing PUSH/REPLACE, deep-link/new-tab, hash/scroll restoration and real inter-document BFCache checks pass.

### R2-F03 — early middleware HTTP responses

The direct screen-server fallback classified every non-redirect middleware Response as data. Pinned React Router then parsed a 503 body into loaderData, whereas the delegated path's existing reader delivered an error. The fallback now reuses `readScreenServerResult` on a clone, preserving the original response for subsequent delegation. There is no new transport protocol or endpoint branch.

The common reader preserves redirects/flags, interprets independent 4xx/5xx status/text as route errors and rejects unrelated successful bodies without route payload/context. Bodyless 204/205 action results retain their status through `data()` so revalidation sees the original status. Generated ordinary handler results still follow the existing native/context path, including returned typed 422 data rather than being reclassified as errors.

Tests cover direct and delegated GET/POST early 503 errors, no handler execution, successful independent-body refusal, redirect control, typed handler payloads and 204/205 action-status revalidation. Chromium's ordinary shared route returns middleware 503 during normal navigation and renders the original status/body through its error boundary.

### R2-F04 — progressive MetaFunction matches

The old adapter passed a complete static list without `MetaMatch.meta`, before any parent metadata had been evaluated. The corrected adapter follows the installed React Router 8.3.1 Meta/Links implementation: rendered matches stop at the error boundary; every current match starts with `meta: []`; parent results and inherited metadata are visible to each subsequent function; the active error is shared across matches. Undefined MetaFunction results mean empty metadata. Invalid non-array exports still fail.

Typed shared-function regressions cover progressive match IDs, parent inheritance, empty current metadata, shared error and inactive descendant exclusion. Existing title/meta/link behavior remains, and valid JSON-LD script output is checked. Chromium adds metadata only to shared root/new route modules in an isolated checkout; the normal typed `matches.flatMap(match => match.meta)` composition renders the inherited parent metadata and title without preview edits.

References checked against the installed pinned official distribution: React Router 8.3.1 `lib/dom/ssr/components.js` (`Meta`, `getActiveMatches`), `routeModules.d.ts` (`MetaFunction`/`MetaMatch`) and `single-fetch.js` (`fetchAndDecode`/HTTP errors). The assignment pins tag `react-router@8.3.1` / `da2a0f0948af60ba45d9590b427d5e58fe4b0109`. PLAN §6.2/6.3/9/13 and the original route modules were checked; no PLAN conflict was found.

## Author execution

Project-pinned **Node 24.21.0 / pnpm 12.3.4**, existing locked dependencies; no manifest/lock/config change. Working directory `/workspace/work/independent-r2-correction`.

An initial diagnostic subset on unchanged parent runtime independently reproduced all four findings: **8 failed / 10 passed across 3 files**, exit 1. Final source then passed the commands below; targeted tests/typecheck were run on identical source bytes before commit, builds/browser/full-suite on the exact commit. No implementation edits followed those passes.

```sh
export PATH=/workspace/work/verification-tooling/node-v24.21.0-linux-x64/bin:/workspace/work/verification-tooling/pnpm-12.3.4/package:$PATH
export WRANGLER_LOG_PATH=/workspace/work/independent-r2-correction/work/wrangler-logs
pnpm exec vitest run app/ui-preview/p0/pages-location.test.ts app/ui-preview/p0/screen-server.test.ts app/ui-preview/p0/document.test.ts app/ui-preview/p0/pages-address.test.ts app/ui-preview/p0/route-adapter.test.ts app/ui-preview/p3/route-inventory.test.ts
pnpm typecheck
pnpm lint
pnpm exec eslint app/routes/admin-user.tsx app/routes/post-edit.ts app/ui-preview/p0/document.ts app/ui-preview/p0/document.test.ts app/ui-preview/p0/pages-location.ts app/ui-preview/p0/pages-location.test.ts app/ui-preview/p0/screen-server.ts app/ui-preview/p0/screen-server.test.ts app/ui-preview/p3/route-inventory.test.ts
python3 -m py_compile tests/browser/ui-preview-p4/check.py tests/browser/ui-preview-p4/anti_drift.py
pnpm build
pnpm ui-preview:build
EXPECTED_SOURCE_SHA=$(git rev-parse HEAD) node .github/scripts/ui-preview-source.mjs dist/ui-preview/source.json
python3 tests/browser/ui-preview-p4/check.py --artifact dist/ui-preview --browser /usr/bin/chromium
python3 tests/browser/ui-preview-p4/anti_drift.py --browser /usr/bin/chromium
git diff --check
git diff --exit-code HEAD
```

| Check | Result |
|---|---|
| Targeted regression + direct adapter/inventory surface | **6 files / 162 tests PASS**, exit 0 |
| Full normal typecheck | **PASS**, exit 0, normal Wrangler runtime generation + Router typegen + tsc |
| Normal full lint / changed-source lint | **PASS**, exit 0; full lint has 0 errors and one unused-disable warning in unchanged `app/forum/ui.test.tsx`; changed files have no findings |
| Python harness compilation | **PASS** |
| Production build | **PASS** |
| Canonical UI preview build/source verification | **PASS**, exact `3f3d739…`, dirty=false, fixture schema 1 |
| Current canonical Chromium artifact | **9/9 PASS**, zero page errors/unexpected network |
| Isolated shared-route experiment | **PASS**, both overlapping POP directions, progressive parent meta, middleware error, real form/action/link; preview edits=0 |
| Full repository units | **300 files / 3875 tests PASS**, exit 0, 545.89 s |
| Diff check / tracked source unchanged | **PASS** |

The isolated experiment is disposable and changes only shared product files/new route, not preview adapters or registrations. Its intentionally dirty experiment artifact is separate from the clean canonical artifact; none of its product edits are in this correction commit.

After the browser checks the verified `dist` artifact was moved to `/workspace/work/independent-r2-artifacts-3f3d739` before repeating normal full lint and running units: the existing ESLint config does not exclude generated `dist`, so a post-build invocation otherwise scans minified output. No ignore/config change was made. Final commands in the normal source tree:

```sh
mv dist /workspace/work/independent-r2-artifacts-3f3d739
pnpm lint
pnpm exec vitest run --maxWorkers=1
```

Full units run alone with one worker; no timeout/config change. A fresh database/connected/deployed/owner acceptance is not claimed. GitHub coordinator CI/acceptance was neither launched nor analyzed by Leva.

## Scope and handoff

One commit, **11 files / +395 −31**: three generic adapters, two shared metadata declarations, six test/harness files. Existing assertions remain; regressions extend the direct boundaries rather than replacing production behavior. No route-specific navigation table, duplicate meta implementation, new public product behavior, schema/dependency changes or architecture/PLAN revision.

Leva STOP; implementation head frozen. Mira next performs the full corrected-head source/blast review, then fresh coordinator gates; only complete PASS permits new independent whole-feature review on this same head. No merge/deploy/P6. Service #369 never merges.

Confirmed prior F01 reasoning error is recorded in service AGENT_ERRORS.md and in the separate main journal-only draft [#421](https://github.com/iliya1947/vico-forum/pull/421); that journal PR remains unmerged and does not change implementation scope.
