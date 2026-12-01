Этот файл хранит результат реализации Stage G и контекст coordinator checkpoint.

# Stage G — author handoff

Implementation PR: **#411**. Stable exact head: **`85981e283e268b3ac3622a259ea28136e7fc540a`**.
Accepted F base: `e0a022f7acd07aeefc3d632a135e530fa32b4b11`; setup commit: `adcb94ac63a9554425822c4e10bda9fb6e6f01a7`.
Исполнитель: Лёва. Следующий агент: Мира, coordinator checkpoint того же head.
**Это не coordinator PASS и не runtime PASS.**

## Результат

Подключены все 13 индивидуальных Stage-G write tools:

- create/rename/delete custom role, replace role grants, assign user role, allow/deny/inherit user override;
- create/change/lift administrative measure и resolve exact-measure appeal;
- canonical exact-Owner deactivation чужого active account;
- независимые Google/email new-registration flags.

Исполнение использует канонические `AuthorizationService` / `PostgresAuthorizationRepository`, `UserMeasuresService` / `PostgresUserMeasuresRepository`, `PostgresRegistrationSettingsRepository`, `PostgresOwnerAccountLifecycleCommand`. Их штатные web-входы сохранены. Новый `CommandTransaction` позволяет этим же writers присоединяться к caller-owned native PG transaction; native lock/admission/validation/History выполняются в ней, затем тот же connection сохраняет command receipt/progress. Внешних IO внутри этой транзакции нет. Отдельный RBAC, lifecycle writer, schema/migration/dependency или production activation не добавлялись.

## Preconditions и причинные связи

- Authorization preparation читает только выбранные role/user configuration и assignment count. Полный directory/email не загружается. Согласованный read-only snapshot включает существующую монотонную authorization History position. Сравнение повторяется под нативным `authz_mutation_lock`; web A→B→A не проходит по совпадению текущего значения.
- Measure preparation содержит native version, enabled restrictions, expiry, issuer floor и точные appeal IDs/ordinals/statuses, target lifecycle/точный updated-at и raw targeted authorization с её History position. Pending appeal после preflight меняет снимок даже без увеличения measure version. Явный lift возвращает фактическую moot-судьбу подготовленной pending appeal; rejected appeal сохраняет native measure version, но имеет собственный History/receipt.
- Registration использует штатный version-CAS и оба наблюдавшихся флага; изменяется только выбранный флаг. Деактивация проверяет foreign active target, сохраняет каноническую retention/event semantics и возвращает native timestamps/event ID.
- Составные шаги продвигают замороженные факты только через проверенные committed receipts предыдущих шагов, включая нужных транзитивных предшественников. Live state не используется как замена старому снимку. Сохраняются fixed-target ordering, stop-on-first-failure, независимые bulk targets и исходный C–F unknown/replay/reconciliation protocol.
- Stable `commandId` переиспользуется как native create/operation identity. Повтор transport request ID того же шага возвращает исходный receipt, без повторного domain writer. Retained readback проецирует только allowlisted G result fields; внутренняя `accountPosition` наружу не выдаётся.

## Source-level author self-check

Полностью просмотрены G delta и затронутые native transaction wrappers, validators/authority/History producers, web adapters, inspection/manifest/receipt contracts, register/claim/execute/status/rebound/progress/reconciliation paths и MCP fixture registration. Проверены native lock order и отсутствие последующих domain locks после History, atomic receipt rollback, rejected/no-op/replay behavior, enabled-only restrictions, monotonic ABA guards, pending-appeal effects и deterministic causal updates. Stage H writes остаются закрыты; accepted F base не менялся.

Выполнены только source-level проверки:

- TypeScript AST parsing **19 изменённых TS-файлов**: syntax issues = 0;
- относительные import targets существуют; новых import edges вне node composite include не найдено; непереиспользованных import names при AST-инспекции не найдено;
- Python AST parsing изменённого connected driver: синтаксис корректен;
- `git diff --check`: без ошибок;
- из **330** исходных assertion lines F сохранены **328** без изменения; две адаптированы к включению G (список tools и выбор ещё закрытого Stage-H tool для unsupported test). Всего в driver **383** assertion lines. Предыдущие phase markers сохранены.

Это parsing/import/source inspection, **не** compiler/typecheck/lint или выполнение сценариев.

## Подготовленные проверки для Миры

1. `tests/database/forum-control-stage-g.test.ts`: полный disposable migration chain; native G writes через настоящий request store/claim/transaction/published receipt; все authorization commands и causal chain; web authorization/registration/measure ABA; overlap/disabled restriction transitions; appeal accepted/rejected; stale новой appeal; independent bulk continuation; native receipt-write fault с rollback domain + History; revoked grant до commit; lifecycle retention/event replay.
2. `app/forum-control/stage-g-contract.test.ts` и обновлённый write contract: closed registry/coordinates, future-H rejection, causal version/target checks, неполные appeal/lifecycle receipts.
3. `tests/browser/forum-control/check.py`: genuine OAuth/MCP → локальный private GitHub fixture → Worker → PG native writer → published receipt для всех G commands; web ABA/parity, role/no-op/replay, both registration flags, measures/appeals/overlap и lifecycle retention/public identity. Между независимыми G sections выполняется native refresh того же grant; limiter остаётся штатным, существующий introspection reset — только между сценариями.

Новые phase markers: `stage-g-native-authorization-causal-web-aba`, `stage-g-native-registration-causal-web-aba`, `stage-g-native-measures-overlap-web-aba-appeal-stale`, `stage-g-native-measure-appeal-outcomes-replay`, `stage-g-native-account-lifecycle-web-parity-retention`.

## Граница проверенного / следующий переход

**Информация не проверена:** TypeScript compilation/typecheck, lint, builds, unit/database tests, CI, Chromium/connected acceptance, runtime cost/timing и deployed behavior. Лёва их не запускал и не анализировал. Наличие сценариев не является доказательством их PASS.

Мира выполняет полный coordinator checkpoint #411 на указанном exact head и применимые CI/acceptance, включая inherited C–F regressions и G markers. Подтверждённые current-G defects возвращаются Лёве одним пакетом. Только после coordinator PASS G Мира активирует отдельный stacked Stage H для Лёвы; после PASS H — I. Stage 6 и AI tracks не затронуты. Финальный независимый reviewer A–I назначается отдельно, поскольку Лёва — автор C/D/G и назначен на H/I.
