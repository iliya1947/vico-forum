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

## E2 — ordered and causal execution

Checkpoint #408 exact head `60186fc9cb826fb193e2b179f12cf255244ebaf2`, accepted D base unchanged. E2 implementation and changed-path source review completed. Stage E is not ready for handoff until E3 and full author self-check.

- `registerWrite` uses the durable unique task tuple; single retains taskId=commandId, compound/bulk allocates a distinct server UUID once per coordinate. Alias replay and same-ID/different-digest conflict remain unchanged. `manifest_digest` retained on canonical row after input cleanup: later steps cannot use a replaced/extended manifest. Pending migration 0083 includes column and backfill from prior D input for active single commands; historical D single receipts remain valid without version/digest. Snapshot/schema/manifest parity structurally checked; unrelated metadata unchanged.
- `orderedPinBaseline` validates declared coordinate and exact manifest under existing Owner account/session/grant locks at registration and again during native commit. Each prior step of the same group must be committed; a pending predecessor rejects premature dispatch, a failed/expired/uncertain predecessor returns skipped without registering another executable step. Earlier bulk goals must be complete or stopped; independent next goal may proceed despite local failure/unknown. A live pending attempt elsewhere in the task blocks new dispatch. No task grows dynamically. Known common invalid grant/DB unavailability remains fail-closed through native admission/storage; no invented shared-failure classification.
- For declared causal dependencies, executor uses prior immutable committed receipt and version, validates exact original baselines, target/op/command identity and actual changed/no-op transition. Changes only pin state and pinPosition in expected snapshot; unrelated fields remain original. Native `applyTopicPin` compares that baseline under same topic lock and returns actual post-version from canonical state after History. Receipt version persisted atomically with native effect and History, no-op retains old version, external ABA rejected. Existing web path unaffected (no extra post-query for web). Execution failure recorded by D rollback/unknown path, not silently retried. A skipped step has no executed command row; aggregate must derive skipped from durable predecessor state.
- Connected MCP now accepts bounded 0..99 coordinates for Pin/Unpin only; ingress and Worker preserve actual task/command IDs, omit commandId if initial response/registration result is unknown. Unregistered skipped returns explicit code. Stage A standalone and other write families unchanged. Generic Stage A descriptor still permits safe integer coordinates; actual prepared-task bounds enforced at connected admission.
- Added DB scenarios for causal success including first-step no-op, cross-step request ID conflict, replay, external web ABA after first commit, partial result with later skipped and independent bulk target, manifest replacement after first commit, actual ambiguous COMMIT and independent continuation. Updated D exact receipt and no-op expectations for actual version. Source review of changed 12 files, exact head/base, migration and native admission/receipt paths; no CI/test execution or result analysis. Runtime/typecheck not verified.

## Next E3 — task status aggregation, connected acceptance and final review

1. Replace single-only `inspectTaskWrite`/ingress special branch with bounded ordered task status across all fixed targets and steps. Use original manifest with same grant only, validate retained digest against rows, distinguish never-dispatched pending, predecessor failure/unknown skipped, registered/started pending/unknown, expired not-started stale, proven outcomes. Status must never register/claim/dispatch. Use verified GitHub receipt gating for each finished write via existing `observeWrite`, no committed or changed before permitted receipt. Aggregate transport status honest (pending/unknown/unavailable/published); maintain Stage C undispatched preparation paging. Respect task cursor and page size, no new capability. For old/rebound receipt-only cases do not expose private manifest or old inspection args; provide only permitted minimal actual receipts. Preserve existing D single status response and retained single receipt (including after artifact expiry); reconcile how multi-task status behaves after artifact expiry/rebind without fabricating missing goals or new authority. Consider retained minimal ordered task metadata only if necessary for the accepted PLAN. Keep exact digest/authorization and per-step status semantics aligned with E2's order checks.
2. Add real connected OAuth/GitHub/Worker/DB browser acceptance for compound causal Pin/Unpin, external conflict/partial+skipped, bulk independence, fixed target set, per-step receipt verification and status-only non-dispatch. Reuse fixture budget and GitHub 50-item pagination bounds; avoid exceeding fixture 100-comment search window unintentionally (use bounded fixture segments if needed). No fake domain success; actual native web or separate canonical operation for interference. Add focused DB coverage for task status pagination, unknown/revocation/expiry/rebind and no extra commands. Do not run CI/acceptance.
3. Full bounded Stage E source-level author review against root PLAN and accepted D; repair confirmed current-stage issues; hand off to Mira via #400 exact stable head. Stage F and production Stage 6 not active.
