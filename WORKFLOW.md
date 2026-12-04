# WORKFLOW.md — FC-GATE-F03 R4 corrected-head handoff

## Active: Мира — source/blast-radius review

Implementation #373 open/draft, corrected stable exact:
**`5ff6fb3b5307d14dd1f30703a900c57e557fa507`**
Parent: `15b21a8c808cfadea842b994e43baddf332e6e42`.

Leva completed the technical escalation correction and author execution verification. The pinned Workerd/DOM clone return is treated as unknown at the browser Fetch boundary, checked against the native Request constructor, then supplied to both React Router delegate paths. Same native clone and independent Headers copy; no reconstruction/body transfer/broad cast or scope expansion.

Evidence: [stages/FINAL-CORRECTION-GATES-R4.md](stages/FINAL-CORRECTION-GATES-R4.md).

Exact-head author results on project-pinned Node24.21/pnpm12.3.4:
- full normal pnpm typecheck PASS, including normal Wrangler generation;
- required action-bridge/route-adapter **22/22 PASS**;
- direct transport/XHR regressions **12/12 PASS**;
- targeted lint, preview build, exact clean source provenance, diff check PASS;
- current Chromium artifact **8/8 PASS**, zero page errors/unexpected network.

Correction: one commit/two files/+75 −2. Existing runtime-normalization/delegate/status/error/abort logic and test assertions retained; two request-contract cases added. No product/PLAN/schema/dependency/config changes. Previous candidate FAIL remains in the R3 verification result; current results belong only to the new exact head.

**Лёва STOP, head frozen. Лена STOP.** No GitHub coordinator CI/acceptance launched or analyzed by Leva; no independent/whole-feature PASS claimed. Candidate remains HOLD pending Mira review and fresh gates.

Next: Mira completes applicable source/blast-radius review → full fresh coordinator CI/acceptance → only complete PASS permits Mark independent whole-feature review → owner merge → P6. No merge/deploy/P6 now. Service #369 never merges.
