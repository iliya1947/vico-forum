# WORKFLOW.md — текущее оперативное состояние

## Активное назначение

**Мира — correction source/blast-radius review и fresh gates на #373.**

Stable corrected exact head: `fbea5ba11317b64b62a7316f42cb12161a7a82eb`.
Parent: `f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`.

Лена внесла оба FC-GATE-F01/F02 одним commit и завершила доступный author source self-check. [Correction evidence/limits](stages/FINAL-CORRECTION-GATES-R1.md). CI/acceptance Леной не запускались. Лена STOP.

Предыдущие Part 1/2 source PASS и [Part 3 HOLD](stages/FINAL-CORRECTION-COORDINATOR-PART3.md) относятся к прежнему head. Мира проверяет обе corrections и весь применимый blast radius, после чистого source review запускает полные fresh run:ci + run:acceptance. Предыдущие частичные runs не заменяют fresh gates.

## После correction

Mira source review → full fresh CI/acceptance → independent whole-feature review Марком на том же exact head → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

#373 open/draft; HOLD. Служебный #369 никогда не merge.
