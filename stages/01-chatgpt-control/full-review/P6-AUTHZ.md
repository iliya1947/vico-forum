# P6 Authorization and registration — 8 native writes

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Web `workers/app.ts:157–174`, `app/routes/authorization-admin.tsx:21–37,57–89` guarded active exact Owner/session/current permissions/same-Origin → hyperdrive-authorization31–38,72–79 native standalone. Connected account-command24–36,54–114,194–223 joins same service natively, exact Owner/current grant/artifact. Shared authz mutex → active account row → native current manage/Owner/restrictions → joined-only grant/session/claim/digest/baseline → same effect+History `db/authorization-repository.ts:386–418`; owner scope independent of raw role/overrides (native174–204,429–443). Both writer paths retain rollback; additional joined receipt verified same Client transaction.

| Write | Same-start native effect and actual identity | Static disposition |
|---|---|---|
| create_custom_role | authorization-repository211–225 validated unique custom slug, actual generated role ID and role.created | Equal; same source, preview namespace not same as created ID |
| rename_custom_role | 228–238 exact custom role, native role.renamed when actual name changes | Equal native semantics. Inherited metadata-only no-op issue: UPDATE touches updated_at even for equal name, matched no History/revision and changed:false |
| replace_role_grants | 242–258 exact set delta/current elevation and default role restrictions; event role.grantsChanged only for change | Equal |
| delete_custom_role | 261–280 exact custom role, assigned restriction via FK, current authority and exactly role.deleted on valid mutation | Equal native effect. Already assigned inspection may report generic denial vs web explicit conflict, no write in either |
| assign_user_role | 284–307 exact user to existing role, repeated same explicit no-op, implicit default→explicit tracked, preserves raw overrides | Equal |
| set_user_permission_override | 311–326 exact bounded permission allow/deny/inherit (delete only same key), no-op same state, native user.overrideChanged | Equal |
| set_google_registration | registration-settings46–59,72–112 shared Owner/active/singleton lock/version CAS; selected flag only, no-op no write/History, +1 and native before/after when actual change | Equal when matching allowed singleton change |
| set_email_registration | same anchor and old web settings-forum33–40,60–91 exact state and Origin; preserves other flag, no old account login effect | Equal |

Both registration web form may authorize two simultaneous flags; connected approved operation freezes sibling and affects one flag as declared; compare equal single-flag baseline, and shared native paired state reflected in History. Receipt verify authority actual ID/version/operation in app/forum-control/account-command.server.ts261–277, db/account-command208–223, same native event from db/admin-history103–109,162–166. Stage G parity source45–104,155–288, selected stale and A→B→A fixtures480–488,528–559,728–740; no runtime execution. Affected shape/name differences do not imply permissions or duplicate native commands.
