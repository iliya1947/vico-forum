# WORKFLOW.md — R4 corrected-head fresh gates HOLD

Implementation #373 remains open/draft at stable exact:
**`5ff6fb3b5307d14dd1f30703a900c57e557fa507`**

Leva R4 correction + author verification: **PASS**.
Mira R4 source/blast-radius review: **PASS**.

Fresh coordinator gates:
- acceptance: **22/22 SUCCESS**;
- canonical UI preview browser acceptance #17: **SUCCESS**;
- CI database: **SUCCESS**;
- CI checks: **FAIL** in full unit suite after lint/typecheck/P0/P1 proofs all passed.

Evidence:
`stages/FINAL-CORRECTION-GATES-R4-COORDINATOR-R2.md`.

Unit result:
- 296/298 test files PASS;
- 3850/3852 tests PASS;
- exactly two current-task blockers remain.

## Open correction package

**FC-GATE-F04**
`app/ui-preview/p0/route-component.test.tsx` expects same-route loaderData to survive a thrown action error, contrary to the pinned React Router 8.3.1 action-error loader-data contract.

**FC-GATE-F05**
`app/ui-preview/p3/route-inventory.test.ts` invokes the resource-only dispatcher but expects the route's clientAction redirect. The resource/server boundary correctly returned 200; the redirect assertion must exercise the screen/clientAction path without weakening resource separation.

No acceptance defect is open. FC-GATE-F03 is execution-level closed.

Later CI steps after the unit suite were skipped by fail-fast, so the corrected head must run the **full** fresh CI again.

## Next separate step

Prepare one unified **FC-GATE-F04 + FC-GATE-F05** correction handoff to Leva. No piecemeal correction.

After new stable head:
Mira source/blast-radius review → full fresh `run:ci` + `run:acceptance` → only complete coordinator PASS permits neutral Mark independent whole-feature review → owner merge → P6.

Leva STOP until that assignment is activated. Lena STOP. Mark not active. Service #369 never merges.
