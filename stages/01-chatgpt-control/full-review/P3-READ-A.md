# P3 read registry A — 18 names

Pinned #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Product scope cited at pinned #400 product-scope L24–33,156–159 and plan L68–69,75. RT: `app/forum-control/read-tool-contract.ts`; CR: `canonical-reads.server.ts`; PR: `read-projections.ts`; B: `tests/browser/forum-control/check.py`. Asterisk means required. Source test reference is not execution.

Common every entry: closed input/required/known fields RT17–30,105–143; transport exact envelope/duplicate keys and no actor/version selector (`transport-wire.server.ts` 49–78,119–152), server grant/owner bound (`overview-ingress.server.ts` 88–99,133–151,267–285,380–401; CR564–595), closed conditional output (RT188–221; PR195–294), native no domain mutation but private transport records may change (RT171–175). Read cursors where present bind tool, grant and non-cursor args to native key (`read-cursor.server.ts` 8–26). No cursor means none advertised.

| Name | Input and schema | Runtime/native dispatch + output shape | Source test evidence |
|---|---|---|---|
| read_admin_overview | RT45: {} | Dedicated `admin-overview.server.ts:11–44` → native Overview count + recent projection; dedicated schema `overview-tool-contract.ts:3–23` | B525–530,1932,1990,1996 |
| list_categories | RT46: search/cursor | CR315–319 → admin.listCategories native `db/admin-forum.ts:45–114`; PR120 items/totals/structureVersion | B751–753 |
| read_category | RT47: categoryId*/search/cursor | CR320–324 → admin.readCategory; PR121 category/sections/structureVersion | B584,655,675,685,726,1543–45,1997 |
| read_section | RT48: sectionId* | CR325–328 → admin.readSection; PR122 section/structureVersion | B1564–66 |
| list_section_topics | RT49: sectionId*/search/cursor | CR329–333 → admin.readSectionTopics; PR123 section/topics/structureVersion | B754–56 |
| search_topics | RT50: search*/cursor | CR334–338 → forum.searchTopicsPage, native rank/time/ID cursor CR226–231; PR124–126 | B757–58; Stage C441 |
| list_structure_destinations | RT51: kind/parent/search/cursor | CR339–345 → structure.listDestinations; native `db/forum-structure-reader.ts:23–121`, `db/structure-browse.ts`; PR127 target/category/structureVersion | B759–60 |
| read_topic_move_context | RT52: topicId* | CR346 → native structure.readMoveContext; PR128–130 target/location/structure versions | B1635–37,1649,1713 |
| read_topic | RT53: topicId*/cursor | CR347–352 → forum.readTopicPostsPage+move context; PR131–136 closure/visibility/location/structure versions, content/revisions/attachments; CR204–225,571–593 cursor shape and sizing | B805,1240–46,1626–28,2374+ |
| read_post_revisions | RT54: topicId*/postId*/cursor | CR353–361 → forum.readPostHistoryPage plus fallback location; fresh post-history permission, native `db/forum-repository.ts:4900–5133`; PR137 | B761–63 |
| list_hidden_topics | RT55: cursor | CR362,536–542 → native hidden list topic; PR138 hidden metadata/versions | B764–65 |
| list_hidden_posts | RT56: cursor | CR363,536–542 → native hidden list post; PR139 | B769–71 |
| inspect_hidden_topic | RT57: topicId* | CR364 → hidden.inspect(topic); PR140 visibility/current revision | B766–68 |
| inspect_hidden_post | RT58: topicId*/postId* | CR365 → hidden.inspect(post); PR141 | B1234–37 |
| read_hidden_post_revisions | RT59: topicId*/postId*/cursor | CR366–372 → hidden.revisions + independent post history; PR142 | B773–75 |
| read_hidden_attachment | RT60: topicId*/postId*/attachmentId* | CR373–377 → protected metadata/canonical path; native hidden family `db/private-visibility-queue.ts:109–266`; PR143/20 | B776–78 |
| read_attention_signals | RT61–62: cursor/group (six enum values) | CR378–391 → native Help Attention permission-dependent kind; CR153–167 bounded queue cursor; PR144–146 | B1392–1409,2521; Stage C448,479,668–669 |
| read_attention_security | RT63: cursor | CR392–396 → native attachment security `db/forum-attachments.ts:337+`; PR147 bounded evidence | B779–81; Stage C479 |

Open descriptor/runtime differences: shared structural string schemas not expressing rejection of NUL (RT121), and flat optional parent permitted for categories by RT51 while CR339–345 rejects that combination. This is not a bypass; actual contextual membership, authentication, native state and cursor authenticity are not statically expressible in JSON schema. P4 checks projection completeness, native authorization and cursor/result behavior.
