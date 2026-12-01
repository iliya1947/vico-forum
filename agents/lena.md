# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Draft #412. Complete PLAN §14–16; prior checkpoints in WORKFLOW.md.

### P3 ordinary notifications and public navigation — source checkpoint, ACTIVE

- Draft #412 exact `d0bfcad820ce573cb22ed08b0e2b0f6e9ae33301`; accepted P2 base unchanged. Whole diff 42 files / 24 commits; increment 4 files / 3 commits.
- Local ForumWriter now records ordinary notices from topic/reply publication and published edits. Uses original publishedMentionRecipients parser; reply candidate union = topic author, parent author, watchers; reply wins over mention for the same recipient/post. Controller-local consumed suppression pairs prevent later revision backfill after Mute/Block; notices retain read status and replay remains idempotent. Existing complaint notices, production SQL, application actions and authorization unchanged. The shared reader exposes these same transient facts.
- Added original route-action case for topic mention, reply/mention precedence, no self/quote/code notification, revision-only new mentions, repeat/removed/reintroduced mention, foreign inbox denial, open/read, muted/blocked no-backfill and later new reply. Added actual-screen recipient inbox case (publish -> switch through local auth -> open notice -> canonical post anchor) and public home/category/section/topic/profile, tags/popular/unanswered/unread, search success/no-data, history back and 404 recovery.
- Reviewed changed source and direct contracts against current PROJECT/PROJECT_STATE and editor contract. No tests, typecheck, build, CI or browser executed. Actual browser behavior, full navigation/pagination/locale matrix and complete P3 acceptance not established. This is local in-memory simulated persistence, not proof of production delivery/concurrency.
- Next P3: complete Auth/Settings browser interactions, including synthetic mail path; admin/authorization/measures/complaints/Owner visible actions; explicit action/control inventory and full author self-check. No P4/P5/handoff yet.

No CI; handoff to Mira only after full P3 author self-check.
