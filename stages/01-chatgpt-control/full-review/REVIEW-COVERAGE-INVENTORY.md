# #399 — инвентарь исходного diff для повторного ревью

База сравнения `c49897181388b4a78f8e8248dc6508551df576c4`, [исходный #399](https://github.com/iliya1947/vico-forum/commit/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f). GitHub вернул все 128 файлов без отметки усечения. Списки сгруппированы механически по пути; это **инвентарь**, а не проверка. «Открыт» означает, что свежий маршрут и обратные потребители ещё не зачтены. Прежние находки и тесты не закрывают строки автоматически. [Сверка находок](REVIEW-RECONCILIATION.md).

Для закрытия строки: указать контракт, проверенный маршрут до публичного исхода, непосредственных потребителей и ограничение доказательства. Сквозные маршруты могут закрывать несколько файлов с одной проверяемой ссылкой; ни один файл не закрывается лишь по имени.

## Приложение и маршруты — 8

- [ ] `app/admin/access.server.ts` (modified)
- [ ] `app/admin/overview.server.ts` (added)
- [ ] `app/auth/auth.server.ts` (modified)
- [ ] `app/auth/request-context.ts` (modified)
- [ ] `app/auth/session-write-guard.ts` (modified)
- [ ] `app/forum/actions.server.ts` (modified)
- [ ] `app/routes/admin.tsx` (modified)
- [ ] `workers/app.ts` (modified)

## Управление форумом — 29

- [ ] `app/forum-control/account-command.server.ts` (added)
- [ ] `app/forum-control/admin-overview.server.ts` (added)
- [ ] `app/forum-control/budget.server.ts` (added)
- [ ] `app/forum-control/canonical-reads.server.ts` (added)
- [ ] `app/forum-control/causal-preparation.server.ts` (added)
- [ ] `app/forum-control/complaint-command.server.ts` (added)
- [ ] `app/forum-control/delegation-admission.server.ts` (added)
- [ ] `app/forum-control/delegation-store.server.ts` (added)
- [ ] `app/forum-control/forum-inspection-arguments.server.ts` (added)
- [ ] `app/forum-control/github-transport.server.ts` (added)
- [ ] `app/forum-control/inspection-tool-contract.ts` (added)
- [ ] `app/forum-control/move-command.server.ts` (added)
- [ ] `app/forum-control/oauth-provider.server.ts` (added)
- [ ] `app/forum-control/overview-ingress.server.ts` (added)
- [ ] `app/forum-control/overview-tool-contract.ts` (added)
- [ ] `app/forum-control/pin-command.server.ts` (added)
- [ ] `app/forum-control/preflight.server.ts` (added)
- [ ] `app/forum-control/prepared-task.server.ts` (added)
- [ ] `app/forum-control/read-cursor.server.ts` (added)
- [ ] `app/forum-control/read-projections.ts` (added)
- [ ] `app/forum-control/read-result-limits.ts` (added)
- [ ] `app/forum-control/read-tool-contract.ts` (added)
- [ ] `app/forum-control/recovery.server.ts` (added)
- [ ] `app/forum-control/request-store.server.ts` (added)
- [ ] `app/forum-control/structure-command.server.ts` (added)
- [ ] `app/forum-control/task-progress.server.ts` (added)
- [ ] `app/forum-control/task-tool-contract.ts` (added)
- [ ] `app/forum-control/transport-wire.server.ts` (added)
- [ ] `app/forum-control/write-tool-contract.ts` (added)

## База и миграции — 47

- [ ] `db/account-command.ts` (added)
- [ ] `db/admin-history.ts` (modified)
- [ ] `db/authorization-repository.ts` (modified)
- [ ] `db/authorization-service.ts` (modified)
- [ ] `db/command-transaction.ts` (added)
- [ ] `db/complaint-command.ts` (added)
- [ ] `db/complaints-domain.ts` (modified)
- [ ] `db/complaints-repository.ts` (modified)
- [ ] `db/complaints-service.ts` (modified)
- [ ] `db/forum-history.ts` (modified)
- [ ] `db/forum-notifications.ts` (modified)
- [ ] `db/forum-repository.ts` (modified)
- [ ] `db/forum-service.ts` (modified)
- [ ] `db/forum-structure-reader.ts` (modified)
- [ ] `db/forum-structure.ts` (modified)
- [ ] `db/hyperdrive-account-command.ts` (added)
- [ ] `db/hyperdrive-admin-history.ts` (modified)
- [ ] `db/hyperdrive-authorization.ts` (modified)
- [ ] `db/hyperdrive-complaint-command.ts` (added)
- [ ] `db/hyperdrive-forum-structure-reader.ts` (modified)
- [ ] `db/hyperdrive-forum.ts` (modified)
- [ ] `db/hyperdrive-owner-profile.ts` (modified)
- [ ] `db/hyperdrive-private-visibility-queue.ts` (modified)
- [ ] `db/hyperdrive-user-measures.ts` (modified)
- [ ] `db/owner-account-lifecycle.ts` (modified)
- [ ] `db/owner-user-history.ts` (modified)
- [ ] `db/read-page.ts` (added)
- [ ] `db/registration-settings.ts` (modified)
- [ ] `db/schema.ts` (modified)
- [ ] `db/topic-move.ts` (modified)
- [ ] `db/user-measure-read.ts` (modified)
- [ ] `db/user-measures.ts` (modified)
- [ ] `drizzle/0079_forum_control_oauth.sql` (added)
- [ ] `drizzle/0080_forum_control_request.sql` (added)
- [ ] `drizzle/0081_forum_control_stage_c.sql` (added)
- [ ] `drizzle/0082_forum_control_stage_d.sql` (added)
- [ ] `drizzle/0083_forum_control_stage_e.sql` (added)
- [ ] `drizzle/0084_forum_control_solution_version.sql` (added)
- [ ] `drizzle/0085_forum_control_reserve_budget.sql` (added)
- [ ] `drizzle/meta/0079_snapshot.json` (added)
- [ ] `drizzle/meta/0080_snapshot.json` (added)
- [ ] `drizzle/meta/0081_snapshot.json` (added)
- [ ] `drizzle/meta/0082_snapshot.json` (added)
- [ ] `drizzle/meta/0083_snapshot.json` (added)
- [ ] `drizzle/meta/0084_snapshot.json` (added)
- [ ] `drizzle/meta/0085_snapshot.json` (added)
- [ ] `drizzle/meta/_journal.json` (modified)

## Локальные проверки — 35

- [ ] `app/forum-control/delegation-admission.test.ts` (added)
- [ ] `app/forum-control/github-transport.test.ts` (added)
- [ ] `app/forum-control/inspection-tool-contract.test.ts` (added)
- [ ] `app/forum-control/stage-c-contract.test.ts` (added)
- [ ] `app/forum-control/stage-e-contract.test.ts` (added)
- [ ] `app/forum-control/stage-g-contract.test.ts` (added)
- [ ] `app/forum-control/stage-h-contract.test.ts` (added)
- [ ] `app/forum-control/stage-i-contract.test.ts` (added)
- [ ] `app/forum-control/write-tool-contract.test.ts` (added)
- [ ] `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` (added)
- [ ] `tests/browser/forum-control/check.py` (added)
- [ ] `tests/browser/forum-control/config.ts` (added)
- [ ] `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` (added)
- [ ] `tests/browser/forum-control/reset-introspection-budget.ts` (added)
- [ ] `tests/browser/forum-control/seed.ts` (added)
- [ ] `tests/browser/forum-control/worker-entry.ts` (added)
- [ ] `tests/database/forum-admin-history.test.ts` (modified)
- [ ] `tests/database/forum-control-oauth.test.ts` (added)
- [ ] `tests/database/forum-control-stage-g-parity.test.ts` (added)
- [ ] `tests/database/forum-control-stage-g.test.ts` (added)
- [ ] `tests/database/forum-control-stage-h.test.ts` (added)
- [ ] `tests/database/forum-control-stage-i.test.ts` (added)
- [ ] `tests/database/forum-help-attention.test.ts` (modified)
- [ ] `tests/database/forum-post-history-lifecycle.test.ts` (modified)
- [ ] `tests/database/forum-structure-foundation.test.ts` (modified)
- [ ] `tests/database/migrations.test.ts` (modified)
- [ ] `tests/database/sa02-owner-history.test.ts` (modified)
- [ ] `tests/database/sa07-data-monitoring.test.ts` (modified)
- [ ] `tests/database/user-measure-reader.test.ts` (modified)
- [ ] `tests/fixtures/forum-control-mcp.test.ts` (added)
- [ ] `tests/fixtures/forum-control-mcp.ts` (added)
- [ ] `tests/fixtures/forum-control-oauth.ts` (added)
- [ ] `tests/fixtures/forum-control-project-instructions.md` (added)
- [ ] `tests/fixtures/forum-control-wait.test.ts` (added)
- [ ] `tests/fixtures/forum-control-wait.ts` (added)

## Сборка и исходные границы — 9

- [ ] `.github/production-schema-manifest.json` (modified)
- [ ] `.github/scripts/runtime-privileges.mjs` (modified)
- [ ] `.github/scripts/verify-runtime-privilege-probes.mjs` (modified)
- [ ] `.github/workflows/forum-control-browser.yml` (added)
- [ ] `.github/workflows/forum-control-recovery.yml` (added)
- [ ] `package.json` (modified)
- [ ] `pnpm-lock.yaml` (modified)
- [ ] `tsconfig.cloudflare.json` (modified)
- [ ] `tsconfig.node.json` (modified)

## Отдельный инвентарь кандидата `76413c2`

Это не тот же набор, что исходный #399: относительно общего предка кандидат затрагивает **151 файл**. Все 128 исходных путей остались в его diff; добавились 23 пути, а 30 ранее внесённых путей изменены нашими правками. Для кандидата все 53 позиции открыты отдельно: даже доказанное состояние исходного файла не переносится на его изменившийся текст. Остальные 98 исходных строк могут переноситься только с проверкой идентичности и стыков. Текущий main отличается от общего предка двумя документами, не пересекающимися с этими 151 путём; это факт снимка, не итоговое доказательство совместимости.

### 23 дополнительных пути кандидата

- [ ] `.github/scripts/runtime-migration-evidence.mjs`
- [ ] `.github/scripts/runtime-migration-evidence.test.mjs`
- [ ] `.github/scripts/verify-runtime-migration-evidence.mjs`
- [ ] `app/complaints/queue-directions.ts`
- [ ] `app/complaints/queue-presentation.server.ts`
- [ ] `app/forum-control/c03-revision-text.test.ts`
- [ ] `app/forum-control/c04-read-parity.test.ts`
- [ ] `app/forum-control/c08-preview-contract.test.ts`
- [ ] `app/forum-control/c15-recovery-deadline.test.ts`
- [ ] `app/forum-control/oauth-form.server.ts`
- [ ] `app/forum-control/oauth-form.test.ts`
- [ ] `app/forum-control/read-projections-admin-history.test.ts`
- [ ] `app/forum-control/read-tool-contract.test.ts`
- [ ] `app/forum-control/receipt-expiry.test.ts`
- [ ] `app/forum-control/task-progress-status.test.ts`
- [ ] `app/forum-control/task-progress-status.ts`
- [ ] `app/forum-control/task-tool-contract.test.ts`
- [ ] `app/forum-control/transport-telemetry.server.ts`
- [ ] `app/forum-control/transport-telemetry.test.ts`
- [ ] `db/private-visibility-queue.ts`
- [ ] `docs/database/FORUM_CONTROL_RETENTION.md`
- [ ] `tests/database/sa04-forum-solution-lifecycle.test.ts`
- [ ] `tests/database/sa07-integration-monitoring.test.ts`

### 30 изменённых исходных путей

- [ ] `app/auth/auth.server.ts`
- [ ] `app/forum-control/account-command.server.ts`
- [ ] `app/forum-control/canonical-reads.server.ts`
- [ ] `app/forum-control/complaint-command.server.ts`
- [ ] `app/forum-control/github-transport.server.ts`
- [ ] `app/forum-control/github-transport.test.ts`
- [ ] `app/forum-control/inspection-tool-contract.test.ts`
- [ ] `app/forum-control/inspection-tool-contract.ts`
- [ ] `app/forum-control/overview-ingress.server.ts`
- [ ] `app/forum-control/pin-command.server.ts`
- [ ] `app/forum-control/preflight.server.ts`
- [ ] `app/forum-control/read-projections.ts`
- [ ] `app/forum-control/read-tool-contract.ts`
- [ ] `app/forum-control/request-store.server.ts`
- [ ] `app/forum-control/stage-c-contract.test.ts`
- [ ] `app/forum-control/stage-e-contract.test.ts`
- [ ] `app/forum-control/stage-i-contract.test.ts`
- [ ] `app/forum-control/task-tool-contract.ts`
- [ ] `app/forum-control/write-tool-contract.test.ts`
- [ ] `app/forum-control/write-tool-contract.ts`
- [ ] `db/forum-repository.ts`
- [ ] `db/hyperdrive-forum.ts`
- [ ] `db/hyperdrive-private-visibility-queue.ts`
- [ ] `tests/browser/forum-control/check.py`
- [ ] `tests/browser/forum-control/worker-entry.ts`
- [ ] `tests/database/forum-admin-history.test.ts`
- [ ] `tests/database/forum-post-history-lifecycle.test.ts`
- [ ] `tests/fixtures/forum-control-wait.test.ts`
- [ ] `tests/fixtures/forum-control-wait.ts`
- [ ] `tsconfig.node.json`
