# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Draft #412. Complete PLAN §14–16; prior checkpoints in WORKFLOW.md.

### P3 measures and appeals — source checkpoint, ACTIVE

- Draft #412 exact `c99f97251faa1fdd03ff9145a51ee81bfce481c6`; accepted P2 base unchanged. Whole diff 46 files / 32 commits; increment five files / two commits.
- Added selectable scenario `measures` (22 P3 profiles): shared raw active member has independent active profile-edit restriction and expired topic-creation restriction with a historically submitted pending appeal. Existing measure reader derives moot status; baseline unchanged. Raw integrity now admits chronologically valid expired measures, still rejects non-finite dates or expiry before/equal creation. No product route/permission/service changes.
- Added scenario integrity/own-loader regression and actual screen interaction case for exact target search, missing restriction refusal, group/indeterminate checkbox controls, custom duration, creation redirect, own active/expired list and detail, restriction on publishing, three sequential appeals (reject, accepted change, accepted lift), explicit change/lift, queue navigation, independent measures and significant History, non-manager denial. Actor switching uses existing local Auth endpoints/provider result, not fixture identity rewrites. Existing P2 action cases remain.
- Read current PROJECT/PROJECT_STATE to end and used unchanged Admin/Authorization contract from prior checkpoint. Checked changed source, measure forms/DTOs, typed validation and transport contracts. No tests, typecheck, build, CI or browser executed. Runtime behavior and all pending/error cases remain unverified. No full P3 PASS.
- Next: Complaints/Attention real controls, Owner, outstanding Auth/mail/browser and cross-cutting interactions, full action inventory and author self-check. No P4/P5/Stage 6 or handoff.

Next: Complaints/Attention interactions. No CI; handoff to Mira only after full P3 author self-check.
