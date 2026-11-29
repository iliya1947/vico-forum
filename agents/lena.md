# Лена — UI progress preview

- **Current correction assignment: P2-B8c second correction** on Draft #385; failed exact head `82b9f62d9e7f9d82e0a6643cf722ef09f6dd2852`.
- CI `46228014945`: lint, typecheck, P0 Chromium and full P1 Chromium PASS; full Test fails 5/5 new B8c writer cases with `P2AuthorizationManagementNotConfiguredError: ... then`.
- Root cause: the capability Proxy throws when standard Promise/thenable assimilation probes property `then`. A plain non-thenable capability must answer that probe as absent/undefined, while truly unconfigured management methods must remain fail-closed.
- Make the minimal proxy correction and add/adjust focused regression covering async/Promise crossing plus continued refusal of the four unconfigured reads.
- Do not broaden B8c semantics, enable generic reads, add generic success, touch production/History/other P2/P3, or run CI.
- After source self-check, hand new exact #385 head to Mira. `WORKFLOW.md` is authoritative.
