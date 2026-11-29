Этот файл хранит персональную рабочую память Лены по данной задаче.

# Лена — ChatGPT-control Stage E

Implementation PR: **#408**  
Branch: `feature/chatgpt-forum-control-stage-e`  
Base: accepted Stage D `feature/chatgpt-forum-control-stage-d` exact head `28aba9411c47839258048fad5cec0ec25027ceed`  
Initial setup head: `29b0970b3cb18ad977d1cc100ce46527ae5f786b`

## Активное назначение

Реализовать bounded **Stage E: составные и массовые задачи** по принятому root `PLAN.md`.

Критерий результата:

1. Одна подготовленная задача хранит фиксированный неизменяемый набор targets/steps и не может расширяться после подготовки.
2. Compound execution соблюдает заданный порядок и causal preconditions; следующий зависимый шаг не стартует после существенного failure/unknown, а получает корректный `skipped`.
3. Partial result сохраняет уже committed шаги и честно отражает stale/conflict/denied/unavailable/outcome-unknown по каждому шагу.
4. Bulk targets остаются независимыми там, где это предусмотрено планом: локальный failure одной цели не добавляет новые targets и не обязан останавливать другие независимые цели.
5. Existing Stage D single-write/replay/receipt/authorization semantics переиспользуются, а не дублируются.
6. Набор write families не расширять: Stage F–H вне scope. Production/Stage 6 и параллельные AI tracks не трогать.
7. Добавить repository/local acceptance, достаточный для compound и bulk criteria из принятого PLAN, без fake domain success.

После реализации выполнить полный source-level author self-check всего bounded Stage E и взаимодействия с accepted Stage D. CI/acceptance не запускать и не анализировать — это делает Мира.

Передать Мире stable exact head #408 и краткий source evidence. Stage F не начинать до coordinator PASS Stage E.


## E1 — immutable manifest and durable step identity

Checkpoint #408 exact head `d48ed1c4a276a8b22e669af02fd8ce380b174fce`, accepted D base `28aba9411c47839258048fad5cec0ec25027ceed`. E1 implemented and changed-path source review performed; Stage E is NOT complete.

- Forward migration `0083_forum_control_stage_e` adds nullable task_id UUID, target_index/step_index integer, unique(task_id,target_index,step_index). Backfills every canonical Stage D command to taskId=commandId and coordinates 0/0, preserving old receipts/replays. Read rows and aliases remain null. Existing command_id unique stays authoritative for the command identifier. Snapshot, journal, schema, production manifest and explicit OAuth fixture updated; structural comparison confirms all unrelated metadata unchanged. Existing table grants suffice; no production change.
- `prepared-task.server.ts` centralizes existing Stage C immutable types and full manifest validation: complete digest bound to grant, modes/counts (at most 100 total steps), exact inspected operations/args, contiguous coordinates, duplicate exclusion, exact causal after indices derived from shared resources, independent bulk target resources. Preflight task-status validates this same artifact. `selectPreparedPin` selects only declared operation/target/baseline. Existing `preparedPin` and wire guards still allow single only pending ordered admission.
- `request-store.server.ts` canonical lookup, registration, alias dedup, claim and saved input checks now use durable step tuple; receipt, artifact lookup and readback distinguish taskId/commandId. Existing single-step commandId=taskId remains unchanged. Ingress uses explicit row.taskId and commandId after registration. Added source-level contract cases for compound/bulk manifest, mismatch/tamper/dependencies and preservation of single dispatch boundary; database fixture asserts actual tuple uniqueness and alias nulls.
- Verified exact head and 13-file diff, full new manifest decoder/pin selector and changed store/ingress paths, schema metadata and native fixture migration route. Main and root PLAN unchanged since previous review. No tests or CI executed/read; typecheck/runtime not verified.

## Next E2 — ordered and causal execution

Connect only Pin/Unpin in multi-step tasks, with Stage D native transaction and receipt path. Remove single guards only after registration/execution enforce the following together:

1. Canonical row unique per tuple, allocate new stable commandId for non-single step (generated once; lookup tuple on replay); preserve Stage D single taskId=commandId and all alias/expiry behavior. No fabricated commandId for unknown pre-registration results (output schema permits omitted commandId until known). Propagate actual taskId/commandId through ingress and Worker fixture; no fake domain write families.
2. Under existing Owner account/session/grant locks (serialize registration and completion) validate complete manifest, exact selected tool and all preceding group steps; establish one active step at a time within task. Pending/unknown predecessor blocks registration, terminal local failure causes later dependent/ordered steps skipped, independent bulk targets can proceed after local failure/unknown once no in-flight effect is active; don't silently resume. Recheck order within effect transaction; avoid locking domain after History and avoid new external I/O under locks. No Stage F–H executor expansion.
3. For same-topic pin→unpin or unpin→pin causal sequence, use committed prior receipt with canonical pin position and actual postcondition; verify original invariant fields plus exact own transition, reject external ABA. Native writer returns postcondition/version via existing transaction; no-op version remains same, History event ID retained. Don't just substitute current state. Receipt persists version atomically with effect. Other independent steps compare original snapshot. Unknown or failed predecessor never advances causal baseline.
4. Preserve receipt retention, honest rollback/unknown and same-integration rebind. Add focused DB cases for ordered two-step success, stale after web interference, out-of-order/duplicate, local failure/unknown, independent bulk target. Add final E3 read_task_status aggregate, skipped/partial and bounded pagination/retention, actual connected acceptance and full author self-check; only then hand to Mira.

Current scope boundary: E1 is a safe foundation only, not completed compound execution. Stage F+ and Stage 6 stay blocked.
