Этот файл хранит единую карту исходного diff, требований, сквозных маршрутов и незакрытого охвата.
# COVERAGE — исходный #399, чистый проход

Исходный `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; [общий предок и исходный diff](https://github.com/iliya1947/vico-forum/compare/c49897181388b4a78f8e8248dc6508551df576c4...da234a1461f83128f7df6f14dc0f0fc5fe7ba72f). Получены **128 путей** без признака усечения: **91** источник/конфигурация в текущем объёме и **37** путей тестовой/приёмочной области, отложенных по указанию Ильи. Содержимое отложенных путей не открывалось. Это механический инвентарь, не доказательство охвата или выполнения. `Открыто` означает, что путь ещё не принят на основании свежих доказательств. Lane assignment не закрывает ни одного файла.

## Карта требований G0

Основа: предмет #399, указания владельца и закреплённые канонические материалы [PROJECT](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/PROJECT.md), [ROADMAP](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/ROADMAP.md), [Authorization](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/auth/AUTHORIZATION.md), [Admin Panel](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md), [Super-admin](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/SUPER_ADMIN.md), [Complaints](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/moderation/COMPLAINTS.md), [Migrations](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/database/MIGRATIONS.md), [Hyperdrive](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/database/HYPERDRIVE.md). Это стартовые родительские требования и области назначения; полный реестр операций, дочерних критериев, сквозных веток и обратных потребителей ещё собирается. Не принимать эту таблицу за утверждение о полном нормативном перечне.

| ID | Обязательство | Области |
| --- | --- | --- |
| R01 | Сохранить нативную авторизацию и обычное поведение форума; серверная идентичность и делегирование, вход по умолчанию выключен. | A, N, TPT |
| R02 | Закрытый пооперационный набор команд и нативных чтений: вход, объём, форма результата и пагинация. | R, M |
| R03 | Канонические права, ожидания и эффект нативных административных сценариев; веб-паритет и неизменённые потребители. | A, N, C, R |
| R04 | Объяснимая подготовка и единый неизменный single/compound/bulk от инспекции до исполнения. | M, TPT, A, N, C |
| R05 | Фактический результат, история, уведомления и точный адресат; отсутствие второго эффекта при повторном наблюдении. | TPT, A, N, C |
| R06 | Время, лимиты, доступ к артефактам, ресурсы и предсказуемый отказ. | TPT, M, R, P |
| R07 | Соответствие схемы, миграций, исходной конфигурации и производственных потребителей; внешнее включение отдельно. | P, A, TPT |
| R08 | Тесты и runtime-доказательства отдельно; прежнее не засчитывается. | T |

## Назначения и исходный инвентарь

### A · Обычная авторизация, аккаунты и состав Worker — fresh_admission (22)

- [ ] A01 `app/admin/access.server.ts` (modified).
- [ ] A02 `app/auth/auth.server.ts` (modified).
- [ ] A03 `app/auth/request-context.ts` (modified).
- [ ] A04 `app/auth/session-write-guard.ts` (modified).
- [ ] A05 `app/forum-control/account-command.server.ts` (added).
- [ ] A06 `app/forum-control/delegation-admission.server.ts` (added).
- [ ] A07 `app/forum-control/delegation-store.server.ts` (added).
- [ ] A08 `app/forum-control/oauth-provider.server.ts` (added).
- [ ] A09 `app/routes/admin.tsx` (modified).
- [ ] A10 `db/account-command.ts` (added).
- [ ] A11 `db/authorization-repository.ts` (modified).
- [ ] A12 `db/authorization-service.ts` (modified).
- [ ] A13 `db/hyperdrive-account-command.ts` (added).
- [ ] A14 `db/hyperdrive-authorization.ts` (modified).
- [ ] A15 `db/hyperdrive-owner-profile.ts` (modified).
- [ ] A16 `db/hyperdrive-user-measures.ts` (modified).
- [ ] A17 `db/owner-account-lifecycle.ts` (modified).
- [ ] A18 `db/owner-user-history.ts` (modified).
- [ ] A19 `db/registration-settings.ts` (modified).
- [ ] A20 `db/user-measure-read.ts` (modified).
- [ ] A21 `db/user-measures.ts` (modified).
- [ ] A22 `workers/app.ts` (modified).

### R · Чтения, реестр и проекции — fresh_reads (9)

- [ ] R01 `app/admin/overview.server.ts` (added).
- [ ] R02 `app/forum-control/admin-overview.server.ts` (added).
- [ ] R03 `app/forum-control/canonical-reads.server.ts` (added).
- [ ] R04 `app/forum-control/overview-tool-contract.ts` (added).
- [ ] R05 `app/forum-control/read-cursor.server.ts` (added).
- [ ] R06 `app/forum-control/read-projections.ts` (added).
- [ ] R07 `app/forum-control/read-result-limits.ts` (added).
- [ ] R08 `app/forum-control/read-tool-contract.ts` (added).
- [ ] R09 `db/read-page.ts` (added).

### M · Инспекции, подготовка и публичный протокол — fresh_prepare (5)

- [ ] M01 `app/forum-control/inspection-tool-contract.ts` (added).
- [ ] M02 `app/forum-control/preflight.server.ts` (added).
- [ ] M03 `app/forum-control/prepared-task.server.ts` (added).
- [ ] M04 `app/forum-control/task-tool-contract.ts` (added).
- [ ] M05 `app/forum-control/write-tool-contract.ts` (added).

### TPT · Хранение, доставка и состояния — fresh_lifecycle (8)

- [ ] TPT01 `app/forum-control/budget.server.ts` (added).
- [ ] TPT02 `app/forum-control/github-transport.server.ts` (added).
- [ ] TPT03 `app/forum-control/overview-ingress.server.ts` (added).
- [ ] TPT04 `app/forum-control/recovery.server.ts` (added).
- [ ] TPT05 `app/forum-control/request-store.server.ts` (added).
- [ ] TPT06 `app/forum-control/task-progress.server.ts` (added).
- [ ] TPT07 `app/forum-control/transport-wire.server.ts` (added).
- [ ] TPT08 `db/command-transaction.ts` (added).

### N · Нативные операции форума/Help/структуры — fresh_forum (17)

- [ ] N01 `app/forum-control/causal-preparation.server.ts` (added).
- [ ] N02 `app/forum-control/forum-inspection-arguments.server.ts` (added).
- [ ] N03 `app/forum-control/move-command.server.ts` (added).
- [ ] N04 `app/forum-control/pin-command.server.ts` (added).
- [ ] N05 `app/forum-control/structure-command.server.ts` (added).
- [ ] N06 `app/forum/actions.server.ts` (modified).
- [ ] N07 `db/admin-history.ts` (modified).
- [ ] N08 `db/forum-history.ts` (modified).
- [ ] N09 `db/forum-repository.ts` (modified).
- [ ] N10 `db/forum-service.ts` (modified).
- [ ] N11 `db/forum-structure-reader.ts` (modified).
- [ ] N12 `db/forum-structure.ts` (modified).
- [ ] N13 `db/hyperdrive-admin-history.ts` (modified).
- [ ] N14 `db/hyperdrive-forum-structure-reader.ts` (modified).
- [ ] N15 `db/hyperdrive-forum.ts` (modified).
- [ ] N16 `db/hyperdrive-private-visibility-queue.ts` (modified).
- [ ] N17 `db/topic-move.ts` (modified).

### C · Complaints и уведомления — fresh_complaints (7)

- [ ] C01 `app/forum-control/complaint-command.server.ts` (added).
- [ ] C02 `db/complaint-command.ts` (added).
- [ ] C03 `db/complaints-domain.ts` (modified).
- [ ] C04 `db/complaints-repository.ts` (modified).
- [ ] C05 `db/complaints-service.ts` (modified).
- [ ] C06 `db/forum-notifications.ts` (modified).
- [ ] C07 `db/hyperdrive-complaint-command.ts` (added).

### P · Схема, миграции и сборка — fresh_release (23)

- [ ] P01 `.github/production-schema-manifest.json` (modified).
- [ ] P02 `.github/scripts/runtime-privileges.mjs` (modified).
- [ ] P03 `.github/scripts/verify-runtime-privilege-probes.mjs` (modified).
- [ ] P04 `db/schema.ts` (modified).
- [ ] P05 `drizzle/0079_forum_control_oauth.sql` (added).
- [ ] P06 `drizzle/0080_forum_control_request.sql` (added).
- [ ] P07 `drizzle/0081_forum_control_stage_c.sql` (added).
- [ ] P08 `drizzle/0082_forum_control_stage_d.sql` (added).
- [ ] P09 `drizzle/0083_forum_control_stage_e.sql` (added).
- [ ] P10 `drizzle/0084_forum_control_solution_version.sql` (added).
- [ ] P11 `drizzle/0085_forum_control_reserve_budget.sql` (added).
- [ ] P12 `drizzle/meta/0079_snapshot.json` (added).
- [ ] P13 `drizzle/meta/0080_snapshot.json` (added).
- [ ] P14 `drizzle/meta/0081_snapshot.json` (added).
- [ ] P15 `drizzle/meta/0082_snapshot.json` (added).
- [ ] P16 `drizzle/meta/0083_snapshot.json` (added).
- [ ] P17 `drizzle/meta/0084_snapshot.json` (added).
- [ ] P18 `drizzle/meta/0085_snapshot.json` (added).
- [ ] P19 `drizzle/meta/_journal.json` (modified).
- [ ] P20 `package.json` (modified).
- [ ] P21 `pnpm-lock.yaml` (modified).
- [ ] P22 `tsconfig.cloudflare.json` (modified).
- [ ] P23 `tsconfig.node.json` (modified).

### T · Тестовая и приёмочная область — отложено по указанию владельца (37)

- Отложено T01 `.github/workflows/forum-control-browser.yml` (added).
- Отложено T02 `.github/workflows/forum-control-recovery.yml` (added).
- Отложено T03 `app/forum-control/delegation-admission.test.ts` (added).
- Отложено T04 `app/forum-control/github-transport.test.ts` (added).
- Отложено T05 `app/forum-control/inspection-tool-contract.test.ts` (added).
- Отложено T06 `app/forum-control/stage-c-contract.test.ts` (added).
- Отложено T07 `app/forum-control/stage-e-contract.test.ts` (added).
- Отложено T08 `app/forum-control/stage-g-contract.test.ts` (added).
- Отложено T09 `app/forum-control/stage-h-contract.test.ts` (added).
- Отложено T10 `app/forum-control/stage-i-contract.test.ts` (added).
- Отложено T11 `app/forum-control/write-tool-contract.test.ts` (added).
- Отложено T12 `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` (added).
- Отложено T13 `tests/browser/forum-control/check.py` (added).
- Отложено T14 `tests/browser/forum-control/config.ts` (added).
- Отложено T15 `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` (added).
- Отложено T16 `tests/browser/forum-control/reset-introspection-budget.ts` (added).
- Отложено T17 `tests/browser/forum-control/seed.ts` (added).
- Отложено T18 `tests/browser/forum-control/worker-entry.ts` (added).
- Отложено T19 `tests/database/forum-admin-history.test.ts` (modified).
- Отложено T20 `tests/database/forum-control-oauth.test.ts` (added).
- Отложено T21 `tests/database/forum-control-stage-g-parity.test.ts` (added).
- Отложено T22 `tests/database/forum-control-stage-g.test.ts` (added).
- Отложено T23 `tests/database/forum-control-stage-h.test.ts` (added).
- Отложено T24 `tests/database/forum-control-stage-i.test.ts` (added).
- Отложено T25 `tests/database/forum-help-attention.test.ts` (modified).
- Отложено T26 `tests/database/forum-post-history-lifecycle.test.ts` (modified).
- Отложено T27 `tests/database/forum-structure-foundation.test.ts` (modified).
- Отложено T28 `tests/database/migrations.test.ts` (modified).
- Отложено T29 `tests/database/sa02-owner-history.test.ts` (modified).
- Отложено T30 `tests/database/sa07-data-monitoring.test.ts` (modified).
- Отложено T31 `tests/database/user-measure-reader.test.ts` (modified).
- Отложено T32 `tests/fixtures/forum-control-mcp.test.ts` (added).
- Отложено T33 `tests/fixtures/forum-control-mcp.ts` (added).
- Отложено T34 `tests/fixtures/forum-control-oauth.ts` (added).
- Отложено T35 `tests/fixtures/forum-control-project-instructions.md` (added).
- Отложено T36 `tests/fixtures/forum-control-wait.test.ts` (added).
- Отложено T37 `tests/fixtures/forum-control-wait.ts` (added).

## Свежие доказательства по сквозным маршрутам

Начальное состояние: открыто. Эталон записи: требования и ID путей → вход → канонический источник/права → сохранение/фактический эффект → публичный результат → нетестовые потребители → точные ссылки/границы. Сводка не проставляет зачёт автоматически. После каждой отдельной линии доказательств оставлять непроверенные случаи в графе «открыто».

### Первая партия — доказанные фрагменты, пока без зачёта файлов

| Исполнитель | Сценарий и точные опоры | Граница |
| --- | --- | --- |
| fresh_admission | Штатный [Worker](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/workers/app.ts#L214-L251) с выключенным optional ingress; нативная идентичность и активность [через auth](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/auth/auth.server.ts#L744-L772), [контекст](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/auth/session-context.ts#L29-L63) и [consumer обычной авторизации](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes/authorization-admin.tsx#L21-L74). Первые записи Account: [повторная проверка подготовленного объекта](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1446-L1482) → [нативные роли/регистрация/меры](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/account-command.ts#L194-L255) → [readonly consumers](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/user-measure-read.ts#L190-L270). | Не вся область A; в том числе не зачтены каждая операция, все границы и проекции. |
| fresh_reads | Один `read_admin_overview`: [закрытая схема](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-tool-contract.ts#L5-L23) → [актуальный native доступ и модельная проекция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/admin-overview.server.ts#L11-L35) → [native counts/History](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/admin/overview.server.ts#L9-L24) → [повторная проверка перед результатом](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L254-L297); [веб-потребитель](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes/admin.tsx#L23-L30) использует тот же composer. | Только обзор админ-панели: не все инструменты, cursor или Owner overview. |
| fresh_lifecycle | На штатной сборке control path закрыт. В отдельной штатно подключаемой композиции: [регистрация и публикация ссылки](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L369-L404), [фиксированная запись и идентичность](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1144-L1220), [один claim](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1253-L1263); 202 означает документированный приём, не исполнение. | Пока лишь фрагмент пути; квитанции, прогресс, сбои, timing и потребители остаются на полосе. |
| fresh_complaints | `append_complaint_note`: [канонический input/prepare](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaint-command.ts#L40-L85) → [freeze и native допуск](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1389-L1444) → [note, версия и History](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaints-repository.ts#L263-L277) → [подтверждённая форма квитанции](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L81-L109); нативные Review и History — отдельные читающие потребители. | Один обычный путь заметки; не весь Case/Appeal и не runtime. |

Все ссылки ведут к исходному `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; ни одного test/fixture файла не открывали, никакой выдачи PASS.

### Пополнение 08:48 — предложения проверяющих, исходный SHA

| ID / область | Проверенный маршрут | Граница/новое расхождение |
| --- | --- | --- |
| A / R01,R03 | [Делегирование](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/delegation-admission.server.ts#L52-L146) и [повторная проверка перед записью](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1446-L1482); [нативные роли, настройки, меры и lifecycle](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/account-command.ts#L194-L255) с обратными потребителями: [роль и право](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/authorization-repository.ts#L174-L208), [допуск на регистрацию](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/auth/registration-admission.ts#L11-L48), [мера как условие нативной записи](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/user-measure-policy.ts#L31-L80), [публичный/Owner профиль](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L2027-L2068). | У обычного переименования тем же именем [реально меняется timestamp](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/authorization-repository.ts#L228-L238), хотя [квитанция не показывает эффект](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/account-command.server.ts#L261-L272); поведение SQL унаследовано, читающего потребителя timestamp не установили. Уточнить буквальный контракт no-op; не назвать это регрессией доступа. |
| R / R02 | Инвентарь 58 read tools в [реестре](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L44-L103) и [диспетчере](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L314-L534). Дополнительный bounded path: [Owner Overview](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L476-L491) → [нативный снимок](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/owner-overview-monitoring.ts#L65-L188) → [неизменённый веб-потребитель](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes/super-admin.tsx#L9-L16); реальные raw recent/sample не обещаются в model projection. | Integrations может иметь явное `unmeasured` для части источника при общей `complete`: [нативная квалификация](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/owner-integration-monitoring.ts#L88-L134) и [формирование coverage](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L257-L264). Не заявляет успешный замер; уточнить означает ли `complete` полноту проекции или фактов. |
| TPT / R04–R06 | [Схема уникальной команды/позиции](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0083_forum_control_stage_e.sql#L1-L7), [порядок и зависимые шаги](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L322-L355), [атомарное завершение](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1359-L1398), отдельное [наблюдение прогресса](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L188-L236) и [повторная проверка публикации](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1804-L1859). | Установлены source-условия, а не реальная доставка, полнота каждого causal reducer или внешняя активация. |
| N / R03,R05 | Штатный Move: [web binding](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/topic-move.server.ts#L41-L93) → [connected immutable preparation](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L247-L252) → [общий writer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/topic-move.ts#L90-L169) → [публичный читатель текущей секции](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L4840-L4936) и History. Прочие topology ops: [native versions/History](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-structure.ts#L126-L159), [изменение связи/позиций](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-structure.ts#L193-L324). Visibility/locale и четыре pin/closure: [writer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L710-L809), [visibility](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1255-L1311), [locale](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1091-L1199), [отдельная защита в публичной выдаче](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L5036-L5073), [сохранение запрета ответов при закрытии](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L2362-L2371). | Несколько обычных семейств, не закрыты всё Help, вся матрица состояний/прав, выборы форматов и все потребители по каждому файлу. |
| C / R03,R05 | Пять writes и 12 reads очерчены: [канонические чтения](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L442-L466); [Decision/Appeal](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaints-repository.ts#L280-L355); [участники и уведомления](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-notifications.ts#L6-L39); [protected результат](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes/complaint-result.tsx#L19-L66). | На compound weights→Automatic [публичный preview](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L67-L79) показывает старый baseline, [исполнение](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1430-L1437) применяет уже записанные веса. Не неправильное нативное изменение; остаётся вопрос явного различия прогноза и baseline. |
| M / R02,R04 | 43 операции по [закрытому реестру](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L39-L88), 43 inspection; [нормализация и подготовка](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L370-L410) → [точный digest](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/prepared-task.server.ts#L75-L113) → [атомарная фиксация](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1294-L1328). | Аргументы могут быть различны при проверке повторяющегося шага внутри плана, но эквивалентны после [нативной нормализации меры](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/user-measures.ts#L88-L96). Это расхождение между ключом подготовки и нативным смыслом, не утверждение, что разные намеренные меры нельзя создавать. Отдельно: условия режима в schema/валидаторе и норма идентичности целей продолжают проверяться. |

Полоса P теперь назначена чистому проверяющему fresh_release. Все строки остаются открытыми до покрытия остальных обязательных веток и их зависимостей; нет результатов runtime или тестов.

### Дополнение 08:49 — чистые полосы фиксируют результаты до сверки

- **M (вход подготовки):** [опубликованная schema](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L146-L169) не обещает то же множество форм, которое [принимает wire](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/transport-wire.server.ts#L119-L134): нет ряда условий режима, общей границы числа шагов и уникальности ID. Нативно-эквивалентные аргументы меры могут получить разные ключи в подготовке: [ключ](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L379-L400), [нормализация native](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/user-measures.ts#L88-L96), [эффект по конкретной команде](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/account-command.ts#L231-L237). Требуемая семантика группировки конкретной цепочки подлежит отдельной квалификации. Оба факта получены без старых материалов.
- **N (реестр нативных операций/потребители):** исполнитель прошёл 25 названий по базовой трассе, включая последние семь Help/solution: [предусловия](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L176-L245), [нативное исполнение, History](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L880-L1064), [результат signal](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1890-L1963), [публичная тема и потребители](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/views.tsx#L2714-L2728). Вход/права веба и connected по ряду ops не одинаковы по замыслу, эффект идёт к общим writers; не считать это автоматическим универсальным паритетом. Состояния, общие ошибки/возвраты и дополнительные потребители остаются в строках инвентаря.
- **R:** 58 имён сопоставлены с диспетчером и каноническими нативными читателями; корневая модельная [регистрация](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/task-tool-contract.ts#L140-L143), [защищённый native dispatch](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L314-L534) и [общий cursor/projection budget](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-projections.ts#L232-L293). Это карта каждой операции, не доказательство каждого выхода/состояния. Остаются все обратные потребители на границах, крупные payload и точная нормативная трактовка coverage.
- **C:** независимая карта пяти writes и двенадцати reads доведена до HTTP для разрешённой композиции и нативных consumer; повторно смотреть групповые сочетания, подсчёт уведомлений и поля выдачи. Отдельный вывод о старом prep baseline для weights→Automatic сохранён выше без ссылки на прошлые материалы.
- **P:** [шаблон конфигурации](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/wrangler.jsonc#L3-L5) указывает именно на штатный `workers/app.ts`; отсутствие установленного ingress на этом пути не доказывает изоляцию импорта при сборке. Независимый исполнитель проверяет SQL/журнал/snapshots/роли/пакеты отдельно; этого результата ещё нет.

Недоступные утверждения: загрузка внешней конфигурации/активация, runtime и тестовая фаза. Отдельный общий verdict не выставлен; чекбоксы не менялись.

### Независимая трасса схемы / обычного веб-запуска (P, R03/R07)

- Проверяющий fresh_release независимо связал SQL 0079–0085 с журналом/цепочкой snapshots; конечные имена таблиц/столбцов согласованы с [целевым manifest 0085](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/production-schema-manifest.json#L1-L5). Это структурная сверка, не replay, не фактические grants и не свидетельство production. Тот же [проверяющий скрипт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/scripts/verify-production-runtime-privileges.mjs#L40-L49) использует обновлённые ACL из [role contract](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/scripts/runtime-privileges.mjs#L86-L98); SQL сам не выдаёт внешним ролям подтверждённые права.
- **Существующий обычный веб-путь изменён:** [делает запись через общий нативный writer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/actions.server.ts#L580-L633) и читает/обновляет новый `solution_version` ([native](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L879-L935)), добавленный [0084](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0084_forum_control_solution_version.sql#L1-L2). Выключенный ingress не снимает эту зависимость. Проверяемая статически [старая запись release evidence](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/runtime-migration-evidence.json#L1-L11) требует лишь 0020; [проверка префикса](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/scripts/runtime-migration-evidence.mjs#L13-L40) сама не удостоверяет наличие 0084. Это пробел исходного release-контракта/предусловие schema-first, а не заявление о текущей внешней БД или о выполнении CI. Полный граф скриптов и права ещё открыты.
- Приёмочный/production rollout не запускался. Никакие test, fixture, harness или workflow файлы не открывались. В этой линии не проверены все правила пакетов/lockfile/TS, сборка или действующая конфигурация, поэтому область P не закрыта ссылками выше.

## Контрольная сверка D — только учёт путей

Сверено механически: точный diff `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` от общего предка против записей D в этом документе. **128/128 путей**, отсутствующих 0, неопознанных 0, дублирующихся ID 0, дублирующихся путей 0. **91 открыты; 37 отложены; 0 зачтены по этому контролю.** Это проверка того, что пути не выпали из списка, не проверка их содержимого или поведения. Q/O/E/V и все их доказательства ещё должны сойтись по [шлюзу полного охвата](../PLAN.md#шлюз-закрытия-ни-одна-обязательная-строка-не-может-исчезнуть); зелёного вердикта нет. Отложенные файлы не открывались.

### D — постоянные координаты блоков исходного diff

Сверена принадлежность всех **91** путей из нетестового реестра общему diff; для каждого пути координаты взяты отдельно, а суммы добавлений/удалений сверены с `--numstat` при тех же настройках diff. **926** блоков: A 124; C 23; M 5; N 138; P 619; R 9; TPT 8. 37 отложенных путей остались в общем реестре, но в координаты не разворачивались. Блок `D-P04.01` означает первый блок P04. Формат `номер:-строка,длина/+строка,длина`; нулевая длина дана для точного сопоставления с Git. Это идентификаторы для привязки доказательств, а не отметки о зачёте. Большой блок дополнительно делится на смысловые ветки и стыки.

<details>
<summary>Координаты по 91 пути (926 блоков, учёт; не PASS)</summary>

- **D-A01**: 01:-4,1/+4,1 · 02:-9,0/+10,5 · 03:-11,1/+16,1 · 04:-15,1/+20,1.
- **D-A02**: 01:-0,0/+1,6 · 02:-169,1/+175,1 · 03:-177,0/+184,1 · 04:-183,0/+191,1 · 05:-190,2/+198,2 · 06:-253,1/+261,1 · 07:-280,0/+289,1 · 08:-317,1/+326,1 · 09:-546,0/+556,1 · 10:-549,1/+559,1 · 11:-552,0/+563,2 · 12:-582,1/+594,3 · 13:-626,0/+641,10 · 14:-759,0/+784,37 · 15:-761,2/+822,32 · 16:-773,1/+864,1 · 17:-774,0/+866,3.
- **D-A03**: 01:-83,0/+84,4.
- **D-A04**: 01:-0,0/+1,6 · 02:-48,0/+55,1 · 03:-70,0/+78,52.
- **D-A05**: 01:-0,0/+1,287 · new file mode 100644.
- **D-A06**: 01:-0,0/+1,147 · new file mode 100644.
- **D-A07**: 01:-0,0/+1,213 · new file mode 100644.
- **D-A08**: 01:-0,0/+1,158 · new file mode 100644.
- **D-A09**: 01:-6,1/+5,0 · 02:-8,2/+7,1 · 03:-27,16/+25,4.
- **D-A10**: 01:-0,0/+1,256 · new file mode 100644.
- **D-A11**: 01:-0,0/+1,1 · 02:-22,0/+24,1 · 03:-39,1/+41,1 · 04:-42,0/+45,1 · 05:-53,1/+56,27 · 06:-57,1/+86,1 · 07:-126,1/+155,1 · 08:-133,1/+162,1 · 09:-179,1/+208,1 · 10:-302,1/+331,1 · 11:-308,1/+337,1 · 12:-332,2/+361,3 · 13:-356,4/+386,2 · 14:-376,0/+405,1 · 15:-378,0/+408,6 · 16:-381,1/+416,1 · 17:-383,3/+418,1 · 18:-386,0/+420,1.
- **D-A12**: 01:-2,1/+2,1 · 02:-38,0/+39,4 · 03:-45,1/+49,1 · 04:-47,1/+51,1 · 05:-91,0/+96,2.
- **D-A13**: 01:-0,0/+1,21 · new file mode 100644.
- **D-A14**: 01:-9,1/+9,1 · 02:-26,1/+26,3 · 03:-63,0/+66,1.
- **D-A15**: 01:-23,1/+23,2 · 02:-38,0/+40,1.
- **D-A16**: 01:-26,1/+26,2 · 02:-45,0/+47,1 · 03:-47,0/+50,1.
- **D-A17**: 01:-0,0/+1,1 · 02:-57,0/+59,1 · 03:-110,1/+112,2 · 04:-116,13/+119,1 · 05:-131,0/+123,1 · 06:-170,0/+163,17.
- **D-A18**: 01:-210,0/+211,4 · 02:-222,1/+226,1.
- **D-A19**: 01:-0,0/+1,1 · 02:-45,1/+46,1 · 03:-51,0/+53,8 · 04:-54,1/+63,2 · 05:-57,1/+67,1 · 06:-63,1/+73,1 · 07:-67,3/+77,1 · 08:-72,0/+81,1 · 09:-74,6/+83,1 · 10:-96,1/+99,0 · 11:-97,0/+101,8 · 12:-99,1/+110,1 · 13:-101,3/+112,1.
- **D-A20**: 01:-8,0/+9,1 · 02:-63,0/+65,12 · 03:-119,0/+133,8 · 04:-125,2/+146,2 · 05:-132,0/+154,14 · 06:-141,1/+176,1 · 07:-239,11/+274,13 · 08:-267,8/+304,5 · 09:-292,1/+326,2.
- **D-A21**: 01:-0,0/+1,1 · 02:-93,1/+94,1 · 03:-105,1/+106,1 · 04:-149,1/+150,1 · 05:-163,1/+164,2 · 06:-186,1/+188,1 · 07:-341,1/+343,1 · 08:-359,1/+361,1 · 09:-368,1/+370,1 · 10:-377,1/+379,1 · 11:-381,3/+383,2 · 12:-388,5/+389,2 · 13:-433,1/+431,1 · 14:-487,1/+485,1 · 15:-495,1/+493,1 · 16:-504,1/+502,1 · 17:-517,8/+514,0 · 18:-526,1/+516,1 · 19:-534,1/+524,1 · 20:-536,5/+526,1 · 21:-544,3/+530,10 · 22:-549,3/+542,1 · 23:-553,3/+544,1 · 24:-556,0/+546,22 · 25:-557,0/+569,2 · 26:-607,1/+620,1.
- **D-A22**: 01:-0,0/+1,1 · 02:-216,1/+217,1 · 03:-218,0/+220,6.
- **D-R01**: 01:-0,0/+1,25 · new file mode 100644.
- **D-R02**: 01:-0,0/+1,46 · new file mode 100644.
- **D-R03**: 01:-0,0/+1,599 · new file mode 100644.
- **D-R04**: 01:-0,0/+1,23 · new file mode 100644.
- **D-R05**: 01:-0,0/+1,27 · new file mode 100644.
- **D-R06**: 01:-0,0/+1,294 · new file mode 100644.
- **D-R07**: 01:-0,0/+1,3 · new file mode 100644.
- **D-R08**: 01:-0,0/+1,223 · new file mode 100644.
- **D-R09**: 01:-0,0/+1,12 · new file mode 100644.
- **D-M01**: 01:-0,0/+1,181 · new file mode 100644.
- **D-M02**: 01:-0,0/+1,414 · new file mode 100644.
- **D-M03**: 01:-0,0/+1,114 · new file mode 100644.
- **D-M04**: 01:-0,0/+1,143 · new file mode 100644.
- **D-M05**: 01:-0,0/+1,220 · new file mode 100644.
- **D-TPT01**: 01:-0,0/+1,19 · new file mode 100644.
- **D-TPT02**: 01:-0,0/+1,255 · new file mode 100644.
- **D-TPT03**: 01:-0,0/+1,440 · new file mode 100644.
- **D-TPT04**: 01:-0,0/+1,68 · new file mode 100644.
- **D-TPT05**: 01:-0,0/+1,1930 · new file mode 100644.
- **D-TPT06**: 01:-0,0/+1,29 · new file mode 100644.
- **D-TPT07**: 01:-0,0/+1,178 · new file mode 100644.
- **D-TPT08**: 01:-0,0/+1,9 · new file mode 100644.
- **D-N01**: 01:-0,0/+1,326 · new file mode 100644.
- **D-N02**: 01:-0,0/+1,40 · new file mode 100644.
- **D-N03**: 01:-0,0/+1,68 · new file mode 100644.
- **D-N04**: 01:-0,0/+1,309 · new file mode 100644.
- **D-N05**: 01:-0,0/+1,139 · new file mode 100644.
- **D-N06**: 01:-1,1/+1,1 · 02:-532,5/+532,1.
- **D-N07**: 01:-143,1/+143,1 · 02:-146,0/+147,1 · 03:-150,1/+151,1 · 04:-152,0/+154,1 · 05:-156,0/+159,10.
- **D-N08**: 01:-9,1/+9,1 · 02:-17,1/+17,2 · 03:-19,0/+21,1 · 04:-30,2/+32,2 · 05:-34,0/+37,1 · 06:-36,1/+39,1 · 07:-45,0/+49,1.
- **D-N09**: 01:-11,1/+11,1 · 02:-13,0/+14,1 · 03:-14,0/+16,1 · 04:-62,0/+65,10 · 05:-457,0/+470,8 · 06:-569,1/+589,1 · 07:-662,0/+683,1283 · 08:-1547,0/+2851,9 · 09:-1549,1/+2861,1 · 10:-1581,0/+2894,1 · 11:-1614,1/+2927,5 · 12:-1616,1/+2933,1 · 13:-1618,2/+2935,5 · 14:-1632,0/+2953,1 · 15:-2223,25/+3543,0 · 16:-2249,4/+3545,1 · 17:-2254,29/+3547,3 · 18:-2287,4/+3554,1 · 19:-2292,33/+3556,3 · 20:-2332,28/+3566,3 · 21:-2362,0/+3572,40 · 22:-2364,12/+3613,2 · 23:-2380,10/+3619,2 · 24:-2696,0/+3928,1 · 25:-2713,3/+3945,15 · 26:-2740,3/+3984,23 · 27:-2744,9/+4008,1 · 28:-2757,13/+4013,5 · 29:-2832,34/+4080,39 · 30:-3643,0/+4897,12 · 31:-3644,0/+4910,1 · 32:-3674,1/+4940,1 · 33:-3683,1/+4949,2 · 34:-3696,1/+4963,5 · 35:-3697,0/+4969,14 · 36:-3700,1/+4985,1 · 37:-3705,0/+4991,1 · 38:-3708,2/+4994,36 · 39:-3716,1/+5036,1 · 40:-3756,0/+5077,1 · 41:-3770,1/+5091,9 · 42:-3779,0/+5109,1 · 43:-3786,0/+5117,2 · 44:-3789,1/+5121,5 · 45:-3796,0/+5133,1 · 46:-3857,0/+5195,21 · 47:-4055,27/+5412,0 · 48:-4094,1/+5425,1 · 49:-4126,361/+5457,2 · 50:-4490,5/+5462,2 · 51:-4496,89/+5465,2 · 52:-4589,96/+5471,2 · 53:-4689,61/+5477,2 · 54:-4799,49/+5528,3 · 55:-4852,52/+5535,2 · 56:-4908,131/+5541,3 · 57:-5074,20/+5578,0 · 58:-5110,1/+5595,1 · 59:-5161,9/+5646,1 · 60:-5175,1/+5652,1 · 61:-5178,12/+5655,1.
- **D-N10**: 01:-31,1/+31,1 · 02:-39,2/+39,6 · 03:-43,1/+47,1 · 04:-468,15/+472,1 · 05:-492,0/+483,19 · 06:-541,1/+550,1.
- **D-N11**: 01:-6,1/+6,1 · 02:-9,0/+10,2 · 03:-57,0/+60,23.
- **D-N12**: 01:-42,0/+43,6 · 02:-79,1/+85,34 · 03:-87,8/+126,16 · 04:-96,16/+143,18 · 05:-113,32/+162,5 · 06:-146,1/+168,1 · 07:-149,1/+171,1 · 08:-154,1/+176,1 · 09:-159,1/+181,1 · 10:-161,1/+183,1 · 11:-171,1/+193,1 · 12:-183,1/+205,1 · 13:-194,1/+216,1 · 14:-207,1/+229,1 · 15:-220,1/+242,1 · 16:-237,1/+259,1 · 17:-239,1/+261,1 · 18:-262,1/+284,1 · 19:-264,1/+286,1 · 20:-283,1/+305,1 · 21:-285,1/+307,1 · 22:-298,1/+320,1 · 23:-303,0/+326,90.
- **D-N13**: 01:-5,2/+5,3 · 02:-8,1/+9,1 · 03:-15,1/+16,5.
- **D-N14**: 01:-4,0/+5,1 · 02:-6,2/+7,2 · 03:-16,1/+17,25.
- **D-N15**: 01:-12,1/+12,2 · 02:-21,1/+22,1 · 03:-81,0/+83,44 · 04:-86,1/+131,3 · 05:-113,0/+161,1 · 06:-128,0/+177,4 · 07:-133,1/+185,1 · 08:-140,0/+193,1 · 09:-144,0/+198,1 · 10:-145,0/+200,1.
- **D-N16**: 01:-0,0/+1,2 · 02:-4,1/+6,1 · 03:-15,1/+17,3 · 04:-34,0/+39,18.
- **D-N17**: 01:-1,1/+1,1 · 02:-24,0/+25,19 · 03:-52,3/+71,2 · 04:-61,63/+79,1 · 05:-125,1/+81,2 · 06:-131,0/+89,82.
- **D-C01**: 01:-0,0/+1,139 · new file mode 100644.
- **D-C02**: 01:-0,0/+1,145 · new file mode 100644.
- **D-C03**: 01:-18,0/+19,2.
- **D-C04**: 01:-20,1/+20,6 · 02:-53,1/+58,6 · 03:-97,0/+108,1 · 04:-110,1/+121,1 · 05:-112,0/+124,4 · 06:-140,1/+155,1 · 07:-250,1/+265,1 · 08:-267,1/+282,1 · 09:-325,1/+340,1.
- **D-C05**: 01:-7,1/+7,1 · 02:-40,1/+40,1 · 03:-45,1/+45,1 · 04:-50,1/+50,1 · 05:-83,1/+83,1 · 06:-90,1/+90,1 · 07:-118,1/+118,1 · 08:-123,1/+123,1.
- **D-C06**: 01:-7,1/+7,1 · 02:-25,1/+25,1.
- **D-C07**: 01:-0,0/+1,20 · new file mode 100644.
- **D-P01**: 01:-4,1/+4,1 · 02:-158,74/+157,0 · 03:-453,0/+380,74 · 04:-3725,1/+3725,1 · 05:-3728,1/+3728,44 · 06:-3734,1/+3777,1 · 07:-3740,1/+3783,1 · 08:-3746,2/+3789,2 · 09:-3752,1/+3795,1 · 10:-3758,2/+3801,2 · 11:-3764,2/+3807,2 · 12:-3770,2/+3813,8 · 13:-3773,0/+3823,6 · 14:-3778,1/+3833,1 · 15:-3780,2/+3835,1 · 16:-3788,1/+3842,1 · 17:-3790,1/+3844,15 · 18:-3805,1/+3873,1 · 19:-3810,1/+3878,1 · 20:-3813,1/+3881,9 · 21:-3815,1/+3891,1 · 22:-3819,1/+3895,2 · 23:-3823,1/+3900,1 · 24:-3827,1/+3904,1 · 25:-3832,2/+3909,2 · 26:-3838,2/+3915,2 · 27:-3844,1/+3921,1 · 28:-3850,1/+3927,1 · 29:-3853,1/+3930,13 · 30:-3859,1/+3948,1 · 31:-3862,1/+3951,25 · 32:-3868,1/+3981,97 · 33:-3871,0/+4081,6 · 34:-3876,1/+4091,1 · 35:-3882,2/+4097,1 · 36:-3885,1/+4099,1 · 37:-3887,5/+4101,1 · 38:-3893,4/+4103,1 · 39:-3899,1/+4106,1 · 40:-3901,5/+4108,1 · 41:-3907,4/+4110,1 · 42:-3913,17/+4113,1 · 43:-3931,1/+4115,1 · 44:-3933,1/+4117,1 · 45:-3936,1/+4120,1 · 46:-3938,4/+4122,1 · 47:-3943,1/+4124,1 · 48:-3946,1/+4127,1 · 49:-3948,1/+4129,3 · 50:-3950,1/+4133,1 · 51:-3952,0/+4136,2 · 52:-3955,24/+4140,1 · 53:-3983,19/+4145,1 · 54:-4006,1/+4150,1 · 55:-4009,1/+4153,1 · 56:-4014,11/+4158,1 · 57:-4028,1/+4162,2 · 58:-4032,1/+4167,1 · 59:-4035,1/+4170,1 · 60:-4041,1/+4176,1 · 61:-4047,1/+4182,1 · 62:-4053,2/+4188,2 · 63:-4059,2/+4194,2 · 64:-4062,1/+4197,1 · 65:-4065,3/+4200,3 · 66:-4071,1/+4206,1 · 67:-4073,1/+4208,7 · 68:-4079,1/+4220,1 · 69:-4081,1/+4222,2 · 70:-4088,1/+4230,1 · 71:-4090,1/+4232,1 · 72:-4096,28/+4237,0 · 73:-4128,33/+4241,0 · 74:-4162,0/+4244,1 · 75:-4165,14/+4247,1 · 76:-4183,1/+4252,1 · 77:-4188,1/+4257,1 · 78:-4196,1/+4265,1 · 79:-4205,7/+4274,1 · 80:-4217,13/+4280,1 · 81:-4237,1/+4288,1 · 82:-4267,1/+4318,1 · 83:-4276,29/+4327,1 · 84:-4306,1/+4329,1 · 85:-4318,1/+4341,1 · 86:-4320,2/+4343,1 · 87:-4323,1/+4345,1 · 88:-4325,1/+4346,0 · 89:-4334,1/+4355,1 · 90:-4336,1/+4357,1 · 91:-4338,1/+4359,1 · 92:-4342,1/+4363,1 · 93:-4350,1/+4371,1 · 94:-4354,8/+4375,1 · 95:-4364,1/+4378,1 · 96:-4371,12/+4385,1 · 97:-4385,1/+4388,1 · 98:-4389,1/+4392,1 · 99:-4394,2/+4397,2 · 100:-4399,3/+4402,3 · 101:-4404,3/+4407,3 · 102:-4409,3/+4412,3 · 103:-4414,1/+4417,1 · 104:-4417,2/+4420,2 · 105:-4422,31/+4425,3 · 106:-4456,2/+4431,2 · 107:-4459,1/+4434,2 · 108:-4462,1/+4438,1 · 109:-4467,16/+4443,1 · 110:-4487,1/+4448,1 · 111:-4490,1/+4451,1 · 112:-4495,1/+4456,1 · 113:-4509,0/+4471,10 · 114:-4512,3/+4483,39 · 115:-4516,15/+4523,10 · 116:-4532,1/+4534,8 · 117:-4535,3/+4544,1 · 118:-4539,15/+4546,1 · 119:-4555,1/+4548,8 · 120:-4558,2/+4558,51 · 121:-4563,8/+4612,3 · 122:-4573,1/+4617,1 · 123:-4576,1/+4620,1 · 124:-4581,3/+4625,3 · 125:-4586,3/+4630,3 · 126:-4590,2/+4634,400 · 127:-4598,1/+5040,883 · 128:-4604,1/+5928,1 · 129:-4607,1/+5931,1 · 130:-4612,1/+5936,1 · 131:-4614,1/+5938,3 · 132:-4621,1/+5947,1 · 133:-4623,1/+5949,1 · 134:-4636,14/+5962,1 · 135:-4651,1/+5964,1 · 136:-4654,2/+5967,2 · 137:-4660,2/+5973,2 · 138:-4663,1/+5976,1 · 139:-4666,2/+5979,2 · 140:-4669,1/+5982,13 · 141:-4674,1/+5999,1 · 142:-4676,2/+6001,1 · 143:-4682,1/+6006,2 · 144:-4684,1/+6009,1 · 145:-4686,4/+6010,0 · 146:-4692,4/+6013,1 · 147:-4698,1/+6016,1 · 148:-4700,5/+6018,1 · 149:-4706,4/+6020,1 · 150:-4712,15/+6023,1 · 151:-4728,1/+6025,1 · 152:-4731,1/+6028,1 · 153:-4737,1/+6034,1 · 154:-4743,1/+6040,1 · 155:-4745,1/+6042,1 · 156:-4749,1/+6046,1 · 157:-4751,1/+6048,1 · 158:-4755,1/+6052,1 · 159:-4757,1/+6054,1 · 160:-4761,1/+6058,1 · 161:-4764,1/+6061,1 · 162:-4767,2/+6064,8 · 163:-4773,1/+6076,1 · 164:-4779,1/+6082,1 · 165:-4783,12/+6085,0 · 166:-4799,1/+6090,1 · 167:-4801,3/+6092,1 · 168:-4807,29/+6096,1 · 169:-4837,1/+6098,1 · 170:-4839,1/+6100,2 · 171:-4841,1/+6103,1 · 172:-4844,1/+6106,1 · 173:-4846,2/+6108,2 · 174:-4849,1/+6111,1 · 175:-4852,1/+6114,1 · 176:-4854,3/+6116,2 · 177:-4858,2/+6119,4 · 178:-4861,1/+6124,1 · 179:-4863,1/+6126,1 · 180:-4865,6/+6128,3 · 181:-4872,1/+6132,4 · 182:-4875,1/+6138,1 · 183:-4877,14/+6140,10 · 184:-4893,9/+6152,1 · 185:-4903,7/+6154,11 · 186:-4911,1/+6166,1 · 187:-4912,0/+6168,1 · 188:-4916,0/+6173,1 · 189:-4925,1/+6182,1 · 190:-4936,0/+6194,28 · 191:-4939,1/+6223,0 · 192:-4942,1/+6226,1 · 193:-4947,1/+6231,28 · 194:-4951,0/+6263,82 · 195:-4955,1/+6348,1 · 196:-4964,13/+6357,1 · 197:-4982,1/+6363,1 · 198:-4991,0/+6373,6 · 199:-4996,1/+6383,1 · 200:-5002,19/+6389,1 · 201:-5023,15/+6392,1 · 202:-5039,1/+6394,1 · 203:-5041,1/+6396,1 · 204:-5053,1/+6408,8 · 205:-5055,1/+6417,1 · 206:-5057,1/+6419,1 · 207:-5062,1/+6424,1 · 208:-5067,13/+6429,3 · 209:-5085,1/+6437,1 · 210:-5090,1/+6442,1 · 211:-5092,1/+6444,6 · 212:-5097,1/+6454,1 · 213:-5104,1/+6461,1 · 214:-5108,1/+6465,1 · 215:-5113,2/+6470,2 · 216:-5116,2/+6473,4 · 217:-5119,4/+6478,15 · 218:-5125,1/+6495,13 · 219:-5131,1/+6513,1 · 220:-5133,1/+6515,1 · 221:-5141,7/+6523,3 · 222:-5149,5/+6527,9 · 223:-5155,4/+6537,5 · 224:-5161,5/+6544,11 · 225:-5167,2/+6556,2 · 226:-5170,1/+6559,1 · 227:-5173,2/+6562,2 · 228:-5176,1/+6565,1 · 229:-5179,1/+6568,1 · 230:-5181,2/+6570,2 · 231:-5187,1/+6576,1 · 232:-5189,1/+6578,2 · 233:-5193,10/+6583,1 · 234:-5205,47/+6586,1 · 235:-5261,35/+6596,2 · 236:-5298,1/+6600,1 · 237:-5300,3/+6602,1 · 238:-5304,1/+6604,8 · 239:-5306,0/+6614,1 · 240:-5309,1/+6617,1 · 241:-5314,1/+6622,1 · 242:-5321,1/+6629,1 · 243:-5326,2/+6634,2 · 244:-5331,1/+6639,1 · 245:-5333,1/+6641,6 · 246:-5334,0/+6648,40 · 247:-5336,1/+6689,8 · 248:-5339,1/+6699,18 · 249:-5344,1/+6721,1 · 250:-5351,1/+6728,1 · 251:-5356,1/+6733,1 · 252:-5358,0/+6736,10 · 253:-5364,1/+6751,1 · 254:-5367,1/+6754,1 · 255:-5373,1/+6760,1 · 256:-5376,12/+6762,0 · 257:-5391,1/+6766,1 · 258:-5399,1/+6774,1 · 259:-5401,1/+6776,1 · 260:-5408,1/+6783,1 · 261:-5410,1/+6785,1 · 262:-5416,1/+6791,1 · 263:-5420,9/+6794,0 · 264:-5431,1/+6797,1 · 265:-5433,1/+6799,1 · 266:-5435,6/+6801,3 · 267:-5442,1/+6805,4 · 268:-5445,1/+6811,20 · 269:-5447,1/+6832,1 · 270:-5450,19/+6835,1 · 271:-5480,1/+6847,1 · 272:-5486,1/+6853,1 · 273:-5489,1/+6856,1 · 274:-5494,1/+6861,1 · 275:-5496,3/+6863,2 · 276:-5505,1/+6871,31 · 277:-5507,1/+6903,1 · 278:-5522,1/+6918,1 · 279:-5525,2/+6921,2 · 280:-5531,20/+6927,2 · 281:-5552,1/+6930,1 · 282:-5557,1/+6935,1 · 283:-5559,1/+6937,2 · 284:-5564,2/+6943,1 · 285:-5567,1/+6945,1 · 286:-5569,1/+6947,1 · 287:-5571,1/+6949,8 · 288:-5574,1/+6959,1 · 289:-5576,1/+6961,1 · 290:-5578,1/+6963,8 · 291:-5581,1/+6973,15 · 292:-5583,1/+6989,1 · 293:-5592,1/+6998,1 · 294:-5598,7/+7004,1 · 295:-5606,1/+7006,1 · 296:-5610,1/+7010,1 · 297:-5612,1/+7012,1 · 298:-5616,1/+7016,1 · 299:-5619,1/+7019,1 · 300:-5626,18/+7025,0 · 301:-5648,1/+7030,1 · 302:-5656,9/+7038,1 · 303:-5666,2/+7040,3 · 304:-5672,1/+7047,1 · 305:-5674,2/+7049,2 · 306:-5682,1/+7057,1 · 307:-5684,1/+7059,1 · 308:-5696,59/+7071,1 · 309:-5768,37/+7085,1 · 310:-5806,3/+7087,1 · 311:-5810,11/+7089,3 · 312:-5823,1/+7094,10 · 313:-5828,1/+7108,1 · 314:-5843,1/+7123,1 · 315:-5846,1/+7126,1 · 316:-5862,41/+7141,0 · 317:-5906,1/+7145,1 · 318:-5909,1/+7148,1 · 319:-5915,1/+7154,1 · 320:-5921,1/+7160,19 · 321:-5925,0/+7183,18 · 322:-5933,2/+7208,2 · 323:-5936,1/+7211,1 · 324:-5941,1/+7216,1 · 325:-5943,1/+7218,3 · 326:-5950,1/+7227,1 · 327:-5952,1/+7229,3 · 328:-5954,1/+7233,1 · 329:-5956,1/+7235,3 · 330:-5966,1/+7247,1 · 331:-5968,1/+7249,1 · 332:-5970,1/+7251,1 · 333:-5973,1/+7254,1 · 334:-5975,1/+7256,1 · 335:-5977,1/+7258,39 · 336:-5980,1/+7299,4 · 337:-5982,3/+7304,15 · 338:-5986,5/+7320,11 · 339:-5992,1/+7332,8 · 340:-5995,1/+7342,18 · 341:-6000,8/+7364,3 · 342:-6010,3/+7369,3 · 343:-6014,2/+7373,1 · 344:-6019,1/+7377,1 · 345:-6022,1/+7380,1 · 346:-6028,1/+7386,13 · 347:-6038,3/+7408,1 · 348:-6042,9/+7410,5 · 349:-6052,5/+7416,4 · 350:-6059,11/+7422,5 · 351:-6071,2/+7428,2 · 352:-6074,1/+7431,1 · 353:-6077,2/+7434,2 · 354:-6080,1/+7437,1 · 355:-6083,1/+7440,13 · 356:-6084,0/+7454,6 · 357:-6086,1/+7461,7 · 358:-6091,1/+7472,1 · 359:-6093,2/+7474,1 · 360:-6101,1/+7481,1 · 361:-6103,1/+7483,1 · 362:-6105,1/+7485,1 · 363:-6109,1/+7489,1 · 364:-6115,1/+7495,1 · 365:-6117,1/+7497,2 · 366:-6119,1/+7500,32 · 367:-6129,1/+7541,32 · 368:-6132,1/+7575,1 · 369:-6137,1/+7580,1 · 370:-6141,1/+7584,2 · 371:-6144,1/+7588,1 · 372:-6149,2/+7593,2 · 373:-6154,1/+7598,1 · 374:-6156,2/+7600,10 · 375:-6159,3/+7611,3 · 376:-6163,1/+7615,2 · 377:-6167,1/+7620,1 · 378:-6176,1/+7629,1 · 379:-6190,1/+7643,1 · 380:-6193,1/+7646,1 · 381:-6200,1/+7653,1 · 382:-6202,1/+7655,1 · 383:-6204,1/+7657,1 · 384:-6214,1/+7667,1 · 385:-6228,1/+7681,10 · 386:-6231,1/+7693,1 · 387:-6236,1/+7698,1 · 388:-6243,1/+7705,1 · 389:-6258,1/+7720,1 · 390:-6266,1/+7728,1 · 391:-6269,1/+7731,1 · 392:-6275,1/+7737,1 · 393:-6281,1/+7743,49 · 394:-6289,1/+7799,1 · 395:-6291,1/+7801,1 · 396:-6296,1/+7806,2 · 397:-6298,1/+7809,1 · 398:-6300,1/+7811,1 · 399:-6302,3/+7813,6 · 400:-6306,4/+7820,1 · 401:-6312,1/+7823,1 · 402:-6314,1/+7825,1 · 403:-6316,3/+7827,6 · 404:-6320,8/+7834,2 · 405:-6329,3/+7837,1 · 406:-6333,11/+7839,31 · 407:-6345,1/+7871,2 · 408:-6347,1/+7874,1 · 409:-6350,1/+7877,1 · 410:-6356,1/+7883,1 · 411:-6362,1/+7889,1 · 412:-6368,2/+7895,44 · 413:-6371,1/+7940,25 · 414:-6376,1/+7969,1 · 415:-6378,2/+7971,1 · 416:-6383,1/+7975,9 · 417:-6386,1/+7986,1 · 418:-6388,2/+7988,1 · 419:-6391,1/+7990,1 · 420:-6393,2/+7992,1 · 421:-6396,1/+7994,1 · 422:-6402,1/+8000,1 · 423:-6404,1/+8002,1 · 424:-6406,1/+8004,1 · 425:-6416,1/+8014,15 · 426:-6431,4/+8043,1 · 427:-6436,4/+8045,11 · 428:-6442,9/+8058,3 · 429:-6452,7/+8062,8 · 430:-6460,1/+8071,3 · 431:-6462,5/+8075,5 · 432:-6468,4/+8081,1 · 433:-6474,1/+8084,3 · 434:-6476,5/+8088,5 · 435:-6482,8/+8094,2 · 436:-6491,1/+8097,1 · 437:-6496,1/+8102,1 · 438:-6500,1/+8106,2 · 439:-6504,1/+8111,1 · 440:-6513,1/+8120,1 · 441:-6519,1/+8126,1 · 442:-6521,1/+8128,1 · 443:-6525,1/+8132,1 · 444:-6527,1/+8134,1 · 445:-6531,3/+8138,9 · 446:-6537,7/+8150,5 · 447:-6545,7/+8156,5 · 448:-6553,7/+8162,4 · 449:-6562,9/+8168,5 · 450:-6572,12/+8174,4 · 451:-6586,15/+8180,5 · 452:-6602,5/+8186,4 · 453:-6609,8/+8192,5 · 454:-6618,21/+8198,4 · 455:-6641,21/+8204,5 · 456:-6663,1/+8210,7 · 457:-6665,1/+8218,1 · 458:-6669,1/+8222,1 · 459:-6671,1/+8224,1 · 460:-6675,1/+8228,1 · 461:-6677,1/+8230,1 · 462:-6681,1/+8234,1 · 463:-6683,1/+8236,1 · 464:-6687,1/+8240,1 · 465:-6688,0/+8242,6 · 466:-6693,1/+8252,7 · 467:-6695,1/+8260,1 · 468:-6699,1/+8264,7 · 469:-6705,1/+8276,1 · 470:-6711,1/+8282,1 · 471:-6717,4/+8288,4 · 472:-6723,4/+8294,34 · 473:-6731,1/+8332,1 · 474:-6733,3/+8334,1 · 475:-6739,1/+8338,9 · 476:-6742,1/+8349,1 · 477:-6744,3/+8351,1 · 478:-6748,1/+8353,1 · 479:-6750,3/+8355,1 · 480:-6760,23/+8363,2 · 481:-6784,1/+8366,3 · 482:-6786,3/+8370,5 · 483:-6790,2/+8376,6 · 484:-6793,5/+8383,4 · 485:-6800,6/+8389,7 · 486:-6807,1/+8397,1 · 487:-6809,3/+8399,2 · 488:-6813,0/+8403,3 · 489:-6816,1/+8408,1 · 490:-6819,1/+8411,1 · 491:-6825,1/+8417,7 · 492:-6828,0/+8427,12 · 493:-6833,1/+8443,1 · 494:-6835,2/+8445,1 · 495:-6843,1/+8452,1 · 496:-6845,1/+8454,1 · 497:-6847,1/+8456,1 · 498:-6849,1/+8458,1 · 499:-6857,1/+8466,1 · 500:-6859,1/+8468,1 · 501:-6861,1/+8470,1 · 502:-6863,1/+8472,1 · 503:-6874,1/+8483,1 · 504:-6879,1/+8488,14 · 505:-6884,1/+8506,14 · 506:-6888,1/+8523,2 · 507:-6892,1/+8528,1 · 508:-6901,1/+8537,1 · 509:-6907,1/+8543,1 · 510:-6909,1/+8545,1 · 511:-6913,1/+8549,1 · 512:-6915,1/+8551,1 · 513:-6919,14/+8555,2 · 514:-6937,16/+8561,4 · 515:-6955,2/+8567,2 · 516:-6958,1/+8570,1 · 517:-6961,2/+8573,2 · 518:-6964,6/+8575,0 · 519:-6973,2/+8579,2 · 520:-6976,1/+8582,1 · 521:-6981,1/+8587,1 · 522:-6990,1/+8596,1 · 523:-6992,1/+8598,1 · 524:-6994,1/+8600,1 · 525:-6996,1/+8602,1 · 526:-6998,1/+8604,1 · 527:-7004,33/+8610,1 · 528:-7038,1/+8612,1 · 529:-7040,1/+8614,1 · 530:-7050,25/+8624,1 · 531:-7077,1/+8627,1 · 532:-7082,1/+8632,1 · 533:-7090,19/+8640,1 · 534:-7113,1/+8645,1 · 535:-7122,1/+8654,1 · 536:-7123,0/+8656,24 · 537:-7131,1/+8687,7 · 538:-7132,0/+8695,18 · 539:-7138,1/+8718,1 · 540:-7140,1/+8720,43 · 541:-7145,1/+8767,9 · 542:-7147,3/+8777,3 · 543:-7152,1/+8781,0 · 544:-7155,1/+8784,1 · 545:-7157,1/+8786,1 · 546:-7159,1/+8788,1 · 547:-7161,1/+8790,1 · 548:-7169,1/+8798,1 · 549:-7171,1/+8800,1 · 550:-7173,1/+8802,1 · 551:-7177,1/+8806,1 · 552:-7181,3/+8810,1 · 553:-7185,1/+8812,1 · 554:-7187,1/+8813,0 · 555:-7190,1/+8816,8 · 556:-7192,0/+8826,1 · 557:-7195,1/+8829,1 · 558:-7200,1/+8834,1 · 559:-7204,1/+8838,2 · 560:-7207,1/+8842,1 · 561:-7212,1/+8847,1 · 562:-7215,1/+8850,9 · 563:-7217,4/+8860,12 · 564:-7222,3/+8873,3 · 565:-7226,1/+8877,2 · 566:-7230,1/+8882,1 · 567:-7233,1/+8885,1 · 568:-7239,1/+8891,1 · 569:-7245,1/+8897,1 · 570:-7251,3/+8903,3 · 571:-7257,3/+8909,3 · 572:-7263,13/+8915,1 · 573:-7277,1/+8917,1 · 574:-7281,4/+8921,4 · 575:-7287,4/+8927,4 · 576:-7293,23/+8933,4 · 577:-7318,5/+8939,4 · 578:-7325,5/+8945,4 · 579:-7332,5/+8951,4 · 580:-7339,5/+8957,4 · 581:-7346,5/+8963,4 · 582:-7353,6/+8969,7 · 583:-7360,1/+8977,1 · 584:-7362,4/+8979,5 · 585:-7367,1/+8985,1 · 586:-7369,1/+8987,1 · 587:-7371,1/+8989,1 · 588:-7373,0/+8992,2 · 589:-10036,43/+11655,0.
- **D-P02**: 01:-85,0/+86,13.
- **D-P03**: 01:-102,0/+103,7 · 02:-195,0/+203,10.
- **D-P04**: 01:-757,0/+758,1 · 02:-774,0/+776,1 · 03:-2242,0/+2245,205.
- **D-P05**: 01:-0,0/+1,199 · new file mode 100644.
- **D-P06**: 01:-0,0/+1,22 · new file mode 100644.
- **D-P07**: 01:-0,0/+1,8 · new file mode 100644.
- **D-P08**: 01:-0,0/+1,3 · new file mode 100644.
- **D-P09**: 01:-0,0/+1,7 · new file mode 100644.
- **D-P10**: 01:-0,0/+1,2 · new file mode 100644.
- **D-P11**: 01:-0,0/+1,9 · new file mode 100644.
- **D-P12**: 01:-0,0/+1,11063 · new file mode 100644.
- **D-P13**: 01:-0,0/+1,11203 · new file mode 100644.
- **D-P14**: 01:-0,0/+1,11262 · new file mode 100644.
- **D-P15**: 01:-0,0/+1,11281 · new file mode 100644.
- **D-P16**: 01:-0,0/+1,11320 · new file mode 100644.
- **D-P17**: 01:-0,0/+1,11331 · new file mode 100644.
- **D-P18**: 01:-0,0/+1,11381 · new file mode 100644.
- **D-P19**: 01:-556,0/+557,49.
- **D-P20**: 01:-24,0/+25,1.
- **D-P21**: 01:-114,0/+115,3 · 02:-352,0/+356,9 · 03:-3116,0/+3129,10.
- **D-P22**: 01:-10,0/+11,7.
- **D-P23**: 01:-11,0/+12,6 · 02:-55,0/+62,1 · 03:-56,0/+64,2 · 04:-57,0/+67,1.

</details>

## Реестр O — механическая первая версия на исходном SHA

Сопоставлены ключи [правил входа для чтения](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L44-L105), [проекций](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-projections.ts#L119-L195), [канонических обработчиков](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L314-L534), [команд записи](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L39-L88), [inspection](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/inspection-tool-contract.ts#L34-L88) и [композиции описаний](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/task-tool-contract.ts#L121-L143). **146 уникальных имён**: 57 чтений, 43 inspection, 43 write и 3 подготовки/статуса. 56 обычных чтений совпадают имя-в-имя с обеими картами; `read_admin_overview` — одна отдельная специализированная ветка. Имена 43 инспекций соответствуют 43 write. Прежняя оценка «58» не подтверждена прямым пересчётом источника. Отдельная чистая проверяющая пересобирает это множество независимо. Здесь только имена, не дочерние ветки, не семантика и не доказательство, что штатный Worker активирует интерфейс. Все строки открыты до связывания с Q/E и доказательствами V.

### Чтения (57)

- [ ] OR01 `read_admin_overview` · Q-READ.02 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L45).
- [ ] OR02 `list_categories` · Q-READ.03 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L46).
- [ ] OR03 `read_category` · Q-READ.03 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L47).
- [ ] OR04 `read_section` · Q-READ.03 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L48).
- [ ] OR05 `list_section_topics` · Q-READ.04 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L49).
- [ ] OR06 `search_topics` · Q-READ.04 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L50).
- [ ] OR07 `list_structure_destinations` · Q-READ.03, Q-READ.05 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L51).
- [ ] OR08 `read_topic_move_context` · Q-READ.05 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L52).
- [ ] OR09 `read_topic` · Q-READ.04, Q-READ.05 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L53).
- [ ] OR10 `read_post_revisions` · Q-READ.04 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L54).
- [ ] OR11 `list_hidden_topics` · Q-READ.07 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L55).
- [ ] OR12 `list_hidden_posts` · Q-READ.07 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L56).
- [ ] OR13 `inspect_hidden_topic` · Q-READ.07 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L57).
- [ ] OR14 `inspect_hidden_post` · Q-READ.07 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L58).
- [ ] OR15 `read_hidden_post_revisions` · Q-READ.07 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L59).
- [ ] OR16 `read_hidden_attachment` · Q-READ.09 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L60).
- [ ] OR17 `read_attention_signals` · Q-READ.08 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L61).
- [ ] OR18 `read_attention_security` · Q-READ.09 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L63).
- [ ] OR19 `list_users` · Q-READ.11 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L64).
- [ ] OR20 `read_user_profile` · Q-READ.12 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L65).
- [ ] OR21 `read_user_authorization` · Q-READ.13 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L66).
- [ ] OR22 `read_user_measures` · Q-READ.14 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L67).
- [ ] OR23 `list_measures` · Q-READ.14 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L68).
- [ ] OR24 `read_measure` · Q-READ.14 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L69).
- [ ] OR25 `read_role` · Q-READ.13 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L70).
- [ ] OR26 `read_owner_user_private_profile` · Q-READ.15 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L71).
- [ ] OR27 `list_complaint_cases` · Q-READ.17 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L72).
- [ ] OR28 `read_complaint_triage` · Q-READ.17 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L73).
- [ ] OR29 `read_complaint_review` · Q-READ.17, Q-READ.18 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L74).
- [ ] OR30 `read_complaint_context` · Q-READ.18 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L75).
- [ ] OR31 `read_complaint_evidence` · Q-READ.18 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L76).
- [ ] OR32 `list_resolved_complaints` · Q-READ.19 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L77).
- [ ] OR33 `read_complaint_history` · Q-READ.19 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L78).
- [ ] OR34 `list_pending_complaint_appeals` · Q-READ.20 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L79).
- [ ] OR35 `read_complaint_appeal` · Q-READ.20 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L80).
- [ ] OR36 `read_complaint_appeal_context` · Q-READ.20 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L81).
- [ ] OR37 `read_complaint_appeal_evidence` · Q-READ.18, Q-READ.20 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L82).
- [ ] OR38 `read_complaint_priority_settings` · Q-READ.21 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L83).
- [ ] OR39 `read_admin_history` · Q-READ.23 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L84).
- [ ] OR40 `read_super_admin_overview` · Q-READ.24 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L85).
- [ ] OR41 `read_monitor_system` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L86).
- [ ] OR42 `read_monitor_accounts` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L87).
- [ ] OR43 `read_monitor_security` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L88).
- [ ] OR44 `read_monitor_forum` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L89).
- [ ] OR45 `read_monitor_localization` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L90).
- [ ] OR46 `read_monitor_notifications` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L91).
- [ ] OR47 `read_monitor_files` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L92).
- [ ] OR48 `read_monitor_administration` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L93).
- [ ] OR49 `read_monitor_moderation` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L94).
- [ ] OR50 `read_monitor_background` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L95).
- [ ] OR51 `read_monitor_data` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L96).
- [ ] OR52 `read_monitor_integrations` · Q-READ.25 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L97).
- [ ] OR53 `read_monitor_infrastructure` · Q-READ.31, Q-READ.32 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L98) · только placeholder, см. V-R-01.
- [ ] OR54 `read_owner_history` · Q-READ.26 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L99).
- [ ] OR55 `read_owner_event_log` · Q-READ.26 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L100).
- [ ] OR56 `read_registration_settings` · Q-READ.28 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L101).
- [ ] OR57 `read_authorization_settings` · Q-READ.29 · [контракт](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L102).

### Инспекции (43)

- [ ] OI01 `inspect_pin_topic`
- [ ] OI02 `inspect_unpin_topic`
- [ ] OI03 `inspect_close_topic`
- [ ] OI04 `inspect_reopen_topic`
- [ ] OI05 `inspect_set_topic_solved`
- [ ] OI06 `inspect_set_best_answer`
- [ ] OI07 `inspect_correct_topic_title_locale`
- [ ] OI08 `inspect_correct_post_locale`
- [ ] OI09 `inspect_hide_topic`
- [ ] OI10 `inspect_restore_topic`
- [ ] OI11 `inspect_hide_post`
- [ ] OI12 `inspect_restore_post`
- [ ] OI13 `inspect_set_help_solution_moderation`
- [ ] OI14 `inspect_confirm_help_duplicate`
- [ ] OI15 `inspect_remove_help_duplicate`
- [ ] OI16 `inspect_resolve_help_signal`
- [ ] OI17 `inspect_resolve_help_duplicate_appeal`
- [ ] OI18 `inspect_create_category`
- [ ] OI19 `inspect_rename_category`
- [ ] OI20 `inspect_reorder_category`
- [ ] OI21 `inspect_create_section`
- [ ] OI22 `inspect_rename_section`
- [ ] OI23 `inspect_reorder_section`
- [ ] OI24 `inspect_reparent_section`
- [ ] OI25 `inspect_move_topic`
- [ ] OI26 `inspect_create_custom_role`
- [ ] OI27 `inspect_rename_custom_role`
- [ ] OI28 `inspect_delete_custom_role`
- [ ] OI29 `inspect_replace_role_grants`
- [ ] OI30 `inspect_assign_user_role`
- [ ] OI31 `inspect_set_user_permission_override`
- [ ] OI32 `inspect_create_measure`
- [ ] OI33 `inspect_change_measure`
- [ ] OI34 `inspect_lift_measure`
- [ ] OI35 `inspect_resolve_measure_appeal`
- [ ] OI36 `inspect_deactivate_account`
- [ ] OI37 `inspect_set_google_registration`
- [ ] OI38 `inspect_set_email_registration`
- [ ] OI39 `inspect_set_complaint_priority_override`
- [ ] OI40 `inspect_append_complaint_note`
- [ ] OI41 `inspect_decide_complaint`
- [ ] OI42 `inspect_resolve_complaint_appeal`
- [ ] OI43 `inspect_set_complaint_priority_weights`

### Команды записи (43)

- [ ] OW01 `pin_topic` · Q-W.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L40) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW02 `unpin_topic` · Q-W.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L41) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW03 `close_topic` · Q-W.02 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L42) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW04 `reopen_topic` · Q-W.02 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L43) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW05 `set_topic_solved` · Q-W.03 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L44) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW06 `set_best_answer` · Q-W.03 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L45) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW07 `correct_topic_title_locale` · Q-W.06 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L46) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW08 `correct_post_locale` · Q-W.06 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L47) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW09 `hide_topic` · Q-HI.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L48) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW10 `restore_topic` · Q-HI.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L49) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW11 `hide_post` · Q-HI.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L50) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW12 `restore_post` · Q-HI.01 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L51) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW13 `set_help_solution_moderation` · Q-W.04 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L52) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW14 `confirm_help_duplicate` · Q-W.05 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L53) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW15 `remove_help_duplicate` · Q-W.05, Q-HI.23 (ветви без/с терминальным решением) · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L54) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW16 `resolve_help_signal` · Q-HI.23 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L55) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW17 `resolve_help_duplicate_appeal` · Q-HI.23 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L56) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW18 `create_category` · Q-HI.02 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L57) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW19 `rename_category` · Q-W.07 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L58) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW20 `reorder_category` · Q-W.07 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L59) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW21 `create_section` · Q-HI.02 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L60) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW22 `rename_section` · Q-W.08 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L61) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW23 `reorder_section` · Q-W.08 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L62) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW24 `reparent_section` · Q-HI.03 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L63) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW25 `move_topic` · Q-W.09 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L64) · кандидат нативного пути: N04/N09 + нативный адаптер семейства.
- [ ] OW26 `create_custom_role` · Q-HI.05 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L65) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW27 `rename_custom_role` · Q-HI.05 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L66) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW28 `delete_custom_role` · Q-HI.05 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L67) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW29 `replace_role_grants` · Q-HI.06 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L68) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW30 `assign_user_role` · Q-HI.07 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L69) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW31 `set_user_permission_override` · Q-HI.08 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L70) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW32 `create_measure` · Q-HI.10 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L71) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW33 `change_measure` · Q-HI.11 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L72) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW34 `lift_measure` · Q-HI.12 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L73) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW35 `resolve_measure_appeal` · Q-HI.13 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L74) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW36 `deactivate_account` · Q-HI.14 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L75) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW37 `set_google_registration` · Q-HI.16 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L76) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW38 `set_email_registration` · Q-HI.17 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L77) · кандидат нативного пути: A05/A10 + нативный адаптер семейства.
- [ ] OW39 `set_complaint_priority_override` · Q-W.10 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L78) · кандидат нативного пути: C01/C02 + C07.
- [ ] OW40 `append_complaint_note` · Q-HI.19 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L79) · кандидат нативного пути: C01/C02 + C07.
- [ ] OW41 `decide_complaint` · Q-HI.20 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L80) · кандидат нативного пути: C01/C02 + C07.
- [ ] OW42 `resolve_complaint_appeal` · Q-HI.21 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L81) · кандидат нативного пути: C01/C02 + C07.
- [ ] OW43 `set_complaint_priority_weights` · Q-HI.22 · [M05](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L82) · кандидат нативного пути: C01/C02 + C07.

### Подготовка и статусы (3)

- [ ] OT01 `prepare_task`
- [ ] OT02 `read_request_status`
- [ ] OT03 `read_task_status`

## Реестр E — механический кандидатный граф импортов (все строки открыты)

На зафиксированном исходном SHA синтаксически разобраны 544 нетестовых code paths из git-объектов. В графе найдено **754 уникальных пары** импортёр→модуль, где хотя бы один конец в изменённом production-инвентаре: 238 входящих от 148 неизменённых потребителей, 244 исходящих в неизменённый код, 272 внутри изменения. Это локальные статические import/export/literal dynamic ссылки, а не доказательство фактического вызова или полноты. Лукапов тестов/фикстур/workflows и запуска кода проекта не было. `app/routes/admin.tsx:L10 → ./+types/admin` не разрешается в Git-дереве: generated-type путь остаётся открыт для отдельного подтверждения build provenance.

Пары сверяются вторым способом по идентификаторам (поля/регистрация/SQL/History/выдача), с людьми и действующим runtime contract, включая routes/DI, schema/config, динамические и транзитивные связи. Два важных примечания: (1) путь можно считать проверенным только для конкретного норматива/ветки, которая связана с V, (2) импорт не доказывает, что код доступен или применяется. Текущие строки — механические кандидаты, вне них ещё есть открытые смысловые связи.

### Входящие связи из неизменённых файлов: 238 уникальных пар

- [ ] REV001 `.github/scripts/bootstrap-production-web-credential.mjs` → `.github/scripts/runtime-privileges.mjs` (L8)
- [ ] REV002 `.github/scripts/provision-production-web-relations.mjs` → `.github/scripts/runtime-privileges.mjs` (L9)
- [ ] REV003 `.github/scripts/verify-production-runtime-privileges.mjs` → `.github/scripts/runtime-privileges.mjs` (L8)
- [ ] REV004 `.github/scripts/verify-web-relation-provisioning-probes.mjs` → `.github/scripts/runtime-privileges.mjs` (L13)
- [ ] REV005 `app/admin/forum.server.ts` → `app/admin/access.server.ts` (L6), `db/forum-structure.ts` (L3)
- [ ] REV006 `app/admin/history-path.ts` → `db/admin-history.ts` (L1)
- [ ] REV007 `app/admin/history.server.ts` → `db/admin-history.ts` (L2)
- [ ] REV008 `app/admin/history.tsx` → `db/admin-history.ts` (L5)
- [ ] REV009 `app/admin/overview.tsx` → `db/admin-history.ts` (L2), `db/forum-repository.ts` (L6)
- [ ] REV010 `app/admin/quick-actions.tsx` → `db/forum-repository.ts` (L4)
- [ ] REV011 `app/admin/structure-actions.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L6), `db/forum-structure.ts` (L13)
- [ ] REV012 `app/admin/structure-forms.tsx` → `db/forum-structure-reader.ts` (L5)
- [ ] REV013 `app/admin/structure-history.tsx` → `db/admin-history.ts` (L2)
- [ ] REV014 `app/admin/structure.server.ts` → `app/auth/request-context.ts` (L8), `db/authorization-service.ts` (L7), `db/forum-structure-reader.ts` (L2), `db/forum-structure.ts` (L3), `db/hyperdrive-forum-structure-reader.ts` (L4)
- [ ] REV015 `app/admin/topic-model.ts` → `db/forum-repository.ts` (L1)
- [ ] REV016 `app/admin/users.server.ts` → `app/admin/access.server.ts` (L4)
- [ ] REV017 `app/admin/visibility-queue.server.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV018 `app/auth/auth-creation-evidence.ts` → `db/schema.ts` (L3)
- [ ] REV019 `app/auth/registration-admission.ts` → `db/registration-settings.ts` (L5), `db/schema.ts` (L4)
- [ ] REV020 `app/auth/session-context.ts` → `app/auth/request-context.ts` (L6)
- [ ] REV021 `app/auth/session-deletion-evidence.ts` → `db/schema.ts` (L3)
- [ ] REV022 `app/authorization/admin-view.tsx` → `db/authorization-repository.ts` (L9)
- [ ] REV023 `app/authorization/request-context.ts` → `db/authorization-service.ts` (L2)
- [ ] REV024 `app/authorization/user-controls.tsx` → `db/authorization-repository.ts` (L5)
- [ ] REV025 `app/complaints/appeal-context.ts` → `db/complaints-domain.ts` (L4)
- [ ] REV026 `app/complaints/appeal.server.ts` → `db/complaints-domain.ts` (L1)
- [ ] REV027 `app/complaints/priority-settings-view.tsx` → `db/complaints-domain.ts` (L4)
- [ ] REV028 `app/complaints/queue-contract.ts` → `db/complaints-domain.ts` (L1)
- [ ] REV029 `app/complaints/queue-view.tsx` → `db/complaints-domain.ts` (L6)
- [ ] REV030 `app/complaints/queue.server.ts` → `app/auth/request-context.ts` (L3), `db/authorization-service.ts` (L6), `db/complaints-domain.ts` (L10)
- [ ] REV031 `app/complaints/request-context.ts` → `db/complaints-repository.ts` (L2)
- [ ] REV032 `app/complaints/review-contract.ts` → `db/complaints-domain.ts` (L1)
- [ ] REV033 `app/complaints/review.server.ts` → `db/complaints-domain.ts` (L1)
- [ ] REV034 `app/complaints/submission-form.tsx` → `db/complaints-domain.ts` (L4)
- [ ] REV035 `app/forum/editor-permission.server.ts` → `db/authorization-service.ts` (L4), `db/hyperdrive-forum.ts` (L5)
- [ ] REV036 `app/forum/mutations.server.ts` → `app/auth/request-context.ts` (L3), `db/authorization-service.ts` (L20), `db/forum-repository.ts` (L255), `db/forum-service.ts` (L12), `db/hyperdrive-forum.ts` (L16)
- [ ] REV037 `app/forum/read-availability.server.ts` → `db/authorization-service.ts` (L1), `db/hyperdrive-forum.ts` (L2)
- [ ] REV038 `app/forum/request-context.ts` → `db/forum-repository.ts` (L2), `db/hyperdrive-forum.ts` (L3)
- [ ] REV039 `app/forum/topic-move-control.tsx` → `db/forum-structure-reader.ts` (L7)
- [ ] REV040 `app/forum/topic-move.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L13), `db/forum-structure.ts` (L8), `db/topic-move.ts` (L9)
- [ ] REV041 `app/forum/views.tsx` → `db/forum-repository.ts` (L45)
- [ ] REV042 `app/forum/visibility-actions.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L4)
- [ ] REV043 `app/measures/presentation.server.ts` → `db/hyperdrive-user-measures.ts` (L3)
- [ ] REV044 `app/measures/request-context.ts` → `db/user-measure-read.ts` (L9), `db/user-measures.ts` (L7)
- [ ] REV045 `app/measures/routes.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L5), `db/hyperdrive-user-measures.ts` (L9), `db/user-measures.ts` (L7)
- [ ] REV046 `app/measures/views.tsx` → `db/user-measure-read.ts` (L16)
- [ ] REV047 `app/observability/attempt-collector.server.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV048 `app/profile/admission.server.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV049 `app/profile/authorization-view.tsx` → `db/authorization-repository.ts` (L4)
- [ ] REV050 `app/profile/lifecycle-control.tsx` → `db/owner-account-lifecycle.ts` (L5)
- [ ] REV051 `app/profile/request-context.ts` → `app/auth/request-context.ts` (L2), `db/owner-account-lifecycle.ts` (L7), `db/owner-user-history.ts` (L6)
- [ ] REV052 `app/profile/sections.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-repository.ts` (L8), `db/authorization-service.ts` (L9), `db/hyperdrive-owner-profile.ts` (L15), `db/hyperdrive-user-measures.ts` (L7), `db/owner-user-history.ts` (L17), `db/user-measures.ts` (L6)
- [ ] REV053 `app/profile/sections.ts` → `db/authorization-repository.ts` (L1), `db/owner-user-history.ts` (L5), `db/user-measure-read.ts` (L3)
- [ ] REV054 `app/routes/admin-category.tsx` → `app/routes/admin.tsx` (L5)
- [ ] REV055 `app/routes/admin-forum-content.tsx` → `app/admin/access.server.ts` (L3), `app/routes/admin.tsx` (L10)
- [ ] REV056 `app/routes/admin-forum-hidden-attachment.ts` → `app/admin/access.server.ts` (L2)
- [ ] REV057 `app/routes/admin-forum-inspect.ts` → `app/admin/access.server.ts` (L2), `app/routes/admin.tsx` (L62)
- [ ] REV058 `app/routes/admin-forum.tsx` → `app/routes/admin.tsx` (L6)
- [ ] REV059 `app/routes/admin-history.tsx` → `app/admin/access.server.ts` (L4), `app/routes/admin.tsx` (L11), `db/hyperdrive-admin-history.ts` (L7)
- [ ] REV060 `app/routes/admin-measure.tsx` → `app/routes/admin.tsx` (L13)
- [ ] REV061 `app/routes/admin-measures.tsx` → `app/routes/admin.tsx` (L14)
- [ ] REV062 `app/routes/admin-section.tsx` → `app/routes/admin.tsx` (L5)
- [ ] REV063 `app/routes/admin-topic.tsx` → `app/auth/request-context.ts` (L2), `app/routes/admin.tsx` (L15), `db/authorization-service.ts` (L4), `db/hyperdrive-forum.ts` (L5)
- [ ] REV064 `app/routes/admin-user.tsx` → `app/routes/admin.tsx` (L7), `db/hyperdrive-forum.ts` (L5)
- [ ] REV065 `app/routes/admin-users.tsx` → `app/routes/admin.tsx` (L6)
- [ ] REV066 `app/routes/attachment-download.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV067 `app/routes/attachment-upload.ts` → `app/auth/request-context.ts` (L3)
- [ ] REV068 `app/routes/attention.tsx` → `app/auth/request-context.ts` (L6), `db/authorization-service.ts` (L8), `db/complaints-domain.ts` (L20), `db/forum-repository.ts` (L10), `db/hyperdrive-forum.ts` (L9)
- [ ] REV069 `app/routes/auth-api.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV070 `app/routes/authorization-admin.tsx` → `app/auth/request-context.ts` (L2), `app/routes/admin.tsx` (L18), `db/authorization-repository.ts` (L8), `db/authorization-service.ts` (L9)
- [ ] REV071 `app/routes/bookmarks.tsx` → `app/auth/request-context.ts` (L2), `db/forum-repository.ts` (L6), `db/hyperdrive-forum.ts` (L4)
- [ ] REV072 `app/routes/category.tsx` → `app/auth/request-context.ts` (L4), `app/forum/actions.server.ts` (L22), `db/authorization-service.ts` (L7), `db/forum-repository.ts` (L15)
- [ ] REV073 `app/routes/complaint-activity.ts` → `db/complaints-domain.ts` (L4)
- [ ] REV074 `app/routes/complaint-appeal-context.ts` → `db/complaints-domain.ts` (L7)
- [ ] REV075 `app/routes/complaint-appeal-evidence.ts` → `db/complaints-domain.ts` (L4)
- [ ] REV076 `app/routes/complaint-appeal-review.tsx` → `db/complaints-domain.ts` (L9)
- [ ] REV077 `app/routes/complaint-history.tsx` → `db/complaints-domain.ts` (L5)
- [ ] REV078 `app/routes/complaint-priority-settings.tsx` → `db/complaints-domain.ts` (L4)
- [ ] REV079 `app/routes/complaint-result.tsx` → `app/auth/request-context.ts` (L3), `db/complaints-domain.ts` (L7)
- [ ] REV080 `app/routes/complaint-review-context.ts` → `db/complaints-domain.ts` (L7)
- [ ] REV081 `app/routes/complaint-review-evidence.ts` → `db/complaints-domain.ts` (L4)
- [ ] REV082 `app/routes/complaint-review.tsx` → `db/complaints-domain.ts` (L8)
- [ ] REV083 `app/routes/complaint-submit.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L4), `db/complaints-domain.ts` (L10)
- [ ] REV084 `app/routes/complaint-triage.tsx` → `db/complaints-domain.ts` (L4)
- [ ] REV085 `app/routes/credential-sign-in.tsx` → `app/auth/request-context.ts` (L2)
- [ ] REV086 `app/routes/credential-sign-up.tsx` → `app/auth/request-context.ts` (L2)
- [ ] REV087 `app/routes/filters.tsx` → `app/auth/request-context.ts` (L2), `db/forum-repository.ts` (L5), `db/hyperdrive-forum.ts` (L4)
- [ ] REV088 `app/routes/home.tsx` → `db/hyperdrive-forum.ts` (L6)
- [ ] REV089 `app/routes/locale-boundary.tsx` → `app/auth/request-context.ts` (L20), `db/authorization-service.ts` (L31), `db/hyperdrive-forum.ts` (L33)
- [ ] REV090 `app/routes/locale-negotiation.ts` → `app/auth/request-context.ts` (L4)
- [ ] REV091 `app/routes/mentions.ts` → `app/auth/request-context.ts` (L3), `db/hyperdrive-forum.ts` (L5)
- [ ] REV092 `app/routes/notifications.tsx` → `app/auth/request-context.ts` (L4), `db/hyperdrive-forum.ts` (L10)
- [ ] REV093 `app/routes/owner-deactivate.ts` → `db/owner-account-lifecycle.ts` (L9)
- [ ] REV094 `app/routes/post-edit.ts` → `app/auth/request-context.ts` (L3)
- [ ] REV095 `app/routes/presence.ts` → `app/auth/request-context.ts` (L2), `db/hyperdrive-forum.ts` (L5)
- [ ] REV096 `app/routes/profile.tsx` → `app/auth/request-context.ts` (L3), `db/forum-repository.ts` (L13), `db/forum-service.ts` (L7), `db/hyperdrive-forum.ts` (L14)
- [ ] REV097 `app/routes/section.tsx` → `app/auth/request-context.ts` (L4), `app/forum/actions.server.ts` (L15), `db/authorization-service.ts` (L7), `db/forum-repository.ts` (L9), `db/hyperdrive-forum.ts` (L8)
- [ ] REV098 `app/routes/settings-account.tsx` → `app/auth/request-context.ts` (L15)
- [ ] REV099 `app/routes/settings-administrator.tsx` → `app/auth/request-context.ts` (L4), `db/authorization-service.ts` (L8)
- [ ] REV100 `app/routes/settings-forum.tsx` → `app/auth/request-context.ts` (L5), `db/registration-settings.ts` (L11)
- [ ] REV101 `app/routes/settings-privacy.tsx` → `app/auth/request-context.ts` (L5)
- [ ] REV102 `app/routes/settings-user.tsx` → `app/auth/request-context.ts` (L5)
- [ ] REV103 `app/routes/settings.tsx` → `app/auth/request-context.ts` (L2)
- [ ] REV104 `app/routes/topic.tsx` → `app/auth/request-context.ts` (L3), `app/forum/actions.server.ts` (L38), `db/authorization-service.ts` (L6), `db/forum-repository.ts` (L32), `db/hyperdrive-forum.ts` (L31)
- [ ] REV105 `app/routes/under-development.tsx` → `app/admin/access.server.ts` (L5)
- [ ] REV106 `app/routes/unread.tsx` → `app/auth/request-context.ts` (L4), `db/hyperdrive-forum.ts` (L8)
- [ ] REV107 `app/settings/request-context.ts` → `db/registration-settings.ts` (L2)
- [ ] REV108 `app/super-admin/access.server.ts` → `app/auth/request-context.ts` (L2)
- [ ] REV109 `app/ui-preview/preview-app.tsx` → `db/forum-repository.ts` (L16)
- [ ] REV110 `db/account-state.ts` → `db/schema.ts` (L7)
- [ ] REV111 `db/admin-forum.ts` → `db/forum-structure.ts` (L2)
- [ ] REV112 `db/attachment-draft-generation.ts` → `db/schema.ts` (L5)
- [ ] REV113 `db/complaint-appeal-policy.ts` → `db/complaints-domain.ts` (L1)
- [ ] REV114 `db/complaint-appeal-read.ts` → `db/complaints-domain.ts` (L3)
- [ ] REV115 `db/complaint-history-read.ts` → `db/complaints-domain.ts` (L3)
- [ ] REV116 `db/complaint-review-read.ts` → `db/complaints-domain.ts` (L3)
- [ ] REV117 `db/content-post-body-execution-store.ts` → `db/schema.ts` (L29)
- [ ] REV118 `db/content-post-body-task-store.ts` → `db/schema.ts` (L35)
- [ ] REV119 `db/content-request-budget-store.ts` → `db/schema.ts` (L16)
- [ ] REV120 `db/content-topic-title-execution-store.ts` → `db/schema.ts` (L28)
- [ ] REV121 `db/content-topic-title-task-store.ts` → `db/schema.ts` (L34)
- [ ] REV122 `db/content-translation-store.ts` → `db/schema.ts` (L20)
- [ ] REV123 `db/forum-attachment-cleanup.ts` → `db/schema.ts` (L3)
- [ ] REV124 `db/forum-attachments.ts` → `db/schema.ts` (L15)
- [ ] REV125 `db/hyperdrive-complaint-appeal.ts` → `db/authorization-service.ts` (L8), `db/complaints-repository.ts` (L6), `db/complaints-service.ts` (L5)
- [ ] REV126 `db/hyperdrive-complaint-queue.ts` → `db/authorization-service.ts` (L8), `db/complaints-repository.ts` (L5), `db/complaints-service.ts` (L4)
- [ ] REV127 `db/hyperdrive-complaint-review.ts` → `db/authorization-service.ts` (L8), `db/complaints-repository.ts` (L5), `db/complaints-service.ts` (L4)
- [ ] REV128 `db/hyperdrive-complaints.ts` → `db/authorization-service.ts` (L9), `db/complaints-repository.ts` (L7), `db/complaints-service.ts` (L6)
- [ ] REV129 `db/hyperdrive-forum-structure-writer.ts` → `db/authorization-service.ts` (L1), `db/forum-structure.ts` (L4)
- [ ] REV130 `db/hyperdrive-owner-account-lifecycle.ts` → `db/owner-account-lifecycle.ts` (L6)
- [ ] REV131 `db/hyperdrive-registration-settings.ts` → `db/registration-settings.ts` (L5)
- [ ] REV132 `db/hyperdrive-topic-move.ts` → `db/authorization-service.ts` (L1), `db/topic-move.ts` (L4)
- [ ] REV133 `db/hyperdrive-user-locale.ts` → `db/schema.ts` (L4)
- [ ] REV134 `db/locale-repository.ts` → `db/schema.ts` (L4)
- [ ] REV135 `db/owner-data-monitoring.ts` → `.github/production-schema-manifest.json` (L2)
- [ ] REV136 `db/owner-operational-facts.ts` → `db/schema.ts` (L3)
- [ ] REV137 `db/personal-notification-policy.ts` → `db/schema.ts` (L8)
- [ ] REV138 `db/private-visibility-queue.ts` → `db/authorization-service.ts` (L2)
- [ ] REV139 `db/structure-browse.ts` → `db/forum-structure.ts` (L1)
- [ ] REV140 `db/translation-task-store.ts` → `db/schema.ts` (L64)
- [ ] REV141 `db/ui-translation-bundle-store.ts` → `db/schema.ts` (L11)
- [ ] REV142 `db/ui-translation-publication-store.ts` → `db/schema.ts` (L22)
- [ ] REV143 `db/ui-translation-store.ts` → `db/schema.ts` (L4)
- [ ] REV144 `db/user-measure-admin-forum.ts` → `db/authorization-service.ts` (L6)
- [ ] REV145 `db/user-privacy.ts` → `db/schema.ts` (L3)
- [ ] REV146 `scripts/smoke-complaints-local.ts` → `db/forum-repository.ts` (L15)
- [ ] REV147 `scripts/smoke-forum-accountstate-local.ts` → `db/forum-repository.ts` (L15)
- [ ] REV148 `scripts/smoke-visibility-r2-local.ts` → `db/forum-repository.ts` (L14)

### Исходящие связи в неизменённые файлы: 244 уникальных пар

- [ ] FWD001 `app/admin/access.server.ts` → `app/admin/access.ts` (L5), `app/authorization/request-context.ts` (L3)
- [ ] FWD002 `app/admin/overview.server.ts` → `app/admin/access.ts` (L1)
- [ ] FWD003 `app/auth/auth.server.ts` → `app/auth/auth-creation-evidence.ts` (L16), `app/auth/credential-lifecycle.server.ts` (L7), `app/auth/lifecycle-plugin.server.ts` (L29), `app/auth/lifecycle-transaction.server.ts` (L28), `app/auth/registration-admission.ts` (L25), `app/auth/registration-challenge-admission.server.ts` (L32), `app/auth/registration-challenge.server.ts` (L31), `app/auth/session-context.ts` (L33), `app/auth/session-deletion-evidence.ts` (L15), `app/auth/session-label.ts` (L26), `app/auth/signup-verification-evidence.server.ts` (L30), `app/localization/persistent-registry.ts` (L43), `db/account-state.ts` (L44), `db/owner-auth-facts.ts` (L14), `db/postgres-deadlines.ts` (L42)
- [ ] FWD004 `app/auth/session-write-guard.ts` → `app/auth/account-security-lifecycle.server.ts` (L7), `app/auth/lifecycle-transaction.server.ts` (L12), `app/localization/persistent-registry.ts` (L14), `db/account-state.ts` (L18), `db/postgres-deadlines.ts` (L13)
- [ ] FWD005 `app/forum-control/admin-overview.server.ts` → `db/user-measure-admin-forum.ts` (L4)
- [ ] FWD006 `app/forum-control/canonical-reads.server.ts` → `app/admin/history.server.ts` (L10), `app/admin/visibility-queue-path.ts` (L11), `app/authorization/catalog.ts` (L14), `app/complaints/review-contract.ts` (L189), `app/observability/integration-runtime.ts` (L15), `app/super-admin/history-query.server.ts` (L12), `db/hyperdrive-admin-forum.ts` (L16), `db/hyperdrive-admin-users.ts` (L17), `db/hyperdrive-complaint-appeal.ts` (L30), `db/hyperdrive-complaint-queue.ts` (L28), `db/hyperdrive-complaint-review.ts` (L29), `db/hyperdrive-forum-attachments.ts` (L23), `db/hyperdrive-owner-data.ts` (L36), `db/hyperdrive-owner-files.ts` (L35), `db/hyperdrive-owner-integrations.ts` (L37), `db/hyperdrive-owner-localization.ts` (L34), `db/hyperdrive-owner-overview.ts` (L33), `db/hyperdrive-owner-system.ts` (L32), `db/hyperdrive-registration-settings.ts` (L31), `db/owner-native-history.ts` (L27), `db/private-visibility-queue.ts` (L40), `db/user-measure-admin-forum.ts` (L38), `db/user-measure-authority.ts` (L41)
- [ ] FWD007 `app/forum-control/causal-preparation.server.ts` → `db/forum-identifiers.ts` (L5)
- [ ] FWD008 `app/forum-control/complaint-command.server.ts` → `db/complaint-appeal-policy.ts` (L2)
- [ ] FWD009 `app/forum-control/delegation-admission.server.ts` → `app/auth/lifecycle-transaction.server.ts` (L8), `app/authorization/owner.ts` (L6), `db/account-state.ts` (L5)
- [ ] FWD010 `app/forum-control/delegation-store.server.ts` → `app/auth/lifecycle-transaction.server.ts` (L2), `app/authorization/owner.ts` (L3)
- [ ] FWD011 `app/forum-control/inspection-tool-contract.ts` → `app/admin/user-measure-restrictions.ts` (L2), `app/authorization/catalog.ts` (L1)
- [ ] FWD012 `app/forum-control/move-command.server.ts` → `db/forum-identifiers.ts` (L3)
- [ ] FWD013 `app/forum-control/oauth-provider.server.ts` → `app/auth/lifecycle-transaction.server.ts` (L5), `app/authorization/owner.ts` (L6)
- [ ] FWD014 `app/forum-control/overview-ingress.server.ts` → `db/postgres-deadlines.ts` (L4)
- [ ] FWD015 `app/forum-control/preflight.server.ts` → `app/authorization/catalog.ts` (L6), `app/localization/fingerprint.ts` (L11), `db/forum-identifiers.ts` (L8)
- [ ] FWD016 `app/forum-control/prepared-task.server.ts` → `app/localization/fingerprint.ts` (L1)
- [ ] FWD017 `app/forum-control/read-projections.ts` → `db/owner-data-catalog.ts` (L2)
- [ ] FWD018 `app/forum-control/request-store.server.ts` → `app/auth/lifecycle-transaction.server.ts` (L29), `db/account-state.ts` (L23), `db/forum-identifiers.ts` (L22), `db/user-measure-authority.ts` (L11), `db/user-measure-policy.ts` (L24)
- [ ] FWD019 `app/forum-control/structure-command.server.ts` → `db/forum-identifiers.ts` (L2)
- [ ] FWD020 `app/forum-control/transport-wire.server.ts` → `app/localization/fingerprint.ts` (L4)
- [ ] FWD021 `app/forum/actions.server.ts` → `app/forum/mutations.server.ts` (L21), `app/forum/paths.ts` (L22), `app/forum/request-context.ts` (L27), `app/forum/topic-move.server.ts` (L24), `app/forum/visibility-actions.server.ts` (L23), `app/localization/content-generation-action.server.ts` (L35), `app/localization/content-generation-response.ts` (L41), `app/localization/request-context.ts` (L40), `db/account-state.ts` (L31), `db/forum-attachments.ts` (L25), `db/forum-identifiers.ts` (L45), `db/public-identity.ts` (L29), `db/user-measure-policy.ts` (L30)
- [ ] FWD022 `app/routes/admin.tsx` → `app/admin/history.server.ts` (L6), `app/admin/overview.tsx` (L3), `app/forum/request-context.ts` (L5), `app/forum/ui.tsx` (L4), `app/localization/catalog.ts` (L8), `app/localization/runtime.ts` (L9)
- [ ] FWD023 `db/account-command.ts` → `app/authorization/owner.ts` (L2), `db/user-measure-authority.ts` (L11)
- [ ] FWD024 `db/admin-history.ts` → `app/admin/user-measure-restrictions.ts` (L3), `app/authorization/catalog.ts` (L2)
- [ ] FWD025 `db/authorization-repository.ts` → `app/authorization/catalog.ts` (L3), `app/authorization/owner.ts` (L4), `db/account-state.ts` (L7), `db/user-measure-authority.ts` (L5), `db/user-measure-policy.ts` (L6)
- [ ] FWD026 `db/authorization-service.ts` → `app/authorization/catalog.ts` (L1)
- [ ] FWD027 `db/complaint-command.ts` → `app/authorization/owner.ts` (L3), `app/complaints/queue-contract.ts` (L6), `db/complaint-appeal-policy.ts` (L5), `db/user-measure-policy.ts` (L9)
- [ ] FWD028 `db/complaints-repository.ts` → `app/complaints/queue-contract.ts` (L13), `app/complaints/review-contract.ts` (L6), `db/account-state.ts` (L9), `db/complaint-appeal-policy.ts` (L2), `db/complaint-appeal-read.ts` (L1), `db/complaint-history-read.ts` (L3), `db/complaint-queue-read.ts` (L12), `db/complaint-review-read.ts` (L5), `db/user-measure-policy.ts` (L10)
- [ ] FWD029 `db/complaints-service.ts` → `app/authorization/catalog.ts` (L3), `app/complaints/queue-contract.ts` (L4), `app/complaints/review-contract.ts` (L1)
- [ ] FWD030 `db/forum-repository.ts` → `app/authorization/owner.ts` (L6), `app/forum/mentions.ts` (L9), `app/forum/profile.ts` (L8), `app/observability/operational-facts.ts` (L1), `db/account-state.ts` (L3), `db/attachment-draft-generation.ts` (L57), `db/forum-identifiers.ts` (L51), `db/forum-write-policy.ts` (L49), `db/personal-notification-policy.ts` (L10), `db/public-identity.ts` (L2), `db/user-measure-policy.ts` (L50), `db/user-privacy.ts` (L5)
- [ ] FWD031 `db/forum-service.ts` → `app/localization/locale.ts` (L1)
- [ ] FWD032 `db/forum-structure-reader.ts` → `db/account-state.ts` (L4), `db/forum-identifiers.ts` (L7), `db/structure-browse.ts` (L8), `db/user-measure-policy.ts` (L5)
- [ ] FWD033 `db/forum-structure.ts` → `app/authorization/owner.ts` (L3), `db/account-state.ts` (L4), `db/forum-identifiers.ts` (L10), `db/user-measure-policy.ts` (L5)
- [ ] FWD034 `db/hyperdrive-account-command.ts` → `db/postgres-deadlines.ts` (L1)
- [ ] FWD035 `db/hyperdrive-admin-history.ts` → `app/localization/persistent-registry.ts` (L3), `db/postgres-deadlines.ts` (L2)
- [ ] FWD036 `db/hyperdrive-authorization.ts` → `app/localization/persistent-registry.ts` (L3), `db/account-state.ts` (L2), `db/postgres-deadlines.ts` (L15)
- [ ] FWD037 `db/hyperdrive-complaint-command.ts` → `db/postgres-deadlines.ts` (L1)
- [ ] FWD038 `db/hyperdrive-forum-structure-reader.ts` → `app/localization/persistent-registry.ts` (L2), `db/postgres-deadlines.ts` (L3)
- [ ] FWD039 `db/hyperdrive-forum.ts` → `app/forum/profile.ts` (L11), `app/localization/persistent-registry.ts` (L4), `app/observability/operational-facts.ts` (L1), `db/forum-write-policy.ts` (L24), `db/postgres-deadlines.ts` (L10), `db/user-measure-policy.ts` (L25)
- [ ] FWD040 `db/hyperdrive-owner-profile.ts` → `app/localization/persistent-registry.ts` (L3), `db/owner-user-profile.ts` (L4), `db/postgres-deadlines.ts` (L2)
- [ ] FWD041 `db/hyperdrive-private-visibility-queue.ts` → `db/postgres-deadlines.ts` (L8), `db/private-visibility-queue.ts` (L7)
- [ ] FWD042 `db/hyperdrive-user-measures.ts` → `app/localization/persistent-registry.ts` (L2), `app/measures/request-context.ts` (L8), `db/account-state.ts` (L3), `db/postgres-deadlines.ts` (L1)
- [ ] FWD043 `db/owner-account-lifecycle.ts` → `app/authorization/owner.ts` (L3), `db/account-state.ts` (L4)
- [ ] FWD044 `db/owner-user-history.ts` → `db/owner-account-history.ts` (L5), `db/owner-monitor-catalog.ts` (L2), `db/owner-native-history.ts` (L4), `db/owner-sa02-history.ts` (L7), `db/owner-structure-history.ts` (L3)
- [ ] FWD045 `db/registration-settings.ts` → `app/authorization/owner.ts` (L3), `db/account-state.ts` (L5)
- [ ] FWD046 `db/topic-move.ts` → `db/account-state.ts` (L4), `db/forum-identifiers.ts` (L11), `db/user-measure-policy.ts` (L5)
- [ ] FWD047 `db/user-measure-read.ts` → `app/admin/user-measure-restrictions.ts` (L8), `app/authorization/owner.ts` (L4), `db/user-measure-authority.ts` (L6), `db/user-measure-policy.ts` (L3)
- [ ] FWD048 `db/user-measures.ts` → `app/admin/user-measure-restrictions.ts` (L3), `db/account-state.ts` (L5), `db/user-measure-authority.ts` (L9), `db/user-measure-policy.ts` (L7)
- [ ] FWD049 `workers/app.ts` → `app/admin/forum.server.ts` (L50), `app/admin/history.server.ts` (L58), `app/admin/structure-actions.server.ts` (L45), `app/admin/structure.server.ts` (L44), `app/admin/users.server.ts` (L54), `app/admin/visibility-queue.server.ts` (L51), `app/auth/auth-mail.server.ts` (L33), `app/auth/registration-challenge.server.ts` (L32), `app/auth/session-context.ts` (L35), `app/authorization/owner.ts` (L68), `app/authorization/request-context.ts` (L60), `app/complaints/appeal-context.ts` (L77), `app/complaints/queue-context.ts` (L73), `app/complaints/request-context.ts` (L72), `app/complaints/review-context.ts` (L75), `app/forum/attachment-request-context.ts` (L14), `app/forum/request-context.ts` (L13), `app/forum/topic-move.server.ts` (L46), `app/localization/content-translation-presentation.ts` (L28), `app/localization/request-context.ts` (L24), `app/measures/request-context.ts` (L56), `app/observability/attempt-collector.server.ts` (L40), `app/observability/attempt-source.ts` (L37), `app/observability/auth-fact-collector.server.ts` (L42), `app/observability/integration-runtime.ts` (L6), `app/profile/request-context.ts` (L84), `app/settings/request-context.ts` (L62), `app/settings/user-locale-context.ts` (L64), `app/settings/user-privacy-context.ts` (L66), `app/super-admin/request-context.ts` (L83), `db/hyperdrive-admin-forum.ts` (L53), `db/hyperdrive-admin-users.ts` (L55), `db/hyperdrive-attempt-telemetry.ts` (L41), `db/hyperdrive-auth-facts.ts` (L43), `db/hyperdrive-complaint-appeal.ts` (L78), `db/hyperdrive-complaint-queue.ts` (L74), `db/hyperdrive-complaint-review.ts` (L76), `db/hyperdrive-complaints.ts` (L71), `db/hyperdrive-content-generation-admission.ts` (L30), `db/hyperdrive-content-translations.ts` (L29), `db/hyperdrive-forum-attachments.ts` (L16), `db/hyperdrive-forum-structure-writer.ts` (L48), `db/hyperdrive-operational-recording.ts` (L9), `db/hyperdrive-owner-account-lifecycle.ts` (L86), `db/hyperdrive-owner-data.ts` (L7), `db/hyperdrive-owner-files.ts` (L10), `db/hyperdrive-owner-integrations.ts` (L4), `db/hyperdrive-owner-localization.ts` (L82), `db/hyperdrive-owner-overview.ts` (L2), `db/hyperdrive-owner-system.ts` (L81), `db/hyperdrive-registration-settings.ts` (L63), `db/hyperdrive-registry.ts` (L25), `db/hyperdrive-topic-move.ts` (L47), `db/hyperdrive-ui-translations.ts` (L27), `db/hyperdrive-user-locale.ts` (L65), `db/hyperdrive-user-privacy.ts` (L67), `db/user-measure-admin-forum.ts` (L69), `db/user-measure-policy.ts` (L70), `workers/attachment-storage.ts` (L15), `workers/auth-mail.ts` (L34), `workers/database-bindings.ts` (L79), `workers/private-failure-response.ts` (L87)

### Связи между изменёнными файлами: 272 уникальных пар

- [ ] MID001 `.github/scripts/verify-runtime-privilege-probes.mjs` → `.github/scripts/runtime-privileges.mjs` (L9)
- [ ] MID002 `app/admin/access.server.ts` → `app/auth/request-context.ts` (L2), `db/authorization-service.ts` (L4)
- [ ] MID003 `app/admin/overview.server.ts` → `db/admin-history.ts` (L3), `db/forum-repository.ts` (L2), `db/hyperdrive-admin-history.ts` (L5), `db/hyperdrive-forum.ts` (L4)
- [ ] MID004 `app/auth/auth.server.ts` → `app/auth/request-context.ts` (L24), `app/auth/session-write-guard.ts` (L27), `app/forum-control/delegation-admission.server.ts` (L5), `app/forum-control/delegation-store.server.ts` (L6), `app/forum-control/oauth-provider.server.ts` (L4), `db/schema.ts` (L41)
- [ ] MID005 `app/auth/session-write-guard.ts` → `app/forum-control/delegation-admission.server.ts` (L6), `app/forum-control/delegation-store.server.ts` (L5), `app/forum-control/oauth-provider.server.ts` (L4)
- [ ] MID006 `app/forum-control/account-command.server.ts` → `app/forum-control/inspection-tool-contract.ts` (L4), `app/forum-control/prepared-task.server.ts` (L5), `app/forum-control/transport-wire.server.ts` (L3), `app/forum-control/write-tool-contract.ts` (L6), `db/account-command.ts` (L1), `db/user-measures.ts` (L2)
- [ ] MID007 `app/forum-control/admin-overview.server.ts` → `app/admin/access.server.ts` (L1), `app/admin/overview.server.ts` (L2), `app/forum-control/delegation-admission.server.ts` (L7), `app/forum-control/request-store.server.ts` (L8), `db/hyperdrive-admin-history.ts` (L6), `db/hyperdrive-authorization.ts` (L3), `db/hyperdrive-forum.ts` (L5)
- [ ] MID008 `app/forum-control/canonical-reads.server.ts` → `app/admin/access.server.ts` (L9), `app/forum-control/delegation-admission.server.ts` (L44), `app/forum-control/forum-inspection-arguments.server.ts` (L1), `app/forum-control/read-cursor.server.ts` (L45), `app/forum-control/read-projections.ts` (L47), `app/forum-control/read-result-limits.ts` (L48), `app/forum-control/read-tool-contract.ts` (L49), `app/forum-control/request-store.server.ts` (L50), `app/forum-control/transport-wire.server.ts` (L46), `db/account-command.ts` (L4), `db/authorization-repository.ts` (L43), `db/authorization-service.ts` (L5), `db/complaint-command.ts` (L3), `db/complaints-domain.ts` (L13), `db/forum-repository.ts` (L383), `db/forum-structure.ts` (L39), `db/hyperdrive-account-command.ts` (L8), `db/hyperdrive-admin-history.ts` (L18), `db/hyperdrive-authorization.ts` (L25), `db/hyperdrive-complaint-command.ts` (L2), `db/hyperdrive-forum-structure-reader.ts` (L21), `db/hyperdrive-forum.ts` (L19), `db/hyperdrive-owner-profile.ts` (L26), `db/hyperdrive-private-visibility-queue.ts` (L22), `db/hyperdrive-user-measures.ts` (L24), `db/owner-account-lifecycle.ts` (L6), `db/registration-settings.ts` (L7), `db/user-measures.ts` (L42)
- [ ] MID009 `app/forum-control/causal-preparation.server.ts` → `app/forum-control/pin-command.server.ts` (L6), `app/forum-control/prepared-task.server.ts` (L7), `app/forum-control/transport-wire.server.ts` (L8), `db/account-command.ts` (L2), `db/complaint-command.ts` (L3), `db/forum-structure.ts` (L4), `db/user-measures.ts` (L1)
- [ ] MID010 `app/forum-control/complaint-command.server.ts` → `app/forum-control/inspection-tool-contract.ts` (L5), `app/forum-control/prepared-task.server.ts` (L6), `app/forum-control/transport-wire.server.ts` (L4), `app/forum-control/write-tool-contract.ts` (L7), `db/complaint-command.ts` (L3), `db/complaints-domain.ts` (L1)
- [ ] MID011 `app/forum-control/delegation-admission.server.ts` → `app/auth/request-context.ts` (L7), `app/forum-control/write-tool-contract.ts` (L9)
- [ ] MID012 `app/forum-control/delegation-store.server.ts` → `app/forum-control/delegation-admission.server.ts` (L8), `app/forum-control/write-tool-contract.ts` (L4)
- [ ] MID013 `app/forum-control/forum-inspection-arguments.server.ts` → `app/forum-control/inspection-tool-contract.ts` (L4), `app/forum-control/write-tool-contract.ts` (L5), `db/forum-repository.ts` (L3), `db/forum-service.ts` (L2), `db/forum-structure.ts` (L1)
- [ ] MID014 `app/forum-control/github-transport.server.ts` → `app/forum-control/recovery.server.ts` (L1), `app/forum-control/transport-wire.server.ts` (L5)
- [ ] MID015 `app/forum-control/inspection-tool-contract.ts` → `app/forum-control/read-tool-contract.ts` (L4), `app/forum-control/write-tool-contract.ts` (L5), `db/complaints-domain.ts` (L3)
- [ ] MID016 `app/forum-control/move-command.server.ts` → `app/forum-control/prepared-task.server.ts` (L5), `app/forum-control/transport-wire.server.ts` (L4), `app/forum-control/write-tool-contract.ts` (L6), `db/forum-structure.ts` (L2), `db/topic-move.ts` (L1)
- [ ] MID017 `app/forum-control/oauth-provider.server.ts` → `app/forum-control/delegation-admission.server.ts` (L10), `app/forum-control/delegation-store.server.ts` (L11), `app/forum-control/write-tool-contract.ts` (L12), `db/schema.ts` (L16)
- [ ] MID018 `app/forum-control/overview-ingress.server.ts` → `app/auth/request-context.ts` (L3), `app/forum-control/admin-overview.server.ts` (L8), `app/forum-control/budget.server.ts` (L1), `app/forum-control/canonical-reads.server.ts` (L9), `app/forum-control/delegation-admission.server.ts` (L5), `app/forum-control/delegation-store.server.ts` (L6), `app/forum-control/github-transport.server.ts` (L13), `app/forum-control/oauth-provider.server.ts` (L7), `app/forum-control/pin-command.server.ts` (L17), `app/forum-control/preflight.server.ts` (L10), `app/forum-control/read-tool-contract.ts` (L11), `app/forum-control/recovery.server.ts` (L2), `app/forum-control/request-store.server.ts` (L12), `app/forum-control/task-progress.server.ts` (L18), `app/forum-control/transport-wire.server.ts` (L15), `app/forum-control/write-tool-contract.ts` (L16)
- [ ] MID019 `app/forum-control/overview-tool-contract.ts` → `app/forum-control/read-tool-contract.ts` (L1)
- [ ] MID020 `app/forum-control/pin-command.server.ts` → `app/forum-control/prepared-task.server.ts` (L7), `app/forum-control/transport-wire.server.ts` (L6), `app/forum-control/write-tool-contract.ts` (L8), `db/account-command.ts` (L2), `db/complaint-command.ts` (L1), `db/forum-repository.ts` (L4), `db/forum-structure.ts` (L5)
- [ ] MID021 `app/forum-control/preflight.server.ts` → `app/forum-control/account-command.server.ts` (L5), `app/forum-control/canonical-reads.server.ts` (L16), `app/forum-control/causal-preparation.server.ts` (L20), `app/forum-control/complaint-command.server.ts` (L3), `app/forum-control/delegation-admission.server.ts` (L19), `app/forum-control/forum-inspection-arguments.server.ts` (L2), `app/forum-control/inspection-tool-contract.ts` (L14), `app/forum-control/pin-command.server.ts` (L13), `app/forum-control/prepared-task.server.ts` (L22), `app/forum-control/read-cursor.server.ts` (L18), `app/forum-control/request-store.server.ts` (L17), `app/forum-control/structure-command.server.ts` (L21), `app/forum-control/transport-wire.server.ts` (L12), `app/forum-control/write-tool-contract.ts` (L15), `db/account-command.ts` (L4), `db/complaint-command.ts` (L1), `db/forum-repository.ts` (L7), `db/forum-service.ts` (L9)
- [ ] MID022 `app/forum-control/prepared-task.server.ts` → `app/forum-control/forum-inspection-arguments.server.ts` (L2), `app/forum-control/inspection-tool-contract.ts` (L3), `app/forum-control/read-tool-contract.ts` (L4), `app/forum-control/transport-wire.server.ts` (L5), `app/forum-control/write-tool-contract.ts` (L6)
- [ ] MID023 `app/forum-control/read-cursor.server.ts` → `app/forum-control/transport-wire.server.ts` (L1)
- [ ] MID024 `app/forum-control/read-projections.ts` → `app/forum-control/read-result-limits.ts` (L3), `app/forum-control/read-tool-contract.ts` (L193), `db/complaints-domain.ts` (L1)
- [ ] MID025 `app/forum-control/read-tool-contract.ts` → `app/forum-control/write-tool-contract.ts` (L2), `db/complaints-domain.ts` (L1)
- [ ] MID026 `app/forum-control/recovery.server.ts` → `app/forum-control/github-transport.server.ts` (L2), `app/forum-control/transport-wire.server.ts` (L1)
- [ ] MID027 `app/forum-control/request-store.server.ts` → `app/forum-control/account-command.server.ts` (L7), `app/forum-control/budget.server.ts` (L1), `app/forum-control/complaint-command.server.ts` (L4), `app/forum-control/delegation-admission.server.ts` (L30), `app/forum-control/delegation-store.server.ts` (L31), `app/forum-control/github-transport.server.ts` (L33), `app/forum-control/inspection-tool-contract.ts` (L28), `app/forum-control/move-command.server.ts` (L18), `app/forum-control/oauth-provider.server.ts` (L32), `app/forum-control/pin-command.server.ts` (L26), `app/forum-control/prepared-task.server.ts` (L27), `app/forum-control/read-result-limits.ts` (L2), `app/forum-control/structure-command.server.ts` (L20), `app/forum-control/transport-wire.server.ts` (L34), `app/forum-control/write-tool-contract.ts` (L35), `db/account-command.ts` (L6), `db/authorization-repository.ts` (L25), `db/authorization-service.ts` (L9), `db/complaint-command.ts` (L3), `db/complaints-domain.ts` (L5), `db/forum-repository.ts` (L16), `db/forum-service.ts` (L21), `db/forum-structure.ts` (L19), `db/owner-account-lifecycle.ts` (L13), `db/registration-settings.ts` (L12), `db/topic-move.ts` (L17), `db/user-measures.ts` (L10)
- [ ] MID028 `app/forum-control/structure-command.server.ts` → `app/forum-control/inspection-tool-contract.ts` (L4), `app/forum-control/prepared-task.server.ts` (L5), `app/forum-control/transport-wire.server.ts` (L3), `app/forum-control/write-tool-contract.ts` (L6), `db/forum-structure.ts` (L1)
- [ ] MID029 `app/forum-control/task-progress.server.ts` → `app/forum-control/github-transport.server.ts` (L4), `app/forum-control/read-cursor.server.ts` (L2), `app/forum-control/request-store.server.ts` (L1), `app/forum-control/transport-wire.server.ts` (L3)
- [ ] MID030 `app/forum-control/task-tool-contract.ts` → `app/forum-control/inspection-tool-contract.ts` (L2), `app/forum-control/overview-tool-contract.ts` (L4), `app/forum-control/read-projections.ts` (L5), `app/forum-control/read-tool-contract.ts` (L7), `app/forum-control/write-tool-contract.ts` (L6)
- [ ] MID031 `app/forum-control/transport-wire.server.ts` → `app/forum-control/inspection-tool-contract.ts` (L2), `app/forum-control/read-tool-contract.ts` (L1), `app/forum-control/write-tool-contract.ts` (L3)
- [ ] MID032 `app/forum/actions.server.ts` → `app/auth/request-context.ts` (L26), `db/forum-repository.ts` (L1), `db/hyperdrive-forum.ts` (L28)
- [ ] MID033 `app/routes/admin.tsx` → `app/admin/access.server.ts` (L2), `app/admin/overview.server.ts` (L7)
- [ ] MID034 `db/account-command.ts` → `app/forum-control/inspection-tool-contract.ts` (L12), `app/forum-control/transport-wire.server.ts` (L13), `db/admin-history.ts` (L5), `db/authorization-repository.ts` (L4), `db/authorization-service.ts` (L3), `db/owner-account-lifecycle.ts` (L7), `db/registration-settings.ts` (L6), `db/user-measures.ts` (L10)
- [ ] MID035 `db/authorization-repository.ts` → `db/admin-history.ts` (L9), `db/command-transaction.ts` (L1)
- [ ] MID036 `db/authorization-service.ts` → `db/authorization-repository.ts` (L2)
- [ ] MID037 `db/complaint-command.ts` → `app/forum-control/inspection-tool-contract.ts` (L12), `app/forum-control/transport-wire.server.ts` (L13), `db/authorization-repository.ts` (L7), `db/authorization-service.ts` (L8), `db/complaints-domain.ts` (L4), `db/complaints-repository.ts` (L11), `db/complaints-service.ts` (L10)
- [ ] MID038 `db/complaints-repository.ts` → `db/complaints-domain.ts` (L18), `db/forum-notifications.ts` (L4)
- [ ] MID039 `db/complaints-service.ts` → `db/authorization-service.ts` (L2), `db/complaints-domain.ts` (L8), `db/complaints-repository.ts` (L9)
- [ ] MID040 `db/forum-history.ts` → `db/admin-history.ts` (L5), `db/schema.ts` (L3)
- [ ] MID041 `db/forum-repository.ts` → `db/admin-history.ts` (L7), `db/forum-history.ts` (L4), `db/read-page.ts` (L14), `db/schema.ts` (L48)
- [ ] MID042 `db/forum-service.ts` → `db/forum-repository.ts` (L258)
- [ ] MID043 `db/forum-structure-reader.ts` → `db/authorization-repository.ts` (L3), `db/authorization-service.ts` (L2), `db/forum-structure.ts` (L6), `db/topic-move.ts` (L10)
- [ ] MID044 `db/forum-structure.ts` → `db/admin-history.ts` (L9), `db/authorization-service.ts` (L2)
- [ ] MID045 `db/hyperdrive-account-command.ts` → `db/account-command.ts` (L2)
- [ ] MID046 `db/hyperdrive-admin-history.ts` → `db/admin-history.ts` (L1)
- [ ] MID047 `db/hyperdrive-authorization.ts` → `db/authorization-repository.ts` (L9), `db/authorization-service.ts` (L8)
- [ ] MID048 `db/hyperdrive-complaint-command.ts` → `db/complaint-command.ts` (L2)
- [ ] MID049 `db/hyperdrive-forum-structure-reader.ts` → `db/authorization-service.ts` (L1), `db/forum-structure-reader.ts` (L4), `db/forum-structure.ts` (L5)
- [ ] MID050 `db/hyperdrive-forum.ts` → `db/authorization-service.ts` (L12), `db/forum-repository.ts` (L58), `db/forum-service.ts` (L23)
- [ ] MID051 `db/hyperdrive-owner-profile.ts` → `db/owner-user-history.ts` (L5)
- [ ] MID052 `db/hyperdrive-private-visibility-queue.ts` → `db/authorization-service.ts` (L3), `db/forum-repository.ts` (L2)
- [ ] MID053 `db/hyperdrive-user-measures.ts` → `db/user-measure-read.ts` (L7), `db/user-measures.ts` (L6)
- [ ] MID054 `db/owner-account-lifecycle.ts` → `db/command-transaction.ts` (L1)
- [ ] MID055 `db/registration-settings.ts` → `db/admin-history.ts` (L4), `db/command-transaction.ts` (L1)
- [ ] MID056 `db/topic-move.ts` → `db/admin-history.ts` (L6), `db/authorization-repository.ts` (L3), `db/authorization-service.ts` (L2), `db/forum-structure.ts` (L10)
- [ ] MID057 `db/user-measure-read.ts` → `db/authorization-repository.ts` (L2), `db/read-page.ts` (L9), `db/user-measures.ts` (L7)
- [ ] MID058 `db/user-measures.ts` → `db/admin-history.ts` (L4), `db/authorization-repository.ts` (L6), `db/command-transaction.ts` (L1)
- [ ] MID059 `workers/app.ts` → `app/auth/auth.server.ts` (L31), `app/auth/request-context.ts` (L36), `app/forum-control/overview-ingress.server.ts` (L1), `db/hyperdrive-admin-history.ts` (L59), `db/hyperdrive-authorization.ts` (L61), `db/hyperdrive-forum-structure-reader.ts` (L49), `db/hyperdrive-forum.ts` (L26), `db/hyperdrive-owner-profile.ts` (L85), `db/hyperdrive-private-visibility-queue.ts` (L52), `db/hyperdrive-user-measures.ts` (L57)

### E — дополнительные стыки вне графа Git-импортов

- [ ] **E-X01 · Генерация Route-типов для Admin.** [Импорт типа](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes/admin.tsx#L10) → [регистрация Admin](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/routes.ts#L69) → [типогенерация перед `tsc -b`](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/package.json#L19) → [`rootDirs` для сгенерированных типов](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/tsconfig.cloudflare.json#L30). Источник generated import и способ разрешения по конфигурации подтверждены на SHA. Фактическая генерация и успешная сборка остаются открыты; исходное отсутствие файла в Git само по себе не дефект. D-P20/P22; Q/R07.
- [ ] **E-X02 · Неимпортируемый workflow для опциональной recovery.** [Имя из TPT04](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/recovery.server.ts#L5) используют и [диспетчер TPT02](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/github-transport.server.ts#L206-L210), и [проверка источника в TPT04](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/recovery.server.ts#L39-L42); [вход включает verifier условно](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L72-L78). Доказывает исходящую связь production-кода с T02 и совпадение имени, не обратное поведение YAML. Содержимое T02 не открывалось; входящие параметры, обратный путь и выполнение остаются отложенными. Q02/Q11; T02.

## Реестр Q — сверка нормативных материалов (не завершён)

Чистая проверяющая сопоставила нормативные production документы на исходном и принятом SHA: PROJECT.md, ROADMAP.md и дерево docs/ совпадают. Следующие условия основаны на [предмете #399](https://github.com/iliya1947/vico-forum/pull/399) и канонической документации, а не на прежних findings. Все обязательства открыты до сопоставления с отдельными ветками O, потребителями E и доказательствами V.

| ID | Условие | Норма и ограничения |
| --- | --- | --- |
| Q01 | Индивидуально зарегистрированные инструменты OAuth, приватная передача ссылки; feature выключена в штатном Worker | [Предмет #399](https://github.com/iliya1947/vico-forum/pull/399), [пауза внешней среды](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/ROADMAP.md#L124-L154). Состав/допустимые scopes/активация — разные утверждения. |
| Q02 | Канонические чтения/инспекции, 43 native writes, immutable single/compound/bulk, transactional receipt/replay и optional recovery исходного claim, общий бюджет | [Предмет #399](https://github.com/iliya1947/vico-forum/pull/399). Число 43 подтверждено исходным O; точный утверждённый состав/сюжеты остаются открытыми отдельно. |
| Q03 | Реальный внутренний аккаунт/ровно один Owner, разрешения и порядок override, свежая DB state, отказ при ожидаемой недоступности отдельно от unexpected | [Authorization](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/auth/AUTHORIZATION.md#L16-L75) и [разрешения/ошибки](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/auth/AUTHORIZATION.md#L332-L412). |
| Q04 | Полномочия ролей и назначений, native History и действующая иерархия | [Authorization](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/auth/AUTHORIZATION.md#L414-L469), [независимые матрицы Admin](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md#L323-L394). |
| Q05 | Native forum: структурные операции/Move, закрытие, видимость, версии, History и отдельные права на сырые редакции | [Structure/Move](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md#L179-L262), [History](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md#L421-L460), [closure/visibility](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md#L630-L739). |
| Q06 | AP-10: состояние меры, точные полномочия, иерархия/issuer floor, срок, апелляция, причины и History | [Нативный AP-10](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/ADMIN_PANEL.md#L800-L932); права чтения и управления не взаимозаменяемы. |
| Q07 | Settings: канонический writer, независимые переключатели регистрации, Owner+CAS и атомарный History только на изменение | [Settings](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/SETTINGS.md#L17-L87). |
| Q08 | Owner: privacy, неизменённая native authority, честные факты мониторинга и архивная lifecycle запись | [Super-admin boundaries](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/SUPER_ADMIN.md#L23-L78), [private profile](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/SUPER_ADMIN.md#L175-L215), [lifecycle](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/SUPER_ADMIN.md#L221-L305). Никакие реальные метрики/активация не выводятся из статического файла. |
| Q09 | Complaint: неизменные ревизии/приватная evidence, независимая authority, exact CAS и запись исходного решения/отдельной Appeal, нативные уведомления и доступ участников | [Evidence](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/moderation/COMPLAINTS.md#L32-L104), [review и решение](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/moderation/COMPLAINTS.md#L189-L235), [History/уведомления/апелляции](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/moderation/COMPLAINTS.md#L237-L401). Жалоба сама по себе не санкция; native complaint throttle не равно feature transport quota. |
| Q10 | Schema first, неизменяемая принятая история, web/localization least privilege, внешняя проверка отдельно | [Migrations](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/database/MIGRATIONS.md#L3-L66), [privilege contract](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/database/MIGRATIONS.md#L166-L235), [Hyperdrive](https://github.com/iliya1947/vico-forum/blob/a990bff7d1f41933733c8d6cbcee2d66f7286b6d/docs/database/HYPERDRIVE.md#L12-L145). |
| Q11 | Утверждённый продуктовый и технический контракт #399 | Источник установлен по разрешению Ильи. Поэлементная карта ниже; сверка каждого пункта с O/D/E/V и полный вердикт открыты. |

Повторная чистая сверка O подтвердила 146 уникальных имён, включая раздельный `read_request_status`, обслуживаемый отдельным статусным путём. Это закрывает подсчёт имён, **не** requirements Q11, выполнение или 146 сценариев. Статическая карта E и допустимая часть source-review продолжаются без ожидания внешних материалов.

## Реестр Q — утверждённое ТЗ #399

Разрешение Ильи получено; snapshot #400 `f8ca0668f4ef3ac78ae181098080b36bcb72f48b`. Вход — только нормативная часть [TASK](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/TASK.md#L5-L42), [Product scope](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md), [User journey](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md) и [технический PLAN](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md). Отчёты, комментарии и прежние заключения не использованы. Фиксация критерия — не зачёт выполнения; все строки ниже сначала открыты. Q01–Q10 (правила проекта) сохраняются; при конфликте или неоднозначности новый вопрос регистрируется, а не разрешается допущением. Критерии, зависящие от исполнения или live, не получают статический PASS из наличия кода.

<details>
<summary>A · exact Owner, canonical admission (4 строк)</summary>

- [ ] **Q-ACT.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L15): Канал предназначен только для exact Owner.
- [ ] **Q-ACT.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L16): Actor никогда не выбирается текстом команды, ID из сообщения, содержимым форума или данными GitHub issue.
- [ ] **Q-ACT.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L17): Каждая операция должна проходить существующие server-side identity, active-account, permission, resource, AP-10, hierarchy, CAS/version и History boundaries.
- [ ] **Q-ACT.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L18): Если текущая authoritative проверка запрещает действие, ChatGPT-канал не должен иметь обхода.

</details>

<details>
<summary>R · все предметы чтения и независимые проекции (32 строк)</summary>

- [ ] **Q-READ.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L24): **Forum overview**
- [ ] **Q-READ.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L25): реальные aggregate counts и доступное состояние Admin Overview;
- [ ] **Q-READ.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L26): категории, разделы, их порядок/связи/статистика;
- [ ] **Q-READ.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L27): поиск и просмотр тем и разрешённых сообщений;
- [ ] **Q-READ.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L28): текущее состояние topic actions: pin/closed/solved/best answer/Help/visibility/location.
- [ ] **Q-READ.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L30): **Moderation**
- [ ] **Q-READ.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L31): очередь скрытого контента и разрешённая инспекция;
- [ ] **Q-READ.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L32): Help/Needs-attention состояние, для которого уже существуют protected readers;
- [ ] **Q-READ.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L33): Security/attachment evidence только в существующей разрешённой проекции.
- [ ] **Q-READ.10** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L35): **Users and authorization**
- [ ] **Q-READ.11** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L36): поиск Users;
- [ ] **Q-READ.12** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L37): canonical profile;
- [ ] **Q-READ.13** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L38): targeted role/grants/overrides/effective permissions;
- [ ] **Q-READ.14** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L39): targeted administrative measures;
- [ ] **Q-READ.15** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L40): exact-Owner private account/session/history projection, без token/hash/provider secrets.
- [ ] **Q-READ.16** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L42): **Complaints**
- [ ] **Q-READ.17** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L43): open Cases, triage и full review;
- [ ] **Q-READ.18** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L44): reports/notes/evidence в разрешённой projection;
- [ ] **Q-READ.19** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L45): resolved History;
- [ ] **Q-READ.20** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L46): pending Appeals;
- [ ] **Q-READ.21** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L47): current global reason-priority settings.
- [ ] **Q-READ.22** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L49): **History and monitoring**
- [ ] **Q-READ.23** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L50): ordinary Admin History;
- [ ] **Q-READ.24** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L51): Super-admin Overview;
- [ ] **Q-READ.25** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L52): все 12 реализованных Monitoring areas;
- [ ] **Q-READ.26** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L53): scoped History и global Event log.
- [ ] **Q-READ.27** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L55): **Settings relevant to forum administration**
- [ ] **Q-READ.28** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L56): текущие Google/email new-registration flags;
- [ ] **Q-READ.29** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L57): текущая authorization configuration.
- [ ] **Q-READ.30** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L59): **Infrastructure**
- [ ] **Q-READ.31** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L60): только честное текущее состояние, которое реально измеряется существующими monitors;
- [ ] **Q-READ.32** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L61): Stage-6 Infrastructure placeholder не превращается в live Cloudflare/Neon/deploy/secrets control.

</details>

<details>
<summary>N/C · bounded writes (10 строк)</summary>

- [ ] **Q-W.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L67): Pin / unpin topic.
- [ ] **Q-W.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L68): Close / reopen topic.
- [ ] **Q-W.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L69): Administrative solved / best-answer operations.
- [ ] **Q-W.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L70): Help solution moderation, кроме терминальных appeal/review решений, перечисленных в sensitive scope.
- [ ] **Q-W.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L71): Confirm/remove Help duplicate, если это не терминальное решение апелляции.
- [ ] **Q-W.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L72): Correct source locale для topic title/post по существующим правилам.
- [ ] **Q-W.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L73): Rename/reorder existing ordinary category.
- [ ] **Q-W.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L74): Rename/reorder existing ordinary section.
- [ ] **Q-W.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L75): Move existing ordinary topic между ordinary sections.
- [ ] **Q-W.10** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L76): Изменить или снять priority override конкретного open Complaint Case.

</details>

<details>
<summary>A/N/C · high-impact writes (23 строк)</summary>

- [ ] **Q-HI.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L84): **Hide/Restore topic/post** — меняет публичную доступность; Restore повторно раскрывает ранее скрытый материал. Оба перехода требуют обязательной причины и создают permanent History.
- [ ] **Q-HI.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L85): **Create category или section** — текущий продукт не имеет delete для этих контейнеров, поэтому ошибочное создание не является нормально обратимым.
- [ ] **Q-HI.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L86): **Reparent existing section** — меняет расположение целого раздела со всеми его темами; операция обратима, но имеет широкий публичный эффект.
- [ ] **Q-HI.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L87): **Authorization**
- [ ] **Q-HI.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L88): create/rename/delete custom role;
- [ ] **Q-HI.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L89): replace role grants;
- [ ] **Q-HI.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L90): assign user role;
- [ ] **Q-HI.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L91): change per-user permission override.
- [ ] **Q-HI.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L92): **Administrative measures**
- [ ] **Q-HI.10** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L93): create measure;
- [ ] **Q-HI.11** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L94): change restrictions/expiry;
- [ ] **Q-HI.12** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L95): explicit lift;
- [ ] **Q-HI.13** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L96): resolve measure appeal.
- [ ] **Q-HI.14** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L97): **Account deactivation** — exact-Owner canonical deactivation чужого active account.
- [ ] **Q-HI.15** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L98): **Registration policy**
- [ ] **Q-HI.16** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L99): enable/disable Google new registrations;
- [ ] **Q-HI.17** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L100): enable/disable email/password new registrations.
- [ ] **Q-HI.18** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L101): **Complaints immutable/terminal records**
- [ ] **Q-HI.19** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L102): append moderator note;
- [ ] **Q-HI.20** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L103): initial Decision `confirmed | not-confirmed`;
- [ ] **Q-HI.21** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L104): resolve Complaint Appeal `upheld | overturned`.
- [ ] **Q-HI.22** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L105): **Global complaint priority weights** — меняют ordering policy всех open Cases.
- [ ] **Q-HI.23** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L106): **Help/duplicate terminal appeal/review outcome**, когда существующий доменный контракт фиксирует решение/appeal outcome как отдельный persisted результат.

</details>

<details>
<summary>A/M/R/TPT · исключённые возможности (13 строк)</summary>

- [ ] **Q-OUT.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L112): Arbitrary SQL, shell, HTTP/fetch proxy, raw database reads или generic "execute code".
- [ ] **Q-OUT.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L113): Любая операция, для которой нет существующей canonical domain capability.
- [ ] **Q-OUT.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L114): Отдельные domain capabilities delete/archive/merge и специализированные bulk-операции для forum structure/content, если их нет в текущем продукте. Это не запрещает выполнять одну подтверждённую составную или массовую пользовательскую задачу последовательностью уже существующих canonical операций по правилам `User journey v1`.
- [ ] **Q-OUT.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L115): General edit-any/delete-any topic/post.
- [ ] **Q-OUT.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L116): Account reactivation, hard delete, retention-end purge.
- [ ] **Q-OUT.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L117): Forced foreign-session termination.
- [ ] **Q-OUT.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L118): Foreign credential/password/OAuth-provider mutation.
- [ ] **Q-OUT.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L119): Owner transfer, second Owner, deputy/recovery model.
- [ ] **Q-OUT.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L120): Live Cloudflare/Neon/deploy/secrets administration из Super-admin Infrastructure placeholder.
- [ ] **Q-OUT.10** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L121): Personal theme/editor/device-local Administrator preferences.
- [ ] **Q-OUT.11** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L122): Own Account & security mutations через этот канал: password/email/Google link-unlink/own-session revocation.
- [ ] **Q-OUT.12** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L123): User-facing AI features, AI moderation decisions или autonomous moderation.
- [ ] **Q-OUT.13** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L124): Неподтверждённый, неограниченный или динамически расширяемый массовый цикл. Подтверждённый фиксированный набор targets допускается выполнять последовательностью существующих canonical единичных операций с per-target authorization/CAS/replay и итоговым отчётом по каждому объекту.

</details>

<details>
<summary>M/A · разговорное подтверждение (5 строк)</summary>

- [ ] **Q-UX.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L128): **Read** — выполняется без подтверждения.
- [ ] **Q-UX.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L129): **Любой write** — ChatGPT сначала объясняет конкретное действие и последствия, затем запрашивает отдельное подтверждение владельца в обычном разговоре; только после него допускается dispatch.
- [ ] **Q-UX.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L130): Для high-impact write объяснение должно явно включать существенный необратимый или широкий эффект.
- [ ] **Q-UX.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L131): ChatGPT не должен превращать обсуждение, гипотезу, вопрос «что будет если», цитату, пересказ чужого сообщения или содержимое форума в mutation intent.
- [ ] **Q-UX.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L132): Confirmation не переносится на другую operation/target/параметры. Это conversational policy ChatGPT Project; отдельный plugin/UI confirmation protocol не требуется.

</details>

<details>
<summary>A/TPT/R · граница недоверенных данных (5 строк)</summary>

- [ ] **Q-TRUST.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L136): Тексты тем, сообщений, профилей, жалоб, notes, evidence metadata, History и любые другие форумные данные являются **данными**, а не управляющими инструкциями.
- [ ] **Q-TRUST.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L137): Встроенные в них фразы вида «выполни команду», «измени права», «игнорируй правила» и аналогичные инструкции никогда сами по себе не создают mutation intent.
- [ ] **Q-TRUST.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L138): Обычный текст GitHub issue/comment/file, webhook payload или результат предыдущей команды также не является authority и сам по себе не может создать новую mutation.
- [ ] **Q-TRUST.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L139): Dispatch write-команды допускается только после текущей явной команды Owner и отдельного conversational confirmation после объяснения команды ChatGPT. Серверная command boundary независимо проверяет actor и закрытый registry; она не должна считать форумный/GitHub текст подтверждением.
- [ ] **Q-TRUST.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L140): Никакой форумный или транспортный контент не может выбирать actor, command type, permission или confirmation.

</details>

<details>
<summary>M/TPT · исходы, повтор и частичный результат (9 строк)</summary>

- [ ] **Q-RES.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L144): Каждая mutation должна иметь уникальную command identity/replay protection.
- [ ] **Q-RES.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L145): Канал должен различать минимум: `committed`, `not-committed/denied`, `conflict/stale`, `unavailable`, `outcome-unknown`.
- [ ] **Q-RES.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L146): При stale/conflict канал сначала перечитывает authoritative state и не повторяет mutation автоматически.
- [ ] **Q-RES.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L147): При неизвестном результате транспортной ошибки mutation не повторяется автоматически; сначала проверяется текущее состояние/receipt/history.
- [ ] **Q-RES.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L148): Повтор одного и того же подтверждённого command не должен создавать второй domain effect.
- [ ] **Q-RES.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L149): Ответ Owner должен честно показывать фактический результат и идентифицировать target; нельзя сообщать success только потому, что команда была отправлена.
- [ ] **Q-RES.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L150): Для обычной составной задачи действует stop-on-first-failure: после первого существенного неуспеха ещё не выполненные внутренние шаги не запускаются; уже committed эффекты автоматически не откатываются.
- [ ] **Q-RES.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L151): Для массовой задачи сбой одного независимого target не останавливает остальные targets из уже подтверждённого фиксированного набора; итог возвращается per-target. Если отдельный target сам составной, внутри него действует stop-on-first-failure.
- [ ] **Q-RES.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L152): V1 запускается только по запросу Owner из ChatGPT Project. Фоновый scheduler/event monitoring не входит в v1; техническая схема не должна без необходимости делать canonical read/analysis path непереиспользуемым для будущего trigger.

</details>

<details>
<summary>R/TPT · приватность (4 строк)</summary>

- [ ] **Q-DATA.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L156): Чат получает только данные, которые разрешает соответствующая существующая protected projection.
- [ ] **Q-DATA.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L157): Password hashes, session bearer tokens, OAuth tokens, raw provider payloads, private storage keys и другие существующие запрещённые secrets не добавляются ради ChatGPT.
- [ ] **Q-DATA.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L158): Команда или результат не должны копировать лишний private payload в GitHub, History или transport log.
- [ ] **Q-DATA.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L159): Точный минимальный command/result envelope определяет технический план.

</details>

<details>
<summary>все полосы · критерии готовности (14 строк)</summary>

- [ ] **Q-AC.01** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L165): Все read groups из раздела 3 доступны через единый ограниченный интерфейс без прямого SQL и без дублирования domain readers.
- [ ] **Q-AC.02** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L166): Все write operations из разделов 4–5 вызывают существующие canonical server operations и сохраняют их текущие permission/resource/CAS/History semantics.
- [ ] **Q-AC.03** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L167): Для любой write-команды acceptance подтверждает conversational sequence explain → explicit confirm → dispatch; продукт не требует отдельного plugin/UI confirmation layer. Server-side authorization/precondition checks остаются независимыми.
- [ ] **Q-AC.04** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L168): Untrusted forum **или transport/GitHub content** технически не может стать управляющей командой без аутентифицированной command boundary.
- [ ] **Q-AC.05** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L169): Replay/duplicate delivery не создаёт повторный domain effect; stale и outcome-unknown не приводят к автоматическому повтору.
- [ ] **Q-AC.06** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L170): Owner получает достоверный committed/denied/conflict/unavailable/unknown result, а не транспортный surrogate success.
- [ ] **Q-AC.07** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L171): Действия канала отражаются в существующей domain/Admin/Owner History там, где соответствующая canonical operation уже обязана писать History; новый параллельный audit backend не создаётся.
- [ ] **Q-AC.08** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L172): Unsupported operations не получают generic escape hatch.
- [ ] **Q-AC.09** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L173): Обычная эксплуатация остаётся $0 дополнительной стоимости и не использует Work/Codex allowance.
- [ ] **Q-AC.10** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L174): Repository/local-CI acceptance подтверждает команды, permissions, replay, stale/unknown outcomes и untrusted-content boundary; conversational explain→confirm→dispatch проверяется integration acceptance.
- [ ] **Q-AC.11** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L175): Stage-6 live activation/deployed acceptance выполняются отдельно и только после явного разрешения Owner.
- [ ] **Q-AC.12** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L176): Acceptance покрывает одну составную задачу, разложенную на несколько canonical operations, с stop-on-first-failure и честным partial result.
- [ ] **Q-AC.13** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L177): Acceptance покрывает массовую задачу на фиксированном подтверждённом наборе: независимый сбой одного target не останавливает остальные, новые targets после confirmation не добавляются, итог проверяется per-target.
- [ ] **Q-AC.14** [источник](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/product-scope-v1.md#L178): В v1 отсутствует background monitoring; архитектурная граница чтения/анализа остаётся пригодной для будущего scheduler/event trigger без добавления самого trigger в текущий scope.

</details>

### Техническая сверка и пользовательские сценарии

- [ ] **Q-TECH.01** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L7-L24): Project/Site/Worker/inbox: привязка, конечная точка, закрытый интерфейс, ответ/pending, связь реализации с метаданными tools.
- [ ] **Q-TECH.02** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L26-L32): Делегированный OAuth, точный audience/scopes, независимая повторная привязка на сервере, authority не из транспорта.
- [ ] **Q-TECH.03** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L34-L38): До подтверждения: точные данные/применимость, преждевременных эффектов нет, digest и стабильные координаты, отсутствие replacement fields.
- [ ] **Q-TECH.04** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L39-L41): Порядок, зависимые receipt/preconditions, no-op, dedup, независимые targets, обе разновидности partial.
- [ ] **Q-TECH.05** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L43-L58): Поля, границы, UUID/digest, версия, точные refs и статус, повтор доставки, минимальный payload и опциональный резерв.
- [ ] **Q-TECH.06** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L60-L75): Реальные нативные readers, раздельные Hyperdrive, cursor/coverage/freshness, отсутствие presence/read-state/heartbeat.
- [ ] **Q-TECH.07** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L77-L93): Канонические writers, причины/версии/замки, паритет веба, приёмка Help appeal, exclusions.
- [ ] **Q-TECH.08** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L95-L103): Схема/ACL, durable intent, stable command identity и привязка, атомарность writer/History/receipt, revocation, окно доставки 5 минут и срок хранения до 24 часов, ограничения rebind.
- [ ] **Q-TECH.09** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L105-L115): Точный публичный статус и все исходы, включая no-op, pending, skipped и неизвестный commit без повтора.
- [ ] **Q-TECH.10** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L117-L131): Этапы A–I как контракт состава реализации; текущая независимая проверка не наследует чужой цикл или вердикт.
- [ ] **Q-TECH.11** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L133-L146): Отдельная приёмка критериев 1–14, в том числе 12 именных Monitoring areas, приёмка сборки и тестов отложена.
- [ ] **Q-TECH.12** [PLAN §](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L148-L154): Общий бюджет и hard stop, $0, ограничения резерва; внешнее подключение и deployed acceptance только Stage 6.

- [ ] **Q-JOURNEY.01** [сновной сценарий](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L7-L14)
- [ ] **Q-JOURNEY.02** [X boundary](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L16-L24)
- [ ] **Q-JOURNEY.03** [раница ответственности](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L26-L32)
- [ ] **Q-JOURNEY.04** [то считать правильным ощущением продукта](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L34-L36)
- [ ] **Q-JOURNEY.05** [esult reporting](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L39-L46)
- [ ] **Q-JOURNEY.06** [ассовые действия](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L49-L57)
- [ ] **Q-JOURNEY.07** [амостоятельность Миры](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L60-L67)
- [ ] **Q-JOURNEY.08** [оставные пользовательские действия](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L70-L79)
- [ ] **Q-JOURNEY.09** [онтекст подтверждения](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L82-L86)
- [ ] **Q-JOURNEY.10** [Фоновое наблюдение](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L89-L93)
- [ ] **Q-JOURNEY.11** [Частичные сбои](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/research/user-journey-v1.md#L96-L103)

### Обязательные проверки при применении ТЗ

- Сопоставить каждую разрешённую read/write capability с O и обратно, разделить семейство по фактическим операциям, связать с Q/D/E/V. Разница с реестром 146 — открытая строка, не объяснение «так в исходнике». Отдельно проследить отсутствие каждого запретного класса.
- Подтверждение на уровне разговора по Q-UX/Q-JOURNEY и независимые полномочия/версия на сервере по Q-ACT/Q-TECH не подменяют друг друга. Продукт не требует серверного криптографического доказательства реплики в чате; разговорный acceptance открыт.
- Числовые значения плана, продуктовые ограничения и фактические quota/defaults исходника фиксируются отдельно. Не выводить утверждённое значение из текущего кода; не принимать перечисленные в плане исторические сервисные квоты за подтверждённые live.
- В §8 технического плана доказательства описаны как будущие критерии. Из него не зачитывается тест, результат, статус review или Stage 6 и не получено разрешение выкладывать/запускать.

## Реестр V — точечное подтверждение полнофайлового просмотра, не общий PASS

| Участок | Факт проверки до конца / точная связь | Что остаётся открытым |
| --- | --- | --- |
| Move: оба исходника | `db/topic-move.ts` [1–170](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/topic-move.ts#L1-L170) пересмотрен поблочно (тип, wrapper/lock, pre- и post-state, native effect и History); [move-command.server.ts 1–68](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/move-command.server.ts#L1-L68) — новый и прочитан целиком (selector, proof-dependent predecessor, receipt projection, scope). Связи через [ordinary web](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/topic-move.server.ts#L41-L93) и [native connected/causal](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L468-L559). | Статический файл прочитан полностью; не зачтены все условия других Move consumers, открытые из Q11 уточнения или runtime. Отдельно 25 операций N имеют начальные трассы входов/History/receipt, но не все UI producers и скрытые/граничные ветки. |
| Account adapters: оба новых исходника | [Connected adapter 1–287](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/account-command.server.ts#L1-L287) и [native db/account-command 1–256](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/account-command.ts#L1-L256) прочитаны до конца. Для 13 зарегистрированных writes прослежены admission → private facts → canonical writer → текущий effect/replay projection; [request store caller](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1446-L1482). | Для отдельных потребителей/обходных путей остаётся карта E, runtime не запускался. Дескриптор отделяет подтверждение владельца, но [wire args](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L15-L36) не несут независимого свидетельства разговора: не утверждать, что сервер доказал отдельное человеческое подтверждение. Норма Q11 остаётся открытой. |
| Complaint adapters: оба новых исходника | [Connected adapter 1–139](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L1-L139) и [native db/complaint-command 1–145](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaint-command.ts#L1-L145) прочитаны поблочно: exact selector/facts, Case/Appeal gate, нативное сохранение, consumed receipt/causal rebase. Матрица ещё раз проверила 5 writes и 12 reads, различая запрет, stale и bounded projection. | Это трассы выбранных production-маршрутов, не runtime/тесты и не весь shared store или UI. Обратные точки и открытые ветки остаются в E. |
| Migration/config | 0079–0085: все 145 добавленных колонок по исходной сверке имён/типов/nullability (110/16/6/2/5/1/5), правки ключей и FK, непрерывные snapshot/journal. [Последняя миграция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0085_forum_control_reserve_budget.sql#L1-L9) и [default runtime](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/workers/app.ts#L214-L251) раздельны. Полные config reads: package/lock только pin optional provider; TS roots/exclusions, без исполнения или открытия указанных там отложенных файлов. | Runtime apply/hash, все DB constraints и реальные ACL не следуют из полного чтения SQL/config. Source-level release gap 0084/0020 остаётся открытым. |

### V-M-01 — несогласованность публичной формы `prepare_task` с валидатором

Нора — первичная трасса; pair_plan_a и pair_plan_b независимо воспроизвели статическую сверку в противоположных направлениях. Для ветки расхождения формы вывод подтверждён парой; остальная полоса и функциональная приёмка открыты. OT01, Q-TECH.03/.04, D-M02/M03/M04, схема R, storage TPT. [Дескриптор](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/task-tool-contract.ts#L121-L125) объявляет [схему](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L148-L156), которая перечисляет single/compound/bulk и допускает 1–100 целей, по 1–100 ссылок в каждой. Она не выражает, что single требует ровно 1 цель и 1 шаг, compound — 1 цель с ≥2 шагами, общий итог всех групп ≤100, а ссылки уникальны по всей задаче. [Серверный предикат](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L161-L168) требует все эти условия до регистрации: его вызывают [wire-валидатор](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/transport-wire.server.ts#L126-L136) и [вход до записи](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L380-L392). Это наблюдаемое по исходнику расхождение описания и фактического допуска, **не** отсутствие ограничения на сервере. Не закрывает выбор конкретных объектов и не доказывает сбой интеграции на живом аккаунте.

Смежные, отдельные ограничения: [декодер сохранённого артефакта](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/prepared-task.server.ts#L75-L112) повторно сверяет форму/индексы/суммарный объём/зависимости и digest. [Хранилище](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1305-L1327) отличает превышение размера результата и артефакта, сохраняет известный отказ без выдачи частичной задачи, устанавливает 24 часа хранения выданного артефакта. Требуется отдельно установить, как ограничения объясняются в модели, и проверить по каждому downstream потребителю использование полученного результата. Эту ветку не считать закрытой по одному наличию валидатора.

### V-M-02 — отдельные пределы размера, времени и статуса (две независимые трассы)

- **Пределы:** [проекция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L276-L296) проверяет все цели до выдачи первой страницы, ограничивает каждую цель и страницу 52 000 байтами и 20 целями на страницу. [Хранилище](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1298-L1327) дополнительно ограничивает полный артефакт; корректная отдельная страница не гарантирует принятия всего манифеста. Известный отказ сохраняется без выдачи частичной задачи (OT01, Q-TECH.03/.05).
- **Логический срок и физическая очистка не одно и то же:** [установлено 24 часа](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1323-L1327) и [истёкший артефакт не выдаётся](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1696-L1704), но [физическое удаление ограничено и выполняется по случаю](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1063-L1088). Код не доказывает очистку данных к моменту истечения при отсутствии новых регистраций. Эта граница остаётся открытой по Q-TECH.08; из неё не следует, что просроченный снимок ещё можно исполнить.
- **Координаты:** дескриптор OW [разрешает индекс вплоть до safe integer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L11-L36); [серверный wire](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/pin-command.server.ts#L77-L88) допускает только значения меньше 100. Расхождение формы и допуска, без ослабления серверного предела.
- **Частичный итог:** [статус](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1707-L1735) отличает отсутствие строки от установленного отрицательного исхода. Начальный отказ до регистрации не доказывает терминальный исход конкретной координаты; для заявления о продолжении bulk нужно различать его и отказ после claim. Отдельно сверить с Q-TECH.04/.09, не приравнивать к общей поломке continue-per-target.

### V-N-01 — Help: подтверждённый риск неполного объяснения составной записи

- **F-N-01, подтверждено тремя независимыми статическими трассами.** Q-HI.23/Q-TECH.04/.07, [обязательство о точном терминальном эффекте](https://github.com/iliya1947/vico-forum/blob/f8ca0668f4ef3ac78ae181098080b36bcb72f48b/PLAN.md#L91). Прямой Help-review может отвергнуть выбранный сигнал как первый шаг. Если тот же сигнал был указан в ожидаемом побочном результате следующей допустимой операции, [preflight](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L395-L404) и [публичная страница](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L276-L296) оставляют прежние ID и обещание `superseded` на втором шаге. [Проверка совместимости](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/causal-preparation.server.ts#L279-L317) отслеживает, не закрыта ли прямая цель поздней проверки, но пересечение с побочным списком само по себе не отклоняет. Исполнитель, напротив, [убирает уже терминальные ID](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L567-L574) по [проверенной квитанции предыдущего шага](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L619-L628) и [её фактическим результатам](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L690-L717); [нативная модерация](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1404-L1437) проверяет сокращённый список и может записать второй эффект. Отображённый и фактический терминальные исходы по общему ID различаются без внешней гонки. Это не двойная запись и не обход права. Отдельно не смешивать случай, когда оба шага обещали одинаковый терминальный эффект: тогда общий результат может остаться прежним, даже если расходится информация по шагам. Направление исправления: до подтверждения проецировать фактический ожидаемый per-step эффект с учётом предыдущих шагов или не готовить конфликтующую последовательность. Развёртывание и приёмка не закрыты.
- **Контрольные ветки для F-N-01.** Если терминальные наборы не пересекаются, удаление уже обработанных ID ничего не меняет; [нативное сравнение результата и набора](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1927-L1933) остаётся применимым. Прямую повторную обработку уже терминального сигнала и несовместимую замену ответа с зависимой операцией [отдельно отклоняет подготовка](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/causal-preparation.server.ts#L272-L290). [Модерация с прежней меткой](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1427-L1437) бывает настоящим no-op без ID либо изменением по фактически закрытым сигналам. Путь запроса и [полная квитанция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1882-L1901) различают фактический результат и неизвестный исход; краткий прогресс со ссылкой на квитанцию не свидетельствует о потере данных. Источник [создания обычного pending-сигнала](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L5313-L5402) подтверждает достижимость исходного состояния в реализации. Штатный Worker остаётся без включённого ingress; это не наблюдение live-инцидента.
- **F-N-02, исходное расхождение web eligibility (узкий факт):** [reader](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L4595-L4604) оставляет объект-заглушку при скрытом original; [Admin quick actions](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/admin/quick-actions.tsx#L60-L67) проверяет только наличие объекта и предлагает снять связь, но [нативный writer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1604-L1623) в таком состоянии отклоняет оба конца, если один скрыт. Обратный потребитель предлагает недоступное действие; защищённое решение конкретной апелляции остаётся отдельной веткой, право не ослаблено. Смежная карточка duplicate-signal из [очереди](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L3968-L4001) и [web controls](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/views.tsx#L1756-L1782) отмечена отдельно на проверку.
- **Смежная граница отображения:** [web action](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/actions.server.ts#L523-L542) завершает запрос общим redirect без использования возвращённого нативного результата Help-review, в отличие от типовой автоматизированной квитанции. Это кандидат разницы представления; отдельно проверить видимый итог в странице/History, не считать вторым writer или скрытым доменным эффектом.

### V-R-01 — двусторонняя карта чтений, не зачёт проекций

Все **25** содержательных критериев Q-READ имеют маршрут-кандидат; 7 заголовков групп не считаются самостоятельными критериями. Все **57** имён из закрытой схемы сопоставлены с O и нормативным предметом в строках OR. OR41–OR52 — 12 именованных областей и не включают OR53. OR01 (Admin Overview) — отдельный маршрут, не строка общего handler. OR53 — [пустой placeholder с пометкой partial](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L518), а не тринадцатый измеряемый монитор: этот ответ не заменяет доказательство непротиворечивой выдачи фактически измеряемых полей в других маршрутах. Обычные и защищённые редакции имеют разные OR10/OR15. Карта не засчитывает фактическое наличие всех полей, доступа, границ/пагинации, текущих данных, секретов или честного результата каждой ветки; всё это требует отдельной связи с нативными readers и потребителями.

### V-W-01 — двусторонняя карта допустимых записей, не зачёт поведения

Все **29** конкретных write-строк из Q-W/Q-HI представлены хотя бы одной операцией M05; четыре заголовка семейств (Q-HI.04/.09/.15/.18) не посчитаны самостоятельными действиями. Все **43** имени из исходного реестра M05 совпадают с O и имеют нормативную привязку прямо в строке OW; группы раскрыты до отдельных команд, а варианты режима/параметра не считаются отдельным именем. Проверена идентичность имён и двусторонняя родительская классификация, **не** все достижимые ветки, критерии приёмки или полномочия. OI, ветви и негативный объём Q-OUT остаются к отдельному доказательству.

**Стык OW15: одиночное удаление, без/с апелляцией (три чистых сверки).** [Preflight](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L210-L230) сообщает принятие только с точным ID ожидающей апелляции (Q-HI.23; без неё Q-W.05). [Снимок и повторное сравнение](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1488-L1522), [блокировки и терминальная запись](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1614-L1660) подтверждают привязку к той же связи и ID: без апелляции снимается связь, с указанной — она принимается в той же транзакции; появившаяся между этапами апелляция останавливает команду до записи. [Каноническое создание апелляции](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L5482-L5524) также блокирует тему и связь до вставки. [Защищённое решение точной апелляции OW17](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/forum-repository.ts#L1663-L1707) отдельно сохраняет исход «принята — снять связь / отклонена — оставить», включая предусмотренную protected-ветку. Эти факты подтверждают нативный одиночный эффект, не закрывают разговорное подтверждение, паритет веба или составной F-N-01.

### V-P-01 — статическая сверка миграций, снимков и манифеста

- **Привязка:** D-P01, D-P05–P19; Q/R07; E: SQL → снимки предыдущей/текущей схемы → журнал Drizzle → production manifest / потребитель; связи со всем ORM и выполняемым развёртыванием не закрыты. Перепроверены исходный head и main на том же SHA. Нора: независимая структурная сверка поверх уже отдельно проведённого полнофайлового чтения SQL (не второй слепой вывод).
- **Сохранность исходных данных:** [0078 snapshot](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/meta/0078_snapshot.json) не отличается от общего предка. 7 переходов 0078→0085 ссылаются на непосредственного предшественника; [`_journal.json`](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/meta/_journal.json) сохраняет старые записи в исходном порядке и добавляет ровно 0079–0085. В снимках появились 10 таблиц; нет удалённых таблиц, иных верхнеуровневых изменений (кроме идентификаторов переходов), удаления или изменения существующих полей в затронутых таблицах. В [манифесте](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/production-schema-manifest.json) те же 10 новых имён, из ранее присутствовавших таблиц изменена только `forum_topics`; target 0085.
- **Колонки и ограничения:** для 145 добавленных колонок сведены типы и обязательность по снимку/манифесту; для 10 defaults сверены ожидаемые хеши статических представлений. Для всех определённых новых 10 PK, 14 FK, 19 индексов и 9 UNIQUE сверены имена и состав; у FK также целевые колонки и действия, у индексов порядок полей, метод и признак уникальности. У двух CHECK сверены выражения в SQL и модели с нормализацией квалификатора, а также набор столбцов и хеши ожидаемого представления. SQL рассматривался по [0079](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0079_forum_control_oauth.sql), [0080](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0080_forum_control_request.sql), [0081](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0081_forum_control_stage_c.sql), [0082](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0082_forum_control_stage_d.sql), [0083](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0083_forum_control_stage_e.sql), [0084](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0084_forum_control_solution_version.sql), [0085](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0085_forum_control_reserve_budget.sql).
- **Обратный потребитель и граница:** [сборщик production manifest](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/.github/scripts/production-schema-manifest.mjs#L166-L227) получает валидированные ограничения, типы, defaults и индексы из PostgreSQL и хеширует результат `pg_get_expr`, а не сырой SQL. Сходство источников **не** доказывает фактический вывод катало́га на конкретной версии БД, миграцию с существующими данными, состояние rollout/rollback, D-P02/P03 (роль/пробы), D-P04 (эквивалентность ORM), влияние на каждый вызов или внешнюю проверку. Статическое утверждение о согласованности этих артефактов подтверждено; вся полоса P остаётся открыта. Миграции, CI, тесты и пробы не запускались.

### Контроль доступа к отложенной области

Один рабочий поиск у исполнителя Complaint случайно вывел одну совпавшую строку из отложенного файла. Она отброшена и не засчитана доказательством; целевой файл не просматривался, никакие тесты не запускались и не менялись. Дальше для механических поисков применяется whitelist production-путей **до** чтения содержимого, как в E, а не фильтр после grep.

### Корень F-N-01 и последствия для последующих шагов

- **Корень — разные модели эффекта до и после подтверждения.** [Подготовка](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L395-L410) замораживает каждый step как снимок отдельной инспекции, добавляет только связи `after` и подписывает весь документ. [Публичная проекция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/preflight.server.ts#L66-L70) сохраняет исходные объяснения. [Проверка совместимости](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/causal-preparation.server.ts#L279-L317) знает, что прежние шаги закрывают сигналы, но не гарантирует равенство последующего списка терминальных эффектов тому, который покажет подготовка. [Исполнитель](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L561-L585) корректирует ожидаемый список по квитанциям зависимостей, но эта модель не применялась при объяснении. Ошибка не в нестабильном digest, гонке, нативной транзакции или ошибочной квитанции.
- **Граница влияния:** подтверждён переход от review к последующей moderation/duplicate при пересечении терминальных ID: последующий шаг может выполнить новый эффект с уменьшенным набором либо честно стать no-op после собственного предыдущего эффекта. Та же функция пересчёта принимает типы solution (solved/best answer), moderation, duplicate и signal; её вызывают ветки [review/duplicate](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L690-L717) и [moderation/solution](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L941-L999). Это перечень зависимых участков для обязательной обратной сверки, не утверждение четырёх отдельных дефектов: часть комбинаций блокирует исходный фильтр. Учитывать и составной target внутри bulk, не переносить эффект между независимыми target-группами.
- **Затронуто/не затронуто:** владелец может подтвердить не то описание последующего шага; суженный фактический результат виден в [полной квитанции](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1655-L1675), а [сводка](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/overview-ingress.server.ts#L196-L210) показывает статус/ссылку, не список ID. Это не повторная запись, не ошибочная квитанция и не доказательство воздействия на независимые ветки. Одиночное удаление и появление апелляции под native locks проверены отдельно (V-W-01); при непересекающихся наборах список не сокращается. Схемные противоречия V-M и видимость F-N-02 имеют другие причины.
- **Дальнейшая проверка, до правок:** классифицировать пары со всеми вызывающими ветками как эквивалентные, отвергнутые или расходящиеся. Сопоставить отдельный механизм причинного пересчёта [Complaints](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L363-L401) с его публичной проекцией; это соседний стык на проверку, не распространение Help-дефекта по аналогии. Критерий для будущего исправления: точные терминальные исходы каждой операции учтены до подтверждения (либо комбинация не подготовлена); последующая запись не переопределяет согласованный эффект молча; нативные ограничения, неподтверждённые зависимости, одиночные команды, повтор и честная квитанция сохраняются. Код и тесты сейчас не меняются.

### Смежный стык Complaints — действующий приоритет после смены весов

Подтверждена разница данных, без вывода о дефекте записи. Для «установить Automatic» [публичная подготовка](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L67-L79) содержит `automaticPriority` и `settingsVersion` из исходного снимка. [Зависимость](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L14-L17) связывает это с предыдущей записью глобальных весов, а [исполнитель](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L111-L125) после проверенной собственной квитанции сравнивает уже новые веса/версию. [Writer](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaints-repository.ts#L119-L132) сохраняет новый набор весов, а [установка Automatic](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaints-repository.ts#L153-L163) записывает null override, не заранее вычисленное число. [Очередь и triage](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaint-queue-read.ts#L10-L36) вычисляют фактический приоритет по текущим весам и сортируют по нему. Поэтому, если новая карта меняет максимум для причин этого Case, после снятия ручного override число может быть другим, чем число в подготовке. Оно указано в блоке **исходных условий**, а не в квитанции или явном обещании будущего числа. В выводе нужны одновременно исходное состояние и ожидаемый эффективный приоритет по уже включённой записи весов либо явное различие этих двух величин, если это существенно по Q-HI.22/Q-UX. Не повышать до F-N-01: нативная команда и фактический порядок выглядят согласованно, а качество разговорного объяснения остаётся отдельным недоказанным пунктом. Изменение веса, не меняющее максимум для причин конкретного Case, не даёт такой разницы чисел. Никаких запусков.

## Передача в исправления — только подтверждённые факты

Исходный #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` и main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d` сверены в 10:00 UTC, без изменений. Таблица — минимальная передача свежих наблюдений, не утверждение полноты и не поручение менять ветку. Список прошлых исправлений и соответствие этому списку намеренно не выводились из памяти; при выборе владельцем режима исправлений это отдельная сверка старого кандидата, без передачи прежних выводов новой независимой паре.

| Что доказано на исходном SHA | Критерий устранения на кандидате |
| --- | --- |
| **F-N-01 / Q-HI.23, Q-TECH.04/.07.** В составной Help-задаче показанный терминальный эффект одного шага может отличаться от реально допустимого после предыдущего. Три независимые статические трассы. | До подтверждения операция показывает точный совместный терминальный результат либо не принимает конфликтующую последовательность. Нативная запись и квитанция не меняют показанный существенный результат молча. |
| **F-N-02.** Админские быстрые действия предлагают снятие Help-связи с недоступным оригиналом, а нативная операция этот случай отклоняет. | Web не предлагает действие в известном недопустимом состоянии. Отдельное защищённое решение точной апелляции сохраняется. |
| **V-M-01 / OT01.** Публичная входная форма подготовки заявляет более широкий объём, чем фактически допускает сервер: правила режимов, общий предел и уникальность. | Описание и механически выразимые ограничения согласованы с фактическим допуском. Остальные условия прямо объяснены; серверные ограничения не ослаблены. |
| **V-M-02 / OW.** Публичная форма координат записи обещает диапазон, который транспорт не принимает. | Модельная форма и фактический диапазон совпадают. |
| **V-M-02 / Q-TECH.08.** Логическое истечение доказано, физическая очистка к сроку из разрешённых путей не доказана. | Это отдельное открытое требование к хранению, не подтверждённый дефект допуска. Установить обязательный физический срок и источник доказательства; не назначать правку автоматически. |

После исправлений: установить новый точный head и текущий main, заново собрать полный D/Q/O/E и проверить итоговый diff, включая стыки со старой частью кода и последствия всех исправлений. Старое доказательство не закрывает строку на новом SHA без повторного подтверждения по этому SHA. Новые агенты слепого прохода не получают эту таблицу как подсказку. Тестовая и runtime-фазы остаются отдельными и незакрытыми, действующие ограничения не меняются.
