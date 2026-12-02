# Лена — UI progress preview

## P3 — consolidated correction package / active

Reviewed Draft #412 exact `b070ac54a3a35ffb5b606821d244c4413ba9664f`; accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.

Mira completed the renewed whole-scope source pass and coordinator CI `46800904000`. Lint, Typecheck, P0/P1 browser-import proofs and the complete database job are SUCCESS. Test has 19 failures; all 19 are classified into 10 root causes, plus one additional source finding. There is no residual unclassified Test failure.

The complete correction package and exact failure mapping are in WORKFLOW.md under **P3 corrected-head full diagnostic — consolidated correction package**. Treat it as one bounded correction pass; do not split it into sequential handoffs.

Important boundaries:
- preserve the real production routes/actions/guards and current P2 controller; do not manufacture alternate handlers;
- correct test/harness synchronization where the product behavior is already correct instead of changing product semantics to satisfy a race;
- correct the confirmed product/adapter defects: action-only same-origin normalization, fenced-code/attachment interaction, Block reveal scope race, and duplicate sibling keys;
- update stale P2 expectations to the now-wired current lifecycle contract without weakening unsupported-endpoint coverage;
- P4 browser artifact/native-history acceptance is outside this correction.

Source-check the entire corrective diff and affected blast radius, then hand a new stable exact #412 head to Mira. **Do not run CI. Do not start P4/P5.**
