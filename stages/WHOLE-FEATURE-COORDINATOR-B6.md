# Whole-feature coordinator review — B6 Auth, session and Account/Settings chains

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main during B6:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B6 SOURCE PASS.**

Confirmed new current-task findings in B6: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin URL matching the real wildcard forum 404 route bypasses the Pages address boundary.

Fresh current-head CI/browser execution was not launched.

## 1. Product routes and clients remain authoritative

The preview imports and runs the current product auth/settings surfaces:
- `api/auth/*`;
- sign-in/sign-up;
- verify/resend;
- forgot/reset password;
- Settings account/user/privacy/forum/administrator.

The UI uses the shared Better Auth client wrapper, credential clients, route loaders/actions, Settings forms and shared auth controls. The preview does not implement duplicate credential screens or controller-side auth actions.

## 2. Email signup / verification / sign-in

Current synthetic AuthRuntime preserves the product lifecycle:
- signup validates method/origin/media/name/email/password/callback;
- duplicate account returns the same neutral acknowledgement;
- registration policy is read at creation time, not cached open;
- fresh signup creates an unverified transient account without a session;
- sign-in is rejected until verification;
- verification inspect is read-only;
- confirmation consumes the live proof without creating an ambient session;
- explicit email sign-in creates the session;
- sign-out revokes the current local session and preserves fresh-context Guest state.

Client-supplied actor/role/Owner fields do not select authority.

## 3. Verification resend and same-route mail attempts

The real verification page:
- keeps token out of loader data/rendered form;
- captures from the browser address;
- scrubs the token before inspection;
- requires explicit confirmation;
- rejects duplicate token parameters;
- keys a verification attempt by the React Router location key.

The current correction therefore supports opening a replacement verification mail while the same route is already mounted without reusing the previous completed attempt.

Resend uses the actual product resend route/client and replaces the prior same-recipient verification proof.

## 4. Password reset

Guest password reset preserves neutral account-existence behavior.

Known and absent accounts receive the same acknowledgement.

A valid password-reset proof:
- is created only for an active verified account with password method;
- is bounded to the account/recipient/purpose;
- expires;
- is single-use;
- is invalidated after commit.

The canonical reset page owns proof capture/scrub and the actual HTTP command. The preview controller never receives the token.

## 5. Password creation for Google-only account

Password-create is an authenticated/fresh-session operation.

The request must match the current user/session identity and the account must:
- be active and verified;
- have Google;
- not already have password.

The proof is session/account/purpose bound. Commit adds the transient password method, keeps the current session and revokes other sessions.

Settings rereads the linked-method state through the current AccountSecurity runtime.

## 6. Password change and session management

The actual Settings Account route owns form/method/origin/expected identity validation.

The typed security capability independently verifies:
- selected current session;
- matching user/session;
- active account;
- live/fresh session where required.

Password change:
- requires existing password method;
- validates current/new password;
- uses one controller-owned bounded attempt bucket;
- returns typed failure/rate-limit behavior;
- changes only the selected account.

Session UI/capability:
- lists only current user's live sessions;
- excludes expired/future/revoked/foreign sessions;
- never revokes current session through the “other session” command;
- supports one/all-other revocation;
- does not resurrect a revoked raw fixture session.

## 7. Google sign-in / registration

Google is represented only at the provider boundary.

The preview:
- never handles real Google codes/tokens;
- never calls Google;
- creates a one-shot local OAuth state;
- permits only local callback/error/new-user destinations;
- rejects forged/replayed/replaced state;
- rejects non-Google/idToken flows;
- reads the current Google registration policy at callback time.

The Guest “existing” scenario maps to the ordinary raw Google fixture, not Owner/Admin.

Owner/Admin Google identities appear only when deliberately selected by the trusted preview controller.

The “new-account” scenario creates one transient ordinary account after the callback; it receives no role/Owner claim.

Provider-denied does not mutate identity/session state.

## 8. Explicit Google link / unlink

Linking requires:
- a current authenticated local identity;
- exact expected user header from the actual product client;
- the same still-current session at callback;
- an account not already linked to Google.

Unlink:
- is account/session bound;
- requires the matching synthetic Google account ID;
- refuses removal when Google is the last usable method;
- succeeds only when a verified password method remains.

Link/unlink does not replace the current user/session with a provider-selected identity.

## 9. Two-phase email change

Email change uses the actual AccountLifecycle UI and Auth route.

Phase 1:
- current verified/fresh account requests a new safe email;
- old-address confirmation proof is issued.

After confirmation:
- phase 1 proof becomes invalid;
- a distinct new-address verification proof is issued.

Final confirmation:
- verifies the same account/session and unchanged old address;
- rejects an already-owned new email;
- commits the new email to the same identity;
- keeps current session;
- revokes other sessions;
- invalidates related verification/credential proofs.

The seed remains immutable; state is one preview-generation overlay.

## 10. All five mail purposes

The current mail contract contains exactly:
1. `email-verification`;
2. `password-reset`;
3. `password-create`;
4. `email-change-confirmation`;
5. `email-change-verification`.

The synthetic inbox label map is a typed `Record<AuthMailPurpose, string>`, so the current five purposes are all represented.

Actual P2 producers were checked:
- verification issuance → email-verification;
- credential lifecycle → password-reset/password-create;
- account lifecycle phase 1 → email-change-confirmation;
- account lifecycle phase 2 → email-change-verification.

They all pass through the same current request mail runtime.

## 11. Accepted vs non-accepted synthetic mail

The observer is downstream of the real local auth-mail runtime.

It is called only when `sendAuthMail()` returns `accepted`.

Current scenarios:
- accepted;
- rejected;
- unavailable;
- uncertain;
- disabled.

Only accepted mail enters the preview inbox. Other outcomes preserve the product's already-committed issuance semantics but expose no fake delivered-message button.

The current credential lifecycle test explicitly covers all five outcomes.

## 12. No browser proof-helper shortcut

A PR-wide census of preview proof helpers found:
- `verificationProofFor`;
- `credentialProofFor`;
- `emailChangeProofFor`;

only in the P2 runtime and tests/support tests.

The current P3 runtime/controller does not consume them.

The browser flow is instead:
real auth capability → validated accepted AuthMailInput → private inbox path → opaque controller message ID → iframe resolves ID → real router navigation → product page captures proof.

The parent receives only:
- opaque preview mail ID;
- recipient label;
- mail purpose.

It never receives the action URL, token or issuance operation ID.

## 13. Proof scrub and controller/share safety

Before product code scrubs a mail proof, `containsMailProof()` prevents P3 from publishing the proof-bearing path to the controller.

After `browserAddress.replace(cleanPath)`, the Pages adapter:
- replaces the physical hosted URL through the codec;
- updates its visible virtual address;
- explicitly calls `onAddressChange()`.

That causes P3 to publish the now-clean path.

The controller/share link therefore advances to the credential landing page without containing the token.

Same-path Router key changes do not reintroduce the scrubbed proof.

## 14. Mail replacement and lifetime

The inbox key is recipient + purpose.

A newer mail for the same recipient/purpose:
- replaces the old path/id;
- makes the old opaque id unusable.

Different purposes remain independent, including both email-change phases.

Reset/dispose clears the inbox and the parent mail summaries.

Foreign-origin action URLs are rejected before admission to the inbox.

## 15. User Settings — locale

Settings User uses:
- current authenticated session identity;
- same-Origin POST;
- exact expected user;
- current healthy locale registry;
- active locale membership;
- typed `userLocaleWriterContext`.

A saved locale projects into subsequent request/auth state without affecting another account.

A degraded registry cannot be saved as a durable preference.

## 16. User Settings — privacy

Settings Privacy:
- requires current session;
- checks same Origin and exact expected user;
- uses typed private capability;
- rejects stale/missing account state;
- persists only within the preview generation.

Turning online visibility off also clears that actor's presence through the shared settings/domain state.

## 17. Owner registration Settings

Settings Forum remains exact-bound-Owner only.

Registration flags use the current typed registration capability with:
- validated booleans;
- expected-version CAS;
- stale-version conflict;
- no-op behavior;
- version exhaustion handling.

The updated flags are the same state read by later email signup and Google callback admission in the same preview flow.

The inline authorization-management portion is reviewed in B9.

## 18. Administrator local preferences

Settings Administrator derives available destinations from fresh authorization capabilities.

Its browser-local presentation preferences remain account-bound and are disabled when the still-mounted header account differs from loader account.

Authorization/admin behavior itself remains B9 scope.

## 19. Negative/fail-closed coverage

Current source/tests cover the relevant B6 classes:
- foreign/malformed Origin;
- unsupported methods/media;
- malformed/unknown body fields;
- forged actor/role/Owner/session claims;
- inactive account;
- unverified email;
- duplicate/expired/replayed proofs;
- unsafe callback destinations;
- stale account/session expectations;
- wrong/current/foreign/expired session revocation;
- provider denied / forged OAuth state;
- registration-policy closure;
- mail rejected/unavailable/uncertain;
- account collision during email change;
- last-method unlink refusal.

Unknown Auth endpoints throw the explicit P2 not-configured error rather than generic success.

## 20. Execution evidence boundary

The independent R4 exact `806f5454...` executed full Vitest/typecheck/lint/build/Chromium/anti-drift.

The following B6 product/runtime surfaces are unchanged from that executed exact:
- credential sign-in/sign-up;
- forgot/reset/resend;
- Settings account/user/privacy/forum/administrator;
- credential/account lifecycle;
- Google adapter;
- AccountSecurity runtime;
- credential/auth clients and auth controls.

Current-head changes relevant to B6 are the later R4-C01 generalized mail correction:
- accepted-mail observer wiring;
- P3 private inbox/controller bridge;
- verification same-route fresh-attempt behavior;
- expanded browser acceptance source for all five mail flows.

Those new surfaces were source-reviewed here, including their unit tests, but their new Chromium scenario has **not** been executed on current `9206ffe586479c1149f4409e4222490507a78136`.

Therefore B6 is **SOURCE PASS**, not current-head runtime PASS.

## Next block

B7 — public forum, personal state, editor and Help/Solutions.
