Этот файл хранит конечный coverage-ledger нового полного review #399; прежние review-results не являются доказательством.

# #399 full review ledger

Baseline при создании: head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; observed main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Статус до P0: **REVIEW NOT STARTED / HOLD**.

## 1. Phase ledger

| Phase | Status | Evidence |
| --- | --- | --- |
| P0 Baseline/inventory | OPEN | — |
| P1 Requirements/SOT | OPEN | — |
| P2 Dependency topology | OPEN | — |
| P3 Tool/protocol registry | OPEN | — |
| P4 Reads | OPEN | — |
| P5 Inspection/preparation | OPEN | — |
| P6 Canonical writes | OPEN | — |
| P7 Task/replay/receipts | OPEN | — |
| P8 Auth/OAuth/delegation | OPEN | — |
| P9 GitHub transport/recovery | OPEN | — |
| P10 Schema/migrations/transactions | OPEN | — |
| P11 Security/privacy | OPEN | — |
| P12 Bounds/budgets | OPEN | — |
| P13 Tests/fixtures | OPEN | — |
| P14 Workflows/runtime matrix | OPEN | — |
| P15 Whole-feature seams + 128/128 closure | OPEN | — |
| P16 Aggregate qualification | OPEN | — |
| P17 Correction verification | OPEN | — |
| P18 Independent + CI + acceptance | OPEN | — |

## 2. Requirement ledger

P1 обязан извлечь полный конечный набор требований из актуальных source-of-truth. До P1 ни одна строка не считается проверенной.

Начальные верхнеуровневые acceptance-группы из утверждённого product scope:

| ID | Requirement group | Status |
| --- | --- | --- |
| AC-01 | Все утверждённые read groups через ограниченный canonical interface | OPEN |
| AC-02 | Все write operations используют canonical server operations и сохраняют semantics | OPEN |
| AC-03 | Explain → explicit confirm → dispatch на integration acceptance | OPEN |
| AC-04 | Untrusted forum/GitHub content не создаёт mutation authority | OPEN |
| AC-05 | Replay/duplicate/stale/unknown не создают повторный effect | OPEN |
| AC-06 | Честные committed/denied/conflict/unavailable/unknown results | OPEN |
| AC-07 | Existing History/event semantics сохраняются, второго audit backend нет | OPEN |
| AC-08 | Unsupported operations не получают generic escape hatch | OPEN |
| AC-09 | $0 additional cost / no Work-Codex ordinary operation | OPEN |
| AC-10 | Repository/local acceptance покрывает command/auth/replay/stale/unknown/untrusted boundary | OPEN |
| AC-11 | Stage-6 live activation отделена и требует отдельного разрешения | OPEN |
| AC-12 | Compound stop-on-first-failure + honest partial result | OPEN |
| AC-13 | Fixed-set bulk: independent failure isolation + per-target result | OPEN |
| AC-14 | Request-only v1; no background monitoring; reusable read boundary | OPEN |

P1 добавляет все детальные technical/domain requirements отдельными строками. AC-01–14 не заменяют детальный ledger.

## 3. Functional-chain ledger

P2 создаёт конечные строки для каждого фактического chain. До P2: **OPEN / inventory not built**.

## 4. Reverse-consumer ledger

P2 создаёт конечный inventory material reverse consumers, включая unchanged files. До P2: **OPEN / inventory not built**.

## 5. Runtime-gate ledger

P14 создаёт конечный inventory applicable CI/browser/connected gates. До P14: **OPEN / not runnable**.

## 6. Changed-path ledger — 128/128 OPEN

Закрытие строки требует: EOF read + requirement role + dependencies/reverse consumers + related tests/fixtures + current-main impact + no remaining source question.

| # | Path | Class | EOF | Req map | Deps/reverse | Tests/fixtures | Main drift | Status |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `.github/production-schema-manifest.json` | GitHub/CI | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 2 | `.github/scripts/runtime-privileges.mjs` | GitHub/CI | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 3 | `.github/scripts/verify-runtime-privilege-probes.mjs` | GitHub/CI | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 4 | `.github/workflows/forum-control-browser.yml` | GitHub/CI | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 5 | `.github/workflows/forum-control-recovery.yml` | GitHub/CI | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 6 | `app/admin/access.server.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 7 | `app/admin/overview.server.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 8 | `app/auth/auth.server.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 9 | `app/auth/request-context.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 10 | `app/auth/session-write-guard.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 11 | `app/forum-control/account-command.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 12 | `app/forum-control/admin-overview.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 13 | `app/forum-control/budget.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 14 | `app/forum-control/canonical-reads.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 15 | `app/forum-control/causal-preparation.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 16 | `app/forum-control/complaint-command.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 17 | `app/forum-control/delegation-admission.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 18 | `app/forum-control/delegation-admission.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 19 | `app/forum-control/delegation-store.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 20 | `app/forum-control/forum-inspection-arguments.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 21 | `app/forum-control/github-transport.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 22 | `app/forum-control/github-transport.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 23 | `app/forum-control/inspection-tool-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 24 | `app/forum-control/inspection-tool-contract.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 25 | `app/forum-control/move-command.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 26 | `app/forum-control/oauth-provider.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 27 | `app/forum-control/overview-ingress.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 28 | `app/forum-control/overview-tool-contract.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 29 | `app/forum-control/pin-command.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 30 | `app/forum-control/preflight.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 31 | `app/forum-control/prepared-task.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 32 | `app/forum-control/read-cursor.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 33 | `app/forum-control/read-projections.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 34 | `app/forum-control/read-result-limits.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 35 | `app/forum-control/read-tool-contract.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 36 | `app/forum-control/recovery.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 37 | `app/forum-control/request-store.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 38 | `app/forum-control/stage-c-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 39 | `app/forum-control/stage-e-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 40 | `app/forum-control/stage-g-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 41 | `app/forum-control/stage-h-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 42 | `app/forum-control/stage-i-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 43 | `app/forum-control/structure-command.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 44 | `app/forum-control/task-progress.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 45 | `app/forum-control/task-tool-contract.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 46 | `app/forum-control/transport-wire.server.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 47 | `app/forum-control/write-tool-contract.test.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 48 | `app/forum-control/write-tool-contract.ts` | forum-control | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 49 | `app/forum/actions.server.ts` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 50 | `app/routes/admin.tsx` | app dependency | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 51 | `db/account-command.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 52 | `db/admin-history.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 53 | `db/authorization-repository.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 54 | `db/authorization-service.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 55 | `db/command-transaction.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 56 | `db/complaint-command.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 57 | `db/complaints-domain.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 58 | `db/complaints-repository.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 59 | `db/complaints-service.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 60 | `db/forum-history.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 61 | `db/forum-notifications.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 62 | `db/forum-repository.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 63 | `db/forum-service.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 64 | `db/forum-structure-reader.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 65 | `db/forum-structure.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 66 | `db/hyperdrive-account-command.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 67 | `db/hyperdrive-admin-history.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 68 | `db/hyperdrive-authorization.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 69 | `db/hyperdrive-complaint-command.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 70 | `db/hyperdrive-forum-structure-reader.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 71 | `db/hyperdrive-forum.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 72 | `db/hyperdrive-owner-profile.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 73 | `db/hyperdrive-private-visibility-queue.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 74 | `db/hyperdrive-user-measures.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 75 | `db/owner-account-lifecycle.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 76 | `db/owner-user-history.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 77 | `db/read-page.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 78 | `db/registration-settings.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 79 | `db/schema.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 80 | `db/topic-move.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 81 | `db/user-measure-read.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 82 | `db/user-measures.ts` | DB/domain | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 83 | `drizzle/0079_forum_control_oauth.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 84 | `drizzle/0080_forum_control_request.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 85 | `drizzle/0081_forum_control_stage_c.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 86 | `drizzle/0082_forum_control_stage_d.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 87 | `drizzle/0083_forum_control_stage_e.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 88 | `drizzle/0084_forum_control_solution_version.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 89 | `drizzle/0085_forum_control_reserve_budget.sql` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 90 | `drizzle/meta/0079_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 91 | `drizzle/meta/0080_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 92 | `drizzle/meta/0081_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 93 | `drizzle/meta/0082_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 94 | `drizzle/meta/0083_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 95 | `drizzle/meta/0084_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 96 | `drizzle/meta/0085_snapshot.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 97 | `drizzle/meta/_journal.json` | migration/meta | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 98 | `package.json` | build/config | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 99 | `pnpm-lock.yaml` | build/config | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 100 | `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 101 | `tests/browser/forum-control/check.py` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 102 | `tests/browser/forum-control/config.ts` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 103 | `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 104 | `tests/browser/forum-control/reset-introspection-budget.ts` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 105 | `tests/browser/forum-control/seed.ts` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 106 | `tests/browser/forum-control/worker-entry.ts` | browser | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 107 | `tests/database/forum-admin-history.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 108 | `tests/database/forum-control-oauth.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 109 | `tests/database/forum-control-stage-g-parity.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 110 | `tests/database/forum-control-stage-g.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 111 | `tests/database/forum-control-stage-h.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 112 | `tests/database/forum-control-stage-i.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 113 | `tests/database/forum-help-attention.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 114 | `tests/database/forum-post-history-lifecycle.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 115 | `tests/database/forum-structure-foundation.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 116 | `tests/database/migrations.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 117 | `tests/database/sa02-owner-history.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 118 | `tests/database/sa07-data-monitoring.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 119 | `tests/database/user-measure-reader.test.ts` | DB test | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 120 | `tests/fixtures/forum-control-mcp.test.ts` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 121 | `tests/fixtures/forum-control-mcp.ts` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 122 | `tests/fixtures/forum-control-oauth.ts` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 123 | `tests/fixtures/forum-control-project-instructions.md` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 124 | `tests/fixtures/forum-control-wait.test.ts` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 125 | `tests/fixtures/forum-control-wait.ts` | fixture | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 126 | `tsconfig.cloudflare.json` | build/config | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 127 | `tsconfig.node.json` | build/config | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |
| 128 | `workers/app.ts` | Worker | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN |

## 7. Findings

Пусто. До P16 сюда попадают только observations текущего нового прохода с доказательствами; старые findings не импортируются.

## 8. Closure rule

Whole-source review нельзя назвать завершённым, пока:

- changed paths ≠ 128/128 CLOSED;
- requirement ledger не CLOSED;
- functional-chain ledger не CLOSED;
- material reverse-consumer ledger не CLOSED;
- P0–P16 не CLOSED.

CI/acceptance не могут закрыть эти source-ledgers.
