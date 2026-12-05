Этот файл — обязательный coverage ledger новой полной проверки PR #399. Все строки стартуют как UNREVIEWED и закрываются только свежим review по FULL-WHOLE-PR-REVIEW-PLAN.md.

# Full whole-PR review #399 — 128-path ledger

## Правила

1. Exact head: `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`.
2. Ни одна строка не наследует старый PASS/CLEAN/review evidence.
3. `Fresh file` становится `READ` только после полного чтения/исчерпывающей структурной проверки текущего файла.
4. `Chains/deps` становится `CLOSED` только после проверки всех назначенных semantic chains и material reverse consumers/dependencies.
5. Итоговый `CLOSED` допустим только при одновременно `Fresh file=READ` и `Chains/deps=CLOSED`.
6. Старые findings/review reports не используются до Phase 14.

## Ledger

| ID | Changed path | Type | Fresh file | Chains/deps | Evidence / notes | Final |
|---:|---|---|---|---|---|---|
| 001 | `.github/production-schema-manifest.json` | schema manifest | UNREVIEWED | UNMAPPED | — | OPEN |
| 002 | `.github/scripts/runtime-privileges.mjs` | runtime script | UNREVIEWED | UNMAPPED | — | OPEN |
| 003 | `.github/scripts/verify-runtime-privilege-probes.mjs` | runtime script | UNREVIEWED | UNMAPPED | — | OPEN |
| 004 | `.github/workflows/forum-control-browser.yml` | workflow | UNREVIEWED | UNMAPPED | — | OPEN |
| 005 | `.github/workflows/forum-control-recovery.yml` | workflow | UNREVIEWED | UNMAPPED | — | OPEN |
| 006 | `app/admin/access.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 007 | `app/admin/overview.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 008 | `app/auth/auth.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 009 | `app/auth/request-context.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 010 | `app/auth/session-write-guard.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 011 | `app/forum-control/account-command.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 012 | `app/forum-control/admin-overview.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 013 | `app/forum-control/budget.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 014 | `app/forum-control/canonical-reads.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 015 | `app/forum-control/causal-preparation.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 016 | `app/forum-control/complaint-command.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 017 | `app/forum-control/delegation-admission.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 018 | `app/forum-control/delegation-admission.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 019 | `app/forum-control/delegation-store.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 020 | `app/forum-control/forum-inspection-arguments.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 021 | `app/forum-control/github-transport.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 022 | `app/forum-control/github-transport.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 023 | `app/forum-control/inspection-tool-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 024 | `app/forum-control/inspection-tool-contract.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 025 | `app/forum-control/move-command.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 026 | `app/forum-control/oauth-provider.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 027 | `app/forum-control/overview-ingress.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 028 | `app/forum-control/overview-tool-contract.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 029 | `app/forum-control/pin-command.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 030 | `app/forum-control/preflight.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 031 | `app/forum-control/prepared-task.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 032 | `app/forum-control/read-cursor.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 033 | `app/forum-control/read-projections.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 034 | `app/forum-control/read-result-limits.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 035 | `app/forum-control/read-tool-contract.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 036 | `app/forum-control/recovery.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 037 | `app/forum-control/request-store.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 038 | `app/forum-control/stage-c-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 039 | `app/forum-control/stage-e-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 040 | `app/forum-control/stage-g-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 041 | `app/forum-control/stage-h-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 042 | `app/forum-control/stage-i-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 043 | `app/forum-control/structure-command.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 044 | `app/forum-control/task-progress.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 045 | `app/forum-control/task-tool-contract.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 046 | `app/forum-control/transport-wire.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 047 | `app/forum-control/write-tool-contract.test.ts` | unit/contract test | UNREVIEWED | UNMAPPED | — | OPEN |
| 048 | `app/forum-control/write-tool-contract.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 049 | `app/forum/actions.server.ts` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 050 | `app/routes/admin.tsx` | application source | UNREVIEWED | UNMAPPED | — | OPEN |
| 051 | `db/account-command.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 052 | `db/admin-history.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 053 | `db/authorization-repository.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 054 | `db/authorization-service.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 055 | `db/command-transaction.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 056 | `db/complaint-command.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 057 | `db/complaints-domain.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 058 | `db/complaints-repository.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 059 | `db/complaints-service.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 060 | `db/forum-history.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 061 | `db/forum-notifications.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 062 | `db/forum-repository.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 063 | `db/forum-service.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 064 | `db/forum-structure-reader.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 065 | `db/forum-structure.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 066 | `db/hyperdrive-account-command.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 067 | `db/hyperdrive-admin-history.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 068 | `db/hyperdrive-authorization.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 069 | `db/hyperdrive-complaint-command.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 070 | `db/hyperdrive-forum-structure-reader.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 071 | `db/hyperdrive-forum.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 072 | `db/hyperdrive-owner-profile.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 073 | `db/hyperdrive-private-visibility-queue.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 074 | `db/hyperdrive-user-measures.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 075 | `db/owner-account-lifecycle.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 076 | `db/owner-user-history.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 077 | `db/read-page.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 078 | `db/registration-settings.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 079 | `db/schema.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 080 | `db/topic-move.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 081 | `db/user-measure-read.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 082 | `db/user-measures.ts` | database/domain source | UNREVIEWED | UNMAPPED | — | OPEN |
| 083 | `drizzle/0079_forum_control_oauth.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 084 | `drizzle/0080_forum_control_request.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 085 | `drizzle/0081_forum_control_stage_c.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 086 | `drizzle/0082_forum_control_stage_d.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 087 | `drizzle/0083_forum_control_stage_e.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 088 | `drizzle/0084_forum_control_solution_version.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 089 | `drizzle/0085_forum_control_reserve_budget.sql` | migration | UNREVIEWED | UNMAPPED | — | OPEN |
| 090 | `drizzle/meta/0079_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 091 | `drizzle/meta/0080_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 092 | `drizzle/meta/0081_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 093 | `drizzle/meta/0082_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 094 | `drizzle/meta/0083_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 095 | `drizzle/meta/0084_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 096 | `drizzle/meta/0085_snapshot.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 097 | `drizzle/meta/_journal.json` | generated migration metadata | UNREVIEWED | UNMAPPED | — | OPEN |
| 098 | `package.json` | dependency | UNREVIEWED | UNMAPPED | — | OPEN |
| 099 | `pnpm-lock.yaml` | dependency | UNREVIEWED | UNMAPPED | — | OPEN |
| 100 | `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 101 | `tests/browser/forum-control/check.py` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 102 | `tests/browser/forum-control/config.ts` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 103 | `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 104 | `tests/browser/forum-control/reset-introspection-budget.ts` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 105 | `tests/browser/forum-control/seed.ts` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 106 | `tests/browser/forum-control/worker-entry.ts` | browser/connected test | UNREVIEWED | UNMAPPED | — | OPEN |
| 107 | `tests/database/forum-admin-history.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 108 | `tests/database/forum-control-oauth.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 109 | `tests/database/forum-control-stage-g-parity.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 110 | `tests/database/forum-control-stage-g.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 111 | `tests/database/forum-control-stage-h.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 112 | `tests/database/forum-control-stage-i.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 113 | `tests/database/forum-help-attention.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 114 | `tests/database/forum-post-history-lifecycle.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 115 | `tests/database/forum-structure-foundation.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 116 | `tests/database/migrations.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 117 | `tests/database/sa02-owner-history.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 118 | `tests/database/sa07-data-monitoring.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 119 | `tests/database/user-measure-reader.test.ts` | database test | UNREVIEWED | UNMAPPED | — | OPEN |
| 120 | `tests/fixtures/forum-control-mcp.test.ts` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 121 | `tests/fixtures/forum-control-mcp.ts` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 122 | `tests/fixtures/forum-control-oauth.ts` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 123 | `tests/fixtures/forum-control-project-instructions.md` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 124 | `tests/fixtures/forum-control-wait.test.ts` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 125 | `tests/fixtures/forum-control-wait.ts` | fixture | UNREVIEWED | UNMAPPED | — | OPEN |
| 126 | `tsconfig.cloudflare.json` | TypeScript config | UNREVIEWED | UNMAPPED | — | OPEN |
| 127 | `tsconfig.node.json` | TypeScript config | UNREVIEWED | UNMAPPED | — | OPEN |
| 128 | `workers/app.ts` | Worker runtime | UNREVIEWED | UNMAPPED | — | OPEN |

## Счётчики

1. Changed paths: **128**.
2. Fresh file READ: **0/128**.
3. Final CLOSED: **0/128**.
4. Unreviewed/open: **128/128**.
5. Material reverse dependencies: будут добавляться отдельным dependency ledger по мере Phase 1–2; начальное отсутствие строк не означает отсутствие dependencies.
