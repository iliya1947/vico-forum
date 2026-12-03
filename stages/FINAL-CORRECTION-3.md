# Final correction 3 — aggregate package R2-05-F01 + R2-06-F01

Назначение файла — единый bounded correction package для двух остаточных дефектов, подтверждённых полным coordinator review #399 после correction R2-01…R2-06.

## База

- Implementation PR: #399.
- Stable HOLD exact head: `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`.
- Coordinator whole-feature/source review этого head завершён тремя проходами и cross-stage census.
- R2-01, R2-02, R2-03, R2-04 и исходный R2-06 source-closed.
- Открыты только два подтверждённых current-task defect: R2-05-F01 и R2-06-F01.
- Stage 6, production/external configuration и несвязанный product scope не затрагивать.

## Требуемый результат

Один новый stable exact head #399 закрывает оба дефекта ниже без ослабления действующих Owner/grant/session/permission, privacy, replay, immutable-task и retention границ.

### R2-05-F01 — retained negative write result не идентифицирует фактическую цель

**Дефект.** После утраты private preparation artifact или разрешённого rebind `read_task_status` может вернуть завершённый negative step и пригодный `requestId`, но последующий `read_request_status` для `stale/denied/conflict/not-committed/unavailable` возвращает только correlation/status и не позволяет установить canonical target. Два одинаковых неуспешных действия над разными объектами остаются неоднозначными по одному retained `taskId`.

**Готово, когда:**
- для каждого retained завершённого write step, включая допустимые terminal negative outcomes, по `taskId` можно однозначно установить разрешённую минимальную фактическую цель непосредственно либо через выдаваемый `requestId`;
- две одинаковые операции над разными объектами остаются различимы и при negative outcome;
- старые private args/preconditions/preparation snapshot не раскрываются;
- fresh permission/retention/rebind admission и отсутствие повторного исполнения сохраняются.

### R2-06-F01 — потеря первого non-write transport response теряет известный requestId

**Дефект.** Connected MCP path генерирует request UUID до первого вызова Vico. Если первый transport response теряется после возможной durable registration, для write tools correlation сохраняется, а для read/inspection/preparation исключение пробрасывается наружу и превращается в generic MCP error без UUID. Возможную зарегистрированную non-write операцию нельзя штатно сверить через `read_request_status`.

**Готово, когда:**
- потеря первого response после возможной регистрации non-write запроса возвращает безопасную структурированную correlation с тем же локально известным requestId и честным non-success состоянием;
- caller может использовать этот ID в `read_request_status` для сверки уже существующей записи без создания нового запроса;
- решение не утверждает регистрацию или успех там, где факт регистрации неизвестен, и не раскрывает protected payload;
- проверка покрывает canonical read, inspection и preparation path; повторная отправка как способ восстановления не требуется и не должна скрывать outcome uncertainty.

## Author self-check

Перед handoff проверить весь изменённый scope и непосредственный blast radius двух контрактов:

1. retained write receipts/status/rebind/expiry/permission paths;
2. task-status schema и correlation consumers;
3. connected MCP initial-request/poll/status recovery для read, inspection, preparation и write;
4. отсутствие утечки private preparation data и отсутствие скрытого redispatch;
5. отсутствие регрессии уже закрытых R2-01…R2-06.

Не останавливать self-check на первом найденном дефекте. Если обнаружится ещё одна проблема текущего scope, включить её в тот же correction cycle до handoff.

## Handoff

Лена возвращает один stable exact #399 head после полного исправления обоих defects и author source/blast-radius self-check. Кратко зафиксировать изменённые файлы, доказательство закрытия обоих случаев и непроверенные runtime части.

CI/acceptance не запускать. После handoff Мира выполняет повторный source/blast-radius review; только SOURCE-CLEAN разрешает coordinator CI/acceptance. Stage 6 не активировать.

## Author result — aggregate R2-05-F01 + R2-06-F01

Stable implementation head: `8300941444c1ba9599a381cc0cea77447c4340a9` (base `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`). Both residual corrections implemented; author source/blast-radius self-check completed. No coordinator or runtime PASS claimed.

### R2-05-F01

- `app/forum-control/request-store.server.ts`: persist minimal server-derived attemptedTarget alongside the immutable coordinate and existing permission metadata at registration, before any domain execution. The validated frozen step owns the identity; createdBy role/measure references use the earlier canonical committed producer command ID (native creation uses this ID), under the same grant/task/digest/coordinate/order checks, never a target supplied by a mutable receipt. It is correlation only and cannot authorize/retarget execution. Existing causal receipt/History/native/CAS admission remains unchanged. For failed creation, distinguish intended role slug, affected user, ordinary-category collection or parent category rather than falsely naming a created resource.
- Expiry cleanup retains only attemptedTarget and the existing signalKind/moveVisibility metadata while an unfinished command may still require reconciliation. The existing retention window is unchanged. Proven terminal negative receipt persists this minimal identity atomically and clears input; committed effect receipt is unchanged. No args/preconditions/reason/evidence are retained or published as part of this addition. The readPublishedWrite path validates the closed target kind and identifier, current grant/session/permission, retention and exact verified receipt; a rebound grant cannot execute the old task.
- `app/forum-control/write-tool-contract.ts`, `task-tool-contract.ts`: describe closed operation-specific attemptedTarget in negative results, distinguish negative from committed target/effect; require it in a published negative write status receipt. Direct errors without verified receipt do not falsely claim a target. Existing task progress requestId now allows lookup for negative as well as committed outcomes; the progress-page budget and coordinates are unchanged.
- Regressions: `write-tool-contract.test.ts` (all operation target kinds); `tests/database/forum-admin-history.test.ts` (same pin operation on two different targets, stale and not-committed, pruning/expiry, retained request-ID lookup, rebound grant, no redispatch, denied/revoked and structural creation failure, signal/Move metadata); `tests/database/forum-control-stage-g.test.ts` (createdBy terminal failure and forged producer payload, role slug and measure subject on failed creation); `tests/database/forum-control-stage-h.test.ts` (rollback receipt targets for all five Complaint operations, no private text); `tests/browser/forum-control/check.py` (negative retained receipt retrieved via task-status requestId with read-only rebound grant; validate individual receipt and wrapper against actual output schemas).

### R2-06-F01

- `tests/browser/forum-control/worker-entry.ts`: preserve the locally generated requestId when the initial Vico response is lost, for ordinary read, inspection, prepare_task and undispatched preparation-page status. Return schema-conforming outcome-unknown / transport-unavailable (not pending or success when registration is unknown); op is the canonical reader/inspection operation or omitted for planning tools. No private payload, additional request, retry or dispatch. Existing write unknown correlation and post-registration pending/status-unavailable poll behavior retained. read_request_status itself already receives a known ID from the caller; no new registration is necessary.
- `tests/browser/forum-control/check.py`: disposable secret-gated initial-response-loss injection after first transport response, with actual registered row and held webhook; status-only lookup proves the original ID exists, then delivery yields original receipt, exactly one delivery with that ID and closed-schema response. Cover all four non-write classes both initial response loss and later poll loss. Existing revoke/rebind boundary now uses a genuinely recovered, published read from the initial-loss path. No additional native grant mint outside existing test boundary.

### Author source/blast-radius self-check

Reviewed both causal chains, direct reverse consumers and unchanged R2 invariants on the final head:
- registration → validated manifest and native baseline → attempt metadata → claim → transaction/rollback or expiry reconciliation → receipt publication → readPublishedWrite / task progress / alias and rebound status; checked all receipt call sites, signal/move permission metadata, retention/prune SQL, exact input shape, positive effect parsers, negative outcomes, schema and status wrappers. Existing committed effects, digest/coordinates, replay, independent target continuation and stale/unknown semantics remain unchanged.
- CreatedBy resolution does not depend on forged effect fields. Failure on non-existing creation target does not imply object creation. The deliberate identity representation for failed creations is subject/slug/container plus existing commandId, not a fictitious canonical object ID.
- Reviewed connected worker-entry first-request exception, poll exception, alias/write correlation, generic MCP fixture serialization/admission, read_request_status, held delivery and status-only recovery. Local fault injection not available in production; unknown first response does not imply registration, including a direct task-progress request with no durable read row.
- Reverse-consumer census included write/inspection/task/read contracts, ingress, request-store, Stage C/E/G/H/I contract tests, browser entry/check, DB admin-history/OAuth/G parity/G/H/I suites and connected MCP/OAuth fixtures. Updated expiry input expectations, terminal negative and creation assertions, and status schema consumer. No new GitHub calls in read/status paths; previous 2-step page ceiling remains intact. Exact correction diff comprises nine files listed above; no migrations/dependencies/workflows/production or external config changed.
- Current main and source-of-truth plan constraints unchanged at correction start; previous verified plan applies. No scope expansion.

**Not verified:** no CI/acceptance, compiler/lint or test/runtime execution by author; actual runtime outcomes of the added regressions await coordinator verification. External integration and real production Stage 6 remain prohibited.

**Next — Mira (ChatGPT-control):** repeat exact-head source and blast-radius review on `8300941444c1ba9599a381cc0cea77447c4340a9`; coordinator CI/acceptance only after SOURCE-CLEAN. Independent whole-feature review after coordinator PASS.

## Coordinator result — repeat source/blast-radius review

Exact reviewed implementation head: `8300941444c1ba9599a381cc0cea77447c4340a9`.

- **R2-05-F01: PASS.** The retained negative receipt now carries a closed, server-derived `attemptedTarget` tied to the immutable prepared coordinate. CreatedBy dependents derive identity from the same task's canonical committed producer command ID rather than mutable receipt fields. Failed creation receipts identify the intended subject/container (role slug, target user, ordinary-category collection, parent category) instead of claiming a created resource. Expiry pruning retains only the minimal attempted identity and pre-existing signal/Move admission metadata until reconciliation; terminal result clears input. Published status still requires the exact verified receipt plus current grant/session/native permission and retention admission. No old args, preconditions, reasons or evidence are exposed; replay does not re-execute.
- **R2-06-F01: PASS.** The connected MCP adapter keeps the locally generated UUID if the first Vico response is lost and returns only schema-valid `outcome-unknown/transport-unavailable` correlation for reads, inspections and planning tools. It does not claim registration, success or pending. For the registered paths covered by the finding, `read_request_status` can observe the same ID and recover the eventual receipt without redispatch. The already-fixed post-registration poll-failure branch remains `pending/status-unavailable` and same-ID recoverable. The receipts-only `read_task_status` ingress shortcut may answer directly without creating a new request row; this is a stateless status observation over an already-known `taskId`, so an unknown transport UUID is not a false claim that a durable request exists and does not create a mutation/retry risk.
- Final blast-radius census covered all nine correction files, direct schema/ingress/request-store consumers, task-status pagination/correlation, MCP error serialization, expiry/rebind/permission paths and the targeted browser/database regressions. No new current-task defect was confirmed. No migrations, dependencies, workflows, production configuration or Stage-6 resources changed.
- Current `main` advanced by one commit touching only `AGENT_LOGIC_ERRORS.md`; applicable project/code contracts remain unchanged.

**Coordinator source result: SOURCE-CLEAN.** CI/acceptance have not been run on this head yet. Next gate is coordinator-only runtime verification on the same stable exact head; independent whole-feature review remains after coordinator PASS.

## Coordinator runtime result

Runtime verification ran only after SOURCE-CLEAN and on the same stable implementation head `8300941444c1ba9599a381cc0cea77447c4340a9`.

- Main CI run `47054967892`: **SUCCESS**.
- Forum-control local OAuth Chromium acceptance `47054968212`: **SUCCESS**.
- All 21 applicable connected/browser acceptance workflows: **SUCCESS**.
- Duplicate workflow instances triggered by the second one-shot label were **SKIPPED** by workflow gating; no failure is hidden by those skips.
- Final exact-head census: 24 SUCCESS total (2 Manual PR test controls + 1 Main CI + 21 applicable acceptance), 0 failed/cancelled/timed_out/action_required, 0 active.
- #399 head stayed `8300941444c1ba9599a381cc0cea77447c4340a9`; `run:ci` and `run:acceptance` labels were automatically removed.

**Final correction 3 coordinator result: PASS.** Next gate is a fresh independent whole-feature review of the entire A–I assembled feature on this exact head, not a fix-verification-only pass. Stage 6 remains inactive.
