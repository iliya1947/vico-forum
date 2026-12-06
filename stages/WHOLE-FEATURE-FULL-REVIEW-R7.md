# R7 — Fixture database, identity and consistency

Implementation PR: **#373**  
Exact implementation head: **`9206ffe586479c1149f4409e4222490507a78136`**  
Current main baseline: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**

## Verdict

**R7 COMPLETE / PASS — no current-task fixture/identity/consistency defect confirmed.**

R7 was checked anew from the exact implementation source. Previous B1–B13 material was not used as evidence.

Coordinator CI/Chromium was **not executed**. Existing tests and the P4 harness were inspected as source only.

## 1. Scope and raw fixture census

The finite fixture census required by PLAN §10 was reconciled against the current source.

### Core baseline

| Domain | Current fixture count |
|---|---:|
| users | 27 |
| built-in roles | 3 |
| role assignments | 27 |
| permission overrides | 2 |
| categories | 3 |
| sections | 3 |
| topics | 4 |
| posts | 6 |
| published attachment references | 1 |
| bookmarks | 1 |
| watches | 1 |
| mutes | 1 |
| blocks | 1 |
| read-state rows | 1 |

The 27 users are six named actors/content identities plus 21 ordinary participants. The extra participants are part of the shipped baseline rather than a test-only expansion.

The three roles are the current production built-ins `user`, `moderator` and `admin`. Their grants come from the current `INITIAL_ROLE_GRANTS`/permission catalog rather than a separate preview permission vocabulary. The bound Owner is deliberately assigned ordinary `user` role and is identified only by the exact `ownerUserId`.

### Raw domain facts

| Domain | Current fixture count |
|---|---:|
| sessions | 5 |
| revisions | 11 |
| tags | 1 |
| notifications | 2 |
| presence rows | 1 |
| privacy rows | 2 |
| registration settings | 1 |
| measures | 1 |
| measure appeals | 1 |
| complaint cases | 2 |
| complaint reports | 2 |
| complaint evidence refs | 1 |
| complaint decisions | 1 |
| complaint appeals | 1 |
| complaint notes | 1 |
| complaint activity rows | 1 |
| complaint history events | 5 |
| active locale definitions | 3 |
| persisted UI translations | 1 |
| persisted content translations | 1 |
| generation statuses | 1 |
| attachment payloads | 1 |
| operational facts | 1 |
| infrastructure placeholder | 1 |

The active fixture locales are English, Russian and Hebrew. Georgian is inactive in the static production registry and is intentionally not a fixture row; the preview baseline is synthetic test data, not a copy of production persisted locale rows. Current active-locale UI and controller behavior therefore remain correctly bounded to the fixture registry.

## 2. Referential integrity and stable identities

`assertP2RawBaselineIntegrity()` and `assertP2DomainFactsIntegrity()` cover the connected graph rather than isolated screen DTOs.

Freshly checked invariants include:

- unique non-empty user, role, category, section, topic, post, attachment, session, revision, case, decision and measure identities;
- exact actor IDs resolve to raw users;
- Owner binding resolves to one existing user;
- account-state `userId` matches the owning identity;
- credential-password presence matches password auth method;
- deactivation actor and retention tuple are valid;
- every assignment references a current role and user;
- every override references a current user and current permission key;
- section → category;
- topic → section/author/tag/current title revision;
- best-answer post belongs to the same topic;
- post → topic/author/parent/current body revision;
- attachment → post and attachment payload;
- personal state → user/topic/post;
- revisions → correct content kind/owner and do not predate content;
- sessions → user and reference-clock validity;
- measure/appeal → target/issuer/subject and lifecycle;
- complaint case/report/evidence/decision/appeal/note/activity/history relations;
- notification → recipient/actor and topic/post or complaint case;
- translation/status → registered locale and matching revision;
- operational file fact → attachment/user;
- infrastructure remains an explicit empty placeholder.

The negative integrity tests deliberately corrupt cross-topic, cross-case, revision, evidence, privacy, translation, attachment and identity relations and expect a loud failure. No current dangling or contradictory row was found.

## 3. Identity consistency across readers

One controller flow owns one connected account identity source.

Confirmed:

1. `createP2AuthSessionFlow()` clones the seed user array before any mutation; the caller's seed remains immutable.
2. Auth changes to a baseline identity/state replace entries in that controller-owned clone.
3. Forum readers use that same clone plus transient registered identities.
4. Authorization readers use the same clone plus the same transient identities.
5. Auth projections additionally apply the controller-local locale overlay without changing user ID/session ownership.
6. Owner account/session monitoring reads the same runtime `previewAccounts()` and `previewSessions()`.
7. Public author/profile projections use the production public-identity helper, not auth/private fields.

A changed email, locale, account state or transient registration therefore keeps one stable user ID while future readers see the corresponding current projection. Existing tests also prove an old request snapshot cannot become the new actor after sign-out/sign-in.

No split identity store was confirmed.

## 4. Actor switch and ownership

Actor selection controls only the trusted preview session.

Confirmed:

- forged Cookie, Authorization and preview-like request headers cannot choose another actor;
- guest remains guest despite forged Owner credentials;
- inactive account retains its raw session row but does not become authenticated;
- Owner remains exact-ID bound and cannot be obtained from ordinary role;
- changing selected actor does not rewrite topic/post authorship;
- previous request contexts retain their original session snapshot;
- fresh controller instances reconstruct the same baseline ownership;
- transient registered/Google accounts are controller-local and are not inserted into the immutable seed.

This satisfies the R7 requirement that actor switch must not rewrite ownership.

## 5. Public/private/Owner projections

### Public

Public forum/profile readers expose public identity fields only. Online presence additionally requires:

- active account state;
- a fresh presence row;
- `showOnline !== false`.

The baseline member has privacy OFF and is not exposed as public online presence. Mention search returns only active public ID/name pairs.

### Personal/private

Bookmarks, watch, mute, block, read-state and notifications are keyed to the current user. Complaint participant results expose only participant-owned argument state; reviewer notes are not included in participant results.

### Privileged complaint projections

Reporter/appellant identity is included only when the current review permission grants the explicit identity capability. Current source tests prove:

- ordinary reviewer result omits `reporter`;
- ordinary appeal review omits `appellant`;
- timeline reporter identity is null without the permission;
- Owner with the identity permission sees the reporter/appellant;
- protected evidence is scoped to the exact case;
- another participant cannot open a notification owned by someone else.

### Owner

Owner monitoring composes the same forum/auth/settings/authorization/measures/complaints/localization/attachment state. External PostgreSQL/storage/provider/runtime facts are marked unavailable rather than fabricated, and infrastructure remains a placeholder.

No public/private/Owner projection leak was confirmed.

## 6. Reference clock and dates

Seed dates are derived from one supplied `referenceTime`.

Confirmed relative-clock coverage includes:

- user creation/deactivation retention;
- sessions;
- topic/post/revision times;
- notifications/read times;
- presence;
- registration settings;
- measures/appeals;
- complaints/reports/decisions/appeals/activity/history;
- operational facts.

Seed integrity rejects non-finite reference time and invalid session/measure/activity timing.

Controller-local mutable domain state uses a clock anchored to the baseline reference time plus elapsed runtime duration. Monotonic forum writes use a strictly increasing `now()`. Tests with a shifted reference time prove session validity shifts with the fixture clock rather than depending on a hard-coded calendar date.

No current clock inconsistency was confirmed.

## 7. Pagination and cardinality

The shipped baseline has enough cardinality to exercise a real multi-page path:

- `AdminUsersReader` pages by stable user ID with page size 25;
- the baseline contains 27 users;
- therefore page 1 has 25 rows and page 2 has exactly the two final participant rows.

The current P4 harness source explicitly navigates the ordinary controller to Admin Users, observes 25 rows, follows the real paging link, observes the remaining two distinct users, then navigates back and receives the original 25 rows.

Other current readers use their production-relevant bounded page/cursor contracts; a fixture is not required to manufacture >page-size rows for every list merely to create synthetic pagination.

No cardinality shortcut or screen-specific paging fixture was found.

## 8. Scenario overlays

The scenario model remains small and connected.

Checked current overlays:

- `empty` removes content-dependent topic/post/attachment/personal/complaint/translation rows together, then reruns the full integrity assertion;
- `active-and-expired` appends only representative measure/appeal facts with dates relative to the same reference clock, then reruns integrity;
- attachment failures/delay are operation-level behavior flags, not alternate attachment databases;
- complaint faults are operation-level outcomes;
- localization faults are operation-level source/planning outcomes;
- mail outcomes are transport behavior;
- Google scenarios change only the provider result path.

Existing tests prove the source seed remains byte-for-byte unchanged after these profiles and that a fresh controller returns to the original baseline.

No overlay duplicates a product screen or creates an independent fixture universe.

## 9. Transient state boundary

R7 reviewed the mutable stores used to support connected UI flows.

Controller-local overlays include:

- forum structure/content/revisions/personal state;
- auth registrations/session revocation/account changes;
- authorization mutations;
- settings/privacy/locale;
- measures/appeals;
- complaint lifecycle;
- attachment draft/publication bytes and refs;
- localization pending status;
- Owner history derived from those same states plus small synthetic failure facts.

They are all rebuilt from the raw baseline on a fresh controller. They do not implement PostgreSQL transactions, durable cross-instance persistence, external provider execution, queue workers, cleanup schedulers or R2 parity.

The mutable state is used only where a subsequent real loader/action needs to observe the prior UI operation. This is within PLAN's permitted transient state model and was not found to have become a second persistence engine.

## 10. Tests/fixtures validity for R7

Relevant source tests were inspected, including:

- `raw-baseline.test.ts`;
- `domain-facts.test.ts`;
- `session-context.test.ts`;
- `settings-persistence.test.ts`;
- `scenario-profile.test.ts`;
- `attachment-state.test.ts`;
- `admin-capabilities.test.ts`;
- `complaint-capabilities.test.ts`;
- `localization-capabilities.test.ts`;
- the current P4 Admin Users cursor flow.

These tests assert connected routes/capabilities and negative relations, not only fixture object shapes.

Actual test execution is not claimed at R7.

## 11. Checked hypotheses that are not current findings

1. **Hard-coded stable fixture IDs in domain construction:** current baseline deliberately owns these exact IDs; no current relation mismatch exists.
2. **Inactive static `ka` locale absent from the synthetic baseline:** not a defect. The fixture is not required to copy production persisted rows; it defines a consistent active synthetic registry and current active locale UI consumes that registry.
3. **Not every reader has >one page of seed data:** not a defect. The shipped baseline already proves genuine pagination through 27 Admin Users; the requirement is meaningful cardinality, not artificial >limit rows for every collection.
4. **Controller-local maps resemble storage:** they remain reset-isolated transient state needed for connected real handler flows and do not implement durable/backend semantics.
5. **Owner external infrastructure values are unavailable:** intentional current preview boundary, not missing fixture data.

## 12. Reverse R7 gap audit

| R7 class | Result |
|---|---|
| identities / account states | covered |
| sessions / auth methods | covered |
| roles / grants | covered |
| assignments / overrides | covered |
| exact Owner binding | covered |
| categories / sections | covered |
| topics / posts / revisions | covered |
| tags / Help | covered |
| watch / bookmarks / read state | covered |
| mute / block / notifications / presence | covered |
| settings / registration / privacy | covered |
| measures / appeals | covered |
| complaints / evidence / history | covered |
| locale registry | covered |
| UI/content translations | covered |
| generation statuses | covered |
| attachments / payload bytes | covered |
| Owner monitoring facts | covered |
| referential integrity | covered |
| stable IDs | covered |
| cross-reader identity | covered |
| public/private/Owner separation | covered |
| actor switch ownership | covered |
| reference clock | covered |
| pagination/cardinality | covered |
| scenario overlays | covered |
| transient-state boundary | covered |
| current-task findings | **0** |
| unrelated current-Stage findings | 0 |
| future-only items requiring correction | 0 |

## 13. Closure

R7 source scope is complete on exact #373 head **`9206ffe586479c1149f4409e4222490507a78136`**.

Block verdict: **PASS**.

The current open finding set from the new full review remains:
- R4-F01;
- R5-F01;
- R5-F02;
- R6-F01.

No correction handoff is authorized before R18.

**STOP before R8.**
