# FC-GATE-F03 — Leva technical escalation correction

Implementation #373 corrected stable exact:
**`5ff6fb3b5307d14dd1f30703a900c57e557fa507`**

Parent: `15b21a8c808cfadea842b994e43baddf332e6e42`.
Assignment: [FINAL-CORRECTION-GATES-R4-TASK.md](FINAL-CORRECTION-GATES-R4-TASK.md).
Baseline execution failure: [R3 VERIFY-RESULT](FINAL-CORRECTION-GATES-R3-VERIFY-RESULT.md).

This is correction + author self-check, not coordinator or independent whole-feature PASS.

## Cause and local correction

Normal Wrangler generation merges Workerd's generic Request declarations into the DOM-based application type environment. The public React Router entry request is its default Fetch Request specialization. In the pinned declarations, `request.clone()` produces the leaking `Request<CfHostMetadata, Cf>` type; annotating the helper return merely moved the mismatch to `return clone` (baseline TS2322 at line 52).

The browser-only bridge now treats that native API result as `unknown`, checks it against the local runtime `Request` constructor, then passes the narrowed Fetch Request to React Router. The preview Data Router and local transport construct requests inside the embedded document's realm; this validates that existing boundary. There is **no new type assertion/as/any cast**, no generated declaration/config suppression, and no dependency change.

The implementation still calls native `request.clone()` exactly once and returns that same object after the existing independent Headers override. No Request reconstruction, body transfer, extra body consumption, synthetic `cf` value or alternate dispatch is introduced. The only new runtime rejection is a clone that is not a native Request in this boundary, contrary to the supported native Fetch contract. Native clone semantics remain the platform operation ([Fetch Request.clone](https://fetch.spec.whatwg.org/#dom-request-clone)).

## Direct blast radius

- One implementation file: `app/ui-preview/p0/action-bridge.ts`; private `cloneRequest` is used by both clientAction→serverAction and clientLoader→serverLoader.
- Existing caller args, normalization, Origin handling, delegate caching, before/after abort checks and response/status/error handling remain unchanged.
- One test file: `app/ui-preview/p0/route-adapter.test.ts`; two new parameterized native Request regression cases through the actual screen/StaticHandler adapter. Existing tests/assertions were not weakened.
- The new action case reads the client body before server delegation and changes the client headers; the server still receives its independent original body/headers. Both action and loader cases verify method/URL, Origin/content type, redirect/credentials/cache/mode/referrer/referrerPolicy/keepalive, framework URL/hash/pattern/params/context, delegate single execution, and propagated abort signal/reason. Keepalive POST coverage protects against replacing native clone with stream-based reconstruction.
- Correction delta: **one commit / two files / +75 −2**. No product route, PLAN, schema, dependency, request transport implementation or unrelated architecture changed.

## Exact-head author execution

Environment matches project pins: **Node v24.21.0, pnpm 12.3.4**; TypeScript 5.9.3, Wrangler 4.130.0, pinned Workerd v1.20260908.1. Existing locked dependencies reused; no manifest/lock changes. Tooling is outside the checkout.

Working directory: `/workspace/work/verify-fc-gate-f03` at corrected exact head above.

```sh
export PATH=/workspace/work/verification-tooling/node-v24.21.0-linux-x64/bin:/workspace/work/verification-tooling/pnpm-12.3.4/package:$PATH
export WRANGLER_LOG_PATH=/workspace/work/verify-fc-gate-f03/work/wrangler-logs
pnpm typecheck
pnpm exec vitest run app/ui-preview/p0/action-bridge.test.ts app/ui-preview/p0/route-adapter.test.ts
pnpm exec vitest run app/ui-preview/p0/resource-transport.test.ts app/ui-preview/p0/xhr-transport.test.ts
pnpm exec eslint app/ui-preview/p0/action-bridge.ts app/ui-preview/p0/route-adapter.test.ts
pnpm ui-preview:build
EXPECTED_SOURCE_SHA=$(git rev-parse HEAD) node .github/scripts/ui-preview-source.mjs dist/ui-preview/source.json
python3 tests/browser/ui-preview-p4/check.py --artifact dist/ui-preview --browser /usr/bin/chromium
```

All commands above completed with **exit 0** on the corrected stable commit, sequentially in an `&&` chain:

| Check | Result |
|---|---|
| Full normal `pnpm typecheck` | PASS; `wrangler types && react-router typegen && tsc -b`, normal Wrangler output generated |
| Required action-bridge/route-adapter tests | **2 files / 22 tests PASS** |
| Direct transport/XHR abort/dispose regression | **2 files / 12 tests PASS** |
| Targeted ESLint | PASS, no findings |
| Canonical preview build + source verification | PASS; exact `5ff6fb3…`, dirty=false, fixture schema 1 |
| Current Chromium artifact suite | **8/8 PASS**, zero page errors/unexpected network |
| `git diff --check` | PASS |

Current browser groups include Pages history/deep links, inter-document BFCache restoration, EN/RU/HE mobile RTL, actual editor/forms/resources, auth/private/Owner screens, complaints, pending XHR abort/disposal and controller/cache-key/reset behavior. This checks the native Request boundary in actual browser realms, including restored/replaced documents.

The old 15b21a8 candidate's normal typecheck FAIL remains recorded; it is not relabeled PASS. Full repository runtime suite, production/DB/deployed/owner acceptance and GitHub coordinator gates are not claimed by this narrow author verification.

## Handoff / STOP

New exact head is ready for Mira's source/blast-radius review. GitHub `run:ci` / `run:acceptance` were not launched or analyzed by Leva. After the full applicable review without open findings, Mira owns full fresh coordinator gates. Mark's independent whole-feature review is later, only after complete coordinator PASS. No merge/deploy/P6.

Leva STOP and freeze the implementation head until findings/new assignment.
