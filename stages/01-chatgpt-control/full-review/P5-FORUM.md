# P5 Forum and Help — 17 inspections

Exact #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Rows are `inspect_<operation>`. FR=db/forum-repository.ts; PF=app/forum-control/preflight.server.ts; IT=inspection-tool-contract.ts. Exact pinned #400 PLAN34–41 and product scope66–75,84–86. All reviewed statically, no test/runtime executions.

| Operation | Exact pre-effect target, args and native frozen predicate | Evidence / disposition |
|---|---|---|
| pin_topic | exact visible topic, pin flag and real History pinPosition | FR710–769, PF151–195 |
| unpin_topic | same exact topic and prior pin state/history | FR710–769, PF151–195 |
| close_topic | exact visible topic + closure status/counter, does not rewrite prior content | FR775–809, PF151–195 |
| reopen_topic | same closure current predicate and count, only reply capability consequence | FR775–809, PF151–195 |
| set_topic_solved | canonical unsolved nonduplicate state, solution version and fixed impacted signal IDs | FR828–935, PF185–195 |
| set_best_answer | visible exact same-topic non-first candidate plus actual former answer; solution/revision/visibility/moderation status and fixed affected signals | FR839–877,938–1064; F-BEST-ANSWER omission of moderation reason/kind or revision |
| correct_topic_title_locale | exact current title revision and normalized non-und locale; unchanged content, native no-op if same | FR1139–1197, PF171–182 |
| correct_post_locale | exact visible post membership/current revision and normalized locale; unchanged authored text, same locale no-op | FR1139–1197, PF171–182 |
| hide_topic | exact membership/state/version, bounded reason and audit consistency; actual visibility transition only | PF153–169, FR1210–1223,1258–1310 |
| restore_topic | same exact topic and frozen current hidden/revision; explanation of reexposure and actual reason | Same anchor |
| hide_post | post identity+parent protections, current revision and visibility state/version; bounded reason | Same anchor plus db/hyperdrive-private-visibility-queue.ts43–59 |
| restore_post | same post+parent and native unavailable/hidden constraints; exact normalized reason | Same anchor |
| set_help_solution_moderation | exact solved visible Help and selected answer, status/reason/kind and moderation History position, frozen terminal affected signals | PF197–208, FR1324–1437 |
| confirm_help_duplicate | two exact visible eligible Help topics, relationship predicate and exact terminal signal set without merge/delete | PF210–230, FR1480–1514,1525–1599 |
| remove_help_duplicate | exact active relationship/current matching pending appeal, explains automatic acceptance and fixed effects | PF210–230, FR1602–1660 |
| resolve_help_signal | exact signal/parent/linked dependency and checked kind authority; actual native affected set/effect not arbitrary request; approved source explanation treated as untrusted data | PF232–245, FR1761–1797,1829–1859,1890–1963; hyperdrive-forum104–116 |
| resolve_help_duplicate_appeal | exact pending appeal and current active original relationship; bounded outcome even protected context, no original raw title/body | PF210–230, FR1480–1514,1663–1707 |

All IDs/reasons/args frozen with closed input and native reinspection used for prepare and status (PF268–273,328–363,376–410; pin-command264–308). Same Owner/session/grant, confirmed published unexpired artifact only (request-store1294–1327,1695–1704); stopped if stale/conflicting. Help growth above bounded 100 fails closed rather than silently truncating committed effect set. Some compounds project upfront before-state while later own effects intentionally rebase; no demonstrated unapproved domain effect merely from sequential rebase. Relevant omission in the best-answer baseline is distinguished from that generic projection limitation.
