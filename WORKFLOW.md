# WORKFLOW.md — Mira whole-feature review active

Implementation #373 open/draft, stable exact:
**`9206ffe586479c1149f4409e4222490507a78136`**

Current main checked:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`.

Mira is performing the complete whole-feature review of folded P0–P5 before any correction handoff, independent review or CI/acceptance.

## Current checkpoint

**Mira — ACTIVE.**

Completed:
- Block 1 baseline + finite B1–B13 coverage map — PASS.
- B1 generated routes/imports/Framework adaptation — SOURCE PASS.
- B2 URL/navigation/Pages codec/history — HOLD with 1 confirmed current-task finding.
- B3 local HTTP/Static Handler/XHR — SOURCE PASS.
- B4 runtime lifecycle/isolation — SOURCE PASS.
- **B5 fixture model/identities/typed capabilities — SOURCE PASS; new current-task findings 0.**

Current finding set:
- **B2-F01** — authored same-origin URL matching the real wildcard forum 404 route bypasses the Pages address boundary and can leave the preview entry instead of rendering the canonical forum 404.

B5 confirmed:
- stable actor/Owner/raw RBAC facts;
- no actor-driven ownership rewrite;
- full current Worker/Auth context inventory with zero missing production contexts;
- typed fail-closed capabilities;
- public/private identity projection;
- transient state isolation/cross-reader consistency;
- actual 25+2 Admin Users pagination.

The B5 core is unchanged since executed R4 exact `806f5454...`; only mail-observer wiring changed in session-context and does not alter B5 semantics.

Canonical records:
- `stages/WHOLE-FEATURE-COORDINATOR-COVERAGE.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B1.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B2.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B3.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B4.md`
- `stages/WHOLE-FEATURE-COORDINATOR-B5.md`

No correction is assigned yet. Mira continues through all available blocks and will produce one complete correction package only after B13.

Next review block: **B6 — Auth, session and Account/Settings chains.**

Mark remains STOP / not READY.
No CI/acceptance, merge, deploy or P6.

Lena STOP. Leva STOP. Ada STOP. Service #369 never merges.
