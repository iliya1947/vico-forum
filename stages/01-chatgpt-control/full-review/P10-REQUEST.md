# P10 0080–0083 request/task/receipt storage

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. 20 Drizzle statement segments; exact migrations and snapshots vs `db/schema.ts:2404–2442`. No migration/query executed.

| Migration | Static expected native changes |
|---|---|
| 0080 request L1–22 | 16 columns: UUID request PK, required independently unique opaque request/receipt refs, exact server grant/Owner/session/digest, required created/expires timestamptz, optional acceptance/start/finish/comment/outcome/result; expiry index. |
| 0081 L1–8 | New default tool (read_admin_overview), nullable input, artifact ID/data/outcome code/artifact expiry, expiry index and unique artifact UUID. No foreign or new native schema effects. |
| 0082 L1–3 | Nullable command UUID and replay pointer; unique command UUID, no coordinate or separate counter yet. |
| 0083 L1–7 | Nullable task UUID/target index/step index/manifest digest/mode. Only old command-bearing rows backfill taskId=commandId, (0,0), mode single and available old input digest; partial legacy null digest acceptable by storage shape. Unique canonical coordinate tuple, read/alias rows don't claim it. |

Exact snapshot major shapes at 0080 L11051–11190, then 0081 L3739–3938, 0082 L3739–3957, 0083 L3739–3994; 0084 carries same request table, 0085 adds recovery columns. No old accepted source objects changed; currently accepted main has no such rows and fresh path creates new request table before coordinate update. Application—not SQL—enforces exact authorization, allowed modes/args/TTL and atomic first attempt: request-store111–117 derived attempt from started_at,1207–1263 guarded accept/claim,1332–1380 same mature attempt/command/real completion. Nullable aliases do not hold command/task slot. No FK means retained alias can outlive original row; lookup rejects stale/missing rather than reclaims. Native approval and effect integrity not deduced from indexes alone.

## Optional staged database before 0083

Historical Stage-D commit exact `29b0970b3cb18ad977d1cc100ce46527ae5f786b` has matching SQL/journal prefix through 0082, but old stored formats differed. SQL backfill remaps IDs/coords/mode, not old typed private payloads.

- Old committed positive Pin/Unpin expected weaker version field; final projector supports absent legacy pin version and can inspect retained old positive with current verified authorization/publication.
- Old terminal negative lacked now-required attemptedTarget. Exact #399 readPublishedWrite1857–1859 cannot show it as complete negative even if original technical binding survives. Old active registered/started payload similarly lacks new attempted target; writeInput1343–1355 rejects, writeReceipt1366–1372 may not finish normal negative until expiry/prune. Dedup and existing legacy ID preserved—no repeated native effect inferred.
- Old never-registered inspection/task has smaller native baseline and is not auto-promoted to current executable object; fresh new inspection/approval required. Recommend document/drain legacy storage if separately supported. These are staged-populated-only qualifications, not blockers for fresh/current accepted main without Stage D data.
