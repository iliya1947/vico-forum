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
| Q11 | Пооперационная точная норма #399: утверждённый список, модельные поля и ограничения, особые условия подтверждения, timing/числовые квоты, состояния recovery | **Открыто: первоисточник не установлен в разрешённо прочитанных материалах.** Краткий текст #399 ссылается на TASK/PLAN без их действующего текста. Ни implementation defaults, ни отчёты не подменяют утверждённые требования. Старые служебные PR не открывались. |

Повторная чистая сверка O подтвердила 146 уникальных имён, включая раздельный `read_request_status`, обслуживаемый отдельным статусным путём. Это закрывает подсчёт имён, **не** requirements Q11, выполнение или 146 сценариев. Статическая карта E и допустимая часть source-review продолжаются без ожидания внешних материалов.

## Реестр V — точечное подтверждение полнофайлового просмотра, не общий PASS

| Участок | Факт проверки до конца / точная связь | Что остаётся открытым |
| --- | --- | --- |
| Move: оба исходника | `db/topic-move.ts` [1–170](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/topic-move.ts#L1-L170) пересмотрен поблочно (тип, wrapper/lock, pre- и post-state, native effect и History); [move-command.server.ts 1–68](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/move-command.server.ts#L1-L68) — новый и прочитан целиком (selector, proof-dependent predecessor, receipt projection, scope). Связи через [ordinary web](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum/topic-move.server.ts#L41-L93) и [native connected/causal](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L468-L559). | Статический файл прочитан полностью; не зачтены все условия других Move consumers, открытые из Q11 уточнения или runtime. Отдельно 25 операций N имеют начальные трассы входов/History/receipt, но не все UI producers и скрытые/граничные ветки. |
| Account adapters: оба новых исходника | [Connected adapter 1–287](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/account-command.server.ts#L1-L287) и [native db/account-command 1–256](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/account-command.ts#L1-L256) прочитаны до конца. Для 13 зарегистрированных writes прослежены admission → private facts → canonical writer → текущий effect/replay projection; [request store caller](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/request-store.server.ts#L1446-L1482). | Для отдельных потребителей/обходных путей остаётся карта E, runtime не запускался. Дескриптор отделяет подтверждение владельца, но [wire args](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/write-tool-contract.ts#L15-L36) не несут независимого свидетельства разговора: не утверждать, что сервер доказал отдельное человеческое подтверждение. Норма Q11 остаётся открытой. |
| Complaint adapters: оба новых исходника | [Connected adapter 1–139](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/app/forum-control/complaint-command.server.ts#L1-L139) и [native db/complaint-command 1–145](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/db/complaint-command.ts#L1-L145) прочитаны поблочно: exact selector/facts, Case/Appeal gate, нативное сохранение, consumed receipt/causal rebase. Матрица ещё раз проверила 5 writes и 12 reads, различая запрет, stale и bounded projection. | Это трассы выбранных production-маршрутов, не runtime/тесты и не весь shared store или UI. Обратные точки и открытые ветки остаются в E. |
| Migration/config | 0079–0085: все 145 добавленных колонок по исходной сверке имён/типов/nullability (110/16/6/2/5/1/5), правки ключей и FK, непрерывные snapshot/journal. [Последняя миграция](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/drizzle/0085_forum_control_reserve_budget.sql#L1-L9) и [default runtime](https://github.com/iliya1947/vico-forum/blob/da234a1461f83128f7df6f14dc0f0fc5fe7ba72f/workers/app.ts#L214-L251) раздельны. Полные config reads: package/lock только pin optional provider; TS roots/exclusions, без исполнения или открытия указанных там отложенных файлов. | Runtime apply/hash, все DB constraints и реальные ACL не следуют из полного чтения SQL/config. Source-level release gap 0084/0020 остаётся открытым. |

### Контроль доступа к отложенной области

Один рабочий поиск у исполнителя Complaint случайно вывел одну совпавшую строку из отложенного файла. Она отброшена и не засчитана доказательством; целевой файл не просматривался, никакие тесты не запускались и не менялись. Дальше для механических поисков применяется whitelist production-путей **до** чтения содержимого, как в E, а не фильтр после grep.
