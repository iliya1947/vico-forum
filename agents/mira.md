# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

State: **Mira whole-feature review ACTIVE.**

Completed:
- baseline / finite B1–B13 coverage;
- B1 — SOURCE PASS;
- B2 — HOLD, B2-F01;
- B3 — SOURCE PASS;
- B4 — SOURCE PASS;
- B5 — SOURCE PASS;
- B6 — SOURCE PASS;
- B7 — SOURCE PASS;
- **B8 — HOLD, B8-F01.**

Current findings:
- **B2-F01:** authored same-origin wildcard forum-404 URL bypasses Pages address boundary.
- **B8-F01:** published attachment Blob URLs remain alive after route/presentation replacement, edit removal or Hide because only draft refs have consumer leases.

B8 verified upload/cancel/publication, XHR, draft lifetime, MIME/modes, hidden attachment resource, protected complaint evidence, connected bucket/range state and reset/dispose.

B8-F01 repeats the R4-F04 lifetime class. It existed before R4; the correction added draft-only lifetime and the previous coordinator review accepted unchanged published caching without same-class census. This is logged in AGENT_ERRORS and the review method is expanded to every reference kind/mode/lifecycle transition.

Report:
- `stages/WHOLE-FEATURE-COORDINATOR-B8.md`

Fresh current-head runtime execution remains blocked by review order.

Next: B9 Admin/authz/measures/complaints/Owner/negative states.

Do not hand off correction before B13. Mark STOP. CI/acceptance blocked.
