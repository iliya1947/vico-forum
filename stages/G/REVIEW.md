Этот файл хранит coordinator review Stage G ChatGPT-control.

# Stage G — coordinator review

## Проверяемый срез

- Implementation PR: `#411`.
- Reviewed exact head: `85981e283e268b3ac3622a259ea28136e7fc540a`.
- Base: accepted Stage F exact head `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
- Scope: 13 Authorization / Registration Settings / Administrative Measures / Account lifecycle writes поверх принятого C–F framework.
- Stage H/I, production Stage 6 и AI tracks вне scope.
- Diff: 20 файлов, 2 implementation commits поверх accepted F.

## Source review

Проверены все changed files, canonical writers и затронутые reverse consumers.

Подтверждено:

1. Все 13 Stage-G operations подключены к closed write registry; Stage-H writes остаются вне connected execution.
2. Authorization использует existing `AuthorizationService / PostgresAuthorizationRepository`; measures — existing `UserMeasuresService / PostgresUserMeasuresRepository`; registration — existing `PostgresRegistrationSettingsRepository`; lifecycle — existing `PostgresOwnerAccountLifecycleCommand`.
3. Новый `CommandTransaction` не создаёт второй backend: domain effect, native History и Forum-control receipt/progress выполняются на одном caller-owned PostgreSQL transaction/client.
4. Exact Owner/session/active-account/grant admission сохраняется; native domain writers повторно проверяют authority/AP-10/issuer-floor/CAS под своими lock boundaries.
5. Registration использует native version CAS и обе observed flags. Deactivation остаётся foreign-active-account-only canonical Owner command; reactivation/purge/foreign credential/session mutation не добавлены.
6. Account receipt public projection не выдаёт private `facts`/internal `accountPosition`; retained status повторно проходит live grant/permission admission.
7. Constructor changes для canonical repositories обратно совместимы с существующими web/hyperdrive callers; новых migration/schema/dependency package изменений нет.
8. TypeScript project graph покрывает новые `db/**/*.ts`, `app/forum-control/**/*.ts`, `tests/database/**/*.ts` и browser fixture imports.
9. Подтверждены Stage-G defects G-F01 и G-F03; отдельный runtime blocker G-F02 относится к local acceptance driver, а не production domain path.

## G-F01 — authorization → measure causal dependency отсутствует в task graph

### Факты

Measure preparation в `db/account-command.ts` замораживает:
- global monotonic `authorizationPosition`;
- exact `targetAuthorization` role/grants/overrides.

Следовательно canonical authorization write может изменить frozen measure precondition даже при неизменном measure row.

`advanceAccountPreparation()` уже умеет причинно продвигать authorization receipts в later measure preparation:
- обновляет `authorizationPosition`;
- применяет rename/grant/assignment/override effects к `targetAuthorization`.

Но `accountDependencies()` объявляет:
- role-level authorization commands: `["authorization"]`;
- measure commands: только `["account:<target>", "measure:<id>"]` (для create — без measure key).

`prepare_task` строит `after` и bulk-independence только по пересечению dependency keys. Поэтому role-level authorization → measure не получает causal edge, хотя measure snapshot зависит от authorization revision.

### Последствия

1. В compound task, например `replace_role_grants`/role rename → measure command, первая операция advances authorization History, а вторая не получает predecessor receipt. Live preparation видит новый `authorizationPosition` и unnecessary возвращает stale вместо доказуемого causal continuation.
2. В bulk role-level auth write и measure target могут ошибочно считаться independent, хотя первая операция меняет frozen precondition второй.
3. Существующий reducer для auth→measure фактически недостижим для role-level auth predecessor.
4. Текущие Stage-G DB/browser tests покрывают intra-authorization, intra-registration и intra-measure causal chains, но не role-level authorization → measure compound/bulk relation.

### Correction criterion

Исправить task dependency semantics так, чтобы authorization **write** и зависимая measure preparation корректно считались causal/dependent, но не превращать две независимые measure-команды в ложный конфликт только потому, что обе читают authorization state.

Не достаточно механически добавить общий `"authorization"` ко всем measure dependencies: текущий symmetric dependency engine тогда запретит independent measure bulk как read/read overlap.

Нужны regression tests как минимум:
- compound role-level authorization write → measure command: correct `after` и causal continuation при допустимом результате;
- bulk authorization write + зависимая measure goal: не классифицируется independent;
- independent measure goals остаются допустимыми.

Способ реализации выбирает Лена в рамках принятой архитектуры; generic executor/second RBAC не добавлять.

## G-F02 — local acceptance driver требует мгновенной receipt publication visibility

Forum-control local OAuth Chromium run `46547480542` — FAILURE; один diagnostic rerun того же exact head — также FAILURE.

Попытки падают в разных фазах:
- attempt 1: после `stage-e-causal-compound`, до следующего Stage-E marker;
- attempt 2: после `exact-owner-and-consent`, до `canonical-overview-through-github-receipt`.

На attempt 2 точная цепочка видна в diagnostics:

1. canonical overview request завершён как `read-ok`;
2. request/receipt GitHub envelopes опубликованы;
3. следующий немедленный `read_request_status` получает `pending / receipt-unavailable`;
4. post-failure DB probe уже показывает `registered=1 accepted=1 started=1 finished=1 published=1 read_ok=1`.

Attempt 1 post-failure probe аналогично показывает все принятые rows завершёнными и опубликованными:
`registered=44 accepted=42 started=42 finished=42 published=42`.

Production contract в `overview-ingress.server.ts` намеренно возвращает `pending/receipt-unavailable` или `receipt-unverified`, если повторная GitHub verification/publication observation временно не завершилась. Это не доказательство потери domain effect и не разрешение redispatch.

F-F05 ранее сделал bounded elapsed polling для execution terminal state, но driver всё ещё содержит publication-sensitive one-shot assertions:
- explicit `read_request_status` после canonical overview / redelivery;
- `read_task_status` / `progress()` assertions, где committed receipt может временно наблюдаться как pending из-за GitHub receipt verification.

### Correction criterion

Исправить только local Forum-control acceptance observation:

1. publication-sensitive status/task reads должны boundedly ждать ожидаемую observable receipt state по elapsed deadline;
2. повторяются только read-only status/task reads — write dispatch не повторять;
3. `receipt-unavailable` / `receipt-unverified` / временная publication pending не превращаются в success;
4. deadline exhaustion остаётся failure;
5. реальные `not-dispatched`, `previous-step-failed`, revoked/foreign 401 и другие специально проверяемые pending/denied состояния не маскировать;
6. пройти все одинаковые publication-sensitive assertion sites, а не только место второй попытки;
7. production transport/domain implementation по этому finding не менять.

## G-F03 — occupied custom-role slug ошибочно классифицируется как stale

### Факты

Accepted Stage-F preflight для `create_custom_role` при уже занятом `slug` возвращал `conflict("role-slug-in-use")`.

Stage G заменяет этот authorization preflight общим `accountPreparation`. В `db/account-command.ts` уже существующий `slug` приводит к `AccountCommandStale("role-slug-in-use")`, а `classifyReadFailure()` сводит любой `AccountCommandStale` к `stale / account-command-baseline-changed`.

Это не post-preparation race: конфликт существует уже в момент initial inspection. Canonical web authorization writer также трактует duplicate slug как конфликт текущего входа/состояния через `AuthorizationRoleSlugConflictError`, а не как устаревший ранее подготовленный baseline.

### Последствия

1. Initial inspection постоянного occupied slug возвращает generic `stale`, хотя никакой ранее подготовленный snapshot не устарел.
2. Повтор inspection без изменения состояния снова вернёт `stale`; такой исход не сообщает владельцу реальную причину невозможности команды.
3. Это регрессия принятой preflight/web parity для одной из 13 обязательных Stage-G команд.
4. Текущая Stage-G test matrix не проверяет classification occupied custom-role slug.

### Correction criterion

Сохранить current-state conflict semantics для уже занятого slug при initial inspection, включая конкретную причину `role-slug-in-use`, не ослабляя защиту от настоящей гонки после подготовки.

Добавить regression coverage как минимум для occupied-slug inspection classification; если correction затрагивает post-preparation race, отдельно сохранить fail-closed поведение этой гонки. Архитектуру и scope Stage G не расширять.

## Exact-head verification

Main CI `46547476611` — **SUCCESS** полностью:
- Lint — SUCCESS;
- Typecheck — SUCCESS;
- Test — SUCCESS;
- Build — SUCCESS;
- UI preview — SUCCESS;
- migration metadata — SUCCESS;
- Drizzle schema parity — SUCCESS;
- database job — SUCCESS, включая clean PG17 migrations/constraints, schema manifest parity, privilege probes и Worker/Auth smokes.

Все запущенные generic/regression acceptance кроме targeted Forum-control — SUCCESS, включая:
- SA04-M2;
- SA04-S;
- SA04-L3 authorization Owner;
- SA05 Owner deactivation;
- SA06;
- SA07;
- SA08;
- AP-10;
- AUTH-05;
- AUTH-02b;
- Manual PR controls.

Targeted Forum-control `46547480542` — **FAILURE** на обеих attempts из-за G-F02; Stage-G browser markers не достигнуты, поэтому connected G runtime acceptance **не проверена**.

## Coordinator result

**HOLD.**

Открыты три подтверждённых current-checkpoint findings:
- **G-F01** — Stage-G causal/dependency model;
- **G-F02** — local connected acceptance publication observation;
- **G-F03** — occupied custom-role slug regression: current conflict ошибочно превращён в generic stale.

Connected Stage-G markers на этом head не достигнуты из-за G-F02, поэтому этот checkpoint не утверждает, что иных runtime-дефектов Stage G не существует; после correction требуется полный новый exact-head cycle.

Correction owner — **Лена** по новой прямой команде владельца. Исходную реализацию Stage G выполнил Лёва; correction этого checkpoint он не выполняет.

Исправить все три одним bounded correction cycle, выполнить полный source-level self-check Stage G и передать Мире один новый stable exact head #411. Лена не запускает и не анализирует CI/acceptance. Stage H не начинать до coordinator PASS G.

## Correction checkpoint — `c17adb3594856bdba4450120cf007ab9db8f2b04`

### Correction source review

Fresh whole-Stage rereview выполнен на exact correction head после handoff Лены.

G-F01–G-F03 по реализации закрыты:

1. **G-F01 CLOSED.** Task dependency model теперь различает authorization write `authorization` и authorization read `authorization:read`: write↔read конфликтует в обоих направлениях, read↔read не конфликтует. Тот же predicate используется при построении compound `after` и при bulk-independence validation. DB/browser regression покрывает authorization→measure causal continuation, оба порядка dependent bulk и сохранение independent measure bulk.
2. **G-F02 CLOSED.** Local acceptance driver использует bounded elapsed-time observation только для publication-sensitive `read_request_status` / `read_task_status`; write redispatch не добавлен, intentional pending/denied/skipped не маскируются. На correction checkpoint все Stage B–F markers проходят до начала Stage G в обеих попытках, поэтому прежний early receipt-publication blocker не воспроизводится.
3. **G-F03 CLOSED.** Initial occupied custom-role slug снова классифицируется как `conflict / role-slug-in-use`; competing creation после preparation под lock остаётся `stale / account-command-baseline-changed`. Regression покрывает обе стороны.

Новый production/domain defect из этих correction changes не подтверждён.

### Exact-head CI / regression evidence

Main CI `46555381548` — **SUCCESS**:
- `checks` — SUCCESS;
- `database` — SUCCESS.

Все остальные реально запущенные applicable acceptance на correction head — **SUCCESS**:
- AUTH-05 `46555385755`;
- Manual PR controls `46555385972`;
- SA04-S `46555385932`;
- SA04-M2 `46555386061`;
- SA04-L3 authorization Owner `46555385804`;
- SA05 `46555386059`;
- SA06 `46555385795`;
- SA07 `46555386015`;
- SA08 `46555385802`;
- AUTH-02b `46555386039`;
- AP-10 `46555385859`.

Targeted Forum-control `46555386013` — **FAILURE** на attempt 1 и diagnostic attempt 2 одного exact head.

Обе попытки:
- проходят все Stage B–F browser markers вплоть до `stage-f-native-topic-move`;
- после этого публикуют ровно 16 Stage-G request/receipt pairs;
- не достигают первого Stage-G success marker;
- post-failure aggregate DB state одинаков: `registered=270 accepted=250 started=250 finished=250 published=250 read_ok=179 denied=2 unavailable=0`.

Следовательно прежний G-F02 publication race не является причиной этого failure.

## G-F04 — Forum-control browser fixture не маршрутизирует canonical Stage-G web writes

### Факты

Stage-G connected driver проверяет web parity через обычные application POST routes, начиная с:

- `POST /en/admin/authorization` для authorization A→B→A;
- далее registration Settings;
- user-measure / appeal routes;
- account lifecycle route.

Но exact local entry `tests/browser/forum-control/worker-entry.ts` после собственных fixture endpoints обрабатывает только:
- Better Auth/OAuth;
- MCP;
- Forum-control ingress;
- несколько fixture GET pages.

Для любого другого non-GET request он выполняет:

`if (request.method !== "GET") return new Response(null, { status: 405, headers });`

Поэтому первый Stage-G `web_auth("renameRole", ...)` не может попасть в canonical `app/routes/authorization-admin.tsx`: fixture возвращает 405 до application route.

Граница подтверждается обеими попытками: после frozen rename preparation имеется ровно 16 опубликованных Forum-control requests; следующий Forum-control dispatch не появляется, а driver останавливается внутри web A→B→A участка.

Отдельный AP-10 acceptance `46555385859` на том же exact head — SUCCESS и реально выполняет `tests/browser/admin-history/check.py`, где `renameRole` проходит через `/en/admin/authorization`. Поэтому targeted failure не подтверждает defect canonical production authorization writer; он подтверждает несовместимость Stage-G local browser fixture с заявленным web-parity сценарием.

### Последствия

1. Stage G не имеет connected proof обязательного PLAN-критерия «веб-путь … проверен».
2. Все последующие Stage-G web-parity сценарии в этом driver фактически недостижимы через текущий fixture entry, не только authorization rename.
3. Два одинаковых runtime failure на correction head детерминированы; повторный rerun без изменения fixture не является meaningful verification.
4. Production/domain implementation нельзя менять на основании этого failure.

### Correction criterion

Исправить **local Forum-control acceptance fixture / routing boundary**, чтобы Stage-G web-parity POST requests действительно проходили через существующие canonical application routes/writers на том же disposable built-Worker + Better Auth + PostgreSQL 17 test surface.

Обязательные границы:
- не имитировать web success и не вызывать domain services вместо canonical HTTP routes;
- сохранить fixture-only OAuth/MCP/private-GitHub seams и запрет внешней сети;
- production routing/domain authorization semantics не менять без отдельного доказанного production defect;
- Stage-G A→B→A authorization, registration, measures/appeals и lifecycle web parity должны реально достигаться;
- после correction повторить полный exact-head coordinator cycle.

### Correction checkpoint result

**HOLD.**

На exact head `c17adb3594856bdba4450120cf007ab9db8f2b04`:
- G-F01 — CLOSED;
- G-F02 — CLOSED;
- G-F03 — CLOSED;
- **G-F04 — OPEN**, current Stage-G local connected acceptance blocker.

Correction owner остаётся **Лена** по прямому назначению владельца. Stage H заблокирован до нового coordinator PASS G.

## G-F04 correction checkpoint — `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`

### Source review

Correction относительно `c17adb3594856bdba4450120cf007ab9db8f2b04` меняет только
`tests/browser/forum-control/worker-entry.ts`: local fixture делегирует ровно пять используемых Stage-G web POST families в существующий `createApplication()` с той же disposable PostgreSQL, fixture Owner binding и `AUTH_MAIL_MODE=disabled`. Production/domain code не изменён.

Fresh whole-Stage rereview не подтвердил нового source blocker.

**G-F04 CLOSED.** На targeted runtime обе попытки достигают и проходят:
- `stage-g-native-authorization-causal-web-aba`;
- `stage-g-native-registration-causal-web-aba`;
- `stage-g-native-measures-overlap-web-aba-appeal-stale`;
- `stage-g-native-measure-appeal-outcomes-replay`.

Следовательно canonical application routing реально достигнут для authorization, settings и measures/appeals. Lifecycle web route также проходит достаточно далеко, чтобы после двух canonical web deactivation calls начался последующий Forum-control deactivation sequence.

### Exact-head verification

Exact head: `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`.

Main CI `46558067941` — **SUCCESS**:
- checks — SUCCESS;
- database — SUCCESS, включая `tests/database/forum-control-stage-g.test.ts` (13/13).

Все остальные applicable acceptance — **SUCCESS**:
- AUTH-05 `46558071990`;
- SA04-M2 `46558071676`;
- Manual PR controls `46558071811`;
- SA04-L3 authorization Owner `46558071642`;
- SA04-S `46558071852`;
- SA05 Owner deactivation `46558071876`;
- SA06 `46558071842`;
- AUTH-02b `46558071918`;
- SA07 `46558071698`;
- SA08 `46558071839`;
- AP-10 `46558071796`.

Targeted Forum-control `46558071665` — **FAILURE** на attempt 1 и diagnostic attempt 2 того же exact head.

Обе попытки детерминированно:
1. проходят все Stage B–F markers;
2. проходят четыре перечисленных Stage-G authorization/settings/measures markers;
3. после `stage-g-native-measure-appeal-outcomes-replay` публикуют ровно **4 request + 4 receipt**;
4. останавливаются до `stage-g-native-account-lifecycle-web-parity-retention`;
5. имеют одинаковый post-failure aggregate DB state:
   `registered=357 accepted=330 started=330 finished=330 published=330 read_ok=230 denied=6 unavailable=0`.

## G-F05 — lifecycle receipt/private-profile parity checkpoint детерминированно падает

### Установленная граница

После последнего успешного Stage-G marker exact driver выполняет:

1. два canonical web deactivation calls для `stage-g-web-target`;
2. `g_write("deactivate_account", {"userId": g_target})`;
3. replay той же prepared command;
4. `read_owner_user_private_profile(g_target)`;
5. три lifecycle assertions: status, `deactivatedAt`, `retainAtLeastUntil`;
6. только затем `read_user_profile(g_target)` и финальный Stage-G marker.

`g_write(deactivate_account)` создаёт три GitHub deliveries: inspection, preparation, write. Replay той же task coordinate в `registerWrite()` является alias canonical row и **не** публикует вторую delivery. Поэтому четвёртая request/receipt pair после последнего marker — private-profile read. Пятой пары нет: public-profile read не достигнут.

Дополнительное подтверждение: предыдущий G-F04 checkpoint на неизменном browser driver остановился с `read_ok=179`; новый checkpoint — `read_ok=230`. Разница **51** точно соответствует успешным read/preparation outcomes неизменившейся последовательности от прежней точки остановки до и включая private-profile read. Разница `registered +87` против `accepted/published +80` соответствует семи replay aliases в той же последовательности. Следовательно private-profile request завершён как `read-ok`; failure находится после его получения и до следующего public-profile request.

### Что пока не доказано

Sanitized browser driver намеренно скрывает exception/assertion details. Поэтому из доступного exact-head evidence нельзя честно установить, какая именно из трёх lifecycle parity assertions не совпала:
- `status === "deactivated"`;
- private `deactivatedAt === receipt.deactivatedAt`;
- private `retainAtLeastUntil === receipt.retainAtLeastUntil`.

Source review показывает, что:
- Forum-control deactivation receipt проходит canonical `accountReceipt()`;
- published account receipt сохраняет deactivation timestamps;
- Owner private profile читает lifecycle через canonical `readAccountState()`;
- DB Stage-G deactivation/replay test — PASS;
- отдельный SA05 connected Owner-deactivation acceptance — PASS.

Поэтому **production/domain defect не подтверждён**, но обязательный Stage-G connected lifecycle parity proof не закрыт.

### Correction criterion

Лена выполняет один bounded correction cycle:

1. локально локализует lifecycle failure безопасными фиксированными subphase markers/diagnostics без IDs, timestamps, email, receipt/body или иных private values;
2. устанавливает реальную причину mismatch/failure до изменения production/domain logic;
3. исправляет подтверждённую причину в минимальном относящемся к Stage G слое;
4. сохраняет canonical web route, native lifecycle command, replay safety, retained event identity и private/public projection boundaries;
5. добавляет regression coverage для фактически найденной причины;
6. connected scenario должен пройти private lifecycle parity, public deleted-identity/retained-content checks и достичь `stage-g-native-account-lifecycle-web-parity-retention`, а затем `original-session-termination`;
7. после correction передаёт Мире новый stable exact head; полный coordinator cycle повторяется.

Не менять production/domain implementation только ради текущего hidden assertion без доказанной причины.

### Coordinator result

**HOLD.**

На `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`:
- G-F01 — CLOSED;
- G-F02 — CLOSED;
- G-F03 — CLOSED;
- G-F04 — CLOSED;
- **G-F05 — OPEN**.

Все CI/regression evidence кроме targeted Forum-control — SUCCESS. Stage H остаётся blocked до нового PASS G.
Correction owner — **Лена** по действующему прямому назначению владельца.

## Superseding exhaustive Stage-G review — G-F05 root cause

Этот раздел заменяет прежний вывод checkpoint, будто DB `read_ok` доказывал успешный model-facing
`read_owner_user_private_profile`. Это было слишком сильное заключение.

### Подтверждённая причина G-F05

На exact head `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b` current protected-read delivery делает два canonical read:

1. первый результат сохраняется и публикуется;
2. после GitHub IO `overview-ingress.server.ts` заново читает защищённую projection и требует
   `canonicalJson(fresh.result.projection) === canonicalJson(outcome.result.projection)`.

Для `read_owner_user_private_profile` это условие структурно неверно:
- `PostgresOwnerUserProfile.readTarget()` на каждом чтении создаёт новый `observedAt` из
  `transaction_timestamp()`;
- `read-projections.ts` включает `observedAt` в model-facing private-profile projection;
- freshness-check сравнивает **всю** projection, включая этот observation timestamp.

Следовательно сохранённый private-profile row может быть корректным `read-ok`, но delivery повторно
читает другой `observedAt` и возвращает `stale / projection-changed`. Это полностью объясняет две
одинаковые targeted failures: private-profile request существует и публикуется, но следующий
`read_user_profile` уже не запускается.

Классификация: defect существовал до Stage G, но является **external current-stage blocker** — без его
исправления обязательный Stage-G lifecycle connected proof завершить нельзя. Это не основание менять
lifecycle domain command.

### Полный remaining-scope audit

После установления причины review **не остановлен на G-F05**. Проверены весь оставшийся Stage-G scope,
все 22 changed files/relevant reverse consumers и недостигнутый browser tail.

- Все 13 Stage-G account write operations присутствуют и имеют browser + real-PG regression coverage.
- Authorization/settings/measures/appeals connected markers на exact head пройдены.
- Lifecycle canonical web route, native command, replay/event/retention source paths и PG regressions проверены.
- Public deleted identity + retained-content tail source paths проверены; отдельного confirmed defect не найдено.
- Финальный original-session termination path прослежен через access-token admission, original persisted
  `sessionId`, refresh insertion admission и replacement-session denial.
- Exact-head DB CI отдельно выполнил `tests/database/forum-control-oauth.test.ts` **7/7 PASS**, включая
  deletion original session → old access token inactive/401 → old refresh rejected даже при replacement Owner
  session; `tests/database/forum-control-stage-g.test.ts` — **13/13 PASS**.
- Main CI и все 11 applicable regression acceptance остаются SUCCESS.

**Других подтверждённых current-Stage-G defects на текущем exact head не найдено.**

Остаётся ровно одно runtime условие, которое невозможно фактически закрыть на этом head: browser marker
`original-session-termination` расположен после G-F05 и поэтому targeted suite до него не доходит.
Его source + exact-head DB integration path проверены, но connected-browser proof будет получен только
после correction G-F05. Если он опровергнет source/DB evidence, это будет новое runtime evidence, а не
непроверенный участок текущего source audit.

### Updated correction criterion

Лена исправляет **подтверждённую self-stale protected-read freshness semantics** минимально, без изменения
lifecycle domain behavior:

- volatile observation metadata не должно само по себе инвалидировать неизменившийся private profile;
- meaningful lifecycle/session/history changes между stored result и final delivery по-прежнему должны
  fail closed / требовать fresh result;
- private projection не должна терять privacy boundary;
- добавить regression, который воспроизводит два successive private-profile reads с разным observation time
  и доказывает корректную delivery freshness semantics;
- connected suite должен пройти lifecycle parity/retention и затем `original-session-termination`.

После correction — один новый stable exact head и полный coordinator checkpoint.

## G-F05 correction checkpoint — `3dfcc6c393a336e600b2c59ea9c64eb217688660`

### Source review

Correction относительно `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b` меняет ровно три файла:

- `app/forum-control/canonical-reads.server.ts`;
- `app/forum-control/overview-ingress.server.ts`;
- `tests/database/forum-control-stage-g.test.ts`.

Private-profile freshness теперь исключает только top-level volatile `observedAt`; все остальные поля
private projection и все остальные protected reads остаются exact. Новый real-PG regression проверяет
successive observations, session creation/expiry, History, lifecycle/retention и denial/privacy.

Fresh whole-Stage source/reverse-consumer review нового blocker в correction не подтвердил.

### Exact-head verification

Main CI `46563449457` — **SUCCESS**:
- 125 database files PASS;
- 2091 database tests PASS;
- `forum-control-stage-g.test.ts` — **14/14 PASS**;
- `forum-control-oauth.test.ts` — **7/7 PASS**.

Все остальные реально запущенные applicable acceptance — **SUCCESS**:
- SA04-M2 `46563452726`;
- SA04-L3 `46563453020`;
- AUTH-05 `46563453269`;
- SA05 `46563453007`;
- SA04-S `46563452828`;
- SA06 `46563452801`;
- AUTH-02b `46563453054`;
- SA08 `46563452642`;
- AP-10 `46563452750`;
- SA07 `46563452763`;
- Manual PR controls `46563452784`.

Targeted Forum-control `46563453088` — **FAILURE** на attempt 1 и diagnostic attempt 2 того же exact head.
Обе попытки:
- проходят весь Stage B–F;
- проходят authorization/settings/measures/appeals Stage G;
- теперь проходят `stage-g-native-account-lifecycle-web-parity-retention`;
- через ~0.43 s одинаково падают до `original-session-termination`;
- имеют одинаковый aggregate DB state:
  `registered=359 accepted=332 started=332 finished=332 published=332 read_ok=232 denied=6 unavailable=0`.

**G-F05 CLOSED runtime evidence:** private lifecycle parity/retention marker теперь достигнут в обеих попытках.

## G-F06 — canonical sign-out × Forum-control OAuth final tail не закрыт

### Полный remaining-tail review

После закрытия G-F05 review не остановлен на новом runtime failure. Проверен весь остаток driver после
lifecycle marker:

1. новый native OAuth grant через `mint(page, [read, write, "offline_access"])`;
2. настоящий `POST /api/auth/sign-out` из того же Owner BrowserContext;
3. old access token обязан дать MCP 401;
4. новый Owner login не должен оживить old access token;
5. old refresh token обязан быть отвергнут;
6. external-network guard должен остаться пустым.

Проверены связанные current source paths:
- pinned Better Auth 1.7.7 native `/sign-out` действительно читает signed session cookie и вызывает
  `internalAdapter.deleteSession(token)`;
- OAuth Provider 1.7.7 session-delete hooks планируют session-bound token revocation; opaque access-token
  introspection отдельно fail-closed проверяет existence/expiry session row;
- Vico access admission дополнительно связывает grant с persisted original `sessionId`;
- Vico refresh-token insertion admission требует тот же live original session и не допускает replacement session;
- local MCP fixture превращает inactive/denied introspection в HTTP 401;
- browser network guard имеет единственный final assertion, а inspected login/consent/callback paths остаются same-origin.

Нового доказанного production defect из source review не установлено.

### Существенный пробел evidence

Текущий `tests/database/forum-control-oauth.test.ts` действительно проверяет
“replacement Owner session не оживляет delegation”, но исходную session удаляет прямым SQL:

`delete from session where id=$1`.

Он **не** проходит canonical Better Auth `/sign-out` с включённым Forum-control OAuth provider.
Поэтому exact-head DB 7/7 PASS доказывает post-deletion semantics, но не доказывает сам failing
canonical sign-out integration boundary.

Две connected browser попытки воспроизводят один и тот же final-tail failure, а sanitized driver
на этом участке не имеет fixed subphase markers. По текущему evidence нельзя честно назвать, какой
из шести шагов первый нарушен.

Классификация: **current Stage-G blocker**. Production/domain defect не подтверждён; Stage H нельзя
активировать, пока canonical sign-out connected proof не закрыт.

### One-cycle correction / diagnostic criterion

Лена получает **весь оставшийся final tail одним bounded cycle**, а не первый очередной assertion:

- добавить безопасные fixed markers вокруг всех шести перечисленных subphases без token/session IDs,
  cookies, timestamps, email или raw responses;
- добавить real-PG integration regression, который создаёт genuine Forum-control OAuth grant и завершает
  его source session через настоящий `runtime.handle(.../sign-out)`, а не SQL delete;
- тем же regression доказать old access denial, отсутствие revival после replacement Owner login и old
  refresh rejection;
- сначала установить первую реально нарушенную границу; production/auth/forum-control code менять только
  если canonical sign-out regression докажет production integration defect;
- если canonical sign-out regression проходит, исправлять только доказанный fixture/driver defect;
- проверить **все** оставшиеся subphases до handoff, не останавливаться на первом исправленном assertion;
- сохранить private transport, no external network, original-session binding и existing OAuth/revocation semantics;
- передать один stable exact head после full Stage-G source-level self-check; CI/acceptance не запускать и не анализировать.

### Coordinator result

**HOLD** на `3dfcc6c393a336e600b2c59ea9c64eb217688660`.

- G-F01–G-F05 — CLOSED;
- **G-F06 — OPEN**;
- Main CI + все остальные applicable acceptance — SUCCESS;
- targeted Forum-control — deterministic FAILURE twice only in final original-session-termination tail.

Stage H остаётся blocked. Correction owner — **Лена**.

## G-F06 diagnostic checkpoint — `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`

### Source review

Diagnostic package relative to `3dfcc6c393a336e600b2c59ea9c64eb217688660` changes only:
- `tests/browser/forum-control/check.py`;
- `tests/database/forum-control-oauth.test.ts`.

Production/auth/domain code is unchanged. Fixed subphase diagnostics expose only phase labels and integer HTTP statuses. New real-PG regression uses genuine login + PKCE/consent/exchange, then canonical runtime `/sign-out`, verifies physical source-session deletion, old access denial, replacement-session non-revival and exact `400 invalid_grant` refresh rejection.

### Runtime localization

Targeted Forum-control run `46566406591` reaches all Stage B–F markers and all Stage G markers through
`stage-g-native-account-lifecycle-web-parity-retention`, then:

- `final-session-mint-start`;
- `oauth-code-exchange-http-429`;
- failure.

No `final-session-mint-ok` or sign-out subphase is reached. Aggregate request counters remain unchanged from the previous lifecycle-complete checkpoint.

The driver performs **21** requests to `/oauth2/token` through the final mint:
- 15 code-exchange mints;
- 2 other direct token requests;
- 4 Stage-G refreshes.

Pinned Better Auth OAuth Provider 1.7.7 enforces the native token endpoint default `max=20`, `window=60s`. With no trusted client IP in this disposable browser fixture, Better Auth uses the shared database key `no-trusted-ip|/oauth2/token`. Requests in the long suite continually refresh that bucket window; the 21st request is therefore rejected with the observed 429.

This is a **local acceptance fixture budgeting/isolation defect**, not evidence of a production OAuth/sign-out defect. Production token-rate-limit semantics must not be disabled or weakened.

### Canonical sign-out evidence

Main CI run `46566402102` initial database attempt had one unrelated unchanged SA05 fault-injection failure:
`rollback-fails discards the connection...` failed only at its post-condition lock probe with PostgreSQL `55P03`.
The new G-F06 tests themselves passed on that attempt:
- `forum-control-oauth.test.ts` — 8/8 PASS, including actual canonical `/sign-out`;
- `forum-control-stage-g.test.ts` — 14/14 PASS.

A diagnostic rerun of only the failed database job on the same exact head is **SUCCESS**:
- 125/125 test files;
- 2092/2092 tests;
- OAuth 8/8;
- Stage G 14/14.

Therefore the first DB failure is not reproduced and is not classified as a Stage-G defect.

All applicable connected regression acceptance other than the targeted Forum-control run are SUCCESS on the same exact head, including AP-10, AUTH-02b, AUTH-05, SA04-S/M2/L3, SA05, SA06, SA07 and SA08.

### Confirmed G-F06 cause and correction boundary

**G-F06 remains OPEN**, but its root cause is now established.

Lena must correct only the local browser fixture/test budget isolation so the independent final-session scenario does not inherit an already exhausted disposable `/oauth2/token` bucket from earlier scenarios. Existing `reset-introspection-budget.ts` is a precedent for fixture-only budget isolation; implementation choice remains with Lena.

Required boundaries:
- keep native production OAuth token rate limiting unchanged;
- keep the native limiter active inside the final scenario;
- reset/isolate only disposable fixture state at a deliberate scenario boundary;
- preserve strict final checks: live mint, actual `/sign-out`, old access 401, replacement-session non-revival, exact `400 invalid_grant`, no external network;
- connected run must reach every fixed final-session marker and `original-session-termination`;
- perform full Stage-G source self-check before handoff; CI/acceptance remain coordinator-owned.

### Coordinator result

**HOLD** on `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`.

G-F01–G-F05 CLOSED. G-F06 root cause confirmed as local token-bucket exhaustion; correction owner remains Lena. Stage H stays blocked until coordinator PASS G.

## Exhaustive pre-correction re-audit — `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`

По прямой команде владельца выполнен новый полный coordinator source/contract pass текущей работы Stage G, не ограниченный G-F06 и не завершающийся на первом подозрении.

Проверено:
- полный cumulative Stage-G diff от accepted F: 24 changed files;
- все 13 Authorization / Registration / Measures / Account lifecycle write operations;
- canonical web writers и их reuse из Forum-control;
- Owner/session/active-account/permission/AP-10/issuer-floor/CAS/History admission;
- transaction/lock order, causal task graph, compound/bulk independence, replay/receipt/rollback и negative classifications;
- private-profile freshness/reverse consumers, fixture application routing и весь final OAuth/session tail;
- актуальные `PROJECT.md`, `PROJECT_STATE.md`, `AUTHORIZATION.md`, `ADMIN_PANEL.md`, `SETTINGS.md`, `SUPER_ADMIN.md` и pinned Better Auth 1.7.7 rate-limit implementation.

Отдельно проверена возможная measure TOCTOU между live preparation и native effect. Finding снят: caller transaction удерживает authorization mutex, live preparation с `lock=true` блокирует target user, а native measure/appeal writer продолжает на том же transaction/client до общего COMMIT.

Повторный проход не подтвердил дополнительных current-Stage-G production/domain/fixture defects поверх уже открытого G-F06.

### Stateful acceptance budget ledger

Pinned Better Auth 1.7.7 и фактический browser driver сопоставлены до следующего возможного limiter failure:
- sign-in: 3 фактических login submissions на весь run; native special limit 3 / 10s;
- authorize: 17 фактических authorization flows; OAuth limit 30 / 60s;
- token: 21 фактический `/oauth2/token` request к final mint; OAuth limit 20 / 60s — единственный подтверждённый overflow;
- introspection: native limit 100 / 60s; disposable exact introspection bucket уже изолируется между bounded scenarios;
- revoke/register/userinfo не создают следующего budget blocker в этом driver.

После корректной fixture-only изоляции token bucket непосредственно перед независимым final-session scenario внутри него остаются два token requests: final authorization-code exchange и ожидаемо отвергнутый old-refresh request. Native limiter остаётся включённым.

### Result

**HOLD.** G-F01–G-F05 остаются CLOSED. G-F06 — единственный подтверждённый открытый blocker текущего Stage G на stable exact head `21ac81d6dd5b14e8cc993e3bdcba73e946ec010e`.

Correction scope не расширяется: Лена исправляет только disposable local token-bucket isolation, не меняя production OAuth/rate-limit semantics, и сохраняет весь fixed final-session tail. После нового stable head Мира повторяет whole-Stage coordinator checkpoint и запускает применимые CI/acceptance.

## Exhaustive coordinator source review — `90b50e87ab55c6a9fc3144620eedb4c6fd7e3822`

По новому правилу `AGENTS.md` перед CI выполнен полный доступный source/contract review всего cumulative Stage G, а не только G-F06. Проверены все 25 changed files, все 13 account-write operations, canonical writers и reverse consumers, task/causal/replay/receipt contracts, model-facing projections, fixture routing/OAuth budget correction и обязательные критерии `PLAN.md`. Exact head повторно подтверждён неизменным.

G-F01–G-F06 остаются source-closed. G-F06 fixture-only token-budget correction по коду корректна: reset ограничен disposable loopback DB, точным allowlist buckets и единственной final-session boundary; native limiter и final assertions не ослаблены.

Новых подтверждённых production/runtime фактов без запуска CI нет. Однако source/contract review подтвердил пять current-Stage-G blockers:

### G-F07 — post-preparation authorization divergence ошибочно превращается в denied

Initial inspection корректно различает неизвестную/запрещённую цель и допустимый snapshot. Но после подготовки задачи live `prepareAccountCommand(..., lock=true)` для authorization-команд может выбросить `AuthorizationNotFoundError` или `AuthorizationForbiddenError` до сравнения frozen/live baseline; общий `writeFailure()` превращает их в `denied / write-admission-denied`.

Это неверно для уже подтверждённого snapshot divergence. Примеры: роль существовала при inspection, затем canonical web удалил её до `rename_custom_role`, `replace_role_grants` или `assign_user_role`; либо `delete_custom_role` был подготовлен на незанятой роли, а затем canonical web назначил эту роль пользователю. По `PLAN.md` изменение snapshot/version после подготовки — `stale`, а initial unknown/forbidden target остаётся `denied`.

**Correction criterion:** сохранить initial denied semantics, но post-preparation disappearance/assignment/другое изменение frozen authorization state классифицировать как stale. Добавить regression на оба класса и доказать отсутствие эффекта/History.

### G-F08 — Stage-G inspection не полностью повторяет canonical validation/applicability

Account inspection подключает часть доменных проверок, но не все обязательные условия canonical writers. Поэтому некоторые заведомо невыполнимые команды получают `read-ok`, могут попасть в подтверждённую task и только при execution превращаются в conflict/stale без intervening state change.

Подтверждённый пример: `resolve_measure_appeal` с `accepted + change`, где restrictions/expiry совпадают с текущей мерой. Inspection принимает команду; canonical AP-10 writer специально отклоняет её как `accepted change must modify the measure`.

Тот же класс расхождения есть по canonical input limits: measure reason/explanation native validator запрещает NUL, create-measure target identity имеет trim/NUL/2048-byte bounds, Owner lifecycle target имеет canonical control-character bounds; Stage-G generic inspection schemas/preflight не везде применяют эти ограничения до state lookup/approval.

**Correction criterion:** пройти все 13 Stage-G operations и выровнять inspection с canonical input validation и current-state applicability без второго domain backend. Детерминированно невалидная/невыполнимая команда должна быть отвергнута до `prepare_task`; stale резервируется для реально изменившегося после snapshot состояния. Regression должен покрыть no-op accepted-change и representative canonical input-boundary cases.

### G-F09 — private AccountPreparation.facts выдаётся model-facing

Stage-G account preflight делает `preconditions: Object.entries(state)`, где `state` — private `AccountPreparation { accountCommand, revision, facts }`. Затем `publicStep()` без фильтра отдаёт эти preconditions наружу и в inspection result, и в prepared-task page.

В результате модель получает внутренний JSON `facts` и `accountCommand=true`. `facts` содержит CAS/causal snapshot: raw role/grants/overrides, measure/appeal state, authorization position, target authorization и account timestamps. Эти данные нужны серверу для immutable CAS, но не являются minimal model-facing projection.

**Correction criterion:** сохранить полный exact snapshot только в private artifact/manifest для digest/CAS/causal execution; public inspection/task projection должна содержать только явно нужные target/revision/consequences/preconditions. Добавить отрицательные tests, что private `facts`/internal marker не выходят через tool result/status/task page.

### G-F10 — отсутствуют ссылки на ID результата предыдущего шага

`PreparedStep.args` содержит только concrete inspection args; result-reference формы нет. Для compound task `commandId` создающего шага назначается лишь при `registerWrite()` после task preparation. Поэтому шаг B нельзя заранее inspect/prepare, если его target ID создаётся шагом A.

Текущие примеры Stage G: `create_custom_role → assign_user_role/rename/replace grants` и `create_measure → change_measure/lift_measure`. Они требуют второй task/второго подтверждения, хотя `PLAN.md §3.6` прямо требует, чтобы ожидаемый ID результата A был формализован ссылкой на exact committed receipt и использован B без динамической подмены цели.

**Correction criterion:** реализовать закрытую typed result-reference semantics для заранее объявленной зависимости на created ID: ссылка входит в immutable manifest/digest до подтверждения, разрешается только из exact committed predecessor receipt и не допускает произвольной новой цели. Проверить positive create→dependent-step и forged/missing/wrong-receipt cases. Если correction затрагивает generic Stage-E/F task foundation, проверить его blast radius, не расширяя product scope.

### G-F11 — обязательный per-write web parity proof неполон

`PLAN.md §8`, критерий 2/7 требует: для каждого write tool сравнить result, native History и notifications с web на равном исходном состоянии.

Stage-G tests исполняют account tools и отдельно проверяют ряд canonical web transitions/A→B→A. Существующие web acceptance suites подтверждают сами canonical routes. Но нет equal-initial-state parity matrix для всех 13 Stage-G tools; connected Stage-G browser path использует только выбранные web operations. Раздельное существование web-теста и Forum-control-теста не доказывает требуемое сравнение каждого tool.

**Correction criterion:** добавить bounded parity evidence для всех 13 Stage-G writes на equal initial state: canonical resulting state/receipt semantics, native History и ожидаемые notifications либо доказанное отсутствие notification side effect. Production менять только если parity test выявит реальное расхождение.

### Coordinator result

**HOLD. CI/acceptance на `90b50e87ab55c6a9fc3144620eedb4c6fd7e3822` НЕ ЗАПУСКАЛИСЬ.**

Причина: по актуальному `AGENTS.md` CI разрешён только после завершённого самостоятельного review без открытых findings. Доступный source/contract pass завершён; сверх G-F07–G-F11 дополнительных current-Stage-G source blocker не подтверждено. Runtime остаётся непроверенным до нового correction head.

Следующий correction owner — Лена по действующему назначению владельца. Все G-F07–G-F11 передаются одним package; после её полного self-check нужен один новый stable exact head. После handoff Мира заново проводит whole-Stage source review нового head; CI/acceptance запускаются только если этот review не оставит открытых findings.


## Coordinator correction re-review — `6b32c1bcc539e0a23822e76c5956c8b2a01be537`

Полный повторный source/contract review выполнен **до CI** по актуальному `main/AGENTS.md`. Проверен весь cumulative Stage G от принятого Stage F, correction diff G-F07–G-F11, reverse consumers и blast radius generic task/receipt machinery. Exact implementation head повторно подтверждён неизменным.

### G-F07–G-F11

1. **G-F07 — CLOSED source-level.** Initial missing/forbidden authorization targets остаются preflight refusal; после frozen preparation disappearance/assignment/slug occupation переводятся в stale через lock-time `AccountCommandStale`. Native writer остаётся единственным mutation path, effect/History при stale отсутствуют.
2. **G-F08 — CLOSED source-level.** Account inspection повторно использует canonical validators/applicability для всех 13 operations: authorization normalization, measure target/reason/restrictions/expiry, accepted-change must modify, version exhaustion, registration no-op/version rules и lifecycle account-id/activity. Проверки повторяются native writer под locks.
3. **G-F09 — CLOSED source-level.** Private `AccountPreparation { accountCommand, revision, facts }` остаётся только в protected artifact/manifest. Inspection и undispatched task/status projection строятся через `publicAccountPreconditions`; raw `facts`, targetAuthorization, authorizationPosition, issuerFloor, updatedAt и internal marker наружу не выходят. Published committed receipts остаются allowlisted.
4. **G-F10 — CLOSED source-level.** Шесть Stage-G target fields принимают только typed `{createdBy: inspectionId}`. Reference входит в immutable args/digest, обязан ссылаться на earlier matching creator в том же target group и не допускается как forward/cross-goal/missing producer. Execution получает concrete ID только из exact committed predecessor receipt и для role/measure creation дополнительно связывает receipt с native History event/position; forged/missing/wrong receipt fail closed. Existing Stage E/F manifests/replay остаются совместимы.
5. **G-F11 — CLOSED source-level.** Добавлена equal-initial-state twin-schema parity matrix для всех 13 Stage-G writes: canonical native writer vs actual Forum-control inspect/prepare/dispatch, full affected domain state, native History/lifecycle, notifications/suppressions и replay. Connected browser отдельно проходит реальные canonical web POST routes для всех 13 операций, поэтому thin web adapters также покрыты.

### Whole-Stage / blast-radius review

- Все 28 cumulative changed files и correction reverse consumers просмотрены; schema migration для Stage G отсутствует.
- Account transaction admission остаётся внутри существующих canonical authorization/registration/AP-10/lifecycle writers. Caller-owned transaction не создаёт второй backend и сохраняет effect + History + durable receipt atomicity.
- Causal account reducer принимает только доказанные committed predecessors; external ABA и unrelated divergence остаются stale. Bulk dependency keys не превращают независимые measure targets в одну цель.
- Existing Stage E/F ordered execution, skipped/partial/replay/status semantics не изменены. Structure-create использует deterministic preparation facts; новая Stage-G result-reference форма не подменяет старые structure/topic paths.
- Model-facing write API по-прежнему принимает только `taskId,targetIndex,stepIndex`; actor/target/replacement args после confirmation отсутствуют.
- Browser fixture подключает реальные Stage-G web POST routes только в disposable loopback DB; mail disabled. G-F06 token reset остаётся fixture-only, exact-key allowlist. Correction не добавил token mint/refresh requests; добавленные Stage-G read/write checks разделены дополнительными introspection resets. Final source-session scenario по-прежнему получает isolated token bucket и сохраняет native limiter assertions.
- Новых current-Stage-G source blocker’ов сверх закрытых G-F01–G-F11 **не подтверждено**.

### Source checkpoint

**SOURCE REVIEW PASS на exact head `6b32c1bcc539e0a23822e76c5956c8b2a01be537`.**

По `AGENTS.md` coordinator CI/acceptance теперь разрешены. Runtime/connected PASS пока не заявляется до фактического завершения и проверки workflow runs на этом exact head.


## Coordinator exact-head runtime checkpoint — `6b32c1bcc539e0a23822e76c5956c8b2a01be537`

После source-review PASS Мира самостоятельно запустила `run:ci` и `run:acceptance` на неизменном exact head. Два label-events дали ожидаемые duplicate skipped runs; ниже учитываются только реально исполнявшиеся runs.

### Clean evidence

- CI `checks` job `142759704372` — **SUCCESS**: accepted migration protection, lint, typecheck, ordinary test suite, build, UI preview build, migration metadata, Drizzle schema parity.
- Connected/regression acceptance — **10/10 SUCCESS**:
  - SA04-L3 authorization Owner — `46680367882`;
  - SA04-M2 AP-10 AccountState — `46680367766`;
  - SA04-S complete AccountState — `46680368339`;
  - SA05 Owner deactivation — `46680368649`;
  - SA06 native monitoring — `46680367872`;
  - SA07 background/localization/files/data/integrations — `46680368266`;
  - SA08 Overview/whole-program entry — `46680367940`;
  - AUTH-02b email verification — `46680367796`;
  - AUTH-05 anti-abuse — `46680367929`;
  - AP-10 isolated browser — `46680368334`.
- Manual PR controls `46680367378` и `46680368030` — **SUCCESS**.

### G-F12 — parity snapshot сортирует text position вместо numeric position

Main CI `46680367339` завершился **FAILURE** только из-за database job `142759703497`; `checks` при этом SUCCESS. В database suite: 125 files / 2101 tests PASS и **1 test FAIL** — `tests/database/forum-control-stage-g-parity.test.ts`.

Падение на `set_google_registration`:
- ожидаем новый `settings.registrationChanged`;
- parity delta получил прежний `role.deleted` position `9`.

Причина подтверждена по коду теста. Snapshot выбирает `position::text` под output-name `position`, затем делает `ORDER BY position`. После появления position `10` PostgreSQL сортирует output text лексикографически (`1,10,2,...,9`). Дальнейший `slice(before.history.length)` поэтому берёт старую строку №9 вместо новой №10. Это **fixture/test defect**, не доказанный production writer defect. Тот же latent ordering defect есть у `owner_events` snapshot, где `position::text` также сортируется через неоднозначный output-name.

**Correction criterion:** parity snapshot/delta должен использовать устойчивый numeric ordering/identity исходной bigint position для `admin_history` и `owner_events`, не зависеть от десятичной строковой сортировки и продолжать доказывать ровно один ожидаемый native event, exact receipt eventId и отсутствие лишних событий для всех 13 Stage-G writes. Не ослаблять equal-state comparison или History/notification assertions.

### G-F13 — final OAuth token-bucket reset очищает не фактический native bucket

Forum-control local OAuth Chromium acceptance `46680367737` завершился **FAILURE** в единственном финальном scenario:
- все Stage D/E/F markers прошли;
- Stage G прошли:
  - `stage-g-native-authorization-causal-web-aba`;
  - `stage-g-native-registration-causal-web-aba`;
  - `stage-g-native-measures-overlap-web-aba-appeal-stale`;
  - `stage-g-native-measure-appeal-outcomes-replay`;
  - `stage-g-native-account-lifecycle-web-parity-retention`;
- `terminal-status-timeout` и `receipt-observation-timeout` отсутствуют;
- сразу после `reset_introspection_budget(include_token=True)` финальный authorization-code exchange вернул **HTTP 429**;
- `original-session-termination` не был достигнут.

Текущий helper при `--include-token` удаляет только literal key `no-trusted-ip|/oauth2/token`. Runtime доказывает, что это **не фактический native token bucket данного built-Worker fixture**. Следовательно прежний G-F06 source conclusion о точном ключе был неверен. Production rate-limit semantics не обвиняются: failure относится к disposable acceptance isolation.

**Correction criterion:** в disposable loopback fixture определить/очистить фактически используемый native Better Auth bucket для exact `/oauth2/token` boundary, не выключая limiter и не очищая production/неотносящиеся budgets. Final scenario должен после isolation успешно получить token, затем сохранить все исходные проверки: sign-out, old access 401, replacement session не оживляет старый access, old refresh возвращает `invalid_grant`, external calls отсутствуют, marker `original-session-termination` достигается. Добавить явное fixture evidence, исключающее повторное молчаливое предположение о неверном prefix/key.

### Runtime result

**HOLD. G-F12 и G-F13 OPEN как единый correction package.**

Это полный runtime pass текущего exact head: кроме этих двух failures, других реально исполнявшихся workflow/acceptance failures нет. Старый head не rerun-ить: оба failures детерминированы и требуют изменения fixture/test source.

Лена исправляет G-F12–G-F13 одним пакетом и после полного author source self-check передаёт один новый stable exact head. CI/acceptance Лена не запускает. После handoff Мира снова делает whole-Stage source/blast-radius review нового exact head; только при source-clean результате Мира повторно запускает применимые coordinator CI/acceptance.


## Exhaustive correction source review — `0fb128d554cd22b95ef0f33f71f1a162f4030c97`

После G-F12/G-F13 correction выполнен новый полный coordinator source/contract pass **до CI**.

Проверено:
- весь cumulative Stage G из 28 changed files относительно принятого Stage F;
- все 13 account-write operations end-to-end: closed inspection schema → immutable preparation → dependency graph → dispatch → native writer → History/event → durable receipt → replay/status/publication;
- typed `{createdBy}` result references, 3+ step chains, ordering/skip/partial semantics и predecessor receipt binding;
- canonical authorization/registration/AP-10/lifecycle validation, lock order, caller-owned transaction, unknown COMMIT/rollback/reconciliation;
- private/public projection boundary, retained receipt admission и permission gates;
- actual web route reachability, equal-state 13-write parity test and connected browser tail;
- G-F12 numeric History/lifecycle ordering correction and G-F13 actual native token-bucket fixture isolation;
- reverse consumers and accepted G-F01–G-F11 architecture/decisions.

Во время прохода отдельно проверялись возможные дополнительные defects вокруг global authorization revision, same-account measure serialization, target `updatedAt`, assigned-role delete classification, auth dependency grouping и скрытых CAS facts. После сверки с `PLAN.md`, accepted Stage-F preflight, G-F01 correction и Stage-G RESULT эти кандидаты **не подтверждены как новые defects**: соответствующие semantics являются ранее принятыми Stage-G preconditions/dependency decisions либо не противоречат canonical writer contract.

G-F12 source correction закрывает фактическую причину предыдущего DB failure: text-serialized bigint position теперь сортируется по underlying numeric `admin_history.position` / `owner_events.position`, дополнительно проверяются prefix preservation и numeric monotonicity.

G-F13 source correction больше не предполагает literal no-IP key. Disposable helper определяет persisted native endpoint buckets по фактическому key suffix, ограничен loopback exact fixture DB/public schema, очищает только запрошенные `/oauth2/introspect` и opt-in `/oauth2/token`, а после final mint требует фактический native token counter = 1. Production limiter не выключается и не меняется.

**SOURCE REVIEW PASS** на exact head `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.

После полного доступного source/contract pass дополнительных current-Stage-G source blockers не подтверждено. Это не утверждение об абсолютном отсутствии неизвестных дефектов и не runtime PASS. По актуальному `AGENTS.md` coordinator CI/acceptance теперь разрешены только на этом неизменном exact head.


## Final coordinator checkpoint — `0fb128d554cd22b95ef0f33f71f1a162f4030c97`

После exhaustive source-review PASS Мира запустила coordinator-only `run:ci` и `run:acceptance` на неизменном exact implementation head.

### Exact-head runtime evidence

- Main CI run `46720509588` — **SUCCESS**.
  - `checks` job `142904311062` — **SUCCESS**: migration-history guard, lint, typecheck, test, build, UI preview build, migration metadata и Drizzle schema parity.
  - `database` job `142904310543` — **SUCCESS**.
  - database suite: **126/126 files, 2102/2102 tests PASS**.
  - `tests/database/forum-control-stage-g-parity.test.ts` — **PASS**, поэтому G-F12 numeric ordering correction подтверждена runtime.
- Forum control local OAuth Chromium acceptance `46720508680`, job `142904307444` — **SUCCESS**.
  - все Stage D/E/F markers достигнуты;
  - все Stage G markers достигнуты;
  - `final-token-budget-cleared-1`;
  - final code exchange — HTTP 200;
  - `final-token-budget-native-count-1`;
  - sign-out — HTTP 200/success;
  - old access — 401;
  - replacement session не оживляет old access — 401;
  - old refresh — 400 `invalid_grant`;
  - no-external guard PASS;
  - `original-session-termination` достигнут;
  - `terminal-status-timeout` / `receipt-observation-timeout` отсутствуют.
  Это закрывает G-F13 runtime.
- Остальные реально запущенные connected/regression acceptance — **10/10 SUCCESS**:
  - SA04-M2 `46720508751`;
  - AUTH-05 `46720509097`;
  - SA04-L3 `46720509022`;
  - SA04-S `46720508629`;
  - SA05 `46720508704`;
  - SA06 `46720508600`;
  - SA07 `46720508696`;
  - AUTH-02b `46720508776`;
  - SA08 `46720508709`;
  - AP-10 isolated `46720508586`.
- Manual PR controls `46720508853` и `46720510071` — **SUCCESS**.
- Duplicate label-event runs с `skipped` не считаются выполненными проверками.

### Coordinator result

**STAGE G — PASS** на exact head `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.

G-F01–G-F13 закрыты. После полного доступного source/contract review и полного exact-head runtime pass дополнительных current-Stage-G blocker'ов не подтверждено. Stage G завершён; следующий bounded этап по принятому PLAN — Stage H (Complaints). Реализация Stage H в рамках этого checkpoint не начинается.
