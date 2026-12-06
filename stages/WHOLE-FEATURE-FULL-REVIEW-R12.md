# R12 — Admin, authorization, measures, complaints, Attention и Owner

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R12 COMPLETE / HOLD — one consolidated current-task finding: R12-F01.**

This block was checked fresh from current `main`, exact #373 source, the current product contracts and the current service PLAN. Previous B/R records were not used as evidence.

No implementation correction was made. Coordinator CI/Chromium was **not executed**; existing tests/harnesses were inspected only as source.

## R12-F01 — shipped preview has an incomplete protected-administration negative-state profile

### Classification

**Current-task defect in #373.**

This is not a request to reproduce production PostgreSQL, Hyperdrive, Workers, the real Owner runtime binding, deployed queues/providers or Stage-6 infrastructure.

The current preview PLAN explicitly requires:
- small overlays/fault profiles including `inactive/restricted` and `storage-unavailable`;
- Guest/User/privileged-reader/Owner and inactive states;
- real product route/action result/error states driven by typed capability outcomes;
- the full Admin/authorization, Measures, Complaints/Attention and Owner surfaces;
- R12 specifically requires guest/user/privileged/Owner/inactive/**restricted**/denied cases where applicable.

The shipped controller does not currently make the complete protected-state matrix reviewable.

### A. AP-10 administrative restrictions are not reachable as a shipped controller state

Current product AP-10 administrative restrictions are:
- `admin.forum`;
- `admin.complaints`;
- `admin.security`;
- `admin.usersAccess`.

They suppress the corresponding effective administrative permission families while keeping raw RBAC grants intact. The exact Owner remains immune.

The current `measures` preview scenario adds only:
- an expired `topics.create` restriction to the ordinary Member;
- an active `profile.edit` restriction to the ordinary Member.

No shipped scenario places Moderator/Admin under any AP-10 administrative restriction.

P2 source tests correctly prove AP-10 by:
- having Owner create `admin.forum` and then switching the same controller-local auth flow to Moderator;
- having Owner create `admin.complaints` and then switching the same flow to Moderator;
- exercising other current restrictions through connected state.

That is useful source evidence, but it is not the shipped controller state matrix. The public Actor selector restarts the iframe/controller generation on actor change, so a transient Owner-created measure is lost when the reviewer switches actor through the actual controller.

Therefore the current browser preview cannot directly review the R12-required protected **restricted** state for:
- Forum administration / move / visibility / history permissions;
- Complaint review/appeal/priority administration;
- Security Attachment events;
- Admin Users / Authorization / History / Measures administration.

Ordinary denied 403 and inactive 401 remain reviewable and are not part of this finding.

### B. Current typed Admin/Measures/private-profile outage states are not represented by runtime fault profiles

Current production routes distinguish classified unavailability from denial.

Fresh source census found current R12 outcomes for:
- Admin Forum read: `AdminForumUnavailableError` → 503;
- Admin Users read: `AdminUsersUnavailableError` → 503;
- Admin History read: `AdminHistoryUnavailableError` → 503;
- Structure writes: `StructureWriteUnavailableError` / account/authz unavailability → action `unavailable` 503;
- Topic Move: `TopicMoveWriteUnavailableError` / account/authz unavailability → `unavailable` 503;
- Measures: `UserMeasuresUnavailableError`, configuration unavailable or authz unavailable → 503;
- unified profile Measures section: classified Measures outage → section `status:"unavailable"`;
- unified profile Authorization section: classified authorization outage → section `status:"unavailable"`;
- Owner target account/history: `OwnerProfileUnavailableError` → independently unavailable section;
- Owner deactivation: lifecycle unavailable / account-state unavailable / commit-uncertain → 503.

The current P2 adapters implement the normal connected capability behavior but do not expose runtime fault inputs for these classes.

Some direct source tests replace contexts with proxies/stubs that throw the production error classes and confirm route mapping. That proves the product handlers preserve the typed contract; it does not make those states selectable in the shipped preview.

The shared `AuthorizationUnavailableError` gap is already independently tracked in **R10-F01** for the common authorization seam. R12 does not create another finding ID for that same underlying missing fault. R12-F01 covers the additional protected-administration capability classes above.

### C. Complaint negative profiles are only partially exposed by the shipped controller

The P2 Complaint adapter itself supports operation-keyed faults across:
- submit;
- settings;
- priority;
- activity;
- note;
- decision;
- appeal;
- resolve.

It supports:
- conflict;
- unavailable;
- submit rate-limited.

That typed design is correct.

The shipped P3 scenario catalogue, however, exposes only:
- `complaint-conflict` → submit conflict;
- `complaint-unavailable` → submit unavailable.

It does not expose the current submit rate-limited state and does not expose a reviewer-side operation fault for settings/priority/note/decision/appeal/resolve.

The product already contains these current error/result paths. A correction does not need one scenario per button; a bounded operation/capability selector/profile is sufficient. It must remain infrastructure-selected rather than controller-injected actionData.

### D. Owner monitoring unavailable is not wholly missing

This class was checked separately to avoid over-reporting.

Current localization fault scenarios already cause `owner-localization` to throw `OwnerSystemUnavailableError`. The real Owner Localization route maps it to 503 and Overview isolates the failed localization source as unavailable/partial instead of inventing healthy zero values.

Therefore R12-F01 does **not** demand a second generic Owner-monitoring outage merely because other monitoring adapters have no identical switch.

The existing representative Owner-source unavailable path is retained as valid.

### Required correction evidence later

A corrected head must preserve the existing real product routes/views/services and provide bounded browser-reviewable protected-state inputs that demonstrate:

1. at least one privileged non-Owner actor under each applicable AP-10 administrative restriction family, without changing raw RBAC grants and without weakening Owner immunity;
2. representative Admin read/write classified unavailable behavior through typed current capabilities;
3. representative Measures classified unavailable behavior;
4. unified profile independently unavailable Measures/Authorization/Owner sections where their production contracts support it;
5. Owner deactivation classified unavailable/uncertain failure without claiming a successful mutation;
6. Complaint submit rate-limit and at least a representative reviewer-side operation unavailable/conflict path through the real Complaint UI/route;
7. faults/restrictions are selected at scenario/capability/operation state, not by route text/button name and not by fake actionData;
8. ordinary 401/403, inactive, existing complaint submit conflict/unavailable, localization unavailable and existing normal flows remain distinct;
9. no external Stage-6 database/provider/runtime implementation is introduced.

Implementation technique is not prescribed.

## 1. Current product / Stage boundary

Before R12 source review, current project and R12 product SoT were read from current `main`:

- `PROJECT.md`;
- `PROJECT_STATE.md`;
- `docs/ADMIN_PANEL.md`;
- `docs/SUPER_ADMIN.md`;
- `docs/auth/AUTHORIZATION.md`;
- `docs/moderation/COMPLAINTS.md`.

Fresh scope classification:
- AP-01–AP-11 and SA-01–SA-08 are current repository/local-CI product surfaces;
- Admin, Authorization, Measures, Complaints/Attention and all current non-Infrastructure Owner monitoring are current R12 scope;
- Infrastructure remains the current Stage-6 placeholder;
- real Worker Owner binding, Google/provider runtime, Neon/Hyperdrive/R2/Queue/provider deployment and deployed acceptance are Stage 6/future and are not R12 defects.

## 2. Admin entry, indexes, details, search and pagination

Fresh source review confirmed:
- Admin entry uses current route-specific permissions rather than a global admin flag;
- each request resolves the current authenticated actor and fresh effective permissions;
- guest/inactive are private 401;
- actors without any Admin entry permission are private 403;
- authorization unavailability is distinct from denial;
- Admin Users, Forum and History have typed private reader boundaries;
- invalid search/cursors are bounded and rejected;
- deleted identities remain neutral in Admin user projection.

P3 source uses the original Admin Users and Forum screens and connected state.

Current source acceptance covers real:
- Admin Users search and multi-page paging;
- category/section/topic search/paging;
- category creation History paging;
- canonical profile destinations.

No normal Admin browse/pagination defect was confirmed.

## 3. Structure, topic move and administrative topic controls

Fresh connected-state review covered:
- create/rename/reorder category;
- create/rename/reorder/move section;
- topic move;
- expected structure/location versions;
- shared History;
- close/reopen;
- pin/unpin;
- title/post source-locale correction;
- post/topic hide and restore;
- private hidden queue/inspection;
- private revisions;
- hidden attachment admission.

P3 source performs these through the original forms/routes and then re-reads the connected Forum/Admin state.

P2 source additionally verifies stale/forged actor rejection, AP-10 admission and Owner immunity.

No state/permission parity defect was confirmed in these normal paths.

Typed unavailable reviewability is part of R12-F01.

## 4. Authorization management

Fresh source review confirmed:
- read admission requires current `access.authorization.manage`;
- raw role/grant/assignment/override state remains separate from effective permissions;
- exact Owner binding, not role display name, controls mutation;
- ordinary authorized Admin is read-only;
- all six mutation families use the real production command validation:
  - create role;
  - rename role;
  - replace grants;
  - delete role;
  - assign role;
  - user override;
- same-origin, target validation, role-assigned conflict and not-found handling are retained;
- raw denies cannot remove exact Owner authority;
- unknown/unconfigured future capability methods fail loudly.

P3 source executes all six Owner forms, role-assigned conflict, restore/delete and Admin read-only presentation, including targeted profile authorization.

No current authorization logic defect was confirmed.

The shared authorization-unavailable scenario gap remains **R10-F01** and is not duplicated under a new R12 ID.

## 5. Measures

Fresh source review confirmed:
- current active session is mandatory;
- manager admission uses the current effective `admin.users.blocks.manage`;
- AP-10 hierarchy/floor rules are delegated to the production `UserMeasuresService`;
- exact Owner immunity is preserved;
- self/Owner/privileged-target restrictions remain fail-closed;
- create/change/lift/appeal/review are versioned;
- expiry state and moot appeal behavior are connected;
- three-appeal lifetime cap is represented;
- changed restrictions affect subsequent real UI/actions;
- measure History comes from the same connected state.

P3 source traverses:
- Admin target search;
- active/expired measures;
- own list/detail;
- create;
- appeal;
- reviewer reject;
- reviewer accept/change;
- explicit change;
- accepted lift;
- direct lift;
- History;
- post-lift own state.

No Measures state-machine defect was confirmed.

Missing classified outage and privileged AP-10 shipped states are R12-F01.

## 6. Complaints end-to-end

Fresh source review covered the full current chain:
- submission;
- grouping by exact target revision;
- queue;
- priority settings;
- triage priority;
- activity;
- review;
- context;
- retained evidence;
- note;
- decision;
- History;
- participant result;
- notification;
- participant appeal;
- pending appeal queue;
- reviewer appeal;
- appeal context/evidence;
- resolution;
- final participant result.

P3 source performs a complete current flow through the original forms and loaders.

Fresh checks also confirm:
- confidential reviewer notes do not enter participant result;
- reporter identity permission is independent;
- appeal-only reviewer does not gain ordinary Case review;
- participant membership is independent of reviewer authority;
- retained evidence remains private;
- stale decision form recovers against a fresh version rather than silently committing stale input;
- account/permission/AP-10 checks are fresh.

No Complaint connected-state defect was confirmed.

The incomplete shipped negative profile is consolidated into R12-F01.

## 7. Attention — Signals and Security

Fresh review covered current Help/Signal groups:
- needs-details;
- needs-review;
- solution-outdated;
- duplicate;
- appeals;
- mixed.

P3 source exercises real signal resolution, duplicate confirmation/removal and duplicate appeals through current controls.

Security is independently admitted:
- suspicious attachment rejection records a Security event;
- ordinary user cannot read Security;
- a user granted only `forum.attachmentSecurity.read` can read Security without gaining Signals;
- pagination/group changes use the current resource;
- raw technical fields remain inside the protected view.

No permission-family aliasing or private-data leak was confirmed.

The AP-10 `admin.security` shipped restricted state is part of R12-F01.

## 8. Unified profile protected sections

Fresh source review confirmed public profile read occurs before privileged section resolution.

Protected sections are independently admitted:
- Measures requires current block-management permission and AP-10 hierarchy still applies;
- Authorization requires current `access.authorization.manage`;
- Owner account/history is resolved only for the exact current bound Owner;
- no Owner reader/cursor is resolved for guests or ordinary Admins;
- an Admin can see authorization read-only state without Owner mutation authority;
- unavailable sections are designed to degrade independently rather than manufacture empty data.

P3 source exercises:
- Admin targeted authorization section;
- Owner account;
- Owner sessions;
- Owner History;
- multi-page Owner sessions/history;
- post-deactivation neutral public identity;
- non-Owner loss of Owner sections.

No protected-section admission leak was confirmed.

Missing browser-selectable unavailable sections are R12-F01.

## 9. Owner deactivation

Fresh source review confirmed:
- exact Owner guard runs before method handling;
- GET/HEAD do not expose the resource and still require Owner before 405;
- POST is same-origin;
- form encoding, fields and byte size are bounded;
- submitted expected actor is stale-state protection, not authority;
- self/Owner target prohibition is retained by the current command;
- operation ID gives idempotent replay identity;
- success shares account state and one retained deactivation event with profile and Owner History;
- deactivated credential sign-in stops;
- a fresh controller resets transient preview state.

P3 source performs the actual dialog/form and verifies the same event in:
- target Owner profile History;
- scoped Monitoring History;
- global Owner History.

No deactivation success/idempotency defect was confirmed.

Unavailable/commit-uncertain reviewability is part of R12-F01.

## 10. Super-admin exact Owner admission

Fresh census covered:
- Overview;
- Monitoring index;
- System;
- Accounts;
- Security;
- Forum;
- Administration;
- Moderation;
- Notifications;
- Background;
- Files;
- Localization;
- Integrations;
- Data;
- scoped monitor History;
- global Events/History;
- Infrastructure placeholder.

Every protected reader either directly calls `requireSuperAdmin` or goes through a helper that does so before private read/filter work.

Fresh source tests cover guest/inactive/member/moderator/admin against every original Owner loader:
- guest/inactive → 401;
- authenticated non-Owner → 403.

The Owner binding is exact actor ID, not a role or claimed header.

No Owner guard bypass was confirmed.

## 11. Overview and current monitoring areas

Fresh source review confirmed the preview Monitoring adapters read the same connected local fixture state used by the product capabilities and do not provide mutation backends.

P3 source navigates:
- the Overview;
- all 12 current Monitoring areas;
- every area's scoped History destination;
- canonical contextual action destinations;
- global Events/History.

Current unconfigured external dependencies are reported as unavailable/unchecked/partial rather than invented healthy services.

Localization can be made genuinely unavailable through current localization fault scenarios, and Overview isolates that source.

No second Owner backend or healthy-zero fabrication defect was confirmed.

## 12. Scoped/global Owner History

Fresh source review confirmed:
- exact Owner guard occurs before private filters/cursors;
- scoped route validates area/monitor pair before reading;
- global History supports area/monitor/origin/kind/time filters;
- cursor parsing is strict;
- event rows are reconstructed from original domain/history sources rather than a separate preview event store;
- the same account deactivation event is visible in target, scoped and global histories;
- pagination uses real raw state and stable IDs.

No History identity/filter defect was confirmed.

## 13. Infrastructure

The current `/super-admin/infrastructure` route is a guarded Stage-6 placeholder.

P3 explicitly visits it and verifies it is a placeholder, not a fake monitoring surface.

This is the correct current product state and is **not** a R12 finding.

## 14. Protected actor matrix

Fresh source census result:

| Protected class | Guest | Ordinary/denied | Privileged reader | Owner | Inactive | AP-10 restricted |
|---|---|---|---|---|---|---|
| Admin Forum/structure/history | 401 | 403 where no permission | real current grants | allowed | 401 | P2 source works; shipped controller state missing |
| Authorization | 401 | 403 | Admin read-only | read/write | 401 | shared authz-unavailable/restriction behavior works in source; shipped AP-10 state missing |
| Measures admin | 401 | 403 | current manager | allowed/immune | 401 | P2 source works; shipped admin restriction state missing |
| Complaint reviewer | 401 | 403 | Moderator/Admin current grants | allowed/immune | 401 | P2 source works; shipped `admin.complaints` state missing |
| Security Attention | 401 | 403 | exact Security grant | allowed/immune | 401 | shipped `admin.security` state missing |
| Owner | 401 | 403 for all non-Owner | n/a | exact Owner only | 401 | AP-10 not applicable to Owner binding |

Normal guest/denied/privileged/Owner/inactive behavior is connected. The missing shipped restricted column is R12-F01.

## 15. Negative-state / typed-fault census

| Current class | Shipped preview result |
|---|---|
| ordinary 401/403 | represented |
| inactive | represented |
| reader-only Admin authorization | represented |
| exact Owner | represented |
| personal active/expired Measures | represented |
| AP-10 privileged restrictions | **missing shipped state → R12-F01** |
| Admin Forum/Users/History unavailable | **missing → R12-F01** |
| structure/move write unavailable | **missing → R12-F01** |
| Measures unavailable/config unavailable | **missing → R12-F01** |
| unified-profile Measures/Authz/Owner section unavailable | **missing except direct source stubs → R12-F01** |
| Owner deactivation unavailable/uncertain | **missing → R12-F01** |
| Complaint submit conflict | represented |
| Complaint submit unavailable | represented |
| Complaint submit rate-limited | P2 supported, shipped scenario missing → **R12-F01** |
| reviewer-side Complaint operation fault | P2 operation-keyed support exists, shipped scenario missing → **R12-F01** |
| Owner localization source unavailable | represented |
| shared AuthorizationUnavailable | already **R10-F01**, not duplicated |
| Infrastructure unconfigured | correct placeholder/future boundary |

No second R12 defect class was confirmed.

## 16. Current-Stage / future-scope filter

The following are **not R12 defects**:
- real production database outages;
- actual Hyperdrive/R2/Queue/provider failure injection;
- deployed Worker/Pages private-data acceptance;
- real production Owner binding;
- real Google/provider state;
- Stage-6 Infrastructure implementation;
- production durable measure/complaint transaction proof;
- final broad Stage-5 visual acceptance.

R12-F01 requires only bounded typed local scenario/capability outcomes in the existing internal test infrastructure.

## 17. Closure

R12 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **HOLD on R12-F01**.

Current fresh-review finding set:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01;
- R9-F01;
- R10-F01;
- R11-F01;
- **R12-F01**.

No correction handoff is authorized before R18.

**STOP before R13.**
