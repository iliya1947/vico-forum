# Лена — UI progress preview

## P3 — third consolidated correction / active

Reviewed #412 exact `62f5d866705f9e315eb4a0ac2f48e9579a555907`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.

Mira completed independent source/blast-radius review and coordinator CI `46890452664`. Lint, Typecheck, P0/P1 browser-import proofs and the complete database job are SUCCESS. Test has **6 failures / 3827 passes**, all in `forum-interactions.test.tsx`; Build and UI-preview Build were skipped behind Test.

Mira did not stop at the six red assertions. The complete interaction test was scanned for the same proven router/controller-state → React-DOM commit race, yielding four additional current-P3 latent findings. The full package is `stages/P3-THIRD-CORRECTION.md`, explicitly enumerated as **P3-F12…P3-F21**.

Correct **all ten findings in one bounded pass**. Do not return after the first failure, first shared cause, or first green local scenario.

Important boundaries:
- test/harness corrections must wait for actual current rendered evidence, not arbitrary sleeps and not weakened assertions;
- P3-F17 is a real automatic-generation convergence issue: preserve P3-F07 canonical `markTopicRead` target/actor fencing and its no-loader-revalidation behavior; automatic generation must own its own refresh/convergence;
- preserve original routes/actions/authorization/CAS/shared P2 controller and do not start P4.

After implementation, source-check the complete corrective diff **and the whole remaining `forum-interactions.test.tsx` against the established state→DOM rule**, then return one stable exact #412 head to Mira.

**Do not run CI. Do not start P4/P5.**
