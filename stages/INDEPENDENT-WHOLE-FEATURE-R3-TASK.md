# Independent whole-feature review R3 — #373 P0–P5

Review implementation PR #373 independently at stable exact:

`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

## Result required

Determine whether the assembled P0–P5 UI progress preview implementation satisfies the current project/task contracts and is ready for owner merge, or whether current-task blockers remain.

This is a fresh independent whole-feature review after a changed implementation head. Do not modify implementation code.

## Source of truth

Start from the current repository and service task sources:
- current `main` and `AGENTS.md`;
- service `RULES.md`, `TASK.md`, `WORKFLOW.md`;
- canonical `PLAN.md`;
- implementation PR #373 at the exact head above;
- current project/source-of-truth documents required by those files.

Do not use prior agent review, correction, coordinator, CI or acceptance conclusions as technical premises for the assessment. Establish PASS/HOLD from the current source and behavior yourself.

## Review scope

Review the complete delivered P0–P5 feature and its direct blast radius, including the contracts that make the preview a real shared-code forum rather than a parallel product:

- generated route/module composition and Framework/Data Router adaptation;
- client/server handlers, middleware, error/redirect/status semantics;
- browser-safe import boundary;
- local fetch/XHR/resource transport and request lifecycle;
- Pages URL/history/deep-link/new-tab/native-resource handling;
- fixture state, identity, authorization and typed capabilities;
- auth/settings/attachments/localization/complaints/admin/Owner seams used by the preview;
- simulated-save/transient-state boundary;
- reset/actor/scenario/dispose isolation;
- route/action/UI interaction coverage required by PLAN;
- anti-drift/publication/build-source guarantees;
- P5 cutover and absence of a second preview product/runtime path;
- production-neutral blast radius of shared seams.

## Completion criteria

1. Complete the entire whole-feature review before handing off; the first finding does not end the review.
2. Validate each potential finding against current source/contract and classify it as:
   - current-task defect;
   - external current-Stage defect;
   - future-only item.
3. Future-only items are not blockers by themselves.
4. If a path is blocked, continue every other review path that remains available and list anything genuinely unverified.
5. Do not launch, rerun or use GitHub CI/acceptance as a substitute for the independent source/behavior review.
6. Do not change implementation, PLAN, schema, dependencies or project contracts during review.
7. Record one consolidated result in:
   `stages/INDEPENDENT-WHOLE-FEATURE-R3.md`
   with the exact reviewed head and either:
   - **PASS** — no confirmed current-task blocker remains; or
   - **HOLD** — all confirmed current-task blockers from the completed review, together in one package.
8. Update `agents/mark.md` with the final status and STOP for Mira handoff.

If a technical question requires changing the accepted PLAN rather than reviewing its implementation, record the conflict with evidence instead of choosing a new architecture during review.
