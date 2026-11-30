Этот файл хранит персональную рабочую память Лены по данной задаче.

# Лена — ChatGPT-control Stage F

Implementation PR: **#409**  
Branch: `feature/chatgpt-forum-control-stage-f`  
Base: accepted Stage E `feature/chatgpt-forum-control-stage-e` exact head `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`  
Initial setup head: `eca3263c31b622a2e14f7445cfff12caec69dada`

## Активное назначение

Реализовать bounded **Stage F: Forum и структура** по принятому root `PLAN.md`.

Требуемый результат:

1. Подключить полное Stage-F семейство Forum/Help/structure/Move writes к уже принятому C–E inspection → immutable task → ordered execution → receipt/status framework. Pin/Unpin остаются базовой принятой реализацией.
2. Для каждого нового write переиспользовать authoritative canonical domain/web semantics, current identity/authorization/AP-10/resource checks, native CAS/version boundaries, History и существующие notification side effects; не создавать второй command/RBAC path.
3. Закрыть предусмотренные планом high-impact preflight, hidden targets, reserved Help/structure cases, Move boundaries и реальные no-op/stale/conflict outcomes.
4. Сохранить Stage E compound/bulk semantics: фиксированный manifest, causal ordering, partial/skipped, replay/unknown handling и независимые bulk targets.
5. Repository/local acceptance должен сравнивать integration outcome с canonical web/domain behavior на равном исходном состоянии, включая History/notifications и реальные versions/CAS для новых Stage-F operations.
6. Не включать Stage G Authorization/Settings/Account, Stage H Complaints, Stage I reserve/acceptance, production/Stage 6 или параллельные AI tracks.
7. Не расширять scope ради будущих стадий и не менять unrelated code без текущей необходимости.

После реализации выполнить полный source-level author self-check всего bounded Stage F и взаимодействия с accepted C–E. CI/acceptance не запускать и не анализировать — это делает Мира.

Передать Мире stable exact head #409 и краткий source evidence. Stage G не начинать до coordinator PASS Stage F.


## F1 — topic flag family: Close/Reopen + Pin/Unpin

Checkpoint #409 exact head `795b13c94961360492b7b629830ed86039fcd50c`, accepted E base unchanged. Implemented and source-reviewed F1, not all Stage F.

- `applyTopicClosure` extracted from existing `setTopicClosed` transaction. Ordinary web route/service still use the same permission, actor expectation, native closure CAS, AccountState, AP-10 on changed action, no-op and History. Prepared calls additionally check exact live grant/claim/permission and AP-10 even on no-op, like accepted Pin/Unpin. Returns real closureVersion and History event ID to the common command transaction; web DTO unchanged. No new DB migration or notification producer.
- Joint `TopicFlagPreparation` includes original pin identity/state/History position plus native isClosed/closureVersion. Preflight for both families uses canonical reader and close consequence. Decoder requires exact joint tuple. Old ephemeral pre-F pin-only prepared snapshots must be prepared again; no production activation occurred, stored prior receipts remain readable. Web operations do not perform extra preparation queries.
- Closed connected registry now contains only pin_topic/unpin_topic/close_topic/reopen_topic. Existing lifecycle, immutable manifest, ordered admission, canonical receipt, duplicate/replay and task status shared. Causal reducer updates only the actual family's state/version from previous committed receipt; mixed same-topic steps validate exact joint postcondition (pin monotonic position, closure exact +1 or unchanged). Current permission is selected per actual op for execution/receipt; aggregate checks each distinct registered family once.
- Added native DB web-route vs connected closure parity (changed/no-op/reopen, versions and exact History context), mixed four-step sequence, ABA stale/hidden, real receipt failure rollback; extended real local browser scenario to mixed closure/unpin/reopen with actual History and topic projection. Existing Stage D/E cases retained and adapted to shared names/tuple. 11 changed files source-reviewed, relevant old references checked; no runtime/typecheck or CI/test execution.

## F2a — administrative Solved/Best Answer

Checkpoint #409 exact head `e7abb3556043dd538668154a1750033d9b11cc60`, accepted E base unchanged. Solved/Best Answer vertical implemented; source-locale operations remain F2b. No Stage F handoff yet.

- Both web and connected command use extracted `applyTopicSolved` / `applyBestAnswer` on the original native topic → affected posts/signals → account/AP-10 lock path. Administrative scope remains explicit any; author own changes remain own (no administrative History); same answer is true no-op; already-solved is native conflict. No new notification producer. Version overflow fails closed before writes.
- Migration 0084 adds only nonnegative integer `forum_topics.solution_version` (default 0), updated once per real Solved/Best Answer change including own-scope writer; no increment on no-op. Needed because own Best Answer ABA has no admin History. Schema/journal/snapshot/manifest/explicit OAuth migration fixture aligned; structural comparison confirmed unrelated metadata identical. Existing table ACL sufficient. No production rollout.
- Joint topic flag preparation includes solution version/state/selected answer. Native solution reader adds exact candidate/previous visible post revision, visibility and moderation state plus bounded actual affected pending Help-signal IDs; active duplicate/hidden/wrong/first post rejected. Same reader used under native locks before mutation. Oversized set conflicts, new terminal effect stales. Existing Help supersession and replaced-answer moderation effects unchanged. Older ephemeral pre-F snapshots require preparation again; retained receipts still readable.
- Connected registry now exactly Pin/Unpin, Close/Reopen, Solved/Best Answer. Uses existing immutable task, write scope, native permission (forum.solution.manageAny), claim/replay/uncertainty, History+receipt transaction and status publication. Causal reducer validates joint original state and prior actual versions, derives only proved superseded IDs and updates selected answer/solved/flags. Ordinary best-answer causal replacements use prior exact candidate revision; when prior Help best-answer change would introduce a different outdated-answer/terminal effect, later best-answer step returns stale and requires new explanation, rather than broadening prepared consequences.
- Added native DB web-vs-connected changed/no-op parity, real History identity, unchanged notifications, mixed best→solved→close with actual signal supersession, own A→B→A, new pending signal stale, actual Help replacement and atomic receipt-failure rollback. Connected browser scenario uses actual seeded reply, real MCP best→solved→pin, replay/no-op, topic/History readback. Corrected F1 closure failure-trigger quoting in fixture (JS replace had collapsed dollar quotes).
- Source review of 15 changed F2a files and current schema/contract/dispatch paths completed; no CI/test/acceptance execution or analysis. Runtime and TypeScript not verified.

## F2b — source-locale correction

Checkpoint #409 exact head `eadaa0e77aa632265b112e1ee70287714f254677`, accepted E base unchanged. Both source-locale tools implemented, no Stage F handoff yet.

- Shared native immutable title/post revision CAS writers and original History producers between canonical web methods and delegated writer. Existing web return shape, ownership/scope, locale validation, no-op and native topic → post → actor/AP-10 order retained. Delegated writer rechecks live grant, claim and exact Any permission, compares prepared metadata under native locks, preserves source content and writes actual History + receipt in the same Client transaction. No migration; existing attachment/translation persistence unchanged.
- Exact targeted repeatable-read preparation uses topic flags plus actual source locale, revision ID, post membership and visibility version, not whole topic page. Invalid/und locale and hidden/foreign post fail closed. Receipt is actual revisionId (including existing non-UUID revisions on no-op), actual eventId only for real change and post target for post correction; strict direct tool and request-status schema changed together. Prior numeric receipts retain old shape.
- Closed connected registry now exactly eight operations: Pin/Unpin, Close/Reopen, Solved/Best Answer, title/post source-locale correction. Causal reducer consumes ordered committed locale receipts and canonical normalized locale, tracks successive exact revisions per resource, updates title and candidate/previous-answer revisions only for proved own predecessors; no live rebase. Native stale, replay, partial outcome, scope, status and rollback preserved.
- Added native database actual web-vs-connected changed/no-op parity for both operations (original revision content, historical translation retention, native History IDs/context, no notification changes, published receipt and replay), title/post own ABA, hidden topic/post, foreign-post admission, receipt rollback, six-step causal sequence with best answer and closure. Connected MCP/browser scenario covers invalid locale/cross-topic denial, mixed title/post corrections and actual readback/History/replay/no-op. Updated closed manifest and write-schema assertions.
- Source-level review of all 10 F2b changed files and inherited connected dispatch/status/schema consumers, relevant earlier contract fixtures, actual native readers/locks and SQL schema. Runtime, TypeScript, CI and acceptance not verified; no runs or CI results inspected. No production activation.

## F3a — topic/post Hide/Restore

Checkpoint #409 exact head `50684ad7f44a0a68d33e84eaaab6a5b85e2b7d08`, accepted E base unchanged. Four visibility commands implemented and source-reviewed; F3 Help operations remain, no Stage F handoff.

- Shared native `applyContentVisibility` now serves canonical web and prepared commands on their caller-owned transactions, with topic → optional exact member post → active actor/AP-10 → existing effective permission → delegated live admission → CAS → neutral History → durable receipt. Original web DTO unchanged. No-op preserves actual version, emits no event; actual transition increments native version exactly once. Original reason normalization/validation reused; connected inspection requires nonblank reason per plan even on no-op, while web keeps admitted empty-reason no-op. Actual History ID returned by original neutral producer; no title/body read in this producer. No migration or notification path added.
- Protected `createHyperdriveHiddenQueue.prepareVisibility` retains original current permission, active-account, target membership and visibility History invariant check; compares its metadata with native repeatable-read preparation. Hidden preparation is not added to public ForumReader. Exact closed snapshot includes joint topic state, enclosing hidden state, post identity, target hidden state, revision and visibility version. Restore of a post under a hidden topic leaves topic inaccessible; restoring topic retains individually hidden posts. Revalidated under native locks. Preflight reports these consequences.
- Closed connected registry now exactly twelve operations (F1, F2a/b and four visibility commands). Strict selected target, prepared reason, current native permission, committed actual decimal version and actual topic/post identity in published receipt/status. Direct receipt schema requires visibility version. Ordered reducer uses only committed actual versions/locale revision IDs, tracks exact per-post visibility and enclosing topic state, updates dependent locale and solution candidate/previous-answer baselines without live rebase; ordinary writes still fail closed while hidden. Replay, pending/skipped and rollback semantics remain inherited.
- Added DB actual web-route vs connected parity for both target kinds, changed/no-op with canonical reason, actual History ID/context and neutral label, retained revisions/solution/notifications, replay/publication, mixed eight-step locale→hide/restore→best answer→close, hidden-parent post restore, hidden ordinary write denial, foreign post, visibility/revision ABA, both target-kind atomic receipt failure rollback. Connected MCP browser covers mixed hide/restore, protected inspection, public tombstone, retained text/revision on restore, real History and replay/no-op, fresh preparation from hidden state, blank reason rejection. Updated registry and strict manifest/receipt contract fixtures.
- Source-level review of 12 F3a modified files, inherited registration/dispatch/status/permission paths and native web writer/reader. Runtime/TypeScript/CI/acceptance not verified; no runs or CI results inspected. No production activation.

## F3b1 — Help solution moderation

Checkpoint #409 exact head `c9b443ba0af4df19060c90d3553c23f8c7f1a402`, accepted E base unchanged. Moderation command implemented, with source-level review of the 12 changed files. The other four Help commands are not yet connected; do not hand off Stage F.

- Canonical `applyHelpSolutionModeration` extracted from the web transaction; original native topic → selected visible answer → exact affected pending signal rows → actor/AP-10 → write → History lock order retained. Web route/service share the same writer and normalized outdated-reason helper. Prepared admission rechecks grant, claim, exact `forum.solution.manageAny` and frozen baseline under native locks. No migration.
- Exact repeatable-read metadata preparation includes joint topic flags, selected answer identity/revision/visibility, moderation status/reason/kind, actual moderation History position (direct events and nested accepted signal-review effects), exact affected pending signal IDs with the same predicate as the native writer. New terminal effect or moderation ABA is stale. Hidden/unsolved/wrong target rejected. No read of whole topic content for this preflight.
- Closed connected registry now 13 commands, including `set_help_solution_moderation`. Receipt records real decimal History position and actual `supersededSignalIds` from RETURNING. Original canonical writer can supersede pending rows without changing moderation label/reason, so changed may be true without eventId only for that proved terminal-only effect; no fabricated History. Unchanged moderation with no terminal effects is no-op. Closed receipt and status schemas updated; task progress inherits real changed.
- Causal reducer tracks moderation status/reason/kind, actual History position and exact terminal IDs, updates dependent selected-answer revisions/visibility via prior committed locale/visibility receipts and solution snapshots via proved moderation changes. Replacing the explained answer fails stale rather than silently retargeting. Other existing families retain numeric/revision receipt rules.
- Added real DB web route vs connected parity across needs-review/outdated/clear and no-op, canonical reason, exact terminal signal effects, actual History/replay/receipt and unchanged notifications; retained-case terminal-only fixture, mixed locale/moderation/close, newly arrived signal, ABA, hidden answer and rollback. Connected MCP browser scenario seeds actual solved Help topic and two signals, executes three causal moderation steps, checks readback, receipt IDs, no-op, replay and actual History. Strict manifest/schema tests updated; prior unsupported-operation fixture now uses still-unconnected confirm_help_duplicate.
- Source review performed, no CI/test/TypeScript/browser execution or analysis. Runtime and acceptance not verified. No production activation.

## F3b2 — duplicate relationship and appeal

Checkpoint #409 exact head `bd99d5638ed489bfc13d69cf3a662bf0c46064d9`, accepted E base unchanged. Three duplicate lifecycle tools implemented; 16 connected writes total. Stage F is not handed off yet.

- Shared native confirm/remove/appeal-resolution transaction functions retain original web wrappers, native sorted topic locks, existing relationship and pending-appeal locks, actor/AP-10 admission, canonical predicates, actual History and receipt atomicity. Confirm preserves canonical-root restrictions, exact pending duplicate signal supersession and no implicit merge/delete. Remove accepts only the originally explained pending appeal; a new appeal requires fresh preparation. Explicit appeal review retains original protected lifecycle even for hidden topic/original, not public visibility bypass; protected preflight adapter checks exact forum.helpDuplicate.manage and returns metadata only, not titles/body/appeal explanation. Confirm/remove require visible dependencies.
- Exact metadata preparation compares primary flags, original identity/title revision/visibility/location when native writer locks original, active relationship and pending appeal IDs, actual duplicate History position (including nested accepted signal effect), affected signal IDs. Closed manifest decoder binds target kind and exact resource dependencies; appeal target is the actual help-duplicate-appeal ID. Receipt records actual relationship, actual appeal ID/outcome or null, superseded IDs, actual History event/position. Direct and request-status schemas share the same definitions.
- Shared pending-signal dependency keys prevent overlapping independent bulk goals even for third-topic signal supersession; causal reducer consumes actual committed IDs, handles primary and cross-topic duplicate effects, original pin/closure, title revision and hide/restore versions. Changed explained appeal/relationship effects stop stale, never silently reinterpret; other unsupported cross-topic effects fail closed for new preparation. No live rebase.
- Added DB native web parity for confirm, removal accepting appeal, explicit accepted/rejected hidden appeal, actual History/terminal outcome/notification preservation, replay, new appeal, newly arrived signal, relationship ABA, receipt rollback for all three writers, causal original/primary/overlapping third-topic effects. Browser fixture covers confirm→close, remove, both appeal outcomes and removal with appeal, canonical readback, actual History and replay; seed-only clock corrected to respect native Help-signal cooldown. Contract fixtures updated.
- Source-level inspection of 12 changed files and applicable native, transport/status/permission consumers; no CI, TypeScript, test execution or acceptance analysis. Runtime/acceptance not verified. No migration or production activation.

## F3b3 — Help signal review

Checkpoint #409 exact head `6df4bbed2b52034b5151e72db7f92c6970df3cac`, accepted E base unchanged. All Help commands connected; 17 closed write operations total. Stage F not handed off yet.

- Canonical signal review decision and exact affected scope shared by repeatable-read preparation and native writer, with original rejection and acceptance locks, active actor/AP-10, current kind-derived permission, immutable identity and actual terminal effects. Original web return status preserved. Accepted requests can actually resolve as superseded; native needs-details, moderation and duplicate effects and exact sibling scopes retained. Protected preparation checks canonical kind and permission before exposing necessary metadata/reason; public reader unchanged.
- Closed preparation binds exact signal and topic, kind, relevant original topic/answer revisions, visibility/location and moderation/duplicate History positions, actual outcome/effect and exact superseded IDs. Dependencies include both topics and selected/affected signal IDs. Causal reduction uses actual committed terminal IDs and effects, updates proved dependent baselines, stops stale on changed explained outcome rather than silently retargeting.
- Actual receipt records signal ID, kind, terminal outcome, effect, relationship ID or null, actual History event/position and superseded IDs. Current kind-derived permission enforced on dispatch/replay and status, including retained receipt after artifact expiry. Unresolved expired request retains only server-derived kind; negative public receipt strips kind. No migration or new production resource.
- Added native web/connected DB parity fixtures for four kinds and both decisions, superseded branches including old answer and narrower duplicate scope, hidden/foreign dependencies, causal sequence, new pending scope stale, atomic receipt rollback, replay and expiry/reconciliation. Connected browser fixture exercises actual native outcomes, readback, History and replay. Closed manifest/receipt contract fixtures updated.
- Source inspection of 13 changed files and applicable native/transport/status/permission paths; exact PR head/base confirmed. No CI, TypeScript, tests or browser execution or CI result analysis. Runtime and acceptance not verified.

## F4a — ordinary structure commands

Checkpoint #409 exact head `2e7b4e2659a79f8b3585836e4a4759e72058d617`, accepted E base unchanged. Seven structure operations connected, 24 write commands total; Move remains. Stage F not handed off.

- Shared native structure preparation in db/forum-structure.ts (same container lookup, ordinary Help boundaries, full sibling order, append position, validation and no-op predicates); read-only repeatable-read preflight, permission-gated separately from Move reader. Web retains original transaction ownership and DTO. Connected writer uses caller-owned native transaction, global mutex and native container locks before active actor/AP-10/live grant and claim admission. Actual structure version CAS, native mutation, original History and durable receipt atomic; no new migration. appendStructureHistory now returns the actual inserted event ID, other native callers retain their behavior.
- Exact closed preparation in structure-command.server.ts binds resource identity, before name/position, parent/destination, exact adjacent sibling ID/position or no-op boundary, append position, global decimal structure version and planned effect. Create receipts use actual newly generated resource ID, never parent/sentinel. Committed receipt records real version, position, parent, swapped neighbor and actual History ID; no-op leaves version and History unchanged. Current permission also checked on status via inherited framework.
- Structure dependencies share the global forum-structure resource, so no independent bulk goals overlap. Compound reducer verifies prior durable actual effects and advances only proved versions, target/neighbor facts and append position; if a different neighbor or unexplained parent/append effect would be required, stale/new inspection. No live rebase. Topic-only steps preserve their prior path.
- Added DB native Admin-route parity covering all seven operations, actual IDs/versions/History/replay, no-op event absence, moved section's retained topics/posts/notifications, permission boundary including Move-only, reserved targets, external global ABA, newly created neighbor, stale reparent, causal append and receipt rollback. Connected browser scenario covers both creates, both rename/reorder, reparent, canonical readers, actual History, no-op, replay and reserved rejection. Strict manifest/receipt schema tests include bigint beyond JS safe integer.
- Source inspection of 13 changed files and relevant existing web/History/transport/status consumers; exact head/base confirmed. No CI, TypeScript, test or browser execution or CI result analysis. Runtime and acceptance not verified.

## F4b — existing ordinary topic Move

Checkpoint #409 exact head `bc3732c10ae2d03758ded940685c8dc1160bdae6`, accepted E base unchanged. All 25 Stage F write commands now connected. Stage F full author self-check and handoff are still pending.

- Shared native `applyTopicMove` extracted from web writer. Original mutex → topic → sorted categories/sections → actor/AP-10 → permission → CAS/write/History order retained; web owns its original transaction and unchanged DTO. Connected writer joins the existing caller transaction, checks fresh immutable prepared facts under native locks and persists receipt atomically. Global structure version is unchanged; only actual Move increments location version and appends one neutral History event. No-op neither increments nor creates event. No migration.
- Protected repeatable-read Move preparation checks active actor/AP-10, current Move permission, hidden dual visibility permission and ordinary source/destination. Exact source/destination section and category IDs, structure/location/visibility versions and hidden bit; no title/body/revision/author. Closed manifest and actual receipt bind all those facts. Actual event ID from shared appendStructureHistory. Receipt/status/replay and expiry/reconciliation retain a server-derived visibility admission bit privately, including an explicit preceding hide; enforce both permissions, strip internal bit from public receipt. Hidden committed payload must match retained admission.
- Causal reducer handles structure predecessor versions and explicit reparent, prior Move's proved source/destination and location version, hide/restore visibility effects, and following topic operations (including on original-topic dependency). Global structure dependency serializes all structural operations; same-topic dependency protects topic changes. Unexplained effect changes require new inspection. No live rebase. Fixed existing signal receipt field typing to allow the already canonical null relationship ID; reject cross-family receipt fields.
- Added DB native web-route parity for visible/hidden Move, same-location no-op, retained content/posts/notifications, exact History and versions, current Move-only hidden boundary, reserved Help, location/visibility/global-structure ABA, causal reparent→Move→close→Move and hide→Move→restore, rollback and expiry. Connected browser scenario covers reparent→Move→close, hidden Move→restore, canonical reads, replay, no-op and neutral History. Contract fixtures cover strict coordinates and bigint precision.
- Inspected source changes across 14 files and relevant native/transport/status consumers; final exact head/base confirmed. CI, TypeScript, tests, browser execution and CI result analysis not performed. Runtime/acceptance not verified.

## F5 — author source self-check complete

#409 exact head `591bd5bdf0305831d0e50872a23382d985a5e0b8`, base accepted E unchanged. Author review and corrections recorded in [stages/F/IMPLEMENTATION.md](../stages/F/IMPLEMENTATION.md). All 25 connected writes remain in scope. Fixed Move callback type, real solution terminal-effect receipts, exact dependencies, original duplicate ABA, browser fixture Owner/overview ordering. No CI/typecheck/runtime/acceptance run or result analysis. Handoff to Mira for coordinator checkpoint. No new implementation until coordinator disposition.


## Correction F-F01/F-F02/F-F03 — handed off

Stable exact head #409 `6fd12023cb5b8241b7c42cdfe35356771c4e08fc`, accepted E base unchanged. Previous HOLD findings addressed: const accumulator, OAuth-only migration fixture, legacy preservation projection with explicit zero solution_version. Exact-head diff from prior author review limited to three files; no production schema/behavior change. Reviewed all changed sources and relevant migration consumers. Full unchanged Stage F source carries prior review. [Evidence](../stages/F/IMPLEMENTATION.md). CI/typecheck/runtime/acceptance not run or analyzed. Мира owns next coordinator checkpoint; no further implementation until disposition.


## Coordinator correction 2 — F-F04

Reviewed exact head: `6fd12023cb5b8241b7c42cdfe35356771c4e08fc`. Coordinator result: **HOLD**.

F-F01/F-F02/F-F03 закрыты. Database job и все connected/regression acceptance SUCCESS.

Открыт один finding:

- **F-F04** — `tests/database/forum-admin-history.test.ts` импортирует canonical `app/admin/structure-actions.server.ts`, но `tsconfig.node.json` не включает этот файл; Typecheck CI даёт TS6307. Coordinator source-pass по всем изменённым Stage-F TS-файлам не обнаружил других uncovered import edges; транзитивные импорты этого модуля уже покрыты текущим project graph.

Исправить минимально node project membership для реально используемого canonical structure-actions module. Не менять production behavior, Stage-F semantics или unrelated TypeScript scope.

После correction выполнить полный source-level author self-check всего bounded Stage F и передать Мире один stable exact head #409. CI/acceptance не запускать и не анализировать. Stage G не начинать.

## Correction F-F04 — handed off

Stable exact head #409 `a3d87d1e52f1313048e4e3493987365a0a383132`. One explicit node composite include added; independently inspected imports in all 28 changed TS files and added canonical module, no other uncovered node edges found. All other implementation/fixture files and accepted E base unchanged. [Evidence](../stages/F/IMPLEMENTATION.md). Compilation/CI/acceptance not verified by author. Мира owns next checkpoint; Stage G blocked until PASS.


## Coordinator correction 3 — F-F05

Reviewed exact head: `a3d87d1e52f1313048e4e3493987365a0a383132`. Coordinator result: **HOLD**.

F-F01–F-F04 закрыты. Main CI `46528912208` полностью SUCCESS; generic/regression acceptance SUCCESS.

Открыт только **F-F05** — локальный Forum-control acceptance-driver race:

1. Backend webhook contract после accept возвращает 202 до execution и fixture передаёт execution в `ctx.waitUntil`.
2. `check.py` использует шесть fixed-count tight polling loops (10/12 запросов) без elapsed-time wait.
3. Forum-control run `46528917848` FAIL; диагностический rerun того же exact head также FAIL, но в другой фазе.
4. В обеих попытках post-failure DB probe показывает, что все accepted rows уже `finished` и `published`.
5. Между предыдущим runtime-green head и текущим head production/runtime код не менялся; F-F04 добавил только один `tsconfig.node.json` include.

Исправить **только acceptance driver**:
- terminal status/receipt polling сделать bounded по elapsed deadline с небольшим ожиданием между status reads;
- охватить все релевантные fixed-count polling paths, предпочтительно единым корректным helper там, где это не меняет смысл сценариев;
- timeout остаётся failure;
- status reads не redispatch-ят writes;
- terminal assertions, privacy/safe diagnostics и no-log-upload сохраняются;
- production transport/domain code не менять.

После correction выполнить полный source-level author self-check всего bounded Stage F и передать Мире один stable exact head #409. CI/acceptance не запускать и не анализировать. Stage G не начинать.

## Correction F-F05 — handed off

Stable exact head #409 `e0a022f7acd07aeefc3d632a135e530fa32b4b11`. Replaced six immediate count-only Python status loops with shared monotonic 20s deadline, 1s delay and bounded per-poll timeout. Read-only status polling; no redispatch; original terminal assertions, 330 assert lines, phase markers and reset calls preserved. Only check.py changed, accepted E unchanged. [Evidence](../stages/F/IMPLEMENTATION.md). Runtime/CI/acceptance not verified. Мира owns next checkpoint; Stage G blocked until PASS.
