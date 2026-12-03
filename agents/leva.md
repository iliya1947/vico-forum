# agents/leva.md — рабочая память Лёвы

**Active assignment: final stacked fold + final author self-check, одним пакетом.**

Accepted chain:
- P0 #373 `b91adfc256dccc5a0179d173d3221fb7d5961c78`
- P1 #375 `2d6224010eed6dd55026ee91c061447245ea4909`
- P2 #385 `57637a768ce71161289b20c7e088a9e54c19b015`
- P3 #412 `8f1e204f4ec4a422e5313037655192782813af47`
- P4 #418 `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`
- P5 #420 `a54f8185204e183dba1d430bbb69428e8ee2a8ce` — coordinator PASS.

Final implementation PR is the first PR **#373**, branch `feature/ui-progress-preview-p0`, target `main`.

Current main at handoff: `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. The stack originally forked at `c49897181388b4a78f8e8248dc6508551df576c4`; the 22 newer main commits were checked by Mira and change only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`. No product-code overlap was found, but the final assembled #373 head must include current main so final review/CI applies to the actual merge candidate and current process/error-log state is preserved.

Required result:
1. Produce one stable #373 head containing current-main state + the accepted P0–P5 implementation, without changing product scope or silently dropping accepted stack content.
2. Intermediate PRs #375/#385/#412/#418/#420 become superseded only after the final #373 head is stable; close/update them consistently with the stacked workflow.
3. Perform the final **author self-check of the assembled #373 head** across the whole feature/integration boundary. Do not rely only on earlier bounded-stage checks.
4. Publish one stable exact #373 head and hand it back to Mira with concise evidence and any limitations.

Do not launch/analyze GitHub CI or browser acceptance; Mira owns those after her whole-feature source review. Do not merge #373, start P6 or perform independent whole-feature review. Final independent reviewer must be someone other than Leva.
