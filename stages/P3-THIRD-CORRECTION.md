# P3 third consolidated correction

Purpose: one complete P3 correction package after coordinator CI `46890452664` on Draft #412. Every confirmed current-P3 finding is enumerated individually; all findings are assigned together.

## Reviewed head and CI

- Reviewed #412 exact: `62f5d866705f9e315eb4a0ac2f48e9579a555907`.
- Accepted P2 base: `57637a768ce71161289b20c7e088a9e54c19b015`.
- Mira independently reviewed the full four-file/five-commit P3-F01…P3-F11 correction and its blast radius before CI. React Router 8.3.1 support for explicit fetcher `action` and per-submit `defaultShouldRevalidate:false` was verified against current official documentation.
- CI `46890452664`: Lint SUCCESS; Typecheck SUCCESS; P0/P1 browser-import proofs SUCCESS; database SUCCESS through PG17/schema/credentials/Worker/Hyperdrive/Complaints/AccountState/Owner checks; Test FAILURE with **6 failed / 3827 passed tests, 1 failed / 295 passed files**.
- Build and UI-preview Build in the checks job were skipped behind Test and remain unverified.
- Full Test log and non-fatal stderr were inspected. The prior `/popular` 405 is gone; no route-mismatch, duplicate-key or unhandled-error finding remains. Existing HydrateFallback warnings and the external Node `url.parse()` warning are not current-P3 findings.
- After diagnosing the six red failures, Mira scanned the complete interaction test for the same proven router-state/React-commit race and found four additional current-P3 latent defects. They are included below rather than waiting for another CI.

## Complete finding list — P3-F12…P3-F21

1. **P3-F12 — Complaint stale-decision recovery keeps using a detached form — test/harness.**
   - Symptom: after the test proves the decision form is stale/disabled, it clicks the “accept changes” control and then calls `clickSubmit(stale)` on the previously captured form. React replaces/detaches that form; `clickSubmit` fails because its button is no longer in the document.
   - Established product fact: `ComplaintReviewView` correctly updates `reviewedVersion` locally and enables the current decision form after stale recovery.
   - Done: after recovery, reacquire/prove the current decision form and its enabled submit control, preserving the entered reasoning/outcome, then submit that current form and verify the real resolved result.

2. **P3-F13 — Measure appeal-review result uses loaderData as a DOM-removal barrier — test/harness.**
   - Symptom: after the review action, `adminData().appeals` already shows the resolved outcome while `#measure-review-<appealId>` is still mounted with `aria-busy=true`; the test immediately requires it to be null.
   - Done: prove the current rendered review form has disappeared/been replaced after the resolved loader state before continuing. Keep the existing measure outcome/remedy assertions.

3. **P3-F14 — Authorization override sequence can submit a newly remounted form with the previous effect — test/harness.**
   - Symptom: override rows are keyed by `permission + currentOverride`. After waiting only for loaderData to become `deny` or `allow`, the test calls `override()` separately for `fireEvent.change` and again for `clickSubmit`. A React commit between those calls can replace the form, so the second lookup submits the remounted current value; the failing inherit step resubmitted `allow`.
   - Done: for deny → allow → inherit, synchronize to the current rendered override row, change and submit the same current form instance, and prove both loader state and rendered control before starting the next transition. Inherit must remove the stored override while effective permission still comes from the role grant.

4. **P3-F15 — Newly published quoted reply is read from loaderData before its DOM exists — test/harness.**
   - Symptom: `f.currentTopic().posts` reaches length 2 and the reply facts are correct, but the test immediately calls `element("#post-<id>")`; the new post has not committed to React DOM yet.
   - Done: wait for the exact rendered post identity before clicking Edit, then retain the existing edit read-after-write checks through shared reader, loader data, rendered body and history.

5. **P3-F16 — Owner global History filter proof can succeed on the pre-filter page — test/harness.**
   - Symptom: after submitting area/monitor/origin/kind filters, the wait condition only checks that the known deactivation `eventId` is present. That event was already present on the unfiltered global History page, so the condition can finish before the filtered loader commits; the next assertion sees unrelated event kinds.
   - Done: wait for the exact current filter state (`area=accounts`, monitor `accounts.users`, origin `account-event`, kind `account.deactivated`) and the filtered page, then prove the target event is present and returned entries satisfy the requested kind.

6. **P3-F17 — Automatic translation queued status does not reliably converge to the topic loader without incidental read-state revalidation — product/integration.**
   - Symptom: the real mounted automatic manager submits the generation action and CI records `routes/topic 202` (queued). P2 generation capability writes the status as `pending` before returning queued, but `generation(f, postId)` remains `idle` for 10 seconds. After P3-F07 correctly removed automatic loader revalidation from `markTopicRead`, the automatic generation flow can no longer rely on that unrelated mutation to refresh the topic snapshot.
   - Established source fact: `ContentGenerationManager` intentionally submits automatic generation with `defaultShouldRevalidate:false` and is responsible for its own explicit refresh after the automatic queue. The current concurrent mounted flow does not demonstrate that refresh reaching the loader.
   - Done: a queued automatic generation must itself cause/await the necessary fresh topic loader state, including while background read acknowledgement is active; the unit reaches `pending` and the canonical pending UI appears without re-enabling `markTopicRead` revalidation or manufacturing completion/provider work.

7. **P3-F18 — Measure own-appeal form disappearance has the same latent loaderData→DOM race — test/harness / source finding.**
   - Symptom: `appeal()` waits only until `ownData()` says `pendingAppeal:true`, then synchronously asserts `#measure-appeal-body` is absent. The old form can still be mounted even though the loader state is new.
   - Done: use current rendered disappearance/replacement as part of the appeal completion barrier before returning the appeal ID.

8. **P3-F19 — Attachment/publication scenario has a latent new-post DOM race — test/harness / source finding.**
   - Symptom: after Post reply, the scenario waits for `f.currentTopic().posts.length===2`, then synchronously obtains `#post-<id>` for mention/copy/attachment checks. This is the same proven race as P3-F15 and happened to pass in this run.
   - Done: wait for the exact rendered published post before using its profile link, Copy code and attachment controls; retain all existing body/attachment/mention assertions.

9. **P3-F20 — Security queue group switch has a latent old-card DOM race — test/harness / source finding.**
   - Symptom: after switching from the populated security group to group2/group3, the test waits only for `attention().group`, then synchronously requires the old `.attention-security-attachment-event` to be absent. The previous group DOM can still be committed at that point.
   - Done: synchronize each group switch to the current rendered queue/absence state, then prove the empty groups do not expose the old attachment event.

10. **P3-F21 — Admin Forum search proves URL state before rendered filtered results — test/harness / source finding.**
    - Symptom: after submitting `q=P3 renamed category`, the test waits only for `router.state.location.search`, then immediately asserts the objects DOM contains the renamed category and excludes `Projects`. The old unfiltered DOM contains `Projects`, so URL state alone is not a valid render barrier.
    - Done: wait for current rendered search results corresponding to the query, then retain the positive renamed-category and negative Projects assertions.

## Whole-file synchronization conclusion

The repeated failures are not a PLAN defect. They establish one harness rule that must be applied consistently: **router/controller/loader state is not proof that React has committed the corresponding DOM**. P3-F12…F16 are current red failures; P3-F18…F21 are additional source-confirmed instances of the same unsafe boundary discovered by the whole-file scan. Other superficially similar locations were inspected and not included where the next helper already waits for current DOM or where the DOM identity is unaffected by the state change.

## Lena assignment

Correct **P3-F12 through P3-F21 together in one bounded pass** on #412. Do not hand back after the first red failure or first shared cause.

For the test/harness findings, fix the actual synchronization boundary rather than weakening assertions or adding arbitrary sleeps. For P3-F17, preserve the P3-F07 canonical topic read acknowledgement behavior and its no-revalidation property; automatic generation must own its own convergence.

After implementation, source-check the complete corrective diff and the combined blast radius of all ten findings, including the rest of `forum-interactions.test.tsx` for the established state→DOM rule. Return one new stable exact #412 head to Mira. **Do not run PR CI. Do not start P4/P5.**

## Author correction handoff — Лена → Мира

- #412 stable exact `d949644d32b0fce119f76262778899d577d15f03`, accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`. Compared to `62f5d866705f9e315eb4a0ac2f48e9579a555907`: 3 files, 5 commits, +183 −66.
- F12: reacquire the enabled version-4 Complaint decision form after stale recovery; prove retained outcome/reason before submitting. F13/F18: resolved measure review and pending own appeal require their old controls to disappear. F14: each override transition uses one current form, checks its replacement and exact persisted effect. F15/F19: wait for exact new post identity before edit/attachment actions. F16: exact four History filters plus filtered event identities and rendered rows. F20: active Security group and old event absence. F21: search query plus current included/excluded categories.
- F17: the automatic manager no longer requires a committed busy render to recognize completion; a fresh idle response distinct from the previous receipt advances the serial queue and retains its own final revalidation. Source confirms the action creates a new response and P2 writes pending before queued. Added regression for two consecutive responses without an intermediate busy render or stale receipt reuse. Original mounted P3 pending loader/UI assertion unchanged. F07 canonical read acknowledgement and its no-revalidation behavior unchanged.
- Whole interaction file inspected against the state→DOM rule. Additional current-stage barriers address keyed priority/role/privacy forms, measure target/version, sequential structure versions and input reset, Help current post/group/case, and exact committed page identities before repeated pagination. Existing action/outcome assertions retained; no arbitrary sleep.
- Reviewed all five commit patches and relevant actual control fields/keys, generation response/queue/status contracts and pagination paths. No other production changes, P2 changes, PLAN expansion or permission bypass.
- **Execution unverified:** Lena did not run lint/typecheck/tests/build/browser/CI. In particular, F17 runtime convergence and all changed interaction scenarios require coordinator verification; source correction is not a runtime PASS.
- **Next: Мира** — independent whole corrective-diff/blast-radius review, full applicable CI at the exact head. P3 HOLD; P4/P5/Stage 6 not started. Lena STOP.
