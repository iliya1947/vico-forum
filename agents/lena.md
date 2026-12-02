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

Next: M-06 terminal size rejection (include other oversized read results at the same persistence boundary, shared actual byte limits, lower/upper aggregate boundary regressions and same-ID replay/status), then M-07 full 57-read positive connected coverage, then final cumulative author self-check. Revisit all added fixtures and scope regressions before one stable head is handed to Mira. No partial handoff.
