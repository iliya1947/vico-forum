# User AI — final coordinator whole-feature review

Дата: 03.12.2026.  
Coordinator: **Business-Мира**, Task №2 User AI / Vico Consultant.

## 1. Проверяемый объект

- Final assembled implementation PR: **#403**.
- Branch: `feature/user-ai-u1`.
- Exact reviewed head: **`25a16b2d409ace0ccdc93419a62d196a199dc6eb`**.
- Current `main` during review: **`cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`**.
- #403: draft, mergeable/clean, 99 commits / 131 changed paths.
- Difference from accepted U6 head `48b039d640354d3015c3928530d3ec8babae87c5`: one commit / one changed file, `db/forum-help-similarity-terms.ts`; author handoff classifies it as H01 EOF-LF cleanup, executable behavior/schema unchanged.
- Current-main-only divergence from assembled head: `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; implementation diff does not revert them.
- Intermediate #406/#410/#414/#416/#419 remain closed/superseded.

This review was performed from source/contract first. Final coordinator CI/acceptance was **not** launched before the source decision.

## 2. Whole-feature scope reviewed

Business-Мира rechecked the assembled result end-to-end against D-25–D-32, PLAN, current project rules and current main, including:

1. Consultant request/auth/session identity, same-origin/POST, bounded DTO, private/no-store, disclosure/Owner projection and current AccountState.
2. Session-only panel lifecycle, credential-route exclusion, logout/account switch/reload/new-tab/focus/revalidation behavior, EN/RU/HE/RTL/mobile/focus boundaries.
3. Deterministic navigation, contextual topic actions, section/category placement, Editor title/tags/placement advisory behavior and user-measure restrictions.
4. Search/Help/Consultant shared retrieval orchestration, lexical fallback, exact technical-token priority, current public source projection, Help scoping and public presentation DTO.
5. Retrieval index lifecycle: 0079 schema, source generation, title/post/tag invalidation, hide/restore, current revisions/source locale, best answer, leases/retries/model-space, backfill/cleanup and canonical rehydration.
6. Provider/admission: account/subject/consultation/turn identities, query/document/generation/translation separation, quotas/concurrency/translation reserve, replay, unknown physical calls, settlement/reconciliation/no-refund, document retry scope and translation stable-task/exact-attempt fencing.
7. Grounded generation output schema, evidence IDs/citations, provider payload bounds, secret-like source exclusion and no tools/URLs/storage capability.
8. Worker wiring, provider-off fallback, schema/manifest/runtime ACL, security-definer invalidation function, reverse consumers and absence of external Stage-6 activation.
9. Existing-runtime blast radius: common pgvector migration image changes, manifest/privilege probes, route aliases/private failures and current-main integration.
10. Test/harness integrity: U2/U4/U5/U6 browser composition, real PostgreSQL gates, late session/permission races, inference/source races, privacy canaries, U6 synthetic corpus independence and retry/fault matrices.

Potential findings that were checked and rejected:
- missing invalidation on `section_id/is_solved/is_closed`: these values are re-read from canonical source at presentation and are not embedding identity;
- source-locale revision reuse: locale is part of bounded input/inputDigest and revision identity/sourceSignature;
- direct normalized query dedupe: intentionally falls back to lexical without a second provider call in the same short occurrence and is explicitly regression-tested;
- 0079 SECURITY DEFINER expansion: fixed SQL, constrained search_path, qualified public objects, PUBLIC EXECUTE revoked and runtime direct EXECUTE denied.

## 3. FINAL-F01 — OPEN / blocking: final output currentness fence is not the last authoritative boundary

The assembled feature can publish already-materialized public evidence or contextual capability cards **after later asynchronous database gates have created a new mutation window**, without rechecking the source/applicability after those waits.

This is broader than the unavoidable instant between the last authoritative read and writing an HTTP response: the code performs one or more real PostgreSQL round-trips after the last source/applicability proof.

### 3.1 Search semantic related cards

`app/routes/search-related.ts` performs:

1. current session/account admission;
2. `retrieval.hybridSearch(...)`, which performs semantic lookup and hydrates a current canonical source/index snapshot;
3. materializes `cards` containing title/evidence/solved state;
4. performs another `assertActive(...)`;
5. performs persisted `freshSession(...)`;
6. returns the previously materialized cards.

There is no canonical source/evidence check after steps 4–5.

Deterministic interleaving:
- hybrid hydration reads topic/post as public and materializes its title/excerpt;
- request blocks in a later AccountState/session PostgreSQL read;
- a concurrent canonical writer hides the topic/post or changes the current revision;
- late auth/session gate succeeds;
- the endpoint returns the pre-mutation semantic card/evidence.

This violates the accepted requirement for current cards and creates an avoidable path for now-hidden or stale evidence to be returned.

### 3.2 Help hybrid result

`helpSolutionsCategoryAction` has the same ordering:

1. `hybridSearch`;
2. materialize native results and semantic `related`;
3. late `assertActive`;
4. fresh `forum.topic.create` permission;
5. fresh user-measure restriction;
6. persisted `freshSession`;
7. return the already materialized result.

A source can be hidden/edited during those later DB gates. No final canonical source proof is performed after them.

The native no-provider Help path is not the finding. The blocking case is the extra, provider-enabled hybrid path where a long operation and several additional authoritative reads widen the stale-output interval.

### 3.3 Consultant discovery / grounded answer

`app/routes/consultant.ts` correctly recognizes one version of this problem: after provider request-side close and fresh disclosure it runs `navigationEvidence()` / `explanation.revalidate()`.

However it then performs another persisted `deps.freshSession(session)` database read **after** that source revalidation and only then sends the response. Therefore a source hide/edit can occur during this final DB read and the already-approved card/answer can still be returned.

The source comment itself states that a new await after evidence selection requires a canonical re-read; the same principle is not applied to the later `freshSession` await.

### 3.4 Consultant contextual navigation and dynamic applicability

Contextual local cards such as current-topic report/watch/best-answer/select-best-answer/save/mute and section/category placement are read from canonical resources inside `navigateConsultant`, but they do not register a `navigationEvidence` check.

When a valid provider configuration exists, the route still performs later provider-close/disclosure/session work before response. During those waits:
- the target topic/post may become hidden or otherwise cease to be the same current target;
- best-answer/duplicate/visible-reply conditions can change;
- user-measure restrictions such as complaint/topic-create restrictions can change after their initial check.

Fresh disclosure does not replace current source or user-measure revalidation.

### Why this is a current-task defect

The accepted PLAN explicitly requires that after a long provider call, before sending the answer, session, disclosure and evidence currentness are rechecked. D-31 requires current cards; the privacy acceptance requires no hidden/private leakage. The implementation itself already treats later awaits as a reason for evidence revalidation.

Therefore this is not a generic demand for impossible atomicity at the network-write instant. It is an avoidable ordering/fencing defect inside the User AI request pipeline.

## 4. Existing tests do not close FINAL-F01

The review traced the relevant race tests:

1. U4 late-admission fixtures pause the retrieval snapshot and then mutate **session or permission**. They prove late auth denial, but do not mutate source after hydration while subsequent auth/session reads are pending.
2. U5 grounded tests mutate source **during inference** and correctly discard the answer. They do not mutate source after the later evidence revalidation during the final persisted-session read.
3. U6 connected corpus validates current/hidden/stale scenarios at stable points, but does not create this post-hydration/post-revalidation interleaving.

Thus existing green stage runtime does not disprove FINAL-F01.

## 5. Required correction package

One aggregate correction package, not piecemeal surface fixes.

1. Establish one explicit **final output validation boundary** for every provider/hybrid semantic output. All late account/session/disclosure/permission/user-measure/admission bookkeeping that can block must be ordered so that current evidence/resource applicability is not left stale across subsequent unrelated DB waits.
2. Search related:
   - after the late admission/session checks, re-prove the selected public source(s) from canonical current state before returning semantic cards;
   - if the selected source changed/was hidden/unavailable, discard/rebuild safely without re-running inference and without emitting stale title/excerpt/solved metadata.
3. Help hybrid:
   - ensure the actual output topic set is based on current canonical state after late auth/permission/measure/session gates;
   - do not preserve stale semantic related cards or stale provider-delayed topic evidence;
   - native lexical fallback must remain available and no provider retry may be introduced.
4. Consultant:
   - ensure discovery/editor/summary evidence remains current across the final persisted-session/current-authority gates;
   - contextual topic/section cards that depend on resource state or user-measure applicability must have an equivalent final revalidation/fence;
   - do not weaken current session/disclosure checks merely to make evidence the last check.
5. Prefer a coherent final authoritative validation operation/snapshot where practical. If checks remain sequential, eliminate avoidable DB waits after the last proof of the output being returned and document the remaining unavoidable boundary.
6. Add deterministic real-PostgreSQL regressions with positive controls:
   - Search: pause a late post-hydration guard, hide/edit selected source, release; no stale/hidden semantic card/evidence is returned.
   - Help: same after hybrid materialization and before response; no stale source in related/provider-delayed output.
   - Consultant discovery and grounded summary: mutate source after the existing evidence proof but during the later session/current-authority gate; stale card/answer must not publish.
   - Consultant contextual action: mutate the current topic/post or relevant user-measure restriction during a late gate; obsolete action/resource card must not publish.
   - prove no second inference/provider dispatch and ordinary lexical/local fallback remains functional.
7. Repeat the complete assembled author self-check after correction. Handoff one stable exact #403 head only after the full pass, not after the first new regression turns green.
8. Do not activate Stage 6 and do not run coordinator CI/acceptance as a substitute for source correction.

## 6. Non-findings / external limits

No second independent blocking source defect was confirmed after the complete pass.

External live provider/account/Free-plan quota, real RU/HE/EN model quality, actual token/cost behavior, Queue/Worker deployed timing, Hyperdrive/Neon production state and production pgvector/grants remain outside repository proof. **Информация не проверена.**

## 7. Decision

**Final assembled whole-feature review: HOLD** on exact #403 head  
`25a16b2d409ace0ccdc93419a62d196a199dc6eb`.

Blocking correction package: **FINAL-F01** only, with all affected Search/Help/Consultant currentness/applicability surfaces above treated together.

Final coordinator CI/acceptance is intentionally **not launched** on this head.

Correction owner: **Business-Лёва** as current assembled implementation author/corrector. This does not make him eligible for the later independent whole-feature review.

After a stable corrected handoff, Business-Мира repeats the entire assembled-head source/contract review from current main. Only SOURCE-CLEAN proceeds to final coordinator runtime.
