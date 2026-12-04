# Independent whole-feature review R4 — #373 P0–P5

Review implementation PR #373 independently at stable exact:

`806f5454206055158ac0d3aed9d9b00121d22223`

## Required result

Determine whether the complete assembled P0–P5 UI progress preview implementation satisfies the current project/task contracts and is ready for owner merge, or whether confirmed current-task blockers remain.

This is a fresh independent whole-feature review of the current stable head. Do not modify implementation code.

## Source of truth

Start from the current repository and service task sources:
- current `main` and `AGENTS.md`;
- service `RULES.md`, `TASK.md`, `WORKFLOW.md`;
- canonical `PLAN.md`;
- implementation PR #373 at the exact head above;
- current project/source-of-truth documents required by those files.

Do not use prior agent review, correction, coordinator, CI or acceptance conclusions as technical premises. Establish PASS/HOLD independently from the current source and behavior.

## Scope

Review the complete delivered P0–P5 feature and its direct blast radius, including:

- generated route/module composition and Framework/Data Router adaptation;
- client/server handlers, middleware, redirects/status/error semantics;
- browser-safe import boundary;
- local fetch/XHR/resource transport and request lifecycle;
- Pages URL/history/deep-link/new-tab/native-resource behavior;
- fixture state, identity, authorization and typed capabilities;
- auth/settings/attachments/localization/complaints/admin/Owner seams used by preview;
- simulated-save/transient-state boundaries;
- reset/actor/scenario/dispose isolation;
- route/action/UI interaction coverage required by PLAN;
- anti-drift/publication/build-source guarantees;
- P5 cutover and absence of a second preview product/runtime path;
- production-neutral blast radius of shared seams.

## Completion criteria

1. Complete the entire whole-feature review before handoff; first finding does not end the review.
2. Validate every potential finding against current source/contract and classify it as:
   - current-task defect;
   - external current-Stage defect;
   - future-only item.
3. Future-only items are not blockers by themselves.
4. If one path is blocked, continue all other available review paths and list anything genuinely unverified.
5. Do not launch or rerun coordinator CI/acceptance and do not use prior gate results as a substitute for independent review.
6. Do not change implementation, PLAN, schema, dependencies or project contracts during review.
7. Record one consolidated result in:
   `stages/INDEPENDENT-WHOLE-FEATURE-R4.md`
   with the exact reviewed head and either:
   - **PASS** — no confirmed current-task blocker remains; or
   - **HOLD** — all confirmed current-task blockers from the completed review in one package.
8. Update `agents/mark.md` with final status and STOP for handoff to Mira.

If a technical issue would require changing the accepted PLAN rather than reviewing implementation, record the conflict and evidence instead of choosing a new architecture.
