# FC-GATE-F04 + FC-GATE-F05 — R5 author correction

Implementation #373 stable exact: **`837f8b15e998cf0306b95d9dd378929450a423c2`**.
Parent: `5ff6fb3b5307d14dd1f30703a900c57e557fa507`.
Assignment: [FINAL-CORRECTION-GATES-R5-TASK.md](FINAL-CORRECTION-GATES-R5-TASK.md).

This report covers correction and local author verification. Coordinator and independent whole-feature review remain separate gates.

## Baseline and causes

Both assigned failures were independently reproduced on unchanged parent source with:

```sh
pnpm exec vitest run app/ui-preview/p0/route-component.test.tsx app/ui-preview/p3/route-inventory.test.ts
```

Result: **2 failed / 104 passed, 2 files failed**, exit 1. The action boundary received the correct 409/error/params without the throwing route's former loaderData; the direct visibility resource POST returned 200 rather than the test's invalid 302 expectation.

FC-GATE-F04: pinned React Router 8.3.1 records the action route separately from its nearest error boundary and clears that action route's loaderData when processing the pending error. Its applicable ancestor loaderData can remain. The preview ErrorBoundary wrapper obtains data through ordinary useRouteLoaderData; it must preserve this router contract rather than reconstruct cleared data.

FC-GATE-F05: PLAN §6.2 uses the same modules in screen Data Router and resource StaticHandler applications, with distinct client/server boundaries. The resource application invokes the original server action only. The original topic clientAction delegates to that action, then uses replace() for the successful hide redirect. The previous test asserted client behavior through server-only dispatch.

## Local correction and direct blast radius

- `app/ui-preview/p0/route-component.test.tsx`: first prove data loaded, then assert it is cleared after the same route throws an action error. Existing loader 404, action 409, hook status and params coverage remains; error payload and identity against useRouteError are also checked. A new descendant-action/ancestor-boundary case proves applicable ancestor loaderData survives while the throwing leaf's data is cleared.
- `app/ui-preview/p3/route-inventory.test.ts`: explicitly assert the server-only POST returns the successful mutation payload, 200 and no Location. A fresh, independent P2 flow then submits through the actual screen adapter/dataStrategy and real topic clientAction. Assert idle/error-free navigation to the protected inspector with REPLACE history, followed by private attachment 200/exact byte length and public attachment 404 on that same mutated flow.
- The shared resource dispatch helper and route modules are unchanged. Both P2 flows own separate forum state copied from the same raw baseline; the server-only proof cannot pre-hide the screen flow's topic. No fake redirect, copied clientAction logic or stubbed screen module was added.
- Delta: **one commit, two test files, +84 −19**. No runtime/product/PLAN/schema/dependency/config changes or unrelated tests. The corrected boundary assertions are replaced by stricter checks of the actual contract; private/public attachment assertions remain intact.

## Author commands and results

Toolchain: project-pinned **Node 24.21.0 / pnpm 12.3.4**, existing locked dependencies, React Router 8.3.1, TypeScript 5.9.3, Wrangler 4.130.0. No dependency installation or manifest/lock edit in the checkout. Tooling lives outside it.

Working directory: `/workspace/work/r5`. All verification uses the exact tracked source bytes committed above; affected tests, lint and typecheck ran before the commit, and the complete suite ran after it. No source edits followed the affected-file PASS.

```sh
export PATH=/workspace/work/verification-tooling/node-v24.21.0-linux-x64/bin:/workspace/work/verification-tooling/pnpm-12.3.4/package:$PATH
export WRANGLER_LOG_PATH=/workspace/work/r5/work/wrangler-logs
pnpm exec vitest run app/ui-preview/p0/route-component.test.tsx app/ui-preview/p3/route-inventory.test.ts
pnpm typecheck
pnpm exec eslint app/ui-preview/p0/route-component.test.tsx app/ui-preview/p3/route-inventory.test.ts
pnpm exec vitest run --maxWorkers=1
git diff --check
git diff --exit-code HEAD
```

| Check | Result |
|---|---|
| Both affected test files | **2 files / 107 tests PASS**, exit 0 |
| Normal full typecheck | **PASS**, exit 0; normal Wrangler runtime generation + React Router typegen + tsc -b |
| ESLint, both changed files | **PASS**, exit 0, no findings |
| Full repository unit suite | **298 files / 3853 tests PASS**, exit 0, 525.96 s |
| Diff check / tracked source unchanged | **PASS** |

The full suite uses one worker to fit this environment, without a global timeout/config change or concurrent build/browser workload. The converted screen integration test uses the adjacent existing screen-lifecycle test's bounds: 10 s initialization wait and 30 s test timeout. No GitHub coordinator CI/acceptance was launched or analyzed by Leva. No fresh database/browser/deployed/owner acceptance or independent whole-feature PASS is claimed by this test-only correction.

## Handoff

Mira: source/blast-radius review of this stable exact head, then full fresh coordinator gates. Mark independent whole-feature review is permitted only after complete coordinator PASS. Owner merge and P6 follow that review; no merge/deploy/P6 now. Service #369 never merges.

Leva STOP; implementation head frozen until findings or a new assignment.
