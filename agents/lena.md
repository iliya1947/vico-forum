# Лена — UI progress preview

## P3 — residual Typecheck correction / active

Draft #412 exact reviewed head `ac073ad847cb7c772d10e9854516871dd88f7dc7`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.

Mira completed corrected-head source review and coordinator CI `46791363075`. Lint and the entire database job are SUCCESS. Typecheck now has **exactly one** diagnostic: `app/ui-preview/p3/forum-interactions.test.tsx:2182 TS2769`.

The remaining defect is the strict-i18n helper boundary: it unions `translationPending`, `translationRetryAfter` and `translationUnavailable` while calling `t(key, options ?? {})`. Only `translationRetryAfter` requires interpolation `{ seconds }`; the other two do not. Preserve the existing three assertions and strict catalog typing, but make the helper/calls respect that key-dependent options contract.

Do not use `any`, unchecked casts, TypeScript suppression, fuzzy translation keys, or expand into P4. Source-check the complete corrective diff and hand the new stable exact #412 head to Mira. **Do not run CI.**

Downstream P0/P1 proofs, Test and builds are still unverified because the CI stops at Typecheck. Mira will re-review and rerun the full CI after handoff; any later failures will be diagnosed as a complete available layer before another correction package.
