# P3 fourth consolidated correction

Purpose: one complete correction package after the coordinator diagnostic of Draft #412 exact `d949644d32b0fce119f76262778899d577d15f03`. The full P3 interaction file and the relevant outside blast radius were checked before this handoff. Do not return partial fixes.

## Reviewed head and execution evidence

- Reviewed #412 exact: `d949644d32b0fce119f76262778899d577d15f03`.
- Accepted P2 base: `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator CI run `46905500146`: Lint/Typecheck/P0-P1 proofs/database SUCCESS; Test had one unrelated SET-02 timing failure while the P3 interaction file passed. Build/UI-preview Build were skipped behind Test.
- Same-head failed-job rerun: SET-02 passed, while four P3 interaction scenarios failed: Complaint appeal, Help solution moderation clear, Owner Monitoring navigation and explicit long-post translation pending convergence.
- Mira then completed the diagnostic in three bounded passes before this handoff: exact causes of all four red failures; full scan of all 3093 lines / 208 `waitFor` sites in `forum-interactions.test.tsx`; outside-file blast-radius review of auth/header/presence, Help quick actions, Owner navigation, generation flow and SET-02.
- No new product defect is established by these failures. The unsafe actor switches bypass the normal auth/header lifecycle only in the P3 harness; Help and Owner failures are state/router-to-DOM synchronization defects; explicit generation stores `pending` before returning queued and the UI already exposes queued feedback.
- The previously repaired automatic-generation F17 remains in scope only as a regression boundary. Do not reopen or redesign it without new source evidence.
- The Complaint runtime symptom is the same defect as the Complaint raw actor-switch helper, so it is enumerated once below. The completed pass yields **12 unique P3 findings plus one external CI blocker**.

## Complete P3 finding list — P3-F22…P3-F33

1. **P3-F22 — Complaint participant/reviewer actor switch leaves the old header/presence lifecycle active — test/harness.**
   - Location: Complaint scenario `switchTo()` around the direct sign-out/sign-in/navigation sequence.
   - Runtime symptom: after a participant appeal was observed, a later revalidation could replace the loader snapshot and `participant().appeals[0]` became absent.
   - Established cause: the P3 helper changes the synthetic Auth runtime directly, while the mounted `HeaderAuthProvider` / `OnlinePresenceHeartbeat` can still represent the previous actor until a proper revalidation/commit.
   - Done when every Complaint actor transition reaches a committed current header/session identity before the next protected destination/assertion and the appeal flow is stable. Do not weaken production heartbeat/session behavior.

2. **P3-F23 — Notifications raw actor switch has the same stale-header/presence race — test/harness.**
   - Location: reply/notification scenario switching the mounted actor to member before `/en/notifications`.
   - Done when the notification screen is entered only after the new actor is the committed mounted identity, with the existing notification read/open assertions preserved.

3. **P3-F24 — Help Signals member/moderator `switchTo()` has the same stale-header/presence race — test/harness.**
   - Location: Help queue scenario shared `switchTo()`.
   - Done when every member↔moderator transition establishes the current mounted identity before the protected topic/Attention action and all existing queue/action assertions remain intact.

4. **P3-F25 — Security invalid-upload Owner→member switch bypasses the mounted auth lifecycle — test/harness.**
   - Location: Security scenario before opening the topic and uploading invalid content.
   - Done when the member route is entered from a committed member identity and the invalid-upload/security-event behavior remains unchanged.

5. **P3-F26 — Security member/guest→Owner Google switch bypasses the mounted auth lifecycle — test/harness.**
   - Location: Security scenario after the expected 403, using direct sign-out + local Google callback + direct navigation.
   - Done when the canonical local Google result is followed by a committed Owner header/session state before entering the permitted queue. Preserve the real callback/result assertions.

6. **P3-F27 — Security newly-granted member switch bypasses the mounted auth lifecycle — test/harness.**
   - Location: attachment-security permission scenario after Owner grants `forum.attachmentSecurity.read`.
   - Done when the member identity is committed before the Security route is asserted, preserving the permission grant and subsequent 403 checks.

7. **P3-F28 — Owner deactivation Owner→member switch bypasses the mounted auth lifecycle — test/harness.**
   - Location: unified-profile deactivation scenario after rejecting login for the deactivated target and signing in the ordinary member.
   - Done when the member identity is committed before the neutral deleted-profile and Owner-route denial assertions.

8. **P3-F29 — Help `markSolutionOutdated → clearSolutionModeration` uses loader state as a DOM barrier — test/harness.**
   - Symptom: the loader can already report `solutionModerationStatus:"outdated"` while the current clear-moderation form has not committed.
   - Done when the exact current rendered clear control/form is part of the completion barrier before submitting it; retain the state assertions.

9. **P3-F30 — Help `confirmHelpDuplicate → removeHelpDuplicate` uses loader state as a DOM barrier — test/harness.**
   - Symptom: `duplicateOf` can be current in loader data before the newly valid remove form is committed.
   - Done when the current rendered duplicate-removal control is proven before submission; retain relationship/state assertions.

10. **P3-F31 — Help `markSolutionNeedsReview → clearSolutionModeration` uses loader state as a DOM barrier — test/harness.**
    - Runtime symptom: `intentForm("clearSolutionModeration")` was missing although loader data already reported `needs-review`.
    - Done when the exact rendered clear form/control is used as the barrier before submission; retain the resulting cleared-state proof.

11. **P3-F32 — Owner Monitoring contextual link helper treats router idle/path as committed page UI — test/harness.**
    - Runtime symptom: the contextual-link loop could still be in `loading` or reach router state before the destination DOM was ready.
    - Done when navigation helpers/callers synchronize to the actual destination page/control needed by the next assertion, not only `router.state.navigation === "idle"` or pathname. Preserve all twelve Monitoring/context/history destinations and exact route assertions.

12. **P3-F33 — Explicit long-post translation baseline uses a short loader convergence wait as the success barrier — test/harness.**
    - Runtime symptom: the real action returned queued/202, but the default short wait did not observe the fresh loader `pending` snapshot in one full-suite run.
    - Established source facts: the P2 capability stores the exact unit as `pending` before returning `queued`; the explicit UI can render queued/pending feedback from the action result; no product-generation defect was established in the blast-radius review.
    - Done when the scenario proves the real explicit submit, queued/pending user-visible feedback and the fresh loader pending state through a deterministic bounded synchronization appropriate to the route lifecycle. Do not manufacture completion, weaken the pending assertion, or change automatic-generation/product logic without new evidence.

## External current-stage blocker — P3-X01

13. **P3-X01 — SET-02 stale-registration 409 test is timing-flaky and can fail the required P3 CI independently of #412 — external test blocker.**
    - Evidence: the first exact-head CI failed only this test because the conflict message was not found; the same exact-head rerun passed it without a source change.
    - Product source already performs one explicit revalidation after the 409 and keeps the conflict message/action result; no Settings product defect was established.
    - Done when `app/settings/shell.test.tsx` reliably waits for the actual 409 conflict presentation and refreshed version-8 form/checkbox state while proving exactly one write and no silent replay. Do not add arbitrary sleeps or weaken the conflict assertions.
    - This external test-only correction is included because a known nondeterministic required-CI failure blocks a reliable P3 coordinator gate.

## Scope and guardrails

- Primary P3 scope: `app/ui-preview/p3/forum-interactions.test.tsx`.
- External blocker scope: `app/settings/shell.test.tsx`.
- A small shared test helper change is allowed only when it directly closes multiple findings above without changing product behavior.
- Current evidence does **not** justify changing `HeaderAuthProvider`, `OnlinePresenceHeartbeat`, Help product actions/quick actions, Owner product routes, `ContentGenerationManager`, P2 generation capability, schema, dependencies or public contracts.
- Do not use arbitrary sleeps, globally inflate Testing Library timeouts, remove assertions, fake a success screen, or suppress real actor/session/revalidation behavior.
- P4/P5/Stage 6 are out of scope.

## Lena assignment

Correct **P3-F22 through P3-F33 plus P3-X01 together in one bounded pass** on Draft #412. Do not hand back after the first fixed scenario or first shared cause.

Before handoff:
1. Re-scan the complete `forum-interactions.test.tsx` for direct synthetic actor transitions and the established loader/router-state → committed-DOM rule; no equivalent current-P3 occurrence may remain unclassified.
2. Recheck the corrective diff against the normal auth/header lifecycle, Help quick-action availability, Owner navigation and explicit-generation contracts.
3. Recheck SET-02 preserves one rejected write, the conflict presentation and refreshed current version/state.
4. Preserve all existing meaningful assertions; no arbitrary sleeps or blanket timeout changes.
5. Return one new stable exact #412 head and summarize the complete corrective diff/blast radius.

**Do not run PR CI or browser acceptance. Do not start P4/P5.** Coordinator execution remains Mira's responsibility after the new exact head is source-reviewed.

## Author correction handoff — Лена → Мира

- Draft #412 stable exact `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`; accepted P2 base unchanged. Increment from `d949644d32b0fce119f76262778899d577d15f03`: 2 test files, 5 commits, +243 −170.
- F22…F28: centralized direct synthetic cross-actor switches in mount.switchTo, using the existing Measures public non-home route lifecycle. Assert guest session, guest locale loader/header and idle; preserve canonical email/Google callback result and rejected deactivated-target login; assert exact new runtime session, locale loader/header before protected destination and again after navigation. Complaint appeal ID is captured with its current rendered row and detached submission form. Notification form matches its current ID.
- F29…F31: exact answer/relationship-bound Help forms, current outdated control remount/reason before clear, resulting loader state and detached obsolete forms. Additional queue case, selected-answer and discovery result identities are checked against committed DOM.
- F32: contextual navigation awaits route identity plus destination-specific committed UI; all twelve Monitoring areas use canonical per-monitor history links and exact counts, with Overview absent. Attention checks selected group; other contextual destinations require actual page controls. Filtered/reset History proves exact rendered row IDs.
- F33: bounded real explicit queued/pending feedback plus fresh pending loader and current rendered status; rejected cases retain idle, feedback and enabled retry controls. Automatic generation F17 and production code unchanged.
- X01: SET-02 initial version-7 form, exactly one stale write with original checkbox values, actual 409 alert, reads [7,8], detached old form, refreshed version-8 checkbox state and enabled save, no replay; cleanup in finally.
- Self-check: scanned complete interaction test for raw identity changes and state-to-DOM boundaries; remaining direct new-session calls are same-actor rotations, not cross-actor transitions. Checked all five commit diffs, exact source contracts and corrective scope. Additional current-stage DOM checks cover Security empty pagination and Help results. No sleeps, global timeout changes, product changes, or removed semantic assertions.
- **Execution unverified:** no lint/typecheck/tests/build/CI/browser run by Lena. Source-level correction only; P3 HOLD pending Mira's independent whole-diff/blast-radius review and applicable CI. Lena STOP; P4/P5/Stage 6 not started.


## Coordinator corrected-head review — final source result

- Reviewed exact #412 head: `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`.
- Part 1/3: complete fourth corrective diff passed source review; all P3-F22…P3-F33 + P3-X01 map to the intended test/harness corrections without product changes.
- Part 2/3: whole interaction-file scan provisionally identified seven `f.go()`→DOM sites.
- Part 3/3: those seven provisional findings were **retracted** after checking the actual helper and library contract. `f.go()` awaits `router.navigate` inside async React Testing Library `act`; async `act` flushes related React updates to DOM before assertions. They were not valid defects and were never handed to Lena.
- Outside product contracts for the affected screens were checked and remain consistent with the tests; the fourth correction changed only test files.
- **Final source result: PASS. No P3-F34…P3-F40 exist. No fifth correction package.**
- Execution is still unverified. Next gate is Mira's coordinator execution verification on the exact reviewed head. P3 HOLD until that result.


## Coordinator execution — CI 46959024876

- Exact head `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`.
- Database job: SUCCESS.
- Checks job: FAILURE only at Test; 295/296 files and 3833/3834 tests passed.
- Sole failure: SET-02 stale Owner registration policy UI, Vitest enclosing timeout 5000ms, observed 5020ms.
- P3-X01 therefore remains open. The residual timeout-budget defect is tracked as **P3-X01-R1** in `P3-FIFTH-CORRECTION.md`.
- No CI rerun and no acceptance were started after the finding. P3 remains HOLD.
