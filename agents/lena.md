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

Next: M-02/M-04/M-05 together (protected-read freshness, addressability/byte bounds, roles pagination), then M-06 terminal size rejection, then M-07 full 57-read positive connected coverage and final cumulative author self-check. All 7 findings remain in aggregate cycle until one final stable head. No partial handoff.
