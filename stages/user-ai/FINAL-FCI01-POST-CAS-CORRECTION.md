# User AI — residual FC-I01 post-CAS midnight correction

04.12.2026, Business-Мира.  
Implementation base: #403 `feature/user-ai-u1` exact **`71880f6bf693e6c99519ad8512e63b79570cf267`**.

Inputs:

- coordinator review 7: [FINAL-COORDINATOR-REVIEW-7.md](FINAL-COORDINATOR-REVIEW-7.md);
- mandatory Business-Лёва qualification: [FINAL-FCI01-POST-CAS-QUALIFICATION.md](FINAL-FCI01-POST-CAS-QUALIFICATION.md);
- original independent correction package: [FINAL-INDEPENDENT-CORRECTION.md](FINAL-INDEPENDENT-CORRECTION.md).

## Decision

Business-Лёва qualified the post-CAS midnight observation as a **current User AI v1 defect (A), residual of the existing FC-I01 family**.

It is **not** a fifth independent finding family and is **not** Stage-6/future-readiness work.

One bounded residual correction cycle is assigned to **Business-Лёва**. No partial handoff.

FC-I02, FC-I03 and FC-I04 remain source-clean from coordinator review 7 and must not be reopened or generalized by this package.

## Confirmed residual

The correction on base `71880f6...` correctly rejects an unarmed prior-day reservation when `startDispatch` itself occurs after the UTC rollover.

The remaining current-v1 seam is later:

`current-day reserve → startDispatch/CAS before 00:00 → mandatory final source/authority fence crosses 00:00 → physical binding.run begins after 00:00`.

Because the physical call begins in the new UTC window while its upper-bound charge/call allocation remains only in the old window, a second ordinary new-day reservation can consume the full new-day allowance. The accepted PLAN hard daily-budget contract does not define `startDispatch` as a calendar-day exception.

Business-Лёва reproduced this with the actual `WorkersAiProvider` + `WorkersAiAdmissionStore` + real PostgreSQL 17.6 for query and document, with 2 counterexamples and 6 controls.

## Required closure

The corrected protocol must satisfy all of the following.

1. Preserve the existing before-CAS guard:
   - an unarmed prior-day reservation may not receive a new dispatch grant after rollover;
   - rollover does not refund or reopen replay.

2. Under the existing serialized account admission boundary, ensure that any **already armed, not-provably-settled prior-window attempt that can still physically start or remain physically unresolved in the current UTC day consumes conservative current-day headroom** before another current-day admission can spend the same capacity.

3. Current-day coverage must participate in the same applicable limits already used by admission:
   - account daily micro-neurons;
   - calls / AI-call allowance;
   - interactive/backfill purpose ceilings;
   - per-user guard where the attempt has a subject;
   - translation protected reserve/call semantics;
   - concurrency/unknown exclusion.

4. Preserve unknown-outcome semantics:
   - an armed unresolved physical call is not settled by time or rollover;
   - carry/current-window coverage is not proof of completion;
   - it must not authorize retry or release dedupe/concurrency ownership;
   - only the existing known-settlement path may close the attempt.

5. Preserve no-refund semantics. A successful known settlement must not retroactively free already consumed daily allowance.

6. Preserve the existing final source/session/authority egress fence. Do **not** move a DB lock across inference/provider I/O and do not remove or weaken FINAL-F01-R1 currentness proof to make the budget seam disappear.

7. Do not add a second provider call, retry inference, background reconciliation service, new external billing assumption or Stage-6 activation.

8. A conservative carry-forward/current-window coverage solution using the existing durable ledger is acceptable. An equivalent protocol is acceptable only if it proves the same hard-cap property without relying on Worker wall-clock behavior between I/O boundaries.

## Mandatory regressions

The author handoff must include deterministic regressions through the **real adapter path up to actual `binding.run`**, not only direct store/CAS booleans.

At minimum, for both query and document:

1. **post-CAS rollover positive counterexample closure:** `startDispatch` before midnight, final proof crosses midnight, physical call starts after midnight; a second current-day operation must not make total admitted physical exposure exceed current-day limits;
2. **same-day control:** existing purpose/daily caps remain unchanged;
3. **rollover-before-CAS control:** prior-day unarmed attempt remains rejected; fresh new-day work remains possible;
4. **final-fence denial:** if the post-CAS final proof denies, no physical provider call occurs and no false retry/settlement is inferred.

Also preserve and explicitly recheck:

5. translation reserve/call headroom;
6. owner-token and replay proof;
7. armed unknown exclusion across rollover;
8. known settlement / request-finish ordering;
9. current parent-turn behavior across midnight;
10. no lock held across provider I/O.

## Author self-check before one stable handoff

Business-Лёва must complete the whole residual correction before handoff.

1. Inspect the full diff from `71880f6bf693e6c99519ad8512e63b79570cf267`.
2. Trace all direct/reverse consumers of account reset, reserve, `startDispatch`, completion, turn finish and translation/shared-account admission.
3. Recheck FC-I01 both sides:
   - reserve-before-midnight → CAS-after-midnight;
   - CAS-before-midnight → physical-call-after-midnight.
4. Recheck that FC-I02/I03/I04 source behavior is unchanged.
5. Recheck prior FINAL-F01-R1 current egress fence and U5/U6 unknown-settlement/dedupe invariants.
6. Run applicable unit/real-PG/provider-path tests and full affected suites, but do not treat author tests as coordinator acceptance.
7. Do not modify Task #1/#3, external provider/binding/secret/cron/traffic, permanent docs or unrelated cleanup.
8. Hand Business-Мира exactly one stable #403 head with exact diff inventory and author evidence.

## Next gates

After one stable Business-Лёва handoff:

1. Business-Мира performs a fresh complete affected source/contract/blast-radius review on the new exact head.
2. Only SOURCE-CLEAN permits coordinator CI + applicable acceptance.
3. Only coordinator PASS permits repeat independent whole-feature review by **Марк** on that same exact head.
4. Owner merge remains blocked until independent PASS.
5. Stage 6 remains inactive.
