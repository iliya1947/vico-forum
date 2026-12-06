# P3 write + derived inspection registry — 43 pairs, 86 names

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Every row pairs `inspect_<name>` with `<name>`, two distinct descriptors. In registry order: `write-tool-contract.ts` (WT) 40–82, `inspection-tool-contract.ts` (IT) 35–81; all 43 named inputs independently reconciled to `pin-command.server.ts:1–14,84–88`. Product scope pinned #400 product-scope L65–108, including native parity/limitations. All paths/lines below relative to exact #399; tests not run.

Common: inspection read-scope, exact per-op arguments, no caller actor/version or confirmation field, published read-ok protected snapshot otherwise no snapshot (IT85–105,123–180; read-tool-contract 171–175). Write request write-scope, exact lowercase task UUID and target/step coordinates only (WT11–36,202–220), no mutable argument/actor/resubmission expansion; private wire strict envelope, request IDs and duplicate keys (transport-wire 49–78,114–176). Preflight binds exact Owner/grant and immutable task (preflight 76–79,352–410; prepared-task 75–114); target and operation selected from prepared task, registered digest plus request ID/alias, canonical command ID (request-store 1144–1204). Fresh admission/operation/predicates against stored target; native write and receipt tied to common writer dispatch. Negative attempts distinct from actual target; outcome-unknown is not a commit. Domain effect/concurrency parity is P6/P7, not established here.

Key: `FR` = db/forum-repository.ts; `AP` = db/account-command.ts; `CP` = db/complaint-command.ts; `B` = tests/browser/forum-control/check.py; `G` = tests/database/forum-control-stage-g-parity.test.ts; `H` = tests/database/forum-control-stage-h.test.ts. Shared test evidence in P3-EVIDENCE. Each row names the frozen precondition or effect facts that identify its specific variant; schema drift and exact projector ranges below.

| Write / inspect pair | Inspection arguments + prepared target / result discriminator | Dispatch/native | Connected/test source |
|---|---|---|---|
| pin_topic | topicId; exact topic, pin flag and history position / version | FR737 | B789–866 |
| unpin_topic | topicId; same pinned state / version | FR737 | B824–859,925–945 |
| close_topic | topicId; exact topic closure state/version | FR775 | B1106–1119 |
| reopen_topic | topicId; same exact closure | FR775 | B1106–1122 |
| set_topic_solved | topicId; solved/version/affected signals / solution version | FR880 | B1130–1137 |
| set_best_answer | topicId,postId; selected answer visibility/revision, affected signals / topic solution version | FR938 | B1139–1156 |
| correct_topic_title_locale | topicId,sourceLocale; current title revision / result revisionId | FR1161 | B1158–1206 |
| correct_post_locale | topicId,postId,sourceLocale; current post revision / result revisionId | FR1161 | B1161–1198 |
| hide_topic | topicId,reason; topic visibility version and current revision | FR1258 | B1213–1275 |
| restore_topic | topicId,reason; exact hidden topic state/version | FR1258 | B1222–1279 |
| hide_post | topicId,postId,reason; protected parent and post version/revision | FR1258 | B1222–1279 |
| restore_post | topicId,postId,reason; exact hidden post and parent state | FR1258 | B1222–1279 |
| set_help_solution_moderation | topicId,status,outdatedReason; selected answer and prepared signal set / signals-only effect allowed | FR1359 | B1285–1315 |
| confirm_help_duplicate | topicId,originalTopicId; relationship/affected signals / relationship target facts | FR1525 | B1324–1338 |
| remove_help_duplicate | topicId; prior relationship/pending appeal / terminal outcome+signal set | FR1602 | B1342–1349,1372+ |
| resolve_help_signal | topicId,signalId,resolution; exact persisted kind/signal, effect kind and relationship | FR1890 | B1416–1514 |
| resolve_help_duplicate_appeal | topicId,appealId,resolution; exact appeal/relationship / terminal tuple | FR1663 | B1350–1368 |
| create_category | name; collection snapshot/version, committed category ID; attempted collection | db/forum-structure.ts:205,394 | B1526–1537 |
| rename_category | categoryId,name; exact category and prior name/version | db/forum-structure.ts:162–326,394 | B1539–1545 |
| reorder_category | categoryId,direction; exact category/sibling/positions | same native Structure | B1539–1545 |
| create_section | categoryId,name; parent snapshot/version; committed section ID | db/forum-structure.ts:229,394 | B1547–1555 |
| rename_section | sectionId,name; prior exact name/parent/version | same native Structure | B1557 |
| reorder_section | sectionId,direction; exact sibling/positions | same native Structure | B1558–1560 |
| reparent_section | sectionId,targetCategoryId; exact section+old/new category/version | same native Structure | B1561–1569 |
| move_topic | topicId,targetSectionId; old/new section/category, visibility/location/structure versions | db/topic-move.ts:92–169 | B1608–1663,1681–1716 |
| create_custom_role | slug,displayName; availability at History revision, issued role UUID / attempted slug | AP201–202 | B2103–2139; G253 |
| rename_custom_role | roleId or prior created ref,displayName; custom role and prior name / version | AP203 | B2103–2139; G256–258 |
| delete_custom_role | roleId or ref; custom unassigned role / deletion identity | AP204 | B2208–2216; G272 |
| replace_role_grants | roleId or ref,permissions; exact role/grant set / version | AP205 | B2103–2139; G260–262 |
| assign_user_role | userId,roleId or ref; exact user explicit assignment, canonical role | AP206 | B2103–2139; G264–266 |
| set_user_permission_override | userId,permission,effect; exact override/access version | AP207 | B2103–2139; G268–270 |
| create_measure | userId,restrictions,expiresAt,reason; exact subject/hierarchy / issued measure UUID | AP236–237 | B2282–2338; G291,320 |
| change_measure | measureId or ref,restrictions,expiresAt,reason; measure state/version/pending appeal | AP238–240 | B2282–2338; G297–301,325 |
| lift_measure | measureId or ref,reason; exact measure version / pending appeal may become moot | AP241–242 | B2282–2338; G305,328 |
| resolve_measure_appeal | measureId,appealId,outcome,explanation,remedy,restrictions,expiresAt; pending exact appeal and version | AP243–245 | B2347–2358; G311,333 |
| deactivate_account | userId; exact foreign active account only / retained native outcome | AP116–118,147–155,225–229 | B2591–2601; G316 |
| set_google_registration | enabled; singleton version and both observed flags / update one flag | AP106–114,215–223 | B2224–2239; G278,286 |
| set_email_registration | enabled; same singleton guarantee, update other flag | AP106–114,215–223 | B2224–2239; G282,286 |
| set_complaint_priority_override | caseId,priority; open Case version, null uses current weights | CP120–121 | B1813–1830; H168,235–239 |
| append_complaint_note | caseId,body; exact open/resolved Case and monotonic version; no text in receipt | CP122 | B1813–1830; H160,171–173 |
| decide_complaint | caseId,outcome,reasoning; exact open Case/decision attempt, notification count | CP123–124 | B1813–1830; H161–172 |
| resolve_complaint_appeal | caseId,appealId,outcome,reasoning; exact pending appeal/initial decision, effective outcome | CP125–126 | B1853–1863; H162–176 |
| set_complaint_priority_weights | bounded exact weights object; global settings singleton/version | CP119,127–129 | B1813–1830; H152,170 |

Detailed closure references: Forum preflight153–245 and request-store1572–1677,1877–1926; permissions derive prepared kind/native authorization (topic pin/close/solution/visibility/Help and independent locale permission), not passed actor. Structure preflight254–263, request-store1530–1551 plus structure-command 29–97; Move preflight247–252, request-store1506–1528 plus move-command16–67, conditional visibility authority. Account/Complaint preflight91–150, request-store1408–1482; AP76–178 snapshot/authority, account-command.server65–150,261–286 protected projection; CP18–21,80–93 native permission (Review/Appeal/Settings) and complaint-command.server67–109 protected projection. Nested causal refs only for listed role/measure paths IT111–116; preflight391–400 exact earlier producer and receipt rebind account-command.server47–61. Common input range and several output contract mismatches are tracked in P3-QUALIFICATIONS. Creation preview target labeling belongs to P5 semantic identity audit.
