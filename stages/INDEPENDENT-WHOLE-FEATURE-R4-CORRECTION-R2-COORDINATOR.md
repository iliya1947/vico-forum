# R4-C01 correction — coordinator corrected-head source/blast review

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Correction parent:
`7ec3c5d212bc3e0686915bd819a9bc117d056bbf`

Current main during review:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`.

Main advanced only in `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; no product/runtime/PLAN source relevant to #373 changed.

## Result

**CORRECTED-HEAD SOURCE / BLAST-RADIUS PASS.**

Confirmed open current-task source findings: **0**.

This is not full-cycle PASS: exact-head typecheck/lint/unit/browser execution remains unverified locally, and the current AGENTS.md requires independent whole-feature review before coordinator CI/acceptance.

## Review blocks

### A. Exact-head correction and inherited findings

Compared `9206ffe5` directly to reviewed parent `7ec3c5d2`: one commit, 8 files (7 modified + 1 added), limited to the accepted synthetic-mail bridge, verification landing behavior, tests and browser acceptance.

R4-F02 relative application HTTP, R4-F03 Router HTTP result normalization and R4-F04 draft Blob lifetime files/grounds are unchanged by this commit. Their previous source closures remain applicable.

R4-F01 password-reset is rechecked because the shared inbox/controller/runtime changed. The password-reset path remains browser-accessible through the same generic mail bridge and real reset page.

### B. Complete current mail-purpose census

Checked the authoritative current `AuthMailPurpose` set and all five existing purposes:

- `email-verification`;
- `password-reset`;
- `password-create`;
- `email-change-confirmation`;
- `email-change-verification`.

The shared preview inbox is exhaustive through a typed `Record<AuthMailPurpose, ...>`. Accepted messages are observed only after the existing validated local mail runtime returns `accepted`; other outcomes do not publish a controller message.

The inbox keeps latest mail per recipient/purpose, uses an independently generated opaque message ID, exposes no action URL/proof/issuance ID to the controller, rejects foreign-origin action URLs, and is cleared on runtime disposal/reset.

### C. Issuers and real landing consumers

Traced each current purpose from its issuer to the real shared consumer:

- registration/resend → `VerifyEmailPage`;
- forgot password → `ResetPasswordPage`;
- Google-only password creation → `CredentialCreationView` in Settings;
- old-address email-change confirmation → `AccountLifecycleView`;
- new-address email-change verification → `AccountLifecycleView`.

All use the same live P2/P3 runtime and original auth/account handlers. No product response DTO exposes a proof.

The generalized controller suppression prevents canonical proof-bearing credential locations from entering controller/share state until the real product consumer captures and scrubs the token. Existing reset/settings hash listeners remain shared; email verification now remounts its attempt on a new router location key so a replacement verification mail on the same route is inspected independently.

### D. Verify-email navigation blast radius

The correction changes the two post-verification/resend native anchors to ordinary React Router `Link` components.

Pinned React Router 8.3.1 source was checked: `Link` renders an anchor whose href is produced through `navigator.createHref`, while a normal click navigates the original virtual `to`. Under the existing Pages adapter this gives a Pages-safe copy/new-tab href and preserves the live virtual runtime on ordinary click; under production's default router it renders the same application destination.

This uses the existing generic `router.createHref` boundary and adds no feature URL table or duplicate route/action implementation. No contrary production contract for document reload was found.

### E. Regression/harness coverage review

Reviewed the added/changed tests rather than accepting them as proof by themselves.

Coverage now includes:

- all five canonical current mail purposes through the shared inbox contract;
- replacement and recipient/purpose separation;
- accepted vs non-accepted observer behavior retained by the generic request-mail wrapper;
- foreign-origin refusal and inbox clear;
- verification replacement on the same mounted route;
- canonical browser password reset;
- browser registration → resend → replacement verification → explicit confirm → sign-in;
- browser Google-only password creation;
- both browser email-change phases;
- clean controller/share/iframe paths after real product proof capture;
- controller reset clearing the inbox.

The added browser flows do not use `verificationProofFor`, `credentialProofFor`, `emailChangeProofFor` or another internal proof shortcut.

No existing assertion was removed to manufacture the positive result.

## Execution availability

Coordinator environment was rechecked during this review:

`git ls-remote https://github.com/iliya1947/vico-forum.git ...` fails with DNS resolution for `github.com`.

Therefore an exact checkout and local project typecheck/lint/unit/Chromium run are not available here. Lena also reported no local execution on this exact head.

Per current AGENTS.md these remain unverified runtime checks; they do not invalidate the completed source review, but they cannot be called PASS.

## Next gate

Current full-cycle order from AGENTS.md:

author self-check → Mira whole-feature/source review → **independent whole-feature review on the same stable exact head** → applicable coordinator CI/acceptance → owner merge.

No CI/acceptance is launched at this step.
