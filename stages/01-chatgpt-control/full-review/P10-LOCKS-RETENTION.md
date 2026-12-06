# P10 transaction ownership, family lock order and retention

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Static only—no races or operations run, no proof of universal absence of deadlocks.

| Boundary | Same-transaction/source evidence |
|---|---|
| Request/store authority | request-store250–258,300–311,1034–1059 account→exact session→grant→registered client/resource→request row; status after nonlocking locator. GC takes bounded SKIP LOCKED while admitted actor transaction active; status/accept/cleanup do not later acquire native effect locks. |
| Forum/Help | forum-repository737–809,880–1002,1069–1075,1258–1278 native topic→exact replies/signals as applicable→actor/AP-10, joined locked grant/current row; Help 1387–1414,1527–1581,1604–1649,1666–1694,1893–1934 exact dependencies in native order. Native history appended under same Client, receipt on already controlled request. |
| Structure/Move | forum-structure331–342,394–407 global structure mutex→containers→actor; topic-move98–150 global mutex→topic→ordered source/dest categories/sections→actor/admit. |
| AuthZ/measures | authorization-repository386–409 common authority mutex→active actor→joined admission before native effect/History; user-measures523–534 same mutex/actor then native target/measure/appeal and History, joined callback includes actual target predicates. |
| Deactivation and registration | owner-account-lifecycle119–123 actor→target→hook/owner-event order lock L95–105, registration-settings77–99 actor→singleton→hook/History. |
| Complaint | complaints-repository104–109,119–132,153–164,263–296,338–355 actor→case/settings→hook and exact native appeal/History/notification. Automatic priority reads settings FOR SHARE with actor held (request-store1432–1437); weights takes actor first too. |
| Commit or no claimed rollback | request-store244–258,1393–1395,1679–1690 uses owning Client native effect/History/notification/result one transaction. Auth lifecycle21–26,69–86,115–204 bounds time and outstanding work, validates BEGIN/COMMIT/ROLLBACK acknowledgements; uncertain Client unusable. Negative technical receipt only after proved rollback, uncertainty carries inert marker on fresh Client and terminal native evidence wins. |

## Logical release windows vs storage
- Request registration/accepted-start/commit use PostgreSQL clock, 5m delivery/protected read payload (request-store1101–1107,1182–1186,1209–1220,1253–1262,1323–1327,1376–1380). Artifacts 24h from staging, exact original grant/Owner/session and successful verified publication required (1695–1704). DDL and next read status don't independently revive grant.
- Finished write drops private input on commit; minimal protected receipt cutoff from delivery `expires_at + 30 days` (111–117,1376–1380,1841–1859), not 30 days from later completion/reconciliation. Historical tombstones still avoid duplicate coordinates while retained; accepted main clean path unaffected by conditional Stage D shape transfer.
- **Physical expiry unbounded in source**: request-store1063–1088 bounded batches (64 per kind, LOCK SKIP), called only during later authorized registration (1093–1099,1148–1154). Idle service, backlog or repeated rolled-back registration means no guaranteed physical purge of expired inputs/manifests/reasons/receipts. Status can clear selected expired ordinary read result only (1707–1714). API access independently expires; not a demonstrated past-TTL disclosure. Need explicit logical TTL vs storage policy, or bounded auditable technical cleanup approved as a separate storage operation rather than forum scheduler.
