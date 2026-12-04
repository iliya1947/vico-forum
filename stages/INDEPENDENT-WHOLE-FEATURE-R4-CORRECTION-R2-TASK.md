# R4 corrected-head unified correction — R4-C01

Implementation PR #373 correction base:

`7ec3c5d212bc3e0686915bd819a9bc117d056bbf`

Coordinator review:
`stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION-COORDINATOR.md`.

## Required result

Close the remaining current-task browser-access gap for **all existing accepted synthetic auth/account mail flows**, as one correction package.

The shipped preview must allow the current user flows to proceed through browser-accessible actions instead of requiring direct access to internal test-runtime proof helpers.

## Current flows that must be usable

Using the real shared UI/routes/handlers, the browser preview must be able to complete:

- registration / resend → email verification;
- forgot password → password reset;
- Google-only own account → password creation;
- own email change → both confirmation phases.

The already corrected password-reset path must remain working.

## Required behavior

- Accepted synthetic mail provides the browser-accessible transition needed by each current flow.
- Browser acceptance must not need `verificationProofFor`, `credentialProofFor`, `emailChangeProofFor`, or another direct internal-proof shortcut.
- Non-accepted mail outcomes remain neutral and do not expose a usable synthetic link.
- Proof/token data is not exposed through product response DTOs and is not retained in controller Forum path / Share state after the real product page captures and scrubs it.
- The same live fixture/session/account state continues across each multi-step flow where the product requires it.
- No real provider, external delivery, production credential, second product implementation or future auth feature is added.

Choose the smallest technically correct shared preview/test-infrastructure solution. Do not add separate product-specific implementations unless the existing product contract itself requires distinct browser destinations.

If the accepted PLAN must materially change, stop before that architectural change and return the conflict/evidence to Mira.

## Handoff

Return one stable corrected #373 exact head with:
- all four current accepted mail-linked flows browser-accessible;
- targeted regression evidence for the shared mail transition and each flow;
- applicable author self-check across the direct blast radius;
- no unrelated changes.

Do not launch coordinator CI/acceptance labels. After author handoff, Mira repeats the complete corrected-head source/blast review before any fresh coordinator gates.
