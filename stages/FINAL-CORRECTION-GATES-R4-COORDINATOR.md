# FC-GATE-F03 R4 — coordinator source/blast-radius review

Implementation PR #373 exact:

`5ff6fb3b5307d14dd1f30703a900c57e557fa507`

Parent: `15b21a8c808cfadea842b994e43baddf332e6e42`.

Author correction evidence:
`stages/FINAL-CORRECTION-GATES-R4.md`.

## Result

**SOURCE / BLAST-RADIUS PASS.**

Open current-task source findings: **0**.

This is not coordinator execution PASS. Fresh GitHub CI/acceptance has not been launched on this exact head.

## Scope verified

R4 exact delta from failed candidate:
- one commit;
- `app/ui-preview/p0/action-bridge.ts`: +5/-2;
- `app/ui-preview/p0/route-adapter.test.ts`: +70/-0.

Net delta from the last pre-F03 source-reviewed head `fbea5ba…`:
- two commits;
- the same two files only;
- no product route, schema, dependency, configuration, PLAN or transport implementation changes.

Current main is `6804f7c279e54f82b4c310e04e9e7f6ec2883212`; movement since the previous coordinator gate is log-only and does not alter applicability.

## FC-GATE-F03 correction

The failed R3 candidate attempted to force the native clone return through a React Router return annotation. Workerd's generated Request declarations still typed `request.clone()` as a Cloudflare-specialized Request, so the mismatch merely moved into the helper.

R4 instead:
- keeps the same native `request.clone()` call;
- treats the platform clone result as `unknown` at the type-system conflict boundary;
- validates the actual result with the local native `Request` constructor;
- only after that narrowing returns it to the React Router delegate contract;
- retains the existing independent Headers copy.

No `as`/`any` cast or generated declaration suppression was added.

This is a legitimate boundary check rather than type erasure: React Router requires a Fetch Request; the supported preview path supplies native same-realm Requests from the embedded Data Router/browser environment. A non-native clone is therefore outside the accepted runtime contract and failing closed is appropriate.

## Runtime semantics / direct blast radius

Verified unchanged around the correction:
- normalization of request URL and Framework `url`;
- params, pattern and RouterContextProvider context;
- Origin handling;
- clone-before-client-body-read ordering;
- request body independence;
- request headers independence;
- linked abort signal and abort reason;
- one delegated serverAction/serverLoader invocation per client handler;
- server middleware pipeline;
- Framework-visible payload/error/redirect/action-status handling.

The private helper is shared by both action and loader delegation, so the correction is not one-sided.

No current-stage issue was found from the new `instanceof Request` guard. The actual supported browser path is same-realm and the author browser artifact suite passed; hypothetical foreign-realm direct invocation is not a current product/preview path and does not justify widening this correction.

## Regression coverage reviewed

The added parameterized action/loader regression cases exercise the actual screen adapter and verify:
- native Request instance and distinct clone;
- independent Headers;
- method and URL;
- Origin/content type/custom headers;
- redirect/credentials/cache/mode/referrer/referrerPolicy/keepalive;
- Framework url/hash/pattern/params/context;
- client body consumption before delegation without consuming the server clone;
- single delegation;
- linked abort signal/reason.

Existing assertions were not weakened; the R4 test diff is additive.

Author evidence on this exact head reports:
- full normal `pnpm typecheck` PASS after Wrangler generation;
- required action-bridge/route-adapter 22/22 PASS;
- direct transport/XHR 12/12 PASS;
- targeted lint PASS;
- preview build/provenance PASS;
- Chromium artifact 8/8 PASS with zero page errors/unexpected network.

Those author checks support the handoff but do not replace coordinator fresh gates.

## Gate state

- FC-GATE-F03 source-level: **closed**.
- R4 correction source/blast-radius: **PASS**.
- Open current-task source findings: **0**.
- Coordinator execution gate: **pending**.
- Mark independent whole-feature review: not yet allowed.
- Merge/P6: blocked until full fresh coordinator gates and independent review.

Next separate step:
full fresh `run:ci` + `run:acceptance` on exact `5ff6fb3b5307d14dd1f30703a900c57e557fa507`.
