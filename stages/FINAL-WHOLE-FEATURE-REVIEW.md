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

## Remaining

- Pass 2/3: D–H — write lifecycle, replay/outcome semantics, compound/bulk, Forum/structure, authorization/account, Complaints.
- Pass 3/3: I + cross-stage — recovery/budgets, schema/privileges, fixtures/reverse consumers, final findings aggregation and source-clean decision.
