# User AI — final coordinator whole-feature review 2

Дата: 03.12.2026.  
Coordinator: **Business-Мира**, Task №2 User AI / Vico Consultant.

## 1. Проверяемый объект

- Final assembled implementation PR: **#403**.
- Branch: `feature/user-ai-u1`.
- Exact reviewed head: **`0d98e90ca1077063ad72c5168ad3517c6ecaefcc`**.
- Current `main` during review: **`a678051c0403d1734a2aab649b3458c987b4cf22`**.
- #403 at the end of the review: draft, mergeable/clean, **100 commits / 133 changed paths**.
- Main-only divergence is confined to current process/error-log files and does not supply missing User AI runtime behavior.
- Intermediate #406/#410/#414/#416/#419 remain closed/superseded.
- External Stage 6 was not activated.

The review was repeated over the whole assembled U1–U6 result and the complete FINAL-F01 correction blast radius. It was not limited to the correction diff. Coordinator CI/acceptance was **not** launched because source/contract findings remain open.

## 2. Scope independently rechecked

Business-Мира re-read the current project/process/product sources and checked the entire assembled result against them, including:

1. current `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, service `RULES.md`, `TASK.md`, User AI product concept, D-25–D-32 and `stages/user-ai/PLAN.md`;
2. all **133** #403 changed paths and a risk census for network egress, secrets/config, logging, DB writes, authority, provider calls, error swallowing, unsafe casts and dynamic SQL;
3. Consultant request/auth/session/disclosure, private response/cache boundaries, typed page context, browser memory/focus/account lifecycle and credential-route isolation;
4. deterministic navigation and contextual current-resource applicability;
5. Search/Help/Consultant retrieval orchestration, public projection, current revisions, ranking, presentation DTOs and lexical fallback;
6. index schema/lifecycle, invalidation, generation/model/digest fencing, provider-outside-transaction, CAS, retry/backfill/cleanup;
7. Workers AI policy/admission/replay/quota/concurrency/translation reserve/unknown-call settlement and translation bridge;
8. provider egress guards, grounded generation and evidence/citation validation;
9. schema/journal/manifest/runtime ACL/security-definer contracts;
10. Worker wiring and Stage-6-off behavior;
11. U2/U4/U5/U6 connected harnesses and workflows, including exact-head checkout behavior;
12. RU/HE/EN U6 corpus structure, hidden/stale/distractor/visible-reply/privacy cases and quality metrics;
13. reverse consumers and current-main compatibility.

Potential issues that were investigated and rejected include unknown-call cleanup (intentional no-retry safety contract), missing real UI `postId` context (not required by the accepted UX), generic continuation semantics after discovery, and broadening Watch/Save findings to Mute/Block without evidence.

## 3. FINAL-F01 correction status

### 3.1 Output-side FINAL-F01 — corrected

The new `db/forum-output-snapshot.ts` establishes one fresh PostgreSQL **REPEATABLE READ, READ ONLY** snapshot for final output validation and keeps active AccountState, exact persisted session, current RBAC/AP-10 authority, ordinary restrictions and current forum resources in the same MVCC view.

Search related, Help hybrid and Consultant final output now use that boundary before returning materialized semantic/contextual output. FINAL-F01 regressions include positive controls and deterministic late mutations. No second inference is introduced.

Therefore the original **post-hydration/final-output** defect is source-corrected.

### 3.2 FINAL-F01-R1 — OPEN / blocking residual: physical-provider pre-egress currentness is still not coherent

The same FINAL-F01 class explicitly includes the pre-egress direction. The corrected head still performs the final provider gate as two sequential proof families:

1. `WorkersAiProvider.current()` invokes request-level active/session/disclosure authorization;
2. then the caller-specific `revalidate()` checks source/job currentness;
3. then the physical `binding.run(...)` may dispatch.

This catches a source mutation that happens during the authority read, because source is checked afterwards. It does **not** catch the reverse interleaving: the exact session/disclosure/surface authority can change while the later source proof is waiting, after the last authority proof but before physical egress.

The Editor path exposes a stronger surface-specific gap. `suggestConsultantEditor` initially requires current `forum.topic.create` and absence of the `topics.create` user-measure restriction. A semantic lookup may then reach provider inference. The provider's late generic `authorize()` checks active account, session and only that disclosure is complete; it does not re-prove `forum.topic.create` or the Editor restriction. A deny/restriction introduced after the initial Editor guard can therefore stop the eventual card at the final output boundary while the provider call and quota charge have already happened.

Existing tests prove:
- authority revocation before/inside the authority gate prevents dispatch;
- source mutation during the late authority read is caught by the following source proof;
- Editor permission revocation during an already-dispatched inference suppresses output.

They do **not** prove the reverse authority mutation during the final source proof, nor zero provider calls for a late Editor-specific permission/restriction downgrade before egress.

Required closure:

1. make the final pre-egress proof coherent for the relevant authority/session/source/applicability facts rather than leaving one asynchronous proof stale across the next;
2. include Editor-specific current `forum.topic.create` and `topics.create` restriction before semantic egress;
3. add deterministic real-PG positive-control regressions for both race directions and Editor-specific deny/restriction;
4. preserve no automatic inference retry/refund, lexical/local fallback and existing admission semantics.

## 4. FINAL-F02 — OPEN / blocking: discovery no-match and placement contract is incomplete

D-31 and the accepted product/technical contract require that when no good topic exists, Consultant honestly says so and leads the user to the correct place to create a new topic; when the subject is underspecified, it asks one bounded clarifying question.

Current behavior does not implement that contract:

1. explicit discovery with no hit returns the generic Search/Help fallback rather than a current section/category/Help creation destination;
2. accepted natural formulation **«Есть уже тема про такую ошибку?»** is not recognized by the discovery classifier and falls into generic navigation;
3. **«Какой раздел подходит для моего вопроса?»** without a concrete subject has no bounded clarification path;
4. semantic placement logic exists only in an Editor intent, so it does not close the ordinary discovery/no-match path;
5. current tests encode generic no-hit fallback and therefore cannot prove D-31.

Required correction:

1. support the accepted natural discovery formulations in RU/HE/EN;
2. on a genuine no-match, derive an authorized current creation destination from ordinary category/section/Help structure without promising publish permission that is denied;
3. for insufficient subject, implement the single bounded clarification required by the plan;
4. retain ordinary Search as the broad-results path and preserve provider-off fallback;
5. add connected/contract regressions for hit, no-hit, underspecified and denied-create states.

## 5. FINAL-F03 — OPEN / blocking: U2 acceptance does not guarantee exact PR-head checkout

`.github/workflows/user-ai-u2-browser.yml` runs on the accepted `pull_request: labeled` path but its pinned `actions/checkout` step has no explicit PR-head `ref`.

For that pinned checkout version, the documented pull-request default is the merge commit; checking out the PR HEAD requires `ref: ${{ github.event.pull_request.head.sha }}`. U4/U5/U6 already pin their PR head explicitly.

Therefore a normal `run:acceptance` U2 run cannot serve as an exact-#403-head acceptance proof under the project rule that every checkpoint belongs to one exact implementation head.

Required correction:

1. make U2 use the same exact PR-head selection on `pull_request` as the other User AI connected workflows;
2. retain a correct `workflow_dispatch` fallback when no pull-request payload exists;
3. add/extend the existing workflow/static guard so the exact-head contract cannot silently regress;
4. do not change U2 scenario semantics or inflate its timeouts as part of this fix.

## 6. FINAL-F04 — OPEN / blocking: Watch/Save contextual navigation ignores current personal state

The accepted plan requires current native applicability for contextual actions. The native Topic loader already has canonical readers for:
- `readTopicWatch(actor, topic)`;
- `readTopicBookmark(actor, topic)`.

The Consultant contextual branch does not use them. For a current visible topic it can still return:
- **Watch topic** even when the actor is already watching;
- **Save topic** even when the topic is already bookmarked.

The final output snapshot rechecks topic visibility/authority, but not these personal-state predicates. Existing tests prove current target visibility, not Watch/Bookmark state parity.

Required correction:

1. reuse current native Watch/Bookmark state in the Consultant contextual decision and final coherent output proof;
2. do not present an already-completed operation as a new operation; a neutral management/current-state route is acceptable if that matches the native product behavior;
3. handle unavailable state fail-closed without inventing state;
4. add on/off/unavailable and late-state-change regressions.

This finding does not automatically extend to Mute/Block: no equivalent misrepresentation was established for their current neutral management wording.

## 7. FINAL-F05 — OPEN / blocking: best-answer presence is lost in retrieval presentation

The accepted product contract requires discovery cards to show solved/best-answer indicators when they exist.

The canonical public retrieval source contains `bestAnswerPostId`, and the ranker can use a best answer as evidence. But the public/Consultant card DTOs retain only `isSolved`. Search/Consultant presentation therefore cannot show that a topic has a current visible best answer unless the evidence reason itself happens to reveal it indirectly.

A title/tag/semantic/reply match to a topic that has a best answer is presented only as solved/unsolved.

Required correction:

1. carry a bounded server-derived **has current visible best answer** fact through retrieval presentation/Consultant cards;
2. do not expose unnecessary internal post/revision IDs;
3. revalidate the fact with the current canonical source at the existing output boundaries;
4. add presentation/connected regressions where match reason is not itself `best-answer`.

## 8. FINAL-F06 — OPEN / blocking: current category/section names do not participate in retrieval ranking

The accepted technical plan explicitly requires category and section names to participate in ranking/routing from **current structure**, so a structure rename takes effect without vector reindex.

Current implementation does not satisfy this:

1. `PublicRetrievalSource` carries category/section IDs but not their names;
2. the bounded retrieval document contains title/tags/current visible posts only;
3. `rankForumRetrieval` matches title/tags/posts and semantic hits, not structure names;
4. native ordinary Search also matches title/tag/current visible body only; section/category names are returned for presentation after a topic was matched, but are not search terms;
5. there is no rename/name-ranking regression.

Required correction:

1. add current structure names to the **read-side/routing ranking evidence** without making them vector/index identity that forces reindex on rename;
2. a section/category rename must affect ranking immediately from canonical structure;
3. preserve Help/service-structure privacy and ordinary lexical baseline;
4. add current-name and rename regressions, including ambiguity/no-match behavior.

## 9. FINAL-F07 — OPEN / blocking: selected Editor tags are supported by the server seam but never supplied by the real UI

The typed Editor context supports bounded `tagIds`, and `suggestConsultantEditor` deliberately excludes already selected tags. A unit test proves that behavior.

The real Help and Section Editor surfaces currently mount Consultant with only destination/section:
- Help Editor: no `tagIds`;
- Section Editor: no `tagIds`.

The native forms already maintain the current comma-separated tag keys, so the accepted selected-value context is available, but the Consultant entry never receives it. The tested duplicate-suppression behavior is therefore unreachable from the actual Editor and an already-selected tag can be suggested again.

Required correction:

1. connect only the bounded current selected tag keys to the Consultant Editor page context;
2. update that bounded context when selected tags change;
3. do not send raw title/body, attachments, DOM or unrelated form state;
4. preserve the existing cap/validation;
5. add Help and Section browser regressions proving selected tags are excluded, unselected current tags can still be suggested, and draft/privacy canaries do not cross the request/provider boundary.

## 10. Findings investigated and not retained

No additional independent blocker was confirmed after the whole-scope and anti-confirmation pass.

In particular:

1. unknown physical provider calls intentionally retain charge/concurrency until physical settlement; that is the accepted no-retry safety contract;
2. Mute/Block were not folded into FINAL-F04 because a misleading current-action assertion was not established;
3. real UI does not supply `postId`, but the accepted v1 UX does not require a per-post Consultant entry;
4. continuation wording such as “Open it” after a discovery is not specified strongly enough to classify current behavior as a blocker;
5. FINAL-F01 output snapshot itself does not introduce a DB write/authority expansion;
6. migrations/manifest/runtime grants/security-definer contracts show no new confirmed defect;
7. no production external provider binding, cron or traffic activation was introduced.

## 11. External gates

Repository/local source review does not establish live Cloudflare/Neon account quota/plan, actual account data-retention/logging settings, real RU/HE/EN model quality, actual token/cost behavior, deployed Worker/Queue/Hyperdrive/Neon timing or production pgvector/grants.

**Информация не проверена.**

These remain separate owner-gated Stage 6 work and are not a reason to activate external infrastructure now.

## 12. Decision

**Final assembled whole-feature review 2: HOLD** on exact #403 head  
`0d98e90ca1077063ad72c5168ad3517c6ecaefcc`.

Open aggregate correction package:

1. **FINAL-F01-R1** — residual pre-egress authority/source/surface-applicability currentness;
2. **FINAL-F02** — discovery/no-match/correct-placement/clarification contract;
3. **FINAL-F03** — U2 exact-head acceptance checkout;
4. **FINAL-F04** — Watch/Save current native personal-state applicability;
5. **FINAL-F05** — best-answer indicator propagation;
6. **FINAL-F06** — current section/category names in read-side ranking;
7. **FINAL-F07** — real Editor selected-tag integration.

Final coordinator CI/acceptance is intentionally **not launched**.

Correction owner remains **Business-Лёва** for the assembled implementation/correction cycle. No partial handoff: he must address the complete aggregate package, inspect same-class effects, repeat the complete assembled author source/contract/blast-radius self-check, and hand back one stable exact #403 head.

After that handoff Business-Мира repeats the entire assembled-head review against then-current main. Only SOURCE-CLEAN permits final coordinator runtime; only coordinator PASS permits an independent whole-feature reviewer who did not implement the reviewed head.
