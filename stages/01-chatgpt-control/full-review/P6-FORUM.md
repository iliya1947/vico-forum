# P6 Forum/Help native write parity — 17 operations

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. A=app/forum/actions.server.ts (existing-web), V=app/forum/visibility-actions.server.ts, R=db/forum-repository.ts, W=app/forum-control/request-store.server.ts, F=tests/database/forum-admin-history.test.ts (authored source, not run). Same baseline with authorized actor; native locks/admission; no runtime/exploit tests.

| Write | Actual web/native and connected path | Domain effect / static disposition |
|---|---|---|
| pin_topic | A395–402→R3612–3622; W1642–1643→R737–769; F148–184,433–528 | Exact topic lock, active/AP-10, same actual change creates one native event/position; same-state none |
| unpin_topic | same anchor | Same identity/position and no extra History for unchanged flag |
| close_topic | A348–393→R3563–3569; W1644–1647→R775–809; F668–725 | Native topic lock, actual closure version and before/after; unchanged no version/event |
| reopen_topic | same anchor | Exact native reopen effect; no claim fresh no-op test by name |
| set_topic_solved | A589–595→R5534–5544; W1632–1641→R880–935; F726–822 | Exact visible nonduplicate eligibility/current version and affected Help signal set. Connected bounded case F-HELP-BOUND |
| set_best_answer | A627–640→R5534–5544; W1632–1641→R938–1064; F726–822 | Exact candidate/current answer and real version/event/terminal effects; P5 moderation baseline omission is not separate writer divergence. Connected bound; receipt content in P7 |
| correct_topic_title_locale | A642–676→ForumService163–244→R5587–5603,5639–5656; W1623–1631→R1161–1197; F823–933 | Same native before/after revision, preserving original text and old translations by revision; normalized same-locale no-op |
| correct_post_locale | same anchor | Exact post current revision and same shared History entity; no unrelated translation/notification rewrite |
| hide_topic | V48–98→R3545–3559; W1608–1622→R1258–1310; F934–1051 | Topic/actor locks, actual visibility version and bounded reason History; connected reason even no-op required by PLAN |
| restore_topic | same anchor | Exact current topic state/revision; no independently mutating contained post visibility |
| hide_post | same anchor | Exact topic→post→actor+matching parent, own post/current revision/visibility CAS, one neutral event on change |
| restore_post | same anchor | Same native restore, no post body/revision rewrite |
| set_help_solution_moderation | A597–625→R5461–5468; W1597–1607→R1324–1437; F1052–1171 | Actual selected answer and reason/native set; signals-only accepted effect can omit new History, accurate changed. F-HELP-BOUND |
| confirm_help_duplicate | A545–553→R5470–5474; W1590–1591→R1525–1599; F1191–1237,1270–1368 | Direct two-topic eligibility/exact native affected set, no merge/delete; F-HELP-BOUND |
| remove_help_duplicate | A555–563→R5476–5479; W1592–1593→R1602–1660; F1191–1237,1270–1368 | Same native relation removal and applicable pending appeal terminal acceptance in one tx |
| resolve_help_signal | A521–543→R5457–5459; W1572–1581→R1763–1797,1890–1963; F1390–1589 | Mode and kind-specific native authority/affected-set, true resolved ID/outcome/nested effect; F-HELP-BOUND |
| resolve_help_duplicate_appeal | A574–586→R5528–5532; W1594–1595→R1663–1707; F1238–1269 | Exact protected/hidden-capable live native membership, accept-removes/reject-retains, one native event |

Fresh same-Client admitted CAS/active grant (W1383–1407,1488–1504) with operation-specific native lock as applicable; native web equivalent operation authority, no model actor. No new native notification producer in the checked 17 bodies; authored unchanged notification examples F729–754,833–874,941–976,1056–1094,1202–1236,1404–1442. Shared result fields and actual receipt checked in W1649–1677; provisional receipt explanations without selected best answer ID or exact moderation state are P7 post-expiry evidence questions, not proof of wrong target/change. Connected-only bounded Help affected-set rejects entire operation, never silently truncates or partially applies; exact source refs in findings.
