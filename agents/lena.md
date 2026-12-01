# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Implementation Draft #412. Continue complete PLAN §14–16 P3 scope. Earlier runtime/Auth checkpoints are in WORKFLOW.md.

### P3 protected resource interaction — ACTIVE

- Current exact Draft #412 head `b7942a5642c501678b4961d434e12c33337391c3`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015` unchanged. Whole P3 diff 34 files / 16 commits; this step 8 files / 3 commits.
- Both real Complaint review and Appeal review evidence controls use an optional shared resource-download boundary. Production retains the original href and anchor; the preview supplies a link-styled download button with pending/error state, avoiding native Pages navigation. Actual guarded resource GET dispatch supplies bytes, binary MIME and attachment disposition; the preview does not access evidence storage directly or synthesize success. Completion is bound to the initiating session object/generation, not only a reused session ID. Object URLs released at runtime disposal.
- Source inspection established hiddenAttachmentPath has no current production screen caller; the actual hidden attachment GET already has a P3 route-entry probe and hide→private GET/public denial case. Do not invent a hidden-inspector product control. Both Complaint evidence endpoints have added authorized byte equality, member/guest denial and unavailable bucket cases; stale completion and real review control click/pending/failure cases added. The preview download button is intentionally a command, not a navigable URL.
- Exact changed sources and direct contracts inspected. Tests authored but not executed; browser download behavior and build/typecheck not verified. No CI by Lena.
- Remaining P3: fill the full action/control inventory and actual interaction cases (public navigation and forum/editor/personal/administration/complaints/Owner controls), resolve outstanding local mail interaction path without exposing proof in product responses, complete author self-check. P3 ACTIVE, no handoff, P4/P5 or Stage 6.

No CI; handoff to Mira only after full P3 author self-check.
