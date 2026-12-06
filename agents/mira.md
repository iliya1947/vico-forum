# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

State: **R0–R8 COMPLETE. R3 PASS; R4 HOLD on R4-F01; R5 HOLD on R5-F01/R5-F02; R6 HOLD on R6-F01; R7 PASS; R8 PASS. STOP before R9. No whole-feature verdict yet.**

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
- `stages/WHOLE-FEATURE-FULL-REVIEW-R7.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R8.md`

Previous B1–B13 are historical artifacts of incomplete/unreliable passes. They are not evidence for this R0–R18 and do not close any R-block.

Current findings confirmed by the new review:
- **R4-F01** — native/user-authored same-origin screen URLs can bypass the Pages address boundary; two current instances were confirmed.
- **R5-F01** — file-shaped virtual application paths can be classified as native assets and escape generated wildcard/screen handling to Pages.
- **R5-F02** — full-P1 fetch detaches caller AbortSignal once Response resolves, so later response-body consumption is no longer abort-coupled.
- **R6-F01** — `vico-preview-scroll-positions` is preview-owned sessionStorage written/read by React Router ScrollRestoration, but Reset/dispose does not remove it although PLAN §12 requires Reset to clear preview-specific keys.

R7 PASS:
- complete raw fixture/domain census reconciled;
- referential integrity and stable IDs checked;
- auth/forum/authorization/Owner share consistent account identities;
- public/private/Owner projections remain separated;
- actor switch does not rewrite ownership;
- seed dates use a common reference clock;
- shipped 27-user baseline proves real 25+2 Admin Users pagination;
- scenario overlays preserve the seed and remain small/connected;
- transient state is controller-local/reset-isolated and does not become a durable second backend.

R8 PASS:
- fresh production request-context census: 44 total;
- 42 explicit/support preview bindings plus real locale middleware and intentional production administrative-routing default;
- current ForumReader parity 44/44 and ForumWriter parity 30/30;
- Auth/security, current Authorization consumers, Admin, Settings, Complaints, Measures, Attachments, Localization, Owner and Observability adapters checked against current contracts;
- no broad TypeScript `any` in runtime adapters;
- unsupported Authorization methods have no current application consumer and fail loudly;
- no silent preview-required default or universal success adapter confirmed;
- fault/delay profiles remain operation/capability keyed.

No correction handoff until **all R0–R18** are complete and the full current-task finding package is established. No coordinator CI/Chromium yet.

Next block after explicit developer continuation: **R9 — Auth/session/account/settings end-to-end chains**.

Lena STOP. Leva STOP. Ada STOP. Mark STOP.
