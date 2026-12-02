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

## Remaining

- Pass 3/3: I + cross-stage — recovery/budgets, schema/privileges, fixtures/reverse consumers, final findings aggregation and source-clean decision.
