# Лена — UI progress preview

## P3 — fifth correction assignment

- Service PR #369. Draft #412 exact to correct: `e0ee572f89a4a474d4e3387ad990a9a4360f6ddb`; accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`.
- Read `stages/P3-FIFTH-CORRECTION.md` for the complete established evidence and criteria.
- Correct the single residual **P3-X01-R1** in `app/settings/shell.test.tsx`.
- Coordinator CI `46959024876`: database SUCCESS; checks failed only at Test, 1/3834. SET-02 ran 5020ms and was terminated by Vitest's 5000ms enclosing test timeout.
- The fourth correction introduced two `waitFor(... timeout: 10_000)` boundaries in SET-02 without making the enclosing test budget compatible.
- Preserve the complete X01 semantic proof: one stale write, actual conflict, one refresh from v7 to v8, detached stale form, exact refreshed checkbox state and no replay.
- Current evidence does not justify a product-code change. Do not use global timeout inflation, sleeps, retries or assertion weakening.
- Recheck the complete corrected SET-02 test and the small diff before handoff; return one stable exact #412 head.
- **Do not run CI or browser acceptance. Do not start P4/P5.** Next owner after handoff is Mira.
