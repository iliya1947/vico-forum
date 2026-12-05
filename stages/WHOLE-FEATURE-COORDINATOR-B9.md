# Whole-feature coordinator review — B9 Admin, authorization, measures, complaints, Owner and negative states

Implementation PR #373 exact:
`9206ffe586479c1149f4409e4222490507a78136`

Current main:
`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`

## Result

**B9 SOURCE PASS.**

Confirmed new current-task findings in B9: **0**.

Cumulative whole-feature finding set remains:
- **B2-F01** — authored same-origin wildcard forum-404 URL bypasses the Pages address boundary.
- **B8-F01** — published attachment Blob URLs have no final-consumer lifetime and remain live after published presentation replacement/removal/Hide until whole-runtime dispose.

Fresh current-head CI/browser execution was not launched.

## Current-stage boundary

B9 was checked against current `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`,
`docs/ADMIN_PANEL.md`, `docs/auth/AUTHORIZATION.md`,
`docs/moderation/COMPLAINTS.md` and `docs/SUPER_ADMIN.md`.

The following are explicitly **future Stage-6 / outside-B9 boundaries**, not defects:
- real Google OAuth and deployed `VICO_OWNER_USER_ID` binding acceptance;
- Neon/Hyperdrive/production migration/runtime acceptance;
- live R2/Queue/provider/infrastructure probes or credentials;
- separate Owner Worker/Access/session/runtime isolation;
- reactivation, physical purge/retention-end action, forced foreign-session termination,
  foreign credential/provider mutation, second Owner or transfer/recovery model.

Preview must not pretend those capabilities are live. The current Owner adapters instead
label external/unwired facts unavailable/unchecked and keep Infrastructure as the approved
Stage-6 placeholder.

## Admin and Forum administration

Reviewed the real Admin routes and P2/P3 capability state for:
- Overview/shell admission;
- categories/sections/topics;
- literal search and bounded paging;
- structure create/rename/reorder/reparent;
- topic Move and private hidden-topic Move admission;
- shared topic actions;
- visibility inspection;
- History and recent significant actions;
- Users index and canonical profile navigation.

P3 drives the original forms/routes rather than duplicate preview screens. It exercises
real structure mutations and History, shared topic actions, guarded visibility inspection,
matching Users/sections/topics/categories pagination, and multi-page History.

The preview state preserves the current permission/resource/CAS boundaries. No Admin-only
page visibility becomes mutation authority.

## Authorization

Reviewed:
- bulk and targeted authorization reads;
- raw role/grants/assignments/overrides versus effective permissions;
- exact server-bound Owner projection;
- all six authorization mutation families;
- fresh independent resolution and controller scoping;
- transient email/Google targets;
- canonical-profile authorization section;
- Owner-only write controls;
- direct writer rejection for non-Owner, guest, stale and forged actors;
- Origin, validation, conflict and unavailable/error handling.

P3 performs all six Owner form families through the real authorization route, verifies
assigned-role deletion conflict, restores assignment, reads resulting History, then opens the
same target authorization section through the canonical profile. A normal Admin retains the
protected read surface but receives no write forms and remains forbidden from Owner Settings.

No preview path was found that grants authorization writes from role name, client input,
`access.authorization.manage` alone or a stale session claim.

## Administrative measures

Reviewed the controller-local AP-10 repository against the real
`UserMeasuresService`, authority helpers and production read semantics:
- exact target and own reads;
- raw hierarchy and issuer floor;
- exact Owner rank/immunity;
- administrative restriction admission;
- create/change/lift;
- temporary expiry;
- exact-measure appeal quota/pending rule;
- accepted change/lift and rejected appeal;
- own result privacy;
- pending appeal reviewer discovery;
- atomic-equivalent History projection for the preview state.

P3 exercises active and expired measures, create validation, duration expiry, restriction
enforcement, all three sequential appeals, reject/accepted-change/accepted-lift, explicit
change/lift, own/admin transitions and History.

A possible mismatch around naturally expired pending appeals was investigated and rejected as
a finding. Production Monitoring counts the persisted raw appeal status; the own-detail reader
separately presents a pending appeal on an expired/lifted measure as display `moot`. P2 follows
the same distinction.

## Complaints

Reviewed the shared complaint state and real route/capability chain for:
- submission and immutable revision target;
- grouping and rate/fault behavior;
- open queue, automatic/manual priority and reviewer activity;
- protected Case review/context/evidence;
- notes and initial Decision;
- resolved History and participant result;
- participant Appeal submission;
- independent Appeals queue/review/context/evidence;
- result notifications;
- reporter/appellant identity projection;
- pagination and membership;
- AP-10 complaint restrictions.

The P2 capability tests prove independent ordinary-review versus appeal-review authority,
identity gating, out-of-range pagination, participant-only result access, active restrictions,
guest/inactive rejection and forged-actor failure.

P3 drives the connected report → queue → context/evidence → note → Decision → History/result
→ Appeal → Appeal review/evidence → effective result flow through original product routes,
including priority settings and controlled conflict/storage-failure paths.

No Complaint capability was found to inherit authority from unrelated Signals/Security/Admin
permissions or to expose structured reporter/appellant identity without the separate permission.

## Attention Signals and Security

The real Attention surfaces remain independent:
- Signals use their existing Help-management capabilities;
- Security attachment evidence requires `forum.attachmentSecurity.read`;
- Complaints use their own complaint capabilities.

P3 proves a member is denied Security before the explicit grant, then can read Security after
receiving only `forum.attachmentSecurity.read` while Signals remains forbidden. Suspicious
upload evidence is produced through the actual attachment path rather than injected as a fake
successful external service result.

No cross-capability admission leak was confirmed.

## Owner / Super-admin

Reviewed:
- exact-Owner route guard and private/no-store response;
- unified profile private account/session/history projection;
- canonical deactivation command;
- active-account consequences and neutral public identity;
- Overview;
- all twelve measured Monitoring areas;
- adjacent and global source-aware History;
- target History;
- fixed monitor catalogs and cursors;
- truthful unavailable/unchecked external-source state;
- Stage-6 Infrastructure placeholder.

P3 navigates the original Overview, all twelve Monitoring areas, adjacent History and global
Events; verifies the thirteenth Infrastructure area is a placeholder rather than a monitor;
uses the unified target-profile deactivation dialog; then verifies the same retained
deactivation fact in target/scoped/global History, updated account counts, denied later sign-in,
neutral public identity and non-Owner Super-admin denial. It also exercises valid multi-page
Owner target/history cursors.

The P2 Owner adapters do not claim live external providers, schedulers, R2 bindings or
production database compatibility. Unknown or unmeasured facts remain unavailable/unchecked.

## Negative-state census

B9 source/test census covered:
- guest and inactive actor;
- ordinary member/Admin versus exact Owner;
- forged actor identity;
- stale session/actor expectation;
- permission removal and independent capability grants;
- AP-10 active restrictions and Owner immunity;
- malformed/invalid/unknown authorization targets;
- mutation validation/conflict/no-op boundaries;
- foreign Origin on protected writes;
- missing/foreign resources;
- out-of-range pagination;
- classified unavailable/storage failures;
- unexpected error propagation where the contract forbids suppression;
- hidden/private identity and evidence boundaries;
- naturally expired/lifted measures;
- inactive target after Owner deactivation;
- truthful external/infrastructure unavailable states.

No additional current-task defect was confirmed in this census.

## Test validity

The reviewed tests were compared with the current product contracts rather than accepted as
authority by themselves.

Notably:
- Owner-only authorization writes match the current SET-01/authorization contract;
- non-Owner authorization read-only access remains intentional;
- Complaint appeal-only review without ordinary Case review is intentional;
- Owner Monitoring raw measure-appeal status differs intentionally from own-detail display
  status after natural expiry;
- Infrastructure and external-provider unavailability are current truthful requirements,
  not missing implementation to repair in #373.

No stale test expectation requiring correction was identified in B9.

## Execution gate

This is a **source PASS**, not a fresh runtime PASS.

Current-head CI/browser execution remains intentionally blocked until the complete coordinator
and independent source reviews finish. Existing prior execution may support unchanged product
surfaces, but it is not promoted into a fresh exact-head acceptance claim here.

## Next block

B10 — localization/translation/storage-failure fidelity.

No correction handoff before B13.
