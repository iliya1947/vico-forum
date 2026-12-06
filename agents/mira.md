# Мира — UI progress preview

Implementation #373 whole-feature review exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

State: **R0–R11 COMPLETE. R3 PASS; R4 HOLD on R4-F01; R5 HOLD on R5-F01/R5-F02; R6 HOLD on R6-F01; R7 PASS; R8 PASS; R9 HOLD on R9-F01; R10 HOLD on R10-F01; R11 HOLD on R11-F01. STOP before R12. No whole-feature verdict yet.**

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
- `stages/WHOLE-FEATURE-FULL-REVIEW-R9.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R10.md`
- `stages/WHOLE-FEATURE-FULL-REVIEW-R11.md`

Previous B1–B13 are historical artifacts of incomplete/unreliable passes. They are not evidence for this R0–R18 and do not close any R-block.

Current findings confirmed by the new review:
- **R4-F01** — native/user-authored same-origin screen URLs can bypass the Pages address boundary; two current instances were confirmed.
- **R5-F01** — file-shaped virtual application paths can be classified as native assets and escape generated wildcard/screen handling to Pages.
- **R5-F02** — full-P1 fetch detaches caller AbortSignal once Response resolves, so later response-body consumption is no longer abort-coupled.
- **R6-F01** — `vico-preview-scroll-positions` is preview-owned sessionStorage written/read by React Router ScrollRestoration, but Reset/dispose does not remove it although PLAN §12 requires Reset to clear preview-specific keys.
- **R9-F01** — shipped preview lacks a complete Auth/Settings negative-state profile for current operation/capability outcomes: representative Auth/Settings storage-unavailable 503s, non-password-change lifecycle budget/rate-limited 429s and a browser-selectable aged/not-fresh Account & security state.
- **R10-F01** — shipped preview lacks a Forum negative-state fault profile for current typed Forum storage-unavailable 503s, Forum write cooldown/rate-limited 429s and AuthorizationUnavailable 503/degradation outcomes.
- **R11-F01** — final-consumer Object URL lifetime is incomplete for published attachment presentation and successful protected one-shot downloads. Draft references already use ref-counted release; full runtime dispose sweeps all remaining URLs. The missing boundary is release inside a still-live runtime after the final consumer/operation disappears.

R7 PASS:
- fixture/domain integrity, identities, reference time, pagination, overlays and transient-state boundaries rechecked.

R8 PASS:
- current context/capability inventory reconciled;
- ForumReader 44/44 and ForumWriter 30/30;
- current typed capability groups checked;
- no broad runtime `any`, silent required defaults or universal-success adapter confirmed.

R9:
- all current Auth/session/account/settings connected flow families and five AuthMail purposes rechecked;
- invalid/replay/expiry/permission/stale-identity paths re-censused;
- password-change's existing local shared 3/10s 429 path is present;
- Settings User `registry-unavailable` representative is present;
- exact Better Auth `v1.7.7` upstream source checked at `db02f233918ad1233bf0753e437e1c0da353273d`; no extra password-change freshness defect;
- real production DB/provider/anti-bot/deployed fault injection remains Stage 6.

R10:
- public hierarchy/discovery, personal state, Help, editor and localization checked fresh against current production contracts;
- connected paging uses real raw records;
- actual create/reply/edit, personal state, notifications/presence and Help transitions use original routes/handlers and one connected P2 state;
- current Markdown editor and content translation boundaries rechecked;
- missing forum storage/authz/rate-limit negative outcomes are consolidated only as R10-F01.

R11:
- current project/Editor/Admin/Complaints/Authorization SoT fully read before attachment classification;
- real attachment upload route and production stream validator reused;
- XHR progress/retry/remove/cancel and stale completion fencing rechecked;
- draft/published reference transitions, MIME/text/raster rules, byte/range semantics and fault profiles rechecked;
- suspicious rejection → Security event rechecked;
- hidden attachment current-permission transition and retained Case/Appeal evidence rechecked;
- draft Blob lifetime is correct;
- published presentation and protected successful download lifetime are consolidated as R11-F01;
- R5-F02 remains separate; real R2/scheduler/deployed storage remain Stage 6.

No correction handoff until **all R0–R18** are complete and the full current-task finding package is established. No coordinator CI/Chromium yet.

Next block after explicit developer continuation: **R12 — Admin/authz/measures/complaints/Attention/Owner**.

Lena STOP. Leva STOP. Ada STOP. Mark STOP.
