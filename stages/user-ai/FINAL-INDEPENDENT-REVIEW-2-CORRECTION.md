# User AI / Vico Consultant — repeat independent review 2 correction

Frozen implementation base: draft PR #403 **`033d4c8a74a3d651960e64716b5e32f29db282f9`**.

Business-Лёва completed the mandatory qualification of Марк R2-01–R2-03: **3 current-v1 defects / 0 non-defects / 0 future-readiness-only**. Source: [FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md](FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md).

## Assignment

One bounded aggregate correction cycle is assigned to **Ада**. Business-Мира remains coordinator. Business-Лёва is the qualification/architecture owner for this package and is not assigned implementation because no PLAN revision or technical escalation was established.

Do not hand off after fixing one finding. Complete all three families, the required same-class census and the affected source/contract/blast-radius author self-check, then hand Business-Мира one stable exact #403 head.

Do not run or analyze coordinator CI/acceptance. Do not activate Stage 6. Do not touch Task #1 ChatGPT-control or Task #3 Admin/Moderation AI.

## R2-01 — verified-empty must not collapse with source-unavailable

Required closure:

1. Preserve a distinction through Consultant discovery/navigation between:
   - successful bounded no-hit;
   - canonical/source read unavailable or unverifiable.
2. Healthy verified-empty may keep the current correct no-hit/placement next step.
3. Source-unavailable must not be presented as “no suitable topic exists” and must not recommend creating a new question **because the search failed**.
4. Keep truthful neutral limitation/fallback and an available canonical Search/Help navigation path.
5. Topic cards still require confirmed current public evidence.
6. Preserve native Search/Help lexical results when optional semantic/index/structure assistance fails; do not turn the correction into a global throw or discard canonical lexical output.

Mandatory author controls in both ordinary forum and Help scope:
- successful empty;
- valid current topic;
- lexical reader failure;
- lexical hit + current public snapshot failure;
- hidden/ineligible topic after successful current verification;
- optional semantic failure with healthy canonical read;
- optional structure-matcher failure with healthy canonical read;
- missing projection dependency / cancellation / partial hydration as applicable neighboring exits.

Also preserve final source/currentness guards and existing `no-match-read` behavior for create-denied/AP-10 cases.

## R2-02 — supported specialized Help intents outrank generic placement

Required closure:

1. If the existing catalog has already recognized an unambiguous supported Help/navigation intent, generic placement must not steal it before the specialized instruction is returned.
2. The accepted product example about an incorrect translation must reach the specialized translation Help instruction:
   - without page context;
   - from an unrelated section;
   - RU / EN / HE.
3. Cover the qualified same-class overlap for the already-supported **report/complaint mechanism** intent.
4. Preserve explicit topic discovery/search intent and ordinary generic placement/clarification when the user is actually asking where to post a discussion.
5. Do not broaden this into universal NLP, arbitrary regex priority or new Help features.

Author census must trace:
permitted catalog → selected intent → placement/discovery early returns → topic/action guards → final disclosure/placement validation → clarification/continuation where applicable.

Preserve denied report/AP-10 behavior and current localization/routes.

## R2-03 — safe HTTP 202 markers are not service-unavailable

Required closure:

1. Decode only the specified safe `202 {status:"in-progress"|"completed"}` markers into explicit typed client outcomes.
2. Carry them through current actor/session/consultation/turn/generation guards to localized panel/live-region states.
3. `in-progress`: tell the user that previously started work for this consultation is still in progress; do not claim a new turn started, do not start polling/retry/inference automatically.
4. `completed`: tell the user that the prior turn is already closed. If a still-valid matching local result exists, it may be reused; otherwise do not promise a recoverable answer and require a new explicit user turn.
5. Do not persist private response/query/transcript for replay and do not add server-side answer caching.
6. Keep real unavailable/revoked/invalid/malformed responses distinct and fail closed for unknown statuses.
7. Preserve one physical provider call, unknown-outcome hold, quotas/no-refund, purpose/dedupe and final session/disclosure fences.

Mandatory controls:
- in-progress marker;
- completed marker;
- ordinary 200 result;
- real unavailable/503;
- malformed/unknown 202 status;
- provider-timeout → explicit next user turn;
- stale response / account-session cancellation;
- RU / EN / HE visible messages.

Direct Search/Help optional embedding paths are not new consumers of Consultant 202 DTO and must remain unaffected.

## Scope boundaries

Do **not**:
- change the accepted product concept or PLAN;
- redesign accounting, provider models, budgets, admission identity, migrations or schema;
- reopen FC-I01–FC-I04 or prior FINAL-F01–F07 without a new concrete contradiction;
- add persistent consultation memory, automatic polling/retries or Stage-6 resources;
- perform unrelated refactoring.

## Author handoff requirements

Before handoff:

1. Read the complete affected diff and all reverse consumers touched by the three families.
2. Complete the same-class census described above; first fixed example is not enough.
3. Add/adjust regression coverage at the actual production boundaries, not only isolated helpers.
4. Run available author-level lint/typecheck/tests/build/local PG/browser checks that are available in the author environment, clearly separating unavailable checks from PASS claims.
5. Re-check that #403 implementation head is one stable exact commit after the full package and that unrelated Task #1/#3 changes are absent.
6. Update the author result with exact inventory, evidence and limits.
7. Handoff once to Business-Мира. No coordinator SOURCE-CLEAN/PASS claim by the author.

After author handoff: Business-Мира fresh affected source/contract/blast-radius review → repeat independent whole-feature review by an eligible non-author on the same unchanged exact head → only after both review layers complete without open current-task findings, Business-Мира launches applicable CI/acceptance → owner merge only after all gates PASS. Current AGENTS.md controls this order.
