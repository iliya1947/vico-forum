# P3-SEVENTH-CORRECTION.md — consolidated Complaint post-action convergence correction

## Scope

- Implementation PR: Draft #412.
- Exact head to correct: `33182e33f827035d183484c9661b68d3192dd33d`.
- Accepted P2 base remains `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator CI evidence: run `46971568179`.
- Primary current file: `app/ui-preview/p3/forum-interactions.test.tsx`.
- Current Stage: P3 interaction matrix. P4/P5 are not part of this correction.

This is one consolidated package. Close **P3-F43, P3-F44 and P3-F45 together** before handoff.

## Established CI facts

- `database` job `143787385966`: SUCCESS.
- `checks` job `143787385105`: failure only at `Test`.
- Migration-history guard, Lint, Typecheck, P0 browser/import checks and P1 Framework import proof: SUCCESS.
- Test totals: **295/296 files PASS; 3833/3834 tests PASS**.
- The sixth assigned fixes are execution-confirmed:
  - SET-02 suite 9/9 PASS — P3-X01-R2 closed.
  - Complaint priority transitions completed — P3-F41 closed.
  - Help similar→publish scenario PASS in 2.680s — P3-F42 closed.
- Sole observed failure in this run is later in the same Complaint scenario, after the real note submit.
- Downstream checks-job Build/UI-preview Build/metadata/parity did not run after Test failure.
- No `run:acceptance` was issued. Other acceptance workflows awakened by the CI label event skipped.

## Diagnosis boundary

The complete remaining Complaint scenario was scanned before this handoff.

The product/P2 mutation path is unchanged: real route `useFetcher` forms invoke real actions, the preview complaint capability updates current controller state, then React Router performs normal revalidation and React commits the new loader/UI state.

The same full Complaint scenario passed on predecessor CI `46959024876` in 13.935s. Current evidence establishes a **test-harness convergence problem**, not a product defect.

No technical-plan defect is established. No architecture, schema, dependency, public contract or product behavior change is justified by current evidence.

## Confirmed findings

### P3-F43 — Complaint note terminal convergence

Observed in CI `46971568179`.

After the real Note form submit, the test waits for the updated review projection using Testing Library's default short convergence boundary. CI expired while the mounted route still exposed the previous projection:

- expected: `version: 4`, `notes.total: 1`;
- observed: `version: 3`, `notes.total: 0`.

The actual preview note capability appends the note and increments the Case version. The route/UI must then complete fetcher action → route revalidation → committed current review DOM/state. The harness must prove that terminal state without weakening the existing note/version semantics.

Done when the scenario still proves the real Note submit, exact updated version/note count and the following stale Decision state on the current committed form before continuing.

### P3-F44 — Complaint Decision terminal convergence

Source-confirmed same current mechanism downstream of F43; the current CI could not execute this line because F43 stopped the scenario.

After stale Decision recovery, the test submits the real Decision form and immediately relies on a default short wait for the resolved Case projection.

Done when the scenario still proves:

- the recovered current Decision form with the existing retained outcome/reasoning and current expected version;
- one real Decision submit;
- terminal resolved Case state with **version 5** and outcome `not-confirmed`;
- no replay, fake success or bypass of the real route/action/revalidation path;
- subsequent resolved-queue/history flow starts only from that committed terminal state.

### P3-F45 — Appeal resolve terminal convergence

Source-confirmed same current mechanism later in the same scenario; also not runtime-executed in `46971568179` because F43 stopped the scenario first.

The moderator Appeal resolution uses the real `resolve.Form` fetcher POST and the test then relies on a default short wait for the revalidated resolved Appeal projection.

Done when the scenario still proves:

- the current pending Appeal and its existing argument/context before mutation;
- one real resolution submit with outcome `overturned` and the existing reasoning;
- terminal revalidated Appeal state `status: "resolved"`, `outcome: "overturned"`;
- downstream queue removal/history/member-notification/effective-outcome assertions remain intact.

## Same-class scan already completed

Do not rediscover the next failure one CI run at a time.

The rest of this Complaint scenario was checked for the same post-action convergence mechanism:

- priority transitions are already bounded and current-form/replacement-form checked;
- participant Appeal submit already has a bounded terminal wait;
- context-source expansion is a different GET-fetcher mechanism and has no current failure evidence;
- notification open is a redirect/navigation boundary and has no current failure evidence;
- local “Accept changes” is local state, not this mutation/revalidation mechanism;
- the separate Owner complaint-priority-settings scenario passed the current CI.

No additional current P3 finding is established from this class.

## Correction boundaries

1. Correct all three findings in one package; no partial handoff after F43.
2. Keep the correction local to the P3 test harness unless new concrete evidence establishes a product defect.
3. Preserve the real route/fetcher/action/revalidation path and all existing semantic assertions.
4. Do not replace the real actions with direct capability calls, fake actionData, manual state mutation or synthetic success.
5. Do not weaken exact version, note, Decision, Appeal, queue/history/notification or effective-outcome assertions.
6. Do not add arbitrary sleeps, retries, polling unrelated to an observable terminal state, or global Testing Library/Vitest timeout changes.
7. A bounded local readiness/convergence boundary is acceptable when tied to the actual terminal state being proved.
8. Do not change schema, dependencies, production behavior, public contracts, P2 capability semantics or P4/P5 scope without new evidence and coordinator escalation.

## Author self-check before handoff

1. Re-read the complete corrected Complaint scenario from report submission through final member Appeal result.
2. Verify F43, F44 and F45 are all closed on the same source state before return.
3. Trace each corrected mutation through the actual form → route action → revalidation → current loader/DOM effect.
4. Verify the existing exact versions and outcomes remain: priority progression, note version 4, Decision version 5, Appeal resolved/overturned, queue/history/notification/effective-outcome assertions.
5. Check that each continuation uses the current committed form/state and not a detached/stale node.
6. Check the complete implementation diff for unrelated changes and assertion weakening.
7. Return one stable exact #412 head.

Do **not** run CI or browser/connected acceptance. Do not start P4/P5. Mira owns the renewed exact-head source/blast-radius review and the next execution gate.

## Author correction handoff — Лена → Мира

- Draft #412 exact `8f1e204f4ec4a422e5313037655192782813af47`; accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`. One commit, one test file, +52 −11. Exact-file comparison proves content outside the assigned Complaint scenario unchanged.
- F43: initial actual v3 Note/Decision controls are current and enabled. After one real Note submit, a 10s bounded wait verifies v4, one note with exact body, rendered note, acknowledged/cleared and enabled note form, stale v3 Decision disabled with visible Accept changes control and preserved outcome/reasoning. Recovery keeps the original expectedVersion 4 and retained-input assertions.
- F44: after one real recovered Decision submit, 10s bounded wait verifies the exact case, resolved v5, not-confirmed, exact reasoning, removed submitted/current Decision control, rendered reasoning and no route error before continuing. Existing priority, queue, history, notifications and confidentiality proof retained. History additionally checks exactly one note and decision event.
- F45: exact pending appeal/case identity and enabled actual resolve form before interaction. After one real resolve submit, 10s bounded wait verifies the same appeal resolved/overturned, exact reasoning, effective confirmed, removed submitted/current resolve control, rendered reasoning and no route error. Existing downstream appeal queue removal, history, notification, participant and forbidden-review proof retained. History additionally checks one appeal-resolved event.
- Timeout scope: five 10s current-form/terminal waits replace six default 1s waits; incremental allowance 44s, enclosing scenario 100s → 150s. Existing local recovery and unrelated waits/config untouched.
- Source self-check: complete corrected scenario re-read through member Appeal result, complete corrective patch checked against original real review/appeal views, route actions and P2 capability's mutation and read/history projections. Verified Note acknowledgment clears draft, Decision article replaces form, Appeal list renders resolution reasoning and form disappears, same-case History projects events from persisted transient facts. All pre-existing semantic assertions preserved. PROJECT/PROJECT_STATE blobs unchanged from complete read.
- Execution unverified: Lena did not run tests, CI, build or browser. Next: Mira for corrected-head source/blast-radius review and execution gate. P3 HOLD; Lena STOP; future P4/P5 assigned to Лёва, not started.


## Coordinator corrected-head review — PASS

- Reviewed stable #412 exact `8f1e204f4ec4a422e5313037655192782813af47` against predecessor `33182e33f827035d183484c9661b68d3192dd33d`.
- Increment is exactly **1 commit / 1 test file / +52 −11**. No product source, P2 capability, schema, dependency, architecture or public-contract change.
- Reviewed the complete patch, the complete corrected Complaint scenario through final member Appeal result, `intentForm` / `clickSubmit` helpers, actual `ComplaintReviewView`, actual `ComplaintAppealReviewView`, P2 Complaint mutation/read/history projections and the current permanent Complaints contract.

### F43

- The test first proves the current open v3 review and current enabled Note/Decision forms.
- After exactly one real Note form submit, a bounded terminal wait proves same Case v4, exactly one note with exact body, rendered note, cleared/enabled current Note form and the still-current stale Decision form at expectedVersion 3 with preserved selected outcome/reasoning and visible acknowledgement control.
- This matches product behavior: Note acknowledgement clears controlled draft; revalidation updates `item.version`; `reviewedVersion` remains the reviewed v3 until explicit acknowledgement.
- Recovery then reacquires the current expectedVersion 4 Decision form and retains the original outcome/reasoning.

### F44

- Exactly one real recovered Decision submit remains.
- The bounded terminal wait proves same Case resolved v5 with exact not-confirmed outcome/reasoning, no route error, detached submitted form, no current Decision form and rendered public reasoning before any resolved Queue/History navigation.
- History additionally requires exactly one `noted` and one `decided` event, strengthening the existing no-replay evidence.

### F45

- Before mutation the test proves the exact current pending Appeal/case and enabled actual resolve form.
- Exactly one real resolve submit remains.
- The bounded terminal wait proves the same Appeal resolved/overturned with exact reasoning and effective confirmed outcome, no route error, detached submitted form, no current resolve form and rendered result reasoning.
- Existing downstream Appeal queue removal, History, notification, member effective-outcome and forbidden reviewer-path assertions remain. History additionally requires exactly one `appeal-resolved` event.

### Blast radius / timeout hierarchy

- Content outside the assigned Complaint scenario is unchanged by exact diff.
- Five combined/current-form/terminal waits use local 10s budgets where six default 1s waits previously represented the same phases. Maximum local allowance grows by 44s; enclosing scenario budget grows from 100s to 150s, preserving compatible hierarchy without global timeout changes.
- No sleeps, retries, fake actionData, direct capability mutation, manual state injection, assertion weakening or product change.
- Previously excluded mechanisms remain different: local Accept-changes is local state, context expansion is GET-fetcher, notification open is redirect/navigation; current evidence does not justify expanding correction scope.

**Coordinator source/blast-radius result: PASS. Execution unverified.**

No tests, CI, build or browser/connected acceptance were run in this review subtask. Next allowed action is Mira coordinator CI on this exact head; browser/connected acceptance only after the CI gate.


## Coordinator CI result — PASS

- Tested stable #412 exact `8f1e204f4ec4a422e5313037655192782813af47` with coordinator CI run `46981365279`.
- `checks` job `143823025883`: **SUCCESS**.
  - migration-history guard, Lint, Typecheck, shared P0 error identity, isolated P0 browser build/smoke and P1 complete Framework import proof: PASS;
  - Test: **296/296 files, 3834/3834 tests PASS**;
  - corrected full Complaint/Attention lifecycle scenario: **PASS in 9.109s**;
  - production Build, UI-preview Build, migration metadata and Drizzle schema parity: PASS.
- `database` job `143823025384`: **SUCCESS**.
  - clean PostgreSQL 17 migrations/constraints, production schema manifest parity, runtime privilege/provisioning diagnostics, Worker build/Hyperdrive smoke, Better Auth Complaints HTTP smoke, SA04-J12 and SA05-2 built-Worker smokes: PASS.
- All acceptance workflows awakened by the `run:ci` label event completed `skipped`; no browser/connected acceptance evidence is claimed.
- The one-shot `run:ci` label was consumed; #412 labels are empty.

**Coordinator CI gate: PASS. P3 is not yet coordinator PASS.** The remaining P3 checkpoint is applicable browser/connected acceptance on the same exact head via Mira `run:acceptance`. P4/P5 remain inactive until that gate is resolved.
