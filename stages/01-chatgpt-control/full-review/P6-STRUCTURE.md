# P6 structure and Move — 8 native writes

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, compare connected exact Owner and equal-start authorized ordinary web action. No tests or runtime.

Web structure: `app/admin/structure-actions.server.ts:61–113` trusted session, POST/Origin/form-actor guard, exact route/version and validated args → `db/hyperdrive-forum-structure-writer.ts:10–28` → web wrapper `db/forum-structure.ts:328–349`; global lock/version then native active AccountState/AP-10/current permissions (126–141). Connected `request-store.server.ts:1383–1407,1484–1553` holds same Client, verifies approved digest/coords then re-admits under native lock and compares all current preparation facts before same closure (Structure394–414). The old web wrapper is not an artifact/bulk API; its different caller admission does not change shared effects.

| Operation | Equal native effect, CAS/no-op and History | Static disposition |
|---|---|---|
| create_category | Structure193–211 appends ordinary slot after reserved exclusion, actual new UUID and one category.created | Equal native reducer |
| rename_category | 212–223 exact ID/order unchanged, equal name no-op, else one category.renamed | Equal |
| reorder_category | 270–294,320–323 immediate sorted ordinary sibling, exact two-row swap or boundary no-op; one event | Equal |
| create_section | 224–235 exact ordinary category, appended actual section UUID and one section.created | Equal |
| rename_section | 236–249 same ID/parent/order, equal name no-op, else exact native before/after | Equal |
| reorder_section | 295–323 same ordinary parent and native adjacent sibling; exact swap/no-op, one section.reordered | Equal |
| reparent_section | 250–269 current and target ordinary parents, same category no-op; else moves section/append position, topics keep same section identity, one section.moved | Equal |
| move_topic | Shared `db/topic-move.ts:92–169` locks global structure then topic/source/dest, rechecks active/AP-10/exact Move + hidden visibility/reserved constraints; same section no-op; else only section/location version, not global structure/content, one neutral topic.moved | Equal native reducer. Web checks original source/global/location at 115–118; connected checks stricter live ordered artifact state under lock, no unverified rebase. |

Structure148–159 increments global structure version once for actual changes, emits shared last transactional History `db/admin-history.ts:140–154`; fail after effect/history/receipt rolls entire transaction back on proven rollback. Connected structure receipt verifies actual created or acted UUID/id/version/current facts (structure-command70–96, store1530–1552). Move web `app/forum/actions.server.ts:209–228` → `app/forum/topic-move.server.ts:40–105` → Hyperdrive13–20 and native web transaction69–86; connected store468–559,1506–1528 only applies certified previous typed effects, `move-command.server.ts:38–59` matches actual bound target/version. P5 preview kinds do not change issued committed target.
