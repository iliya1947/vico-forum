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
3. **I-R3 — request lifecycle, reservation, races, replay and unknown-outcome semantics** — PASS.
4. **I-R4 — budgets, retention, cost accounting and zero-budget behavior** — HOLD (I-F01, I-F02).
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
- OIDC verification is closed to fixed issuer/JWKS and RS256, rejects token-controlled key URLs/unknown JOSE headers, binds exact audience, numeric repository/owner IDs, repository name/private visibility, exact configured ref identity, exact run/workflow SHA, workflow ref, `workflow_dispatch`, GitHub-hosted runner and first run attempt, with bounded timestamps/JWT/JWKS.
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


## I-R3 — PASS

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`:

- Original request registration, durable App publication, webhook acceptance, optional recovery reservation, Actions callback acceptance, single durable claim, canonical execution, receipt publication and status reconciliation were traced end-to-end for reads and writes.
- `reserveRecovery` is serialized under the existing account/session/grant/request lock order. Competing recover calls cannot create two reservations; recovery budget debit and reservation update share the same transaction.
- The main webhook and Actions callback may both accept the same original delivery, including accepted-with-lost-wake state, but both converge on the existing `claim` CAS. Only one path can set `started_at`; later webhook/OIDC deliveries cannot create a second attempt.
- A late primary webhook after recovery, repeated Actions callbacks, duplicate OIDC tokens/runs and repeated status calls cannot reset `started_at`, clear a reservation or create another domain execution.
- Recovery does not bypass task ordering or causal baselines. A write row can only exist after the ordinary registration/preparation checks; the recovered claimant then enters the same `completeTopicFlag` path with fresh grant, permission, prepared-artifact and canonical baseline admission.
- Grant/session/Owner changes are rechecked at webhook/recovery acceptance, claim and execution. Revocation between any of these boundaries prevents the later boundary from executing the command.
- Write domain effect and terminal receipt remain atomic in the native transaction. A committed receipt requires the request to remain unexpired; if expiry or admission changes before commit, the domain transaction rolls back rather than leaving a committed effect without its receipt.
- Unknown transaction control outcomes remain conservative: an unusable connection cannot manufacture a negative receipt. `noteUncertain` records only the original started attempt when a fresh row lock still proves it unfinished.
- Expired started writes are reconciled only after acquiring the same authoritative locks. If the original transaction actually committed, its terminal row wins; if it rolled back, the reconciler can close the attempt as `not-committed`. Lock uncertainty remains `outcome-unknown`.
- Unstarted expired deliveries are never executed by either webhook or recovery. Started/unknown/finished rows are never handed to a new recovery executor.
- Lost receipt publication/ACK does not repeat the mutation: terminal DB state is retained, publication uses the same receipt ref, and later status can reconcile/publish the existing result.
- Write replay aliases remain idempotency handles only. Status/recovery resolution can reach the canonical original row only under the same admitted grant and exact canonical App envelope; it cannot create another command, request ref or claim.
- The recovery reservation intentionally survives ambiguous/failed dispatch acknowledgement. A second dispatch is not inferred safe from absence of a callback.
- A DB COMMIT acknowledgement lost while creating the reservation, or a process failure after reservation but before external dispatch, can conservatively strand the optional recovery attempt. This is not a current Stage-I correctness defect: no external/domain effect is falsely reported or retried, and the accepted plan explicitly treats DB/GitHub availability as a shared dependency rather than guaranteeing recovery through infrastructure uncertainty.
- Time-boundary races after reservation can spend a recovery slot whose callback later finds the request expired; callback admission still prevents execution. Cost/headroom consequences are reviewed under I-R4 rather than treated as a second-effect defect here.

### Result

No confirmed current-Stage-I defect in I-R3. The lifecycle remains single-attempt and fail-closed across webhook/Actions races, replay and unknown outcomes. Runtime behavior is not inferred from this source pass. Continue with I-R4; do not run CI and do not hand off corrections yet.


## I-R4 — HOLD

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`.

### Confirmed current-Stage-I findings

#### I-F01 — recovery grace mixes Worker wall clock with PostgreSQL request time

`reserveRecovery` decides whether the required delivery grace elapsed using
`Date.now() - row.createdAt.getTime() < 2000`. The persisted `created_at`, expiry,
budget windows and all lifecycle locking/terminal checks are PostgreSQL-clock based.

This makes the two-second recovery gate depend on clock agreement between the Worker
runtime and PostgreSQL. If the Worker clock is ahead, recovery can reserve/dispatch
before the intended grace has elapsed, spending the optional Actions budget and
creating an avoidable webhook/Actions race. If it is behind, an otherwise recoverable
request can remain ineligible until too late. The gate is part of the current Stage-I
reserve semantics, not future hardening.

Expected correction: derive the recovery-age predicate from the same authoritative DB
clock inside the locked reservation transaction; do not compare a DB timestamp to
`Date.now()`.

#### I-F02 — local recovered-dispatch cost accounting does not model the real workflow call shape

The reviewed workflow performs a GitHub API GET for the original issue comment using
the runner `GH_TOKEN` before requesting OIDC and calling Vico. The local browser fixture
does not perform that GitHub GET: `action_callback` receives the already-loaded Python
comment object directly.

At the same time, the fixture obtains the synthetic OIDC token through the
fixture-only Worker endpoint `/_fixture/actions-token`, and the global
`cost.ingress` counter counts that as a physical Worker ingress. The real hosted OIDC
token request goes to GitHub's runner endpoint, not to Vico Worker.

Therefore the emitted `FORUM_CONTROL_COST recovered-write-dispatch` sample
systematically undercounts GitHub requests and overcounts Worker ingress for the real
recovery shape. Stage I explicitly requires aggregate local SQL / physical Worker /
GitHub-JWKS / wall measurements as inputs for the later Stage-6 budget allocation, so
this sample is not an accurate implementation of the current acceptance requirement.

Expected correction: make the local recovery fixture exercise/count the runner's
original-comment GitHub GET and keep fixture-only OIDC mint traffic out of the Vico
physical-ingress metric (or otherwise separate fixture-only traffic so the emitted
sample reports the real designed call classes).

### Checked and not findings

- The UTC daily budget key is DB-clock based and account-wide; OAuth/session/client rebinding does not reset it.
- Concurrent `INSERT ... ON CONFLICT DO UPDATE ... WHERE counter < limit` debits serialize on the single UTC-window row and cannot exceed the configured request/recovery cap.
- Structural limits reject invalid/negative/fractional values; request zero is a true short-circuit in `createOverviewIngress` and `debitControlBudget` before DB/introspection/GitHub/domain work.
- A recovery reservation and its recovery-budget debit are one transaction; failed or ambiguous external dispatch never refunds the reservation.
- Budget rows are pruned opportunistically after 32 days; request payload/result/artifact retention keeps the pre-existing bounded cleanup semantics.
- Runtime privilege contracts include the new budget table with SELECT/INSERT/UPDATE/DELETE, and the positive probe exercises insert/update/lock/delete. Localization remains denied.
- The application request ceiling intentionally runs before authentication and therefore can be consumed by invalid callbacks; that availability trade-off is explicit in the accepted Stage-I plan and is not reclassified as a defect here.
- Account/platform hard stops, remaining quotas and deployed billing remain Stage-6 external gates; local counters are not treated as proof of $0.

### Result

I-R4 is **HOLD** with two confirmed current-Stage-I defects: I-F01 and I-F02.
Do not hand them off separately. Continue source review with I-R5 and I-R6, accumulate
any additional findings, then issue one correction package. CI/acceptance remains forbidden.
