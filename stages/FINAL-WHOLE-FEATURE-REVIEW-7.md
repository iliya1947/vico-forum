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

