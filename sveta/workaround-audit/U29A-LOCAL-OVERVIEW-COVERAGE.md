# U29a — Owner Overview coverage display

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Actual SuperAdminOverview component, Chromium 158, three synthetic GET states, no product DB, writes, CI or external services.

| Synthetic state | Observed |
| --- | --- |
| Sample source unavailable, no readable samples | All 12 source-detail panels say Source unavailable and all 35 monitor rows also say Not recorded. |
| Sample source successfully read, legitimately empty | All 35 say Not recorded, with no failure warning. |
| Source successfully read, one known sample | 34 say Not recorded; notifications.inbox shows Coverage since and Last retained state sample. |

The failure doubles as a definite “Not recorded” statement per monitor even though the read was unavailable. Source: `db/owner-overview-monitoring.ts:136-145`, `app/super-admin/overview.tsx:63-69`.

Current values/states tested separately: Notifications shows actual fixture 0/0; Accounts & authentication shows Partially available, an available value 7, and Read budget exhausted; Files shows Source unavailable/Dependency unavailable with no invented zero; Infrastructure shows Stage 6 with no figures. Failure to record observations and unavailable recent history get distinct copy. This checks presentation, not persistence, monitoring sources or production.

Evidence SHA-256: `4dc48389845a0df7ecec18774d48843a2311d715e8cf678635c17d1ada1b510d`.
