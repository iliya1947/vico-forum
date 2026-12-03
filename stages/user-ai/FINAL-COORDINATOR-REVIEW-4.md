# User AI — final coordinator whole-feature review 4

Дата: 03.12.2026.  
Coordinator: **Business-Мира**, Task №2 User AI / Vico Consultant.

## 1. Проверяемый объект

- Final assembled implementation PR: **#403**.
- Branch: `feature/user-ai-u1`.
- Exact reviewed head: **`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`**.
- Source-pass baseline `main`: **`a678051c0403d1734a2aab649b3458c987b4cf22`**. Final live re-read found current `main` **`999ff99eeaf3bbca320185ded793440b90c471a5`**. Exact `a678051c → 999ff99e` comparison is one commit / two added lines in **`AGENT_LOGIC_ERRORS.md` only**; no User AI, product, runtime, workflow, dependency or implementation source changed. The source verdict therefore remains valid against current main `999ff99e`.
- #403 at final re-read: draft, mergeable/clean, **102 commits / 137 cumulative changed paths**, no coordinator runtime labels.
- Correction from review-3 head `0b14ca93a592d72f1907a61fe38a9c3df44f32bd`: one commit, **23 changed files**, 309 additions / 40 deletions.
- Exactly three paths are new to the cumulative implementation set versus review 3:
  - `app/forum/public-read.test.tsx`;
  - `app/routes/category.tsx`;
  - `app/routes/section.tsx`.
- No schema migration, package/dependency, production binding, cron, secret, grant or external activation change is present in the correction commit.

Business-Мира repeated the assembled U1–U6 source/contract/blast-radius review before CI. Because review 3 already completed a full exact-head review of `0b14ca93...` and the new head is exactly one correction commit above it, while the only later current-main delta is the unrelated `AGENT_LOGIC_ERRORS.md` addition described above, the repeat review revalidated the full contract matrix and all affected cumulative invariants, read every production correction path, inspected new reverse consumers/tests and rechecked the prior source-closed classes for regression.

Coordinator CI/acceptance was **not** launched because one confirmed source/product-contract blocker remains.

## 2. Review scope completed

The pass covered:

1. current service task/workflow, User AI product concept, D-25–D-32, accepted PLAN and review-3 closure criteria;
2. the complete 23-file correction delta and all three newly introduced cumulative paths;
3. FINAL-F02-R1 category/section/Help placement semantics across discovery, contextual navigation and final evidence revalidation;
4. FINAL-F07-R1 loader → browser → typed request → server → final snapshot selected-tag lifecycle;
5. native tag normalization, public-tag eligibility, hidden-only/unused tags, bounds 8/10/256/257, taxonomy outage/overflow and account-switch behavior;
6. reverse consumers of the changed `ForumReader.readTags(limit?)` contract, including the ordinary Tags route;
7. loader privacy/cache/availability behavior for Section and Help;
8. F01-R1 coherent pre-egress/final output snapshot after adding `readTags`;
9. F03 exact-head workflow checkout;
10. F04 current Watch/Save applicability;
11. F05 current visible best-answer projection;
12. F06 current section/category ranking and rename-without-vector-reindex;
13. localization/client decoding for the new category-browse instruction;
14. correction blast radius for network/write/logging/schema/auth/provider/dependency surfaces;
15. author tests and connected harness source for non-vacuous controls;
16. anti-confirmation checks for alternative creation surfaces, tag normalization mismatches and optional taxonomy failure behavior.

Author-local runtime results were inspected only as author evidence. They are not coordinator runtime PASS.

## 3. FINAL-F07-R1 — CLOSED at source level

The prior privacy defect is corrected.

### Client/native boundary

The real Help/Section Editor no longer serializes arbitrary free-text tag draft as `tagIds`.

The loader supplies a bounded projection of the canonical public tag directory:

- source: native `ForumReader.readTags(limit?)`;
- public eligibility remains the ordinary public Tags rule: a tag must be attached to at least one non-hidden topic;
- the projection requests 257 rows and is accepted only when the complete directory is at most 256 keys;
- overflow or optional storage failure becomes **unknown**, not a clipped complete directory;
- no raw Editor tag value is sent to a validation endpoint or used for a per-draft lookup.

`useConsultantEditorTags(publicKeys)` applies the same canonical normalization used by publication for ordinary accepted tag keys (NFKC, trim, collapsed spaces, `en-US` lowercase), applies the Consultant cap, then intersects the native draft with loader-proven public keys.

Consequences:

- existing selected public tags may cross as bounded IDs;
- brand-new/private/hidden-only draft values remain local;
- raw title/body/attachments remain outside the Consultant page context;
- known empty selection remains `[]`;
- non-empty selection with unknown/incomplete taxonomy becomes omitted/unknown;
- account switch does not revive the prior actor's retained selection;
- directory refresh recomputes only for the current actor.

### Server/final boundary

For tag advice, the server independently revalidates every submitted selected ID against the current public taxonomy **before retrieval** and repeats that proof in the final shared native output snapshot. Forged/nonpublic IDs therefore cannot influence retrieval/tag advice, and a tag that ceases to be public before final output invalidates the result.

The added `readTags` final-snapshot reader is transaction-backed like the other native readers; selected tags are not provider input, so this correction does not reopen the interactive provider F01 class.

### Evidence quality

The new regressions are non-vacuous:

- mixed `NODE + private draft + hidden-only` inputs keep only public `node`;
- forged private/hidden selected IDs stop before retrieval;
- late public-tag withdrawal removes tag advice;
- 0/256/257 public-directory cases distinguish complete/overflow;
- optional storage outage stays unknown while programmer errors are not swallowed;
- real Help and Section browser flows assert that title/body/private tag/hidden tag/attachment filename/attachment bytes are absent from the Consultant payload;
- account-switch and taxonomy refresh are covered.

The ordinary Tags page still calls `readTags()` without a limit, so its prior behavior is unchanged.

**FINAL-F07-R1: CLOSED.**

## 4. FINAL-F01-R1 / F03 / F04 / F05 / F06 — remain CLOSED

The correction does not reopen the previously source-closed classes.

1. **FINAL-F01-R1:** interactive query/generation still performs the post-`startDispatch` coherent authority/session/restriction/source proof through one final native snapshot before physical inference. Adding `readTags` extends that snapshot reader; it does not move or split the fence.
2. **FINAL-F03:** U2 still checks out `github.event.pull_request.head.sha` on pull-request runs, with the existing dispatch fallback; U4/U5/U6 use the same exact-head shape.
3. **FINAL-F04:** contextual Watch/Save still reads native current state and final-revalidates it.
4. **FINAL-F05:** current visible best-answer presence remains in the canonical public projection and bounded presentation boolean.
5. **FINAL-F06:** current category/section names still participate in read-side ranking and final source matching without entering vector identity; rename behavior remains immediate.

No correction file changed the provider admission model, index schema, vector document identity, workflow trigger model, Watch/Save repository state or best-answer visibility rules.

## 5. FINAL-F02-R1 — partially corrected

The original review-3 residual had two direct defects:

1. a category-only destination was labelled as a section;
2. a browse-only category could receive wording that implied a new question could be created “here”.

Those two defects are corrected:

- category cards use `categoryLabel`;
- category cards use the new `consultantCategoryBrowse` instruction;
- the global “create” override explicitly does not replace category-browse wording;
- category no-hit uses `no-match-read`, not direct-create wording;
- Section and Help retain their real creation semantics;
- contextual navigation and the placement helper use the same category distinction.

Categories with one or more usable child sections can therefore be a truthful **intermediate browse/selection path**, exactly as permitted by the review-3 closure contract.

## 6. FINAL-F02-R2 — OPEN / blocking residual: an empty category is still treated as a usable placement path

The correction applies the same category-browse outcome to categories with **0, 1 or 2 child sections**. The new author test and connected browser fixture explicitly accept the zero-section case.

That zero-section case still violates the accepted product contract.

### Contract

D-31 requires that after topic discovery finds no good match, Consultant reports the miss and directs the user to **the correct place to create a new topic**.

The accepted PLAN states:

> “При отсутствии хорошего совпадения явно сообщить это и дать доступный путь создания.”

Review 3 allowed a category-only result only as a truthful **intermediate browse/selection path**. A category with zero usable child sections is not such a path.

### Reachable wrong result

For a genuine no-hit whose subject matches one current ordinary category with zero child sections:

1. `consultantPlacement` chooses that category;
2. the card says `categoryLabel + consultantCategoryBrowse`;
3. the notice is `no-match-read`, including when the actor currently has `forum.topic.create` and no `topics.create` restriction;
4. the href is the ordinary Category page;
5. actual `CategoryView` has no topic composer;
6. with zero child sections it also has **no section to choose next**.

Therefore, for an actor who is currently allowed to create topics, the no-hit flow terminates at a browse-only page from which no topic can be created. The required available creation path is missing.

The contextual placement case has the same defect: asking where to post while already on an empty category can return that same empty category instead of a usable Section/Help destination or bounded clarification.

### Final-currentness same-class gap

The existing final evidence callback recomputes the category card and compares the resulting DTO. The card does not encode whether the category still has any usable child section.

Therefore this race remains possible:

1. initial current tree: matched category has one usable child section;
2. materialized result: category-browse card;
3. before final native snapshot: the last child section is removed/moved away while category ID/name remain unchanged;
4. final recomputation produces the **same category-browse card**;
5. equality succeeds even though the destination has become an empty dead end.

The existing late-category regression changes the category name, so it does not prove this usability transition.

### Required closure

One correction package must close the whole same-class defect:

1. A category with **zero currently usable child sections** must not be treated as a terminal/intermediate placement destination.
2. For no-hit/discovery with current create permission:
   - return a genuinely available creation surface (for example the current Help creation surface), **or**
   - ask the one bounded clarification if that can establish a real Section/Help destination.
3. For contextual placement on an empty category, apply the same usable-destination rule.
4. When creation is denied, keep wording read-only and do not promise publication; also do not tell the user to “review its sections” when there are none.
5. Preserve truthful category-browse behavior for categories that have one or more usable child sections.
6. Final evidence must prove **destination usability**, not only category identity/name. A late `1 usable section → 0` transition with unchanged category ID/name must invalidate or recompute to a valid fallback.
7. Add deterministic regressions for:
   - no-hit + empty category + create allowed;
   - no-hit + empty category + create denied;
   - contextual placement + empty category + create allowed/denied;
   - category with one/multiple child sections remains a valid browse intermediary;
   - late `1→0` child-section transition before final output;
   - preserve current Section/Help behavior and no false creation promise under AP-10 restriction.

**FINAL-F02-R2: OPEN.**

## 7. Findings investigated and rejected

No other independent blocking source defect remained after the completed pass.

Specifically:

1. the F07 loader dictionary does not create a second taxonomy; it is a bounded projection of the canonical public reader;
2. publication and the Editor hook use compatible normalization for accepted ordinary tag keys;
3. taxonomy overflow/outage is fail-closed for AI hints and does not block native publication;
4. the stricter retrieval-key validator may disable tag hints for an exotic otherwise legal tag, but it cannot leak private draft data or grant authority; this is a conservative availability limit, not a current blocking privacy defect;
5. the ordinary Tags page remains on the unbounded no-argument `readTags()` contract;
6. the new loader data is public tag-key data, is bounded, and Section/Help signed-in responses remain no-store/private as already required;
7. client decoding admits the new category instruction only through existing localization-message validation;
8. the new English `consultantCategoryBrowse` fingerprint was independently recomputed from the repository's exact fingerprint algorithm and matches `b1ec197b9fec59450035c15abc9f5f0a028ff7d1616a0aaea9ab44108dff9086`;
9. no new schema/dependency/grant/binding/cron/external-call surface was added.

## 8. Runtime evidence status

Business-Лёва reports on exact `d9c5011...`:

- application: 263 files / 3577 tests PASS;
- PostgreSQL: 127 files / 2157 tests PASS;
- U2: 15/15 groups PASS;
- U4/U5/U6 PASS;
- typecheck/lint/schema check/production build PASS;
- controlled U6 corpus 66/66.

These are author-local evidence. GitHub coordinator CI/acceptance was not run or analyzed for this head.

The author also disclosed earlier transient local unit failures whose exact environmental cause was not proved; the later official full run was green. That does not change the source HOLD.

## 9. External gates

Repository source review does not establish live Cloudflare/Neon plan/quota, actual account logging/data-retention settings, real RU/HE/EN model quality, actual token/cost behavior or deployed Worker/Queue/Hyperdrive/Neon behavior.

**Информация не проверена.**

These remain separate owner-gated Stage 6 work.

## 10. Decision

**Final assembled whole-feature review 4: HOLD** on exact #403 head  
`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229` against current main `999ff99eeaf3bbca320185ded793440b90c471a5`.

Source-closed:
- FINAL-F01-R1;
- FINAL-F03;
- FINAL-F04;
- FINAL-F05;
- FINAL-F06;
- FINAL-F07-R1;
- direct label/wording part of FINAL-F02-R1.

Open blocker:
1. **FINAL-F02-R2** — empty category is still accepted as a placement/no-hit browse destination despite having no creation surface or child section; final evidence also does not detect a late last-section removal when category identity/name stay unchanged.

No other independent blocker was confirmed after the full correction/blast-radius/anti-confirmation pass.

Final coordinator CI/acceptance is intentionally **not launched**.

Correction owner: **Business-Лёва**. One complete correction/self-check cycle only; no partial handoff. Preserve every source-closed mechanism above, close FINAL-F02-R2 including the late `1→0` usability transition, repeat the complete assembled author source/contract/blast-radius self-check, and hand one stable exact #403 head back to Business-Мира.

Business-Мира then repeats the assembled-head review against then-current `main`. Only SOURCE-CLEAN permits final coordinator runtime; only coordinator PASS permits an independent whole-feature reviewer who did not implement this head.
