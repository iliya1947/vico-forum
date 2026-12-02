Этот файл хранит coordinator review Stage I по законченным блокам; findings передаются только после завершения всего bounded Stage-I source review.

# Stage I — coordinator review

Implementation PR: #417.
Exact head: `c95c47637037f6b0e86027d06e790de54a1fedaf`.
Accepted base H: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Coordinator: Мира.
Author: Лёва.

## Review matrix

1. **I-R1 — scope / contracts / schema / external-activation boundary** — PASS.
2. **I-R2 — recovery identity and ingress security** — pending.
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
