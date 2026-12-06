# P3 read registry B — 39 names

Same pinned SHA, symbols and common closed envelope, scope, server-bound actor, correlation and cursor checks as [P3-READ-A](P3-READ-A.md). Exact product sources pinned from #400: Users/roles/Settings Scope 35–40,55–57; Complaints 42–47 and native COMPLAINTS 106–216,237–299,325–401; Owner/monitoring and history Scope §5 and PLAN §5. No test was run. RT, CR, PR, B as defined in A. Numbered input pages specifically Complaints use native one-based adapter CR175–194 and capped partial semantics, not a signed continuation. Other cursors use the common MAC and target/filter match. Native monitored observation may record passive coverage; it does not perform a forum action or accept a model actor.

| Descriptor | RT input | CR native dispatch and PR output | B or unit evidence (source only) |
|---|---|---|---|
| list_users | 64 search,cursor | 397–401 fresh admin.users.read, `db/admin-users.ts:35–85` keyset; PR148 | B2573–2586 |
| read_user_profile | 65 userId* | 402 native public-safe AccountState/profile `db/forum-repository.ts:2027–2067`; PR149 | B2605–2606 |
| read_user_authorization | 66 userId* | 403–409 fresh manage, `db/authorization-repository.ts:169–203` raw vs effective; PR150–151 | B1750–1751; Stage G191–207 |
| read_user_measures | 67 userId*,cursor | 410–413 native hierarchy/keyset `db/user-measure-read.ts:136–148,239–300`; PR152/89 native version | B2324–2326 |
| list_measures | 68 cursor | 414–417 and 168–171 native pending appeal queue, `db/user-measure-read.ts:190–235`; PR153 | B2321–2323; Stage C480–491 |
| read_measure | 69 measureId* | 418–422 native hierarchy, `db/user-measure-read.ts:151–182,239–269,304–349`; PR154 bounded timeline/target/version | B2337–2345 |
| read_role | 70 roleId* | 423–426 fresh manage, `db/authorization-repository.ts:154–166` exact role/grants; PR155/23 | B2136 |
| read_owner_user_private_profile | 71 userId*,cursor | 427–440 original grant session, paired keysets; `db/owner-user-profile.ts:83–107,123–210`, `db/owner-user-history.ts:61–87,209–226`; PR156–161 | B2594–2604; Stage G225,239,827 |
| list_complaint_cases | 72 page | 442 native open queue `db/complaint-queue-read.ts:6–42`; PR162 | B1809; Stage C172,254 |
| read_complaint_triage | 73 caseId* | 443 protected Case queue snapshot; PR163 | B1876–1878 |
| read_complaint_review | 74 caseId*,reports,notes,evidence,context | 444 native independent pages `db/complaint-review-read.ts:59–128`; PR164/98–108 | B1831,1859,1880; Stage C208 |
| read_complaint_context | 75 caseId*,postId* | 445 exact Case/post `db/complaint-review-read.ts:130–147`; PR165 | B1835–1838 |
| read_complaint_evidence | 76 caseId*,attachmentId* | 446–450 membership-gated metadata and bounded internal path `db/complaint-review-read.ts:149–155`; PR166 | B1864–1870; Stage H308–311 |
| list_resolved_complaints | 77 page | 451 newest first native `db/complaint-history-read.ts:24–39`; PR167 | B1839–1840 |
| read_complaint_history | 78 caseId*,page | 452 bounded resolved Case timeline `db/complaint-history-read.ts:41–74`; PR168 | B1860–1863; Stage C174,198–201 |
| list_pending_complaint_appeals | 79 page | 453 native queue `db/complaint-appeal-read.ts:24–48`; PR169 | B1844,1885 |
| read_complaint_appeal | 80 caseId*,appealId* + four pages | 454–458 native exact Case and appeal `db/complaint-appeal-read.ts:52–75`; PR170 | B1845–1846,1887; Stage C209–213 |
| read_complaint_appeal_context | 81 caseId*,appealId*,postId* | 459 appeal/member check before native context `db/complaints-service.ts:137–139`; PR171 | B1847–1848 |
| read_complaint_appeal_evidence | 82 caseId*,appealId*,attachmentId* | 460–465 exact appeal/Case/attachment `db/complaints-service.ts:141–143`; PR172 | B1849–1852 |
| read_complaint_priority_settings | 83 {} | 466 separate native permission `db/complaints-service.ts:24–27`; PR173 eight weights/version | B1812,1888–1890 |
| read_admin_history | 84 cursor | 467–475 fresh admin.history.read and numeric history position `db/admin-history.ts:169–189`; PR174/81–88 | B803,1120,1656,2234–2235; Stage C284–302 |
| read_super_admin_overview | 85 {} | 476–491 native SA08 `db/hyperdrive-owner-overview.ts:6–13`, `owner-overview-monitoring.ts:61–188`; PR175 | B2688–2703; Stage C356–411 |
| read_monitor_system | 86 {} | 492 `db/owner-system-monitoring.ts:108–145`; PR176 | B2671 |
| read_monitor_accounts | 87 {} | 493–496 `db/owner-sa02-current.ts:201–258`; PR177 | B2672 |
| read_monitor_security | 88 {} | 497–500 same source distinct native grouping; PR178 | B2673 |
| read_monitor_forum | 89 {} | 501 `db/owner-native-current.ts` filtered aggregate; PR179 | B2674 |
| read_monitor_localization | 90 {} | 502–504 `db/hyperdrive-owner-localization.ts:9–17` separate DB; PR180 | B2675 |
| read_monitor_notifications | 91 {} | 505 native inbox aggregate; PR181 | B2676 |
| read_monitor_files | 92 {} | 506–508 `db/hyperdrive-owner-files.ts:7–23`; PR182 | B2677 |
| read_monitor_administration | 93 {} | 509 native role/measure/registration; PR183 | B2678 |
| read_monitor_moderation | 94 {} | 510 native Help/Complaints; PR184 | B2679 |
| read_monitor_background | 95 {} | 511 `db/hyperdrive-owner-system.ts:62–64` task-state reader (no queue action); PR185 | B2680 |
| read_monitor_data | 96 {} | 512–514 `db/hyperdrive-owner-data.ts:4–13` fixed subset; PR186 | B2681; Stage C626 |
| read_monitor_integrations | 97 {} | 515–517 `db/hyperdrive-owner-integrations.ts:9–14` configured/retained fact; PR187 | B2682 |
| read_monitor_infrastructure | 98 {} | 518 explicit unmeasured placeholder, not active probe; PR188 | B2684–2686 |
| read_owner_history | 99 history filter/cursor | 519–522 requires area/monitor, CR543–554 native `db/owner-sa02-history.ts:110–246,415–438`; PR189/68–71/109–110 | B2705–2722; Stage C267 |
| read_owner_event_log | 100 history filter/cursor | 523 shared native filter/keyset but may be unscoped; PR190 | B2705–2722; DB SA02 113 |
| read_registration_settings | 101 {} | 524 native singleton flags/version `db/registration-settings.ts:29–43,66–70`; PR191 | B2223–2230,2257–2260 |
| read_authorization_settings | 102 cursor | 525–532 fresh manage permission, `db/authorization-repository.ts:60–82` keyset flags/slug; PR192 | B2540–2565,2159,2173; Stage C657–660 |

Closed registry rows do not imply closed read semantics. P4 explicitly reviews Owner authoritySource absent from PR150–151 although CR407 spreads it, Admin History actorId and applicable bounded reason absent from CR472–474/PR81–88, whether scoped History area/monitor condition in CR519–522 is accurately advertised by RT37–42, and domain constraints and disclosure gates. Positive per-monitor references include dynamic names, not separate literal listing or a live result.
