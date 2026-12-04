# User AI — final coordinator review 8

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: COORDINATOR PASS.**

Reviewed exact #403 head: **`033d4c8a74a3d651960e64716b5e32f29db282f9`**.  
Current main at closure: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.  
#403: 106 commits / 139 cumulative paths.

## Lineage

Residual correction base: `71880f6bf693e6c99519ad8512e63b79570cf267`.

Current head is exactly one implementation commit above that base:

- `db/workers-ai-admission.ts`: +31/-5;
- `tests/database/workers-ai-midnight.test.ts`: +236/-12;
- no schema, migration, provider API, dependency, workflow, UI or other production-path change.

Business-Мира read the complete production correction and regression delta, traced the admission reverse consumers and rechecked the affected User AI contract/blast-radius.

## FC-I01 residual — source closure

The post-CAS midnight residual qualified by Business-Лёва is source-closed on this head.

1. UTC rollover still occurs only under the existing account-row lock.
2. Before a rollover reset clears old counters, the store aggregates prior-window child attempts that are:
   - physical purposes only;
   - armed (`dispatch_started_at IS NOT NULL`);
   - unresolved (`completed_at IS NULL`);
   - created before the current UTC day.
3. Their conservative exposure is carried into the current-day account ledger:
   - total reserved micro-neurons;
   - interactive;
   - backfill;
   - total calls;
   - non-translation AI calls.
4. Carry is serialized with both a later current-day admission and a late known completion, so neither ordering reopens full daily headroom.
5. Existing current-day reserve checks therefore see the carried exposure before allowing another provider call.
6. Per-user physical-call counting now also includes old armed attempts that are still pending or that settled during the current day; known old-day settlement remains excluded.
7. Translation cost/call reserve remains structurally preserved because translation contributes to total reserved/calls while non-translation AI usage remains separated by `ai_calls` and interactive/backfill counters.
8. Unknown armed work remains unresolved across rollover and cleanup. Carry is accounting coverage only; it is not settlement proof and does not authorize retry.
9. Known completion does not refund carried daily allowance.
10. Prior-day **unarmed** reservations remain rejected by the existing `startDispatch` day guard.
11. Historical aggregate exposure above the durable bigint ledger ceiling is saturated conservatively so every positive valid reserve is denied while owned settlement remains possible.

## Physical egress / locking boundary

The correction does not move or weaken the accepted FINAL-F01-R1 egress proof.

- `WorkersAiProvider.call()` is unchanged.
- `startDispatch` is unchanged.
- The mandatory current source/session/authority proof remains after durable dispatch CAS and before physical `binding.run`.
- No DB lock is held through provider I/O; account operations return before the provider fence/binding path.
- No provider retry, second model call, background billing process or Worker-clock assumption was added.

The new regression matrix explicitly exercises the actual provider adapter through `binding.run` for query/document, including post-CAS rollover, pending physical work, same-day, rollover-before-CAS and final-fence denial, and verifies the account row can be independently locked during provider I/O.

## Reverse-consumer / contract pass

Checked against the unchanged direct consumers:

1. interactive query/generation admission;
2. document indexing admission;
3. shared-account translation admission;
4. turn begin/end and physical child settlement;
5. dedupe / exact owner-token reconciliation;
6. unknown physical outcome / concurrency retention;
7. translation protected cost/call headroom;
8. account identity namespace and policy limits.

No interface shape changed. No downstream caller requires a new branch or protocol.

## Previously corrected independent findings

The residual correction changes only the admission store and midnight tests. Therefore the reviewed source closures for:

- FC-I02 ordinary visible reply summary evidence;
- FC-I03 unique-result `Open it` continuation;
- FC-I04 explicit supported response-language override;

remain byte-for-byte unchanged.

The earlier FINAL-F01/F02/F03/F04/F05/F06/F07 mechanisms are not reopened by this two-file delta.

## Anti-confirmation checks

Business-Мира specifically checked for the following failure classes and found no remaining potential finding in the affected scope:

1. current-day reset accidentally dropping current-day reservations;
2. carry refund after known settlement;
3. old settled-before-midnight work being carried;
4. per-user rollover bypass for query/generation;
5. translation reserve erosion by carried AI work;
6. translation call-reserve erosion;
7. carry releasing unknown/dedupe/concurrency ownership;
8. lock-through-provider-I/O;
9. removal or weakening of final source/authority proof;
10. schema-bound overflow caused by aggregate historical exposure.

No additional potential observation requires Business-Лёва qualification.

## Exact-head/current-main closure

At closure:

1. #403 remains exact **`033d4c8a74a3d651960e64716b5e32f29db282f9`**;
2. current main remains exact **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**;
3. main is unchanged from the author correction baseline;
4. implementation head remained unchanged throughout this review.

## Decision

**Final coordinator review 8: SOURCE-CLEAN** on exact #403 head  
`033d4c8a74a3d651960e64716b5e32f29db282f9`.

The next separate gate is coordinator CI + applicable acceptance on this same frozen head using the established one-shot labels. Runtime evidence does not replace this source review.

Only coordinator runtime PASS permits repeat independent whole-feature review by **Марк** on the same exact head.

Stage 6 remains inactive. Task #1/#3 remain separate. Owner merge remains blocked until independent PASS.


## Coordinator runtime gate — PASS

Coordinator runtime was launched only after SOURCE-CLEAN, using the established one-shot `run:ci` and `run:acceptance` labels on #403. The implementation head and main remained unchanged throughout; labels auto-cleared.

Exact implementation head: **`033d4c8a74a3d651960e64716b5e32f29db282f9`**.  
Current main: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.

### Main CI

- CI **#10175 / `47360831091` — SUCCESS**.
- `checks` job `145137573942` — SUCCESS.
- `database` job `145137573412` — SUCCESS.
- Opposite-label CI #10176 / `47360838621` — SKIPPED by workflow condition and is not evidence.

### User AI dedicated acceptance

All four dedicated connected workflows executed on the same exact head and succeeded:

1. U2 Consultant connected acceptance #42 / **`47360838649` — SUCCESS**.
2. U4 retrieval connected acceptance #18 / **`47360838626` — SUCCESS**.
3. U5 provider connected acceptance #10 / **`47360838799` — SUCCESS**.
4. U6 whole-feature connected acceptance #6 / **`47360838511` — SUCCESS**.

The preceding opposite-label U2/U4/U5/U6 runs were SKIPPED and are not counted as evidence.

### Complete two-label census

After all triggered workflows reached terminal state:

- **27 SUCCESS**;
- **25 SKIPPED** (opposite-label / condition duplicates);
- **0 FAILURE**;
- **0 active**.

The SUCCESS set includes Main CI, all path-matched executed acceptance surfaces and Manual PR controls. No failed or pending job remains.

### Runtime decision

**COORDINATOR PASS** on exact #403 head  
`033d4c8a74a3d651960e64716b5e32f29db282f9`.

Source review and coordinator runtime are both closed on the same stable implementation head. No runtime defect was established.

The next gate is a **repeat independent whole-feature review by Марк**, who remains a non-author of User AI implementation. He must review the entire assembled U1–U6 result on this exact frozen head, including the four prior independent findings and residual FC-I01 closure, without substituting author/coordinator/CI evidence for his own review.

Owner merge remains blocked until independent PASS. Stage 6 remains inactive.
