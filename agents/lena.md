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

Next D2: implement durable single-step dispatch/receipt/progress and stable command ID; inspect Stage C saved artifact/request model and constraints, ensure atomic claim + replay, correct lock order (do not use existing account-first withRequest during topic mutation), receipt and History in same transaction, prove rollback/unknown, preserve actual write receipt retention. Use `applyTopicPin` within owned tx, preferably native Client `AuthLifecycleTransaction` and same Client-bound Drizzle query executor; do not nest another BEGIN or open a second connection. Validate immutable single-mode manifest and exact operation/index/grant before effect and again under locks. Stage E+ not activated.
