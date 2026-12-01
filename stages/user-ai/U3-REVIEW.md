# User AI U3 — Coordinator Review

## Checkpoint 1 — exact head 76dd67c

Reviewed exact head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.  
Accepted U2 base: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.  
PR: #410, branch `feature/user-ai-u3`.

Итог: **HOLD**.

Business-Мира завершила полный доступный U3 review до конца до формирования handoff: весь diff 43 files, projection/document/index code, migration/schema/manifest/grants, trigger/writer closure, lifecycle/concurrency/backfill/cleanup, Help/Search fallback, provider boundary, actual PostgreSQL 17/pgvector database suite, generic/regression acceptance и обе available attempts main checks. Проверка не остановлена после первого finding или первого CI failure.

## 1. Scope / diff

#410 остаётся stacked прямо на accepted U2. На reviewed head 4 commits / 43 changed files.

U3 implementation surfaces:

1. `db/forum-retrieval-source.ts`;
2. `db/forum-retrieval-document.ts` + tests;
3. `db/forum-retrieval-index.ts`;
4. `db/forum-retrieval.ts`;
5. `db/schema.ts`;
6. migration `drizzle/0079_forum_retrieval_index.sql` + snapshot/journal;
7. PostgreSQL integration tests;
8. production schema manifest/runtime privilege probes;
9. 23 workflow PostgreSQL service-image changes to `pgvector/pgvector:0.8.2-pg17-trixie`.

No U4 hybrid Search/Consultant wiring, no U5 real provider/external inference and no production rollout were added.

## 2. Full source review

### Projection / document

Reviewed bounded source query and document shaping.

1. topic/title/post revisions are current owner-matched revisions in one PG statement;
2. hidden topics are excluded;
3. hidden posts are excluded from selected evidence;
4. selected evidence is bounded: root question, visible selected answer and at most four visible replies;
5. tags use an over-limit sentinel and document builder rejects incomplete >10 inventory;
6. embedding input is byte-bounded and contains no durable raw source text;
7. suspicious obvious credential/contact evidence fails closed to lexical fallback;
8. fixture provider is restricted to local `fixture:*` model IDs; no external egress exists in U3.

### Lifecycle / lease / concurrency

Reviewed complete `ForumRetrievalIndex` flow.

1. backfill is bounded/keyset and uses canonical row locking;
2. work claims use `SKIP LOCKED`, bounded attempts and leases;
3. provider invocation is outside the DB transaction;
4. completion locks the exact lease/generation and re-reads current canonical evidence before CAS;
5. stale/late completions cannot restore a previous generation;
6. hide clears semantic readiness immediately; restore is lexical-current before regeneration;
7. identical bounded input may reuse embedding only after fresh canonical signature/digest checks;
8. cleanup/reconcile are bounded.

### Writer closure / migration / grants

Reviewed `0079_forum_retrieval_index.sql`, Drizzle schema and privilege contract.

1. topic title, topic visibility, selected answer, post create/revision/visibility/move/delete and topic-tag membership paths invalidate the derived generation through fixed triggers;
2. security-definer trigger uses fixed qualified relations, exact TG_RELID guard, locked `pg_catalog, pg_temp` search path and no dynamic SQL;
3. PUBLIC function EXECUTE is revoked;
4. old web binaries do not require direct retrieval-index authority for canonical writes;
5. web runtime gets only required INSERT/SELECT/UPDATE on the derived table; DELETE and direct invalidation-function EXECUTE remain denied;
6. hard topic deletion remains FK-cascade derived cleanup;
7. accepted migrations through 0078 were not modified.

### Lexical fallback / stage boundary

`ForumRetrievalService` delegates forum and Help fallback to existing canonical readers without changing their rank/corpus/visibility semantics.

Absence of U4 hybrid/semantic query orchestration is **not** treated as a U3 defect: current accepted stage assignment leaves Search/Help/Consultant semantic orchestration to U4.

## 3. U3-F01 — OPEN: privileged Help moderation state crosses the public projection boundary

Confirmed source defect.

`db/forum-retrieval-source.ts` declares:

```ts
moderationStatus: "needs-review" | "outdated" | null
```

and directly projects `forum_posts.solution_moderation_status` into `PublicRetrievalSource.posts[]`.

The canonical public presentation contract is stricter:

1. `outdated` is public;
2. `needs-review` is hidden from an ordinary public reader;
3. `needs-review` is shown only with solution-moderation permission.

This is already asserted by `app/forum/public-read.test.tsx` and implemented in `app/forum/views.tsx`.

Therefore the server-side type named `PublicRetrievalSource` currently contains a permission-protected moderation fact. It does not enter the current U3 embedding parts and is not currently sent to an external provider, but it violates the public projection boundary and creates a future U4/U5 disclosure hazard.

### F01 correction requirements

1. Keep `PublicRetrievalSource` strictly ordinary-public.
2. Do not expose `needs-review` through this projection.
3. Safest bounded correction: remove `moderationStatus` from the retrieval source entirely because no current U3 document/index consumer uses it.
4. If a public moderation field is retained for a demonstrated U3 reason, it may only represent state already public to an ordinary reader (for example `outdated`); `needs-review` must be mapped out before the public projection boundary.
5. Add a PostgreSQL integration regression: seed a public topic/best answer with `needs-review`, read the retrieval projection, and prove the protected status is absent from the projection/serialized result and embedding input.
6. Preserve public `outdated` behavior in canonical forum UI; do not change moderation authorization/presentation semantics.
7. Search the whole retrieval source DTO for any other permission-only/internal fields after correction, not only this property.

## 4. Actual PostgreSQL / pgvector evidence

CI run `46553128905` database job completed **SUCCESS**.

Real disposable PG17 + pgvector evidence includes:

1. clean migrations/constraints PASS;
2. actual `0079` extension/table/function/trigger migration PASS;
3. production schema manifest parity PASS;
4. runtime privilege probes PASS;
5. split-authority web relation provisioning PASS;
6. credential diagnostic/recovery/bootstrap compensation PASS;
7. Worker build and split-Hyperdrive smoke PASS;
8. Better Auth Complaints HTTP smoke PASS;
9. AccountState late-deactivation smoke PASS;
10. protected Owner resource/alias smoke PASS.

Database Vitest result: **125 files / 2016 tests PASS**.

U3-specific evidence:

1. `tests/database/forum-retrieval-index.test.ts`: **13/13 PASS**;
2. `tests/database/forum-retrieval-source.test.ts`: **3/3 PASS**.

Thus migration execution, pgvector availability in the disposable fixture, manifest hashes, trigger/lease/CAS/backfill behavior and tested runtime grants are independently proven on the coordinator runner.

## 5. Generic / regression acceptance

All actually executing exact-head acceptance runs completed **SUCCESS**; no active/failing acceptance remains.

PASS includes:

1. User AI U2 Consultant;
2. Forum Structure whole-feature;
3. AUTH-02b;
4. AUTH-05;
5. AP-10;
6. SA-01;
7. SA-03;
8. SA04-J12/K5/L3/M2/N/S;
9. SA05;
10. SA06;
11. SA07;
12. SA08;
13. Topic Watch;
14. Topic Bookmarks;
15. Own topic title;
16. Personal Mute/Block;
17. Manual PR controls.

## 6. Main checks instability — checkpoint evidence gap, not a confirmed U3 source regression

The exact-head CI run does **not** have a clean `checks` conclusion.

### Attempt 1

Job `142321363847`:

- Lint PASS;
- Typecheck PASS;
- Test: 3439 PASS / 1 FAIL;
- failure: `app/settings/shell.test.tsx:215`, stale registration-policy 409 UI expected the transient conflict message.

Both `app/settings/shell.test.tsx` and `app/routes/settings-forum.tsx` have the **same Git blob SHAs as accepted U2**. U3 changes neither surface.

### One diagnostic same-head rerun

Job `142324379473`:

- the previous `app/settings/shell.test.tsx` file passed **9/9**;
- Test again ended 3439 PASS / 1 FAIL, but at a different unchanged test:
  `app/forum/content-generation-navigation.test.tsx:155`,
  `does not attach an old page in-flight result to the newly navigated page`;
- its test blob and `app/forum/content-generation-controls.tsx` production blob are also identical to accepted U2.

Therefore there is no reproduced causal U3 regression in either unrelated feature. The two attempts instead expose nondeterministic existing unit-suite scheduling/timing. No unrelated Settings or content-generation correction is assigned to Ada under U3.

However, because Test failed in both attempts, downstream `Build`, `Build UI preview`, `Validate migration metadata` and `Verify Drizzle schema parity` steps in the `checks` job were skipped. U3 cannot receive coordinator PASS until a later exact-head full checks job reaches those steps successfully.

Do not spend another rerun on this HOLD head. The F01 correction creates a new exact head; Business-Мира will run the normal full checkpoint there.

## 7. Production pgvector installation prerequisite

Specific unresolved rollout fact, outside this intermediate U3 execution:

**Информация не проверена:** может ли текущий production role `vico_forum_migrator` с его фактическими Neon role memberships выполнить first-time `CREATE EXTENSION vector`.

Evidence:

1. repo production contract requires the migrator itself to be non-superuser;
2. latest accessible prior production migration evidence showed no extra configured migration-role memberships;
3. pgvector v0.8.2 `vector.control` does not mark the extension `trusted`;
4. PostgreSQL 17 requires superuser for an extension with default `superuser=true` unless it is trusted;
5. Neon documents `CREATE EXTENSION vector` availability, but the checked primary documentation does not establish permission for this project's separate least-privilege migrator role.

This is a production/U6 prerequisite. Do not broaden production privileges, add managed-role membership, or perform a production migration in U3 without owner authorization.

Primary references checked:
- https://www.postgresql.org/docs/17/extend-extensions.html
- https://www.postgresql.org/docs/17/sql-createextension.html
- https://raw.githubusercontent.com/pgvector/pgvector/v0.8.2/vector.control
- https://neon.com/blog/building-a-rag-application-with-llama-3-1-and-pgvector

## 8. Decision

U3 checkpoint 1: **HOLD** on exact head `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.

Correction owner: Ада.

Required U3 correction is bounded to **F01 public-projection privacy boundary** plus complete source-level recheck of its class.

Do not:

1. modify unrelated Settings/content-generation code to chase the two nondeterministic CI failures;
2. add U4 hybrid Search/Consultant wiring;
3. add real provider/Workers AI/external egress;
4. alter production role memberships or run production migration;
5. merge #410;
6. start U4.

After Ada hands one stable correction head, Business-Мира repeats the full exact-head U3 checkpoint: source review, full CI, actual PG17/pgvector database suite and applicable acceptance.


## 9. Supplemental exact-head evidence — U3-F02

The previous checkpoint text classified the two different unit-suite failures as nondeterministic and did not assign an unrelated correction. That classification is **superseded for the content-generation test** by later same-head coordinator evidence.

Reviewed exact head remains `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`; #410 did not move.

### Repeated main-checks failure

A fresh coordinator CI run `46555309004` / #10071 executed on the same exact U3 head.

Results:

1. migration-history guards PASS;
2. Lint PASS;
3. Typecheck PASS;
4. Test FAIL;
5. database job PASS fully;
6. all actually executing exact-head generic/regression acceptance PASS;
7. no active acceptance runs remain.

The Test failure is the **same test and same observable assertion** as the prior diagnostic attempt:

- file: `app/forum/content-generation-navigation.test.tsx`;
- case: `does not attach an old page in-flight result to the newly navigated page`;
- observable failure: current-page `translationRequesting` is absent when the test performs its synchronous assertion after resolving the old-page promise;
- suite result again: 3439 PASS / 1 FAIL.

Thus this is now reproduced twice on the unchanged exact head. It is no longer valid to classify this specific failure as a one-off nondeterministic event.

### U3-F02 — OPEN: existing test synchronizes on submission side effect, not rendered current-page state

U3 does not modify either:

- `app/forum/content-generation-navigation.test.tsx`;
- `app/forum/content-generation-controls.tsx`.

Source diagnosis of the existing test:

1. after navigating to topic 2, the test waits only until the action callback appends the new identity to the plain `submissions` array;
2. production `ContentGenerationManager` separately performs React state update `setAutomaticFeedback(... requesting ...)`;
3. observing the action callback does not prove that the new-page `translationRequesting` state has committed to the DOM;
4. the test then resolves the old-page promise, awaits only one `Promise.resolve()`, and synchronously requires `translationRequesting`;
5. under the full suite this ordering reproduced twice.

This evidence does **not** justify a production content-generation change. The bounded correction is test synchronization while preserving the original race/lifecycle contract.

### F02 correction requirements

1. Keep `app/forum/content-generation-controls.tsx` production behavior unchanged unless new independent source/runtime evidence proves a production defect.
2. In `app/forum/content-generation-navigation.test.tsx`, after observing the new topic-2 submission, also wait for the new page's rendered `translationRequesting` state before resolving the old topic-1 promise.
3. Resolve the old promise through React Testing Library/Vitest supported async synchronization (for example `act` plus a rendered-state wait), not a single bare `Promise.resolve()`.
4. Preserve the substantive assertions:
   - the old topic-1 `unavailable` result must not appear on topic 2;
   - topic 2 must remain in its current requesting state until its own promise resolves;
   - after the topic-2 result resolves, `translationPending` must appear.
5. Do not skip the test, remove the old-response isolation assertion, add arbitrary sleeps, or broaden production code.
6. Recheck the complete navigation-lifecycle test file for the same callback-vs-render synchronization assumption, not only the failing line.

## 10. Updated correction package and decision

Checkpoint decision remains **HOLD** on exact head `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.

The correction owner remains Ада, but the bounded package is now:

1. **U3-F01** — public retrieval projection privacy: protected `needs-review` moderation state must not cross `PublicRetrievalSource`.
2. **U3-F02** — existing content-generation navigation test must synchronize on the new page's committed rendered state, without changing production behavior.

All other checkpoint conclusions remain:

1. actual PostgreSQL 17 + pgvector database job PASS;
2. U3 migration/manifest/privilege/lease/CAS/backfill integration evidence PASS;
3. all actually executing exact-head generic/regression acceptance PASS;
4. no additional confirmed U3 production defect found in the completed 43-file source review;
5. Build/UI preview/migration-metadata/Drizzle-parity in the main checks job remain unproven on this head because Test fails first;
6. the correction head must obtain one normal full checks + database PASS;
7. U4 remains blocked;
8. #410 remains draft and must not be merged.

Production pgvector installation prerequisite from section 7 remains unchanged and outside this correction.


## 11. Checkpoint 2 — exact head 83cf9239: HOLD, U3-F03

Reviewed exact head: `83cf92398ffb644b1345f1e97aca6d8e582036d9`.  
Parent HOLD head: `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.  
Accepted U2 base remains `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.

Итог checkpoint 2: **HOLD**.

Correction delta is exactly one commit / four files:
1. `db/forum-retrieval-source.ts`;
2. `db/forum-retrieval-document.test.ts`;
3. `tests/database/forum-retrieval-index.test.ts`;
4. `app/forum/content-generation-navigation.test.tsx`.

### Source re-review

1. F01 implementation removes solution-moderation status from the SQL JSON projection and `RetrievalSourcePost`; nested posts are explicitly allowlisted to id/revisionId/sourceLocale/excerpt/kind. No production moderation presentation/authorization change was introduced.
2. F01 real-PG regression uses the canonical Help moderation writer, checks both retrieval scopes, serialization/document/provider parts/ready evidence, and keeps canonical `outdated` state outside the narrower retrieval projection.
3. F02 is test-only. Both navigation tests now wait for page-scoped rendered `translationRequesting` before resolving deferred results and use async RTL `act`; production `content-generation-controls.tsx` is unchanged.
4. No additional production defect was found in the four-file correction delta or its direct dependencies.

### Coordinator runtime evidence

Two main CI runs were created on the same exact head:
- `46566269799` / #10081;
- `46566292393` / #10082.

Both reproduce the same blocking TypeScript error in `checks`:

```text
tests/database/forum-retrieval-index.test.ts(215,65):
TS2339: Property 'solutionModerationStatus' does not exist on type 'ForumThreadPost'.
```

The failing expression reads `solutionModerationStatus` directly from `readTopicPage(...).posts.find(...)`. `ForumThreadPost` is the public union `ForumVisibleThreadPost | ForumHiddenThreadPost`; the hidden tombstone intentionally has no moderation/body/author fields. The test knows its seeded answer is visible, but TypeScript is not narrowed by the `find` predicate on id alone.

This is a **test-only compile defect**, not evidence to widen the public union or change production readers/presentation.

Database jobs on both main CI runs completed SUCCESS. On run `46566292393`:
1. PostgreSQL 17 + pgvector suite: **125/125 files, 2017/2017 tests PASS**;
2. `tests/database/forum-retrieval-index.test.ts`: **14/14 PASS**, including the new F01 moderation-privacy regression;
3. `tests/database/forum-retrieval-source.test.ts`: **3/3 PASS**;
4. runtime privilege/provisioning and database-side build/smokes PASS.

All actually executing connected acceptance from the coordinator cycle completed SUCCESS, including User AI U2, Forum Structure, AUTH-02b/05, AP-10, SA01/03/04/05/06/07/08, Watch, Bookmarks, Own title and Personal filters. The later `Manual PR test controls` failure is orchestration-only: a duplicate consume-label event attempted to remove an already-consumed `run:ci` label and received HTTP 404; it is not a product/test failure.

Because main `checks` stops at Typecheck, the corrected React navigation tests, Build, UI preview, migration metadata and Drizzle parity are **not proven on this head**.

### U3-F03 — OPEN: new F01 regression does not typecheck against the public post union

Correction owner: Ада.

Required bounded correction:
1. In `tests/database/forum-retrieval-index.test.ts`, narrow the found answer to a visible post before reading `solutionModerationStatus` (for example, explicit guard against missing/`kind === "hidden"`), or use an equivalently type-safe assertion that preserves the same runtime proof.
2. Do **not** widen `ForumThreadPost`, add moderation fields to hidden tombstones, weaken TypeScript, or change `readTopicPage`/production UI to satisfy the test.
3. Preserve the real canonical-writer proof that `needs-review` is actually stored before proving it is absent from retrieval projection/provider/index evidence.
4. Recheck the complete new F01 regression for other accesses that assume visible-post-only fields without narrowing.
5. Re-run the full U3 source-level author self-check on the resulting exact head. Ada does not launch/analyze CI or acceptance.

F01 source correction and real-PG behavior are supported by coordinator evidence, but U3 remains HOLD until one correction head obtains normal full main checks + database and applicable acceptance. F02 runtime remains pending because Typecheck prevented the main test suite from starting.

No U4, no merge #410, no production/provider action. The production first-time pgvector migrator capability remains the unchanged U6 prerequisite.


## 12. Exhaustive correction-1 re-audit after F03 discovery

The coordinator review was continued after discovering U3-F03 instead of treating the first confirmed defect as the end of review.

Scope rechecked:
1. the complete correction commit `83cf92398ffb644b1345f1e97aca6d8e582036d9` against parent `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`;
2. all four changed files in full;
3. direct contracts in `forum-retrieval-document.ts`, `forum-retrieval-index.ts`, `forum-repository.ts`, `content-generation-controls.tsx`, and migration 0079;
4. F01 privacy/currentness/reuse consequences, including the fact that moderation state was never part of sourceSignature/inputDigest or durable embedding input;
5. F02 navigation/fetcher lifecycle, page-scoped render synchronization, late old-result isolation, and absence of production changes;
6. same-class visible/hidden union accesses inside the new F01 regression;
7. correction-scope contradiction search: protected moderation fields, stale raw-row forwarding, sleeps/skips/bare microtask synchronization, removed lifecycle assertions, and unintended U4/U5/production changes.

Result:
- **U3-F03 is the only additional confirmed correction defect found in this exhaustive re-audit.**
- F01 correction itself remains technically consistent with the accepted U3 contract.
- F02 correction remains test-only and preserves the intended navigation lifecycle contract; no additional confirmed F02 source defect was found.
- The second `readTopicPage(...).posts.find(...)` use for the `outdated` assertion is a runtime matcher and does not create the TS2339 access that exists at line 215.
- No further correction finding is being withheld for a later one-by-one handoff.

This does not convert unexecuted downstream checks into evidence; it records the completed independent source/coordinator re-audit. The correction package returned to Ada remains a single package containing U3-F03 plus the requirement to repeat her complete author self-check before the next handoff.


## 13. Checkpoint 3 — exact head d4be17cf: PASS

Reviewed exact head: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.  
Accepted U2 base: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.  
PR: #410, branch `feature/user-ai-u3`.

Итог: **PASS**.

### Independent source review

Correction 2 differs from checkpoint-2 head `83cf92398ffb644b1345f1e97aca6d8e582036d9` by exactly one commit and one file: `tests/database/forum-retrieval-index.test.ts`, 5 insertions / 1 deletion.

The new guard:
1. finds the selected Help answer by id;
2. fails if it is absent or the public tombstone variant `kind === "hidden"`;
3. only then reads `solutionModerationStatus`.

This correctly narrows `ForumThreadPost = ForumVisibleThreadPost | ForumHiddenThreadPost` even though the visible discriminator is optional (`kind?: "visible"`). It does not widen production types, hidden tombstones, repository readers or UI behavior.

The previous exhaustive correction-1 re-audit remains applicable because every other blob is byte-identical. F01 privacy/currentness/reuse and F02 router lifecycle were rechecked again on the final head; no additional confirmed source defect was found.

### Main CI

CI run `46646202176` / #10086 completed **SUCCESS** with both jobs PASS.

Checks evidence:
1. migration-history and privilege guards PASS;
2. Lint PASS;
3. full project Typecheck PASS — U3-F03 CLOSED;
4. unit/jsdom suite: **257/257 files, 3440/3440 tests PASS**;
5. `app/forum/content-generation-navigation.test.tsx`: **2/2 PASS** — U3-F02 CLOSED with the real pinned React Router/RTL/Vitest stack;
6. production build PASS;
7. `drizzle-kit check` PASS;
8. schema-generation parity PASS with no generated Drizzle diff.

Database evidence:
1. real disposable PostgreSQL 17 + pgvector 0.8.2;
2. **125/125 files, 2017/2017 tests PASS**;
3. `tests/database/forum-retrieval-index.test.ts`: **14/14 PASS**, including the actual canonical Help moderation writer privacy regression — U3-F01 CLOSED;
4. `tests/database/forum-retrieval-source.test.ts`: **3/3 PASS**;
5. production schema manifest parity verified for **77 public tables**;
6. runtime privilege positive/negative probes PASS;
7. split-authority web relation provisioning PASS;
8. built Worker / Better Auth / PostgreSQL smokes PASS.

### Connected acceptance

All actually executing exact-head connected/generic/regression acceptance completed **SUCCESS**. No active or failing run remains on the head, including the duplicate label-trigger cycle.

PASS includes User AI U2 Consultant, Forum Structure, AUTH-02b/05, AP-10, SA-01, SA-03, SA04-J12/K5/L3/M2/N/S, SA05/06/07/08, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block and manual PR controls.

### Decision

1. U3-F01, U3-F02 and U3-F03 are **CLOSED**.
2. U3 coordinator checkpoint: **PASS** on exact head `d4be17cf363587c5fe31dffc5db0d648cebcc983`.
3. #410 remains an intermediate stacked draft and is not merged separately.
4. This accepted U3 head is the exact lower-stage base for U4.
5. U4 is unblocked; U5 remains blocked until U4 coordinator PASS.
6. No external provider, production resource, secret or traffic activation is authorized by this PASS.

**Информация не проверена:** whether the actual production `vico_forum_migrator` role, with its real Neon memberships, can perform first-time `CREATE EXTENSION vector`. This remains a U6 production prerequisite and is not a blocker for accepting the bounded U3 implementation.
