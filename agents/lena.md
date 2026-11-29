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

## D3 — actual connected write transport and reconciliation

Checkpoint #407 exact head `627a327fe38558c97a1563f76330cf861edfbf6d`, accepted C base unchanged. D3 implementation and changed-path source review complete; full Stage D author self-check (D4) still required, no coordinator handoff yet.

- `overview-ingress.server.ts`: bounded, unique-key JSON input; independent closed read and Pin/Unpin guards; actual bearer required scope read/write, native grant admission, durable registration, original canonical request ID for replay aliases. Signed GitHub webhook uses existing accept/claim; only a successful write claimant calls `completePin` with one fresh Client, then publishes opaque receipt outside transaction. On exception, a fresh connection can mark the same unfinished attempt uncertain, never overriding committed receipt. Existing read path remains separate.
- `request-store.server.ts`: status/receipt scope explicit; direct write result uses write scope, read status uses read scope; same-integration rebound access only minimal finished write receipts. Expired started attempt reconciles only after current account/grant/request locks prove it can be closed, using the original attempt (never executes an effect); lock failure leaves outcome unknown. Receipt result unavailable does not masquerade as mutation denial. Five-minute delivery expiry does not discard retained write receipts.
- `read_request_status` returns published write receipt or honest pending/unknown. `read_task_status` returns existing single-step progress with verified receipt gating; undispatched preparation keeps old Stage C paging. Status never calls accept/claim/completePin or submits a write.
- Connected MCP fixture advertises only Pin/Unpin write tools, checks token scopes and exact 0/0 indices, invokes real Worker transport; unconnected Stage A synthetic tools unchanged. Worker fixture follows canonical request ID in bounded polling, preserves taskId/commandId. No production wiring.
- Browser fixture seeds one ordinary topic using native ForumService. Preserved prior A–C acceptance assertions except synthetic pin expectation replaced by real connected write contract. Added direct Worker read-only/unknown/forged-target checks, genuine pin/unpin, request and receipt POST ACK loss, redelivery, new UUID dedup, task status, stale, no-op, actual read_topic + History event identity/count, opaque GitHub envelope/privacy. GitHub fixture now respects actual 50-item pagination bounds; diagnostics only allowlisted states. DB lost COMMIT cases now also exercise uncertainty marker, expired attempt closure, late claimant exclusion, retained authoritative commit.
- D3 changed 8 files; exact head and diff checked. No CI/acceptance/tests executed or analyzed; runtime/typecheck not verified.

## Next D4 — complete author self-check and handoff

Re-check full Stage D diff vs accepted C and root PLAN/TASK, all 8 required results in assignment, actual wire/schema/DTO compatibility, transaction/lock/rollback/unknown/replay/revocation and task snapshot retention/privacy, web parity including D1 test setup, migration/journal/snapshot/manifest and all explicit migration fixtures, pinned Worker/runtime constraints, local connected acceptance path and Stage A–C regressions. Verify entire required scope before declaring author self-check complete; repair confirmed issues only, then update service WORKFLOW and handoff to Mira exact stable head. No CI/acceptance run or read. Stage E remains blocked until Mira PASS.
