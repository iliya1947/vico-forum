# U17b — Resend exposes an ordinary native form with no action

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4, genuine resend loader/SSR and local in-process React Router, Chromium 158. Synthetic email-only input; no actual auth service, user/proof, mail or external network.

- JavaScript disabled: GET 200, visible/enabled field and submit. One normal click sent a native POST to the same page. React Router returned document 405 because the route has no action. The local boundary displayed 405, no pending/acknowledgement, zero auth API calls. Exact deployed error shell untested.
- Hydrated control: no document POST, one client request to mock ordinary resend endpoint. Neutral status response showed “Check your email” and conditional copy, no delivery assertion. No server-side authorizing action or mail was attempted.
- Source resend-verification.tsx:17–34,39–52; digest abbfdb1ea894006a8903eca2895d9e43320f3e02dc667bcda874065a96ca1af9. Distinct from hung verify-email landing (U17b-VERIFY-NOJS-LOCAL.md). Controller is functional only after hydration, but early form mistakenly offers no-JS submission.
