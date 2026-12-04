# R4-C01 — unified author correction candidate

Implementation #373 exact `9206ffe586479c1149f4409e4222490507a78136`, parent `7ec3c5d212bc3e0686915bd819a9bc117d056bbf`. HOLD pending verification.

## Source correction

- Reused the existing accepted-only local request-mail observer. All five current AuthMailPurpose values now share one per-runtime inbox, with latest mail per recipient/purpose. Message IDs are independently random rather than issuance IDs (which correlate with fixture proof tokens); summaries contain only ID, recipient, purpose. Parent opens an opaque ID through existing origin/source-checked messages; iframe navigates the original validated action URL in the same router/session. Controller reset/dispose clears the inbox. No new provider, token endpoint, duplicated handler, or product DTO.
- The mail labels cover verification/resend, recovery, password creation, old-address confirmation and new-address verification. No filtering of accepted purposes except the exhaustive current purpose map. Non-accepted outcomes remain excluded by the unchanged observer; no change to neutral responses. Latest same-purpose/recipient replaces previous message; other purposes remain distinct and old/consumed links are still rejected by the real handlers.
- Controller path sync suppresses credential landing URLs containing query or fragment proof, including history POP, rather than only one remembered password-reset path. The original pages own capture/scrub and validation; after scrub the Pages adapter notifies controller with canonical path.
- VerifyEmailPage originally rendered native anchors to resend/sign-in. In preview those reload the iframe and discard the registered temporary account. Replaced only these two anchors with ordinary shared React Router Links to the identical cleaned absolute paths; no loader/API or return contract change. A verification attempt is keyed by actual router location key so a newly issued verification mail opened on the same route gets a fresh capture/inspection. Scrub/revalidation preserve the key. Password creation and email-change views already subscribe to same-path hash changes; existing mechanisms unchanged.

## Targeted regressions

- New inbox unit tests use the canonical mail URL builder and all five actual purpose values, checking exact URLs, independent summary IDs, recipient/purpose separation, replacement, foreign origin rejection, disposal, and query/fragment suppression vs ordinary navigation.
- Existing real credential lifecycle accepted/nonaccepted tests updated for shared inbox summary. Existing verification presentation tests retained; new same-route new-mail navigation test asserts fresh inspection, scrub and explicit confirm.
- Existing canonical browser controller case extended (no extra acceptance case count): password recovery retained; signup → first mail → real verification page resend link → resend → replacement mail → explicit confirm → real sign-in link and successful login; existing Google-only Owner → password creation → old/new email phases and updated displayed email while signed in. Checks clean controller/share/iframe paths after capture; final reset clears inbox. No direct internal proof helper in added browser flow.
- Source-inspected actual canonical action URL builder, accepted observer, registration/resend issuer, credential lifecycle, account lifecycle, reset/verification/account consumers, real route navigation and Pages hash/replace seam, existing fixture identity and selectors. PLAN/PROJECT/PROJECT_STATE unchanged. Full recursive Git tree: 7 modified + 1 added file, 1406 original entries unchanged, no removals. Ref verified. Main log-only `92aa83fb61bf6714d837458850f88ac6aa0b4783`.

## Verification limits

Local project execution unavailable as established in preceding correction; no CI/acceptance launched or inspected by Lena. Typecheck/lint/unit/browser execution on this exact head is unverified. Source corrections and regression code are supplied together, not claimed runtime closure. Mira must complete outstanding applicable verification and complete corrected-head source/blast review before fresh gates. Lena STOP.
