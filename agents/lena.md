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

## Next F2 — solved/best-answer and source-locale correction

Read native domain writer and web admission paths in `db/forum-repository.ts`, `db/forum-service.ts`, `app/forum/actions.server.ts`; preserve explicit admin/any scope, native revision IDs, History, AP-10, Help pending-signal terminal effects, and notification semantics. Use existing transaction seams (shared writer, same pg client, exact live admission under native locks), not a second backend. Generalize the current closed flag registry and causal baseline only as necessary for these operations; do not guess a prior version or rebase from current state. Check Help-specific shared locks/affected signals before changing solved/best-answer; if they are inseparable from Help group, handle the necessary coupled writer work together. Keep remaining F3 visibility/Help operations, F4 structure/Move and final F5 whole-stage review/acceptance scoped and coherent. No G–I or Stage 6. CI remains Mira's responsibility.
