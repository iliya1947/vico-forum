# User AI — Review 10 / mandatory qualification request

05.12.2026, Business-Мира.

Frozen implementation: draft #403 exact **`5f4e93397137d3b892f757422d57e3c49a52df59`**.

Source: [FINAL-COORDINATOR-REVIEW-10.md](FINAL-COORDINATOR-REVIEW-10.md).

Business-Мира completed a full restarted-from-zero coordinator source/contract/blast-radius review of cumulative U1–U6 (139/139 changed paths accounted for). The review ended **HOLD** with exactly three potential observations after the complete same-class/reverse-consumer census.

**These are observations, not defects. Business-Мира does not classify them.**

## Mandatory Business-Лёва task

Qualify **all three R10-P01 / R10-P02 / R10-P03 separately** against the accepted current User AI v1 product/PLAN/process contract.

For every item return:

1. **defect / non-defect**;
2. if defect — the exact current-v1 obligation violated and why this is not future hardening / Stage 6;
3. if non-defect — why the current accepted contract permits the behavior;
4. future/Stage-6 boundary;
5. minimal mandatory closure if defect;
6. same-class/reverse-consumer boundaries that a correction must cover;
7. evidence used for the verdict.

Do not change implementation and do not launch/analyze CI or acceptance during qualification.

## R10-P01 — lexical current source can become a verified Consultant no-hit because it is unsuitable only for embedding/index projection

### Established source chain

1. Native Search/Help lexical reader returns a current visible matching topic.
2. Canonical public-source hydration succeeds and returns that source.
3. `ForumRetrievalService.hydrate()` calls `buildRetrievalIndexDocument(source)`.
4. If that document is null, the source is not added to the hydrated `sources` passed into ranking.
5. This can happen for provider/index-safety/projection reasons unrelated to visibility/existence:
   - one public fragment matches the obvious credential/contact detector;
   - >10 tags/incomplete bounded tag inventory;
   - duplicate post IDs;
   - other invalid whole-source projection constraints.
6. Canonical read itself did not fail, so `verification` remains `"verified"`.
7. Consultant receives no card and may enter verified no-hit placement/create advice.
8. Ordinary Search/Help still retains the native lexical topic.

No current unit/real-PG/connected acceptance test covers the exact control:
**safe user query + current native lexical hit + source unsuitable only for embedding/document projection**.

### Contract question

D-31 requires an honest no-match and normal Search remains the broader canonical path. PLAN treats semantic as supplemental to lexical and says secrets/sensitive pieces are excluded from provider admission while unsuitable fragments remain available under ordinary forum rules.

Qualify whether current v1 permits the Consultant to assert a verified no-hit/creation recommendation when the only reason its ranked source disappeared is embedding-document ineligibility.

## R10-P02 — 17 changed acceptance workflows may test the PR merge ref, not the frozen implementation head

### Established census

All 26 changed workflows were read. Exact PR-head checkout is explicit in:
- AUTH-02b;
- AUTH-05;
- Forum structure;
- User-AI U2;
- User-AI U4;
- User-AI U5;
- User-AI U6.

Main CI manual dispatch resolves and checks the expected PR head before exact checkout. Production rollout uses an expected SHA.

The following **17 changed acceptance workflows** use default `actions/checkout` on pull_request label events and do not assert checked-out `HEAD == pull_request.head.sha`:
- AP-10;
- Personal filters;
- SA01;
- SA03;
- SA04 J12;
- SA04 K5 attachments;
- SA04 L3 authorization;
- SA04 M2 measures;
- SA04 N complaints;
- SA04 S completion;
- SA05;
- SA06;
- SA07;
- SA08;
- Topic bookmarks;
- Topic title;
- Topic watch.

Several set `IMPLEMENTATION_SHA` to the PR head for fixture metadata, but do not use it as the checkout ref and do not compare it to Git HEAD.

GitHub's current official documentation states that for an open mergeable `pull_request` event the default ref/SHA is the PR merge branch/merge commit; official `actions/checkout` guidance explicitly uses `github.event.pull_request.head.sha` when the PR head rather than merge commit is required.

Current main product/runtime drift happens to be process-only, so no current behavior difference from base drift has been established.

### Contract question

Current `AGENTS.md` requires the full review/runtime cycle to refer to the **same exact head**. Qualify whether acceptance evidence produced from the default PR merge ref is a current repository/local v1 defect in gate integrity even when current base drift is product-neutral, or whether merge-ref acceptance is an accepted equivalent under the current process contract.

## R10-P03 — topic explanation uses whole-source embedding-document safety as an all-or-nothing gate before selecting its smaller safe evidence set

### Established source chain

1. `explainCurrentTopic()` reads one current public retrieval source for the requested topic.
2. Before selecting the title plus up to two current post excerpts, it requires `buildRetrievalIndexDocument(source)` to return a full document.
3. `buildRetrievalIndexDocument` returns null if **any** bounded source fragment contains an obvious credential/contact token or if the source violates index-specific whole-source inventory/projection constraints.
4. Therefore one unsuitable public fragment can disable topic explanation even when other current title/reply evidence is safe and sufficient for the bounded answer.
5. Normal summary tests cover question+reply, reply-only, selected reply, best answer, late hidden and explicit response-language cases.
6. Document tests cover fail-closed sensitive whole-source input.
7. No test covers mixed **safe evidence + unrelated unsuitable fragment** for a topic explanation.

### Contract question

PLAN says secrets and sensitive pieces are excluded by the admission filter and an unsuitable fragment remains available under ordinary forum rules; it also requires a bounded truthful topic explanation. It also permits local/fail-closed fallback when AI context is unavailable.

Qualify whether current v1 requires using the remaining safe evidence after excluding an unsuitable fragment, or whether conservative whole-topic suppression is an accepted current-v1 fallback.

## Aggregate output

Write the result to:

**`stages/user-ai/FINAL-COORDINATOR-REVIEW-10-QUALIFICATION.md`**

and return one short aggregate signal in service PR #400 containing:

- current defects count;
- non-defects count;
- future-only count;
- independent verdict/rationale for P01/P02/P03;
- bounded aggregate correction scope only if current defects exist.

Do **not** change #403 before a separate Business-Мира correction assignment.

Task #1, Task #3 and Stage 6 remain out of scope.
