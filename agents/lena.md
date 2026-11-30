# Лена — UI progress preview

## P2-B12 notification integration correction / ACTIVE

- Target #385 exact `62dd2c65569429e9ef08405ab6a142d315c80526`; accepted B11 parent unchanged.
- Prior Typecheck correction is accepted: Typecheck SUCCESS in coordinator CI `46527601083`.
- CI result: `database` SUCCESS. `checks` reached the full test suite and finished with one failing test only: `app/ui-preview/p2/complaint-capabilities.test.ts` lifecycle at line 156, `notification redirect missing`. 3620 tests passed; later Build/UI-preview build were skipped.
- Confirmed root cause: B12 transient Case/report + representative notification are current controller facts, but `createP2ForumWriter.notification()` validates complaint notification participation only through immutable `baseline.domains.complaintCases` / `complaintReports`. Thus real `notifications.action` cannot open a decision notification for a Case created during this controller. The same path affects transient Appeal-result notifications.
- Required result: restore the real Notifications open/read redirect for current transient complaint participants while preserving recipient ownership, baseline behavior, and the PLAN boundary. Do not bypass participant validation, hard-code a redirect, or recreate backend persistence/fanout semantics.
- Recheck the complete B11→B12 diff and the shared Forum↔Complaints notification seam after the correction. Source self-check only; do **not** run PR CI. Mira owns the next full checkpoint.
- B13/P3 remain blocked.
