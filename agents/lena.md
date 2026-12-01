# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Draft #412. Complete PLAN §14–16; prior checkpoints in WORKFLOW.md.

### P3 ordinary Admin and authorization controls — source checkpoint, ACTIVE

- Draft #412 exact `94eea691cb10f9ef622fc01657e8729a72baed86`; accepted P2 base unchanged. Whole diff 44 files / 30 commits; increment one file / three commits.
- Reused original P2 admin/authorization capabilities and route-action cases; no new admin screen or production writer. Added three integrated actual-control scenarios: create/rename/reorder categories/sections, reparent section through destination picker, move topic through existing inline context and picker, public reader/admin section/History consistency and search; pin/unpin/close/reopen, title/body source correction, revision disclosure, hide/restore post and topic, guarded inspection and History; six canonical Owner authorization forms, assigned-role delete conflict, deny/allow/inherit overrides, restore original role and delete custom role, Admin directory/profile navigation and read-only non-Owner projection plus forbidden Forum & roles entry.
- Fixed prior authored Privacy heartbeat request path to actual `/en/presence` (not `/api/presence`). Read current Admin Panel and Authorization contracts to end; checked affected actual forms, route exports, DTOs, fixture state and existing typed writers. No tests, typecheck, build, CI or browser executed. These are authored scenarios, not proven runtime PASS.
- Remaining: administrative Help moderation and pagination/denied transitions not comprehensively exercised by new screen cases; complete measures, complaints/attention, Owner interactions; unresolved synthetic mail browser path and outstanding Auth/cross-cutting interactions; finish explicit control/action inventory and full author self-check. P3 ACTIVE; no handoff/P4/P5/Stage 6.

Next: measures interactions. No CI; handoff to Mira only after full P3 author self-check.
