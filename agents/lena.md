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

## Next F3b — Help

Connect set_help_solution_moderation, confirm_help_duplicate, remove_help_duplicate, resolve_help_signal, resolve_help_duplicate_appeal with shared native writers and actual terminal effects. Inspect canonical locks, actor/permission/AP-10, visible dependencies, exact signal/appeal/duplicate/revision baselines, high-impact preflight, original History and notifications. Preserve accepted F1–F3a causal and partial-result semantics, no broader implicit terminal effects. Use real web-vs-connected parity, stale/conflict/rollback, relevant causal combinations; no CI/runtime acceptance execution or analysis. Then F4 structure/Move and F5 whole Stage F source-level author review/handoff Mira. No G–I/Stage 6.
