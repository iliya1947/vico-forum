# U17a — ordinary credential page presentation

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4. Real sign-in/sign-up loaders and credential SSR→hydrate in local Chromium 158. Six states, separate no-JS and JS documents (12 total). Synthetic feature availability/input and one ordinary mocked signup response. No users or sessions created, no real auth/cookie, Google/mail or external traffic, CI or deployment.

- Registration both methods open → five enabled controls after hydration; email only → four; Google only → one; both closed → none, with correct method-specific explanation. Typed settings unavailable → no enabled method and honest temporary-unavailable copy, not closed. Existing sign-in stays independent with four eligible controls.
- Eligible controls disabled in prerender and when JS remains disabled; no-JS explanation present. Post-hydration unlock supported controls only. All expected documents 200/no-store.
- One normal signup UI submission to local adapter with expected neutral response {status:true,token:null}: pending disabled controls; then conditional verification pending, return-path-preserving Resend/Sign in, no session, sign-in, or mail delivery claimed.

Digest f359ffcb5e625777fadb65022f97324dffaedd445a3c8903b7298c461b05fbe1. This is interface acceptance only, not execution of the authentication/token/email backend or whole-family PASS.
