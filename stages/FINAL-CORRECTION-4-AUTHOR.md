# Final correction 4 — author handoff

Implementation PR #399, draft; exact head `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.
Correction base `8300941444c1ba9599a381cc0cea77447c4340a9`; checked main `a678051c0403d1734a2aab649b3458c987b4cf22`, unchanged. Scope and acceptance: [FINAL-CORRECTION-4.md](FINAL-CORRECTION-4.md).

## Author source closure

All nine assigned findings addressed in one correction cycle. Aggregate changed-file census: 23 paths. Source/blast-radius verification completed across the correction cycle; no remaining confirmed current-task blocker in that scope.

| Finding | Source correction and verification |
|---|---|
| R3-01 | Preflight validates the whole ordered target after refreshing individual inspections, before generating a task ID/digest or releasing a task. Own effects: complaint decision/appeal lifecycle and case/settings counters; createdBy role creation/deletion/assignments; measure termination, pending appeal, canonical configuration and finite versions; registration flags/counter; native topic/post visibility, closure/solution/location counters, Help signal terminal sets, solution moderation and duplicate relationship dependencies; structure positions/name/append/finite version. Reject known incompatible sequences and dependent cross-topic paths for which the existing receipt reducer cannot advance the frozen proof. Preserve reversible and supported compound transitions, external races, and existing runtime receipt checks; no fabricated receipt/ID/live rebase. |
| R3-02 | All four structure name operations use native validateStructureName through normalizeStructureInspectionArguments before inspection, preparation identity/currentness, persisted manifest validation and prepared structure selection. Equivalent whitespace is not a second approved step. |
| R3-03 | Targeted raw authorization includes explicitAssignment. High-impact grant replacement exposes explicitAssignmentCount and appliesToImplicitDefaultRoleUsers plus the default-role consequence and overrides/Owner caveat; no misleading global affected-user count. |
| R3-04 | In-process MCP adapter distinguishes only proven initial ingress budget 429 from genuine response loss. Initial refusal: unavailable/request-budget-exhausted; status-only refusal: unavailable/status-budget-exhausted, no proof of command outcome. Preserves original request UUID, known pending registration and write correlation; no new ID/retry after proven refusal. |
| R3-05 | Typed fresh outcome or null replaces boolean revalidation. Denied, unavailable, conflict, stale and successful comparison mismatch remain distinct for canonical reads, inspection, preparation and retained task page. Verified publication with unreadable retained payload is unavailable, not access denial. Withhold protected payload; keep independent OAuth admission boundary. |
| R3-06 | Exact selected measure native summary and one restriction lookup; appeal cardinality remains schema bounded. SQL timeline returns at most 201 rows, exposes 200 and partial sentinel, ordinary full detail preserved. Native targeted authorization resolveUser avoids global role/elevated IDs. Existing target-specific index remains usable for history filter. No claim about physical PostgreSQL plan, elapsed time or constant I/O; runtime/plan evidence not established by author. |
| R3-07 | Native topicUnavailable projected as explicit boolean for each Help attention case, independent of title/truncation. No hidden title/content widening. |
| R3-08 | Private profile top-level partial follows nonzero known native History gap, including sessions-only continuation; preserves nested reason/count and other truncation reasons. |
| R3-C01 | Same count predicate for both global History/Event log. Zero coverage row alone does not imply partial. |

## Changed-path census

- app/forum-control: account-command.server.ts, canonical-reads.server.ts, causal-preparation.server.ts, overview-ingress.server.ts, preflight.server.ts, prepared-task.server.ts, read-projections.ts, stage-c-contract.test.ts, stage-e-contract.test.ts, structure-command.server.ts, task-tool-contract.ts.
- db: forum-structure.ts, hyperdrive-owner-profile.ts, hyperdrive-user-measures.ts, owner-user-history.ts, user-measure-read.ts.
- tests: browser/forum-control/check.py, browser/forum-control/worker-entry.ts, database/forum-admin-history.test.ts, database/forum-control-stage-g.test.ts, database/forum-control-stage-h.test.ts, database/user-measure-reader.test.ts, fixtures/forum-control-project-instructions.md.

## Blast radius and regressions

Author traced native validators, writer applicability and causal receipt reducers, immutable inspection/task digest and dependency admission, typed revalidation and request/status release, budget gate and all call/poll/loss branches, native authorization/measure query boundaries and projection consumers, History coverage count producers and continuation, hidden Help and text truncation. Reviewed regression fixtures and positive existing compound flows against the revised preflight. Additional self-check fixes before handoff: accepted measure-change remedy can become forbidden no-op; finite predecessor counters across account/complaint/topic/structure families; known unsupported dependent cross-topic reducer paths; unreadable retained payload vs denied. These are within current R3-01/R3-05 scope. Native writers and durable causal execution rules unchanged.

Regression scenarios added or updated: Stage C typed failures/currentness and privacy/coverage projections; Stage E ordered compatible/incompatible effects, counter boundaries, cross-topic dependency and canonical manifest identity; Stage G actual account/createdBy/measure/registration preparation and raw authorization/History; Stage H actual Complaint preparation rejection and valid ordering; measure-reader selected SQL and 200/201 sentinel; native hidden Help attention; connected browser same-ID outage/recovery and both budget refusals/lost response, plus all four structure name identities. No test execution, lint, compiler, CI/check/acceptance or production action by Lena.

## Next gate

Mira (ChatGPT-control coordinator) takes the single stable exact head above for whole-feature/source/blast-radius review, then applicable CI/connected acceptance only when SOURCE-CLEAN. Author source closure is not runtime acceptance. Stage 6 inactive. No merge/implementation edits pending by Lena.
