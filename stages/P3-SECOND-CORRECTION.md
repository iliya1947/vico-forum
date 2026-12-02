# P3 second consolidated correction

Purpose: current bounded correction package after coordinator CI on Draft #412.

## Reviewed head and CI

- Reviewed #412 exact: `ab5d77c859e63428b4f4794c39479f1cf81497db`.
- Accepted P2 base: `57637a768ce71161289b20c7e088a9e54c19b015`.
- Coordinator source review of the previous seven-file/nine-commit correction and blast radius completed before CI with no open source finding.
- CI `46880139503`: Lint SUCCESS; Typecheck SUCCESS; P0/P1 browser-import proofs SUCCESS; database SUCCESS; Test FAILURE with 11 failed / 3822 passed tests, 1 failed / 295 passed files.
- Production Build and UI-preview Build in checks were skipped behind Test and remain unverified. P4 browser/Chromium acceptance is not part of this package.

All 11 failures are classified; no Test failure remains unclassified.

## Correction package

1. **DOM commit / stale-selector synchronization — 5 failures.**
   Complaint stale-decision, Owner Overview navigation, Owner global-History navigation, Owner dual-cursor pagination, and automatic translation all inspect old DOM after newer router/loader state. Production source already has the intended stale-decision disable, destination routes, cursor preservation, and pending-generation presentation. Wait for destination-specific/current-render evidence; do not change correct product semantics to satisfy old DOM.

2. **Synthetic actor-switch header barrier — 1 failure.**
   The measure helper mutates Auth through direct local `window.fetch` and then treats `.auth-user` as the commit barrier. That path does not update HeaderAuthProvider itself, and an unchanged root match can retain the guest header while the authenticated destination loader is already valid. Stabilize the synthetic switch against actual session/current-route state or explicitly revalidate the route tree as appropriate. Do not change the real UI auth flows.

3. **Automatic topic read acknowledgement / revalidation interaction — 3 failures.**
   - `TopicView` submits `markTopicRead` without an explicit action. A navigation race retargets the fetcher POST to `/en/popular`; CI records React Router 405 twice.
   - Successful background fetcher submission revalidates active loaders. During that revalidation, VisibilityHideForm rejects submit because `revalidator.state !== "idle"` while its visible submit button remains enabled, so the click can be silently discarded.
   - The post-edit scenario receives the canonical 302 but the delivered topic snapshot remains on the previous body during the same background interaction. Existing MarkdownEditor unit coverage proves Advanced `fireEvent.change` is synchronously present in FormData, so this is not dismissed as a stale hidden-body test helper.
   Correct the real read-state route/revalidation boundary and keep Hide/Edit coherent under concurrent read acknowledgement. Preserve canonical authorization/writer/loader flow and the existing Hide/Edit assertions; do not add a second handler.

4. **Cross-realm typed-array equality — 1 failure.**
   Published attachment bytes are present and visually identical; `presentationAsset` returns a copied `Uint8Array`. Compare exact byte contents/decoded payload instead of typed-array prototype identity across jsdom/host realms.

5. **Canonical Pages locale-home expectation — 1 failure.**
   The first Breadcrumbs link is Home and `forumIndexPath("he")` is exactly `/he`. The test selects that link but requires `/^\/he\//`. Assert canonical `/he`, or deliberately select a nested breadcrumb if nested path is the intended proof.

## Additional conclusions

- The earlier suspicion that the Paste-as-code change altered the ordinary Code block is disproved: Code block uses separate `insertFencedCodeBlock()`.
- P2 visibility storage itself is present and mutates the shared state; the current Hide symptom is an interaction/revalidation issue.
- Non-fatal Test stderr adds no separate current-P3 defect: the two default ErrorBoundary messages are the same 405 race; repeated HydrateFallback messages are existing harness noise; the generic Node `url.parse()` warning is unrelated to this P3 correction.
- P4/P5/Stage 6 are not started.

## Lena assignment

Correct the complete package above on #412 as one bounded pass. Source-check the full corrective diff and affected blast radius. Return one new stable exact #412 head to Mira. Do not run PR CI and do not start P4.
