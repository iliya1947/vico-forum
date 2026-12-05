# WORKFLOW.md — corrected-head source PASS / independent review READY

Implementation #373 open/draft, stable exact:
**`9206ffe586479c1149f4409e4222490507a78136`**

Parent correction head:
`7ec3c5d212bc3e0686915bd819a9bc117d056bbf`.

Lena supplied the complete R4-C01 correction. Mira completed the current-AGENTS corrected-head source/blast review.

Result: **SOURCE / BLAST-RADIUS PASS; open current-task source findings 0.**

Canonical coordinator review:
- `stages/INDEPENDENT-WHOLE-FEATURE-R4-CORRECTION-R2-COORDINATOR.md`

Local exact-head execution remains unavailable in Mira/Lena environments and is not marked PASS.

## Next step

**Mark — READY** for a neutral independent whole-feature review of complete P0–P5 on the same exact head.

Canonical assignment:
- `stages/INDEPENDENT-WHOLE-FEATURE-R5-TASK.md`

Current AGENTS.md gate order is authoritative:

author self-check → Mira review → independent review → coordinator CI/acceptance → owner merge.

Therefore CI/acceptance is **not** launched before Mark's independent verdict. If Mark returns HOLD, Mira triages the completed finding set before any correction assignment. If Mark returns PASS on the same stable exact head, Mira launches applicable `run:ci` / `run:acceptance` and analyzes the results.

Lena STOP. Leva STOP. Ada STOP. No merge, deploy or P6. Service #369 never merges.
