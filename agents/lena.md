# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Implementation Draft #412. Continue complete PLAN §14–16 scope. Prior checkpoints in WORKFLOW.md.

### P3 forum/editor and personal interactions — source checkpoint, ACTIVE

- Current exact Draft #412 head `d0a83cf9b89a06916aa008de0a6b658666b16ea8`; accepted P2 base unchanged. Whole diff 38 files / 19 commits; this increment 5 files / 3 commits.
- Confirmed current preview address defect: native Copy message link and rendered Markdown message permalinks escaped the Pages virtual address. Both now use the existing BrowserAddress port at presentation. Original canonical attributed quote Markdown and production/default URLs remain unchanged; external and unrelated Markdown links are not rewritten.
- Added two actual component regression cases for native copy and quote link presentation. Added three integrated real-screen P3 interaction cases in `app/ui-preview/p3/forum-interactions.test.tsx`: original section create -> topic -> editor Advanced/Preview/Split/Markdown/Simple/fullscreen + code/table/spoiler -> title edit -> attributed quote/reply -> own post revision + reader history/search; Watch/Bookmark/Mute, removal through private lists, profile Block/Reveal and actual notification open; guest refusal and empty section. Uses generated routes, actual modules, P3 root lifecycle, local resource transport and one P2 state, not test replacement product handlers.
- Source controls, form envelopes, native address seams and P2 fixture transitions inspected; no tests, CI, typecheck, build or Chromium executed. Do not claim successful runtime evidence or full editor/personal coverage; authored cases require execution.
- Remaining P3: finish editor attachments/mentions/clipboard/validation and Help interactions beyond existing P2 handler cases; public navigation and remaining Auth/Settings (including local mail browser path), admin/authorization/measures/complaints/Owner visible actions; complete route/action coverage inventory and author self-check. No P4/P5 or handoff yet.

No CI; handoff to Mira only after full P3 author self-check.
