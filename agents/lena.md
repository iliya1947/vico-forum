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

## Next F2b — source-locale correction

Connect correct_topic_title_locale and correct_post_locale, using actual existing service/repository validation and current revision CAS, explicit any semantics and unchanged original content. Native code currently has service normalization + read/ownership + no-op admission or revision writer; extract shared transaction seam so web and connected path use the same revision mutation/History producer on one actual Client, without nested commits or duplicate SQL. Capture title/post revision ID, locale, post→topic binding, visibility/version under native topic/post locks. Return actual new revision ID (not a numeric fabricated version) and History ID, including stable current revision for no-op; update closed receipt schema/projection accordingly, allowing exact causal title/post revision updates after earlier committed own task step. Preserve original content/attachments/translations semantics, permission/AP-10 and author own path without admin History. Add real web-vs-connected parity, no-op, stale/hidden/foreign post, rollback and mixed causal cases; no runtime CI/test execution. Then F3 visibility/Help, F4 structure/Move, F5 whole Stage F author review and handoff to Mira. No G–I/Stage 6.


### F2b native transaction checkpoint

#409 exact head `44d8d17f17d49fb3b5ddec8103f40ce8c36c373a`. Native seam implemented and diff reviewed; F2b is not complete and no handoff.

- `db/forum-repository.ts`: extracted shared `writeTopicTitleRevision` / `writePostBodyRevision` from existing web methods, preserving original mutation, CAS and History SQL, original return shapes for web, and own/any distinction. Shared writer returns actual History ID internally. Native post lock now optionally checks expected topic binding.
- Added `SourceLocalePreparation` (joint topic baseline + postId, revisionId, sourceLocale, postVisibilityVersion), targeted reader under repeatable read for preparation, and `applySourceLocaleCorrection` under caller-owned transaction. Visible target locks precede actor/AP-10 and live admission callback. Exact prepared comparison under locks, no-op returns unchanged real revision ID, changed correction preserves original content and returns new revision ID + actual History ID. Caller must use existing normalizeCorrectedSourceLocale validator. No migration.
- Remaining next: expose reader in hyperdrive-forum; replace old broad preflight locale branch with exact native snapshot; connect only two locale tools through strict decoder, native permission, transactional executor, published receipt and ordered causal reducer. Receipt revisionId is separate from numeric version; post receipt targets actual post. Derive only proved earlier revision changes, including same-target multi-step and best-answer candidate/previous-answer dependencies. Review fixtures/contracts and add real web-vs-connected parity, no-op/stale/hidden/foreign, rollback and mixed causal cases before F2b completion. No transport integration was committed yet; attempted atomic multi-file assembly could not obtain a base tree SHA from connector commit metadata. Use verified sequential file updates or supported atomic alternative.
- Source review only; runtime, TypeScript and CI/acceptance not verified. No production activation.
