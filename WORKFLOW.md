# WORKFLOW.md — R4 corrected-head review HOLD / Lena correction READY

Implementation #373 open/draft, reviewed exact:
**`7ec3c5d212bc3e0686915bd819a9bc117d056bbf`**

Mira completed the full corrected-head source/blast review.

Result: **HOLD**.

Source closure confirmed:
- R4-F01 password-reset path;
- R4-F02 virtual relative HTTP;
- R4-F03 Router-generated HTTP status handling;
- R4-F04 draft Blob URL lifetime.

One remaining confirmed current-task defect was found in the same Auth/Settings mail blast radius:
- **R4-C01** — accepted synthetic mail is browser-accessible only for password reset; registration verification/resend, Google-only password creation and both own email-change confirmation phases still require internal test-runtime proof access.

Canonical review:
- `stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION-COORDINATOR.md`

Canonical correction assignment:
- `stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION-R2-TASK.md`

## Next step

**Lena — READY** for one unified R4-C01 correction on #373 from exact `7ec3c5d212bc3e0686915bd819a9bc117d056bbf`.

After Lena's full author handoff, Mira repeats the complete corrected-head source/blast review. Coordinator CI/acceptance remains blocked until that review has zero open current-task findings.

Mark STOP. Leva STOP. Ada STOP. No merge, deploy or P6. Service #369 never merges.
