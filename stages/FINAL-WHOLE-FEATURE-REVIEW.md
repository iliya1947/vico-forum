Этот файл хранит поэтапный whole-feature review Миры финально собранного ChatGPT-control #399.

# Final whole-feature review Миры

## Проверяемый head

- PR: `#399`
- stable exact head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`
- parent accepted A→I head: `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`
- delta parent→final: один удалённый лишний blank line в EOF `app/forum-control/pin-command.server.ts`; semantic implementation delta отсутствует.
- PR остаётся draft; CI/acceptance на финальном head ещё не запускались.

Review выполняется тремя крупными проходами. Correction handoff до завершения всех трёх не выполняется.

## Pass 1/3 — A–C: PASS

Scope: OAuth/identity, protected GitHub transport, bounded reads/privacy, inspection/preflight, immutable prepared task, native read/pagination adapters и model-facing confirmation policy.

Проверено:
1. Better Auth integration и delegation lifecycle: exact Owner + source session + registered client/resource/repository binding, PKCE/consent, refresh/revoke/introspection, live AccountState/session/grant re-admission, отсутствие caller-selected actor.
2. Transport: raw webhook HMAC до parse, exact private repo/App/installation/bot/inbox identity, opaque four-field envelopes, fixed GitHub API origin, redirect denial, bounded/closed wire JSON, отсутствие generic executor.
3. Durable read lifecycle: registration digest/grant binding, verified delivery before claim, single durable claim, fresh delegation at execution/result, receipt verification before protected payload, expiry pruning, private artifact availability only after matching published receipt.
4. Canonical reads: exact Owner gate, native per-resource authorization, per-tool/grant/filter HMAC cursor binding, explicit allow-list projections, bounded text/arrays with honest partial coverage, no token/hash/object-key/provider-secret projection.
5. Preparation: 43 individual writes have matching inspection path; inspection state is re-read at task preparation; immutable manifest digest includes grant ID; duplicate steps/dependency conflicts/created-ID predecessors/order are validated; no target/args/actor/confirmation can be substituted at dispatch coordinates.
6. Native reader deltas for search/topic posts/post history/user measures preserve existing non-paginated callers and add bounded keyset pagination with lookahead; authorization-position and Help preparation additions are narrow read-only seams.
7. Local Project policy preserves explain→separate-confirm→dispatch, invalidates changed tasks, treats forum/GitHub/tool text as untrusted, forbids unknown-outcome retry and generic SQL/shell/fetch.
8. Current GitHub REST contract was checked against official documentation: API version `2026-03-10` and workflow-dispatch response fields used by the implementation are current.
9. Current main drift rechecked: main `3c410b02885e3c8faf7352da11472643c0231c8c` is 20 commits ahead of the original task base and still changes only `AGENTS.md` + `AGENT_LOGIC_ERRORS.md`; no file overlap with #399.

Findings: **none confirmed** in Pass 1. Stage-6 live Site/account/provider behavior remains an explicit external gate, not a current implementation defect.

## Pass 2/3 — D–H: PASS

Scope: durable write lifecycle, replay/outcome semantics, compound/bulk causal execution, Forum/Help/structure/Move, authorization/registration/measures/account lifecycle и Complaints.

Проверено:
1. Durable write orchestration: exact task coordinates, one canonical command per coordinate, replay aliases without second effect, single durable claim, request/receipt refs, 5-minute delivery expiry, protected retained receipts and no domain retry after unknown commit state.
2. Outcome semantics: ordinary proven rollback maps to a negative terminal result; uncertain transaction control remains nonterminal `write-unconfirmed/outcome-unknown`; status/reconciliation observes the same durable command and never redispatches it.
3. Compound/bulk: immutable full manifest, recomputed dependency graph, no skipped predecessor, stop-on-first-failure inside one goal, independent later bulk goals may continue, all goals execute sequentially, retained receipt-only status cannot resurrect missing private preparation.
4. Forum writes: Pin/Unpin, Close/Reopen, Solved/Best answer, source-locale correction, visibility, Help moderation, duplicate lifecycle and signal review all use the shared canonical writer transaction with exact prepared baselines, current account/measure admission, CAS/History and bounded affected-signal sets.
5. Structure/Move: reserved Help resources stay outside ordinary structure operations; global structure version and adjacent/reparent facts are frozen; Move preserves topic/content identity, uses independent location/structure/visibility versions, requires visibility authority for hidden-topic Move and composes causally with reparent/visibility/topic writes.
6. Native web parity around Forum writers was checked beyond the shared function itself: route/service wrappers do not add a missing separate domain/notification effect outside the shared transaction.
7. Account/authorization: all 13 operations remain individual; created role/measure IDs can come only from a proven earlier committed receipt in the same goal; authorization History position detects A→B→A; registration singleton version, measure versions/appeals/overlap/authority floor and Owner-only deactivation are rechecked at native commit admission.
8. G native transaction injection preserves ordinary web behavior when no server-owned `CommandTransaction` is supplied; external command mode joins the caller-owned transaction and runs its late `admit()` before effect.
9. Account and Complaint private frozen CAS facts stay in the private artifact; model-facing preparation exposes only explicitly selected explanatory fields.
10. Complaints: priority weights/automatic dependency, priority override, immutable notes, initial Decision, Appeal resolution, participant notification fanout and evidence membership use canonical repositories. Decision/Appeal notifications are in the same transaction as domain event and durable receipt; extra reports/intervening outcomes invalidate frozen preparation.
11. H command injection preserves normal web repository transactions when absent; connected mode joins the caller-owned transaction after actor/Case or settings locks and repeats canonical permission/baseline admission.
12. Source contract/acceptance coverage was matched against the implementation for D–H, including stale/ABA, rollback, replay, unknown outcome, independent bulk continuation, hidden Move, reserved structure, causal role→measure, registration/measure web ABA, Complaint stale/fanout/evidence and exact receipts.

Findings: **none confirmed** in Pass 2. No D–H correction handoff is warranted from this pass.

Runtime note: this is a final-head source/contract review. CI/acceptance has not been run on exact final head `8dc33a0dba0b75d10dc712795b564361149f5ad8`; earlier Stage D–H runtime evidence belongs to their accepted stage heads and is not transferred as final-head runtime proof.

## Pass 3/3 — I + cross-stage: PASS

Scope: optional Actions recovery, account-wide transport budgets, final schema/ACL/migration state, local acceptance/cost fixtures, production activation boundary and reverse consumers across A–I.

Проверено:
1. Actions recovery remains optional and absent from the model-facing tool registry. The production Worker composition still returns 404 for every forum-control ingress unless a trusted `OverviewIngress` is explicitly supplied; Stage 6 activation remains separate.
2. Recovery reservation is durable before external dispatch, uses the original verified App comment only, requires the original live grant (and write scope for a write), has a PostgreSQL-clock grace period, cannot reserve a started/finished/expired/replayed request, and spends a lost dispatch ACK without scheduling a second workflow.
3. Actions callback has no actor/op/args authority. It requires the fixed issuer/JWKS, exact audience, private repository + numeric repository/owner IDs, pinned ref/SHA/workflow SHA/ref, `workflow_dispatch`, GitHub-hosted runner, first run attempt, bounded JWT lifetime and a separately verified original GitHub App comment before entering the same single-claim execution path.
4. Current GitHub primary documentation was rechecked on 02.12.2026: REST API version `2026-03-10` documents workflow-dispatch HTTP 200 with `workflow_run_id`, `run_url`, `html_url`; the Actions OIDC reference documents the immutable claims consumed by the verifier. The implementation does not rely on an obsolete dispatch/OIDC contract.
5. Global request/recovery budgets are atomically debited in one UTC-day row across grants/sessions/clients. Request ceiling is bounded to 0–10000 and recovery to 0–10. A zero request ceiling returns 429 before database, OAuth, GitHub, JWKS or canonical-reader work; ambiguous external acknowledgements are charged and not refunded/retried.
6. Request/recovery retention is bounded and opportunistic: expired payload/artifacts are removed in fixed batches, durable write receipts expire independently, old budget windows are removed, and expiry gates behavior even if cleanup has not yet run.
7. Migration `0085_forum_control_reserve_budget`, Drizzle schema, migration journal and production schema manifest agree on the exact change: one `forum_control_budget` table plus nullable `recovery_reserved_at` / `recovery_comment_id` on `forum_control_request`. The final manifest target is 0085.
8. Runtime capability contracts grant the web runtime only the required DML on the new budget table; localization has no access. Positive probes exercise actual budget INSERT/lock/DELETE and negative probes retain the cross-domain boundary.
9. Reverse consumers are consistent: the OAuth minimal-schema fixture adds transport-only 0085 without pretending to install forum-domain 0084; the browser seed uses the full migration chain; path filters include the recovery workflow; the fixture-only OIDC/cost controls stay behind disposable-DB + fixture-secret boundaries.
10. The Stage-I browser additions preserve inherited D–H scenarios. Cost counters separate fixture-control SQL/ingress from Vico costs and explicitly do not claim CPU/$0 proof. Samples cover ordinary read, full page, recovered write, full single goal and mixed-family bulk; zero-budget behavior is exercised on real ingress.
11. Recovery acceptance covers lost dispatch ACK, webhook/Actions claim races, OIDC boundary failures, no second dispatch from status, and rejection of a downscoped read-only bearer for recovery of an original write.
12. Final I→#399 delta was rechecked directly: the only change is removal of one trailing blank line at EOF in `app/forum-control/pin-command.server.ts`; semantic implementation is byte-equivalent apart from that whitespace.
13. Repository-level CI eligibility is intact: the main CI can be dispatched against an exact open PR head/base and covers migration-history protection, lint/typecheck/tests/build, Drizzle parity, PostgreSQL 17 migrations, production schema manifest and runtime privilege probes.

Findings: **none confirmed** in Pass 3.

## Aggregate whole-feature source decision — SOURCE-CLEAN

1. Pass 1/3 A–C — PASS, no confirmed findings.
2. Pass 2/3 D–H — PASS, no confirmed findings.
3. Pass 3/3 I + cross-stage — PASS, no confirmed findings.
4. Final reviewed implementation head remains exactly `8dc33a0dba0b75d10dc712795b564361149f5ad8`; PR #399 remains open/draft and GitHub reports it mergeable.
5. No correction handoff is warranted from the exhaustive whole-feature source review.
6. This decision is **source/contract-clean only**. Coordinator CI/acceptance has not been run on exact final head `8dc33a0d...`; prior stage runtime evidence cannot substitute for final-head evidence under the current review protocol.
7. External Site/account/provider/production behavior remains the explicit Stage-6 gate and was not activated or claimed verified here.

## Next

Run coordinator CI and applicable acceptance on the same exact final head `8dc33a0dba0b75d10dc712795b564361149f5ad8`. Any implementation-head movement invalidates this source-clean checkpoint and requires review of the new delta before checks.

## Coordinator runtime checkpoint — BLOCKED by GitHub Actions incident

Exact implementation head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`.
PR #399 remained open/draft/mergeable and main/AGENTS were unchanged at launch.

Triggered by Mira after SOURCE-CLEAN:
- main CI: run `46974195241`;
- applicable acceptance: 21 non-skipped runs created from the `run:acceptance` label event on the same exact head.

Observed checkpoint state:
1. All 22 target runs were successfully created by GitHub Actions.
2. All 22 remained `queued`; zero target jobs reached `in_progress`, zero completed, zero failed.
3. CI run `46974195241` exposes both expected jobs (`checks`, `database`) as queued with no steps/logs yet.
4. GitHub's public status page at the same checkpoint reported an active Webhooks/Actions incident and warned that Actions workflow runs may be delayed or fail to start.
5. No rerun/relabel was issued: duplicate runs would not add evidence while the platform cannot allocate runners.
6. This is an external infrastructure blocker, not a confirmed defect of #399. Runtime PASS is not claimed.
7. Existing queued runs are the authoritative continuation. On the next coordinator action, recheck these exact run IDs first; do not create duplicates unless GitHub has terminally cancelled/failed them for infrastructure reasons.

Coordinator runtime checkpoint remains **BLOCKED** until the exact-head CI and applicable acceptance actually execute and their results can be reviewed. Stage 6 remains closed.
