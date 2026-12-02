# Stage H — blocker-unblocking correction (Лена)

Implementation: [#415](https://github.com/iliya1947/vico-forum/pull/415).
Stable exact head: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
Accepted G base: `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.
Original H head: `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.

## Corrections

- H-F01: all four raw attachment INSERT statements in DB evidence test and browser seed now supply mandatory `created_at` using now(). Both tables retain original constraints; schema unchanged. Both retained and foreign assets are still seeded.
- H-F02: ordinary DB fixture uses canonical createAuthorizationCapability(PostgresAuthorizationRepository(pool, owner)); no substitute resolver. Same generated UUID is used for initial registration, same-digest replay and different-digest rejection, with explicit equality assertion against returned ID. No type cast or relaxed wire type.
- Additional evidence-fixture blocker found during self-check: native DrizzleForumRepository lacked its fifth ownerUserId constructor argument. Default user grants do not include forum.content.visibility.manage, so setPostVisibility would deny even after H-F01/F02. Supply the fixture's existing exact Owner binding, following browser fixture precedent, and assert the actual hidden=true/visibilityVersion=1/changed=true result. No permission bypass, role changes or production edits.

Commits: `726202a005c34c6b0a3dd098a0167e71e75a4bb8`, `619fbe6434ff1f79caed65f9791d29f42a33d2ad`, `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
GitHub compare against original H head confirms exactly two changed fixture files, 14 insertions/12 deletions; all other H sources unchanged, G base unchanged.

## Correction source / blast-radius self-check

Both changed fixture files and each correction commit patch read in full. Checked actual attachment/post-revision schemas, evidence FK/active-reference requirements, canonical fixture examples, authorization capability and exact-Owner admission, repository constructor and native visibility CAS, session/client/resource/grant setup, deferred starting-domain copy, immutable Case/Decision/Appeal and notification fields.

All ten DB scenarios traced against their actual source paths: five-write standalone parity (semantic UUID and clock normalization, notification dedupe and retained read_at), weights→Automatic and same-Case causal version chain, shared settings conflict vs independent readers, stale/skipped/independent bulk and ABA, extra report and intervening Appeal, receipt-trigger rollback across all five commands, revoked grant/expired delivery, retained evidence after edit/hide with membership/permission checks, same UUID/digest and canonical-step replay, lost COMMIT ACK and subsequent same-command observation. Traced native ComplaintsService/repository, prepare/receipt/causal reconstruction, request lifecycle and transaction failure classification, notification producers, read projections and actual route admissions. Browser H seed/identity and both H flow blocks checked against canonical route field formats, response and evidence boundaries, five native writers, participant Appeal eligibility, preceding F/G fixture consumers and existing fresh OAuth session. Original H source review remains applicable to unchanged implementation files. No further confirmed correction-scope source defect found.

**Информация не проверена:** compiler/typecheck/lint, tests, CI, DB runtime, built Worker/Chromium execution, timing and external behavior. No tests or CI/acceptance launched or analyzed by Lena. This is a fixture-source self-check, not proof that all runtime scenarios pass.

## Handoff

Mira: repeat whole-Stage source/blast-radius review at this stable exact head and only on source-clean result run coordinator checks. Verify that all ten previously blocked DB scenarios execute and both H browser markers are reached; do not treat the correction as a final runtime defect list. Stage I remains blocked until coordinator PASS; no merge or external activation.
