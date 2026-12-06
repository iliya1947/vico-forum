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

Ранние покомандные заметки и доказательства до сверки сохранены [в истории исходного SHA](../history/ORIGINAL.md#early) без сокращения. Текущие выводы и следующие проверки — в V и в разделе передачи ниже. Ранние заметки не считать закрытием строки или подсказкой для нового слепого прохода.

## Контрольная сверка D — только учёт путей

Сверено механически: точный diff `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` от общего предка против записей D в этом документе. **128/128 путей**, отсутствующих 0, неопознанных 0, дублирующихся ID 0, дублирующихся путей 0. **91 открыты; 37 отложены; 0 зачтены по этому контролю.** Это проверка того, что пути не выпали из списка, не проверка их содержимого или поведения. Q/O/E/V и все их доказательства ещё должны сойтись по [шлюзу полного охвата](../PLAN.md#шлюз-закрытия-ни-одна-обязательная-строка-не-может-исчезнуть); зелёного вердикта нет. Отложенные файлы не открывались.

### D — постоянные координаты блоков исходного diff

Зафиксированы 926 блоков для всех 91 production-путей, отдельно от 37 отложенных. [Полная исходная выгрузка с координатами](../history/ORIGINAL.md#diff-blocks) хранит D-ID и номера блоков неизменными; для проверки строки сразу переходить к ней по ID. Состояние и именованные доказательства обновляются в карте, выгрузка не получает зачёт автоматически.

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

Первичную [выгрузку всех 754 пар E](../history/ORIGINAL.md#mechanical-edges) не читаем целиком при каждом запуске: используем только относящиеся к текущему участку ID. Ни одна пара не закрыта переносом. Доказательства поведения и новые/уточнённые связи записываются здесь.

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
