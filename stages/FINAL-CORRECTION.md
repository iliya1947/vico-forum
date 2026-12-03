# Final correction — author handoff 2026-12-03

#373, original independent HOLD `e5159bc6a460da04813ba8ed52717d9a05602ca9`.
Corrected exact head **`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`**, base `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`.
Compare against HOLD: 56 commits ahead, 0 behind, 32 modified files; no added/removed files. Main not merged.

## Correction package — source-level result

All 11 mandatory triage items addressed in one implementation head. Numbering follows INDEPENDENT-REVIEW-TRIAGE.md.

1. Backend duplication: forum writer no longer implements receipt/replay, notification fanout, suppression/deduplication; explicit representative publication outcomes with coherent local post/notice state. Measures no longer store/check fingerprints or replay receipts; shared command validation and only local state transitions required for connected UI retained. Forum publication validation and authorization command validation reused from shared application services. Existing sparse-array rejection preserved by checking Array.from in shared grant validator. Preview tests assert representative outcomes, not production transaction/replay parity. PLAN unchanged.
2. Route entry arguments: hosted Request normalization reused across request lifecycle and route wrappers, explicit foreign Origin preserved; normalized Framework URL retains query/hash, original pattern/params/context retained. Client delegates clone request body and call original server handler once.
3. clientLoader/clientMiddleware: guard accepts both; screen route adapter executes original handlers and middleware, clientLoader/serverLoader delegation; static HTTP resource route tree excludes client handlers/middleware. Added real Memory Router/Static Handler regression coverage for original arguments, both middleware chains and delegation.
4. BFCache: persisted pagehide preserves live runtime at bootstrap and runtime boundaries; non-persisted pagehide/reset still disposes. P4 checks real document Back/Forward with pageshow.persisted, exact paths and successful Watch action on restored page.
5. Markdown links: generated screen route matching drives authored native links, including search with query/hash; production default unchanged. External/resource links and native file URLs not rewritten (including generic locale/home matching a bare filename). Added route/Markdown regressions and published Markdown search new-tab P4 case.
6. Scroll/hash: public ScrollRestoration mounted in Data Router, stable browser-entry scroll keys mapped across ordinary POP, fresh deep anchor restoration on reload, same-path credential proof scrub preserved. P4 checks anchor visibility, committed profile destination and restoration across history.
7. Controller locale: active registry locales and pathname-based locale substitution retaining suffix/query/hash; controller and runtime share decoded identity.
8. Strict bootstrap: validate original query before normalization, duplicate/invalid parameters rejected with visible boot failure in controller and embedded entry. Added codec and P4 regressions.
9. Root Layout anti-drift: source structure guard rejects unsupported document-shell changes; regression adds root-level UI and checks rejection.
10. Publication: main-only build, serialized deploy job (queue:max, cancel-in-progress:false), current-main exact SHA check within deploy, guard tests updated. GitHub queue has finite pending capacity (100); no claim of unbounded scheduling.
11. P3 synchronization: committed router/revalidation state and observable DOM/loader result checks in affected interaction sequences, current forms/versions/actor and row identity preserved; local wait and enclosing scenario budgets adjusted, not global defaults. Existing coverage intent retained, except backend-parity assertions intentionally replaced under item 1.

## Author self-check / next gate

Reviewed changed source and dependent contracts, route/transport entry call sites, shared validation and affected fixtures/test assertions, browser address/bootstrap/history lifecycle, publication workflow and P3 async boundaries. Rechecked exact corrected head and compare to HOLD. Source review only: Lena did not execute CI, tests, build or acceptance. New regressions and timing reliability have not been established by execution. The screen adapter covers current product guard middleware and the new client delegation contract; arbitrary future server middleware HTTP-response mutation is not asserted by the screen test.

No outstanding identified implementation blocker within the 11-item scope at handoff. Sequential route import observation excluded as non-blocking by Mira triage. No PLAN, production deployment, migrations or unrelated UI/UX work.

Mira: full new whole-feature coordinator review of this exact head; fresh CI/acceptance (including the new regression cases and P3 repeat reliability as appropriate), then independent whole-feature review by Mark on accepted exact head. Previous PASS results belong to older heads. Merge gate remains HOLD pending those gates. Owner initiates the next agent; no automatic execution or merge.

## Incident

An attempted multi-file commit (8822a410e198636d4b194c886716604d2d44e020) lacked a verified base tree and replaced the source tree. Immediately restored the exact preceding head 52efe809fd4e367bc269903f25c2dcc46bae9834 using an expected-SHA ref update, then applied the six intended file changes individually. Compare at the recovery checkpoint confirmed only 16 modified files and no removed files; bad commit is not in current history. No handoff or merge. Require verified base tree and compare candidate commit before moving a branch; otherwise use individual file updates.
