# P3 second consolidated correction

Purpose: one complete correction package after coordinator CI on Draft #412. Every confirmed current-P3 finding is enumerated individually; Lena receives all of them at once.

## Reviewed head and CI

- Reviewed #412 exact: `ab5d77c859e63428b4f4794c39479f1cf81497db`.
- Accepted P2 base: `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator source review of the previous seven-file/nine-commit correction and blast radius completed before CI with no open source finding.
- CI `46880139503`: Lint SUCCESS; Typecheck SUCCESS; P0/P1 browser-import proofs SUCCESS; database SUCCESS; Test FAILURE with 11 failed / 3822 passed tests, 1 failed / 295 passed files.
- Production Build and UI-preview Build were skipped behind Test and remain unverified. P4 browser/Chromium acceptance is not part of this package.
- Complete Test log and non-fatal stderr were inspected. No Test failure remains unclassified.

## Complete finding list — P3-F01…P3-F11

1. **P3-F01 — Complaint stale-decision DOM barrier — test/harness.**
   Symptom: after the complaint loader version changes, the test can read the previously rendered decision form before React commits the stale state.
   Established source fact: `ComplaintReviewView` already disables the decision submit when `item.version !== reviewedVersion`.
   Done: the scenario waits for the current rendered stale/disabled decision state and proves the stale decision cannot be submitted; do not change correct complaint semantics merely to satisfy the old DOM.

2. **P3-F02 — Owner Overview destination barrier — test/harness.**
   Symptom: the old Overview card itself satisfies the broad `.super-admin-monitor` selector, so the navigation proof can continue before the target Monitoring route commits.
   Done: wait for destination-specific Monitoring evidence that cannot be satisfied by the previous Overview DOM.

3. **P3-F03 — Owner global-History stale form barrier — test/harness.**
   Symptom: the previous scoped History surface already contains `form.super-admin-history-filters`; the test can capture it before the global History route with the expected `area` control commits.
   Done: wait for global-History-specific rendered evidence, then assert the current form and filters.

4. **P3-F04 — Owner dual-cursor stale link barrier — test/harness.**
   Symptom: after the sessions cursor is added to the current route, the test can click the old History link before DOM commit and therefore observe a URL that lost the expected `sessionsBefore` preservation.
   Established source fact: the current pagination/address source preserves the existing location search.
   Done: wait for the link rendered from the current cursor-bearing route, then prove both independent cursor parameters survive the intended transition.

5. **P3-F05 — automatic translation pending DOM barrier — test/harness.**
   Symptom: loader/controller state reaches `pending` before the rendered feedback replaces local “requesting” text with the canonical pending presentation.
   Done: use current rendered pending feedback as the barrier and retain the pending/error/fallback product assertions.

6. **P3-F06 — synthetic actor-switch header barrier — P3 harness.**
   Symptom: the measure helper signs out/signs in through direct local Auth `window.fetch` and then treats `.auth-user` as the synchronization barrier. That out-of-band mutation does not itself call `HeaderAuthProvider.setUser`, so an unchanged root match can retain the prior header while the destination loader already sees the new authenticated session.
   Done: make the synthetic actor-switch helper converge the actual session/current route/header state before continuing, without changing the real UI authentication flows covered elsewhere.

7. **P3-F07 — automatic `markTopicRead` POST can be retargeted by navigation — product/integration.**
   Symptom: `TopicView` calls `readStateFetcher.submit(...,{method:"post"})` without an explicit action. If navigation wins, the fetcher uses the new current route and POSTs to `/en/popular`; CI records React Router 405 twice.
   Done: background read acknowledgement always targets the canonical topic action for the topic snapshot that initiated it; navigation cannot retarget it, and no 405/error boundary is produced. Preserve the existing topic action authorization/writer path.

8. **P3-F08 — visibility Hide can be silently discarded during background revalidation — product/integration.**
   Symptom: a successful background topic-read mutation revalidates active loaders. `VisibilityHideForm` rejects submit while `revalidator.state !== "idle"`, but the visible submit button does not represent that guard; an apparently enabled Hide can be clicked and silently prevented.
   Done: user-visible availability and submit admission are coherent during background read acknowledgement; a deliberate valid Hide is not silently lost. Preserve CAS/authorization and the existing visibility writer.

9. **P3-F09 — post edit read-after-write does not converge under concurrent topic-read revalidation — product/integration or harness boundary to be resolved by evidence.**
   Symptom: the edit action reaches the canonical 302 success, but the delivered topic snapshot observed by the interaction scenario remains on the previous body while background topic-read acknowledgement/revalidation is active.
   Established negative fact: existing MarkdownEditor coverage proves Advanced `fireEvent.change` is synchronously present in FormData, so this cannot be dismissed as a generic stale hidden-body helper.
   Done: after successful edit, the shared controller and fresh topic loader/render converge to the edited body under the same background-read conditions, with no weakened read-after-write assertion. If the remaining defect is only the P3 synchronization boundary, prove that causally rather than changing production behavior.

10. **P3-F10 — attachment byte proof compares typed-array realm identity — test assertion.**
    Symptom: the published attachment bytes are present and render correctly, but deep equality compares `Uint8Array` objects across jsdom/host realms.
    Established source fact: `presentationAsset` returns a copied byte array.
    Done: compare exact byte values or decoded payload, preserving exact-content verification rather than prototype identity.

11. **P3-F11 — canonical Hebrew Home path expectation is wrong — test assertion.**
    Symptom: the test selects the first Breadcrumbs link, which is Home, then requires `/^\/he\//`; canonical `forumIndexPath("he")` is exactly `/he`.
    Done: assert canonical `/he` for Home, or deliberately target a nested breadcrumb if nested-path behavior is the intended proof.

## Additional checked conclusions

- The earlier suspicion that the Paste-as-code correction changed ordinary Code block behavior is disproved: the ordinary button uses separate `insertFencedCodeBlock()`.
- P2 visibility storage itself mutates the shared state; P3-F08 is an interaction/revalidation defect, not missing visibility persistence.
- Non-fatal Test stderr adds no twelfth current-P3 finding: the two default ErrorBoundary messages are P3-F07; repeated HydrateFallback messages are existing harness noise; the generic Node `url.parse()` warning is unrelated.
- P4/P5/Stage 6 are not started.

## Lena assignment

Correct **P3-F01 through P3-F11 together in one bounded pass** on #412. Do not hand back after fixing the first item or first root cause. Source-check the complete corrective diff and the blast radius of all eleven findings, then return one new stable exact #412 head to Mira. Do not run PR CI and do not start P4.
