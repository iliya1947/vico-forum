# Complaints

This is the permanent complaints-domain contract. Product decisions and staged
delivery are recorded in service PR #254. Packages 1–6 implement the Complaints
capabilities described below. Package 7 adds cross-package integration verification
and closeout documentation, not new domain behavior. External production rollout
remains separate.

## Domain and boundaries

A Complaint is one authenticated user's report, not proof or a sanction. A Case
groups reports for one concrete content revision. An immutable initial Decision
records `confirmed | not-confirmed`. An Appeal retains a participant's argument
and its separate review result. Moderator notes are private, append-only records.
Lifecycle events are persisted atomically with the command that produces them.

Complaints never mutate Help Signals, Security events, user blocking, content
visibility or administrative history. There is no assignment/ownership lock.
Shared Admin Quick actions are reused by Package 4 through the canonical topic handler and retain their own authority.

`db/complaints-service.ts` is the server application boundary. It accepts a trusted
authenticated actor identity, resolves current effective permissions and validates
input before calling the trusted PostgreSQL repository.
No browser-provided role, boolean access flag, author identity or reporter identity
may be forwarded as authority. The POST-only `/:locale/topics/:topicId/complaints`
action requires a session, current permission and same origin, bounds URL-encoded
input to 32768 bytes and calls the submission-only Worker capability. The topic
loader's permission flag controls presentation only; the write rechecks authority.
Responses are `private, no-store` and expose only success/client operation nonce or
a classified error, never report/Case IDs, reporter identities or aggregate counts.

## Reported target and evidence

Targets are `post` or `topic-title`, including separate first-post/title identities.
Composite foreign keys bind each immutable revision to its owning post/topic and
bind a post to its topic. The affected-author field has a foreign key to the user
identity; the trusted repository derives it from the locked authoritative content
row at submission. This author equality is enforced by that server boundary.

Submission takes the authoritative content row lock and compares the observed
revision with the current revision. It rejects a fresh stale report rather than
silently reporting newer content. A committed exact-operation retry still returns
the original record after an edit. Source-locale corrections create a different
revision identity; UI locale/translations never select the evidence revision.
The affected author is authoritative post/topic author, not the revision editor.

Post attachment membership is captured under the same content lock at first Case
creation. Private asset references are retained independently of mutable published
post refs. The active-ref trigger fences insertion against a cleanup claim. Cleanup
checks complaint refs at candidate selection, fresh locked recheck and final delete.
This includes recovery of already-claimed cleanup work. Retained evidence never
grants public download access or exposes object keys. Package 4 provides the protected evidence download surface; existing public download semantics are intact.

Reported targets, reports, decisions, notes, events and evidence refs reject
UPDATE/DELETE. Appeal identity/argument is immutable; a pending Appeal can acquire
one result, after which it is immutable. Case identity is immutable. Evidence
references use RESTRICT; future hard deletion must explicitly design retention
before being enabled. There is no general archive/purge subsystem in Package 1.

## Validation and grouping

Reasons: `spam`, `harassment`, `threats`, `fraud-phishing`, `malicious-content`,
`personal-data`, `impersonation`, `other`. `other` requires a nonblank explanation;
other reasons allow no explanation. Explanations and appeal arguments are bounded
to 2000 Unicode code points, note/public reasoning to 10000; NUL is rejected.
Server normalization and SQL CHECK constraints agree on these limits.

An open Case is unique per target revision. Separate reporters create separate
Complaints in that Case. The same reporter/target is lifetime unique, regardless
of reason, retry or closure. An identical duplicate returns the existing record;
a changed duplicate payload conflicts. Reports cannot be withdrawn.

After resolution, a different reporter on the same current revision creates a new
Case linked by `previous_case_id` to the most recently resolved Case of that target
(ordered by resolution time, creation time and ID). The old Case and Decision are
untouched. The same reporter/target lifetime duplicate still returns its original
record, even when a successor exists. Later reporters join the successor while it
is open. Repeated resolutions form a chain of explicit predecessor links.
The link is immutable; a self-FK and insertion guard bind it to the same content
unit. A same-revision predecessor must be resolved. Protected reviewer Case reads
include the link; participant/public projections do not expand.

A newer revision always gets its own target and Case immediately, including when
an earlier revision's Case is open. If no same-revision resolved predecessor exists,
it links to the latest created Case of that same post or topic title (creation time,
then ID). The previous Case, Decision and evidence are untouched. A post and its
topic title never share this predecessor chain. Storage retains its partial
open-target unique index.

New reports are limited to 10 per rolling 10 minutes and 50 per rolling 24 hours
per authenticated actor. Under the existing actor-row mutex, persisted immutable
reports and database statement time determine both budgets and the earliest retry.
The reporter/time index bounds this lookup; there is no process-local counter.
Exact replay and lifetime duplicates return before spending budget, rejected writes
roll back, and concurrent submissions cannot over-admit. HTTP returns 429 with
`Retry-After`; no sanction or forum-write cooldown is applied.

Topic context exposes separate title and post report forms in English, Russian and
Hebrew. They capture the observed revision and a fresh operation nonce on opening,
retain input/nonce for retry, and show inline confirmation without navigating away.
Other requires explanation; the remaining reasons allow it. Stale revisions receive
a conflict instead of silently reporting the newer text. Known authorization/storage
availability failures fail closed with 503; unexpected errors still propagate.
Queue priority, manual override and expiring reviewer presence are implemented below.

## Open Queue and triage (Package 3)

The first Complaints group at `/:locale/attention?mode=complaints&group=group1`
is the open-Case Queue. `forum.complaint.review` independently admits it and the
header Attention link; Signals or Security permissions do not imply this capability,
and complaint review does not grant their queues. Package 6 implements the independent protected Appeals queue;
Package 5 implements the resolved History group. Every private loader/action independently checks the current
session and effective permission; presentation flags are not authority.

One SQL statement aggregates all eligible open Cases, counts independent reports,
summarizes all eight reasons and first/latest report times, and returns a bounded
25-Case page plus one lookahead. Its total counts every eligible Case, including on
empty/out-of-range pages; it is never derived from the page. Ordering is effective
priority descending, first report time ascending, then Case ID. Offset pages are
bounded to 0–10000; concurrent submissions/priority changes can move Cases between
requests, so pagination does not claim a cross-request snapshot.

Automatic priority is the maximum of the **current persisted global reason weights** of
all reports in the Case. Initial/default values are:

| Priority | Reasons |
| --- | --- |
| Low (1) | Spam / advertising, Other |
| Normal (2) | Harassment, Impersonation |
| High (3) | Threats, Fraud / phishing, Malicious content, Personal data |

`/:locale/attention/complaints/settings` is a real localized read/edit form for all eight
weights, each Low / Normal / High. Both read and write independently require current
`forum.complaint.priority.manage`; Case review alone does not grant settings access.
Initial grant is built-in admin only; custom roles and per-user overrides use the existing
authorization model. The Attention header entry admits management-only actors and sends
them to settings without querying Cases. Reviewers with management permission also get a
settings link in Complaints. Management does not grant Case, Signals, Security or admin
shell admission.

The domain-specific singleton `forum_complaint_priority_settings` stores the complete
JSON weights and a positive version. SQL and service validation require exactly all eight
known reasons and integer levels 1–3. One atomic full-map UPDATE compares the expected
version and advances it; concurrent/stale saves (including a retry after an acknowledged
or ambiguous successful commit) return 409. Reload settings to inspect current values
before saving again. A failed command cannot partially change the map. There is no
process-local cache, generic settings framework or automatic history rewrite.

Queue/triage aggregate the persisted weights in their single read snapshot; existing and
new open Cases use the updated maximum and ordering on the next read. Settings changes
leave reports, Case versions/overrides and immutable complaint events untouched; they do
not create admin History events. These are current configuration values, not a historical
priority record. Runtime ACL is SELECT/UPDATE only; migration seeds the singleton.

Report volume never increases priority by itself. A reviewer may choose any of the
three levels or return to Automatic. The nullable override persists when later
reports arrive; clearing it uses the current automatic maximum. Priority affects
processing order only, never a decision or sanction. The existing actor mutex,
Case row lock, expected version and operation fingerprint/replay protect overrides.
Each accepted command atomically advances Case version and appends an immutable
`priority-changed` event retaining the chosen override (null means Automatic);
event failure rolls back the change. Resolved Cases reject new overrides.

Open Queue rows link directly to full Case review at `/:locale/attention/complaints/:caseId/review`.
The separate `/:locale/attention/complaints/:caseId` route is the protected open-only
triage view: it provides a bounded summary, a topic/post context link and a priority control. Context includes bounded current topic title and reported-revision excerpt
with source-locale metadata. Registered source direction determines block `dir`;
`und` or unknown direction falls back to `auto`, independently of UI locale.
It does not expose report explanations, reporter IDs,
notes, Decisions, evidence downloads or Quick actions. Package 4 exposes them only through protected full Case review. Queue projection never joins reporter accounts, even if the
actor also has the separate identity-read permission.

The triage view renews supplemental activity by authenticated same-origin POST every
30 seconds while visible. `(case, reviewer)` rows expire after 90 seconds of database
time. Multiple reviewers may renew simultaneously; activity changes neither Case
version nor ownership. Only a boolean "other reviewers active" is projected, excluding
the viewer. Hiding/leaving the view sends a best-effort expiry; lost requests, crashes
or abandoned tabs still expire without a cleanup job or writes on GET. Permission
revocation prevents renewal on the next request; any existing indication expires
within its lease. No assignment or exclusive lock exists. Expired rows are ignored,
not interpreted as permanent activity.

Priority/activity writes bound URL-encoded input to 4096 bytes and derive actor/Case
from the session and route. Both commands also require the form’s `expectedUserId`
to match the authenticated reviewer before writing; it is not a source of authority.
Document/data responses are private/no-store. Known dependency
failures fail closed as 503, distinct from 401/403/404/409; unexpected errors propagate.
Activity is supplemental and cannot block authorized triage. No Signals/Security, ordinary admin History, notifications or appeals behavior is added by Package 3.


## Full Case review, notes and initial Decision (Package 4)

The protected `/:locale/attention/complaints/:caseId/review` view is available for both
open and resolved Cases. The open Queue links directly to it; the existing triage
priority route remains separate. Protected Case context and retained-only evidence
resources require a current authenticated `forum.complaint.review` capability on
every request. The queue and public topic loader never expose reports or notes.

The read-only repeatable-read projection separates the immutable reported revision
from current source and topic context, and bounds reports, notes and retained
attachment metadata independently to 50 items per page plus lookahead. Context is
paged independently at 25 messages, retaining original post ordering and permanent
numbers. Out-of-range pages retain correct independent totals. A protected context
resource checks Case-to-topic membership before disclosing a full message.
Cross-request pagination does not promise a stable snapshot.

Reporter identity remains absent from ordinary SQL and payloads: only an actor
with both `forum.complaint.review` and `forum.complaint.reporterIdentity.read`
receives separately selected reporter IDs and display names. Email and session
fields are never selected. Help duplicate pending appeal identity is selected only
with the separate current `forum.helpDuplicate.manage` permission. Moderator-note
authors and content authors are not reporter identities.

The retained-evidence download route validates the Case/asset membership before
retrieving the private storage key. The key never enters a response; bytes are
delivered only as `application/octet-stream` with attachment disposition,
`nosniff`, sandbox and private/no-store. Missing foreign assets return 404;
known storage unavailability returns 503. Public attachment access remains unchanged.

A Case POST accepts one of `note` and `decision`, with same-origin/session
authorization, strictly validated URL-encoded fields and a 256 KiB request limit.
Both forms bind `expectedUserId` to the current reviewer; a changed account is rejected
before the write. The domain commands `addNote` and `decide` remain authoritative:
trimmed text, NUL rejection and up to 10000 Unicode code points; operation-key
replay, actor/Case locks, expected-version Decision CAS and atomic event/Case updates.
Notes are append-only and permitted after resolution. Decisions store a single
`confirmed | not-confirmed` result separately from administrative measures;
Package 5 adds transactional initial Decision result notifications; sanctions are never triggered. Decision drafts keep the reviewed
version until a deliberate acknowledgement of a changed Case, and form retries
retain their operation nonce. After a definite first-attempt refusal, accepting
a newly reviewed Case version retires that attempt and its response together.
It keeps the draft and sends nothing; the next deliberate submission has a
fresh operation ID. An uncertain write, including one whose replay was refused,
cannot be replaced this way.

The Note, Decision, priority, participant Appeal and Resolve Appeal submit controls
require a ready client handler. Admitted staff forms prepare on mount; the
participant Appeal prepares on editor focus. Nothing is sent during preparation.
One accepted submit captures the current fields and an operation ID together.
Only a matching reply confirms it, not a refreshed Case or a pending appeal.
An unconfirmed command has an explicit retry of the original packet, including
its unchanged version and operation ID, independent of the currently displayed
fields. It is available only in that mounted, admitted command scope. Loss of
eligibility retires the packet without converting a readback into a receipt.
If that form returns without a receipt, a separate fresh view can be opened
explicitly; the unresolved command is not silently turned into a new operation.
No command is queued or automatically retried. These
rules do not change the initial complaint form, permissions or Case version checks.

The Case reuses shared `TopicQuickActions` descriptors and existing canonical
`/:locale/topics/:topicId` admin/Help mutations, with an opt-in private inline
success transport that avoids navigating away. Normal topic forms retain redirect
behavior. The inline forms bind the action to the reviewer shown the Case; the
canonical handler verifies that account, current permission, ownership, state and applicable CAS. These actions are not Complaints Decisions and do not
write Complaints notes, reports or outcomes. Only already implemented AP-05 actions
are displayed. Resolved Case links are not a History UI.

## Resolved History and notifications (Package 5)

Only resolved Cases appear at `/:locale/attention?mode=complaints&group=group3`.
Reviewer History requires fresh `forum.complaint.review` and returns a bounded
25-Case page, independent total and lookahead, newest resolution first. Rows
contain SQL-bounded immutable reported-revision excerpts (500 characters before
loader serialization), source locale, initial outcome,
resolution time and independent reporter count. Protected full review remains
separate and works for both open and resolved Cases.

`/:locale/attention/complaints/:caseId/history` presents the immutable complaint
event stream for one resolved Case, 50 events per page with separate total.
Events cover report submission, priority overrides, notes, initial Decision,
recorded review starts, and already-persisted Appeal submission/resolution
(including explicit stored side and ordinal).
Appeal events show their recorded argument, side, ordinal and localized review result,
not a recomputed effective Decision. Later notes do not change Case resolution.
The event projection does not expose operation keys/fingerprints. Submitted
and appealed actors are not presented as generic moderators; reporter/appellant
identity is selected only with both reviewer authority and the separate
`forum.complaint.reporterIdentity.read` permission.

An authorized activity POST appends one immutable `review-started` event when
a reviewer goes from inactive/expired to active. Normal 30-second heartbeats
within an active 90-second lease add no events. The lease and event are written
transactionally, do not increment Case version, and do not assign/lock a Case.
Old visits cannot be reconstructed. No end timestamp, duration or historical
automatic-priority value is inferred from current mutable state.

The protected History group and unified inbox reject unknown or duplicate
application query keys and invalid pagination with 400; Framework-owned
single-fetch query metadata is excluded using the normalized loader URL.
The existing unified `forum_reply_notifications` persistence and forum inbox
now support typed `complaint-decision` rows without fictional post/actor fields.
A forward migration `0054` adds the Decision FK, strict per-kind shape CHECK,
recipient+Decision deduplication and idempotent backfill for already-persisted
initial Decisions using original Decision timestamps. Every initial Decision
transaction creates one notification per distinct actual Case reporter and
the affected content author; the same person in both roles receives one row.
Fanout shares the Decision/Case/event transaction, so failures roll back the
whole command and exact successful replays do not create duplicates or reset
`read_at`. Existing reply/mention producers and their data constraints remain.

`/:locale/notifications` remains the only inbox. It includes a mixed-kind
unread-first 50-item page with independent total/unread count (all kinds), idempotent
recipient-owned mark-read and old topic/post links for reply/mention. The shared
open/read POST accepts only bounded (4096-byte) URL-encoded input with exactly one
intent=open and one bounded notification ID; duplicate/unknown fields, other encodings
and oversized bodies fail before any notification storage mutation. A Decision
notification opens `/:locale/complaints/:caseId/result`, which independently
checks the authenticated viewer's affected-author or reporter membership.
The initial notification records the immutable Decision. Its destination displays that
Decision alongside the current effective outcome, Appeal statuses and the viewer’s
eligibility, as described below. Other reporters, notes, complaint details, event
actors and administrative history/sanctions stay private. All these routes
and response/error boundaries use `private, no-store`.

Package 6 adds participant Appeal submission and result display, an independent
Appeals review queue, effective-outcome policy and Appeal-result notifications.
The initial Decision and its notification remain immutable and distinct from the
effective outcome after resolved Appeals. Without a real
Case-to-administrative-action fact, neither the notification nor the result
claims that measures were taken or that no measures occurred. Shared Admin
Quick actions and their Admin History stay in their own authorized domain.

## Transactions and replay

Submission serializes on content, then actor (`FOR NO KEY UPDATE`, compatible with
FK KEY SHARE), then Case. Target creation is serialized by the content lock and
protected by unique constraints; immutable targets need no extra UPDATE privilege.
Other commands take actor then Case, never Case then actor. Asset references take
the existing active-ref lock in stable asset order. Locks are transactional, not
advisory or long-lived moderator locks.

Each accepted command appends a typed event with a private actor/operation key and
SHA-256 input fingerprint. Same-operation identical retries return the recorded
entity; changed retries conflict. Lifetime duplicate reports can return their
existing record without an additional event. Counts are independent reporters, not
votes. Additional reports and notes advance Case version. Resolution compares the
expected open Case version and atomically inserts Decision, closes Case and records
event. A deferred owner-matching FK ensures a resolved Case has its own Decision.
There are no implicit sanctions or after-commit notification promises.

Timestamps use database statement time after lock acquisition. Failed evidence or
event persistence rolls back the whole command. Unknown transport/commit failures
are propagated; callers may retry the same operation key, never blindly create a
new command. The submission adapter classifies known dependency failures;
arbitrary database/programming errors must not become empty data or permission denial.

## Permissions and projections

The existing DB-backed PermissionResolver and role/user overrides remain authoritative.
All five complaint keys have real server service capabilities:

| Key | Authority | Initial grants |
| --- | --- | --- |
| `forum.complaint.create` | Submit a report | user, moderator, admin |
| `forum.complaint.review` | Case read, note, initial decision | moderator, admin |
| `forum.complaint.priority.manage` | Read/change global reason priorities | admin |
| `forum.complaint.reporterIdentity.read` | Additional identity projection on an otherwise accessible Case/Appeal | None |
| `forum.complaint.appeal.review` | Read relevant appeal Case and resolve Appeal | moderator, admin |

These are initial grants, not role-name checks. The identity key is explicitly
excluded from the built-in admin seed; access managers can grant it separately.
Identity permission alone does not grant Case access. Help/Security/admin-action
permissions do not imply complaint permissions. Role grants, custom roles and user
`allow | deny | inherit` changes apply on the next service call/request.

Case and Appeal reads derive both the required review permission and the additional
identity flag from one internally consistent effective-permission snapshot. The
ordinary authorization capability creates a fresh resolution handle per operation,
even when the capability is reused between service calls. The Hyperdrive adapter
retains its request-local snapshot; a new request creates a new capability. Neither
path combines separate permission reads across committed authorization states.

Ordinary reviewer SQL selects no reporter/appellant account fields. Elevated SQL
explicitly joins the identity projection only after the separate permission check.
Reports expose report ID/reason/explanation/time; events expose ID/kind/time, not
actor/operation/fingerprint. Appeal projection omits appellant identity by default.
Content authors and moderator-note authors are distinct from confidential reporters.
Aggregate independent-reporter count is moderation-only. Free-text explanations
can contain voluntarily disclosed names; structured identity is still withheld.

Participant result reads recheck content-author or actual reporter membership and
return Case/Decision IDs, initial outcome, public reasoning, Decision time and the viewer’s
own author/reporter flags. The same projection includes the effective outcome, remaining
slots, pending status and eligibility. For each Appeal it shows side, ordinal, status and,
when resolved, outcome, public reasoning and time. The argument is included only for its author.
Participant reads never
return other complaints, moderator notes, reporter list, private history or sanctions.
Future response serialization/cache handling must preserve `private, no-store`.
Case reports/notes/events are independently paginated in bounded pages of 50; evidence
metadata is bounded with an explicit has-more indicator. There is no unbounded queue.

## Appeals: Package 6 workflow and policy

The initial Decision remains immutable. The effective outcome is derived in ordinal
order from the initial outcome and resolved Appeals: `upheld` retains the current
outcome and `overturned` reverses it. When effective outcome is `confirmed`,
the affected author is eligible to appeal; when `not-confirmed`, any actual
reporter in the Case is eligible. A reporter may submit again if reporter-side
eligibility persists. The three ordinal slots belong to the initial Decision,
not to any individual participant; only one pending Appeal is allowed at a time.

Each Appeal submission checks authenticated Case participation, current eligibility,
pending status and quota under the existing transaction/Case-lock and command replay
boundary. Matching exact-operation retries return the prior result without consuming
a slot; changed replays conflict. The forward migration `0055` enforces unique
pending Appeals per Decision and extends the common inbox with an Appeal-result kind,
FK/recipient dedup and historical backfill. Appeal resolution persists
`upheld | overturned` and creates one notification for each distinct affected
author/actual reporter in the same transaction. Existing read state is not reset
by replay or backfill.

Participants use their protected `/:locale/complaints/:caseId/result` page to
inspect initial and effective outcomes and submit a currently eligible Appeal.
The page must not disclose identities of other reporters, internal notes or
administrative sanctions. The unified notifications inbox links Appeal results
to that same participant-authorized Case result surface.

The Complaints Appeals group at `/:locale/attention?mode=complaints&group=group2`
is an actual pending-Appeal queue, separate from open Case Queue and resolved
History. Its admission, header route and protected Appeal review/context/evidence
resources independently accept `forum.complaint.appeal.review` without requiring
`forum.complaint.review`. Reporter identity is additionally projected only with
`forum.complaint.reporterIdentity.read`. Resolution uses the existing authoritative
Appeal command and CAS/replay boundary. A reviewer other than the initial
Decision reviewer is preferred, not mandatory; review never deadlocks merely
because the same moderator is the only eligible reviewer.

## Verification and external boundary

New migrations are forward-only and update schema/journal/snapshot, structural manifest
and repository web ACL contracts. For affected behavior, verify the path from submission
and Case grouping through Decision, Appeals, History and inbox. Include fresh permissions,
reporter identity and retained attachment access, evidence after edits, independent
pagination/counts, and separation from canonical Admin Quick actions and History.

Use an isolated PostgreSQL 17 and a local Worker for the cases that depend on persistence
or HTTP. Verify session and authorization revalidation, protected-resource responses,
and applicable EN/RU/HE rendering; record any required case that cannot be completed.
A local unavailable response without an R2 binding does not establish real R2 delivery.
Repository ACL changes are not external GRANTs. External DB/GRANTs, OAuth, providers,
buckets, and deployment require their own authorization and environment evidence.
[Historical Package 7 verification](https://github.com/iliya1947/vico-control/blob/main/archive/docs/PROJECT_HISTORY/PROJECT_HISTORY_09.md)
does not count as evidence for the current revision.
