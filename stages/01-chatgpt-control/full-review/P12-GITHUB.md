# P12 external subrequest upper bounds per Worker ingress

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Static worst-case sensible configuration; no live API/time or external account allowance measured.

- `github-transport.server.ts:114–134,152–198,205–252`: each App verify/publish/dispatch up to 4 external fetches (refresh token, verify repo, verify issue, operation); bounded find up to 5 (two pages); receipt repair/publish winner verification max 21. Cached valid token can reduce expected cost, not maximize guarantee. GitHub each request uses 5s abort + 1MiB bounded response; recovery JWKS fixed separate at most one request (5s, 64KiB). No aggregate across many individual operations; local per-clause semantics only.
- `task-progress.server.ts:6–28` reserves 8 out of planned 50 external subrequests, only two receipt-bearing coordinates/page (worst-case 42 GitHub API calls). Cursor binds exact task/coverage/auth. Page limit doesn't prove CPU time or DB Hyperdrive statements, same-parent aggregate tool with polls, or main Worker $0.

| Recognized path | Static upper structural external source |
|---|---|
| /request ordinary | Find + publish original ≤9, then possible finished receipt ≤21 = ≤30 |
| /request task observation | Registered progress bypasses original request publish; ≤42 related receipt work, not 9+42 |
| /status single / task progress | ≤21 / ≤42 respectively, fresh auth and OIDC/TLS/runtime cost separate |
| /webhook | Local HMAC signed source; deferred same-ingress single receipt ≤21 |
| /recover | Find≤5 + verify≤4 + dispatch≤4 = ≤13; resulting job/callback separate |
| /actions | Verified original comment≤4, deferred one receipt≤21, plus ≤1 fixed JWKS = ≤26 |

These bounds apply to single recognized app ingress and modelled fixed request topology. They don't sum a complete MCP external tool interaction, multiple protected pages or limits shared with site/workers/db. No false post-timeout receipt guarantee.
