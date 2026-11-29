# Лена — UI progress preview

- Current assignment: **P2-B8b2** on Draft #385, base exact `73fda05d1ecf18921a17fed994974e000827eec2`.
- Implement only typed `AuthorizationManagementCapability.readUserManagementState(userId)` against the accepted B8a/B8b1 raw authorization + transient identity model and exercise the real privileged-profile read path.
- Preserve exact Owner projection and production `AuthorizationUserManagementState` shape, including `elevatedRoleIds`; invalid/missing targets must use existing typed errors.
- Do not implement other management list/read primitives or any authorization writer in B8b2. No P3, merge or deploy.
- Perform source self-check only; do not run CI. Handoff exact head to Mira through `WORKFLOW.md`.
- `WORKFLOW.md` is authoritative.
