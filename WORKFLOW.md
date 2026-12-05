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
- B5 fixture model/identities/typed capabilities — SOURCE PASS.
- B6 Auth/session/Account/Settings chains — SOURCE PASS.
- B7 public forum/personal/editor/Help — SOURCE PASS.
- **B8 attachments/native resources/Blob lifetime — HOLD with 1 new confirmed current-task finding.**
- **B9 Admin/authz/measures/complaints/Owner/negative states — SOURCE PASS.**

Current finding set:
- **B2-F01** — authored same-origin wildcard forum 404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime; route unmount/edit removal/Hide leaves obsolete published object URLs alive until whole-runtime dispose.

B8 also confirmed:
- real attachment upload/download/validation path;
- connected P2 bucket/journal/publication state;
- XHR upload semantics;
- R4 draft lease source closure;
- safe MIME/text/inline/download presentation;
- private hidden-attachment resource;
- guarded complaint/appeal evidence resource;
- reset/runtime dispose cleanup.

B8-F01 is the same lifetime class as R4-F04. The previous R4 correction/review narrowed the fix to draft refs and left published caching unchanged. Same-class census is now reference-kind × mode × lifecycle-transition, and the coordinator error is logged.

B9 source review confirmed the current Admin, authorization, AP-10 measures, Complaints/Attention, exact-Owner profile/deactivation and all delivered Super-admin Monitoring/History boundaries against the current product contracts. No new current-task finding was confirmed. Stage-6 external infrastructure/Google/Owner-binding/runtime work was explicitly excluded as future scope, and the investigated natural-expiry measure-appeal status difference matches production raw-status semantics.

Canonical records now include:
- `stages/WHOLE-FEATURE-COORDINATOR-B8.md`;
- `stages/WHOLE-FEATURE-COORDINATOR-B9.md`.

No correction is assigned yet. Mira continues all blocks and will hand one complete current-task correction package only after B13.

Next review block: **B10 — localization/translation/storage-failure fidelity.**

Mark remains STOP / not READY.
No CI/acceptance, merge, deploy or P6.

Lena STOP. Leva STOP. Ada STOP. Service #369 never merges.
