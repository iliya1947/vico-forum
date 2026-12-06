# P3 evidence coverage by source

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. No tests or workflow jobs were executed; adequacy and applicability deferred P13/P14.

| Source | What its assertions show | What they do not establish |
|---|---|---|
| stage-c-contract.test.ts:34–59; stage-i-contract.test.ts:35–42 | Set equality for 57 + 43 + 3 on read-side, write registry vs executable allowlist, both schema roots, no registered recovery/generic executor | Per-tool semantic parity or validation of every fixture result |
| write-tool-contract.test.ts:16–84; inspection-tool-contract.test.ts:6–52 | Common coordinate parser, all 43 declared op/schemas/authority field presence limits, committed required arrays and selected conditional examples | Exact wire-range parity, every native projector case, or declaration vs tighter runtime in every branch |
| tests/fixtures/forum-control-mcp.test.ts:47–125,173–200 | Generic malformed-input loop 101 additional read descriptors plus separate special cases, checks transport not called in selected rejects; positive mock wire round-trips and read/write scope boundaries | Native mutation/read parity |
| tests/browser/forum-control/check.py:477–521,561–618,2725 | Pinned ListTools schema/scoping/known rejects; equality for discovered positive readers with operation/projection shape. Per-reader positive anchors in read tables | Whole-instance schema validation for all 57, exhaustive denial, or seeing a live Site |
| Browser 789–881,925–945,1106–1715,1813–1863,2103–2358,2591–2601 | 43 source-visible positive derived inspection → immutable task → exact coordinate write calls, including loop-derived ops such as reopen/restore, all structure variants and Complaint weights/override/note/decision/appeal | Every field and every error variant validated by JSON Schema; no test run |
| Browser 1754–1760,2234–2235,2439–2452,2594–2595,2688–2689,2719–2722 | 11 normal-success named reader instances use a whole-output Draft 2020-12 validator, plus separately selected replay/outage/early error cases and progress/receipt branches | Cannot infer schema validation beyond those named instances |
| Browser 890–909,984–1043,1067–1099,1974–2033; Stage E125–208 | Targeted correlation and ordered/nonexecuting progress/receipt, canonical task artifacts/limits, selected pending/negative receipt and budget cases | Doesn't show advertised status schema rejects contradictory combinations |
| github-transport.test.ts:61–78; stage-g-contract.test.ts:13–40; stage-h-contract.test.ts:23–31,55–82 | Selected closed-wire parser and digest checks; all 13+5 family admission loops plus targeted actual receipts | Exhaustive per-reader transport or receipt projector proof |
| forum-admin-history.test.ts:668–1017,1052–1570,1644–1908; stage-g-parity:185–215,336; stage-h:142–197 | Native families and 13+5 account/Complaint parity fixture anchors | Review did not run them or close P6 |
