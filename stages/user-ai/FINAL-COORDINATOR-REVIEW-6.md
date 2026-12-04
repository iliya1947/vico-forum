# User AI — final assembled coordinator review 6

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: COORDINATOR PASS.**

Reviewed exact #403 head: **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.  
Current main at closure: **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.  
#403: 104 commits / 137 cumulative paths.

## Completed review scope

1. Exact lineage from review-5 head `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d` to current head is one commit, 5 files, +83/-11.
2. Complete correction delta read. Production changes are limited to:
   - `app/consultant/discovery.server.ts`: NavigationEvidenceCheck result type extended to allow a server-built current replacement;
   - `app/consultant/placement.server.ts`: no-hit final proof can return the current placement rebuilt from the same final native snapshot;
   - `app/routes/consultant.ts`: final boundary consumes true/false/replacement.
3. Changed unit and native-PG regressions read.
4. Reverse consumers and affected invariants rechecked:
   - final `ForumOutputSnapshot` and current disclosure/AP-10 gates;
   - no-hit placement, contextual placement, explicit category browse and Help;
   - discovery/editor/native applicability evidence producers;
   - provider/request-close/final-boundary ordering;
   - client DTO decoder/panel compatibility;
   - previous source-closed F01-R1/F03/F04/F05/F06/F07-R1 classes.
5. Current-main drift checked: no User AI/product/runtime/dependency source change from the author baseline.
6. #403 exact head re-read stable during this review.

## FINAL-F02-R3 correction

The assigned R3 behavior is source-correct on the reviewed head:

1. healthy no-hit late `1 usable section → 0` no longer publishes the stale category;
2. the callback recomputes placement entirely from `snapshot.reader` + `snapshot.restrictions`;
3. with unchanged current authority and create allow, current Help/create (or other current placement result) can replace the stale result;
4. late AP-10/create deny produces read-only placement;
5. authority revoke/output disallow/native-reader failure remains fail-closed through the pre-existing generic public fallback;
6. contextual placement still uses the accepted boolean discard/Home path and does not receive the no-hit replacement;
7. no new retrieval/model call, external I/O, authority lookup, mutation or SQL operation is added inside the final snapshot;
8. source-dependent discovery and Editor checks remain boolean current-evidence checks and cannot turn stale source evidence into a placement replacement.

No other potential source finding remained after the correction/blast-radius/anti-confirmation pass.

## `moreHref` qualification — CLOSED as non-defect

Per the direct owner rule, Business-Мира did not classify the observation independently. Business-Лёва completed the mandatory qualification on the same frozen implementation head; full verdict: [FINAL-MORE-HREF-QUALIFICATION.md](FINAL-MORE-HREF-QUALIFICATION.md).

Verified observation: a healthy no-hit late-`1→0` placement replacement can drop the optional initial same-term `moreHref` Search link.

Business-Лёва verdict: **not a current User AI v1 defect**.

Reason accepted for this review:

1. the required no-hit contract remains positively satisfied by current `no-match` plus an actionable current Help/create placement;
2. D-31 / Product concept / PLAN require ordinary Search as the broader-results surface, but do not require the same-term Search link in every no-hit replacement result;
3. normal found/shortlist and ordinary no-hit flows still preserve the full Search link;
4. the DTO and UI already define `moreHref` as optional;
5. this verdict is limited to the confirmed healthy late-placement replacement and does not weaken D-31 or the ordinary Search capability.

No correction package is created for this observation.

## Exact-head/current-main closure

At closure:

1. #403 remains exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**, 104 commits / 137 paths.
2. Current main is **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.
3. Main drift since the author/review baseline is exactly one added line in `AGENT_LOGIC_ERRORS.md`; no User AI/product/runtime/dependency source changed.
4. No other potential source finding remains after the complete correction-delta, reverse-consumer, blast-radius and anti-confirmation pass.

## Decision

**Final assembled coordinator review 6: SOURCE-CLEAN** on exact #403 head  
`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`.

FINAL-F02-R3 is source-closed. The `moreHref` observation is explicitly qualified non-defect. Previously closed F01-R1/F03/F04/F05/F06/F07-R1 remain source-closed.

The next separate gate is **coordinator CI + applicable acceptance on this unchanged exact head** using the repository's established one-shot `run:ci` / `run:acceptance` mechanism. Runtime results do not retroactively replace this source review.

Only coordinator runtime PASS permits independent whole-feature review by a non-author. Business-Лёва remains ineligible as independent reviewer.

Stage 6 remains inactive. Task #1/#3 remain separate.


## Coordinator runtime gate — PASS

Runtime was launched only after SOURCE-CLEAN, using the repository's established one-shot `run:ci` and `run:acceptance` labels on draft #403. The implementation head remained unchanged throughout.

Exact implementation head: **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.  
Current main after runtime: **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.  
Labels auto-cleared after the gate.

### Main CI

- CI run **#10163 / `47244781965` — SUCCESS**.
- `checks` job `144745135879` — SUCCESS.
- `database` job `144745135631` — SUCCESS.
- Opposite-label duplicate CI #10164 / `47244785243` — SKIPPED by design and is not evidence.

The SUCCESS jobs include the repository's normal lint/typecheck/test/build/schema/migration/database/privilege gate. PostgreSQL logs contain expected negative-probe constraint/permission/timeout errors, but the owning test/probe jobs completed SUCCESS; those log lines are not failures.

### User AI connected acceptance

All four dedicated User AI acceptance workflows executed and succeeded on the same PR head:

1. U2 Consultant connected acceptance #40 / **`47244785465` — SUCCESS**; connected groups completed successfully, including guest/auth/session/native-window/permission-downgrade/RTL coverage.
2. U4 retrieval connected acceptance #16 / **`47244785579` — SUCCESS** with marker `PASS: U4 connected retrieval surfaces`.
3. U5 provider connected acceptance #8 / **`47244784943` — SUCCESS** with marker `PASS: U5 connected production-composition, privacy, currentness, admission and replay`.
4. U6 whole-feature connected acceptance #4 / **`47244785622` — SUCCESS** with marker `PASS: U6 whole-feature corpus, locale, privacy, budget capture and downgrade`; RU/HE/EN reported recall@3 / canonical-route / exact accuracy = 1.0 on the controlled corpus.

The preceding opposite-label U2/U4/U5/U6 runs were SKIPPED and are not counted as evidence.

### Complete label-wave census

After both one-shot label waves reached terminal state:

- **27 SUCCESS**;
- **25 SKIPPED** (opposite-label duplicates by workflow conditions, including CI #10164);
- **0 FAILURE**;
- **0 active**.

The SUCCESS set contains Main CI, all 24 path-matched connected/browser acceptance workflows, and the Manual PR controls; the Manual controls also executed once in the opposite label wave and succeeded. No failed acceptance or pending job remains.

### Runtime decision

**COORDINATOR PASS** on exact #403 head `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`.

Source review and coordinator runtime are both closed on the same stable implementation head. No new defect was established by runtime.

The next gate is an **independent whole-feature review by a non-author of the final assembled implementation**. Business-Лёва is ineligible. The independent reviewer must use this exact frozen head and must not substitute prior coordinator/author evidence for their own review.

External Stage 6 remains inactive. Owner merge is not yet allowed until the independent gate passes. Task #1/#3 and permanent documentation remain separate.
