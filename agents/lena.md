# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Implementation Draft #412. Continue complete PLAN §14–16 P3 scope. Earlier runtime and credential checkpoints are in WORKFLOW.md.

### P3 Auth account lifecycle and provider navigation — source implementation, ACTIVE

- Current exact Draft #412 head `3868bd8badb7a14811155a617212ae81c5e2a504`. Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015` unchanged. Whole P3 diff: 28 files / 13 commits; this step 11 files / 5 commits.
- Local account capability handles canonical change-email, confirm-email-change, unlink-account; shares production wire validation and mail rendering. Two phases, bound own identity/session and freshness, duplicate email conflict, current identity projection, other-session revocation and proof invalidation. Unlink retains a verified password method. Same local identity visible in Settings, Auth, baseline-backed readers and transient identity reads. Original fixture object is not mutated.
- Explicit Google link-social + original local callback now bind the actual current account/session and preserve current identity, with provider denial and stale/foreign identity refusal. The local adapter tracks linked method availability; no real provider called.
- P3 opts into deferred local provider redirect (default P2 envelopes unchanged). Shared Auth client remains Better Auth; optional provider-navigation port is absent in production. P3 consumes the actual resource callback with redirect:manual, uses its real Location for virtual router navigation and revalidation, disposes the port with the runtime.
- Six authored regression cases (3 account lifecycle, 3 local navigation), source contracts and exact diff inspected; no test execution, typecheck, build, browser acceptance or CI by Lena. Do not claim browser success or whole Auth/P3 PASS. Native protected resources and all remaining interactions still require coverage.
- Outstanding: synthetic mail link access in browser (prior mailbox tool call blocked; do not claim solved), native private evidence/hidden attachment links, complete action/control coverage matrix including actual client-side interactions, full P3 source self-check. No P4/P5/Stage 6 or coordinator handoff yet.

No CI; handoff to Mira only after full P3 author self-check.
