Этот файл хранит новый coordinator whole-feature review ChatGPT-control после Final correction 11. Review выполняется по крупным законченным блокам; correction handoff запрещён до завершения всех блоков.

# Whole-feature review 7 — IN PROGRESS / HOLD

Implementation PR #399 stable exact: **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**.  
Correction base: `84cb8ced7ee243cbb102b7bbe64c06ed18329985`.  
Current main during Block 1: **`92aa83fb61bf6714d837458850f88ac6aa0b4783`**; drift after the correction qualification baseline is agent-logic journal only, with no product/code/SOT change.

Because repeated prior final reviews missed later current-task defects, this coordinator review is not limited to the six-file Final correction 11 diff. It is a fresh whole-feature A–I pass split into four complete review blocks:

1. reads / projections / pagination;
2. write / preflight / receipt;
3. auth / transport / replay;
4. tests / fixtures + final cross-stage census.

No coordinator CI or acceptance runs during this review. After all four blocks, confirmed current-task defects are corrected as one package; Mira then performs the required correction/blast-radius review, followed by an independent review of the same stable exact head. Only after both review layers have no open findings may Mira run applicable CI/checks and acceptance.

## Block 1 — reads / projections / pagination — COMPLETE / HOLD

Reviewed the closed read registry, projection/schema layer, canonical read adapters, current native Forum/Admin/Users/Authorization/Measures/Complaints/History/Monitoring readers and the Final correction 11 read/pagination changes. The review did not stop at the first issue.

### WF7-B1-01 — CONFIRMED current-task — Forum author identity is still truncated

The current closed projection loses already-authoritative Vico identity needed to identify an exact user from Forum content and protected revision history.

1. `read_topic` receives a native `ForumTopicPage` whose topic has `authorId`, and each visible `ForumVisibleThreadPost` inherits the canonical post `authorId`. Current public/Admin UI uses visible `post.authorId` to build the canonical Vico profile link. The model-facing `read_topic` projection keeps only author name/deleted marker and drops the exact author ID from both topic and visible posts.
2. This is not equivalent to hiding an external/avatar URL. The ID is an internal canonical Vico resource identity already disclosed by the normal public projection. Two users may have the same display name; without the ID the model cannot reliably bind an observed post to a later exact-user administrative read/action.
3. `read_post_revisions` is separately protected by `forum.post.history.read`. Its native `readPostHistoryPage` returns `authorId`, projected public `authorName` and optional `authorIdentityKind:"deleted"` for every revision. The existing web action under the same permission returns those same fields. The ChatGPT projection reuses the generic content-only `revision` shape, dropping all three author fields.
4. The accepted PLAN explicitly includes Forum available messages and protected revisions, while the conversational workflow requires exact targets to be established before confirmation. Losing canonical author identity therefore removes current-v1 administrative information; it is not future groundwork.

Correction boundary for this finding: preserve the already-safe canonical author identity in visible topic/post and protected visible-post revision outputs; keep hidden tombstones/source privacy unchanged. Presentation-only author images do not need to be added by this finding.

### WF7-B1-02 — CONFIRMED current-task — targeted authorization drops Owner authority source

`read_user_authorization` calls the current authoritative `resolveUser(userId)`. For the bound Owner that result includes `authoritySource:"owner"`, alongside raw role, grants, overrides and the catalog-wide effective permissions supplied by the server-bound Owner projection.

The model-facing closed shape drops `authoritySource`.

This is current semantic state, not Stage-6 rollout metadata:

- current `docs/auth/AUTHORIZATION.md` requires raw role/grants/overrides to remain distinct from actual effective permissions and explicitly states that targeted/bulk authorization reads use the Owner projection;
- the current authorization UI explains the Owner authority source;
- an Owner can have empty/raw-denied configuration while effective permissions remain catalog-wide. Without the source marker, the ChatGPT read exposes the effects but withholds the authoritative reason.

Correction boundary: expose only the existing closed trusted authority-source enum/marker needed to distinguish the server-bound Owner projection; do not expose `VICO_OWNER_USER_ID`, provider/email identity or any binding secret. Real Google/binding deployment acceptance remains Stage 6.

### Final correction 11 checks within Block 1

- R6-01 named fixes (deleted marker, duplicate unavailable, solution reason kind, Attention submitter name) are present, but its required same-class/cross-consumer census was incomplete because WF7-B1-01 remained.
- R6-02 Complaint timeline header projection is source-consistent on this head.
- R6-03 three capped numeric-page families no longer advertise an invalid next page at their hard cap; hard-cap remainder is partial.
- R6-04 no longer materializes the growing source prefix in Worker memory. The replacement uses one UNION page with `LIMIT 51/OFFSET`; under the accepted current native numeric-page contract this does not establish a separate current-task defect. Requiring a project-wide keyset/O(1)-offset redesign would exceed the verified R6-04 boundary.
- R6-05 shared monitor flattening reserves current native recording qualifiers and propagates unavailable recording into outer partial coverage across the current monitor class.
- R6-06 remains excluded: no new evidence changes the prior qualification.

### Same-class non-findings

- `read_user_profile`/Users list omit external image/GitHub/website presentation URLs. The accepted transport plan restricts reader links to canonical Vico resources; these omissions do not establish a current correctness blocker.
- `list_users` still preserves exact user ID/name/deleted marker needed for unambiguous discovery.
- Complaint reviewer capability hints and source-direction presentation fields are not required for canonical domain-state correctness; write applicability remains separately preflighted.
- No additional pagination/coverage defect was confirmed in the checked read families.

## Current aggregate state

Block 1 findings: **2 current-task defects**:
- WF7-B1-01;
- WF7-B1-02.

Future/Stage-6 findings: **0**.

This is an intermediate whole-feature review result. **Do not create a correction package yet.** Blocks 2–4 must complete first so all current-task defects from the pass can be handed to the implementer once, not drip-fed.

## Next separate block

Block 2 — write / preflight / receipt. Blocks are coverage partitions of one whole-feature review, not separate acceptance gates. Implementation and coordinator runtime remain frozen.


## Block 2 — write / preflight / receipt — COMPLETE / CLEAN

Reviewed the complete current write path on frozen #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: all **43** closed write operations, inspection/preflight, immutable task preparation, command registration, causal sequencing, native execution handoff, durable receipts, task progress and retained/rebound receipt observation.

### Method and coverage

1. **Closed registry / confirmation boundary.**
   - Write tools accept only `taskId / targetIndex / stepIndex`; actor, target, args, confirmation text and generic executor fields are not model-supplied at dispatch.
   - All target arguments and preconditions originate in prior canonical inspection artifacts and the immutable prepared manifest.
   - `prepare_task` revalidates every included inspection before issuing a usable manifest, prevents duplicate steps, enforces created-resource predecessor references, freezes target count/order and digests the full manifest.
   - Every target is size-validated before even the first prepared page is issued; paging does not expand the task after confirmation.

2. **Single-write execution / native authority.**
   - Forum/Help, Structure/Move, Authorization/Registration/AP-10/Account and Complaints all re-enter their canonical native writers with fresh grant/session/permission/account/domain checks under the writer's locks.
   - The request row, command ID, task coordinate, manifest digest and family-specific preparation are rechecked before effect.
   - Unknown/unexpected execution failure cannot manufacture a committed result; proven rollback is distinct from uncertain post-start state.

3. **Causal compound sequencing.**
   - `hasIncompatibleOwnTaskEffects` rejects deterministic predecessor→successor combinations that the receipt reducers cannot safely advance before confirmation.
   - Runtime causal reducers independently verify every committed predecessor receipt before advancing only the facts that receipt proves; no fresh state is substituted to excuse an unrelated external race.
   - Forum/Help/visibility/locale/solution/duplicate/signal, Move/Structure, Authorization/Registration/Measures/Account and Complaint families were checked as separate causal classes.
   - Pin/closure/solution/visibility/location/structure/account/complaint counters and exact created-resource receipt identities remain tied to native receipts rather than model data.

4. **Compound / bulk progression.**
   - Within one goal, a stopped/unknown significant predecessor prevents later steps from auto-starting.
   - In bulk mode, a stopped previous target does **not** stop the next independent target; an actually pending earlier target prevents premature out-of-order execution until its state is known.
   - Bulk targets with overlapping declared dependencies are rejected during preparation; the fixed set cannot grow after preparation.
   - This matches the accepted v1 requirement that one target may fail/unknown while independent targets continue, without concurrent execution of unresolved ordered goals.

5. **Receipts / task status / expiry.**
   - Committed receipts are parsed and reverified by operation family before publication; target/effect/version/event IDs and family-specific fields are not trusted merely because they are stored JSON.
   - Negative terminal receipts retain the canonical attempted target derived from the frozen manifest and are written only after rollback/proven no-effect closure.
   - A started expired attempt becomes `not-committed` only when the reconciliation locks prove the original transaction can no longer commit; otherwise it remains `outcome-unknown`.
   - Task status reports `pending / committed / stopped / skipped / outcome-unknown` per step and rechecks admission after external receipt IO.
   - After private manifest expiry, only finished minimal receipts may remain and coverage becomes explicit `receipts-only`; this is consistent with the accepted 24-hour snapshot / 30-day minimal-receipt retention contract. It does not resume execution or reconstruct missing private args.
   - Rebinding can expose an old finished minimal receipt only to the same exact Owner/integration identity under fresh admission; unfinished work is not inherited.

### Investigated non-findings

- **AP-10 appeal selection:** public preflight derives the pending appeal from the prepared measure facts. The database enforces one pending appeal per measure with `user_measure_appeals_one_pending_idx`, so there is no hidden ambiguity from selecting the pending item.
- **R6-04 SQL OFFSET:** not a write-path issue and not expanded here; Block 1 already qualified its current boundary.
- **Task status after manifest expiry:** absence of undispatched private steps in `receipts-only` mode is intentional under the accepted retention contract; the response explicitly marks reduced coverage rather than claiming a complete manifest.
- **Bulk ordering:** requiring prior target resolution before dispatching a later target is not a defect; it prevents parallel unresolved mutations while still continuing after a prior target reaches a stopped terminal/unknown state.
- **External conversation confirmation proof:** the server intentionally cannot prove the user's chat turn; v1 confirmation remains Project policy/integration acceptance, while the server freezes and executes only the prepared operation. No contradictory server-side confirmation field was found.

### Block 2 verdict

- New confirmed current-task defects: **0**.
- Future/Stage-6 findings: **0**.
- Required runtime-only evidence: still pending the later coordinator CI/acceptance gate after both review layers; no runtime was launched in this block.

The overall Whole-feature review 7 remains **HOLD** because Block 1 has WF7-B1-01 and WF7-B1-02.

## Next separate block

Block 3 — auth / transport / replay. Implementation and coordinator runtime remain frozen.

## Block 3 — auth / transport / replay — COMPLETE / CLEAN

Reviewed the complete identity/delegation and delivery lifecycle on frozen #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: Better Auth OAuth/provider interception, exact-Owner/session/grant admission, token refresh/revoke/sign-out, request registration, private-GitHub publication/webhook verification, one-time claim/execution, status/revalidation, replay, recovery and expired/unknown reconciliation. Current main at closure is `315452ac9dfa53d2b7a9f1bc154108f035f01d5c`; drift from the Block-1 main baseline remains limited to `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`, with no product/code/SOT drift. The current AGENTS rules were applied.

### Method and coverage

1. **OAuth / exact identity / live session.**
   - Authorization/consent accepts only the canonical Better Auth session of the exact server-bound Owner; email, role, GitHub identity and model-supplied actor are not authority.
   - Access-token admission uses native introspection plus exact issuer, audience/resource, client, subject, source session, expiry and required scope; persisted grant membership is separately checked.
   - Read/result paths require the original live session and active account. Mutation paths reacquire account/session locks and the current persisted grant inside the native transaction before the effect.
   - Refresh can only narrow/retain an existing live grant and cannot create or revive one. Revocation is one-way; actual sign-out invalidates the source session, and a replacement session of the same Owner does not revive an old grant or unfinished command.

2. **Private GitHub transport authority.**
   - Request/comment content carries only the opaque `version/kind/ref/requestId` envelope. Operation, args, actor, permission and target are recovered only from the registered server-side row.
   - Webhook admission verifies HMAC, exact private repository, repository owner, installation, GitHub App/bot sender, issue and comment URL before the request can be accepted.
   - Redirects, repository/app/permission drift and untrusted GitHub text fail closed. No generic URL/fetch/proxy or model-selected repository exists in the path.

3. **Registration / duplicate delivery / single execution.**
   - A tool request is durably registered before external publication. Registration binds request ID, digest, grant/session, operation and—when applicable—prepared task coordinate.
   - Verified duplicate webhook delivery converges on the same registered request. `accepted → started` is a single durable claim; a started request cannot be claimed by another delivery.
   - Write execution reacquires the live write grant in the canonical domain transaction. A stale bearer snapshot, GitHub delivery or replacement session cannot authorize the effect.

4. **Unknown / status / replay semantics.**
   - Publication loss before execution preserves the original request correlation as pending; it does not create a new command ID.
   - Post-start uncertainty remains `outcome-unknown` unless the reconciliation lock proves the old transaction can no longer commit. Timeout/current state/History similarity alone is not treated as proof.
   - Status/result reads perform fresh admission and protected result revalidation. Re-reading a finished receipt has no mutation path.
   - Finished minimal receipts may be rebound only to the same exact Owner/integration under fresh admission; unfinished commands and private prepared args are not inherited by a new grant.

5. **Actions recovery.**
   - Recovery is opt-in/inactive by default and is bound to the original registered request/comment plus a single durable reservation.
   - The Actions callback validates GitHub OIDC issuer/audience, repository/owner IDs, private visibility, protected ref, pinned workflow SHA/ref, event, hosted runner, run attempt, time window and RSA signature, then re-verifies the exact GitHub comment envelope.
   - A write recovery independently requires write scope. A failed/lost dispatch ACK does not schedule a second recovery job; repeated callback/delivery still converges on the original one-time claim.

6. **Current authorization contract.**
   - The integration does not copy application RBAC. Native readers/writers remain responsible for current permissions, AP-10, hierarchy, resource checks, CAS and History.
   - Owner authority is server-bound and current; changing raw role/grants does not substitute for or remove the Owner binding. Missing/invalid Owner binding grants no elevated path.

### Investigated non-findings / external gates

- **Tool-level OAuth scope upgrade.** Write descriptors declare `forum.control.write`; read/status tools declare `forum.control.read`. Repository acceptance deliberately exercises a combined `read + write + offline_access` grant and separately proves that a downscoped read token of that same grant can observe an unfinished write while recovery still requires write. OpenAI's current official Plugin OAuth documentation states that per-tool `securitySchemes` advertise the scopes requested and that reauthorization may request additional scopes. The exact ChatGPT Site behavior for the Owner account—especially whether an existing read connection upgrades to a usable combined grant without breaking the prepared-task flow—remains the already-defined Stage-6 integration gate. **Информация не проверена** until that allowed external acceptance. No repository-side authority bypass or current-v1 source contradiction is established from this alone.
- **Pre-auth shared request budget.** Known Forum-control ingress routes intentionally debit the durable request ceiling before OAuth/webhook/OIDC validation, so invalid callbacks are also bounded before expensive introspection/GitHub/native work. This can make external abuse/edge availability relevant once the route is actually exposed, but the production ingress is currently disabled and the ordering grants no authority, data release or mutation. Real exposure, $0 hard-stop behavior and edge/abuse controls remain Stage 6; this is not a current repository correctness defect on the verified scope.
- Access-token expiry without grant revocation does not itself cancel an already registered request; execution still requires the persisted unrevoked grant, exact original live session/account and the delivery TTL. This is consistent with the accepted grant/session lifetime model.
- Replaying an Actions OIDC callback does not create another domain effect: it still needs the one prior recovery reservation and the original request's single durable claim.

### Same-class census

The review covered all current entry classes rather than one happy path: ordinary read request/status, write request/status, webhook, optional recover/actions; initial token, refresh/downscope, revoke, sign-out and replacement session; request publication loss, duplicate webhook, accepted-but-unstarted recovery, started/expired uncertainty, finished receipt publication/readback and same-Owner receipt rebind. No second path was found that accepts actor/op/args from transport content, substitutes a new session for the source grant, reclaims a started command, or automatically redispatches a stale/unknown mutation.

### Block 3 verdict

- New confirmed current-task defects: **0**.
- New external/current-Stage blockers requiring repository correction: **0**.
- Stage-6-only implementation findings: **0**; the two account/exposure properties above remain mandatory already-planned external verification, not code-correction findings.
- Required runtime evidence: still pending the later full-cycle coordinator CI/acceptance gate; no runtime was launched in this block.

The overall Whole-feature review 7 remains **HOLD** because Block 1 has WF7-B1-01 and WF7-B1-02.

## Next separate block

Block 4 — tests / fixtures + final cross-stage census. This must validate that the tests themselves still represent the current contracts, enumerate reverse-consumer/fixture classes and close the final A–I seams before any correction package is formed. Implementation, correction handoff and coordinator runtime remain frozen.

## Block 4 — tests / fixtures + final cross-stage census — IN PROGRESS / HOLD

The previous `COMPLETE` verdict for this block was invalid. The coordinator performed a substantial but **partial static audit** of selected test/fixture/CI surfaces and then incorrectly promoted those observations to a complete Block-4 and whole-feature verdict. Under current `AGENTS.md`, that is not sufficient: the entire assigned semantic block, reverse consumers, test/fixture relevance and final A–I seams must be covered before correction handoff.

### Verified so far

1. `app/forum-control/stage-c-contract.test.ts` currently encodes the already-confirmed WF7-B1-01 behavior by supplying Forum `authorId` and expecting the projection to strip it; the connected browser path calls `read_topic` / `read_post_revisions` but does not assert the missing author identity fields.
2. The same Stage-C area does not positively require `authoritySource:"owner"` for targeted Owner authorization, so current green evidence does not catch WF7-B1-02.
3. The connected browser harness derives its positive reader set from the actual `tools/list` catalog and requires all derived canonical readers to complete positively.
4. All 43 current write-operation names were observed across connected/native test surfaces, with family-specific DB/parity coverage for Forum/Structure, Authorization/Measures/Registration/Account and Complaints.
5. Selected manual prepared-manifest builders, OAuth/MCP/wait fixtures, the local Forum-control worker entry, recovery workflow and ordinary CI/Worker-smoke boundaries were inspected. No separate third current-task defect was confirmed from those inspected portions.
6. Stage-6 live/account/platform properties remain external verification and were not treated as current correction findings.

### Mandatory scope still not verified

This block is **not complete** until the following are exhaustively checked on the frozen #399 head, with the result recorded:

1. complete census of every changed test/fixture/workflow path in #399, not only selected representative files;
2. complete reverse-consumer census for changed Forum-control contracts/types/helpers, including tests whose filenames do not contain `forum-control`;
3. test-expectation freshness against current product/source-of-truth contracts for every affected semantic family, including whether any green test protects superseded behavior;
4. complete fixture-authority census: every direct SQL/manual artifact/mock/fault-injection path must be classified as setup/fault injection versus a path capable of falsely proving canonical success;
5. complete CI/acceptance applicability census against the actual #399 diff and current path filters;
6. final cross-stage A–I seam matrix against the accepted task/PLAN criteria, including negative/boundary cases and any classes whose earlier review method was shown insufficient;
7. explicit list of any verification that is only achievable later through coordinator CI/acceptance, without pre-granting PASS.

### Current aggregate state

- Confirmed current-task findings so far: **WF7-B1-01 and WF7-B1-02**.
- Confirmed additional Block-4 findings so far: **0**.
- Future/Stage-6 correction findings so far: **0**.
- **Whole-feature review 7 remains IN PROGRESS / HOLD.**
- No aggregate correction package may be formed until Block 4 is actually complete.
- Coordinator CI/acceptance remains blocked.

## Full-review restart — Contour R1: complete read plane — COMPLETE / HOLD

After the invalid premature whole-review COMPLETE claim, the review method was reset: prior block verdicts are not treated as proof of full coverage. The first newly completed semantic contour is the entire model-facing **read plane** on frozen #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`.

### Scope actually covered

1. Accepted TASK/PLAN/product read requirements were traced through the actual closed read catalog, canonical readers, native DB/domain readers, model projections, cursor/result limits, ingress execution/revalidation/status and directly relevant DB/unit/browser evidence.
2. Registry census is exact: **57/57 model-facing read tools are registered and implemented**; the 56 generic canonical readers have **56/56 closed projections**; `read_admin_overview` uses its separate typed reader.
3. Forum/Admin, hidden-content/Attention/Security, Users/authorization/measures, Complaints, ordinary Admin History, Owner private profile/History/Event log, all 12 measured Monitoring areas + Infrastructure placeholder, and Settings were checked as semantic families rather than representative files.
4. Native pagination, cursor binding, hard caps/partial coverage, result/artifact limits and revalidation/status paths were traced. The current `createHyperdriveAuthorization` cache is request/operation-local in this integration because each execution/revalidation constructs a fresh canonical reader.
5. Direct read evidence was rechecked, including complete `stage-c-contract.test.ts`, the relevant changed DB reader suites and the entire **2789-line** connected `tests/browser/forum-control/check.py`. Browser positive-reader coverage proves invocation/catalog coverage, but does not by itself prove semantic completeness of each projection.
6. Same-class census was extended beyond the first omissions to identity, reasons, source/coverage, resource IDs, paging/partial semantics and protected/private fields.

### Confirmed current-task findings

#### WF7-B1-01 — REVALIDATED — Forum canonical author identity is truncated

- `read_topic` receives native topic/post `authorId` but its closed projection keeps only author display/deleted state.
- Protected `read_post_revisions` receives native `authorId`, `authorName` and optional `authorIdentityKind:"deleted"`, but the generic revision projection drops all three.
- The existing public/Admin surface already uses this canonical Vico identity; it is required to bind observed content to an exact user without guessing by display name.
- Hidden revision history is not the same class: its native protected reader intentionally does not expose author identity, so no extra finding is created there.

#### WF7-B1-02 — REVALIDATED — targeted Owner authorization loses authority source

- Native `resolveUser(userId)` returns trusted `authoritySource:"owner"` for the server-bound Owner.
- The model projection drops it while still returning raw role/grants/overrides and catalog-wide effective permissions.
- This hides the current authoritative reason for an otherwise contradictory raw/effective authorization state. Only the closed marker is required; no Owner binding value/provider/email is in scope.

#### WF7-R1-03 — CONFIRMED current-task — Attention submitter/appellant canonical user ID is stripped

- Native Help Attention cases carry both `submittedByUserId` and `submittedByName` for signal/appeal cases.
- The ordinary Attention UI uses `submittedByUserId` to link that exact submitter/appellant to the canonical profile.
- `read_attention_signals` projects only `submittedByName`; the current Stage-C contract test explicitly supplies `submittedByUserId` and expects it to be removed.
- Protected Needs Attention is an explicit current read group and exact identity is already part of its native protected projection. This is not future groundwork.

#### WF7-R1-04 — CONFIRMED current-task — full Admin History drops actor ID and persisted reason

- Native `AdminHistoryEvent` contains `actorId`, `actorLabel`, typed change and optional persisted `reason`.
- The ordinary protected Admin History UI renders exact `actorId` and `reason`.
- `read_admin_history` maps only actor label + change/context and drops both `actorId` and `reason` before the closed projection.
- `reason` is standalone canonical semantics for current operations such as Hide/Restore and AP-10; it is not duplicated by typed context. `actorId` disambiguates equal labels.
- The current Stage-C test explicitly expects `reason` to be removed. Internal `operationId`/`fingerprint` remain excluded: they are not part of the ordinary protected History presentation and are not added by this finding.

### Same-class non-findings / boundaries

- `search_topics` native DTO itself exposes author name/deleted state but not author ID; this contour does not invent a richer model projection than the canonical native result.
- Hidden-post revision reader intentionally lacks author identity; no model-layer omission.
- Complaint reports/notes/context, pending appeals, Security events, Users, Measures and Owner History retain the canonical identities their native protected projections expose.
- Complaint retained/hidden context is not a visibility bypass: `forum.complaint.review` is an independent protected complaint-evidence boundary in the current authorization contract.
- Registration `updatedAt` is not required by the accepted Settings read contract, which explicitly requires both flags + version.
- Admin Overview remains the separately specified minimal overview; full Admin History has its own reader, so Overview is not expanded by WF7-R1-04.
- Exact measure detail deliberately returns a bounded 200-event excerpt with honest partial coverage; no accepted v1 requirement establishes an unbounded exact-detail timeline, and paginated Admin History remains separate.
- Monitoring's generic dangerous-key filter contains `recent`, but current native monitor DTOs map internal recent SQL aggregates to permitted measured keys before flattening; no current semantic loss was established.
- Current read permission cache lifetime was checked and is not cross-request stale in this integration.
- No additional current-task read-plane defect was confirmed after the same-class census.
- Confirmed future/Stage-6 correction findings in this contour: **0**.

### Test freshness result for this contour

Current green evidence is insufficient for the four findings above:
- Stage-C explicitly protects the wrong omission for Forum `authorId`, Attention `submittedByUserId` and Admin History `reason`;
- it does not require Owner `authoritySource`;
- the connected browser suite positively invokes all canonical readers but does not assert those missing semantic fields.

Any later correction package must therefore change both the production projections/schemas and the corresponding stale/missing tests. No correction is assigned yet because the full #399 review is still in progress.

### Contour R1 verdict

**Reads = COMPLETE / HOLD.** Four current-task findings are confirmed in the read plane: WF7-B1-01, WF7-B1-02, WF7-R1-03, WF7-R1-04.

This is **not** a whole-#399 verdict. The next semantic contour is write planning/preflight/preparation/causal execution/receipt, reviewed from current contracts and source rather than inheriting the earlier Block-2 CLEAN claim. Correction handoff, independent review and coordinator runtime remain blocked until the entire #399 review is actually complete.

## Full-review restart — Contour R2: complete write plane — COMPLETE / CLEAN

Baseline: frozen #399 **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**, current main **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**. Current `AGENTS.md`, service `RULES.md`/`STRUCTURE.md`, `PROJECT.md` and `PROJECT_STATE.md` were reread before this contour. The earlier Block-2 CLEAN verdict was not used as proof.

### Scope actually covered

1. Closed write catalog: **43/43 operations**. Family census = **25 Forum/Help/Structure/Move + 13 Account/Authorization/Measures/Registration/Lifecycle + 5 Complaints**.
2. Full chain reviewed: individual inspection schemas → canonical argument normalization → native bounded preparation → immutable prepared manifest/digest → coordinate-only write registration → durable ordering/claim → family-specific causal reducer → fresh locked admission → canonical native writer → History/domain effects + receipt in one transaction → published minimal receipt → task/status/reconciliation.
3. Public mutation input remains only `taskId/targetIndex/stepIndex`; there is no model-supplied actor, target, args, confirmation flag or generic executor.
4. `readPreparedTask` independently revalidates task shape, grant-bound digest, canonical arguments, target/dependency identity, created-result references, duplicate steps, causal links and bulk independence. A recomputed digest does not legalize a malformed/noncanonical manifest.
5. Created role/measure identities are resolved only from a verified committed predecessor receipt in the same task; a forged/missing/tampered predecessor cannot retarget a later command.
6. Runtime admission rechecks the exact live Owner/session/grant/write scope, current permission, immutable task, causal evidence and native preparation under the canonical transaction/lock boundary before any effect.
7. Compound is strictly **stop-on-first-failure for every earlier step in the same target**, independently of the narrower `after` causal-reducer graph. Bulk stops only the failed target group and permits later independent targets.
8. Ambiguous COMMIT/connection loss is not converted into a negative result or retried as a new command. Same-ID delivery/recovery can wake the same durable row; a new domain effect is never dispatched from status.
9. Positive domain effect, canonical History/event and durable committed receipt are transactional together. Receipt-write failure rolls the native effect/History back. Proven terminal negative receipts retain only the frozen attempted target.
10. Started expired attempts reconcile only when no effect can be proven; otherwise unresolved/uncertain state remains unknown. Private task snapshot expiry degrades compound/bulk status explicitly to receipts-only rather than claiming full task coverage.
11. Status/rebound access rechecks current admission. Same exact Owner/integration may recover finished minimal receipts; private arguments/manifests and unfinished work do not transfer to a replacement binding.

### Test / reverse-consumer evidence

- `app/forum-control/stage-e-contract.test.ts` was fully read: forged causal links, altered grant/digest/task shape, duplicate/dependent bulk, exact Forum/Help/Structure/Move baselines, created dependencies and task-status cursor binding are all negative-tested.
- `tests/database/forum-admin-history.test.ts` and the full 2789-line connected browser acceptance had already been fully read on this unchanged frozen head during R1; their write sections cover all 25 Forum/Help/Structure/Move operations, native History parity, stale/ABA, rollback, unknown, causal compound/bulk and receipts.
- `tests/database/forum-control-stage-g-parity.test.ts` was fully read and proves all **13/13 Account-family operations** against standalone canonical web/native writers from equal DB state, including History/lifecycle effects, no-op/replay and retained-target behavior.
- `tests/database/forum-control-stage-g.test.ts` was fully read: created-ID chains, forged predecessor receipts, authorization/measure ABA, AP-10 changes/appeals, version exhaustion, revoked grant, transactional receipt rollback and independent bulk are covered.
- `tests/database/forum-control-stage-h.test.ts` was fully read and proves all **5/5 Complaint operations** against native writers, including notification fanout, weights/read dependencies, irreversible pre-confirmation rejection, stale/ABA, rollback, replay and lost COMMIT acknowledgement.
- Stage-I DB/contract coverage was reread for one-shot claim/recovery, artifact/result limits and durable ceilings; request-store status/reconciliation source was checked directly.
- Local MCP/wait fixtures were classified as **non-authoritative test seams**. Synthetic writes explicitly return `unavailable / local-fixture-no-domain-effect`; they never claim a mock domain success. Actual effect evidence comes from PG/native parity and connected browser paths.

### Same-class / boundary conclusions

- No family-specific bypass of native writers, live permission recheck, resource/CAS baseline or canonical History semantics was found.
- No operation can replace its prepared target/args through the write call.
- No causal reducer accepts an unverified predecessor receipt or live-rebases the confirmed task.
- No stale/unknown path automatically emits another domain command.
- AP-10 retained-account measure administration remains a current canonical capability; deactivation invalidates stale pre-deactivation snapshots without incorrectly forbidding a fresh retained-target preparation.
- Same-value/no-op behavior is family-specific and follows the native writer; tests do not impose a generic no-op rule.
- Test-only manual manifest construction is used to attack selector/reducer invariants; it is not treated as end-to-end proof of canonical success.
- No stale R2 test expectation contradicting the accepted current write contract was confirmed.
- Confirmed future/Stage-6 correction findings in this contour: **0**.

### Contour R2 verdict

**Writes / inspection / preflight / immutable preparation / causal execution / receipts / task progress / reconciliation = COMPLETE / CLEAN.**

New current-task findings: **0**. Existing whole-review HOLD remains the four R1 read findings: WF7-B1-01, WF7-B1-02, WF7-R1-03, WF7-R1-04.

This is not a whole-#399 verdict. The next fresh contour is R3: auth / OAuth delegation / private GitHub transport / replay / recovery / trust boundaries, reviewed from current source and evidence rather than inheriting the former Block-3 CLEAN claim. No correction handoff, independent review or coordinator CI/acceptance yet.

## Full-review restart — Contour R3: auth / OAuth / private transport / replay / recovery — COMPLETE / CLEAN

Baseline: frozen #399 **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**, current main **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**. Current `AGENTS.md`, service `RULES.md`/`STRUCTURE.md`/`TASK.md`/`WORKFLOW.md`, `PROJECT.md`, `PROJECT_STATE.md`, accepted `PLAN.md` and `docs/auth/AUTHORIZATION.md` were reread before this contour. The former Block-3 CLEAN claim was not used as proof.

### Authority model checked

1. Two independent gates remain mandatory:
   - a live Better Auth / OAuth delegation belonging to the exact server-bound Owner, exact source session, exact client/resource/repository and required scope;
   - a trusted private-GitHub request delivery that resolves only an already persisted opaque request reference.
2. Neither GitHub body text, MCP arguments, ChatGPT/model identity, email, role label, comment author text nor a replacement login can become command authority.
3. Conversation confirmation remains outside the server authority model exactly as accepted: the server proves delegated identity/scope and immutable command coordinates, not whether the model saw the phrase `да, подтверждаю`.

### OAuth / delegation lifecycle

- The repository is pinned to Better Auth / OAuth Provider **1.7.7** in both `package.json` and `pnpm-lock.yaml`.
- Authorization code + PKCE S256, exact client/resource linkage, exact redirect, Owner consent, AccountState and source-session admission were traced through the actual Better Auth adapter persistence seam.
- Forum-control authorization-code verification, consent persistence, token insertion and provider-token revocation are intercepted inside the same `AuthLifecycleTransaction`; they are not detached helpers.
- Code exchange can create one persisted forum-control grant only for the live exact Owner session. Refresh cannot create or revive a grant and cannot exceed the persisted grant scope.
- Native token introspection is followed by repository admission of the exact opaque access token to the persisted grant. Claims are checked for exact issuer, one exact audience/resource, client ID, Owner subject, original session ID, Bearer token type, expiry and requested scope.
- Refresh rotation retains the original source-session identity. Grant revocation is one-way; source-session deletion/sign-out, AccountState deactivation, Owner binding drift, client/resource/repository drift or grant revocation fail closed.
- A replacement Owner session cannot revive the old delegation or unfinished work.

### Private GitHub trust boundary

- GitHub request/receipt envelopes contain exactly `version/kind/ref/requestId`; serialization projects only those fields even when a runtime caller supplies extras.
- Request webhook admission verifies HMAC over the exact raw body, exact `issue_comment/created`, private repository numeric ID + owner numeric ID, exact open non-PR inbox issue, exact installation ID, exact bot ID, exact GitHub App ID and exact issue URL.
- An otherwise valid webhook cannot create a command row. `accept()` only resolves an already registered `requestId + requestRef`; op/args/actor/permission/target are reloaded from server persistence.
- The GitHub App client is fixed to `api.github.com`, refuses redirects, bounds bodies/timeouts, requests one configured repository and only `issues:write` plus optional `actions:write` for recovery. Unexpected extra authority is rejected.
- Request/receipt publication and lookup always re-verify the repository/issue identity and trusted App-authored opaque comment before a protected result is released.

### Replay / claim / unknown / rebound

- DB invariants include unique request ID, request ref, receipt ref, canonical command ID and `(task_id,target_index,step_index)`; a later transport UUID can only become an alias to the original canonical write coordinate.
- A replay alias is never delivered or executed. Same request ID with a changed digest is a conflict.
- `accepted_at` and `started_at` advance one durable record; competing claims converge to one claimant. Duplicate webhooks can wake the same row but cannot produce a second claim/effect.
- Status/task-progress reads do not invoke a reader or dispatcher. Lost request/receipt/COMMIT acknowledgement preserves the original correlation; stale/unknown does not create a second command.
- Started expired writes are closed as `not-committed` only while the same account/grant/request locking boundary proves no earlier transaction can still commit; otherwise the result remains unknown.
- A new live delegation can rebound only to a **finished minimal write receipt** for the same exact Owner/integration (client, issuer, resource, repository). It cannot recover old read payloads, private manifests or unfinished commands. Current native permission is rechecked before receipt release.

### Optional Actions recovery

- Recovery is inert unless trusted composition explicitly supplies it; the checked-in workflow is a Stage-6 template.
- Reservation is one-shot, request-bound, budgeted and allowed only for an unstarted/unfinished original request after the grace window. A lost dispatch ACK consumes the reservation; another recovery dispatch is refused.
- Read-only delegated access may observe an unfinished write status but cannot recover/dispatch it: the recovery endpoint independently reacquires **write** scope for command rows.
- The recovery workflow receives only the original App comment ID, has no forum credentials, no checkout and no command arguments. It fetches the opaque request comment, obtains GitHub OIDC and posts only `commentId + envelope`.
- Backend Actions admission verifies fixed GitHub issuer/JWKS, signature, exact audience, repository and owner IDs, private visibility, protected ref, pinned run/workflow SHA, workflow ref, `workflow_dispatch`, hosted runner, first run attempt and bounded token times; it then independently verifies the exact App comment before `acceptRecovery`.

### Tests / reverse consumers

- `app/forum-control/delegation-admission.test.ts`: exact audience/Owner/session/client/scope claims plus revoked/foreign/stale/over-scoped negative controls.
- `tests/database/forum-control-oauth.test.ts` was fully read: genuine Better Auth login/authorize/consent/code/token/introspection/refresh/revoke; PKCE/resource/non-Owner denial; read-vs-write scope; rotation; source-session deletion; canonical sign-out; replacement-session non-revival; Owner/audience/AccountState drift; Owner-only grant revoke; single registration/claim and foreign/revoked result denial.
- `app/forum-control/github-transport.test.ts` was fully read: HMAC/raw-byte verification, every configured repository/issue/App/bot identity, authority-bearing/duplicate JSON rejection, four-field envelope, redirects, App token authority and receipt verification.
- Stage-I contract/DB evidence already freshly read on the same frozen head during R2 covers actual RSA OIDC verification, wrong/duplicate keys, wrong claims, one-shot recovery reservation/competing claim, revocation/expiry and lost dispatch ACK.
- The unchanged full connected browser suite was fully read during R1 and R3-specific paths were rechecked: exact Owner/consent, read-only vs combined scopes, private-GitHub request+receipt, same-Owner foreign-grant denial, held-delivery same-ID recovery, scope-down refresh, write-scope recovery denial, Actions dispatch once and original-session termination.
- Local OAuth/MCP fixtures are loopback-only seams and are not counted as proof of production activation.

### Current external documentation check (2026-12-05)

- OpenAI's current plugin/MCP auth documentation supports OAuth 2.1 authorization-code + S256 PKCE, per-tool scopes, reauthorization for additional scopes, and a **provided/static OAuth client** using `client_secret_post` or `client_secret_basic`; therefore the accepted fixed-client design is not currently incompatible with ChatGPT merely because CIMD/DCR are now preferred alternatives.
- Current GitHub documentation confirms the OIDC claim families used by the verifier (including repository/owner IDs, visibility, ref, run/run-attempt, runner environment, workflow ref/SHA and JWT ID) and API version `2026-03-10` documents the 200 workflow-dispatch response with run ID/API/UI URLs.
- Better Auth's current provider documentation confirms S256 PKCE, resource indicators, introspection/revocation and rotating refresh tokens. Vico deliberately adds the stricter current requirement that the original source session remain live even where generic provider behavior may permit longer offline grants.

### Same-class / boundary conclusions

- No path was found where a model/body field can choose actor, grant, repo, operation, target or command arguments.
- No provider refresh/replacement session can manufacture or revive a Vico grant outside the original persisted delegation.
- No GitHub comment/webhook or Actions callback can create a new command from text; they only resolve an existing opaque server record.
- No duplicate delivery/replay/status/recovery path can allocate a second canonical effect.
- No current result path releases a private payload or finished write receipt without fresh admission and exact transport evidence.
- Production Worker composition remains structurally inactive for forum-control: default `createApplication()` supplies no ingress and returns private `404` for the forum-control prefix.
- The pre-auth durable budget is intentionally a hard cost ceiling. Real exposed-edge abuse resistance and account/platform quota behavior remain deployment-environment concerns for Stage 6, not a current repository correction finding.
- Generic OpenAI support for additional-scope reauthorization is now documentation-verified; the exact behavior of the eventual published Vico Site/plugin, configured callback/client secret and real account/workspace UI is still **Информация не проверена** until Stage-6 live acceptance.
- Confirmed current-task findings in this contour: **0**.
- Confirmed future/Stage-6 correction findings in this contour: **0**.

### Contour R3 verdict

**Auth / OAuth delegation / exact Owner + source session / private GitHub authority / replay / single claim / unknown handling / rebound / optional Actions recovery = COMPLETE / CLEAN.**

New current-task findings: **0**. Existing whole-review HOLD remains the four R1 read findings: WF7-B1-01, WF7-B1-02, WF7-R1-03, WF7-R1-04.

This is still not a whole-#399 verdict. The next bounded contour is R4: complete changed-test / fixture / workflow / CI-surface census plus final cross-stage A–I seam matrix and test-freshness/reverse-consumer audit. No correction handoff, independent review or coordinator CI/acceptance before R4 closure.

## Full-review restart — Contour R4: tests / fixtures / workflows / CI + final A–I seams — COMPLETE / HOLD

Baseline remained frozen throughout this contour: #399 **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**, base **`c49897181388b4a78f8e8248dc6508551df576c4`**, current main **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**. Current `AGENTS.md`, service route, `PROJECT.md`, `PROJECT_STATE.md`, accepted `PLAN.md` and product scope were reread before closure. No implementation or runtime action was performed.

### Exact changed-surface census

GitHub compare reports **568 commits / 128 changed paths** on the frozen PR slice.

- **35 changed test/browser/fixture paths** were enumerated and classified.
- **2 changed workflows**: `forum-control-browser.yml` and inert `forum-control-recovery.yml`.
- **2 changed CI/runtime privilege scripts**, plus the changed production schema manifest.
- **15 migration/meta paths** for 0079–0085 and Drizzle metadata/journal.
- package/lock pin Better Auth + OAuth Provider to **1.7.7**.
- The frozen repository tree is complete (`truncated=false`): **1340 blobs / 37 workflows / 489 test-ish paths**.

Because the entire `app/forum-control/*` production surface is new relative to the PR base, any static test import of that new surface must itself be in the PR diff. The changed-test import census therefore covers all direct test reverse-consumers, including non-`forum-control` filenames such as `forum-admin-history.test.ts` and `sa02-owner-history.test.ts`. Production reverse-consumers outside that directory were also traced through `app/auth/auth.server.ts`, `app/auth/session-write-guard.ts` and `workers/app.ts`; their auth/ingress behavior was independently closed in R3.

### Changed test and fixture families

1. **Closed contracts / read projections**
   - `delegation-admission.test.ts`, `github-transport.test.ts`, `inspection-tool-contract.test.ts`, `write-tool-contract.test.ts`;
   - `stage-c-contract.test.ts`, `stage-e-contract.test.ts`, `stage-g-contract.test.ts`, `stage-h-contract.test.ts`, `stage-i-contract.test.ts`.
2. **Native / PostgreSQL integration and parity**
   - `forum-admin-history.test.ts`;
   - OAuth, Stage G parity/full, Stage H and Stage I DB suites;
   - Help Attention, post-history lifecycle, structure foundation, migrations, SA02 Owner History, SA07 Data monitoring and user-measure reader.
3. **MCP / OAuth / wait fixtures**
   - local MCP, OAuth wrapper, Project-instruction template and bounded synchronous wait adapter + tests.
4. **Connected browser support**
   - full 2789-line `check.py`, config, OAuth budget reset, seed, local Worker entry, pinned MCP ListTools schema and its upstream license.

### Test-freshness result

The four R1 defects are **not contradicted by authoritative native tests**. The opposite is true: native tests prove that the source data exist and the model-facing layer loses them.

- **WF7-B1-01:** native post-history lifecycle explicitly requires revision `authorId`, `authorName` and deleted-author marker. Stage-C instead supplies Forum topic/post `authorId` and explicitly expects that identity to be removed from `read_topic`; its revision/model assertions do not require the protected revision author identity.
- **WF7-B1-02:** the Stage-G targeted authorization integration test exercises an ordinary target's raw role/assignment but contains **no `authoritySource` assertion** and does not exercise the exact-Owner targeted authority marker.
- **WF7-R1-03:** native Help Attention tests explicitly require `submittedByUserId` for real signal/appeal records. Stage-C supplies that field and explicitly expects it removed from the model-facing Attention projection.
- **WF7-R1-04:** native Admin History tests explicitly exercise `actorId` and persisted semantic `reason`. Stage-C deliberately supplies `reason` and expects it removed; it has no model-facing `actorId` coverage for History.

The connected Chromium suite positively invokes every discovered canonical reader, but it contains **no assertions for `authorId`, `authoritySource`, `submittedByUserId` or History `actorId`**. Therefore a green connected run cannot disprove any of these four findings.

No second stale expectation class was confirmed:
- R2 write/manifest/receipt tests still match the accepted write contracts and canonical native writers.
- R3 OAuth/private-GitHub/replay/recovery tests match the accepted trust model.
- pagination/result-limit/monitor tests that were revisited in R1 remain aligned with current bounded contracts.
- direct schema/ACL tests reflect 0079–0085 rather than an obsolete deployment state.

The correction for the four confirmed read defects must update both production projections/schemas and the stale/missing model-facing tests above; otherwise green evidence would continue protecting or ignoring the wrong behavior.

### Fixture-authority census

No test-only seam was found that can falsely prove a canonical domain success.

- Disconnected MCP fixture writes always return **`unavailable / local-fixture-no-domain-effect`** and explicitly state that they never mutate forum data or GitHub.
- The connected MCP path delegates to the actual local ingress.
- `worker-entry.ts` is explicitly local-only and uses the real `createApplication`, real Better Auth runtime, real forum-control ingress and real native web routes against a disposable PostgreSQL database.
- Direct SQL in browser/DB fixtures is used for seed, fault injection, counter reset, retained-state observation or deliberately impossible/native edge setup. Positive domain-effect evidence uses canonical writers/services.
- Stage-E manual manifests attack immutable-selector/causal invariants; they are not treated as end-to-end proof of successful canonical preparation.
- GitHub and Actions are locally reproduced external seams, but cryptographic/identity/admission verification is the real backend implementation; no forum credential or command argument is granted to the recovery workflow.
- The pinned MCP schema validates transport descriptor shape only and is not used as product-semantic proof.

### Workflow / CI applicability census

All **37 workflows** on the frozen tree were classified.

**Current PR test gates**
- Main `CI`: no path filter; one-shot `run:ci` / explicit dispatch. It covers migration history/metadata, schema manifest, runtime privileges, lint/typecheck/unit, builds and PostgreSQL integration/Worker checks.
- Exactly **21 path-applicable connected/browser workflows** match the #399 diff and use `pull_request: labeled` with `run:acceptance`: AP10, AUTH-02b, AUTH-05, Forum-control, Forum-structure, Personal-filters, SA01, SA03, SA04-J12/K5/L3/M2/N/S, SA05, SA06, SA07, SA08, Topic-bookmarks, Topic-title, Topic-watch.
- `manual-pr-test-controls.yml` only manages the one-shot labels.

**Not current PR acceptance**
- `forum-control-recovery.yml` is the inert `workflow_dispatch` Stage-6 recovery template, not a `run:acceptance` job.
- all production DB/credential/runtime/rollout workflows are manual `workflow_dispatch` and main/production gated;
- UI preview is push/dispatch scoped to UI branches/main;
- Codex service bridge is issue-comment scoped to its own service channel.

The changed production schema manifest targets **0085** and contains all ten forum-control/OAuth relations: three `forum_control_*` plus seven `oauth_*`. Runtime privilege contracts/probes include the exact forum-control relations/locks, deny localization-role access and deny web-runtime registration/grant deletion or unused client-assertion access.

No CI/acceptance was run here because open current-task defects make that gate premature.

### Final A–I seam matrix

| Stage | R4 aggregate review state | Evidence / remaining issue |
| --- | --- | --- |
| A — private connection/tools | CLEAN in repository scope | exact Owner/source-session OAuth, scopes/revoke, closed MCP schemas and Project policy; real published ChatGPT connection remains Stage 6 |
| B — GitHub/Worker one protected read | CLEAN in repository scope | durable register → opaque App comment → verified webhook → one claim → verified receipt; default production ingress disabled |
| C — all reads/preflight | **HOLD** | closed reader/preflight/pagination machinery is present, but four current read-projection defects remain: WF7-B1-01/02, WF7-R1-03/04 |
| D — canonical single write/receipt | CLEAN in source/test review | native Pin/Unpin, transactional History+receipt, duplicate/stale/unknown boundaries |
| E — compound/bulk | CLEAN in source/test review | immutable manifests, causal reducers, strict per-target sequencing, independent bulk continuation |
| F — Forum/Help/structure/Move | write plane CLEAN; read seam affected by C | all 25 writes reviewed; Forum author identity and Attention identity findings cross this user-visible family |
| G — Authorization/Settings/Account | write plane CLEAN; read seam affected by C | all 13 writes/parity/ABA reviewed; targeted Owner `authoritySource` remains missing |
| H — Complaints | CLEAN in reviewed source/test scope | all 5 writes, native notifications/History/evidence/stale/ABA/replay; no R4 defect |
| I — reserve/general closeout | CLEAN in repository source/test scope | budgets, one-shot OIDC recovery, dispatch-ACK loss, scope recheck, schema/ACL gates; live platform/deployment remains Stage 6 |

### Verification that remains runtime-only

These are **not pre-granted PASS** and were not executed in this review:

1. After correction + independent non-author source review on one stable exact head: coordinator Main CI including pinned typecheck/unit/DB/schema/privilege/build/Worker checks.
2. Only after CI success: the **21 applicable acceptance workflows** on that same exact head, especially Forum-control built-Worker/PostgreSQL17/Chromium.
3. Conversational explain → explicit confirm → dispatch behavior in the actual ChatGPT Project/Site integration cannot be proven by repository tests alone.
4. Stage 6 only, after separate Owner permission: real ChatGPT Site/plugin OAuth callback/client permissions and UI behavior, real Owner binding, GitHub App/private inbox/webhook/Actions credentials, deployed Worker/Hyperdrive/ACL, actual free-tier/budget behavior and production smoke. **Информация не проверена** until that external acceptance.

### Contour R4 verdict

**Changed tests / fixtures / workflows / CI surface / reverse consumers / final A–I seam census = COMPLETE / HOLD.**

New current-task product defects found in R4: **0**. New future/Stage-6 correction findings: **0**.

R4 confirms that the existing test suite has stale/missing expectations tied to the already confirmed four R1 findings; those are correction requirements for the same defects, not four additional defect families.

## Whole-PR review 7 restart — aggregate verdict

The fresh restart is now **COMPLETE / HOLD** on frozen #399 **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**.

- R1 Reads: COMPLETE / HOLD — **4 current-task findings**.
- R2 Writes: COMPLETE / CLEAN — 0 new findings.
- R3 Auth/transport/replay/recovery: COMPLETE / CLEAN — 0 new findings.
- R4 Tests/fixtures/workflows/CI + A–I seams: COMPLETE / HOLD — 0 new product findings; stale/missing test evidence mapped to the R1 findings.
- **Aggregate current-task defects: 4**: WF7-B1-01, WF7-B1-02, WF7-R1-03, WF7-R1-04.
- Confirmed future/Stage-6 correction findings: **0**.
- Stage-6 live checks remain external verification, not current correction findings.
- Coordinator CI/acceptance remains blocked.

The next step is a **separate aggregate correction package for exactly these four current-task defects and their stale/missing tests**. It is intentionally not created in this R4 subtask.

## Status correction — previous R4 / aggregate closure is INVALID

The previously recorded `Contour R4 COMPLETE/HOLD` and `Whole-PR review 7 restart — aggregate verdict COMPLETE/HOLD` are withdrawn.

Reason: the review established substantial semantic coverage and an exact changed-path count, but it did **not** maintain an exhaustive path-by-path coverage ledger proving that every one of the 128 changed paths and all material reverse consumers/dependencies had actually been reviewed. R1–R3 were driven by semantic candidate sets; R4 exhaustively classified the changed test/fixture/workflow surface, but that does not by itself prove exhaustive review of every remaining production path. Therefore the previous inference from “broad semantic coverage + diff census” to “whole PR complete” was invalid.

What remains valid:
- frozen #399 head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`;
- the four confirmed findings WF7-B1-01, WF7-B1-02, WF7-R1-03, WF7-R1-04;
- the source/test evidence already recorded for the paths actually inspected;
- no CI/acceptance was run during this restart.

What is no longer valid:
- the claim that the four findings are exhaustive;
- the aggregate whole-PR COMPLETE verdict;
- the correction handoff created from that verdict.

Current status: **IN PROGRESS / HOLD**. Next review method: first produce an exact ledger for all 128 changed paths with semantic owner/status/evidence, then inspect every unchecked or insufficiently evidenced production path and material reverse consumer. No correction handoff until that ledger is complete and no available scope remains unchecked.

## Owner directive — all previous #399 review evidence is non-authoritative for the new review

By direct owner instruction, **no previous #399 review result may be reused as proof**. This supersedes the earlier status-correction language that allowed previously inspected paths/evidence to remain valid.

For the new whole-PR review:
- R1–R4 and every earlier coordinator/independent verdict are excluded from the active review input;
- previous PASS/CLEAN/COMPLETE labels do not close any scope;
- previous findings, including WF7-B1-01, WF7-B1-02, WF7-R1-03 and WF7-R1-04, are not consulted during the fresh review; they may be compared only after the independent pass is fully complete;
- every one of the 128 changed paths must receive fresh current-head review evidence;
- every material semantic chain and reverse consumer/dependency must be freshly checked;
- tests, fixtures, workflows, migrations/config and same-class census must be freshly reviewed as objects, not inherited from old conclusions;
- no correction package may be created until unchecked/unproven scope is zero.

Current review status: **RESTART FROM ZERO / IN PROGRESS / HOLD**.

### Clarification — previous findings are not review inputs

The fresh review must not use prior findings as a checklist, search target or hint. That would bias scope toward already-known defect classes and could reproduce the same incomplete review method. The active review derives its coverage only from the current task, accepted plan, exact diff, current source-of-truth, semantic chains and reverse dependencies. Prior review history is compared only after the fresh review has independently completed its full 128/128 coverage.
