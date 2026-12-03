# Final correction — промежуточная точка 2026-12-03

Active: Лена. NOT HANDOFF. Scope: 11 mandatory findings in INDEPENDENT-REVIEW-TRIAGE.md. Original HOLD: e5159bc6a460da04813ba8ed52717d9a05602ca9. Current #373 implementation head: 065d3d87c1db910a2ea75b944034641f82df5767 (20 commits ahead, 0 behind original; 16 modified files, no removed files).

## Внесены изменения (не окончательное закрытие)

- Triage 4–10: shared bootstrap parser validates original query fields, shows malformed-link error in UI; controller shares decoded identity and active locale list; locale switching preserves path suffix, query and fragment. Persisted pagehide no longer disposes the runtime; ordinary reset still disposes. Native authored links mapped through generated screen route matching, leaving resource/asset/external URLs unchanged. Pages history entry keys mapped to Data Router location keys; public ScrollRestoration mounted in Data Router with preview storage key. Root Layout source guard rejects unsupported Framework shell changes. Pages deploy job serialization with queue:max, no cancellation of an in-flight deploy, build job main-only and exact-main check inside deploy.
- Added source-level regression cases in pages-address, markdown, route-exports and publication tests; P4 check.py extended for real document BFCache, anchor scrolling and malformed/controller share scenarios. P3 test harness uses same authored-screen mapping helper. Runtime/test outcomes unverified; no CI/acceptance/test execution by Lena.
- Remaining self-check of these changes: exact browser navigation destination before scroll assertions; native published search link regression in P4 (attempted additional edit was blocked by tool, not applied); scroll reload/POP and credential-proof scrub paths; Layout guard structure; deploy queue behavior. Do not treat these seven findings as finally closed.

## Remaining implementation

1. Triage 1 — inspect full forum/measure writers, application authorization service and corresponding contracts/tests. Remove duplicate backend semantics forbidden by PLAN §4/§11, preserving representative UI outcomes. Escalate only concrete PLAN-boundary blocker if necessary.
2. Triage 2–3 — normalized request/url/pattern/params/context throughout loader/action/middleware; real clientLoader/clientAction and clientMiddleware with server handler delegation and separate appropriate server resource pipeline. Review React Router 8.3.1 public contracts, all adapter call sites and tests, anti-drift proof.
3. Triage 11 — synchronize P3 async tests with committed observable state; review reported failures and corresponding waits; avoid global timeout inflation.
4. Full correction package and blast-radius author self-check before single handoff to Mira. Non-blocking sequential imports excluded.

## Incident

An attempted multi-file commit (8822a410e198636d4b194c886716604d2d44e020) lacked a verified base tree and replaced the source tree. Immediately restored the exact preceding head 52efe809fd4e367bc269903f25c2dcc46bae9834 using an expected-SHA ref update, then applied the six intended file changes individually. Final compare to original HOLD confirms only 16 modified files and no removed files; bad commit is not in current history. No handoff or merge. Require verified base tree and compare candidate commit before moving a branch; otherwise use individual file updates.
