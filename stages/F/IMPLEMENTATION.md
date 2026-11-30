# Stage F — implementation and author source self-check

Author: Лена. Implementation PR #409. Initial author-reviewed head `591bd5bdf0305831d0e50872a23382d985a5e0b8`; corrected stable exact head `6fd12023cb5b8241b7c42cdfe35356771c4e08fc`, accepted Stage E base `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f` (confirmed from PR metadata). Status: **author implementation and source review complete; coordinator checkpoint pending**.

## Scope and evidence

The closed connected registry contains 25 Forum/Help/structure/Move writes. The Stage E accepted pin/unpin path is preserved and extended. No Stage G/H/I writes or production activation. The initial diff contained 32 files; correction adds the existing structure-upgrade fixture to the diff (33 files total), including one local schema migration 0084 and its matching snapshot/journal/schema manifest. Snapshot semantic comparison against 0083 shows only the new nonnegative solution_version field and constraint, plus snapshot linkage metadata.

| Family | Connected commands | Source-level verification and prepared acceptance |
| --- | --- | --- |
| Topic flags | pin_topic, unpin_topic, close_topic, reopen_topic | Native writer, permission, actual pin position/closure version, no-op, ABA, mixed causal flags, History and replay/rollback |
| Solution | set_topic_solved, set_best_answer | Canonical administrative scope, selected answer and actual solution_version, own-write ABA, exact affected Help signal set, real returned terminal IDs, History and notification parity |
| Locale | correct_topic_title_locale, correct_post_locale | Native revision helpers, visible/owned resource identity, normalized locale, exact immutable revision, unchanged body/title and historical translation, causal revisions, History/no-op/rollback |
| Visibility | hide_topic, restore_topic, hide_post, restore_post | Protected hidden preparation, native AP-10/visibility permission and CAS, exact reason, neutral History, independent post visibility, causal hide/restore and rollback |
| Help moderation | set_help_solution_moderation | Exact current answer/revision, moderation status/reason/position, actual terminal signal IDs, no extra History on terminal-only effect, ABA and causal state |
| Duplicate | confirm_help_duplicate, remove_help_duplicate, resolve_help_duplicate_appeal | Native relationship and pending appeal identity, canonical-root rules, primary/original versions, exact affected IDs, actual relationship/appeal outcomes, hidden appeal boundary, overlapping dependencies and rollback |
| Signal review | resolve_help_signal | Canonical four kinds with accepted/rejected/superseded outcomes, protected current kind permission, exact target/original/answer and effect, actual superseded IDs and History, retained minimal kind, replay and expiry |
| Ordinary structure | create_category, rename_category, reorder_category, create_section, rename_section, reorder_section, reparent_section | Native global mutex/container locks, reserved Help boundary, expected version and exact neighbor/parent/append position, actual IDs, no-op, unchanged topics/posts/notifications, causal version advance and receipt rollback |
| Move | move_topic | Native global structure/topic locks and ordinary containers, hidden dual permission, exact location/structure/visibility versions and parent IDs, neutral History, no-op, causal reparent/move/visibility, retained minimal admission and expiry |

Reviewed implementation paths in native repository/service/History/structure/Move, protected Hyperdrive readers, web wrappers, closed inspection/manifest/receipt contracts, request-store transactional dispatch and causal reducer, grant/status/reconciliation/publication, connected MCP registration, schema changes and the DB/browser/contract scenario source. Actual effects stay in the existing native transaction with their durable receipt; transport envelope contains only correlation. Explicit causal changes use committed effects; changed unexplained consequences require new preparation. The existing exact-Owner live binding remains authoritative.

## F5 corrections

1. Corrected protected Move reader callback type to expose prepareMove.
2. Solution writers now return actual superseded signal IDs via UPDATE RETURNING; receipt output, retention/readback and causal verification use the actual IDs rather than reconstructing effects from prepared expectations.
3. Exact dependency binding for solution/moderation and ordinary topic steps; corresponding single-step fixture dependencies and contract fixtures corrected.
4. Duplicate preparation binds the original's duplicate History position, including canonical-root ABA; added regression scenario. Appeal-only hidden boundary remains unchanged. Unexplained relationship changes are not rebased.
5. Connected browser seed uses native bound Owner for visibility and places the Stage B marker last so it is within the existing five-event overview. Added solution receipt assertions.

Source reinspection after corrections found no further confirmed Stage F blocker. The direct shared-resource dependency graph was checked: a committed Move carries the actual structure/location effects needed by following topic steps; no synthetic transitive dependency is added. All changes remain in #409. No production operation.

## Correction F-F01/F-F02/F-F03

Reviewed head `591bd5bdf0305831d0e50872a23382d985a5e0b8` was returned by Мира for the three confirmed findings in [REVIEW.md](REVIEW.md). All three corrected at `6fd12023cb5b8241b7c42cdfe35356771c4e08fc`.

1. F-F01: structure causal accumulator is const; the same cloned object is mutated, no change to semantics.
2. F-F02: restored the accepted E OAuth-only migration list (0079–0083). This deliberately minimal fixture never invokes domain writes and does not create forum_topics. Full native forum/connected fixtures retain the full migration chain including 0084. No production migration change or test assertion removed.
3. F-F03: legacy upgrade snapshot excludes only the newly introduced solution_version on forum_topics in addition to the existing exclusions; verifies its zero value explicitly alongside the unchanged location_version assertion. All legacy data/History assertions preserved.

Self-check: compared exact head with the previous author-reviewed head, confirmed exactly three changed files and unchanged accepted E base; read all three changed source paths and relevant fixture prerequisites, checked migration count derived from SQL inventory, latest migration in SA07 fixture, full migration setup in native/connected scenarios and affected legacy snapshot consumers. The remaining Stage F source paths are identical to the prior reviewed head; native execution, all 25 registrations, permission/CAS/receipt, C–E lifecycle, and 0084 DDL/metadata are unchanged. No runtime, CI, typecheck or acceptance executed or analyzed. Earlier review's conclusions for unchanged code carry forward; coordinator verification is still required.

## Correction F-F04

Corrected exact head `a3d87d1e52f1313048e4e3493987365a0a383132`. Added only `app/admin/structure-actions.server.ts` to `tsconfig.node.json` include. Composite requires explicit membership; canonical DB parity import and production route remain unchanged. Compared against previous reviewed head: one insertion, one file, all other JSON fields identical; accepted E branch unchanged. Independently scanned relative static/dynamic import references in all 28 Stage-F changed TS files and the canonical structure actions module against node include. The only uncovered node-project edge was the corrected database parity import; browser worker-entry is a Cloudflare-only root and workers/database-bindings.ts is covered there. The added module's ten relative imports are already included. Prior source review remains applicable to the unchanged Stage-F implementation, tests, migration and C–E foundation. This is a source-level import inspection, not compiler verification. No CI/typecheck/acceptance launched or analyzed.

## Correction F-F05

Corrected exact head `e0a022f7acd07aeefc3d632a135e530fa32b4b11`. Only `tests/browser/forum-control/check.py` changed. Verified the accepted webhook path explicitly returns 202 before deferred execution and the fixture invokes ctx.waitUntil; the local MCP wrapper's short synchronous wait intentionally returns pending for continued observation. Replaced all six Python count-only polls (overview, completed_tool, call_write, rejected locale, rejected visibility, reserved structure) with one shared monotonic 20-second elapsed deadline and 1-second interval, with each status HTTP timeout capped by remaining budget. Terminal non-success states still flow into original exact assertions; write correlation is preserved when there is no receipt. Timeout fails, no dispatch or exception retry is introduced; the helper calls only read_request_status. Existing immediate foreign-grant, replay, receipt and transport assertions remain unchanged. Compared all 330 original assert lines, phase markers and introspection reset calls before/after; identical. Reviewed every remaining read_request_status call and the complete correction diff; only the local driver changed, no production/Worker fixture or other Stage-F source changed, accepted E base unchanged. Existing limiter remains active. The 20-second local budget is not a production SLA; actual scheduling and adequacy are not runtime verified. CI/acceptance not run or analyzed.

## Verification boundary / next owner

**Information not verified:** compilation/typecheck/lint, CI, DB/runtime tests, Chromium/connected acceptance and deployed behavior. None was run or analyzed by Лена; the scenario source was inspected, not executed. This is not a coordinator PASS or runtime PASS.

Мира: run the prescribed exact-head CI and local connected acceptance, perform coordinator checkpoint against PLAN and accepted E, return confirmed defects to Лена or record PASS. Do not activate G/H/I or Stage 6 before their required transitions. Maintain unrelated AI product tracks unchanged.
