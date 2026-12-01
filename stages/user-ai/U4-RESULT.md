# U4 implementation progress — 01.12.2026

**WIP — not complete, not handed off.** Active owner: Ада. #414 open draft at `c4a4fbda8421eb17b06e89ad77500408368cfebb`, accepted U3 base `d4be17cf363587c5fe31dffc5db0d648cebcc983`. 34 changed files; surface implementation in progress, not a stable handoff.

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

## Surface implementation (current WIP)

1. `9d50b8f06cb69d5e468209c5ba297539c972c29a`: request-local retrieval and Worker injection boundary; production default has no semantic fixture or external provider. Canonical readers preserved.
2. `8d2ae88e429d639c7e2b9ad95059d7b05298b026`, `4fd13257fe8252103e70b717d9aaaff9b98d9d29`, `3946971aa7d0791aa4384a6b8d75ec5fe152d9ba`: EN/RU/HE strings/fingerprints, safe public card DTO, Consultant discovery and typed Editor suggestions, progressive signed-in Search related resource, guarded Help supplemental results, route inventory and private error protection. Search retains native 50 plus up to 16 non-overlapping supplemental cards; Help retains total cap 5 and fills only remaining capacity. Consultant retains max 3. These are implementation choices for preserving existing native surfaces, not final product quality calibration.
3. `ef3abd2fa319955f500228d4ccde77d48b340bb0`, `4c01e4fd078948137ed67c82d4b59b5ea1595a00`, `8b8bd114a65b5b16dfadadd08ad436f14cf706c1`: shared fresh account admission, canonical locale, blank Search preservation, stale Search revalidation/identity guards, Help related session binding and stale result guards, Editor final permission and section identity checks, exact technical token handling.
4. `c4a4fbda8421eb17b06e89ad77500408368cfebb`: added Search/Help route regression source tests (native baseline, private response, origin/session/auth/disabled/malformed checks, late account/permission change, Help scope, draft boundary, client decode). These tests and the new Consultant/Editor/ranking regressions are authored, **not executed** in this turn.
5. Verified published PR head and base, draft status, fast-forward updates with exact expected SHA, candidate source readback/compare. No CI/acceptance run or analysis.

## Not completed — do not hand off

1. Full end-to-end source review of all 34 changed files and reverse consumers against accepted U3; check exact TS contracts, runtime context, UI and locale/catalog consumers, address every found defect.
2. Add/complete UI lifecycle regressions, connected fixture coverage, remaining ranking/visibility and DB evidence counterexamples, check corpus cap and full native fallback semantics. No actual browser or PostgreSQL execution claimed.
3. **Информация не проверена:** full pinned project typecheck/build/lint/Vitest, actual PostgreSQL/pgvector execution and planner, actual React/Worker/browser flows. Local dependencies and PostgreSQL are absent; attempted repository fetch in local execution environment failed DNS. Prior isolated harness results apply only to the earlier core, not this head. Production first-time vector capability remains U6 prerequisite.

U5 blocked until U4 coordinator PASS. No merge, production action or tasks #1/#3.
