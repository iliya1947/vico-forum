# User AI — final coordinator review 7

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: IN PROGRESS — affected source/contract/blast-radius review complete except mandatory Business-Лёва qualification of one same-class FC-I01 observation.**

Reviewed exact #403 head: **`71880f6bf693e6c99519ad8512e63b79570cf267`**.  
Current main during review: **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.  
#403: 105 commits / 139 cumulative paths.

## Correction lineage

The exact correction lineage from the independently reviewed predecessor `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb` is one aggregate commit:

- 9 files, +337/-16;
- 6 production files;
- 3 regression files.

Business-Мира read the correction source and regressions, traced direct/reverse consumers and rechecked the prior closed FINAL-F01/F02/F03/F04/F05/F06/F07 mechanisms around the changed boundaries.

## FC-I02 — ordinary visible reply in topic summary

Source-correct in the reviewed correction:

1. Topic summary now prioritizes current non-empty question/best-answer evidence and fills remaining bounded slots with ordinary visible replies.
2. Explicit selected reply remains isolated to the selected post.
3. The canonical public source already limits ordinary replies and excludes hidden posts.
4. `buildRetrievalIndexDocument` sourceSignature/inputDigest include ordinary reply identity/revision/text, so a selected ordinary reply disappearing or changing invalidates final proof.
5. Existing evidence count/UTF-8 bounds, server-built citations, provider schema and final native snapshot proof remain intact.

No additional potential finding remained in this family.

## FC-I03 — unique topic result / Open it

Source-correct in the reviewed correction:

1. The client store extracts only the bounded identity of exactly one canonical same-origin topic card; arbitrary URLs, malformed encoding, query-bearing paths and non-topic cards are not accepted.
2. Multiple result cards do not auto-select an ID.
3. The existing deterministic follow-up retains selectedFeature and bounded selectedTopicId only as a hint.
4. The server rehydrates the topic through the canonical reader and returns the current title/path.
5. Hidden/unavailable target falls back without confirming the stale topic.
6. The result is recomputed in the final native snapshot through the existing navigation evidence callback; no client href becomes authority.
7. Existing native current-topic Watch behavior remains separate and unchanged.

No additional potential finding remained in this family.

## FC-I04 — explicit response language

Source-correct in the reviewed correction:

1. The existing summary intent accepts one bounded explicit language suffix; no new autonomous mode is introduced.
2. Supported response language is resolved from the healthy active LocaleRegistry using exact tag/alias/native/display-name matches, with EN/RU/HE grammatical forms needed by the accepted examples.
3. Ambiguous, inactive, unavailable or degraded registry authority fails closed.
4. Only generation receives the response locale. UI route and server-built citation locale remain the request/UI locale.
5. Plain summary still uses the UI locale.
6. Existing summary source/currentness/privacy/provider fences remain unchanged.

No additional potential finding remained in this family.

## FC-I01 — midnight daily budget correction

The implemented correction closes the originally reproduced `reserve-before-midnight → startDispatch-after-midnight` path:

1. `startDispatch` runs under the same account lock/reset path.
2. An unarmed child must now have `created_at >= current UTC day`.
3. Prior-day unarmed reservations are rejected rather than rebooked/refunded.
4. Armed unknown calls remain unresolved; rollover does not settle them or authorize retry.
5. Fresh current-day child reservations, including one under a still-live prior-day parent turn, remain admitted under current counters.
6. Query/document/generation/translation share the same CAS; existing translation reserve/call/concurrency accounting is not changed.

### Mandatory qualification pending — possible post-CAS rollover

Per the direct owner rule, Business-Мира does not classify the following observation as a defect.

Production `WorkersAiProvider.call()` does not physically invoke the binding immediately after `startDispatch` succeeds. It then awaits the final egress/source-authority fence and settlement-registration path; only afterwards does `dispatchPermitted=true` allow the queued `binding.run()`.

Therefore a possible boundary remains:

`reserve/current-day charge → startDispatch at 23:59:59.x → final egress fence crosses 00:00 → physical binding.run starts in the next UTC day`.

The new PG midnight regression covers rollover before `startDispatch`, not this `startDispatch → final egress fence → physical binding.run` interval.

This observation was sent to Business-Лёва in #400 comment **7406953182** for mandatory **defect / non-defect** qualification against the existing PLAN §5 hard daily-budget semantics. Until that verdict it is not a defect and no correction package exists.

## Current gate

- #403 remains exact `71880f6bf693e6c99519ad8512e63b79570cf267`.
- main remains `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.
- No coordinator CI/acceptance is launched while the FC-I01 same-class qualification is unresolved.
- If Business-Лёва qualifies the observation non-defect and implementation/main remain unchanged, review 7 can close SOURCE-CLEAN.
- If Business-Лёва qualifies it as a current defect, one bounded residual correction is required before coordinator runtime.
- Stage 6 inactive; Task #1/#3 separate; owner merge remains blocked.
