# FC-R1 — author correction handoff

Implementation PR #373, exact `8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`, parent `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`. HOLD until renewed Mira whole-feature review/gates and independent review. No merge.

## Changes

- FC-R1-F01: screen Data Router gets only original clientMiddleware plus the existing P3 context lifecycle. The public React Router 8.3.1 dataStrategy/runClientMiddleware selects direct server handlers; a separate native createStaticHandler.query pipeline runs original server middleware for the matched branch and groups direct loaders per request. Original clientAction/clientLoader run normally and enter the server pipeline only on their memoized serverAction/serverLoader delegation. Direct resources keep the separate queryRoute server-only pipeline. All P0/P1/P3 router creation sites and affected tests use explicit screen/resource adapters.
- The original DataStrategyResult values are captured before StaticHandler conversion; Response clones protect the original body from the static conversion. Server middleware sees a Response with status/headers and a local JSON body projection, not a turbo-stream wire emulation; non-JSON native values are retained out of band. Header changes and same-body response metadata changes propagate; short-circuit/replacement responses are not replaced with stale handler data. Server redirects escape a delegate; errors from middleware after a completed action do not report stale success.
- FC-R1-F02: root Layout assertion now runs for every root export validation, including no Layout export. Existing token contract unchanged. Added removal and unexported declaration regressions; alias/type-only test fixtures moved to ordinary routes.

## Author source self-check and limitations

- Read current AGENTS, RULES, TASK, WORKFLOW, personal assignment, coordinator Part 1 findings, full PLAN, PROJECT and PROJECT_STATE. Main before log-only update differed from #373 base only in AGENT_LOGIC_ERRORS.md.
- Verified exact React Router tag react-router@8.3.1: public StaticHandler.query, queryRoute, generateMiddlewareResponse, DataStrategyFunction/match.resolve/runClientMiddleware, matching/index and error/redirect conversions, native client/server middleware separation. No private API dependency or new package.
- Source-traced client-only and delegated loader/action, direct grouped loader/action, ancestor middleware, local HTTP resources, same-origin request normalization, raw index marker and virtual URL normalization, body clone/memoized delegation, thrown/returned response/redirect, middleware error after next, request abort and P3 context lifecycle. Reviewed current TS/ESLint/Vitest configs and all known adapter call sites from #373 patch including the separately fetched P3 forum test.
- Regression source added/adjusted for client-only loader/action with zero server calls, exact delegated order and ancestor chain, real Response status/headers, memoized delegation and consumed client body, direct grouped loaders/action, redirect/short-circuit, late middleware error and index target, plus missing/unexported Layout. Existing context test no longer requires server middleware to run before clientAction; resource tests explicitly use resource adapter.
- Git tree comparison checked full recursive tree before updating ref: exactly 13 modified files and one new file under app/ui-preview, no removed files or unrelated changes. 1394 original file entries unchanged; final commit is one ahead/zero behind original HOLD head. Verified Git ref and PR head separately after update.
- No GitHub CI, acceptance, build, project tests, or execution verification performed by Lena. Local dependency installation/runtime checks unavailable (container cannot resolve npm registry; no project checkout/dependencies). Therefore runtime/typecheck/lint results are not claimed. Source review is not execution PASS. Main log-only commit `999ff99eeaf3bbca320185ded793440b90c471a5` records prior self-check and execution errors; no product change.

## Handoff

Mira rechecks all 11 Part 1 items on the corrected exact head and the correction blast radius, then proceeds to Part 2 only if source review is clean; Part 3 fresh CI/acceptance follows full source review. Mark independently reviews same stable exact head after coordinator PASS. Lena STOP. PLAN unchanged.
