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

## Next F3 — visibility and Help

First connect four Hide/Restore commands with canonical visibility reason validation, native visibility/revision CAS, exact topic/post membership and hidden target boundaries. Retain neutral visibility History, shared writer and real versions, actual post/topic target, no-op reason behavior, fresh native permission/admission and ordered causal updates (including visibility changes across earlier flags/locales; subsequent hidden ordinary writes fail closed). Cover real web-vs-connected parity, hidden topic/post and rollback. Then Help moderation/duplicate/signal/appeal commands with exact terminal effects under native locks, followed by F4 structure/Move and F5 whole Stage F author self-check/handoff to Mira. CI/acceptance not run or analyzed by Lena. No Stage G–I/Stage 6.
