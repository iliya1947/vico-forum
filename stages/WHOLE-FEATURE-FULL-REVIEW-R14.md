# Whole-feature full review — R14 test and fixture actuality audit

Implementation PR #373 exact head:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

## Result

**R14 COMPLETE / PASS — no new R14 finding.**

The current test/fixture suite was audited as source for actuality, not accepted from prior PASS/HOLD records and not used as a substitute for later coordinator execution.

No CI or Chromium run was launched. No correction handoff is authorized before R18.

The previously confirmed **R13-F01** remains the one current test-validity defect: Owner Overview Refresh can pass its P3 interaction test on an already-idle router without proving a new read/snapshot. R14 found no second current instance of that class.

## 1. Finite audit set

The #373 diff contains 295 changed paths. The test-oriented audit set was split into:

- **63 changed unit/script test files** (`.test.ts`, `.test.tsx`, `.test.mjs`), including the deleted legacy `app/ui-preview/preview-app.test.tsx` as a cutover-removal diff rather than a current test;
- **9 browser-harness files** under `tests/browser/**`;
- **3 changed workflow files**:
  - `.github/workflows/ci.yml`;
  - `.github/workflows/ui-preview-browser.yml`;
  - `.github/workflows/ui-preview-pages.yml`;
- unchanged regression suites affected by shared production seams introduced/extracted by #373, including Auth client/provider navigation, editor/Markdown/attachments and attachment resource routes;
- the source-driven route/action inventory and the complete P3 interaction suite.

No changed current test contains `.skip`, `.todo` or `.only`. No current browser harness uses an xfail path for the required preview proof.

The deleted `preview-app.test.tsx` belongs to the removed parallel preview product layer. Its removal is consistent with P5 cutover and is not a missing test for the current generated-route preview.

## 2. Workflow and anti-drift guards

Fresh source review confirmed that the workflow guards do more than inspect their own text.

### Exact-head guard

`.github/scripts/ci-exact-head.test.mjs` executes the extracted guard against:
- the expected open PR/head;
- a moved head;
- a closed PR;
- a retargeted PR;
- a missing PR;
- API failure.

Failure cases do not publish a successful output. Checkout/base-history checks are pinned to the verified revision.

### Publication/provenance guard

`.github/scripts/ui-preview-publication.test.mjs` executes:
- current-main acceptance;
- superseded-main refusal;
- missing/API-failure refusal;
- source metadata verification for exact, dirty, wrong and unknown-schema cases.

The Pages workflow remains main-only and rechecks live main before deploy.

### Route/build anti-drift

Current build tests independently verify:
- generated descriptors from current `app/routes.ts`;
- actual route module imports and IDs;
- automatic inclusion of a synthetic new descriptor;
- unknown/duplicate descriptors fail;
- unsupported runtime exports fail;
- root `Layout` is retained;
- server-native/browser-forbidden imports fail even when tree-shaken;
- CDN/external browser graph dependencies fail.

The isolated P4 anti-drift browser experiment mutates shared product route/UI/root behavior and adds an ordinary route in a disposable worktree, then proves the unchanged preview build reflects those changes without adding a preview screen/router list.

No stale workflow-guard requirement or conditionally skipped mandatory path was confirmed.

## 3. P0/P1 route, transport, address and resource tests

The P0/P1 suites were checked against the current implementation contracts rather than against historical stage verdicts.

They materially exercise:
- Data Router action/clientAction bridging and middleware;
- generated route adaptation;
- request-context freshness;
- local Static Handler resource serialization;
- redirects, status and headers;
- Origin preservation/injection policy;
- XHR upload progress/error/abort behavior;
- Pages address codec/history/new-tab paths;
- root document locale/direction;
- draft attachment URL leases;
- attachment URL mode/reference parsing;
- attachment upload/list/download/reset isolation.

The tests do **not** falsely close known defects:

- draft attachment lifetime tests cover draft references only; they do not prove published final-consumer lifetime from R11-F01;
- current published Blob tests permit reuse until registry/runtime dispose, so the faulty R11-F01 behavior can still pass;
- current protected-download tests revoke their successful temporary Blob on `download.dispose()`, so they do not prove one-shot final-consumer cleanup from R11-F01;
- current fetch abort tests abort before the Response is delivered; they do not prove body-stream abort after a resolved Response from R5-F02;
- current address/asset tests do not exercise the exact authored wildcard and file-shaped virtual-application cases from R4-F01/R5-F01.

No additional P0/P1 test-validity defect was confirmed.

## 4. P2 fixtures and capability tests

The current P2 fixtures are connected raw entities/facts rather than premanufactured screen DTOs or ready-made actionData.

Fresh review confirmed:
- selected actor identity is resolved through the current session flow;
- exact Owner authority remains separate from stored raw role/grants;
- raw public ownership is stable when the selected actor changes;
- transient writes are verified through subsequent reader/loader/capability calls;
- raw baseline immutability and independent-controller reset/isolation are asserted where mutation overlays are expected;
- credential/session lifecycle uses fresh contexts and re-login/read checks;
- authorization writer tests exercise all six mutation families and fresh effective reads;
- Admin/Measures/Complaints/Forum/Localization tests call the current production routes/capability boundaries rather than a preview-specific screen action;
- transient Google/email identities do not mutate or inherit authority from the raw baseline.

Several P2 tests intentionally inject a typed capability/proxy that throws a production error class to verify handler mapping. Those tests are valid unit/capability proofs, but they are **not** treated as proof that the shipped controller exposes that state. Therefore they do not erase the shipped-scenario gaps already recorded as R9-F01, R10-F01 and R12-F01.

No fixture was confirmed to make a required current action trivially green by starting in the expected post-action state.

## 5. P3 inventory and interaction tests

### Route/action inventory

The route inventory derives actual route/action/clientAction sets from the current generated modules and requires exact equality with the maintained inventory.

Representative resource probes are actually dispatched through the current local route/resource adapter and verify current status plus declared Location/MIME. Positive POST/resource paths that cannot be represented by a GET probe are exercised separately.

The manual command labels remain evidence annotations rather than the source of action-export truth; their 99-command completeness was independently rebuilt in R13.

### Visible interactions

The complete current P3 interaction source contains **47 test expressions** covering current Complaint/Admin/Authz/Settings/discovery/editor/personal/Help/Owner/Auth/mail/localization/fault/reset/profile/paging/clipboard/keyboard flows.

A fresh same-class proof scan checked:
- **80** `await clickSubmit(...)` call sites;
- **10** `await pressSubmit(...)` call sites;
- **138** direct `fireEvent.click(...)` sites;
- all current router `idle`/revalidation assertions near interactions.

Results:
- `committed(assertion)` always requires a caller-supplied observable assertion in addition to idle/revalidation;
- `clickAndCommitNavigation` records an actual non-idle transition and requires a changed location key;
- normal navigation helpers require a new destination/path and/or current rendered DOM;
- submit flows re-read loader/action data, state/version, rendered feedback, bytes or a redirect target;
- paging proves changed stable rows/cursors rather than merely a successful link click;
- repeated password failures require a fresh action result;
- translation flows require current generation state plus rendered status;
- **one** visible control remains idle-only: Owner Overview Refresh, already recorded as R13-F01.

The two direct P3 `router.navigate(..., { formMethod: "post" })` signal calls are not shortcuts around an existing visible product form. They seed current `submitHelpSignal`/`withdrawHelpSignal` actions whose current product surface has no corresponding submit control; subsequent moderator resolution is exercised through the actual visible controls.

No second internal-shortcut or stale-DOM completion case was confirmed.

## 6. Browser harness actuality

The current P0, P1 and P4 browser harnesses were reviewed to the end.

P4 uses the built preview/controller and real product controls for:
- virtual navigation/history/BFCache;
- locale/RTL/theme/viewport;
- Auth/private/Owner paths;
- editor and attachments;
- Complaints/evidence;
- reset/abort/transport cleanup;
- controller source/build-key/share/mail flows;
- network fail-closed behavior.

Assertions are made against observable DOM, URL, bytes, identity/session or cleanup state. The canonical P4 run is not conditionally skipped. The older responsive harness has an intentional reduced `--smoke` mode, but the current canonical preview acceptance does not substitute that reduced path for P4.

The browser suite still allows the already-known defects below to pass; that is recorded explicitly rather than interpreted as proof that the defects do not exist.

## 7. Changed shared production regression tests

Modified existing regression tests around the shared seams were rechecked for stale expectations.

Confirmed current proof includes:
- complaint evidence uses the actual `ResourceDownloadProvider` and verifies path/signal/failure;
- attachment presentation uses typed references/mode-aware URLs;
- content-generation controls require distinct submit results and revalidated current state;
- authored Markdown link presentation can cross the browser-address port without rewriting stored source or external links;
- permanent message links use the hosted Pages address while preserving clean canonical product identity;
- verification mail replaces the proof and scrubs the token-bearing address;
- registration settings conflict tests hold revalidation and distinguish stale/fresh versioned DOM;
- real Google signup and account-link flows run through the provider-navigation seam in P3;
- editor/attachment suites cover the current attachment reference boundary.

A specific potential stale regression was investigated and rejected: #373 changed `insertTechnicalBlock()` so “Paste as code” leaves a prose line after the closing fence. The current P3 editor flow pastes code at EOF, then inserts an image attachment and explicitly expects a separated `\n\n![...](vico-attachment:...)` token. The old faulty implementation would concatenate the image token with the closing fence and fail that assertion. Therefore this behavior already has a meaningful regression proof.

No obsolete shared-seam assertion was confirmed.

## 8. Faulty-head discrimination matrix

R14 requires the future correction proof to fail on the current faulty behavior rather than merely pass after a fix.

| Finding | Why current suite can still pass | Required discriminating regression proof |
|---|---|---|
| R4-F01 | current authored/address checks do not click/open-new-tab the same-origin wildcard authored screen URL under Pages | actual authored/native click + new-tab must remain inside Pages entry/virtual address boundary; faulty native escape must fail |
| R5-F01 | ordinary real assets such as `/asset.txt` are intentionally native; no file-shaped **application** route/wildcard case distinguishes the classifier | file-shaped generated screen/wildcard path must route locally or reach generated 404 without native host fetch |
| R5-F02 | current fetch test aborts before Response resolution | resolve Response headers first, abort caller, then body consumption must abort/reject; include current protected-download/body consumer boundary |
| R6-F01 | Reset checks transport/timers/draft URLs and unrelated localStorage, not preview ScrollRestoration sessionStorage | seed preview-owned scroll key, Reset/dispose, require owned key removed while unrelated origin storage remains |
| R9-F01 | P2 can construct several negative Auth/Settings states, but shipped controller scenarios do not expose them | select shipped actor/scenario through controller and observe the real current negative product UI |
| R10-F01 | direct Forum capability faults exist in P2 but current controller lacks the required Forum 429/503/authz/storage profile | shipped browser scenario must reach current Forum UI and display the typed outcome |
| R11-F01 | published URLs are currently allowed to live until registry dispose; successful protected download Blob is revoked only on `download.dispose()` | remove/replace final published consumer and finish a one-shot protected download while runtime stays live; obsolete Object URL must already be revoked |
| R12-F01 | AP-10/typed Admin failure behavior is provable with constructed P2 state/proxies, not through shipped controller catalogue | controller-selectable restricted/unavailable current Admin/Measures/Profile/Owner/Complaint states must render through real product routes |
| R13-F01 | Refresh click is followed only by already-true `navigation.state === "idle"` | prove an actual navigation/revalidation or a fresh loader snapshot/observable refresh identity; inert Refresh must fail |

No existing test result is being used as proof that these findings are fixed. They remain open until corrected and given discriminating regression coverage.

## 9. R14 verdict

Fresh R14 findings: **0**.

Confirmed test-validity defect still open from the immediately preceding census:
- **R13-F01** — Owner Overview Refresh proof is vacuous.

No second current instance was found among changed tests, inventory tests, browser harness assertions, workflow guards or shared-seam regressions.

The open fresh-review set after R14 remains:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- R9-F01;
- R10-F01;
- R11-F01;
- R12-F01;
- R13-F01.

Therefore **R14 = COMPLETE / PASS**.

No correction handoff before R18. No coordinator CI/Chromium run. STOP before R15.
