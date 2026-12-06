# P13 exact source census: changed evidence and unchanged adjacent consumers
Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Parsed pinned Git blob source; tests not executed. Totals below are syntactic markers, **not** runnable case counts or adequacy evidence. Dynamic tables, fixtures, pytest helpers, expectation wrappers and line-split calls can be uncounted. Specific asserted properties and exclusions are adjudicated in the P13 source evidence tables.

| Changed source (all 35) | Family | EOF line count | Test/assertion markers | Sample assertion lines |
|---|---|---:|---|---|
| `app/forum-control/delegation-admission.test.ts` | unit | 59 | 3 / 6 | 29,30,31,43… |
| `app/forum-control/github-transport.test.ts` | unit | 285 | 6 / 49 | 4,65,66,67… |
| `app/forum-control/inspection-tool-contract.test.ts` | unit | 54 | 3 / 24 | 7,9,10,12… |
| `app/forum-control/stage-c-contract.test.ts` | unit | 885 | 21 / 140 | 36,37,43,45… |
| `app/forum-control/stage-e-contract.test.ts` | unit | 502 | 21 / 128 | 39,40,41,44… |
| `app/forum-control/stage-g-contract.test.ts` | unit | 42 | 3 / 14 | 14,16,17,18… |
| `app/forum-control/stage-h-contract.test.ts` | unit | 84 | 6 / 27 | 24,27,28,30… |
| `app/forum-control/stage-i-contract.test.ts` | unit | 120 | 6 / 24 | 36,37,39,40… |
| `app/forum-control/write-tool-contract.test.ts` | unit | 86 | 2 / 37 | 17,18,20,22… |
| `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` | Browser | 216 | 0 / 0 | — |
| `tests/browser/forum-control/check.py` | Browser | 2788 | 0 / 757 | 28,69,137,155… |
| `tests/browser/forum-control/config.ts` | Browser | 14 | 0 / 0 | — |
| `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` | Browser | 207 | 0 / 0 | — |
| `tests/browser/forum-control/reset-introspection-budget.ts` | Browser | 52 | 0 / 0 | — |
| `tests/browser/forum-control/seed.ts` | Browser | 257 | 0 / 0 | — |
| `tests/browser/forum-control/worker-entry.ts` | Browser | 264 | 0 / 0 | — |
| `tests/database/forum-admin-history.test.ts` | DB | 2087 | 58 / 694 | 82,84,85,87… |
| `tests/database/forum-control-oauth.test.ts` | DB | 413 | 8 / 100 | 93,124,137,138… |
| `tests/database/forum-control-stage-g-parity.test.ts` | DB | 338 | 1 / 35 | 187,188,194,196… |
| `tests/database/forum-control-stage-g.test.ts` | DB | 877 | 25 / 225 | 104,126,139,140… |
| `tests/database/forum-control-stage-h.test.ts` | DB | 346 | 11 / 66 | 74,82,145,147… |
| `tests/database/forum-control-stage-i.test.ts` | DB | 290 | 9 / 81 | 54,55,81,82… |
| `tests/database/forum-help-attention.test.ts` | DB | 352 | 9 / 52 | 90,91,92,97… |
| `tests/database/forum-post-history-lifecycle.test.ts` | DB | 199 | 4 / 39 | 78,79,119,120… |
| `tests/database/forum-structure-foundation.test.ts` | DB | 167 | 6 / 27 | 39,44,50,84… |
| `tests/database/migrations.test.ts` | DB | 3902 | 40 / 362 | 77,78,89,90… |
| `tests/database/sa02-owner-history.test.ts` | DB | 319 | 8 / 72 | 104,105,116,117… |
| `tests/database/sa07-data-monitoring.test.ts` | DB | 172 | 13 / 40 | 48,49,51,54… |
| `tests/database/user-measure-reader.test.ts` | DB | 302 | 8 / 77 | 69,70,72,73… |
| `tests/fixtures/forum-control-mcp.test.ts` | Fixture | 202 | 4 / 53 | 31,32,34,36… |
| `tests/fixtures/forum-control-mcp.ts` | Fixture | 171 | 0 / 0 | — |
| `tests/fixtures/forum-control-oauth.ts` | Fixture | 54 | 0 / 0 | — |
| `tests/fixtures/forum-control-project-instructions.md` | Fixture | 17 | 0 / 0 | — |
| `tests/fixtures/forum-control-wait.test.ts` | Fixture | 202 | 10 / 55 | 40,42,44,45… |
| `tests/fixtures/forum-control-wait.ts` | Fixture | 112 | 0 / 0 | — |

## Unchanged: lexical vs resolved changed-symbol candidate index

204 unchanged test/fixture paths have direct lexical imports of changed modules, 127 include resolved candidate changed exported bindings. All names are listed in three appendices. A resolved binding can be an import/type/fixture setup or old wrapper reference; it is not proof the changed behavior is asserted. Non-import native/browser/config paths are in P2 NON-IMPORT-EDGES and P14. Material test assessment uses primary actual assertions, not this syntactic indicator alone.
