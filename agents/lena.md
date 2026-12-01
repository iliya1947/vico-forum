# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Implementation Draft #412. Complete PLAN §14–16; previous checkpoints in WORKFLOW.md.

### P3 attachments, mentions and Help interactions — source checkpoint, ACTIVE

- Draft #412 exact `60826a805b40d1a7a6fb46dbf630e0de9be403ee`, accepted P2 base unchanged. Whole diff 39 files / 21 commits; increment 4 files / 2 commits.
- Native Markdown profile links (including mentions) now use existing BrowserAddress presentation seam, alongside message permalinks. Canonical mention/quote source and production URLs preserved; external and unrelated links unchanged. Relative fetch string inputs explicitly resolve against hosted document base before generic resource dispatch.
- Added two integrated actual-UI cases: mention suggestion via real mentions GET and selection, paste/copy code, delayed real XHR upload, invalid PNG refusal, Retry/Remove, successful selected-file publication and byte equality; actual Help question form, similar results, publication, reply, best-answer selection, confirmation and solved-list read. Existing Markdown link regression extended to mention links. Actual controls and direct handler/reader contracts reviewed, but these cases have not been executed. No CI/typecheck/build/Chromium.
- Limitation: ordinary new reply/mention notification creation is not implemented by the accepted P2 transient forum writer; existing inbox/read transitions work with fixture notices. Assess this against P3 coherent interaction requirements rather than claiming delivery. Full editor validation/attachment scenario coverage and public navigation not yet established.
- Next: public navigation, remaining Auth/Settings (including synthetic mail browser interaction), administrative/authorization/measures/complaints/Owner actions, complete action coverage inventory and full author self-check. No P4/P5/handoff yet.

No CI; handoff to Mira only after full P3 author self-check.
