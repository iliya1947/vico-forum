Этот файл хранит персональную рабочую память Лены по данной задаче.

# Лена

По прямому решению владельца Лена (GPT-6.2) заменяет Лиру как основной исполнитель ChatGPT-control там, где нет отдельного назначения другому агенту.

## Активное назначение — Stage D

Implementation PR: **#407**  
Branch: `feature/chatgpt-forum-control-stage-d`  
Base: accepted Stage C `feature/chatgpt-forum-control-stage-c` exact head `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`  
Initial setup head: `afc4a4d43034d2badea44c532e771e1f946f3345`

### Требуемый результат

Реализовать только Stage D принятого root `PLAN.md`: **канонический одиночный write и квитанция**.

1. Первый явный write — Pin/Unpin topic — идёт через существующий canonical writer; существующий web path сохраняет те же domain/authorization/CAS/History semantics.
2. Write tool принимает только подготовленный immutable task step через `taskId / targetIndex / stepIndex`; target/args не подменяются при dispatch.
3. Stable `commandId`, duplicate/replay protection и повторная transport delivery не создают второй effect.
4. Перед effect повторно проверяются live grant/session/Owner/AccountState, permission/resource и актуальная precondition; stale/conflict не исполняется.
5. Native effect, соответствующая History, минимальная write receipt и progress текущего шага имеют доказуемую transactional boundary в соответствии с планом.
6. Потеря ACK/неопределённый commit не выдаётся за отказ или успех: используется `outcome-unknown`; status/reconciliation не повторяет write.
7. Проверить rollback при failure History/receipt boundary и отсутствие эффекта при denied/stale.
8. Stage C read/preflight/transport boundaries сохраняются; production/Stage 6 не активировать.

### Не входит

- compound/bulk execution Stage E;
- остальные write families Stage F–H;
- Actions reserve / full acceptance Stage I;
- production resources, secrets, Site/live OAuth activation;
- User AI и Admin/Moderation AI;
- несвязанный refactor.

### Handoff

После реализации выполнить полный source-level author self-check всего Stage D result и взаимодействия с accepted Stage C. Первый найденный defect self-check не завершает. CI/acceptance не запускать и не анализировать — это делает Мира.

Передать Мире stable exact head #407 и краткий source evidence. Stage E не начинать до coordinator PASS Stage D.

## D1 — канонический Pin/Unpin и transactional seam

Checkpoint #407 exact head `b537cc71218766bfc7f9c9d1474819ccfd189c96` (base accepted C `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`), 5 изменённых файлов. D1 реализован и source-level проверен; Stage D целиком не готов, не передавать Мире.

- `db/forum-repository.ts`: общий `applyTopicPin(tx,input,measureAdmission,prepared?)` используется неизменёнными по интерфейсу web pin/unpin methods. Lock order topic NKU → AccountState → AP-10 → prepared admission (будущие session/grant/request/step locks) → fresh exact baseline → pin/delete → native History. Один caller-owned READ COMMITTED transaction, никаких внешних I/O. Возвращает `{isPinned,changed,historyEventId}`; receipt сохранять в том же tx, ошибку не ловить как успешный commit. `appendForumHistory` теперь возвращает созданный id без нового SQL.
- Один snapshot query `readTopicPinPreparation` (topicId, titleRevisionId, sectionId, locationVersion decimal, visibilityVersion, isPinned, pinPosition decimal). pinPosition = max immutable canonical topic.pinned/unpinned History position; 0 до первого события. Actual transition and History serialized by same topic lock, so A→B→A stale; no-op does not advance. No schema migration for D1. Hidden target absent. Explicit qualified SQL aliases ensure correlated subqueries.
- Hyperdrive reader exposes it; Stage C `inspect_pin_topic/inspect_unpin_topic` captures exactly this tuple and preparation reuses canonical comparison. Other inspection cases unchanged. Existing web writer API/route/admission, pin state mutations and History payload unchanged. No new write tool dispatch.
- DB regression cases added to existing `forum-admin-history.test.ts` for route pin/unpin ABA, stale, real event ID, no-op, unpin, denial, hidden target and synthetic failure after effect/History before commit. No tests/CI executed; runtime/typecheck not verified.

## D2 — durable command, native effect/History/receipt transaction

Checkpoint #407 exact head `81007f0f7e15174b9a315e58a3e213fd0092a156`, accepted C base unchanged. D2 implemented, source self-check performed. Not a Stage D PASS; ingress/MCP/status integration and final self-check remain.

- Migration `0082_forum_control_stage_d`: only two nullable UUID columns on existing request table (`command_id` unique canonical step, `replay_of` for non-executable transport aliases). Schema, snapshot, journal (83 entries), production manifest aligned; structurally compared all unrelated snapshot/manifest content unchanged. Existing table ACL already covers operations; no new privileges/relations or production migration.
- Stage D single task only, indices 0/0; server-generated taskId is stable commandId for that sole step. Canonical request retains original requestId/ref/expiry; new transport UUID for same step creates digest-bound alias without delivery or claim; conflicting UUID/operation rejected. `pin-command.server.ts` validates closed input and exact single manifest, target, expected pin baseline and canonical digest. Registration binds exact manifest digest in private saved input; executor recomputes and compares.
- `PostgresOverviewRequests.registerWrite` requires fresh write grant and already published same-grant preparation. `accept`/`claim` use write scope for canonical write row; alias rejected. Claim never resets started_at; attempt=1 derived from durable marker.
- `completePin(claimed, client)` owns native AuthLifecycleTransaction on same Client with explicit READ COMMITTED. Initial read nonlocking; D1 common writer obtains topic→account locks; then callback checks live exact Owner/session/grant/write scope, client/resource, locked claim, expiry, native effectivePermission and exact registered manifest again. D1 CAS and native effect/History use same Client; last UPDATE sets outcome/result/finished_at and clears input atomically (canonical command row is progress). Known rollback: terminal negative evidence in separate no-effect transaction. Uncertain transaction control: unusable client, throw, never write false negative or reset claim. Receipt kept for 30 days after delivery window, read results retain old 5-minute cleanup. `readPublishedWrite` returns closed minimal receipt after current scope/permission and matching verified receipt ref/comment; explicit `inspect(..., true)` permits only finished write receipt reconciliation by newly bound same exact Owner/same client/issuer/resource/repo. No old read or preparation, no rebind dispatch. `inspectTaskWrite` read-only canonical progress lookup.
- Added 7 DB scenarios (duplicate/alias, no-op/unpin, revoke/stale, replacement manifest, actual History/receipt trigger rollback x2, lost COMMIT acknowledgement x2; first two are grouped), plus updated focused OAuth migration list. No tests or CI run/read; runtime/typecheck not verified. No production activation.

## Next D3 — connect write tools and receipt/status transport

Read exact #407 head and inspect full `overview-ingress.server.ts`, `tests/fixtures/forum-control-mcp.ts`, `tests/browser/forum-control/worker-entry.ts`, Stage C task/preflight descriptors and acceptance. Connect only pin_topic/unpin_topic: actual bearer scope write at request ingress (not grant snapshot alone), closed `isPinWriteRequest`, `registerWrite`, canonical request id for aliases, signed webhook → claim once → `completePin` on its own Client → publish opaque receipt outside tx. Preserve A standalone synthetic fixture, other writes non-dispatchable in connected mode, read flow unchanged. Status reads current grant, supports same-integration rebind only for minimal finished write receipt, never re-dispatches. For write retention check receiptExpired, not delivery expired; handle pending/unknown and terminal receipt without falsely presenting rollback on uncertain COMMIT, including both commit ACK possibilities. Map output to writeToolDescriptor schema and read_request_status wrapper; expose single task-step progress via read_task_status with verified receipt gating, no write through status. Preserve Stage C preparation paging for undispatched tasks, no Stage E execution. Add connected browser/DB contract coverage including actual OAuth and GitHub lost ACK/redelivery, no second effect, stale/deny, no-op, receipt recovery and parity. Final full source-level self-check; then hand to Mira on stable exact head. CI/acceptance only Mira.
