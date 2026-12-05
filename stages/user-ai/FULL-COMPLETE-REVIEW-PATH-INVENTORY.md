# User AI — cumulative changed-path inventory for full review

Frozen implementation target: `#403` exact `5f4e93397137d3b892f757422d57e3c49a52df59`.

This is point 5 inventory evidence only. Content was inspected to establish factual purpose/class. It does **not** mark production semantics, tests or workflows correct; their complete reads and validity checks occur in later review points.

Total paths: **139**. PR-set equality checked: missing=0, extra=0, duplicates=0.

## Class totals

| Class | Count |
|---|---:|
| Browser/connected fixture | 19 |
| CI script | 4 |
| Client/UI | 12 |
| Config | 3 |
| Database test | 10 |
| Database/schema | 14 |
| Generated manifest | 1 |
| Localization | 3 |
| Migration/generated schema | 5 |
| Production app | 2 |
| Shared server module | 21 |
| Unit test | 16 |
| Worker/runtime | 3 |
| Workflow | 26 |

## Ledger

| # | Path | Class | Factual purpose from inspected content |
|---:|---|---|---|
| 1 | `.github/production-schema-manifest.json` | Generated manifest | Generated structural manifest through migration 0080: tables, triggers, trigger functions. |
| 2 | `.github/scripts/production-schema-manifest.mjs` | CI script | Reads PostgreSQL schema and asserts generated production schema manifest parity. |
| 3 | `.github/scripts/production-schema-manifest.test.mjs` | CI script | Node tests for manifest drift, partial indexes, pgvector and retrieval trigger contracts. |
| 4 | `.github/scripts/runtime-privileges.mjs` | CI script | Defines and verifies least-privilege runtime capability contracts and snapshots. |
| 5 | `.github/scripts/verify-runtime-privilege-probes.mjs` | CI script | Creates disposable roles/grants and probes runtime privilege capabilities against PostgreSQL. |
| 6 | `.github/workflows/ap10-browser.yml` | Workflow | AP-10 connected browser acceptance and related History/Settings browser jobs. |
| 7 | `.github/workflows/auth-02b-browser.yml` | Workflow | AUTH-02b connected email-verification Worker/Chromium acceptance. |
| 8 | `.github/workflows/auth-05-browser.yml` | Workflow | AUTH-05 connected anti-abuse Worker/Chromium acceptance. |
| 9 | `.github/workflows/ci.yml` | Workflow | Main CI: checks plus PostgreSQL/database/schema/runtime validation. |
| 10 | `.github/workflows/forum-structure-f5-browser.yml` | Workflow | Forum structure whole-feature connected Chromium/local-R2 acceptance. |
| 11 | `.github/workflows/personal-filters-browser.yml` | Workflow | Connected Mute/Block acceptance. |
| 12 | `.github/workflows/production-worker-rollout.yml` | Workflow | Guarded production Worker verification/rollout workflow. |
| 13 | `.github/workflows/sa01-browser.yml` | Workflow | SA-01 Super-admin connected Chromium acceptance. |
| 14 | `.github/workflows/sa03-browser.yml` | Workflow | SA-03 unified-profile connected Chromium acceptance. |
| 15 | `.github/workflows/sa04-j12-browser.yml` | Workflow | SA04-J12 AccountState connected lifecycle acceptance. |
| 16 | `.github/workflows/sa04-k5-attachments-browser.yml` | Workflow | SA04-K5 attachment Worker/R2/Chromium acceptance. |
| 17 | `.github/workflows/sa04-l3-authorization-browser.yml` | Workflow | SA04-L3 connected authorization Owner/Worker/Chromium acceptance. |
| 18 | `.github/workflows/sa04-m2-measures-browser.yml` | Workflow | SA04-M2 connected AP-10 measures/AccountState acceptance. |
| 19 | `.github/workflows/sa04-n-complaints-browser.yml` | Workflow | SA04-N connected Complaints/AccountState acceptance. |
| 20 | `.github/workflows/sa04-s-completion-browser.yml` | Workflow | SA04-S complete AccountState connected acceptance. |
| 21 | `.github/workflows/sa05-browser.yml` | Workflow | SA05 whole Owner-deactivation connected acceptance. |
| 22 | `.github/workflows/sa06-browser.yml` | Workflow | SA06 native monitoring connected Chromium acceptance. |
| 23 | `.github/workflows/sa07-browser.yml` | Workflow | SA07 Background/Localization/Files/Data/Integrations connected acceptance. |
| 24 | `.github/workflows/sa08-browser.yml` | Workflow | SA08 Overview and whole-program connected acceptance. |
| 25 | `.github/workflows/topic-bookmarks-browser.yml` | Workflow | Connected Topic Bookmarks acceptance. |
| 26 | `.github/workflows/topic-title-browser.yml` | Workflow | Connected own-topic-title acceptance. |
| 27 | `.github/workflows/topic-watch-browser.yml` | Workflow | Connected Topic Watch acceptance. |
| 28 | `.github/workflows/user-ai-u2-browser.yml` | Workflow | User AI U2 Consultant connected browser acceptance. |
| 29 | `.github/workflows/user-ai-u4-browser.yml` | Workflow | User AI U4 retrieval connected acceptance. |
| 30 | `.github/workflows/user-ai-u5-browser.yml` | Workflow | User AI U5 provider/admission connected acceptance. |
| 31 | `.github/workflows/user-ai-u6-browser.yml` | Workflow | User AI U6 whole-feature connected acceptance. |
| 32 | `app/auth/auth-client.ts` | Client/UI | Browser Better Auth client actions and auth-session-change notification hooks. |
| 33 | `app/auth/session-change.ts` | Client/UI | Best-effort same-origin auth-session-change broadcast without identity/session data. |
| 34 | `app/consultant/client.test.ts` | Unit test | Consultant transport/result decoder tests for schema, evidence, replay and privacy. |
| 35 | `app/consultant/client.ts` | Client/UI | Consultant browser POST client and strict result/card/evidence decoding. |
| 36 | `app/consultant/consultant.test.ts` | Unit test | Large server/resource contract suite for admission, disclosure, identity and Consultant behavior. |
| 37 | `app/consultant/contract.ts` | Shared server module | Shared bounded Consultant DTO constants, request/page/card/result/replay types and route helper. |
| 38 | `app/consultant/dependencies.server.ts` | Shared server module | Request-local Consultant dependencies, current session/disclosure/tag reads and egress fence. |
| 39 | `app/consultant/disclosure.server.ts` | Shared server module | Maps effective permissions to User/Moderator/Administrator disclosure layers. |
| 40 | `app/consultant/discovery.server.ts` | Shared server module | Consultant discovery intent, retrieval request construction, current-source verification and editor suggestions. |
| 41 | `app/consultant/features.server.ts` | Shared server module | Server-only closed Consultant feature/catalog key registry. |
| 42 | `app/consultant/grounded.server.ts` | Shared server module | Current-topic grounded explanation from bounded public evidence and optional provider. |
| 43 | `app/consultant/identity.server.ts` | Shared server module | Domain-separated digest of canonical opaque session ID for continuity mismatch guard. |
| 44 | `app/consultant/input.server.ts` | Shared server module | Strict Consultant request/content-type/body/context parser and validation errors. |
| 45 | `app/consultant/navigation.server.ts` | Shared server module | Capability-filtered navigation/discovery/placement orchestration and server-built cards. |
| 46 | `app/consultant/panel.test.tsx` | Unit test | Persistent Consultant panel/auth/focus/navigation/currentness UI tests. |
| 47 | `app/consultant/panel.tsx` | Client/UI | Persistent Consultant launcher/panel, context entries, freshness and transport lifecycle. |
| 48 | `app/consultant/placement.server.ts` | Shared server module | Current section/category/Help placement scoring and canonical placement cards. |
| 49 | `app/consultant/provider-context.server.ts` | Shared server module | Request context slot for optional Workers AI provider. |
| 50 | `app/consultant/provider-policy.server.ts` | Shared server module | Server-only model IDs, provider policy, admission/reservation/turn contracts and validation. |
| 51 | `app/consultant/response-language.server.ts` | Shared server module | Maps explicit response-language wording to registered active locale. |
| 52 | `app/consultant/session-store.test.ts` | Unit test | In-tab Consultant state, identity, continuation, reset and bounded-context tests. |
| 53 | `app/consultant/session-store.ts` | Client/UI | Bounded in-memory consultation state/store, pending/replay/generation and page-context handling. |
| 54 | `app/consultant/workers-ai-account.server.ts` | Shared server module | Account-approved shared Workers-AI/translation provider factory and admission wiring. |
| 55 | `app/consultant/workers-ai-consumers.test.ts` | Unit test | Static consumer/wiring guards for shared account factories, exact-head workflows and egress fence. |
| 56 | `app/consultant/workers-ai.server.test.ts` | Unit test | Workers AI hard-boundary tests for admission, source proof, settlement, vectors and safety. |
| 57 | `app/consultant/workers-ai.server.ts` | Shared server module | Workers AI query/document/generation/translation adapter with hard admission and egress fencing. |
| 58 | `app/forum/actions.server.ts` | Shared server module | Forum actions including Help/retrieval and publication flows using current canonical mutations. |
| 59 | `app/forum/content-generation-navigation.test.tsx` | Unit test | Router/navigation lifecycle tests for content-generation snapshot/result attachment. |
| 60 | `app/forum/mutations.server.ts` | Shared server module | Shared same-origin/auth/editor/forum mutation guards and Help action result handling. |
| 61 | `app/forum/public-read.test.tsx` | Unit test | Broad public Forum/Search/Help rendering and behavior regression suite. |
| 62 | `app/forum/request-context.ts` | Shared server module | Request contexts/factories for Forum reader/writer/retrieval/admission/final output boundary. |
| 63 | `app/forum/retrieval-contract.ts` | Shared server module | Search/Help retrieval limits, DTOs, request IDs and resource route helper. |
| 64 | `app/forum/retrieval-navigation.test.tsx` | Unit test | Search-related identity re-arm and navigation/currentness regression tests. |
| 65 | `app/forum/retrieval-presentation.test.ts` | Unit test | Public retrieval card/evidence/link projection safety tests. |
| 66 | `app/forum/retrieval-presentation.ts` | Production app | Server/client-safe bounded retrieval card projection, labels, IDs and canonical href validation. |
| 67 | `app/forum/retrieval-routes.test.ts` | Unit test | Search-related and Help hybrid resource admission/currentness/fallback tests. |
| 68 | `app/forum/retrieval-view.tsx` | Client/UI | Progressive signed-in Search related-results UI with identity/freshness cancellation. |
| 69 | `app/forum/views.tsx` | Client/UI | Forum view components; changed integration surfaces include retrieval/Consultant-related presentation. |
| 70 | `app/localization/catalog.ts` | Localization | Canonical English UI message catalog including Consultant/retrieval strings. |
| 71 | `app/localization/manual-fingerprints.ts` | Localization | Committed reviewed fingerprints for complete RU/HE manual UI packs. |
| 72 | `app/localization/manual-values.ts` | Localization | Manual Russian/Hebrew UI translations including Consultant/retrieval messages. |
| 73 | `app/routes.ts` | Production app | Application route registry including Consultant and search-related resource routes. |
| 74 | `app/routes/category.tsx` | Client/UI | Category/Help route loader/action/UI plus Consultant current public tag context. |
| 75 | `app/routes/consultant.ts` | Shared server module | Consultant resource loader/action: admission, navigation/grounded provider flow and final currentness. |
| 76 | `app/routes/locale-boundary.test.ts` | Unit test | Locale boundary/auth observation/optional authorization behavior tests. |
| 77 | `app/routes/locale-boundary.tsx` | Client/UI | Localized root boundary/provider layout, auth observation and persistent Consultant shell context. |
| 78 | `app/routes/not-found.test.ts` | Unit test | Localized route shape/catch-all HTTP 404 regression tests. |
| 79 | `app/routes/search-related.ts` | Shared server module | Progressive hybrid Search resource with session/account/authorization/currentness gates. |
| 80 | `app/routes/search.tsx` | Client/UI | Canonical Search loader/UI with lexical baseline and signed-in hybrid admission metadata. |
| 81 | `app/routes/section.tsx` | Client/UI | Section route loader/action/UI plus bounded current Consultant tag context. |
| 82 | `app/styles.css` | Client/UI | Global styling including Consultant launcher/panel/responsive/focus/RTL presentation. |
| 83 | `db/forum-help-similarity-terms.ts` | Database/schema | Canonical bounded Help lexical term normalization shared by native and retrieval evidence. |
| 84 | `db/forum-output-snapshot.ts` | Database/schema | Snapshot-coherent final forum output boundary: account/auth/restrictions/repository. |
| 85 | `db/forum-repository.ts` | Database/schema | Canonical PostgreSQL Forum reader/writer domain repository and search/public state. |
| 86 | `db/forum-retrieval-document.test.ts` | Unit test | Retrieval document/query/vector eligibility, safety and lexical fallback unit tests. |
| 87 | `db/forum-retrieval-document.ts` | Database/schema | Bounded retrieval document/query construction, sensitive-text admission and vector normalization. |
| 88 | `db/forum-retrieval-index.ts` | Database/schema | Derived pgvector index claims/drain/generation/CAS/cleanup and semantic lookup. |
| 89 | `db/forum-retrieval-ranking.test.ts` | Unit test | Hybrid lexical/semantic fusion, exact-token and Help ranking regression tests. |
| 90 | `db/forum-retrieval-ranking.ts` | Database/schema | Deterministic hybrid RRF ranking, lexical reasons, semantic threshold and tie-breaks. |
| 91 | `db/forum-retrieval-source.ts` | Database/schema | Bounded canonical current public retrieval-source projection and structure/tag reads. |
| 92 | `db/forum-retrieval.ts` | Database/schema | Shared lexical+semantic retrieval orchestration/hydration/ranking service. |
| 93 | `db/hyperdrive-consultant-admission.ts` | Database/schema | Hyperdrive active-account/session freshness admission for Consultant. |
| 94 | `db/hyperdrive-forum.ts` | Database/schema | Hyperdrive Forum reader/retrieval/writer factories and availability classification. |
| 95 | `db/schema.ts` | Database/schema | Drizzle schema including retrieval index and Workers-AI budget/attempt tables. |
| 96 | `db/user-measure-admin-forum.ts` | Database/schema | Canonical AP-10 forum administrative restriction resolution/wrapping. |
| 97 | `db/user-measure-read.ts` | Database/schema | Administrative-measure reader used for current measure/appeal state. |
| 98 | `db/web-runtime-wiring.test.ts` | Unit test | Static Stage-6 web PostgreSQL factory/wiring guards. |
| 99 | `db/workers-ai-admission.ts` | Database/schema | Transactional shared Workers-AI account budget, occurrence, concurrency and replay store. |
| 100 | `drizzle/0079_forum_retrieval_index.sql` | Migration/generated schema | Forward pgvector retrieval-index migration, invalidation triggers/indexes and function ACL. |
| 101 | `drizzle/0080_workers_ai_admission.sql` | Migration/generated schema | Forward Workers-AI budget/attempt admission tables and indexes. |
| 102 | `drizzle/meta/0079_snapshot.json` | Migration/generated schema | Drizzle generated schema snapshot after retrieval migration (77 tables). |
| 103 | `drizzle/meta/0080_snapshot.json` | Migration/generated schema | Drizzle generated schema snapshot after admission migration (79 tables). |
| 104 | `drizzle/meta/_journal.json` | Migration/generated schema | Drizzle migration journal including entries through 0080 (81 entries). |
| 105 | `tests/browser/sa05/check.py` | Browser/connected fixture | SA05 real Chromium/Worker/Better-Auth/PG/local-R2 Owner-deactivation acceptance harness. |
| 106 | `tests/browser/user-ai-u2/check.py` | Browser/connected fixture | U2 real Chromium/built Worker/native auth/PG Consultant UI lifecycle acceptance. |
| 107 | `tests/browser/user-ai-u2/native_browser.py` | Browser/connected fixture | Native headed Chromium/X11 window-manager harness for real focus transitions. |
| 108 | `tests/browser/user-ai-u2/native_isolation.py` | Browser/connected fixture | Native browser app-origin/service-worker isolation guards. |
| 109 | `tests/browser/user-ai-u2/pg.mjs` | Browser/connected fixture | Disposable PostgreSQL fixture/inspection RPC for connected U2 Consultant acceptance. |
| 110 | `tests/browser/user-ai-u4/check.py` | Browser/connected fixture | U4 connected local Worker/PG retrieval regression harness with synthetic vectors. |
| 111 | `tests/browser/user-ai-u4/fixture.ts` | Browser/connected fixture | Test-only deterministic 256-dimension document/query vector fixtures. |
| 112 | `tests/browser/user-ai-u4/pg.mjs` | Browser/connected fixture | Disposable PostgreSQL fixture/inspection process for U4 retrieval acceptance. |
| 113 | `tests/browser/user-ai-u4/worker-entry.ts` | Browser/connected fixture | Test-only Worker entrypoint injecting U4 query fixture into production application factory. |
| 114 | `tests/browser/user-ai-u5/check.py` | Browser/connected fixture | U5 production-composition Worker+PG17+BetterAuth acceptance with inference only mocked. |
| 115 | `tests/browser/user-ai-u5/mock.ts` | Browser/connected fixture | Disposable synthetic inference binding while preserving real auth/repository/admission seams. |
| 116 | `tests/browser/user-ai-u5/pg.mjs` | Browser/connected fixture | U5 PG fixture/inspection process for real repository/index/admission state. |
| 117 | `tests/browser/user-ai-u5/policy.ts` | Browser/connected fixture | Test-only positive User-AI accounting policy, keys and deterministic answer/vector values. |
| 118 | `tests/browser/user-ai-u5/worker-entry.ts` | Browser/connected fixture | U5 test Worker entry using default production composition plus synthetic inference/config. |
| 119 | `tests/browser/user-ai-u6/check.py` | Browser/connected fixture | Whole-feature U6 local quality/locale/downgrade acceptance harness. |
| 120 | `tests/browser/user-ai-u6/corpus.json` | Browser/connected fixture | Versioned synthetic multilingual U6 retrieval/quality corpus and cases. |
| 121 | `tests/browser/user-ai-u6/fixture.ts` | Browser/connected fixture | Controlled semantic/inference fixture independent of corpus expected-answer keys. |
| 122 | `tests/browser/user-ai-u6/pg.mjs` | Browser/connected fixture | U6 disposable PG seeding/inspection process for corpus and authority state. |
| 123 | `tests/browser/user-ai-u6/worker-entry.ts` | Browser/connected fixture | Disposable U6 Worker using default production composition and controlled binding. |
| 124 | `tests/database/account-state.test.ts` | Database test | PG17 active/missing/deactivated account-state and Consultant admission tests. |
| 125 | `tests/database/forum-retrieval-index.test.ts` | Database test | Full transactional retrieval-index lifecycle/concurrency/invalidation/ACL PG tests. |
| 126 | `tests/database/forum-retrieval-source.test.ts` | Database test | Canonical current retrieval-source, structure/tag and placement PG tests. |
| 127 | `tests/database/global-setup.ts` | Database test | Database-test global setup: public pgvector reset and migrations before parallel files. |
| 128 | `tests/database/migrations.test.ts` | Database test | Large PostgreSQL migration/invariant/idempotence integration suite. |
| 129 | `tests/database/owner-authorization.test.ts` | Database test | PG authorization/Owner and Consultant disclosure grants/overrides tests. |
| 130 | `tests/database/sa07-data-monitoring.test.ts` | Database test | SA07 data-monitoring PostgreSQL source/compatibility/coverage tests. |
| 131 | `tests/database/user-ai-u6-account.test.ts` | Database test | Shared account translation reserve/approval/task-attempt admission tests. |
| 132 | `tests/database/workers-ai-admission.test.ts` | Database test | Workers-AI budget/concurrency/dedupe/replay/reset transactional PG tests. |
| 133 | `tests/database/workers-ai-midnight.test.ts` | Database test | UTC rollover carry/headroom/admission PostgreSQL tests. |
| 134 | `tsconfig.cloudflare.json` | Config | Cloudflare/app TypeScript project includes and Workers/browser compiler environment. |
| 135 | `tsconfig.node.json` | Config | Node/database/tests TypeScript project includes and compiler environment. |
| 136 | `vitest.database.config.ts` | Config | Vitest PostgreSQL suite include/global-setup/serial configuration. |
| 137 | `workers/app.ts` | Worker/runtime | Production Worker application composition wiring auth/forum/retrieval/User-AI dependencies. |
| 138 | `workers/private-failure-response.ts` | Worker/runtime | Protects private Consultant/search-related and other framework failure responses from caching/leakage. |
| 139 | `workers/user-ai.ts` | Worker/runtime | Production request-scoped User-AI provider/admission/final egress-fence factory. |
