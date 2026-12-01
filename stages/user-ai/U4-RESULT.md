# U4 implementation progress — 01.12.2026

**WIP — not complete, not handed off.** Active owner: Ада. #414 open draft at `bd5d74c8bb07c3d00ef90e0af8ca02d28ffbfd15`, accepted U3 base `d4be17cf363587c5fe31dffc5db0d648cebcc983`. Three commits including empty setup; eight changed files.

## Delivered so far

1. `b69e71891b848924385da5b6de7afa1e05f4a1f4`: shared `ForumRetrievalService.hybridSearch`, separate native lexical baseline, bounded ranking with verified source reasons and current index identity matching. Search loader and Help existing guarded action delegate their unchanged lexical requests to the same service. Ranking dedupes canonical IDs, prioritizes exact title/tag/whole technical-token matches, uses RRF, excludes weak/nonfinite/missing hits, deterministic tie-breaks, does not pad or impose Consultant cap on Search.
2. `bd5d74c8bb07c3d00ef90e0af8ca02d28ffbfd15`: fixture query adapter and same-snapshot canonical + ready identity read. Existing U3 readCurrent delegates to the same evidence helper and keeps its selected-ready behavior. Canonical-only snapshot does not read derived table. Fixture cosine SQL parameterized, read-only repeatable read; fixed statement/lock deadlines; 1024-row corpus cap checked with 1025-row materialized sentinel, max 16 hits; oversized corpus returns no semantic result rather than misleading prefix. Explicit public-qualified pgvector operator for isolated schemas. Query vector transient, provider call outside transaction. No external/provider binding or schema/privilege changes.
3. U4 provisional choices: cosine similarity floor 0.8, RRF constant 60, corpus cap 1024, fixture lookup timeout 1500ms. These are local fixture limits, not measured production or multilingual-quality decisions. Actual production corpus/recall/latency calibration and provider authorization remain later gates.
4. Tests: 11 unit groups for shared rank/orchestration; two real-PG fixture tests authored for bounded semantic retrieval, ready/stale/hidden, Help corpus, lexical fallback, query-provider transaction isolation and invalid/aborted input. No execution of real PG suite by Ada.

## Author work so far

- Source contract inspection: accepted U3 plan and code, native Search/Help readers and existing limits, guarded Help action, Consultant API/session/page DTO, panel/client/store, Worker request context and Hyperdrive wrappers. Confirmed no raw draft added to Consultant input.
- Local Node 22.16.0/TypeScript 5.8.3: strict/noUnused compilation of new shared ranking/orchestration with narrow canonical dependency stubs and exact local file hashes matched published blobs before first commit; second model-ID extraction is behavior-preserving and shared tests rerun. 16 isolated ranking cases and 11 groups of authored test file executed with lightweight Vitest assertion harness; 46 mock SQL/transaction/adapter assertions on exact new 6219-character helper excerpt (FNV-1a 9f1a0355), not PostgreSQL or actual Vitest. Both implementation heads verified against Git refs and intended changed blobs; first immediate PR-head read after second ref update lagged, subsequent exact branch ref and PR head matched.
- Checked documented PG17 qualified operator syntax and pgvector 0.8.2 exact cosine formula: https://www.postgresql.org/docs/17/sql-expressions.html#SYNTAX-OPERATORS ; https://github.com/pgvector/pgvector/tree/v0.8.2#distances .
- CI/acceptance not launched or analyzed by Ada.

## Not completed — do not hand off

1. Request-local retrieval service/context and actual runtime wiring of canonical snapshot reader, injectable fixture lookup in local connected test boundary (never real provider in U4).
2. Signed-in progressive Search submission, guarded Help similarity hybrid path, current full Search result/Help DTO mapping and freshness/abort handling; guest/disabled lexical behavior.
3. Consultant discovery using verified current cards with <=3 cap, truthful reasons and no-hit/wider lexical link; preserve navigation permission/session boundary and client decode/store invalidation.
4. Editor typed placement/tag/title suggestions via existing panel; no raw draft/attachments or autonomous write; localization/fingerprints and all consumers.
5. Complete relevant regression tests, reverse dependencies including strict existing fixtures and source-level author self-check of entire final U4 head. Additional real-PG corpus cap/invalidated candidate coverage to assess before handoff.
6. **Информация не проверена:** actual PostgreSQL/pgvector SQL execution and planner, full pinned TypeScript 5.9.3 project build/lint/Vitest, real React/Worker/browser flows. Local environment lacks PostgreSQL/pgvector and complete project dependencies. Production first-time vector capability remains U6 prerequisite.

U5 blocked until U4 coordinator PASS. No merge, production action or tasks #1/#3.
