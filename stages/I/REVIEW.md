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
5. **I-R5 — test/acceptance fixtures and coverage against Stage-I requirements** — HOLD (I-F03, I-F04, I-F05).
6. **I-R6 — reverse consumers, A–H blast radius and final whole-source synthesis** — HOLD (I-F06, I-F07).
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


## I-R5 — HOLD

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`.

Coverage was mapped against the accepted Stage-I scenario matrix, not only against test names.
All changed Stage-I unit/database/browser fixtures and the CI/acceptance entrypoints were read.

### Confirmed current-Stage-I findings

#### I-F03 — required fail-closed recovery boundaries are not actually exercised after reservation

The Stage-I database test named
`denies stale, revoked, already-started, foreign-grant and too-early recovery without charging`
never creates an already-started request. It tests early age, foreign grant, revocation
before reservation, and expiry before reservation only.

The current suite also does not exercise the critical post-reservation invalidation
boundary: reserve first, then revoke/expire/start the original request before the
Actions callback. The browser scenario's later `/recover` 409 is against an already
**finished** committed write, so it does not cover `started_at != null && finished_at == null`
(the unknown/in-flight state that Stage I explicitly forbids handing to a new executor).

Finally, the new `/recover` write-specific scope upgrade is not covered end-to-end:
the inherited read-only tool denial happens before a write request exists, while every
Stage-I write recovery uses a read+write token. A regression removing the second
`admit(..., write)` from the recovery endpoint would not be isolated by the new tests.

Expected correction: add bounded recovery tests which reserve the original delivery,
then separately prove denial/no second claim for started-but-unfinished, post-reservation
revoked and post-reservation expired state; add an ingress/OAuth case proving a registered
write cannot be recovered with a bearer lacking write scope and cannot dispatch.

#### I-F04 — one-shot transport semantics are not tested through a lost/ambiguous Actions dispatch ACK

The store test proves that one reservation consumes the recovery budget and cannot be
reserved twice, but it never calls the `/recover` ingress with a failing/ambiguous
`dispatchRecovery`.

The browser GitHub fixture always returns successful 200 run metadata for the Actions
dispatch and immediately starts the callback. Consequently the accepted Stage-I rule
"lost dispatch ACK keeps the reservation/charge and never dispatches a second job" is
source-reviewed but has no endpoint/acceptance regression test.

The same browser adapter observes `/status` and then itself calls `/recover` after the
grace interval. It therefore does not independently prove the related invariant that a
status-only request cannot schedule the reserve.

Expected correction: add a fixture case where the first dispatch is durably recorded
but its acknowledgement is lost/fails; assert first `/recover` is unavailable, the
reservation and budget remain spent, repeated `/recover` cannot dispatch again, and a
plain status observation never increases the dispatch count.

#### I-F05 — the zero-budget test does not prove the accepted “no DB/introspection/GitHub work” boundary

The browser case checks 429 for `/request` and `/status` and checks that no additional
Actions dispatch occurs. However the fixture Worker performs
`isDisposableDatabase(webConnectionString)` before routing every request into
`createOverviewIngress`, so that acceptance path necessarily touches PostgreSQL even
when the application request limit is zero.

The unit test only proves that `debitControlBudget(db, "request", 0)` itself does not
query. It does not exercise `createOverviewIngress` with `requestLimitPerDay: 0`.
Therefore a regression that removed/moved the ingress-level
`if (requestLimit === 0) return 429` and still reached `withDb` could pass the current
tests while violating the explicit Stage-I no-DB gate.

Expected correction: add a direct ingress-level zero-budget test with DB/auth/GitHub
seams that fail if touched, and prove 429 occurs before any of them. Keep the browser
case for the built-Worker/user-visible 429 and no-dispatch behavior.

### Checked and not findings

- `stage-i-contract.test.ts` closes the accepted read/inspection/write registry, excludes a model-facing recovery executor, verifies a real RSA signature, fixed JWKS origin, immutable OIDC boundaries, invalid JOSE/key/signature cases, conditional Actions authority, exact opaque dispatch payload, and structural budget validation.
- `forum-control-stage-i.test.ts` does exercise concurrent PostgreSQL cap serialization across two Clients, separate recovery debit, one reservation, mismatched comment/ref rejection, accepted-lost-wake, and competing single claim.
- The built Worker acceptance exercises native OAuth/MCP, the private GitHub fixture, read recovery, recovered native write, late webhook race, replay without a second event/job, bad OIDC claims, mixed Forum/Complaints bulk, and private-payload exclusion.
- The five requested aggregate sample labels exist. Their recovered-dispatch call-class accounting remains the already-recorded I-F02 and is not duplicated as a new finding here.
- The standard coordinator CI path would include unit/type/lint/build plus PostgreSQL migrations/database tests/runtime privilege probes; the separate acceptance workflow checks out the exact PR-event head and exercises the built Worker fixture.
- The real hosted GitHub Actions job/OIDC token, account quota/hard stop and production permissions remain explicitly Stage-6 external checks. Their absence from current local runtime tests is therefore not a Stage-I defect.
- Tests/CI/acceptance have not been executed during this review; this block evaluates source coverage only, as required before source-clean CI.

### Result

I-R5 is **HOLD** with three additional current-Stage-I coverage defects:
I-F03, I-F04 and I-F05. Together with I-F01/I-F02, five findings are now accumulated.
Do not hand them off separately. Continue with I-R6 reverse-consumer/blast-radius/final
source synthesis. CI/acceptance remains forbidden.


## I-R6 — HOLD

Checked on exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`.

Reverse consumers of the Stage-I schema, runtime privilege contract, GitHub transport,
overview ingress, request store, local OAuth/MCP fixtures, production/manual workflows
and inherited A–H database/browser paths were traced before final source synthesis.

### Confirmed current-Stage-I findings

#### I-F06 — production schema manifest was not advanced with migration 0085

Stage I adds `0085_forum_control_reserve_budget`, the
`forum_control_budget` table and `recovery_reserved_at` /
`recovery_comment_id` on `forum_control_request`, and the Drizzle journal now ends at
0085. However `.github/production-schema-manifest.json` still targets
`0084_forum_control_solution_version`, contains no `forum_control_budget` table and
contains neither recovery column.

This is a current repository-contract defect, not a Stage-6 deployment issue.
Existing CI runs `verify-production-schema-manifest.mjs` after applying the full
migration chain and explicitly requires manifest.targetMigration to equal the newest
journal entry, then compares the complete public schema. The reviewed head therefore
cannot pass the existing database CI as written.

Expected correction: advance the checked-in production schema manifest to exact 0085
schema parity, including the new table, both request columns and exact generated
constraint/default metadata/hashes, without changing unrelated schema.

#### I-F07 — inherited minimal OAuth database fixture is incompatible with the new request-store prune dependency

`tests/database/forum-control-oauth.test.ts` deliberately installs a minimal
forum-control schema only through 0083 because 0084 requires the full forum domain.
It then instantiates `PostgresOverviewRequests` and calls `register()`.

Stage I changed every `register()` / `registerWrite()` transaction to call
`prune()`, whose first query now deletes old rows from `forum_control_budget`.
That table does not exist in the inherited minimal OAuth schema. The test therefore
fails before exercising its accepted OAuth/request-store assertions.

This is a direct A–H blast-radius regression introduced by Stage I and is part of the
current `pnpm db:test` suite.

Expected correction: preserve the intentionally minimal OAuth fixture while adding the
Stage-I request-storage schema it now requires (or equivalent bounded fixture setup).
Do not pull unrelated full forum-domain migration requirements into this OAuth test.

### Reverse-consumer checks with no additional finding

- Production Worker default composition still does not instantiate forum-control ingress;
  Stage-I recovery remains absent unless an explicit trusted ingress is injected later.
- Existing production database privilege/provision workflows are manual
  `workflow_dispatch`, main-only and environment-gated; changing the repository
  capability contract does not itself apply production ACL.
- The default GitHub inbox client remains Issues-only when no recovery binding is supplied.
  Extra Actions authority exists only in the explicit recovery-enabled composition.
- Existing GitHub transport unit tests continue to exercise the default Issues-only path;
  the Stage-I browser fixture intentionally exercises the recovery-enabled path.
- Stage G/H database suites and Stage-I database acceptance load the full migration chain,
  so the new budget table exists there. The inherited OAuth fixture is the identified
  partial-schema exception.
- Schema/journal/snapshot `0085` representation itself is internally aligned; the missed
  reverse consumer is the separate production schema manifest.
- Runtime capability contract/probe includes the new budget table and keeps localization
  denied. Production grant/provision actions remain behind the existing explicit manual gate.
- A–H canonical command, History, replay, grant/session, complaint and authorization code
  paths are not otherwise changed by the Stage-I delta; the shared request store retains
  their existing claim/execution semantics apart from the bounded prune addition above.
- Permanent docs/PROJECT_STATE remain intentionally deferred to the later docs PR.
  That accepted sequencing is not a Stage-I defect.
- No User-AI or Admin/Moderation-AI implementation files are in #417.

### Final source synthesis

The complete bounded Stage-I source review is now finished. Results:

- I-R1 PASS.
- I-R2 PASS.
- I-R3 PASS.
- I-R4 HOLD: I-F01, I-F02.
- I-R5 HOLD: I-F03, I-F04, I-F05.
- I-R6 HOLD: I-F06, I-F07.

Total confirmed current-Stage-I findings: **7**.

No coordinator CI, database suite or browser acceptance may run on this head. The next
step is one aggregate author correction cycle covering I-F01…I-F07, followed by a full
author self-check and one stable exact-head handoff. Coordinator review then restarts as
a whole Stage-I source checkpoint on the corrected head; findings are not accepted by
spot-checking only their edited lines.


## Repeat checkpoint — corrected head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`

### C1 — aggregate correction verification — PASS

Compared correction head directly against rejected head
`c95c47637037f6b0e86027d06e790de54a1fedaf`: one correction commit, eight changed
files, accepted H/base unchanged. `AGENTS.md` on main is unchanged.

All seven findings have source-level corrections matching their closure criteria:

- **I-F01:** recovery grace is now PostgreSQL-clock based under the locked request;
  Worker `Date.now()` is removed from the reservation-age predicate, with skew regression.
- **I-F02:** local recovery cost accounting now models the runner's original-comment
  GitHub GET, separates hosted OIDC request class, and separates fixture-only ingress/SQL
  from Vico physical ingress/SQL. Cloudflare compatibility date `2026-09-09` supports
  the used `node:async_hooks` AsyncLocalStorage API by default.
- **I-F03:** new DB/browser cases cover started-but-unfinished, post-reservation
  revoke/expiry and read-only bearer denial for recovery of an existing write.
- **I-F04:** built fixture now covers accepted dispatch with lost ACK, retained
  reservation/charge, repeated recovery rejection, status-only no-dispatch and eventual
  single native effect/History event.
- **I-F05:** direct `createOverviewIngress` zero-budget test covers all five routes
  with throwing DB/auth/GitHub/JWKS seams and asserts 429 before any seam call.
- **I-F06:** production schema manifest target is 0085 and adds only the Stage-I budget
  table plus two nullable request columns. Default `0` SHA-256 and PostgreSQL canonical
  check-expression hash match the checked-in definitions; unrelated manifest entries are
  untouched by the correction delta.
- **I-F07:** inherited minimal OAuth DB fixture adds transport-only 0085 after 0083 while
  still skipping domain-dependent 0084; 0085 depends only on the already-present request
  table and the new standalone budget table.

Correction-specific source review found **no new current-Stage-I defect**.

This C1 PASS does not close the Stage-I checkpoint by itself. I-F01…I-F07 are
source-corrected provisionally; final closure requires C2 whole Stage-I/same-class
re-audit on this same exact head. CI/database/browser acceptance remains forbidden until
C2 is source-clean.


### C2 — whole Stage-I / same-class blast-radius re-audit — PASS

Re-reviewed the cumulative 21-file Stage-I delta on exact head
`a3e79feb8ade9ca3e899789faa0d5d051e0f3207` against accepted H
`e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`, not only the correction commit.
The PR head/base stayed unchanged throughout C2.

Checked again as one system:

- optional recovery remains absent from the default production Worker composition;
  `/recover` and `/actions` exist only in an explicitly injected recovery-enabled ingress;
- request admission, original OAuth/session/grant/scope, App comment verification,
  durable reservation, OIDC callback, shared claim, native execution, History/receipt and
  replay converge on the original request/command; status never schedules recovery;
- recovery callback rechecks persisted live grant/scope/session and request expiry/start/
  finish before a claim; late webhook/Actions races still have one durable claimant;
- lost/ambiguous dispatch acknowledgement spends the one reservation/recovery debit and
  cannot produce a second dispatch from the supported request path;
- request budget is global/UTC/atomic and precedes DB-backed auth/GitHub/domain work;
  zero request limit exits before DB/auth/GitHub/JWKS seams; recovery budget is separately
  bounded and transactionally coupled to reservation;
- budget retention, request/result/artifact retention and existing unknown-outcome paths
  remain compatible with A–H request-store semantics;
- fixed Actions OIDC issuer/JWKS/signature plus immutable repo/owner/private/ref/SHA/
  workflow/event/hosted-runner/first-attempt claims are checked before the independent
  App-comment and request-store admission; no token-controlled key URL or model-supplied
  executor exists;
- recovery workflow remains an inert Stage-6 template with only original comment ID,
  Issues:read + id-token:write, private/enabled gates, no checkout/forum credential/
  artifact/domain command;
- default GitHub client remains Issues-only; Actions authority is requested only by an
  explicitly recovery-enabled client;
- migration 0085, Drizzle schema, journal and snapshot are semantically aligned:
  normalized 0084→0085 snapshot delta is exactly the new `forum_control_budget` table
  plus the two request recovery columns;
- production schema manifest targets 0085 and preserves unrelated catalog entries;
  runtime capability/provisioning derives the new budget relation through the existing
  exact web-role contract, with localization denied and production grant workflows still
  manual/Stage-6 gated;
- inherited minimal OAuth fixture now installs transport-only 0085; Stage G/H/I DB suites
  use the full migration chain; no other partial-schema request-store consumer was found;
- browser fixture keeps fixture-only SQL/ingress separate from physical Vico classes,
  counts the runner GitHub GET and hosted-OIDC request class, preserves the original
  A–H scenarios, and the added scope/ACK topics do not collide with inherited assertions;
- the widened bounded MCP wait remains below the pinned OAuth Provider introspection
  ceiling in each reset fixture scenario; it does not create an acceptance-only limiter
  failure;
- no User-AI/Admin-AI implementation, production activation, secrets or external account
  state entered the Stage-I implementation delta.

Reviewed suspected same-class races rather than accepting them automatically:

- a request can cross wall-clock expiry immediately after the locked recovery admission
  point, but this is not a second-execution path: the reservation transaction has a
  valid unexpired linearization point, and callback/claim independently reject an
  expired request. A late job can at worst consume the already-spent one-shot reserve;
  it cannot create a domain effect or another recovery reservation.
- a raw JSON comparison initially suggested `forum_topics` snapshot drift; normalized
  semantic comparison proved it was key-order-only. The only semantic snapshot changes
  are the two intended Stage-I relations above.

**C2 result: PASS. No new current-Stage-I source defect confirmed.**

Therefore the corrected-head source checkpoint is clean. I-F01…I-F07 are closed at
source-review level on `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`.
Stage I itself is **not yet PASS**: coordinator compiler/unit/database/build/browser/ACL/
migration checks have not been run or analyzed. Those checks are now permitted only on
this same exact head; any head movement reopens exact-head source validation.


## Coordinator checks — HOLD on corrected head

Checked exact head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`; accepted H base
`e959a7a1c6a97ac24cbb9c11e0159d1445244bb9` stayed unchanged.

The corrected-head source checkpoint remains clean: I-F01…I-F07 are still closed.
Runtime checks found two new current-Stage-I blockers.

### I-F08 — Stage-I recovery verifier does not typecheck in the pinned project environment

Coordinator CI run `46939773861`, job `checks` (`143670874660`) failed at
`pnpm typecheck`:

```text
app/forum-control/recovery.server.ts(61,63): error TS2304: Cannot find name 'JsonWebKey'.
```

The Stage-I verifier casts the validated key as the global DOM alias `JsonWebKey`,
but that alias is not declared by the current Workers/TypeScript project environment.
This is a current compile defect introduced by Stage I, not a Stage-6 concern.

Expected correction: preserve the existing closed runtime JWK validation and WebCrypto
verification while using a type accepted by the pinned project type environment. Do not
weaken the validated key shape or verifier boundary merely to satisfy TypeScript.

Because typecheck failed, later `checks` steps (`pnpm test`, main build, UI preview,
migration-metadata validation and Drizzle parity in that job) did not run and are not
claimed as verified.

### I-F09 — Stage-I browser scope scenario overruns the inherited native token endpoint budget

Forum-control built-Worker acceptance failed on the same exact head in two independent
runs: `46939928775` and `46940038672`. The failures occurred at different downstream
points: the first stopped immediately after
`stage-i-recovery-requires-original-write-scope`; the second passed that marker plus
`stage-i-dispatch-ack-status-only-once` and
`stage-i-oidc-reserve-webhook-race-once`, then failed later in inherited Stage-G
coverage. This rules out treating the F04 recovery path itself as the deterministic
failure.

The harness source explains the timing-dependent failure:

- accepted H deliberately reaches its final token reset after the comment
  `preceding scenarios' 20 requests`;
- Stage I inserted a new authorization-code `mint(...)` plus a native refresh/downscope
  inside that same long shared scenario;
- ordinary `reset_introspection_budget()` clears only `/oauth2/introspect`;
  `/oauth2/token` is cleared only by `reset_introspection_budget(include_token=True)`;
- the inherited final token reset and its “20 requests” accounting were left unchanged.

Therefore Stage I turns the inherited pre-final native token-endpoint budget from 20 to
22 requests. Depending on wall-clock placement in the native rate window, the same SHA
fails at different later assertions. This is a Stage-I acceptance-harness defect: the
new independent scope regression contaminates the inherited H/G native token bucket.

Expected correction: isolate the new Stage-I scope regression's disposable
`/oauth2/token` budget from inherited scenarios while keeping the real native limiter
active within each scenario. Do not globally disable or bypass Better Auth rate limiting.
Update the harness accounting/comment so the intended budget boundary remains explicit
and deterministic.

### Coordinator evidence that did pass

CI run `46939773861`, job `database` (`143670875216`) — **SUCCESS**. It completed:

- clean PostgreSQL 17 migrations/constraints;
- production schema manifest parity;
- runtime privilege probes;
- split-authority web relation provisioning;
- credential diagnostic/recovery/bootstrap probes;
- Workers build/smoke and split local Hyperdrive smoke;
- Better Auth Complaints HTTP smoke;
- SA04-J12 late-deactivation smoke;
- SA05-2 protected Owner resource/alias smoke.

The path-applicable connected acceptance batch on the same head also completed
**SUCCESS** for Own topic title, SA-03, SA-01, SA08, Mute/Block, Topic Watch, AUTH-05,
SA07, Topic Bookmarks, SA06, AP-10 and AUTH-02b. The only product acceptance failure in
that batch is Forum-control itself as described by I-F09.

Duplicate orchestration/control runs caused by label consumption/retrigger are not
classified as product defects.

### Checkpoint result

**Stage I remains HOLD.** New findings: **I-F08, I-F09**.

No further CI/acceptance should run on this rejected head. Лёва should correct I-F08 and
I-F09 together, perform a cumulative author self-check and return one stable exact head.
Мира then revalidates the correction source before deciding which coordinator checks must
be rerun. External Stage 6 remains closed.


## Repeat checkpoint — correction I-F08/I-F09

Exact head: `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`
Base: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`

### C3 — correction/source blast-radius verification — PASS

Compared directly against rejected head
`a3e79feb8ade9ca3e899789faa0d5d051e0f3207`: one commit, four files changed.
Accepted H/base and all unchanged Stage-I implementation files remain unchanged.
Current main `AGENTS.md` is unchanged.

**I-F08**

- Removed the unavailable explicit global `JsonWebKey` alias from the Node-side
  forum-control source.
- `importKey("jwk", ...)` still receives the original JWK metadata through object
  spread, while the already-validated RSA `kty/n/e/alg/use` fields are explicitly
  narrowed.
- Signature verification algorithm, fixed issuer/JWKS origin and all immutable Actions
  claims are unchanged.
- The new `key_ops=["sign"]` regression exercises the preserved WebCrypto metadata
  boundary and is expected to fail closed for `["verify"]` usage.
- An additional local Node WebCrypto probe confirmed that the structurally equivalent
  valid public JWK imports and `key_ops=["sign"]` is rejected. This is runtime-shape
  evidence only, not pinned project typecheck evidence.
- No same-class explicit `JsonWebKey` alias remains in the changed forum-control source.

**I-F09**

- The F03 scope/downscope block is byte-identical to the previously reviewed block;
  assertions and original credential restore were not weakened.
- F04 lost-ACK/status/recovery assertions and the existing OIDC race marker are unchanged.
- The F03 block is moved after the final inherited A–H/G lifecycle marker and before the
  independent final-session scenario.
- A disposable `include_token=True` reset now precedes F03; another reset precedes the
  final-session scenario. The native limiter remains active inside each scenario.
- Source census is now exactly the intended three token-budget groups:
  inherited path 20 requests, isolated Stage-I scope path 2 requests
  (authorization-code exchange + downscoped refresh), final-session path 2 requests
  (mint + rejected old refresh).
- The reset helper remains restricted to the disposable localhost test database and exact
  OAuth rate-limit endpoint keys. Renaming its diagnostic from
  `final-token-budget-cleared-*` to `oauth-token-budget-cleared-*` has no repository
  consumer and does not change reset semantics.
- The Stage-I scope topic remains independent; moving the scope scenario does not alter
  application/runtime authority, schema, migrations, production composition or Stage-6
  state.

Rechecked the four-file correction against the previously clean cumulative Stage-I
checkpoint. No new current-Stage-I source defect or weakened regression was confirmed.

**C3 result: PASS. I-F08 and I-F09 are source-closed on this exact head.**
I-F01…I-F07 remain closed.

Stage I is still not PASS. The pinned project compiler/typecheck and applicable
coordinator CI/Forum-control acceptance have not been rerun on this head. Any
implementation-head movement reopens source validation before checks.

## Coordinator checks — final PASS on correction head

Exact head: `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`
Base: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`

The implementation head and accepted H base stayed unchanged throughout the coordinator
runtime checkpoint.

### Main CI — PASS

Coordinator CI run `46957673938` completed **SUCCESS**. Both jobs are green:

- `checks`: migration-history protection, lint, pinned TypeScript typecheck, tests,
  application/preview builds, migration metadata and Drizzle schema parity all passed.
  This runtime-closes I-F08.
- `database`: clean PostgreSQL 17 migrations/constraints, production schema manifest
  parity, runtime privilege probes, split-authority provisioning, credential
  diagnostics/recovery/bootstrap, Workers build/smoke, Better Auth Complaints HTTP smoke,
  SA04-J12 and SA05-2 all passed.

### Connected acceptance — PASS

All twelve path-applicable sibling regression workflows on this exact head completed
**SUCCESS**: AUTH-05, Personal Mute/Block, SA-03, AP-10, Own topic title, Topic Watch,
Topic Bookmarks, SA06, SA07, SA-01, AUTH-02b and SA08.

Target Forum-control run `46957682207` had one initial failed job attempt. It reached all
inherited A-H coverage and all five Stage-I cost samples, then stopped during the first
repeated `/recover` of the lost-Actions-dispatch-ACK scenario while a local GitHub
verification request was in progress. The sanitized harness exposed no lower-level
exception, no `github-get-error`/`github-post-error` marker and no evidence of a second
dispatch. The F04 block is byte-identical to the block that had already reached both
Stage-I F04 markers on prior run `46940038672`; the I-F08/I-F09 correction did not change
that block or the relevant recovery/store/GitHub transport implementation.

Only the failed Forum-control job was rerun on the same exact head. The rerun job
`143742974312` completed **SUCCESS** and explicitly reached:

- `stage-i-dispatch-ack-status-only-once`;
- `stage-i-oidc-reserve-webhook-race-once`;
- `stage-i-recovery-requires-original-write-scope`;
- `final-token-budget-native-count-1`;
- final `original-session-termination`.

Therefore the first failed attempt is a **non-reproduced acceptance-run interruption**;
its exact lower-level cause is not exposed by the secret-safe harness and is not claimed.
No current Stage-I implementation or deterministic acceptance defect is established from
that attempt.

### Final checkpoint result

**Stage I coordinator PASS** on exact head
`9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`.

I-F01…I-F09 are closed. Source review, pinned project CI/database/build/ACL/migration
checks, target Forum-control acceptance and all actually launched path-applicable
regressions are complete on the stable head. No production/Stage-6 activation occurred.

Next work belongs to the stacked finalization cycle: consolidate A→I into the first PR
`#399`, then perform the final author self-check, Mira whole-feature review and an
independent whole-feature review on one stable exact head. Because Лёва authored G/H/I,
he cannot be the independent reviewer of the assembled feature.

