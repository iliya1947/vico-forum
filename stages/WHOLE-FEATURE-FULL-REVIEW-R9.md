# R9 — Auth/session/account/settings end-to-end chains

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R9 COMPLETE / HOLD — one consolidated current-task finding: R9-F01.**

This block was checked fresh from current `main`, exact #373 source, current Auth/Settings product/runtime contracts and exact pinned Better Auth 1.7.7 source. Previous B/R review records were not used as evidence.

No implementation correction was made. Coordinator CI/Chromium was **not executed**; existing tests/harnesses were inspected as source only.

## R9-F01 — shipped preview has an incomplete Auth/Settings negative-state fault profile

### Classification

**Current-task defect in #373.**

This is not a request to reproduce production PostgreSQL, Better Auth database rate-limit storage, real mail/provider failure, real Google OAuth, anti-bot infrastructure or deployed Stage-6 behavior.

The current preview task explicitly requires browser-usable real product UI/routes/handlers with internal test infrastructure and current pending/error/success states. PLAN P3 requires current route/action result/error coverage with infrastructure-selected success/pending/error outcomes. Therefore a bounded typed local outcome is sufficient; external production infrastructure remains future Stage 6.

### Problem

The exact shipped preview controller has no Auth/Settings scenario/profile that can produce several **already-existing, user-visible current product failure states**.

`P3_SCENARIOS` currently covers Google provider result, mail transport result, attachments, publication, complaints, registry/localization/generation faults, but it has no:
- Auth/session storage-unavailable profile;
- Settings storage/authorization-unavailable profile;
- general auth lifecycle budget/rate-limited profile;
- aged/not-fresh current-session profile.

At P2 level, no Auth/Settings adapter throws or selects:
- `AuthSessionUnavailableError`;
- `RegistrationSettingsUnavailableError`;
- `UserPrivacyUnavailableError`;
- `AccountSecurityError("unavailable")`;
- `AuthorizationUnavailableError`;
- lifecycle-budget 429 for email verification, credential lifecycle or own account lifecycle.

The one intentional exception is current password-change throttling: #373 already has a local three-attempt/ten-second bucket shared by direct `/change-password` and Settings password change, and P3 exercises the real UI until it returns 429. That existing path is correct and is not part of the missing-rate finding.

The P2 account-security capability can represent an aged session and `sessionAccess: "not-fresh"`, but the shipped P3/controller always creates the ordinary current baseline and offers no scenario that ages the current session. Thus this current Account & security state is available only to constructed source tests, not to the browser preview the feature is intended to expose.

### Current affected user-visible classes

#### 1. Auth/session and registration storage failure

Current production has a classified auth-session storage failure that produces a safe no-store 503 before application routing.

Current signup registration-policy reads fail closed on classified storage unavailability. The sign-up UI has explicit fail-closed presentation, while direct creation remains server-gated.

No exact #373 Auth/session/registration scenario can produce this class.

#### 2. Auth lifecycle rate-limit / unavailable outcomes

Current product clients and views have explicit current outcomes for lifecycle 429 and/or unavailable results:

- email signup;
- resend verification;
- terminal email verification;
- forgot-password request;
- password reset;
- password-creation request/create;
- email-change request/confirmation;
- Google unlink.

Production uses the implemented lifecycle-budget/error adapters for these operations. #373 implements the valid/invalid/replay/expiry and mail-delivery semantics, but does not provide a bounded typed lifecycle budget/unavailable fault for these operations.

Therefore the real controls cannot be reviewed in shipped preview under their current rate-limited/unavailable result even though the UI code contains those states.

Password-change rate limiting is already present and excluded from this gap.

#### 3. Settings controlled 503 states

Current Settings routes contain explicit classified 503 behavior for:

- Forum & roles registration settings;
- Privacy read/save;
- Account & security loader/actions;
- Administrator preferences authorization read.

No shipped preview profile produces those capability failures.

User-preference locale unavailability is **not** counted as another defect here: #373 already has the `registry-unavailable` scenario, which exercises the same current Settings locale unavailable presentation through a legitimate production boundary.

#### 4. Not-fresh Account & security state

Current production Account & security exposes `sessionAccess: "not-fresh"`, hides session controls and instructs the user to reauthenticate. Both single and all-other session revocation are server-side freshness gated.

#373's P2 capability implements this correctly when an artificially aged baseline is supplied, and its source tests exercise the route/capability behavior. But the actual P3/controller has no not-fresh scenario, so this distinct current product state is not reviewable in the shipped browser preview.

### Why this is one finding

The instances above have the same root cause: the Auth/Settings family lacks a complete operation/capability-level negative-state profile in the browser composition.

They are therefore recorded as **one consolidated finding**, not as one defect per route/button.

A correction should preserve the existing real route/client/application flow and add only bounded typed scenario/fault inputs at the infrastructure layer. It must not inject actionData from the controller or implement a second Auth/Settings backend.

### Required correction evidence later

A corrected head must show, through the real product routes/clients/UI and typed preview infrastructure:

1. a bounded Auth/Settings storage-unavailable outcome that reaches the applicable current 503/fail-closed presentation without external DB/provider calls;
2. a bounded lifecycle-budget/rate-limited outcome for the affected non-password-change lifecycle operations, preserving current 429/result semantics;
3. a browser-selectable aged/not-fresh session state that renders the existing Account & security not-fresh UI and keeps session-revocation admission fail-closed;
4. current password-change's existing shared local rate-limit path remains intact rather than being replaced by controller-injected success/error;
5. existing registry/localization unavailable behavior remains distinct and unchanged;
6. faults are selected by infrastructure operation/capability, not by button text or route-specific fake actionData;
7. no Stage-6 provider/database/anti-bot implementation is introduced.

## 1. Public sign-up / sign-in / sign-out

Fresh source review confirmed:

- real `CredentialView` controls are used;
- email signup uses canonical `/api/auth/sign-up/email`;
- signup creates an unverified transient account and no session;
- registration flags are read from the same controller-owned Settings state used by the Owner Settings route;
- closed email registration fails server-side, not only by hiding UI;
- existing email sign-in remains usable when registration is closed;
- sign-in rejects unverified, invalid and inactive accounts;
- successful sign-in establishes a fresh controller-local session;
- sign-out uses the real Better Auth browser client/local Auth handler and returns the flow to Guest.

P3 source exercises registration → refused unverified sign-in → resend → verification → explicit sign-in → sign-out.

No additional current-task defect was confirmed in these normal/invalid/closed flows.

The production narrow stale-cookie exception allowing an already-deactivated account to perform its own signed sign-out was reviewed. The preview's `inactive` actor starts as Guest and does not model durable cross-controller stale cookies. That production race/storage behavior is not required as a separate browser-state implementation for this task and is **not** a finding.

## 2. Email verification and resend

Fresh review confirmed:

- all verification operations use the canonical real client endpoints;
- opening a verification link performs read-only inspect, not terminal mutation;
- query token is captured and removed from browser-visible location;
- explicit confirmation is POST;
- resend remains neutral for eligible/ineligible recipients;
- new issuance supersedes the old proof;
- stale/replayed/invalid proof is rejected;
- P2 proof has an actual expiry check;
- successful verification consumes the proof and does not sign the user in automatically;
- mail failure does not roll back already-issued proof, matching the current product contract.

The missing representative lifecycle 429/503 outcome is included only in R9-F01.

## 3. Forgot/reset password

Fresh review confirmed:

- forgot-password uses the canonical request endpoint and neutral acknowledgement;
- only active, verified credential accounts are eligible internally;
- reset proof is purpose/subject/generation/expiry bound;
- new issuance supersedes the preceding proof;
- stale/replayed/invalid/expired proofs fail;
- reset changes only the target credential;
- all target sessions are revoked;
- reset does not create an authenticated guest session;
- old password stops working and replacement password signs in through the ordinary path;
- proof bearer is captured from the fragment and removed from the address.

The missing representative lifecycle 429/503 outcome is included in R9-F01.

## 4. Own password creation/change

### Password creation

The current Google-only Owner fixture exercises the real password-creation controls.

Fresh review confirmed:
- request requires current authenticated active account;
- password creation is available only to verified Google-only account without a password;
- request/terminal proof is subject/session/purpose/expiry bound;
- successful creation keeps Google linked;
- initiating session remains;
- other own sessions are retired;
- replay is rejected.

The missing representative lifecycle 429/503 outcome is included in R9-F01.

### Existing password change

Fresh review confirmed:
- the real Settings form checks current actor/session expectation;
- current password is checked;
- password validation is retained;
- wrong password does not mutate credential;
- canonical direct endpoint and Settings share the same controller-local attempt bucket;
- fourth attempt in the current local window returns 429 and preserves sanitized retry headers;
- successful change preserves the current session and, with `revokeOtherSessions: false`, does not implicitly revoke other sessions;
- P3 source exercises the actual rate-limited form state.

#### Exact Better Auth 1.7.7 freshness check

The pinned upstream tag `v1.7.7` resolves to commit:
`db02f233918ad1233bf0753e437e1c0da353273d`.

At that exact source:
- `/change-password` uses `sensitiveSessionMiddleware`;
- `list-sessions` uses `freshSessionMiddleware`;
- `freshSessionMiddleware` rejects an aged session with `SESSION_NOT_FRESH`.

Therefore P2 password change not calling its separate `verifyLiveSession()` is **not** a parity defect for pinned Better Auth 1.7.7. The investigated candidate was rejected.

## 5. Email change and Google link/unlink

Fresh review confirmed:

- Google linking uses the real `linkSocial` browser path plus the shared provider-navigation seam;
- current-user stale identity is checked;
- linking an existing account is distinct from new Google registration;
- closing new Google registration does not disable explicit linking;
- provider denied/new/existing simulated results remain controller-selected infrastructure outcomes;
- OAuth state is one-time and forged/stale/replayed state is rejected;
- email change requires current active verified account and fresh own session;
- old-address confirmation precedes new-address verification;
- old email remains authoritative until final commit;
- both proof phases are session-bound and expiry checked;
- final change preserves initiating session and retires other own sessions;
- Google identity and user ID remain stable across email change;
- Google unlink requires current fresh session and a remaining usable password method;
- unlink does not force logout.

All five current AuthMail purposes are present in the preview mail boundary:
1. `email-verification`;
2. `password-reset`;
3. `password-create`;
4. `email-change-confirmation`;
5. `email-change-verification`.

The controller exposes only opaque mail metadata; proof URLs remain inside the child preview inbox and are opened through the local real navigation path.

The missing representative lifecycle 429/503 outcome is included in R9-F01.

## 6. Own sessions / revocation

Fresh review confirmed:

- Account loader projects only own active sessions and safe device/timestamps/current marker;
- expired/future/foreign sessions are not usable revocation targets;
- revoke-one resolves an owned non-current session;
- current-session revocation is rejected;
- missing/repeated/foreign targets are rejected without granting foreign authority;
- revoke-all preserves current session and unrelated users;
- stale expected actor/session is rejected;
- direct typed calls cannot replace trusted current identity through headers;
- revoked state is controller-local and not written back into the immutable seed;
- later selecting a revoked session fails closed;
- ordinary sign-out remains usable after revoke-all.

P2 source tests also prove the not-fresh route/capability behavior with an aged constructed baseline. The shipped-controller reachability gap is R9-F01.

## 7. Registration flags

Fresh review confirmed:

- Owner Settings reads/writes the same registration state used by signup/provider admission;
- exact bound Owner is required;
- expected version and current actor are checked;
- unchanged update does not invent a version change;
- changed update increments version;
- both registration methods may be disabled simultaneously;
- disabling registration does not disable existing email or Google sign-in;
- disabling Google registration does not disable existing-user explicit Google link;
- Google new-account callback rechecks current policy instead of relying on redirect-start state.

Storage-unavailable reviewability is included in R9-F01.

## 8. Inactive account

Fresh review confirmed:

- selecting preview actor `inactive` yields no authenticated application session;
- protected Settings routes therefore fail privately as unauthenticated;
- P2 account/security capabilities independently reject deactivated account state;
- inactive public identity is projected through the existing neutral public-user machinery rather than changing ownership/content IDs;
- actor selection does not rewrite authorship or grant authority.

No separate R9 defect was confirmed.

## 9. Privacy

Fresh review confirmed:

- real Settings Privacy loader/action use the authenticated current user only;
- submitted `expectedUserId` is stale-account protection, not target selection;
- exact allowlisted form/origin/boolean validation remains in the route;
- OFF updates the same controller-owned preference used by presence/public reads and clears current presence;
- ON does not manufacture presence until normal heartbeat;
- repeated/off/on behavior remains connected to the real public online projection;
- Guest/inactive/stale/invalid/origin paths remain denied.

The absent storage-unavailable representative is included in R9-F01.

## 10. User preferences

Fresh review confirmed:

- Settings User requires authenticated session;
- Theme uses the shared production `vico-theme` mechanism;
- System removes explicit override; Light/Dark use the ordinary shared setting;
- locale save uses the current authenticated account, exact active registry tag and healthy registry;
- stale expected user and invalid/inactive locale fail;
- successful locale save re-enters the real locale route;
- Editor/code preferences reuse the current per-account browser keys and shared production preference adapter;
- local preferences remain account/device presentation state and do not grant authority.

The existing `registry-unavailable` scenario provides a real current unavailable locale result. No additional R9 finding is assigned to the equivalent writer-storage presentation.

## 11. Administrator preferences

Fresh review confirmed:

- authenticated actor and current Admin/Attention permissions are independently required;
- local preferences do not grant access;
- per-account/device keys are used;
- eligible destinations are intersected with current server-permitted entries;
- private object/search/filter data is not stored as workspace preference;
- presentation preferences do not mutate domain state or RBAC.

The absent authorization-unavailable 503 representative is included in R9-F01.

## 12. Mail delivery modes

Current preview mail profiles:
- disabled;
- accepted;
- rejected;
- unavailable;
- uncertain.

Fresh review confirmed these use the production request-local mail runtime and typed fake transport rather than a product-screen stub.

Only accepted, validated local mail enters the preview inbox observer. Rejected/unavailable/uncertain delivery does not expose proof material to the parent controller and does not falsify the product's neutral acknowledgement semantics.

No new mail-purpose or delivery defect was confirmed.

## 13. Invalid / replay / expiry / permission census

Fresh source census covered, where current product supports them:

- invalid field/media/origin/current-account/current-session values;
- invalid credentials;
- unverified sign-in;
- inactive account;
- closed registration;
- forged/stale/replayed Google state;
- stale/replayed verification proof;
- stale/replayed password reset/create proof;
- stale/replayed email-change phase proof;
- proof expiry checks for verification/credential/email lifecycle;
- current/foreign/missing/expired session revocation targets;
- wrong current password;
- last usable method protection on Google unlink;
- account/session stale identity conflicts;
- Owner-only registration-settings mutation;
- User/Admin Settings access/permission denial.

No second current-task implementation defect was confirmed in these classes.

## 14. Current-Stage / future-scope filter

The following are explicitly **not R9 defects**:

- real Google OAuth/provider networking;
- real Google credentials;
- real Resend/Brevo delivery/DNS;
- real anti-bot provider;
- production Better Auth rate-limit database;
- Neon/Hyperdrive production failure injection;
- deployed session/cookie acceptance;
- production Owner binding;
- durable cross-controller account state.

Those remain Stage 6/external acceptance.

R9-F01 requires only bounded, local, typed representative negative outcomes needed by the current GitHub+browser preview.

## 15. Same-class closure

| R9 class | Fresh result |
|---|---|
| sign-up | connected; R9-F01 only for missing rate/unavailable profile |
| email verification | connected; invalid/replay/expiry correct; R9-F01 for rate/unavailable profile |
| resend | connected; neutral semantics correct; R9-F01 for rate/unavailable profile |
| sign-in | connected |
| sign-out | connected |
| forgot/reset | connected; replay/expiry/old-password semantics correct; R9-F01 for rate/unavailable profile |
| password create | connected; proof/session rules correct; R9-F01 for rate/unavailable profile |
| password change | connected; current 429 path already present |
| email change | connected; two phases/session/expiry correct; R9-F01 for rate/unavailable profile |
| Google sign-in | connected: existing/new/denied |
| Google link | connected |
| Google unlink | connected; remaining-method/fresh checks present; R9-F01 for rate/unavailable profile |
| own sessions | connected; positive/invalid/foreign/stale behavior correct |
| not-fresh sessions | P2 correct; shipped P3/controller state missing → R9-F01 |
| registration flags | connected; storage-unavailable profile missing → R9-F01 |
| inactive account | connected/fail-closed |
| privacy | connected; storage-unavailable profile missing → R9-F01 |
| user preferences | connected; existing registry-unavailable representative present |
| administrator preferences | connected; authz-unavailable profile missing → R9-F01 |
| all current AuthMailPurpose values | 5/5 present |
| new current-task findings | **1 consolidated finding: R9-F01** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 16. Closure

R9 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **HOLD on R9-F01**.

Current fresh-review finding set:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- **R9-F01**.

No correction handoff is authorized before R18.

**STOP before R10.**
