# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Мира — повторная проверка всего Part 1 correction scope на final implementation #373.**

Corrected stable exact head: **`8fa09e20fdc9224b5dc49cd27f5d7a8abff28994`**. Parent: `1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`.

Лена внесла единый FC-R1-F01/F02 correction package и завершила доступный source self-check; [изменения, регрессии и ограничения](stages/FINAL-CORRECTION-R1.md). GitHub CI/acceptance не запускались. Лена STOP.

Мира заново проверяет все 11 Part 1 items и blast radius, включая исправленные middleware semantics и root Layout anti-drift. Предыдущий [Part 1 report](stages/FINAL-CORRECTION-COORDINATOR-PART1.md) относится к старому head. Только при чистом source review переходить к Part 2 whole-feature blast radius; затем Part 3 fresh exact-head CI/acceptance.

## Оставшийся маршрут

Mira Part 1 recheck → Part 2 whole-feature blast radius → Part 3 fresh CI/acceptance → independent whole-feature review Марком → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

#373 open/draft; HOLD до завершения gates. Служебный #369 никогда не merge.
