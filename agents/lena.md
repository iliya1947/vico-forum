# Лена — UI progress preview

## P2-B15 Auth-mail / Observability / P2 closeout — ACTIVE

- Accepted base: B14 coordinator PASS exact `5bd3e245dda077938c0b352becce275b8dc423cd`.
- B14 CI `46563369426`: checks/database SUCCESS; 289/289 test files, 3638/3638 tests; lint/typecheck, browser import proofs, production/UI-preview builds and DB/Worker smokes PASS.
- Current main: `915460d7ca5e06c3209d36748b055513f5435815`; intervening main change is only `AGENT_LOGIC_ERRORS.md`, not runtime contracts.

Implement the already-fixed B15 group as one bounded block per WORKFLOW/PLAN:

- `authMailRuntimeContext` / `AuthMailRuntime`: `sendAuthMail`, `buildActionURL`. Use existing real auth lifecycle/application boundaries with local/fake test infrastructure only. No provider egress, credentials or Stage-6 activation.
- `requestAttemptCollectorContext`: request-scoped canonical bounded collector. Preserve resolved-session attribution, auth/Owner-guard observations, capped records/gaps and single finalization/flush without Hyperdrive/external telemetry.
- Finish remaining P2 scenario/fault/delay profiles and source-driven context-completeness coverage needed for the P2 gate.
- Preserve reset/actor isolation and typed outcomes; do not create a second auth/mail/telemetry backend or generic success adapter.
- Do not begin P3.

Source-check the complete B14→B15 bounded diff and hand the new exact #385 head to Мира. Do not run PR CI; Mira owns the coordinator gate and subsequent whole-P2 gate.
