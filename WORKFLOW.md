# WORKFLOW.md — R2 unified corrected-head handoff

## Active: Мира — full corrected-head review

Implementation #373 open/draft, stable exact:
**`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`**

Correction base: `837f8b15e998cf0306b95d9dd378929450a423c2`.

Leva completed R2-F01–R2-F04 as one correction package:
- shared document-navigation intent keeps the two guarded aliases inside Pages;
- latest overlapping browser POP wins, including return to the currently rendered route;
- direct/delegated early middleware responses use the existing common Framework reader;
- MetaFunction matches are evaluated progressively with parent meta/error and active-boundary semantics.

Evidence: [stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION.md](stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION.md).
Assignment: [stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md](stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION-TASK.md).

Author checks on pinned Node24.21.0/pnpm12.3.4:
- targeted direct regression surface: **162/162 PASS**;
- full repository unit suite: **300 files / 3875 tests PASS**;
- full normal typecheck/lint, changed-source lint, Python compilation: **PASS**;
- production and canonical preview builds/exact clean source provenance: **PASS**;
- current Chromium artifact **9/9 PASS**, zero page errors/unexpected network;
- isolated ordinary shared-route experiment **PASS**: overlapping Back/Back and Back/Forward, parent meta, middleware 503, form/action/link, preview edits=0.

One commit, 11 files / +395 −31. Three generic adapters, two additive shared route-handle declarations, six test/harness files. Alias loader/guards/redirect behavior unchanged. No PLAN/schema/dependency/config/product-scope expansion.

**Лёва STOP, implementation head frozen. Марк STOP. Лена STOP.**
No GitHub coordinator CI/acceptance launched or analyzed by Leva. Author checks do not constitute coordinator/independent whole-feature PASS.

Next: Mira full corrected-head source/blast review → fresh coordinator CI + acceptance → new independent whole-feature review on this same stable exact head → only full PASS permits owner merge → P6. No merge/deploy/P6 now. Service #369 never merges.

Process journal: service AGENT_ERRORS.md; separate main journal-only [#421](https://github.com/iliya1947/vico-forum/pull/421), no runtime change/merge performed.
