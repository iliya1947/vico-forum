# User AI — final coordinator whole-feature review 3

Дата: 03.12.2026.  
Coordinator: **Business-Мира**, Task №2 User AI / Vico Consultant.

## 1. Проверяемый объект

- Final assembled implementation PR: **#403**.
- Branch: `feature/user-ai-u1`.
- Exact reviewed head: **`0b14ca93a592d72f1907a61fe38a9c3df44f32bd`**.
- Current `main` throughout review: **`a678051c0403d1734a2aab649b3458c987b4cf22`**.
- #403 at final re-read: draft, mergeable/clean, **101 commits / 134 changed paths**, no coordinator runtime labels.
- Correction from review-2 head `0d98e90c...`: one aggregate commit / 42 paths; no schema migration, dependency, production binding, cron or external activation.

Business-Мира repeated the assembled U1–U6 source/contract/blast-radius review against current source-of-truth and independently checked the complete correction delta, its reverse consumers and the unchanged invariants affected by the new code. Coordinator CI/acceptance was **not** launched because confirmed source/contract findings remain.

## 2. Review scope completed

The pass covered:

1. current `AGENTS.md`, project state, service rules/task/workflow, User AI product concept, D-25–D-32 and accepted technical PLAN;
2. the complete 42-path correction delta and cumulative #403 risk/reverse-consumer census;
3. coherent output and provider pre-egress authority/session/restriction/source boundaries;
4. Search/Help/Consultant discovery, no-match, placement and one-turn clarification;
5. exact-head acceptance workflow checkout;
6. native Watch/Save current-state applicability and late-state revalidation;
7. current solved/best-answer metadata from canonical public projection through client/UI;
8. current category/section read-side ranking and rename behavior without vector reindex;
9. real Help/Section Editor context, tag-selection lifecycle, account switch and privacy boundaries;
10. retrieval/index/provider/admission/schema/ACL and Stage-6-off blast radius;
11. existing unit, real-PG and connected regression source for non-vacuous controls;
12. anti-confirmation checks for alternate category creation surfaces and canonical tag readers.

Author-local runtime results were inspected only as author evidence. They are not coordinator runtime PASS.

## 3. FINAL-F01-R1 — CLOSED at source level

The correction replaces sequential interactive authority/source proof with one native final `ForumOutputSnapshot`:

- active account;
- exact persisted session;
- current RBAC/AP-10 projection;
- current user-measure restrictions;
- current public sources / native forum readers;

all share one fresh `REPEATABLE READ, READ ONLY` view.

After durable dispatch authorization, interactive query/generation calls use the same final snapshot for request authority and caller source/applicability proof before physical provider dispatch. Editor/Help paths can additionally require current `forum.topic.create` and absence of `topics.create`.

The real-PG regression has a positive control with exactly one physical call and negative cases for session, disclosure, topic-create permission, topic-create restriction and source changes after dispatch admission. No automatic second inference/refund was introduced.

A temporary coordinator hypothesis that the transaction COMMIT itself reopened FINAL-F01 was rejected after checking the accepted design and exact dependency semantics. The final read-only snapshot is the intended single logical validation point; requiring a mutable fact to remain unchanged after that point would require extending locking/transaction lifetime across external provider I/O, which the accepted PLAN explicitly forbids. This is not an open finding.

## 4. FINAL-F03 — CLOSED at source level

`.github/workflows/user-ai-u2-browser.yml` now pins the implementation being tested:

`ref: ${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || github.sha }}`.

U4/U5/U6 use the same shape, and a static guard now checks all four User AI acceptance workflows. The normal label-driven pull-request path therefore targets the exact PR head instead of the generated merge ref.

## 5. FINAL-F04 — CLOSED at source level

Contextual Watch/Save now uses current native state:

- `readTopicWatch(actor, topic)`;
- `readTopicBookmark(actor, topic)`.

The card distinguishes off/on state, fails closed when state is unavailable and is re-evaluated at the final output snapshot. Regressions cover off, on, unavailable and a late state change. No equivalent defect was established for Mute/Block.

## 6. FINAL-F05 — CLOSED at source level

Current best-answer presence is now carried as a bounded boolean `hasBestAnswer` through public retrieval presentation, Consultant/client DTO and UI.

The public SQL projection sets `bestAnswerPostId` only when the selected post is still non-hidden and its current revision exists; internal post/revision IDs are not exposed by the presentation boolean. Final source matching includes the current best-answer identity, so stale metadata is rejected.

## 7. FINAL-F06 — CLOSED at source level

Current category/section names now participate in read-side forum ranking/routing:

- current structure can add bounded candidate topic IDs;
- rank reasons include section/category;
- current names are included in final source matching;
- Help service structure is excluded from ordinary structure evidence;
- vector document/signature/input digest do **not** include structure names.

Real-PG source tests prove current section/category name lookup, immediate rename behavior and unchanged embedding document after rename.

A temporary coordinator hypothesis that every mixed free-text query must be decomposed into structure-name subterms was rejected: the accepted PLAN permits bounded term expansion but does not require it. The required invariant is current structure participation without vector reindex; that is now implemented.

## 8. FINAL-F02-R1 — OPEN / blocking residual: category destination is presented as a section/create surface

The new placement helper correctly supports natural RU/HE/EN discovery, genuine no-hit handling and one bounded clarification. Section and Help destinations now have usable current routing.

However, a unique **category-only** match is still semantically wrong:

1. `consultantPlacement` may select `destination.kind === "category"`;
2. every selected destination is still emitted with `labelKey: "retrievalSuggestedSection"`, i.e. “Suggested section” / «Предлагаемый раздел»;
3. if the actor may create topics, a no-match result also uses `notice: "no-match"`, whose localized text says “You can start a question here.” / «Здесь можно задать новый вопрос»;
4. the destination URL is the ordinary category page;
5. the actual `CategoryView` contains only category/section browsing and **no topic composer**. The topic composer exists on `SectionView`; Help has its own ask form.

Therefore a category can be mislabeled as a section and a browse-only category page can be described as the place where the user can start the question. This violates the D-31/PLAN requirement to give a truthful, currently usable placement/create path.

No current correction test covers a category-only match; section and Help cases do not prove it.

Required closure:

1. distinguish category from section in the returned card/wording;
2. never use direct-create wording for a category browse-only destination;
3. for category-only evidence either select a justified concrete section, ask the one bounded clarification, or clearly present the category as an intermediate browse/selection path;
4. add positive/denied-create regressions for category-only, category-with-multiple-sections and no-section cases;
5. preserve current Section and Help behavior and final currentness proof.

## 9. FINAL-F07-R1 — OPEN / blocking residual: arbitrary unsent Editor tag draft is sent as `tagIds`

The real Help/Section Editor is now connected to the Consultant selected-tag seam and known current tags are correctly excluded from suggestions. Account-switch and >8 fail-closed handling were also added.

The remaining privacy/contract defect is that `useConsultantEditorTags()` does not establish that a value is an **existing public tag ID**. It only normalizes the free-text native `tags` input and applies syntactic `isRetrievalTagKey` validation.

That native Editor field accepts arbitrary comma-separated names. On actual publication the canonical writer normalizes them and may create new tags. Therefore a user can type 1–8 brand-new/private draft tag strings, open Consultant and have those unsent Editor values serialized as `page.tagIds` in the same-origin Consultant request.

The accepted PLAN permits Editor context to contain **existing tag IDs** plus text the user explicitly submits to Consultant; it does not permit arbitrary unsent tag draft text.

The current correction tests avoid or demonstrate the gap:

- U2 pre-seeds `u2-context-tag`;
- U4 browser uses already existing `node` / `streams`;
- the panel unit test types `private-old-selection` and explicitly expects the hook to expose it as `["private-old-selection"]`;
- >8 unknown values are omitted, but 1–8 unknown values still cross the request boundary.

The repository already has canonical public tag readers `readTags()` / `readTag()`; a parallel taxonomy authority is unnecessary.

Required closure:

1. do not serialize arbitrary free-text Editor tag draft as `tagIds`;
2. forward only tag keys proven to be current existing public taxonomy entries, or omit the selected-tag hint when that proof is unavailable;
3. preserve known-empty vs unknown semantics and the current cap/fail-closed behavior;
4. keep server-side canonical revalidation; client values remain hints, never authority;
5. add real Help + Section browser regressions with a mixture of existing and brand-new/private draft tags:
   - existing selected tags are excluded from suggestions;
   - unknown/private draft tag canary is absent from the Consultant request body/page context;
   - raw title/body/attachments remain absent;
6. retain account-switch isolation.

## 10. Findings investigated and rejected

No other independent blocking source defect remained after the completed pass.

Specifically:

1. FINAL-F01 transaction COMMIT after the coherent snapshot is not a new blocker under the accepted single-snapshot design;
2. F06 does not require mandatory mixed-query term decomposition beyond the accepted current-structure ranking contract;
3. hidden best-answer selection is filtered in the canonical public source query;
4. Section and Help create applicability use the same native `forum.topic.create` + `topics.create` guards;
5. clarification intent is one-turn and does not replay the previous free text;
6. Watch/Save final state reads use the same transaction-backed canonical repository;
7. no new schema/migration/dependency/runtime grant, external provider binding, cron or production traffic was introduced.

## 11. External gates

Repository source review does not establish live Cloudflare/Neon plan/quota, actual account logging/data-retention settings, real RU/HE/EN model quality, actual token/cost behavior or deployed Worker/Queue/Hyperdrive/Neon behavior.

**Информация не проверена.**

These remain separate owner-gated Stage 6 work.

## 12. Decision

**Final assembled whole-feature review 3: HOLD** on exact #403 head  
`0b14ca93a592d72f1907a61fe38a9c3df44f32bd`.

Source-closed from the prior package:
- FINAL-F01-R1;
- FINAL-F03;
- FINAL-F04;
- FINAL-F05;
- FINAL-F06.

Open aggregate residual package:
1. **FINAL-F02-R1** — category destination is mislabeled/overpromised as a section/create surface;
2. **FINAL-F07-R1** — arbitrary unsent Editor tag draft can cross the Consultant request as `tagIds`.

Final coordinator CI/acceptance is intentionally **not launched**.

Correction owner: **Business-Лёва**. One aggregate correction only, no partial handoff. After both residuals and same-class effects are corrected, he repeats the complete assembled author source/contract/blast-radius self-check and hands one stable exact #403 head back to Business-Мира.

Business-Мира then repeats the entire assembled-head review against then-current `main`. Only SOURCE-CLEAN permits final coordinator runtime; only coordinator PASS permits the independent whole-feature reviewer who did not implement this head.
