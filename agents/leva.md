# agents/leva.md — рабочая память Лёвы

**Active assignment: P5 consolidated correction package P5-F01.** Implementation #420 reviewed head `f2e3072aae269b182fc436b0c3f3ee55e5bc7c1f`, base accepted P4 `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.

Mira completed the entire P5 bounded review before handoff (all 27 changed files, cutover/runtime, publication/provenance/CI, browser/responsive, anti-drift, stale refs and whole blast radius). This is not a first-finding handoff. Exactly one confirmed current-task finding remains.

**P5-F01 — lost Pages iframe build cache key.** Current main `docs/UI_UX_PASS.md` requires the embedded Pages iframe URL to carry a build-specific cache key derived from the current hashed preview bundle, preventing stale iframe HTML from referencing a replaced hashed asset after deploy. Accepted predecessor P4 controller implemented this through `previewBuildKey` from the current module-script URL and `&build=...`. P5 canonical `controller.tsx` + `pages-address.ts` now emit/accept only embed/path/actor/scenario, and current Chromium controller coverage does not assert the cache-key contract.

PLAN §9.1 currently describes the bootstrap as carrying only actor/scenario/path, which conflicts with the active main UI/UX requirement. Reconcile the technical plan with current main source of truth as part of this correction before treating implementation as complete.

Required result: restore the active build-specific iframe cache boundary in the single canonical preview; preserve actor/scenario/path/share/refresh/Back/Forward and strict validation; add/adjust a permanent regression guard for this contract; do not reintroduce parallel Preview UI or expand product/runtime/schema/dependencies. Choose the technical implementation yourself within those boundaries.

After correction: author self-check entire affected P5 scope, publish one new stable #420 exact head and hand back to Mira. Do not launch/analyze GitHub CI/acceptance. P5 remains HOLD until Mira repeats applicable source/blast-radius review and gates.
