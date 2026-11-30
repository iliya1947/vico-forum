Этот файл хранит персональную рабочую память Лены по задаче ChatGPT-control.

# Лена — active Stage G handoff

1. Implementation PR: **#411**.
2. Branch: `feature/chatgpt-forum-control-stage-g`.
3. Base: accepted Stage F exact `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
4. Initial setup head: `adcb94ac63a9554425822c4e10bda9fb6e6f01a7` (tree-identical, 0 changed files).
5. Coordinator Stage F result: **PASS**. F-F01–F-F05 closed.

## Stage G bounded result

Connect only the existing v1 canonical write families assigned to Stage G:

1. Authorization:
   - `create_custom_role`;
   - `rename_custom_role`;
   - `delete_custom_role`;
   - `replace_role_grants`;
   - `assign_user_role`;
   - `set_user_permission_override`.
2. Administrative measures:
   - `create_measure`;
   - `change_measure`;
   - `lift_measure`;
   - `resolve_measure_appeal`.
3. Account lifecycle:
   - `deactivate_account` for the prepared foreign active account through the existing canonical exact-Owner lifecycle path.
4. Registration policy:
   - `set_google_registration`;
   - `set_email_registration`.

## Acceptance / implementation boundaries

1. Reuse existing canonical domain writers and native web paths. Do not create a second RBAC, measures, settings or lifecycle backend.
2. Preserve live exact Owner/session/active-account checks, current permissions, AP-10/hierarchy/issuer-floor rules, native CAS/version semantics, History and notifications/events where the canonical operation has them.
3. Reuse accepted C–F closed inspection → immutable task → dispatch/replay/receipt/status framework. No generic executor or arbitrary mutation path.
4. Prove native web parity for every connected Stage-G write family, replay/no-op where applicable, stale/conflict and **A→B→A** changes required by the accepted PLAN.
5. Account deactivation remains only the existing allowed foreign-active-account operation. Reactivation, hard delete, retention purge, foreign credential/session control and own account/security mutations are out of scope.
6. Registration scope is only Google and email/password **new-registration flags**. Do not expand to Stage-6 provider/secrets/deployment work.
7. Complaints writes/priority weights are Stage H and remain out of scope. Stage I, production/external activation and both AI tracks remain untouched.
8. Add repository/local acceptance sufficient to prove Stage-G semantics without faking canonical domain success.

## Handoff back to Мира

After implementation:
1. perform full source-level author self-check of the entire bounded Stage G and its interaction with accepted C–F;
2. inspect reverse consumers affected by any shared writer extraction or contract change;
3. hand one stable exact #411 head to Мира through #400;
4. do **not** run or analyze CI/acceptance;
5. do not start Stage H.
