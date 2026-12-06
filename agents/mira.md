# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

State: **R0–R6 COMPLETE. R3 PASS; R4 HOLD on R4-F01; R5 HOLD on R5-F01/R5-F02; R6 HOLD on R6-F01. STOP before R7. No whole-feature verdict yet.**

Canonical full-review plan:
`stages/WHOLE-FEATURE-FULL-REVIEW-PLAN.md`

Canonical current evidence:
- `stages/WHOLE-FEATURE-FULL-REVIEW-R0.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R1.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R2.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R3.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R4.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R5.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R6.md`

Previous B1–B13 are historical artifacts of incomplete/unreliable passes. They are not evidence for this R0–R18 and do not close any R-block.

Current findings confirmed by the new review:
- **R4-F01** — native/user-authored same-origin screen URLs can bypass the Pages address boundary; two current instances were confirmed.
- **R5-F01** — file-shaped virtual application paths can be classified as native assets and escape generated wildcard/screen handling to Pages.
- **R5-F02** — full-P1 fetch detaches caller AbortSignal once Response resolves, so later response-body consumption is no longer abort-coupled.
- **R6-F01** — `vico-preview-scroll-positions` is preview-owned sessionStorage written/read by React Router ScrollRestoration, but Reset/dispose does not remove it although PLAN §12 requires Reset to clear preview-specific keys.

R6 also confirmed:
- transport is installed before product/auth runtime imports;
- duplicate full transport installation is rejected and remount owns fresh wrappers;
- fetch/XHR, browser-address and provider-navigation restoration is owner-aware;
- reset/dispose fence stale requests and abort active fetch/XHR;
- request-bound delay timers and product timers/listeners are cleaned or fenced on unmount;
- attachment/download Object URLs are revoked at whole-runtime dispose;
- actor/scenario replacement creates a fresh iframe/P2 flow;
- controller ↔ iframe messages require exact origin and source;
- controller does not manufacture ownership, permissions or action results;
- same-class persistent-state census found no second preview-specific storage key requiring Reset cleanup.

No correction handoff until **all R0–R18** are complete and the full current-task finding package is established. No coordinator CI/Chromium yet.

Next block after explicit developer continuation: **R7 — fixture database, identity and consistency**.

Lena STOP. Leva STOP. Ada STOP. Mark STOP.
