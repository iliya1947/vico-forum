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

### P · Схема, миграции и сборка — чистый исполнитель ещё не назначен (23)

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

## Реестр O — механическая первая версия на исходном SHA

Сопоставлены ключи [правил входа для чтения](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-tool-contract.ts#L44-L105), [проекций](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/read-projections.ts#L119-L195), [канонических обработчиков](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/canonical-reads.server.ts#L314-L534), [команд записи](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L39-L88), [inspection](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/inspection-tool-contract.ts#L34-L88) и [композиции описаний](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/task-tool-contract.ts#L121-L143). **146 уникальных имён**: 57 чтений, 43 inspection, 43 write и 3 подготовки/статуса. 56 обычных чтений совпадают имя-в-имя с обеими картами; `read_admin_overview` — одна отдельная специализированная ветка. Имена 43 инспекций соответствуют 43 write. Прежняя оценка «58» не подтверждена прямым пересчётом источника. Отдельная чистая проверяющая пересобирает это множество независимо. Здесь только имена, не дочерние ветки, не семантика и не доказательство, что штатный Worker активирует интерфейс. Все строки открыты до связывания с Q/E и доказательствами V.

### Чтения (57)

- [ ] OR01 `read_admin_overview`
- [ ] OR02 `list_categories`
- [ ] OR03 `read_category`
- [ ] OR04 `read_section`
- [ ] OR05 `list_section_topics`
- [ ] OR06 `search_topics`
- [ ] OR07 `list_structure_destinations`
- [ ] OR08 `read_topic_move_context`
- [ ] OR09 `read_topic`
- [ ] OR10 `read_post_revisions`
- [ ] OR11 `list_hidden_topics`
- [ ] OR12 `list_hidden_posts`
- [ ] OR13 `inspect_hidden_topic`
- [ ] OR14 `inspect_hidden_post`
- [ ] OR15 `read_hidden_post_revisions`
- [ ] OR16 `read_hidden_attachment`
- [ ] OR17 `read_attention_signals`
- [ ] OR18 `read_attention_security`
- [ ] OR19 `list_users`
- [ ] OR20 `read_user_profile`
- [ ] OR21 `read_user_authorization`
- [ ] OR22 `read_user_measures`
- [ ] OR23 `list_measures`
- [ ] OR24 `read_measure`
- [ ] OR25 `read_role`
- [ ] OR26 `read_owner_user_private_profile`
- [ ] OR27 `list_complaint_cases`
- [ ] OR28 `read_complaint_triage`
- [ ] OR29 `read_complaint_review`
- [ ] OR30 `read_complaint_context`
- [ ] OR31 `read_complaint_evidence`
- [ ] OR32 `list_resolved_complaints`
- [ ] OR33 `read_complaint_history`
- [ ] OR34 `list_pending_complaint_appeals`
- [ ] OR35 `read_complaint_appeal`
- [ ] OR36 `read_complaint_appeal_context`
- [ ] OR37 `read_complaint_appeal_evidence`
- [ ] OR38 `read_complaint_priority_settings`
- [ ] OR39 `read_admin_history`
- [ ] OR40 `read_super_admin_overview`
- [ ] OR41 `read_monitor_system`
- [ ] OR42 `read_monitor_accounts`
- [ ] OR43 `read_monitor_security`
- [ ] OR44 `read_monitor_forum`
- [ ] OR45 `read_monitor_localization`
- [ ] OR46 `read_monitor_notifications`
- [ ] OR47 `read_monitor_files`
- [ ] OR48 `read_monitor_administration`
- [ ] OR49 `read_monitor_moderation`
- [ ] OR50 `read_monitor_background`
- [ ] OR51 `read_monitor_data`
- [ ] OR52 `read_monitor_integrations`
- [ ] OR53 `read_monitor_infrastructure`
- [ ] OR54 `read_owner_history`
- [ ] OR55 `read_owner_event_log`
- [ ] OR56 `read_registration_settings`
- [ ] OR57 `read_authorization_settings`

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

- [ ] OW01 `pin_topic`
- [ ] OW02 `unpin_topic`
- [ ] OW03 `close_topic`
- [ ] OW04 `reopen_topic`
- [ ] OW05 `set_topic_solved`
- [ ] OW06 `set_best_answer`
- [ ] OW07 `correct_topic_title_locale`
- [ ] OW08 `correct_post_locale`
- [ ] OW09 `hide_topic`
- [ ] OW10 `restore_topic`
- [ ] OW11 `hide_post`
- [ ] OW12 `restore_post`
- [ ] OW13 `set_help_solution_moderation`
- [ ] OW14 `confirm_help_duplicate`
- [ ] OW15 `remove_help_duplicate`
- [ ] OW16 `resolve_help_signal`
- [ ] OW17 `resolve_help_duplicate_appeal`
- [ ] OW18 `create_category`
- [ ] OW19 `rename_category`
- [ ] OW20 `reorder_category`
- [ ] OW21 `create_section`
- [ ] OW22 `rename_section`
- [ ] OW23 `reorder_section`
- [ ] OW24 `reparent_section`
- [ ] OW25 `move_topic`
- [ ] OW26 `create_custom_role`
- [ ] OW27 `rename_custom_role`
- [ ] OW28 `delete_custom_role`
- [ ] OW29 `replace_role_grants`
- [ ] OW30 `assign_user_role`
- [ ] OW31 `set_user_permission_override`
- [ ] OW32 `create_measure`
- [ ] OW33 `change_measure`
- [ ] OW34 `lift_measure`
- [ ] OW35 `resolve_measure_appeal`
- [ ] OW36 `deactivate_account`
- [ ] OW37 `set_google_registration`
- [ ] OW38 `set_email_registration`
- [ ] OW39 `set_complaint_priority_override`
- [ ] OW40 `append_complaint_note`
- [ ] OW41 `decide_complaint`
- [ ] OW42 `resolve_complaint_appeal`
- [ ] OW43 `set_complaint_priority_weights`

### Подготовка и статусы (3)

- [ ] OT01 `prepare_task`
- [ ] OT02 `read_request_status`
- [ ] OT03 `read_task_status`
