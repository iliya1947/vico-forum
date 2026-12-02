Этот файл хранит coordinator review Stage I по законченным блокам; findings передаются только после завершения всего bounded Stage-I source review.

# Stage I — coordinator review

Implementation PR: #417.
Exact head: `c95c47637037f6b0e86027d06e790de54a1fedaf`.
Accepted base H: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Coordinator: Мира.
Author: Лёва.

## Review matrix

1. **I-R1 — scope / contracts / schema / external-activation boundary** — PASS.
2. **I-R2 — recovery identity and ingress security** — PASS.
3. **I-R3 — request lifecycle, reservation, races, replay and unknown-outcome semantics** — pending.
4. **I-R4 — budgets, retention, cost accounting and zero-budget behavior** — pending.
5. **I-R5 — test/acceptance fixtures and coverage against Stage-I requirements** — pending.
6. **I-R6 — reverse consumers, A–H blast radius and final whole-source synthesis** — pending.
7. Coordinator CI/acceptance — forbidden until I-R1…R6 source review has no open findings.

Findings are accumulated across all blocks. The first finding does not trigger correction handoff.

## I-R1 — PASS

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`:

- Stage-I scope against accepted `PLAN.md`, `TASK.md`, `DECISIONS.md` and `stages/I/STAGE6.md`.
- PR #417 bounded diff: 19 files, base exactly accepted Stage-H head.
- `forum_control_budget` table, request recovery columns, migration `0085`, Drizzle schema, journal and snapshot representation.
- web runtime capability grant for the budget table and explicit localization-role denial.
- optional recovery composition: no model-facing recovery executor, extra GitHub `actions:write` authority only when recovery binding is explicitly supplied.
- recovery workflow is `workflow_dispatch` only, gated by `FORUM_CONTROL_RECOVERY_ENABLED == 'true'` and private repository, without checkout/forum credentials/artifacts.
- Stage-6 protocol explicitly keeps production migrations, secrets, App setup, deploy and external Actions disabled until separate owner authorization.
- Current GitHub REST contract for API version `2026-03-10`: workflow dispatch returns 200 with workflow-run ID/URLs as expected by the adapter.
- Current GitHub Actions OIDC reference includes the claims relied on by the verifier (`repository_id`, `repository_owner_id`, `repository_visibility`, `ref`, `sha`, `workflow_ref`, `workflow_sha`, `event_name`, `run_id`, `run_attempt`, `runner_environment`); documented examples represent run IDs/attempts as strings.

### Classification note

`OverviewIngressConfig.requestLimitPerDay` remains optional with structural default 10000. This is **not a current Stage-I defect**: repository production composition still supplies no forum-control ingress and external activation remains a separate Stage-6 gate where a real account-derived limit must be selected. It must be rechecked during Stage-6 configuration; it is not grounds to modify current Stage I.

### Result

No confirmed current-Stage-I defect in I-R1. Runtime behavior is not inferred from this source pass. Continue with I-R2; do not run CI and do not hand off corrections yet.

## I-R2 — PASS

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`:

- Recovery ingress remains absent unless trusted `recovery` composition is supplied; the normal GitHub client remains Issues-only and has no dispatch capability.
- `/recover` requires the original live OAuth grant/session; write recovery additionally re-admits write scope. It accepts only the original persisted request ID, rejects replay/expired/started/finished requests, independently locates and verifies the exact App request comment, and reserves before external Actions IO.
- Reservation and callback do not create a new authority. `reserveRecovery` runs under the existing account/session/grant/request lock order; `acceptRecovery` re-loads the stored original grant with current native admission, requires the exact reserved comment/ref, and the shared `claim` path re-checks admission again before execution.
- `/actions` accepts no model/domain arguments or actor. It requires JSON plus a valid GitHub Actions OIDC token, then independently verifies the actual App comment before the store can accept the recovery delivery.
- OIDC verification is closed to fixed issuer/JWKS and RS256, rejects token-controlled key URLs/unknown JOSE headers, binds exact audience, numeric repository/owner IDs, repository name/private visibility, protected configured ref identity, exact run/workflow SHA, workflow ref, `workflow_dispatch`, GitHub-hosted runner and first run attempt, with bounded timestamps/JWT/JWKS.
- Current GitHub documentation and discovery were rechecked during this block: the fixed issuer/JWKS URI, `repository_id`, `repository_owner_id`, `workflow_ref`, `workflow_sha`, `run_attempt`, `runner_environment` and custom audience contract remain supported; current public JWKS keys remain RSA/RS256 signing keys matching the verifier.
- Subject is deliberately not used as the primary authority because GitHub permits subject customization and has both legacy and immutable subject formats; exact immutable repository/owner/workflow claims are enforced separately. A non-empty signed `sub` is still required.
- The recovery workflow has only `issues:read` + `id-token:write`, no checkout/dependencies/artifacts/forum credentials, receives only the opaque comment ID as dispatch input, validates fixed HTTPS Vico origin, reads only the original issue comment, obtains OIDC through GitHub-provided runner variables, and forwards only the opaque envelope.
- Manual/replayed workflow dispatch cannot create a command: without a prior owner-bound reservation for the same original App comment/ref, `acceptRecovery` returns no executable row. OIDC replay also converges on the existing single durable claim rather than a second executor.
- Optional test seams (`jwksFetch`) are construction-time trusted seams only and are not reachable from wire/model input. Production activation remains absent and Stage-6 private-repository/protected-branch/account gates remain external prerequisites.

### Classification notes

- The global request budget is intentionally debited before authentication according to the accepted Stage-I plan. Abuse/cost/ceiling behavior is therefore reviewed under I-R4, not reclassified here as an identity bypass.
- Late webhook versus Actions races and exact reservation/claim lifecycle are reviewed under I-R3; this block establishes only that neither path receives independent authority.

### Result

No confirmed current-Stage-I defect in I-R2. Runtime behavior is not inferred from this source pass. Continue with I-R3; do not run CI and do not hand off corrections yet.
