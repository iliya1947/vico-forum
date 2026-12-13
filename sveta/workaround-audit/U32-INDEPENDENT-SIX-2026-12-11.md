# U32 — generation, allowance, queue, recovery and complete publication

Exact pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Six independent x-high source reports, not runtime PASS. On this pin the Worker disables generation, provider, enqueue and consumer; the ordinary stored-translation UI remains. All enabled-flow findings below are **dormant/conditional**, not current production incidents.

| Root | Independent reporters in this pass | Evidence and scope |
|---|---|---|
| U32-zero | 6.2 Astra, 6.2 Sol, 6 Sol | Zero semantic text reaches automatic POST; planner safely declines before task/provider; wrong changed-content feedback. Same root as U31 conditional observation, not double-counted. `content-generation-view.ts:90-103`, `content-post-body-planning.ts:130-145`. |
| U32-forbidden | 6.2 Astra, 6.1 Terra, 6.1 Sol, 6 Astra | Typed denial receives no explanation in enabled UI; server denial remains effective. Other legitimate no-ops receive wrong changed-state wording (Astra 6.2, Terra 6.1, Sol 6.2, Sol 6 as supported by their paths). `app/forum/actions.server.ts:475-503`, `content-generation-controls.tsx:324-343`. |
| U32-old-receipt | 6.1 Sol, 6 Astra | Prior queued receipt lacks unit/revision binding, can block a newer revision's explicit Translate UI. `content-generation-controls.tsx:226-261`. |
| U32-deferred | 6.2 Astra, 6.2 Sol | Expired task recovered with deferred allowance can still present as actively processing. `db/translation-task-store.ts:166-229,353-379`, `db/hyperdrive-content-generation-status.ts:176-185`. |
| U32-enqueue | 6.2 Sol | Transport failure after durable save is not represented by a truthful inline pending/uncertain result; durable task remains eligible for recovery. `content-translation-planning.ts:167-190`, `content-post-body-planning.ts:185-208`, `content-generation-action.server.ts:186-210`. |
| U32-adapter-fit | 6.2 Astra | Planner may accept supported individual segments even when no single adapter can execute all of them, conditional on a heterogeneous configured adapter set. `content-translation-provider.ts:110-120`, `content-provider-allowance.ts:256-271`. |
| U32-current-v-status | 6.2 Astra | If only task-status source fails, page can show “Translation is temporarily unavailable” next to a translation already displayed. `app/routes/topic.tsx:270-289`, `content-generation-view.ts:121-134`. |
| U32-stale-failed-submit | 6.2 Astra | Ordinary failed status can become an integrity error if submitted from an older display; no normalized terminal reply. `db/content-topic-title-task-store.ts:200-225`, `db/content-post-body-task-store.ts:228-251`. |

Separate candidates: generation/polling schedule held within page lifecycle; conditional attempt/provider reservation association needs proof, not an observed incorrect call; long or early-invalid segment could cause needless calls with some adapters, not proof of actual billing. Already-counted U31 completed-but-unusable result should be checked for recovery, not classed as current release incident.

Positive source path: request budget and provider allowance separate, durable upsert precedes queue handoff, lease/retry and recovery bounded, validation requires all segments, terminal invalid Markdown handled before generic classifier, no partial translation+completed publication. No actual providers, DB, queue, CI, Codex, production or writes executed. OPEN: synthetic ordinary enabled states, typed refusal/unconfirmed delivery, new revision/old receipt, deferred lease, terminal/recovery, full coherent result and rollback, external rollout Stage 6.
