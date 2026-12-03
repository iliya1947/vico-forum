# agents/Миры.md — личная рабочая память Миры

- Service PR #369; canonical PLAN.md; stacked P0→P5, then P6.
- P0–P3 coordinator PASS. Active: P4, Draft #418.
- Original reviewed P4 head: `b0e096b117d7b7d757893f90d42381b8b0607a3b`.
- Coordinator source/blast-radius review 3/3 PASS on that head; no P4 runtime/product findings.
- P4 browser acceptance run `46999534761` on exact `b0e096b…`: SUCCESS, 6/6 cases PASS, zero page errors/unexpected network, artifact preserved.
- **P4 HOLD:** shared `.github/workflows/ci.yml` `run:ci` pull_request-label path default-checks out the PR merge ref, conflicting with AGENTS exact-head gate. Do not launch `run:ci` through that path until corrected.
- Correction assigned to Лёва in `stages/P4-ACCEPTANCE.md`: normal `run:ci` must explicitly verify/checkout exact current PR head in both checks/database jobs, retain actual base ref and preserve existing workflow_dispatch behavior.
- After correction, treat #418 as a new implementation exact head: review correction/blast radius first, then applicable acceptance + exact-head CI, then decide P4 PASS.
- P5 remains assigned to Лёва but inactive until P4 coordinator PASS.
