# User AI — final coordinator review 7

04.12.2026, Business-Мира. Task №2 / draft #403 `feature/user-ai-u1`.

**Status: HOLD — confirmed post-CAS residual of FC-I01; bounded correction assigned to Business-Лёва.**

Reviewed exact #403 head: **`71880f6bf693e6c99519ad8512e63b79570cf267`**.  
Current main at qualification closure: **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**. The drift from the reviewed baseline is one added line in `AGENT_LOGIC_ERRORS.md`; User AI product/runtime/contracts are unchanged.  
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

### Post-CAS rollover qualification — CONFIRMED current defect

Under the direct owner rule, Business-Мира did not classify this observation independently. Business-Лёва completed the qualification on the same frozen implementation head. Full report: [FINAL-FCI01-POST-CAS-QUALIFICATION.md](FINAL-FCI01-POST-CAS-QUALIFICATION.md).

**Verdict: current User AI v1 defect (A), residual of the existing FC-I01 family.** It is not a fifth independent finding family and not Stage-6/future-readiness.

Confirmed seam:

`current-day reserve → startDispatch/CAS before 00:00 → mandatory final source/authority fence crosses 00:00 → physical binding.run begins after 00:00`.

Business-Лёва reproduced the actual provider/store path with real PostgreSQL 17.6 for query and document: **2 counterexamples / 6 controls**. The original before-CAS rollover is fixed; the post-CAS physical-start seam remains.

The current hard daily-budget contract does not define durable `startDispatch` as the accounting day of a later physical call. A bounded residual correction is therefore required.

Correction contract: [FINAL-FCI01-POST-CAS-CORRECTION.md](FINAL-FCI01-POST-CAS-CORRECTION.md).

Required outcome, without broadening scope:

1. preserve the current before-CAS prior-day rejection;
2. conservatively cover already armed/unsettled prior-window exposure in current-day headroom before another current-day admission can reuse that capacity;
3. preserve daily/purpose/user/call/translation-reserve/concurrency bounds;
4. preserve unknown-outcome, owner/dedupe, no-refund and settlement semantics;
5. preserve FINAL-F01-R1 final source/authority fence and do not hold a DB lock across provider I/O;
6. regression must exercise the real adapter path through actual `binding.run` for the post-CAS rollover.

FC-I02, FC-I03 and FC-I04 remain source-clean and are not reopened by this residual.
## Current gate

- #403 remains frozen exact `71880f6bf693e6c99519ad8512e63b79570cf267`, 105 commits / 139 paths.
- Current main is `973f808146b25559d1f1f04fb8b51bf538dbebe8`; drift from the coordinator baseline is log-only.
- Review 7 decision: **HOLD** solely on the confirmed post-CAS residual of FC-I01.
- One bounded residual correction/self-check cycle is assigned to **Business-Лёва**. No partial handoff.
- Coordinator CI/acceptance remains prohibited until a new stable #403 head is source-reviewed and reaches SOURCE-CLEAN.
- After SOURCE-CLEAN: coordinator runtime on that exact head; only coordinator PASS permits repeat independent whole-feature review by Марк.
- Stage 6 inactive; Task #1/#3 separate; owner merge remains blocked.
