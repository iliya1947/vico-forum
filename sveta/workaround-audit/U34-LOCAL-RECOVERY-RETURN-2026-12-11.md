# U34 — return destination in guest recovery navigation

Exact pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`; Chromium 158.0.8127.0, actual route loader/components and AuthControls through local memory router. Synthetic guest only. Four cases: EN/LTR and HE/RTL × Forgot password and Resend verification.

For an ordinary intended same-locale topic, the rendered **header** Sign in link hands off the recovery page as return destination. The **in-page** Continue to sign in link instead preserves the intended topic. Header Sign up likewise points back to recovery. Observed actual href/decoded query, not a completed sign-in.

Example synthetic EN Forgot: header `returnTo=/en/forgot-password`; in-page `returnTo=/en/topics/u34-synthetic-topic`. Resend uses its own path in the header; Hebrew behaves analogously with correctly localized labels. Source `auth-controls.tsx:101-104,132-140`, `credential-path.ts:3-20`, `forgot-password.tsx:10-13,47`, `resend-verification.tsx:10-14,52`.

Three local intercepted GET per case. Zero external requests, login attempts, credentials, POSTs, real accounts, app code changes or errors. Native real Router framework/auth and destination after genuine sign-in remain OPEN. Evidence SHA-256 `bbf5c13ce96874380d7112c5a3abbb26fe44ecd42484b08a945f683dfa937a8a`.
