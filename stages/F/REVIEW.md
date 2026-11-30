Этот файл хранит coordinator review Stage F ChatGPT-control.

# Stage F — coordinator review

## Проверяемый срез

- Implementation PR: `#409`.
- Reviewed exact head: `591bd5bdf0305831d0e50872a23382d985a5e0b8`.
- Base: accepted Stage E `#408` exact head `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`.
- Scope: полное семейство Forum / Help / ordinary structure / Move writes поверх принятого C–E framework; Stage G–I и production Stage 6 вне scope.
- Diff: 32 файла.

## Source review

Проверен bounded Stage F против принятого Stage E и root `PLAN.md`.

1. Connected write registry содержит ровно 25 Stage-F operations; Stage G/H команды остаются только декларациями контракта и не подключены к исполнению.
2. Close/Reopen, Solved/Best Answer, source-locale, visibility, Help moderation/duplicate/signal, structure и Move используют существующие canonical domain writers либо вынесенные из них общие transaction functions. Второй RBAC/command path не создан.
3. Live exact Owner/session/grant/AP-10/current permission admission сохраняется; signal permission выводится из canonical signal kind; hidden Move требует Move + visibility permission.
4. Immutable task/replay/unknown/partial/skipped и retained-receipt semantics Stage D/E сохранены. Status/reconciliation не dispatch-ит запись.
5. Causal reducers продвигают только факты, доказанные committed receipts; live rebase не используется. External ABA/stale и unexplained Help/structure effects fail closed.
6. Visibility сохраняет native revision/version CAS и neutral History; restore topic не восстанавливает отдельно hidden posts.
7. Help operations сохраняют native locks, exact affected signal sets, relationship/appeal lifecycle, terminal supersession и History.
8. Structure использует global structure version и canonical writers; reserved Help resources исключены. Move сохраняет structure/location/visibility facts и native History semantics.
9. Migration `0084_forum_control_solution_version` добавляет только `forum_topics.solution_version integer not null default 0` и nonnegative check. Snapshot 0084 имеет корректный `prevId`; semantic diff от 0083 состоит только из нового column/check плюс snapshot IDs. Production manifest target — 0084.
10. Нового confirmed production/domain blocker в bounded source review не найдено.

## Runtime / acceptance exact head

Targeted Forum-control local OAuth Chromium acceptance `46520713399` — **SUCCESS**. Фактически прошли markers:

- `stage-d-canonical-pin-unpin-durable-receipts`;
- `stage-e-causal-compound`;
- `stage-e-bulk-partial-skipped-independent`;
- `stage-e-rebound-minimal-receipts`;
- `stage-f-mixed-topic-flags`;
- `stage-f-native-solution-causal`;
- `stage-f-native-source-locale`;
- `stage-f-native-visibility`;
- `stage-f-native-help-moderation`;
- `stage-f-native-help-duplicate`;
- `stage-f-native-help-signal-review`;
- `stage-f-native-structure`;
- `stage-f-native-topic-move`;
- `original-session-termination`.

Остальные реально запущенные acceptance на exact head также **SUCCESS**:

- SA07 `46520713526`;
- SA08 `46520713573`;
- AP-10 `46520713921`;
- SA04-K5 `46520714277`;
- SA04-J12 `46520713643`;
- SA04-S `46520712734`;
- SA06 `46520713046`;
- SA-01 `46520713602`;
- SA-03 `46520713662`;
- AUTH-05 `46520713517`;
- AUTH-02b `46520713670`;
- Forum structure `46520713768`;
- Watch `46520713770`;
- Bookmarks `46520714080`;
- Mute/Block `46520713440`;
- Own title `46520712638`;
- Manual PR controls — SUCCESS.

## CI

Main CI `46520705049` — **FAILURE**. Найдены три независимых current-stage blockers.

### F-F01 — Stage-F lint

**Факт:** `checks` падает на `app/forum-control/structure-command.server.ts:92:7`:

`'current' is never reassigned. Use 'const' instead  prefer-const`.

Stage F добавил этот код. Из-за lint failure в этом job не выполнялись Typecheck, Test, Build, UI preview, migration metadata и Drizzle parity.

**Correction criterion:** устранить Stage-F lint error без изменения causal semantics; затем полный author self-check.

Unchanged warning `app/forum/ui.test.tsx:174` про unused eslint-disable не является Stage-F blocker.

### F-F02 — OAuth database fixture применяет 0084 без forum_topics

**Факт:** database job падает suite `tests/database/forum-control-oauth.test.ts` в setup:

`relation "forum_topics" does not exist` на строке 52.

Stage F добавил `0084_forum_control_solution_version` в ручной список migrations этой урезанной OAuth fixture. Fixture создаёт только Better Auth/account foundation и Forum-control migrations; relation `forum_topics`, на которую рассчитана 0084, в этой test schema отсутствует.

**Correction criterion:** OAuth fixture должна снова поднимать достаточную и внутренне согласованную схему для проверяемого OAuth/Forum-control scope; 0084 нельзя применять к schema без её prerequisite relation. Не ослаблять production migration.

### F-F03 — structure upgrade preservation fixture не учитывает новый additive column

**Факт:** `tests/database/forum-structure-foundation.test.ts` test
`preserves IDs, names, parents, timestamps, content and revisions without synthetic History`
падает exact-equality snapshot после upgrade.

Единственная показанная semantic разница:

`+ "solution_version": 0`

Stage F закономерно добавляет этот новый server-owned version column в 0084, а snapshot helper исключает только исторические additive fields `sort_position` и `location_version`.

**Correction criterion:** сохранить исходную цель regression — доказать неизменность legacy IDs/names/parents/timestamps/content/revisions — при этом корректно учесть новый additive `solution_version`; не убирать и не ослаблять саму 0084 migration.

## Неизвестное из-за CI short-circuit

В `checks` после F-F01 не выполнялись Typecheck/Test/Build/UI preview/migration metadata/Drizzle parity. Поэтому они должны быть проверены заново только на исправленном exact head. Same-head rerun не нужен.

## Итог

**HOLD.**

Stage F не принят. Correction owner — **Лена**. Исправить F-F01/F-F02/F-F03 одним bounded correction cycle, выполнить полный source-level author self-check всего Stage F и передать Мире один stable exact head #409. CI/acceptance не запускать и не анализировать Лене. Stage G не начинать до coordinator PASS исправленного Stage F.


## Correction checkpoint 1 — exact head `6fd12023cb5b8241b7c42cdfe35356771c4e08fc`

Correction diff от предыдущего HOLD-head ограничен тремя файлами:
- `app/forum-control/structure-command.server.ts`;
- `tests/database/forum-control-oauth.test.ts`;
- `tests/database/forum-structure-foundation.test.ts`.

### Расширенный source pass

После предыдущей ошибки coordinator review отдельно проверен blast radius migration/schema и TypeScript project graph:

1. `0084_forum_control_solution_version` не изменён correction-коммитом; production schema/journal/snapshot/manifest остаются прежними.
2. Урезанная OAuth fixture теперь явно заканчивает manual migration list на `0083`; она не содержит native forum schema и не притворяется full-schema fixture.
3. Full-migration fixtures применяют весь `drizzle` inventory поверх полной схемы; exact-head database suite подтверждает их совместимость.
4. Legacy structure-upgrade snapshot исключает только новый additive server-owned `solution_version`, но отдельным assertion требует его значение `0`; проверка legacy IDs/names/parents/timestamps/content/revisions не ослаблена.
5. Проведён import-graph pass по всем изменённым TS-файлам Stage F против `tsconfig.node.json`. Найден ровно один uncovered import: `tests/database/forum-admin-history.test.ts` → `app/admin/structure-actions.server.ts`.

### Закрытые findings

- **F-F01 CLOSED** — Lint на новом head SUCCESS.
- **F-F02 CLOSED** — database suite больше не падает на OAuth fixture; clean PostgreSQL 17 migration/constraints SUCCESS.
- **F-F03 CLOSED** — structure foundation upgrade regression проходит в полном database suite; production schema manifest parity SUCCESS.

### F-F04 — node TypeScript project graph

**Факт:** CI `46524614944` checks job падает на Typecheck:

`tests/database/forum-admin-history.test.ts(19,103): error TS6307: File '.../app/admin/structure-actions.server.ts' is not listed within the file list of project 'tsconfig.node.json'.`

Stage F добавил в database test прямой импорт canonical Admin structure actions, но `tsconfig.node.json` не включает этот модуль.

Дополнительный source pass всех изменённых TS-файлов Stage F не нашёл других uncovered imports. Транзитивные импорты `structure-actions.server.ts` уже покрыты существующим node project graph.

**Correction criterion:** включить exact canonical structure-actions module в node composite project минимальным способом, без расширения project graph сверх реально нужного Stage-F import edge. Затем полный author self-check и новый exact-head coordinator cycle.

### Exact-head evidence

- Main CI `46524614944`: **FAILURE** только из-за checks/Typecheck F-F04.
- CI database job: **SUCCESS** полностью, включая clean PG17 migrations/constraints, schema manifest parity, privilege probes и Worker/Auth smokes.
- Forum-control local OAuth Chromium acceptance `46524621873`: **SUCCESS**; фактически прошли все Stage D/E/F markers, включая solution/source-locale/visibility/Help/structure/Move и original-session termination.
- Все остальные реально запущенные acceptance на exact head — **SUCCESS**: SA07, SA08, AP-10, SA04-K5/J12/S, SA06, SA-01, SA-03, AUTH-05, AUTH-02b, Forum structure, Watch, Bookmarks, Mute/Block, Own title и manual PR controls.
- Из-за Typecheck short-circuit в checks job не выполнялись Test/Build/UI preview/migration metadata/Drizzle parity; они должны пройти на следующем exact head.

## Correction checkpoint 1 итог

**HOLD.**

Открыт только **F-F04**. Correction owner — Лена. Stage G не начинать.


## Correction checkpoint 2 — exact head `a3d87d1e52f1313048e4e3493987365a0a383132`

Correction F-F04 от предыдущего head меняет только `tsconfig.node.json`: в node composite project явно включён canonical `app/admin/structure-actions.server.ts`. Production/runtime Stage F не изменён.

### F-F04 — CLOSED

Main CI `46528912208` — **SUCCESS** полностью.

`checks` впервые прошёл весь ранее short-circuited путь:
- Lint — SUCCESS;
- Typecheck — SUCCESS;
- Test — SUCCESS;
- Build — SUCCESS;
- Build UI preview — SUCCESS;
- Validate migration metadata — SUCCESS;
- Verify Drizzle schema parity — SUCCESS.

`database` — SUCCESS полностью, включая clean PostgreSQL 17 migrations/constraints, production schema manifest parity, privilege probes и Worker/Auth smokes.

Все generic/regression acceptance на exact head — SUCCESS.

### F-F05 — Forum-control acceptance driver ждёт deferred execution только количеством мгновенных polls

Forum-control local OAuth Chromium acceptance `46528917848`:

- первая попытка — **FAIL** после `stage-f-native-visibility`, до `stage-f-native-help-moderation`;
- один диагностический rerun того же exact head — **FAIL** уже после `stage-e-rebound-minimal-receipts`, до `stage-f-mixed-topic-flags`.

Failure point различается, поэтому deterministic Stage-F domain regression не подтверждается.

Фактическая причинная цепочка:

1. `overview-ingress.server.ts` после принятия webhook request специально возвращает HTTP 202 до завершения работы: комментарий прямо фиксирует, что 202 не является утверждением об execution.
2. В Worker fixture accepted task передаётся в `ctx.waitUntil(task)`, то есть выполнение законно продолжается асинхронно после webhook response.
3. `tests/browser/forum-control/check.py` в шести местах ожидает terminal status только фиксированным количеством **немедленных** polls без временного ожидания:
   - Stage-B overview — 10;
   - shared `completed_tool` — 10;
   - shared `call_write` — 12;
   - rejected locale inspection — 10;
   - rejected visibility inspection — 10;
   - reserved structure inspection — 10.
4. На первой failed attempt диагностический DB probe после падения показал `registered=118 accepted=112 started=112 finished=112 published=112`.
5. На diagnostic rerun — `registered=58 accepted=56 started=56 finished=56 published=56`.
6. То есть во всех принятых запросах backend к моменту post-failure probe уже завершил execution и публикацию; browser-driver успел исчерпать tight-poll budget раньше background completion.
7. Runtime implementation между предыдущим head `6fd12023…`, где Forum-control acceptance был SUCCESS, и `a3d87d1e…` не менялась: единственный diff — TypeScript project include.

**Вывод:** подтверждён current-stage acceptance-driver race, а не production/domain defect.

**Correction criterion:** исправить только локальный Forum-control acceptance driver. Ожидание terminal receipt/status должно быть bounded по реальному elapsed deadline и допускать async completion после webhook 202, при этом:
- не ослаблять terminal assertions;
- не превращать timeout в success;
- не повторять write dispatch;
- status polling остаётся read-only;
- применить корректное ожидание ко всем релевантным fixed-count polling paths, а не только месту одной попытки;
- сохранить safe diagnostics и запрет private payload/log upload;
- production transport/domain implementation не менять.

После source-level self-check передать Мире новый stable exact head #409. CI/acceptance запускает и анализирует только Мира.

## Correction checkpoint 2 итог

**HOLD.**

F-F01–F-F04 закрыты. Открыт только **F-F05**. Stage G не начинать.


## Final correction checkpoint — exact head `e0a022f7acd07aeefc3d632a135e530fa32b4b11`

Correction F-F05 меняет только `tests/browser/forum-control/check.py`. Все шесть прежних count-only polling paths используют общий monotonic elapsed-time deadline; polling вызывает только `read_request_status`, не повторяет dispatch, terminal assertions и timeout failure сохранены. Production/Worker/domain implementation не менялся.

### F-F05 — CLOSED

Main CI `46534556190` — **SUCCESS**:
- checks — SUCCESS: Lint, Typecheck, Test, Build, UI preview, migration metadata, Drizzle parity;
- database — SUCCESS: clean PostgreSQL 17 migrations/constraints, production schema manifest parity, privilege probes и Worker/Auth smokes.

Forum-control local OAuth Chromium acceptance `46534562595` — **SUCCESS**. Прошли все ожидаемые markers:
- `exact-owner-and-consent`;
- `canonical-overview-through-github-receipt`;
- `closed-read-preflight-immutable-task`;
- `stage-d-canonical-pin-unpin-durable-receipts`;
- `stage-e-causal-compound`;
- `stage-e-bulk-partial-skipped-independent`;
- `scoped-tools-refresh-revoke`;
- `stage-e-rebound-minimal-receipts`;
- `stage-f-mixed-topic-flags`;
- `stage-f-native-solution-causal`;
- `stage-f-native-source-locale`;
- `stage-f-native-visibility`;
- `stage-f-native-help-moderation`;
- `stage-f-native-help-duplicate`;
- `stage-f-native-help-signal-review`;
- `stage-f-native-structure`;
- `stage-f-native-topic-move`;
- `original-session-termination`.

`terminal-status-timeout` и acceptance-failure marker отсутствуют.

Из-за штатной `run:acceptance` label были также запущены соседние regression suites. На exact head завершены **20/20 non-skipped workflow runs SUCCESS**, failures и active runs отсутствуют.

## Final Stage F result

**PASS.**

Accepted Stage F exact head:
`e0a022f7acd07aeefc3d632a135e530fa32b4b11`

F-F01–F-F05 закрыты. Stage G разрешён в stacked chain.
