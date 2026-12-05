# User AI — final coordinator whole-feature review 10

05.12.2026, Business-Мира. Task №2 / draft PR #403 `feature/user-ai-u1`.

**Status: FULL COORDINATOR SOURCE/CONTRACT/BLAST-RADIUS REVIEW COMPLETE / HOLD. Three potential observations require mandatory Business-Лёва qualification. No SOURCE-CLEAN. No independent review. No CI/acceptance.**

## Why this review exists

Review 9 and its former SOURCE-CLEAN are invalid as gate evidence: the owner required a complete restart because the prior pass was closed before all available checks in its own plan were actually completed. Review 10 does not inherit review-9 conclusions as proof. Historical reports may be used only to locate contracts/tests or formulate contradiction checks; every material conclusion must be re-established against current source.

## Frozen target

1. #403 exact head: **`5f4e93397137d3b892f757422d57e3c49a52df59`**.
2. PR base metadata: `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
3. Current main: **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.
4. Current main is 35 commits ahead of PR base but changes only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; there is no source-path overlap with the 139 cumulative #403 paths.
5. #403 cumulative inventory: **107 commits / 139 changed paths**.
6. Latest correction `033d4c8...` → `5f4e933...`: exactly **1 commit / 15 paths**.
7. Stage 6 remains inactive. Task #1/#3 remain out of scope.
8. Owner rule: Business-Мира records new observations only as potential findings. Classification defect/non-defect and current-v1 rationale belongs to Business-Лёва before any correction assignment.

## Contract baseline re-read from zero

Completed before source review:

1. current `AGENTS.md` from main;
2. service `RULES.md → TASK.md → WORKFLOW.md → agents/mira-business-user-ai.md` to actual end;
3. current `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`;
4. service `DECISIONS.md`, including D-25–D-32;
5. `research/user-ai-product-concept.md`;
6. accepted `stages/user-ai/PLAN.md` to actual end, including retrieval/index/provider/budget/fallback/U1–U6/acceptance/Stage-6 sections;
7. `stages/user-ai/REVIEW.md`.

## Full-review contours

Every cumulative path belongs to at least one contour. A contour is complete only after: production/source read → requirement mapping → direct tests/fixtures → reverse consumers → contradiction/same-class search → cross-contour consequences.

1. **C1 Admission / API / disclosure / canonical navigation** — authenticated-only use, guest gate, same-origin/private response, input DTO, current account/session/disclosure/Owner/AP-10, capability catalog, canonical route/resource guards.
2. **C2 Client consultation state / UI / localization / accessibility** — one tab-local replaceable store, navigation persistence, finish/logout/account switch/revocation/downgrade, stale response fences, launcher/panel/context entries, RTL/focus/live region/mobile, no persistence.
3. **C3 Public retrieval / Search / Help / Editor / currentness** — lexical baseline, Help corpus, bounded public projection, semantic/structure supplements, ranking/no-hit, verification state, current links/evidence, Editor current public IDs only.
4. **C4 Derived index / schema / lifecycle / concurrency** — generation/dirty/index identity, migrations 0079, pgvector schema/grants, create/edit/hide/restore/best-answer invalidation, leases/backfill/cleanup/model change, no stale vector publication.
5. **C5 Grounded topic explanation / response language / prompt-data isolation** — bounded current evidence, visible replies/best answer, source revalidation, schema/evidence IDs, explicit response locale, no arbitrary URL/tool/action.
6. **C6 Provider / admission / accounting / replay / cost zero** — Workers AI fixed models, one physical call, stable identities/dedupe, 0080 budget/admission, translation reserve, daily/per-user/call/concurrency, midnight, unknown settlement/no refund, 202 safe replay, no paid fallback/private replay storage.
7. **C7 Worker/runtime composition / privileges / build wiring** — feature flags, provider factory, Hyperdrive/web roles, runtime privilege probes, schema manifest, Worker wiring, disabled configuration and no provider on SSR/guest/off.
8. **C8 Tests / connected acceptance / workflow exact-head integrity** — every changed unit/database/browser fixture and every changed workflow, real boundaries vs mocks, exact checkout/head, path filters, no fixture-authority substitution, runtime gaps identified but not executed before independent review.
9. **C9 Prior correction-family preservation / cross-contour seams** — FINAL-F01–F07, FC-I01–FC-I04, R2-01–R2-03 re-derived from current source where they intersect shared mechanisms; historical labels are not proof.
10. **C10 Whole-result closure** — 139/139 path accounting, direct/reverse consumer census, current-main recheck, unresolved observations qualification, unverified runtime list, contradiction pass against D-25–D-32/PLAN/non-goals, exact-head recheck. No aggregate verdict before all C1–C10 are explicitly complete.

## Runtime boundary

Per current AGENTS, full pinned CI/database/build and connected/browser acceptance are not run until this coordinator source review **and** the later independent review have both completed without open findings. Runtime-only evidence therefore remains explicitly unverified rather than being used to shortcut source review.



# Full execution result

## Aggregate status

Business-Мира completed the restarted-from-zero review of draft #403 exact
**`5f4e93397137d3b892f757422d57e3c49a52df59`**.

**Result: HOLD / 3 potential observations pending mandatory owner qualification.**

Business-Мира does **not** classify any of the three as a defect/non-defect. That classification belongs to Business-Лёва under the owner's direct rule.

No CI/acceptance was launched or analyzed. No independent reviewer is assigned while these observations remain unqualified.

## C1 — Admission / API / disclosure / canonical navigation: COMPLETE

Re-established from current source:

1. Consultant accepts only same-origin POST, bounded JSON DTO, random UUIDv4 consultation/turn IDs and typed page/continuation context.
2. Actor, session, disclosure layer, Owner and permissions are rebuilt server-side; browser actor/session headers are mismatch observations, not authority.
3. Guest/off/invalid/missing provider configuration cannot spend User-AI allowance through Consultant.
4. Protected navigation is chosen only from permitted catalog entries and current disclosure; topic/action destinations are rehydrated before output.
5. AP-10/topic-create restrictions are checked before creation advice and rechecked in the final output snapshot.
6. Placement uses current ordinary category/section structure, never the hidden Help service section as a public destination.
7. Current session/disclosure/source evidence ends at one final native output boundary.

No additional C1 observation remained after catalog/resource/continuation census.

## C2 — Client consultation state / UI / localization / accessibility: COMPLETE

1. One instance-local store lives in the localized shell; no localStorage/cookie/server transcript persistence was introduced.
2. Actor/session binding changes, logout/revocation, suspension, permission observation change, page changes and Finish invalidate the correct result/pending/replay state.
3. Late results are accepted only for the same pending object + actor + binding + generation + consultation and matching response IDs.
4. Search/Help semantic enrichment uses separate observation fences and never becomes consultation memory.
5. Panel lifecycle, guest gate, context entries, mobile modal/focus trap, visual viewport, live region and RTL paths were re-read with their browser fixtures.
6. All 47 relevant `consultant*` / `retrieval*` localization keys exist in English, RU and HE and have reviewed fingerprints.
7. The three new fingerprint hashes for search-unverified / replay-in-progress / replay-completed were independently recomputed from the canonical descriptor serialization and match the committed values exactly.

No additional C2 observation remained.

## C3 — Public retrieval / Search / Help / Editor / currentness: COMPLETE WITH P01

The full chain was re-read:
native Search/Help readers → `ForumRetrievalService` → canonical public-source hydration → ranking/presentation → Search/Help supplemental consumers → Consultant discovery/no-hit → Editor suggestions → final source snapshot.

Confirmed good properties:

1. Native Search/Help lexical results remain independent of semantic availability.
2. Semantic/structure failures preserve canonical lexical baseline.
3. Canonical read failure, partial multi-batch failure, cancellation, duplicate canonical identity and missing projection are represented as unavailable rather than verified empty.
4. Current topic cards require canonical public source evidence and final revalidation.
5. Search-related and Help supplemental cards recheck session/account and canonical source evidence after provider latency.
6. Editor uses only current public destination/tag IDs; raw draft body/attachments do not enter Consultant context.

### R10-P01 — potential observation, not classified

**Current lexical source can be excluded solely by embedding-document eligibility, while the Consultant still receives `verification:"verified"` and may present a no-hit/create recommendation.**

Established chain:

1. Native lexical Search/Help may return a current visible topic.
2. Canonical hydration may successfully return that topic.
3. `ForumRetrievalService.hydrate()` calls `buildRetrievalIndexDocument(source)`.
4. If that whole-source document is null, the canonical source is not added to the hydrated `sources` used by ranking.
5. This can happen for provider/index-safety reasons unrelated to visibility or existence: e.g. obvious credential/contact text in one public fragment, >10 tags/incomplete tag inventory, duplicate post IDs or other bounded-projection invalidity.
6. No canonical read failure occurred, so verification remains `verified`.
7. Consultant sees no ranked card and can therefore enter verified no-hit placement/create advice.
8. Ordinary Search/Help still retains the native lexical topic.

No existing unit, real-PG or connected acceptance test covers the specific control: **safe query + current native lexical hit + source unsuitable only for embedding/document projection**.

Contract tension to be qualified:
- D-31 requires an honest no-match;
- PLAN keeps native lexical Search/Help as baseline and says unsuitable/sensitive fragments are excluded from provider admission while remaining available under ordinary forum rules.

Same-class census covered every production `verification`, `hybrid.ranked` and `buildRetrievalIndexDocument` consumer. No second false-no-hit mechanism was found.

## C4 — Derived index / schema / lifecycle / concurrency: COMPLETE

1. 0079 retrieval index schema, Drizzle schema, trigger/function hashes, generation/status/model/projection identities and web-role capability were reconciled.
2. Writer-side invalidation covers topic/post/tag changes; revision/source-locale corrections move current revision IDs; hide/restore/best-answer/tag changes advance trigger-observed state.
3. Section/category names are intentionally not vector identity and are re-read as current structure ranking evidence.
4. Claim/lease/provider-outside-transaction/revalidation/complete-CAS/defer/fail/cleanup paths were read end-to-end.
5. Real-PG retrieval tests cover concurrent mutation, stale/model replacement, no provider under transaction lock, fail-closed physical egress, late source/authority changes and terminal sensitive source behavior.
6. 0079/0080 snapshot chain was structurally compared to 0078; no unexpected table family appeared.
7. Production schema manifest full PR delta, generator and runtime privilege probes were checked against 0079/0080.

No independent C4 observation remained beyond P01's use of the same document-eligibility predicate.

## C5 — Grounded explanation / response language / prompt-data isolation: COMPLETE WITH P03

Confirmed:

1. Explanation applies only to current topic/post and a bounded supported intent.
2. Public current source is read canonically; ordinary visible replies, question and best answer are included in the bounded candidate set.
3. At most three evidence IDs are sent; citations are server-built.
4. Explicit response language uses healthy LocaleRegistry authority for generation locale while UI/citation locale stays unchanged.
5. Unknown/ambiguous locale fails closed.
6. Prompt is fixed, tool-less and treats question/evidence as untrusted data.
7. Generated evidence IDs are schema/allowlist checked and the source is revalidated before and after provider output.

### R10-P03 — potential observation, not classified

**Topic explanation uses `buildRetrievalIndexDocument(source)` as an all-or-nothing admission predicate before selecting its own smaller safe evidence set.**

Established chain:

1. `explainCurrentTopic()` reads the current public source.
2. Before selecting up to two post excerpts, it requires a non-null **whole-source** retrieval-index document.
3. `buildRetrievalIndexDocument` returns null if *any* bounded source fragment contains an obvious credential/contact token or if the source fails index-specific inventory/projection limits.
4. Therefore one unsuitable public fragment can disable explanation even when the requested/current topic contains other bounded safe title/reply evidence that could be selected without sending the unsuitable fragment.
5. Tests prove fail-closed document behavior and normal summary behavior, but do not exercise mixed safe + unsuitable public source evidence.

Contract question requiring owner qualification:
PLAN requires secrets/sensitive pieces to be excluded by the admission filter and states that an unsuitable fragment remains available under its ordinary forum rules; it also requires a bounded truthful topic explanation. It is not explicit whether conservative whole-topic suppression is an acceptable v1 fallback or whether safe remaining evidence must still be usable.

Same-class census found no additional production consumer of this whole-source gate with a user-facing negative statement.

## C6 — Provider / admission / accounting / replay / cost zero: COMPLETE

Current source and real-PG suites were rechecked from zero:

1. Fixed Workers AI models and policy validation; approval and identity secrets are separate.
2. Opaque HMAC identities; no raw actor/query/consultation/output in durable admission.
3. One physical call requires reserve + durable CAS dispatch authority + fresh egress proof.
4. No inference retry; only exact-owned bookkeeping reconciliation retries.
5. Unknown physical outcomes stay charged and keep their concurrency slot until explicit settlement.
6. Per-account, per-user, call, interactive/backfill and translation-reserve limits are enforced under account lock.
7. Midnight reset carries unresolved armed calls; old unarmed reserves cannot dispatch after UTC rollover because `startDispatch` requires `child.created_at >= current UTC day`.
8. Real-PG midnight tests cover query/document, before-CAS and post-CAS rollover controls.
9. Safe replay markers are turn-state only; no private answer/query is stored for replay.
10. Translation uses the same admission accounting; no paid fallback path was added.

No new C6 observation remained.

## C7 — Worker/runtime composition / privileges / build wiring: COMPLETE

1. Provider/admission/retrieval capabilities are request-scoped in the default Worker composition.
2. Guest, GET/SSR, off and invalid/missing config do not get an admitted Consultant provider path.
3. Creating a provider object does not itself reserve or call a model; physical egress still goes through the provider/admission fence.
4. Hyperdrive retrieval keeps canonical lexical readers independent; semantic fixture is an explicit request-local dependency.
5. Web runtime privileges and negative probes match the new retrieval/admission relations; localization role remains denied.
6. TypeScript configs include Worker/DB test boundaries and the database test config includes the new suites.

No C7 observation remained.

## C8 — Tests / connected acceptance / workflow exact-head integrity: COMPLETE WITH P02

### Complete changed-path census

All **139/139 cumulative changed paths** were accounted for:

- 38 app production;
- 14 DB production;
- 3 Worker production;
- 16 unit-test files;
- 10 database-test files;
- 19 browser/connected fixture files;
- 26 workflows;
- 4 CI scripts;
- 5 migration/meta paths;
- 4 config/manifest paths.

Large changed files were not inferred from patches alone:
- `app/forum/public-read.test.tsx` — 5877 lines read to actual end;
- `tests/database/migrations.test.ts` — 3895 lines read to actual end;
- `tests/database/forum-retrieval-index.test.ts` — 1372 lines read to actual end;
- U2/U4/U5/U6 connected acceptance sources were read to actual end.

Generated 0079/0080 snapshots were parsed and structurally diffed against 0078 rather than claimed as linearly reviewed prose.

### R10-P02 — potential observation, not classified

**A same-head runtime gate can be evidenced by a different Git tree because 17 changed acceptance workflows use the default pull_request checkout rather than the frozen PR head and do not assert checked-out HEAD.**

Established census:

Explicit PR-head checkout is present in:
- AUTH-02b;
- AUTH-05;
- Forum structure;
- User-AI U2/U4/U5/U6.

Main CI's manual dispatch resolves/validates expected PR head before exact checkout. Production rollout has its own expected-SHA path.

The remaining **17 changed acceptance workflows** use default `actions/checkout` for pull_request label events and contain no `git rev-parse HEAD == pull_request.head.sha` assertion:
- AP-10;
- Personal filters;
- SA01;
- SA03;
- SA04 J/K/L/M/N/S;
- SA05;
- SA06;
- SA07;
- SA08;
- Topic bookmarks;
- Topic title;
- Topic watch.

Several expose `IMPLEMENTATION_SHA = pull_request.head.sha` to fixtures, but that does not alter the checked-out Git tree.

GitHub's current official documentation states that for an open mergeable pull request the `pull_request` event uses the PR merge branch/merge commit by default, and the official checkout documentation explicitly uses `github.event.pull_request.head.sha` when the head commit rather than the merge commit is required.

Current main has only process/journal drift relative to this PR's product source, so this does not by itself prove a current product behavior difference. The qualification question is whether current AGENTS' **same exact head** runtime-evidence rule makes this a current repository/local v1 defect even when the present base drift is product-neutral.

The workflow census covered all 26 changed workflows; no fourth checkout category was found.

## C9 — prior correction-family preservation / cross-contour seams: COMPLETE

Historical verdicts were used only to identify the families; current predicates were re-established.

1. FINAL-F01 — final source/session/authority egress fence remains current and shared by Consultant/provider.
2. FINAL-F02 — no-hit placement remains current and late-revalidated; P01 is a possible residual before that placement stage.
3. FINAL-F03 — U2 itself now checks out the explicit head; P02 is a broader same-class acceptance-workflow question.
4. FINAL-F04 — Watch/Save current native applicability + final re-navigation remains.
5. FINAL-F05 — best-answer identity requires current visible best-answer revision; presentation validates reason identity.
6. FINAL-F06 — current section/category names remain native ranking evidence outside vector identity; rename regressions exist.
7. FINAL-F07 — Editor selected existing tags are loader-bounded to public taxonomy, client-filtered and server/final-snapshot revalidated.
8. FC-I01 — old unarmed cross-midnight dispatch is fenced; armed unknown carry/no-refund remains; real-PG post-CAS controls exist.
9. FC-I02 — ordinary visible replies participate in topic summary candidate evidence.
10. FC-I03 — one unique topic card carries a bounded selected topic ID and server rehydrates it for `Open it`; multiple/hidden/unavailable do not auto-select.
11. FC-I04 — explicit response language changes generation locale without switching UI/citation locale.
12. R2-01 — unavailable canonical verification is distinct from verified empty; P01 is the potential remaining false-verified subtype.
13. R2-02 — supported translation/report intents outrank generic placement only in the bounded unambiguous cases; explicit search/discussion placement remains.
14. R2-03 — exact safe 202 markers survive client → in-memory store → localized panel; malformed/unknown/unavailable remain separate, with no polling/retry/private response cache.

No additional correction-family reopening was found.

## C10 — whole-result closure: COMPLETE / HOLD

Closure checks:

1. #403 re-fetched after the whole pass: **`5f4e93397137d3b892f757422d57e3c49a52df59`**, open draft, 107 commits / 139 changed paths.
2. Current main re-fetched: **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.
3. Main drift relative to PR base affects only process/journal files and has no overlap with the 139 implementation paths.
4. Every cumulative changed path is covered by one of: full current-file read, full changed-file patch plus reverse-consumer read, complete test/fixture/workflow read, or structural generated-artifact diff.
5. All production reverse consumers of the three observation classes were enumerated.
6. No available source-level check is being deferred to CI.
7. The observation census was completed before routing; no fourth potential finding remains.
8. Business-Мира has **not** classified P01/P02/P03 as defects.

### Runtime evidence deliberately unverified at this gate

**Информация не проверена:** actual execution on the current exact head of:
- pinned lint/typecheck/full Vitest/build;
- real PostgreSQL suite;
- connected browser U2/U4/U5/U6 and shared regression workflows;
- physical provider-timeout → real 202 → actual browser-panel rendering in one connected scenario.

Their source/fixtures/workflows were reviewed, but current AGENTS prohibits coordinator CI/acceptance before this source review is clean and the later independent review is complete. Because Review 10 is HOLD pending qualification, runtime must not be launched.

## Mandatory next gate

One aggregate Business-Лёва qualification is required for **R10-P01 / R10-P02 / R10-P03**.

For each, Business-Лёва must state:
1. defect / non-defect;
2. current-v1 contract basis;
3. future/Stage-6 boundary;
4. minimal closure if defect;
5. same-class/reverse-consumer boundary;
6. aggregate counts.

No implementation correction is authorized before that qualification.
