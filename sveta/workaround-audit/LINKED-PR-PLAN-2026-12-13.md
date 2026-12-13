# Vico Forum — linked PR plan for the workaround audit

Scope: functional defects on audit main `b5d72578425ebde0e705996452213c63417a577e`. This is a planning document in service PR #450, not implementation or a Codex handoff. [Overlap recheck](./MERGED-OVERLAP-RECHECK-2026-12-13.md) preserves the 13 removed IDs. The original register has 148 entries; the other 135 include candidates and non-defects, not 135 approved fixes.

Three reviewers explicitly agreed on these directions. This is **not** a final selection or a release gate: under the updated [A–Z workflow](./codex-reviews/README.md#обязательная-проверка-от-а-до-я), record primary sources for material platform assumptions and reconcile them against the exact Vico code and evidence before confirming the plan. Post-fix checks belong to the implementation commit. No handoff yet.

## First batch: six functional defects (preliminary directions)

| ID | First divergence | Fix direction | Acceptance and adjacent behavior |
| --- | --- | --- | --- |
| 003 | Find opens from Ctrl/Cmd+F but leaves the draft focused. | Use one opening path, focus Find on open and repeat, preserve editor selection and return focus on close. | Search characters must not edit the draft; don't intercept outside the editor; preserve #502: Enter in Find must not submit. |
| 004 | Pure Advanced Preview changes presentation but still accepts write commands. | Gate document-changing commands and align buttons with that gate; preserve Split and read/copy/link actions. | Bold and other document/history/attachment mutations leave pure Preview state unchanged; Split still edits; explicit Publish unchanged. |
| 005 | Attributed quote is spliced into the middle of an existing paragraph rather than inserted as a block. | Insert a context-aware Markdown block, with attribution/permalink inside it and exactly one undo. Retarget only once insertion is accepted. | Test start, midparagraph and after newline; preserve adjacent text, author escaping from #508, and the exact source link. |
| 006 | Outer quote/reply commands bypass the pending lock; confirmation of A clears the current draft. | Keep the existing pending-input policy, enforce it at command admission as well as visibly in the UI, from acceptance through result handling; do not buffer a new reply in this fix. | Rejected Quote/Reply/retarget changes neither draft nor target. Success clears A and permits a new draft. Error or unknown outcome retains A and its target with no automatic retry. Test a delayed response, attempted quote/retarget, error, success and the first command after completion. |
| 007 | CSS clipping hides quote contents visually but leaves clipped links focusable. | Make actual collapsed visibility govern keyboard and assistive access; retain visible links/attribution and restore focus to the expander when needed. | Verify Tab and Shift+Tab when collapsed/expanded, links in the visible portion, and resizing/reflow. Physical screen-reader behavior and system zoom are not yet verified. |
| 018 | Simple table cell fields and their source dialog miss the effective editor spellcheck preference. | Propagate the existing preference rather than creating a separate setting or stored value. | Test headers/body and source dialog with spellcheck on/off, preserving content and Undo. Not a claim about OS dictionaries. |

## Linkage

- **005 ↔ 006:** separate implementation purposes, no hard dependency. Share an integration acceptance test: a permitted quote inserts the complete block and updates the target; a denied quote changes neither. If an implementation reuses a common command boundary, sequence 006 before 005.
- **003 ↔ 004:** different root causes. Cross-check focus and editability in editor modes; don't merge them merely because they share a toolbar.
- **007**, **018:** separate changes. The former belongs to rendered quotes, the latter to input preferences.

Evidence scope: exact-commit local Chromium with synthetic fixtures and independent source review; not production or external services. Record any untested acceptance separately. No product changes, CI, merge, deployment or Codex launch.
