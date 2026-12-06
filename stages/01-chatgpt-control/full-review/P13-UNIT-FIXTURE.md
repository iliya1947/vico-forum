# P13 unit and shared fixture evidence — 9 + 6 paths

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. No tests executed.

| File | Actual source assertions / role and proof boundaries |
|---|---|
| app/forum-control/delegation-admission.test.ts | 28–58 exact scalar/singleton audience, Owner/client/source sid/type/expiry/scopes and persisted invalid cases; pure function/mock time, no live native session/locks. |
| app/forum-control/inspection-tool-contract.test.ts | 6–52 all 43 inspection names match typed writes, closed fields/reject model authority, six allowed createdBy fields, selected wrong kind/reason/remedy/expiry. Derived registry test, not DB writes. |
| app/forum-control/write-tool-contract.test.ts | 16–84 exact coordinate parser incl MAX_SAFE_INTEGER at this layer; declared closed variants, ids/attempt/effect/annotation. Actual ingress cap smaller checked elsewhere; does not validate all output schema instance invariants. |
| app/forum-control/stage-c-contract.test.ts | 34–97 names/HMAC/cursor/revalidation, 98–260 complaints one-based mocks/invalid/caps, 261–458 safe History/Overview/forum, 459–642 native numeric and monitoring cap roles via mocks, 643–688 byte/projector and safe metadata, 689–885 argument norm/later prepared scope and retention. Native behavior, completeness and actual model trust not proved by mocks. |
| app/forum-control/stage-e-contract.test.ts | 35–105 own-effect typed modeling;107–184 exact manifest/canonical shape/after/dedup wrong digest or stale refs;185–209 signed cursor;211–340 exact Forum/Help canonical selectors;343–500 Structure/Move/closed wire/native versions. Synthetic facts/decoder, not live CAS/rollback or actual P5 omitted reason test. |
| app/forum-control/stage-g-contract.test.ts | 13–40 all 13 names, no extra authority, selected registration, appeal/lift/deactivation outcome field shapes; doesn't prove all native effects. |
| app/forum-control/stage-h-contract.test.ts | 23–82 five op closed normalization, typed graph/dependency/priority/terminal snapshots and privacy; selected synthetic current schema and Receipt events, not DB fanout. |
| app/forum-control/stage-i-contract.test.ts | 35–119 43-name closed registry, synthetic actual crypto and fixed JWKS/binding matrix, configured optional scope, zero before deep I/O; DB debit/concurrency and deployed OIDC not established. |
| app/forum-control/github-transport.test.ts | 61–106 exact raw HMAC/closed envelope and source rejects, 110–215 synthetic App signature/least scope/redirect/source checks, 220–283 controlled worst-call counts and durable winner scenario. Wire-shaped reference is not DB registered in this unit. |
| tests/fixtures/forum-control-mcp.ts | 26–169 local MCP dispatcher exact schema/scopes/no generic executor, active injected adapters; disconnected synthetic fixture not native proof. Encodes typed structured JSON content, doesn't independently revalidate all output instances. |
| tests/fixtures/forum-control-mcp.test.ts | 30–101 invalid argument/size/scope blocks mock transport;103–171 exact forwarding and mocked loss/correlation/no unintended dispatch;173–201 safe fixture default/refusals. Not GitHub/real store behavior. |
| tests/fixtures/forum-control-wait.ts | 7–112 bounded observer/recovery/alias retry helper, no forced effect rollback; local time/eligibility caveats P12. |
| tests/fixtures/forum-control-wait.test.ts | 19–201 fake timers and injected callbacks, timeout, preserve last state/IDs, exact same-object retry and verified receipt, budget observation distinctly; not real HTTP loss or cancellation proof. |
| tests/fixtures/forum-control-oauth.ts | 9–52 deliberate loopback fixture adapter/auth native introspection/internal metadata/challenge; exact issuer/Owner/session/scope local only, no independently hosted app. |
| tests/fixtures/forum-control-project-instructions.md | written instructions13–17 and earlier display/confirmation/privacy rules; not test assertion or implemented server/host capability. |

Scope evidence by actual fixture style and assertion granularity. Unit registration count 71 literal tests, parameterized loops can add cases and do not equal full per-verb behavior coverage. No green CI or current product correctness inferred.
