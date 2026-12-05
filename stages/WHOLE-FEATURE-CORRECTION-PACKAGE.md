# Whole-feature correction package after B1–B13

Implementation under review:
PR #373 exact `9206ffe586479c1149f4409e4222490507a78136`.

Coordinator source review result:
**HOLD with 3 confirmed current-task defects.**

## Required result

Correct all three confirmed defects below on one stable implementation head without expanding product scope or future Stage work.

## Scope

### B2-F01 — wildcard forum 404 must stay inside the Pages address boundary

Current defect:
an authored same-origin URL that resolves to the generated wildcard forum 404 route can be returned as a native root-absolute URL instead of a Pages-coded preview URL.

Required outcome:
1. authored same-origin screen/document URLs that resolve to the real wildcard forum 404 remain inside the canonical preview address boundary;
2. click, copy/open and new-tab behavior reach the forum's canonical 404 presentation;
3. real resource/API/file/external/mailto targets remain native as appropriate;
4. the generic route/address mechanism remains source-driven rather than adding a feature-specific URL table;
5. regression evidence covers the wildcard same-origin case and preserves the already-working loader-only document aliases.

### B8-F01 — published attachment Blob URLs need final-consumer lifetime

Current defect:
published attachment Blob URLs are cached until whole-runtime disposal even after their last UI consumer disappears or the published reference is no longer admitted.

Required outcome:
1. published download/inline/text Blob URLs are released when no final consumer still needs that reference/mode;
2. route unmount/presentation replacement, published edit removal and Hide/unavailability do not leave obsolete published Blob URLs live;
3. a still-mounted consumer remains usable until its own lifetime ends;
4. draft lifetime behavior and protected native-download behavior remain correct;
5. regression evidence covers at least the current published transitions that exposed the defect and proves revocation without breaking an active consumer.

### B10-F01 — Owner Overview Refresh test must prove the refresh

Current defect:
the P3 interaction test clicks the visible Owner Overview Refresh control and then accepts an already-true `navigation === "idle"` condition as completion.

Required outcome:
1. the test proves that the actual visible Refresh control caused a new relevant route read/revalidation and a fresh observable committed result;
2. the assertion would fail if the Refresh control became inert;
3. the test remains tied to the current product control, not a direct internal shortcut;
4. no product behavior is changed unless the corrected evidence demonstrates a real product defect.

## Done criteria

1. All three findings above are source-closed on the same stable exact head.
2. Applicable same-class regressions are added/updated so the original faulty head would not satisfy the new evidence.
3. No unrelated current-Stage issue or future work is pulled into the correction.
4. Shared production defaults and existing corrected R1–R4 behavior remain intact.
5. The implementer completes self-check and records the stable exact head for coordinator corrected-head review.

Fresh coordinator CI/acceptance is not part of the implementation handoff and is not run before the subsequent review gates.
