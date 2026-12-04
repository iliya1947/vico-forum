Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 7 / active assignment

Implementation #399 correction base exact `50d787685748c40a881979b7ced53b3330f1306e`.

Coordinator runtime Final correction 6:
- Main CI SUCCESS;
- primary applicable acceptance 20/21 SUCCESS;
- Forum-control failed twice (primary + delayed duplicate) в одной deterministic FC-F01 assertion point;
- FC6 `Connection: close` сохраняется: прежний transport-stall class в этих попытках не является точкой отказа.

Текущий единственный confirmed finding — **FC7-01**. Final correction 4 ошибочно поменяла ordinary `first_split_args` replay после Hide с `stale/projection-changed` на `denied/resource-unavailable`. `first_split_args` — обычный timed post cursor; actual attachment continuation хранится отдельно в `first_split_cursor` и именно он после Hide/ABA обязан оставаться denied.

Полный evidence, causal mapping, predecessor comparison и same-class result: [FINAL-CORRECTION-7](../stages/FINAL-CORRECTION-7.md).

Требуется один bounded fixture correction + полный replay-status self-check. Production/domain source, cursor contract, timeout, transport и FC6 correction не расширять без нового доказательства. CI/browser/connected acceptance не запускать.

Handoff Мире: один stable exact #399 head после author source/blast-radius + same-class self-check. Stage 6 inactive.
