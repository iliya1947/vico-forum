Этот файл хранит персональную рабочую память Лены по задаче ChatGPT-control.

# Лена — текущее назначение

**Final correction #399: aggregate M-01–M-07.**

Исходный отклонённый exact head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`.

Рабочий документ: [stages/FINAL-CORRECTION.md](../stages/FINAL-CORRECTION.md).

Требуемый результат:
1. исправить все M-01–M-07 одним correction cycle в существующем PR #399;
2. не делать partial handoff после отдельного finding;
3. выполнить полный author self-check correction diff и blast radius всего cumulative #399;
4. исправить обнаруженные same-class current-scope defects до handoff;
5. не запускать и не анализировать coordinator CI/acceptance;
6. передать Мире один новый stable exact #399 head с кратким source map и фактически выполненными author checks.

После handoff coordinator review принадлежит Мире. Stage 6 не активировать.

## WIP — 2026-12-03, contracts and independent bulk

Candidate #399 head `1f8850b3cd1a875914729ccc4e37004dae36a2f7`, unchanged base `c49897181388b4a78f8e8248dc6508551df576c4`. This is an intermediate correction commit, NOT handoff.

- M-01: taskStatusDescriptor.outputSchema root type object, unchanged both anyOf variants; all-tool root schema regression in stage-c-contract.test.ts and both real MCP scope tool-list checks in browser/check.py. Official MCP 2025-11-25 schema consulted; actual list validation/runtime not executed.
- M-03: forumStructureReadDependency distinguishes Move structure reads from structure writes in shared taskDependenciesConflict, preflight and execution selector. Distinct topics independent; same-topic and read/write still conflict. Native Move structure/location CAS and ordered execution unchanged. stage-e-contract.test.ts covers individually valid manifests and rejects same-topic/mixed write manifests both orders; connected regression covers two successful independent moves, first-target stale with second committing, and both stale after actual category rename. Source checked all three dependency consumers and native CAS/receipt paths; no old-key assertions in existing database/fixture consumers. Runtime not executed.
- Exact compare against rejected head: 7 modified paths; no schema/dependency/native writer/external activation changes. No CI/acceptance run or analyzed by Lena. Full author self-check remains pending.

## WIP — protected read correction

Current intermediate #399 head `19db959cd23762d6181ac6cc8bfe1e31a5fd8165` (17 changed paths vs rejected head; unchanged base). M-01/M-03 unchanged from previous WIP.

- M-02: shared ordinary request/status result path revalidates every canonical resource reader by default (including list_users, attention, Move context, roles/settings, measure lists, category/section, security, Admin/Owner History); compares full projected result, coverage/source and scoped cursor, excluding snapshot clocks only. The explicit 14 observation/placeholder readers retain the observed-time aggregate snapshot semantics, not mutable individual resource projections; live bearer/grant checks remain. Reviewed all canonical reader mappings and relevant native projection sources, including identity neutralization, hidden Help signals, immutable History and aggregate monitoring DTO boundaries. Preparation/artifact semantics not changed. Browser regressions use existing real native hide/restore and web account deactivation, assert both same-ID ordinary request replay and status reject stale payloads, unchanged receipts still identical.
- M-04: reserve exact addressable structure before budgeted descriptive text; preserve identities/locales/paths/counters/grants; bound actual UTF-8 JSON (including metadata and signed cursor) to existing 65536 byte result boundary, no silent array-member truncation in paginated readers. Oversized native topic page retries at 15/7/3/1 from same cursor, then fail closed if a single item cannot fit. Other impossible projections fail with explicit conflict without advancing a cursor. Existing non-paginated measure-detail historical timeline retains explicit bounded partial excerpt (200). Connected regression seeds 17 real posts, three 9000-character Unicode bodies; asserts partial first 15, exact IDs/revisions/locales and complete traversal. Unit regressions cover multibyte/structural bounds, surrogate-safe prefix, metadata preservation and freshness.
- M-05: native authorization repository read-only repeatable-read keyset by is_system desc + unique immutable slug, limit 26 for 25 roles, grants only for selected IDs; through AuthorizationService/Hyperdrive adapter and existing protected permission, signed grant/tool/filter-bound cursor. No full management state/user catalog read for role listing. Fixture adds 201 distinct roles and alternating canonical grants, traverses all pages; existing Stage G roles sort before fixtures. Source checked schema, SQL cursor order, role grant FK/catalog, snapshot scope, native topic keyset, request replay and seed/admission paths.
- No runtime/compiler/CI/acceptance results established or inspected by Lena. Full cumulative author audit is still pending; this is not a handoff. No schema changes, new dependency, new write capability or Stage 6 activation.

## WIP — M-06 terminal size rejection

Current intermediate #399 head `914be7e56b889a785c850582681a51c7492ed163` (same base; 5 files changed since `19db959cd23762d6181ac6cc8bfe1e31a5fd8165`). M-01–M-05 unchanged except shared byte-limit import.

- M-06: shared read-result-limits.ts defines unchanged 65536/262144 UTF-8 serialized JSON ceilings. completeOverview now records known over-limit result/artifact as terminal conflict (artifact-too-large or result-too-large) through its existing locked completion update, clears result/artifact/id/expiry together, publishes only the opaque matching receipt, leaves ordinary expiry and unexpected DB/ACK uncertainty semantics untouched. No new retry, mutation or transport capability.
- Native PostgreSQL regression in tests/database/forum-control-stage-i.test.ts: real canonical pin inspections, 40 independent target groups, exact aggregate manifest sizes 262143/262144/262145 derived from a native inspection and checked against the actual generated artifact. Validates every selector, terminal finished_at, same-ID register/claim/completion and rival status/receipt, absence of executable rejected artifact, no new command rows/pins/History/domain count change, and normal stale-on-expiry rather than outcome-unknown. Separate storage regression checks actual multibyte result sizes 65535/65536/65537.
- Source checked claim → preflight → completeOverview → publishReceipt → readPublished → shared request/status response path, storage locks and artifact gate; general expiry and unexpected failure unchanged. No compiler/runtime/CI/acceptance was executed or analyzed by Lena. Boundary regression execution remains unverified.

## WIP — M-07 connected positive coverage

Current intermediate #399 head `d78a7b80d481e814d9a83a319249f8ed52272ab6` (unchanged base). M-07 changes only three test files: tests/browser/forum-control/check.py, seed.ts and app/forum-control/stage-c-contract.test.ts.

- Extracted the exact 57 readToolNames from read-tool-contract.ts; prior connected positive calls 22, missing 35. On current candidate the 45 named reader calls plus 12 monitor helper calls cover all 57, no missing names. The connected guard accumulates actual read-ok receipts and compares against the live read-only catalog minus planning/status and exact registered write inspections (preserves inspect_hidden_*). The unit guard binds that catalog classification to the exact native registry. Existing semantic assertions for 22 readers remain.
- Added discovery/structure/visible revisions/hidden topic/post/hidden revisions/hidden attachment/security positive assertions, using real seeded records, native visibility command, valid editor context and exact closed projections. Added complaint context/resolved list/history and appeal context/evidence assertions at native resolved/pending lifecycle points, role grants and measure target/pending-appeal checks while those records exist.
- All 12 implemented monitoring areas assert characteristic native monitor keys/fields; infrastructure asserts honest placeholder/partial; combined overview checks all area keys and source status; scoped Owner History and Event log assert matching actual category-created facts. Monitoring uses an isolated read-only native OAuth grant and existing disposable token/introspection bucket boundaries. No new runtime/deployed capability, no new dependency, no production changes for M-07.
- Checked actual canonical mappings, native DTO fields and fixture seed/admission paths for the added scenarios; fixed context revisionId assertion and canonical editor context. Static coverage count is established, actual execution/compiler/CI/acceptance not verified or launched by Lena. Browser workflow 15-minute job limit unchanged; expanded runtime not measured.

## WIP — author source audit, correction diff

Exact candidate remains `d78a7b80d481e814d9a83a319249f8ed52272ab6`; base unchanged. Reviewed the 20 correction paths and their direct consumers, native reader/writer adapters, stored request/result gates and fixture scenarios. Rechecked current AGENTS, PROJECT and PROJECT_STATE; Stage 6 remains paused. PLAN §8 requires real connected coverage.

Confirmed remaining regression gaps before a source-clean handoff:
1. M-01: the root schema correction is present, and the two real tools/list scope checks manually test the emitted shape. They do not validate ListToolsResult against the official MCP 2025-11-25 JSON Schema. Retrieved the upstream schema via GitHub, blob `c722dd45ba83610bec2b3f576a7658d5d6dc1553`; ListToolsResult transitively uses Tool, ToolAnnotations, ToolExecution and Icon. Add an exact upstream-schema-based acceptance check for both real scope responses, without a production dependency.
2. M-04: current 17-post regression exercises descriptive text exhaustion and ordinary native cursor traversal; the unit case exercises a tiny structural budget. Neither exercises the actual native smaller-page retry (15 → 7 → 3 → 1) on structural overflow. Add a valid native fixture producing structural overflow with preserved addressable IDs and verify complete traversal without duplicate/omitted posts. This is an evidence gap, not a demonstrated production failure.

M-02: shared ordinary/status release path compares fresh resource projection, coverage/source/cursor and ignores only observation clocks; monitoring observations retain explicit snapshot semantics. Checked list_users identity and Attention hide/restore transitions against actual native readers. M-03: preparation/manifest/selector dependency pairing, orderedCommands, native baseline and bulk scenarios checked; M-05: bounded keyset/grants SQL, service/adapter permissions, fixture role IDs/grants and full traversal checked. M-06: terminal-size completion, artifact nulling, claim/replay/status/expiry and native-preparation boundary regression checked at source level. M-07: registry count and positive scenario paths checked, including monitoring source fields, protected revisions/attachments and complaint/measure lifecycle. No further confirmed defect in these reviewed paths so far. This is NOT a cumulative feature PASS.

## WIP — M-01/M-04 regression completion

Intermediate exact head `74cdc008daa0e85750741c48e1aa390af93c4ee0`, base unchanged. Corrected both evidence gaps; five test/acceptance-only paths changed since d78a7b8. No production implementation change.
- M-01: browser harness uses pinned test-only jsonschema 4.26.0 and Draft202012Validator against local upstream MCP 2025-11-25 ListToolsResult schema (Git blob c722dd45ba83610bec2b3f576a7658d5d6dc1553). Verified equality of all five transitive upstream definitions (ListToolsResult, Tool, ToolAnnotations, ToolExecution, Icon) and no external references. Retained upstream license and provenance. Both actual scope catalogs go through the same full schema validation before scope-specific assertions, preserving project-specific output-schema presence and closed catalog checks.
- M-04: native fixture creates 17 posts with parent relations, revisions and attachments; valid 1200-character post/attachment IDs and 1209-character revision IDs. The first 15 contain 70935 bytes of mandatory IDs alone, greater than 65536; source-derived minimal JSON for the first 7 and remaining 10 posts is 33810 and 50018 bytes, respectively. Native row types, indexes, parent validation, attachment FK and cursor/input bounds checked. Connected scenario expects 7 then 10 posts through signed native cursor, verifies each exact ID/parent/revision/locale/body/attachment and actual serialized result size, no skipped/duplicate items. Existing text-exhaustion scenario retained. Fixture uses existing disposable attachment metadata seeding pattern; no storage/network activation.
- No project tests/CI/connected acceptance launched or analyzed. Runtime execution and compiler results are not established. Exact head and change list rechecked.

## WIP — cumulative audit, additional M-04 same-class correction

Current exact #399 head `bf50d5671333fb426eb66a9732527a890c6717f8`, unchanged base. Source scan found a concrete mixed Attention pagination defect: the canonical web mixed group selects 50 *topics* and then loads every matching pending signal. There is no cross-user cap on the pending signal count per topic; the native writer enforces only one matching pending submission per actor/kind/target. The corrected projection rejects arrays >200, hence valid mixed queues could return terminal projection-too-large without traversable pages. This is current read scope, not future capacity work.

Correction: retain the web default topic-group pagination unchanged. Reuse the same native mixed-topic eligibility query as a SQL subquery in the existing signal reader, with ordinary bounded 50+1 rows and native offset/order. The MCP adapter selects the new signal-page mode, the existing signed cursor continues to bind grant/tool/filter. Drizzle 0.45.2 inArray overload accepts SQLWrapper; checked exact upstream source. No new registry entry or permission, no new DB schema, no domain writer change. Connected fixture creates 8 Help topics and 208 genuine pending signals from existing 26 users; verifies all topic/marker pairs, unique signal IDs, characteristic fields, bounded pages and hasMore/nextCursor consistency. Checked prior browser Attention scenarios use earlier fixture signals/target-specific assertions, and web default remains unchanged. Runtime/CI/acceptance not run or analyzed.

Cumulative source audit also rechecked actual closed descriptors, wire parser, grant/session/token binding and locks, current read/result admission, shared immutable manifest/dependency validation, ordered bulk failure handling, single claim, recovery reservation/replay/scope/expiry, GitHub opaque envelopes/HMAC/App identity, OIDC verification, durable budget and production-disabled Worker ingress; exact Stage-6 boundary unchanged. Verified jsonschema 4.26.0 published on PyPI. No new confirmed defect in these reviewed paths.

Remaining: finish the final cumulative native writer/receipt and affected regression consistency scan on the new exact head, then one handoff only after no open findings. No partial handoff; runtime and compiler remain unverified by Lena.
