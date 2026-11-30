# Stage F — implementation and author source self-check

Author: Лена. Implementation PR #409. Stable exact head `591bd5bdf0305831d0e50872a23382d985a5e0b8`, accepted Stage E base `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f` (confirmed from PR metadata). Status: **author implementation and source review complete; coordinator checkpoint pending**.

## Scope and evidence

The closed connected registry contains 25 Forum/Help/structure/Move writes. The Stage E accepted pin/unpin path is preserved and extended. No Stage G/H/I writes or production activation. The actual diff contains 32 files, including one local schema migration 0084 and its matching snapshot/journal/schema manifest. Snapshot semantic comparison against 0083 shows only the new nonnegative solution_version field and constraint, plus snapshot linkage metadata.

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

## Verification boundary / next owner

**Information not verified:** compilation/typecheck/lint, CI, DB/runtime tests, Chromium/connected acceptance and deployed behavior. None was run or analyzed by Лена; the scenario source was inspected, not executed. This is not a coordinator PASS or runtime PASS.

Мира: run the prescribed exact-head CI and local connected acceptance, perform coordinator checkpoint against PLAN and accepted E, return confirmed defects to Лена or record PASS. Do not activate G/H/I or Stage 6 before their required transitions. Maintain unrelated AI product tracks unchanged.
