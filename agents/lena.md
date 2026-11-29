# Лена — ChatGPT-control Stage D

Implementation PR #407, exact head `4b997a3c5a74a5c316673a9a0c02ce34b91308a1`, base accepted Stage C `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`.

**Реализация и авторская проверка исходников завершены. Передано Мире для coordinator checkpoint.** Не означает runtime PASS; Stage E не начинать до её PASS.

## Результат и source evidence

1. `db/forum-repository.ts`, `db/forum-history.ts`, `db/hyperdrive-forum.ts`, `preflight.server.ts`: shared Pin/Unpin writer, сохранены web service/route, permissions/measure admission, zero History on no-op. Topic NKU lock сериализует native transitions; один canonical snapshot (titleRevisionId, sectionId, locationVersion, visibilityVersion, isPinned, latest immutable pin/unpin History position) обеспечивает stale/ABA rejection. History id возвращается без дополнительного SQL.
2. `pin-command.server.ts`, `request-store.server.ts`: только immutable single step 0/0, exact tool/args/target, canonical manifest digest повторно проверяется и совпадает с digest при registration. Server taskId = stable commandId единственного шага. Новый transport UUID — digest-bound alias той же записи, не исполняемая доставка. Request/alias conflict и retention сохраняются.
3. `completePin`: native AuthLifecycleTransaction + Drizzle на одном Client; topic → AccountState/AP-10 → session/grant/resource/request locks → canonical effectivePermission → exact snapshot → effect/History → receipt+finished/progress. No additional domain locks after History. Known rollback фиксируется отдельно; uncertain control outcome не выдаётся за rollback. started_at не сбрасывается. Expired unfinished attempt может закрыться под теми же locks/attempt, без эффекта. Receipt retention 30 дней после delivery window, старые read payloads не продлеваются.
4. `overview-ingress.server.ts`, connected local MCP fixture/Worker: actual token scope, existing verified private GitHub envelope/claim, publication outside DB transaction. Только Pin/Unpin exposed as connected writes; standalone Stage A synthetic behavior сохранён. Status/reconciliation never dispatches. read_task_status сохраняет подготовку undispatched task и показывает single-step progress для записанной команды; минимальная finished receipt доступна после same exact Owner/integration rebind, без old read/artifact/dispatch. D4 corrections: explicit prepared-task-unavailable denial; loss of admission after registration and loss of initial response preserve correlation and return outcome-unknown without protected projection.
5. Migration 0082: only nullable command_id (unique) and replay_of UUIDs. Snapshot, journal, schema, manifest aligned; unrelated snapshot/manifest content unchanged by structural comparison. Existing table ACL sufficient; explicit OAuth fixture migration list updated; other changed Stage A–C full migration fixtures enumerate files. No production activation.
6. DB coverage in forum-admin-history.test.ts: web/shared pin parity, ABA, stale, hidden, denial, manifest substitution, duplicate/alias, actual History id, no-op, unpin, real trigger failures History/receipt, both lost COMMIT outcomes, expired closure and late claimant exclusion. Browser fixture uses real native OAuth, local GitHub API/HMAC, canonical topic seed, actual write scope at ingress, forged args/unsupported operation rejection, request and receipt ACK loss, replay and read_task_status, native topic/History readback, no-op/stale, opaque envelope. Stage C read/preflight assertions retained. Pagination fixture respects GitHub 50-item page limit.

## Проверка и ограничения

D4 сверила весь diff (19 файлов) с принятым Stage C, актуальный AGENTS/PLAN/TASK и source contracts: closed schemas, binding/lock/transaction paths, retention, stale/no-op, web parity, read/transport separation, connected local acceptance and schema metadata. Исправлены найденные transport/result-boundary дефекты. На уровне исходников не осталось установленного blocker текущего Stage D.

**Информация не проверена:** фактический runtime, TypeScript compilation, PostgreSQL execution и Chromium acceptance. CI/tests/acceptance не запускались и их результаты не анализировались Леной. Мира запускает применимые CI и connected acceptance на указанном exact head, проверяет весь Stage D против принятого Stage C, возвращает подтверждённые current-stage findings Лене. Stage E+ и production Stage 6 не активировать.


## Coordinator HOLD — correction cycle

Мира проверила #407 exact head `4b997a3c5a74a5c316673a9a0c02ce34b91308a1`: **HOLD**. Полный finding/evidence — `../stages/D/REVIEW.md`.

1. **D-F01:** основной CI `46224249562` — checks FAIL на Lint: `tests/database/forum-admin-history.test.ts:406`, `no-useless-assignment` для начальной инициализации `claims`. Database job PASS. Исправить без изменения semantics concurrent-claim test и без ослабления lint/assertions.
2. **D-F02:** Forum-control acceptance `46224251766` FAIL; диагностический rerun того же exact head также FAIL. Первый запуск остановился до `stage-d-start`; rerun прошёл Stage C, дошёл до Stage D, подтвердил lost request ACK + lost receipt ACK paths и один finished non-read outcome, но не дошёл до финального `stage-d-canonical-pin-unpin-durable-receipts`. Fail point между запусками различается; точная причина текущей безопасной диагностикой не установлена.
3. По D-F02 сначала локализовать причинную цепочку bounded диагностикой disposable local fixture без bearer/code/cookies/private payload/IDs/Worker secrets. Сравнить с принятым Stage C transport path. Только после подтверждения причины исправлять соответствующий код/harness. Один случайный PASS без объяснения двух failures не считать достаточным.
4. Сохранить HMAC/GitHub identity, lost-request-ACK/lost-receipt-ACK, replay/outcome-unknown, immutable task и production-off boundaries.
5. После одного correction cycle выполнить полный source-level self-check и передать Мире новый stable exact head #407. CI/acceptance не запускать и не анализировать. Stage E не начинать.


## Передача correction

По прямой команде владельца correction Stage D после coordinator HOLD передан Лёве. Лена больше не является исполнителем текущего correction cycle и не меняет #407 без нового назначения.
