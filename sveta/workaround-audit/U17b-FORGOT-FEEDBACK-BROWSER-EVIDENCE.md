# U17b — Forgot password failure and pending feedback

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Actual Forgot SSR/hydration and credentialRequest in off-network Chromium 158. Normal fictional email input and mocked local response; no real account/auth request, mail or proof mechanics, CI or deployment.

- API 503 and network failure both produce “Authentication failed. Please try again.” on a screen that requests a recovery email, even though the client classifies failure as unavailable. HTTP 429 instead shows its correct rate-limit message.
- For all three ordinary cases, after a single deliberate retry the new request is pending and fields/submit disable, but the prior error remains displayed until the held response resolves. Mock neutral status removes prior alert and displays conditional eligibility wording, no mail delivery claim.
- JS disabled: input/button disabled, no JS explanation inside form, sign-in navigation remains and no requests sent.

Source forgot-password.tsx:24–32,40–46; credential-recovery-client.ts:17–24. Digest 0b4016cbf2602b661240590fe569e072e6c830e38303c4f28544a7727379aedf. No actual write, account or delivery test; classify feedback only.
