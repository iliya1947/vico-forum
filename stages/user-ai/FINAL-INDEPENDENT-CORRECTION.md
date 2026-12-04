# User AI — final correction after independent review

04.12.2026, Business-Мира.  
Frozen implementation base: #403 `feature/user-ai-u1` exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**.

Source:
- independent review Марка: [FINAL-INDEPENDENT-REVIEW.md](FINAL-INDEPENDENT-REVIEW.md);
- mandatory technical qualification Business-Лёвы: [FINAL-INDEPENDENT-QUALIFICATION.md](FINAL-INDEPENDENT-QUALIFICATION.md).

## Decision

Business-Лёва qualified all four independent observations separately as **current User AI v1 defects**:

1. midnight daily-budget rollover;
2. topic summary omits ordinary visible reply;
3. `Open it` loses identity after one unambiguous topic result;
4. explicit response-language override disables summary.

Counts: **4 current defects / 0 non-defects / 0 future-readiness**.

One bounded aggregate correction cycle is assigned to **Business-Лёва**.

No other change is authorized by this package.

## FC-I01 — midnight daily-budget rollover

### Confirmed defect

A reservation created before 00:00 UTC can remain live across rollover. `startDispatch` resets the account's current-day counters and can then grant dispatch on that old reservation without charging/rechecking the new daily window. A subsequent new reservation can consume the full new-day limit again.

This is a current query/document admission defect under PLAN §5 daily hard caps and reset semantics, not Stage-6 work.

### Required closure

1. Under the existing account lock, an unarmed pre-rollover reservation must not grant a current-day dispatch outside current daily caps.
2. Either:
   - reject the old unarmed reservation after rollover; or
   - rebook/re-account it into the current window and re-check the applicable current account/purpose/call/user/reserve limits before grant.
3. Preserve:
   - no-refund semantics;
   - owner/dedupe proof;
   - translation reserve;
   - unknown armed-attempt exclusion;
   - same-window valid behavior.
4. Rollover alone must not settle or authorize retry of an unknown physical call.
5. Add deterministic real-PG regression for query and document across both sides of midnight plus same-window positive/negative controls.

Do not add provider I/O locks or Stage-6 billing assumptions.

## FC-I02 — topic summary omits ordinary visible replies

### Confirmed defect

For topic-level explanation, canonical public source already contains bounded ordinary visible replies, but `explainCurrentTopic` selects only question/best-answer. A useful visible ordinary reply can therefore be omitted entirely; with hidden question + visible reply the request can return without an answer.

This violates the current summary contract requiring bounded useful visible answers as eligible evidence.

### Required closure

1. Topic-level bounded evidence selection must be able to include a useful ordinary visible reply, especially:
   - no best answer + question + useful ordinary reply;
   - hidden/unavailable question + useful ordinary reply.
2. Existing best-answer precedence may remain.
3. Preserve all current:
   - source eligibility;
   - byte/token/evidence-ID bounds;
   - citations built by server;
   - final visibility/currentness proof;
   - no private/hidden/raw-editor egress.
4. If no eligible useful source exists, truthful local fallback remains allowed.
5. Do not add unbounded post scans, extra provider calls or a second ranking/model phase.

Add deterministic regressions for question+reply, visible-reply-only, selected explicit reply, and late source visibility loss.

## FC-I03 — `Open it` after one unambiguous topic result

### Confirmed defect

The existing continuation flow recognizes `Open it`, but after a turn with exactly one canonical topic-card the store retains only feature=`search`, not the identity of that unique selected topic. The follow-up therefore opens generic Search instead of the known topic.

This is a narrow current continuation defect, not a request for general pronoun resolution or richer conversation memory.

### Required closure

1. For exactly one unambiguous canonical topic-card in the same actor/session/consultation, retain bounded resource identity needed by the existing deterministic follow-up.
2. On `Open it`, server must revalidate that topic canonically/currently before returning the topic card/destination.
3. Preserve:
   - client hint is not authority;
   - arbitrary client URL is never trusted;
   - hidden/unavailable topic is not confirmed;
   - multiple/ambiguous results do not auto-select a topic;
   - session-only/tab-local memory boundaries.
4. Do not add general anaphora/NLP, LLM intent parsing, full transcript persistence or automatic browser redirects.

Add regressions for:
- one unique current topic → `Open it` returns that topic;
- target becomes hidden/unavailable → truthful fallback/no false confirmation;
- multiple results → no automatic arbitrary selection;
- existing native current-topic follow-up remains unchanged.

## FC-I04 — explicit response language disables summary

### Confirmed defect

Supported summary intent with an explicit response-language suffix (EN/RU/HE examples) is rejected by the current intent recognizer and never reaches generation. When generation does occur, it only uses UI locale.

PLAN explicitly allows an ordinary answer in current UI locale **or an explicitly requested supported language**, without changing UI locale.

### Required closure

1. Recognize an explicit supported response-language qualifier on the existing topic-summary intent.
2. Separate:
   - UI/route/citation locale;
   - requested response locale for generation.
3. Without explicit override, preserve current UI-locale behavior.
4. With supported override, generation receives the requested response locale.
5. Preserve all existing summary eligibility/currentness/privacy/evidence bounds.
6. Unsupported or ambiguous language request must fail safely without promising unsupported behavior.
7. No background translation, second model call, locale switch of the UI, or new summary mode.

Add paired EN/RU/HE regressions for plain summary and explicit cross-language summary.

## Mandatory author self-check before handoff

Business-Лёва must complete the entire correction before handoff and must not hand partial fixes.

Before one stable #403 handoff:

1. inspect the complete diff from `00029865...`;
2. re-check all direct/reverse consumers for the four affected mechanisms;
3. re-check the prior closed FINAL-F01/F02/F03/F04/F05/F06/F07 mechanisms for blast-radius;
4. scan same-class boundaries:
   - reserve/dispatch daily-window logic for query/document/generation/translation identities without expanding inactive future consumers;
   - topic-summary selection/citation/currentness for question/best-answer/ordinary reply;
   - unique-result continuation identity and hidden/ambiguous cases;
   - explicit response-language parsing versus UI locale and unsupported language;
5. run local applicable unit/PG/browser/source checks, but do **not** treat them as coordinator acceptance;
6. make no Stage-6 activation, provider binding/secret/cron/traffic change;
7. do not change Task #1/#3 or permanent docs;
8. hand Business-Мира one stable exact #403 head with exact diff inventory and evidence.

## Next gates

After Business-Лёва handoff:

1. Business-Мира performs a new complete affected-source/contract/blast-radius review on the new exact head.
2. Only SOURCE-CLEAN permits coordinator CI + applicable acceptance.
3. Only coordinator PASS permits repeat independent whole-feature review by **Марк** on that same exact head.
4. Owner merge remains blocked until independent PASS.
