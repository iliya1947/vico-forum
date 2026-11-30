# Лена — UI progress preview

## Current assignment — P2-B12 architecture correction

- Correct #385 exact `46951fd55abae06b229b79b5b4f64f34ad5ac89d`; accepted parent remains B11 `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- Coordinator source review confirmed 4/4 complaint contexts and 22/22 current contract methods, but B12 is **not PASS** and CI was not started.
- Main defect: preview currently recreates prohibited backend semantics in `complaints-state.ts`: receipt/replay fingerprinting, DB-like CAS/version behavior, submission rate-budget logic, mutation receipt/event machinery and notification fanout. PLAN §§4/11/17 require representative typed outcomes/minimal transient continuity instead of a second backend.
- `complaint-capabilities.test.ts` also over-tests copied backend semantics (replay/conflict/successor/quota/fanout) and must be reduced to representative cross-boundary proof through real production routes/resources.
- Preserve the useful parts: production `ComplaintsService`/typed contexts, 22-method inventory, shared Forum/evidence facts, fixture projections, reset isolation and only transient state needed for actual route navigation/revalidation/result.
- Error/conflict/rate-limit states needed for UI review should be bounded fixture/scenario/typed outcomes, not an in-memory clone of DB transaction policy.
- Keep correction inside B12; no B13/P3/schema/SQL/provider work and no production-contract weakening. If satisfying the existing PLAN genuinely requires a plan change, STOP and escalate to Mira/Лёва.
- Source self-check only; **do not run CI**. Hand off the new exact #385 head to Mira.

Full correction criteria are in `WORKFLOW.md`.
