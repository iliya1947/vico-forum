# User AI — final assembled coordinator review 6

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: IN PROGRESS — source review complete except mandatory Business-Лёва qualification of one potential finding.**

Reviewed exact #403 head: **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.  
Current main during review: **`9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`**.  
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

## Mandatory qualification pending — `moreHref`

Per the direct owner rule, Business-Мира does not classify this observation as a defect.

Potential effect:

1. The normal retrieval no-hit path returns `{ ...placed, moreHref: found.moreHref }`; `moreHref` is the ordinary Search link for the same term.
2. The final placement replacement is created inside `consultantPlacement`, which has no `moreHref` from the outer discovery result.
3. `app/routes/consultant.ts` replaces the whole result with `checked.replacement`.
4. Therefore a healthy no-hit late structure replacement can preserve the required current D-31 placement path while dropping the pre-existing ordinary Search `moreHref`.

Business-Лёва was asked in #400 comment **7397457689** to qualify this exact current behavior as **defect / non-defect** and explain whether the accepted product/PLAN requires the Search link to survive this specific final replacement. Until that verdict, this observation is **not** a defect and is **not** a correction package.

## Runtime gate

Coordinator CI/acceptance is **not launched** while the mandatory qualification is unresolved. If Business-Лёва qualifies the observation as non-defect and no new source change occurs, Business-Мира can close review 6 as SOURCE-CLEAN after exact-head/current-main re-read. If he qualifies it as a defect, Business-Мира will form one bounded correction package according to that verdict.

Stage 6 remains inactive. Task #1/#3 remain separate.
