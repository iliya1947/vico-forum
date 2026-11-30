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
