# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Draft #412. Prior checkpoints in WORKFLOW.md.

### P3 interaction outcome and harness isolation correction — author review ACTIVE

- Draft #412 exact `985fc58b12659c1e4058c30bafb0f7cef7135009`; base remains accepted P2 `57637a768ce71161289b20c7e088a9e54c19b015`. Whole diff 48 files / 58 commits; exact increment from `a0d074db95c0e6b48fdbb45b83cec4a71cbd9361` one test file / two commits / +135 −75. No production/runtime changes in this increment.
- Confirmed and corrected partial setup/unmount cleanup defect: each acquired resource now registers its release, all releases run in reverse order even if one throws, afterEach provides fallback; restore browser storage, address, transport/bridge, provider and document lifecycle. Removed duplicated per-case storage cleanup. Submit helpers require connected, visible, enabled controls; repeated password failures must produce a fresh action result.
- Added actual read-state writer acknowledgement and disappearance from Unread list; positive image/inline/download and published text-preview Blob href checks; original appeal context expansion before resolution. Source compared with TopicView, attachment presentation, P2 raw facts/readers and Complaint appeal view. Native browser behavior remains P4.
- Reconciled additional actual Admin/Measures/Owner, Editor, Help, Complaint and Auth handler/view/fixture contracts. Both error journals updated. PROJECT/PROJECT_STATE unchanged. No CI/test/typecheck/build/browser execution; no runtime PASS.
- Remaining: final consolidated source-only gate across the route/action/control catalogue and whole diff at this corrected head, explicitly separating P4 browser acceptance. P3 ACTIVE; no handoff or P4/P5/Stage 6.
