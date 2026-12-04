Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 8 / ACTIVE

Implementation PR #399 correction base: **`293c6f6075c6db0266fb5e55f6d070b514e532ce`**.

Прямое текущее назначение: исправить **единым пакетом R4-01–R4-04** после Final independent review 4 и coordinator verification Миры.

Полное задание: [FINAL-CORRECTION-8](../stages/FINAL-CORRECTION-8.md).  
Основание/верификация: [FINAL-INDEPENDENT-REVIEW-4-VERIFY](../stages/FINAL-INDEPENDENT-REVIEW-4-VERIFY.md).

Обязательный результат: все четыре defects исправлены, same-class blast radius проверен, точечные regressions добавлены, один stable exact #399 head передан Мире. Не останавливаться после отдельного finding и не передавать частичный correction. GitHub CI/acceptance не запускать/не анализировать. Stage 6 inactive.

## Preserve

- accepted A–I behavior вне R4 package;
- Owner/session/grant/AP-10/replay/stale/unknown/privacy boundaries;
- FC5/FC6/FC7;
- no future old-artifact compatibility, live Site/production work, generic executor or unrelated refactor.

## Intermediate author progress

- R4-01–R4-04 implemented; exact intermediate #399 head `b5a2bd7daba8ffb48a190af8ec53912f28186a47`. Regressions added, not executed.
- Next: full aggregate author source/blast-radius self-check per [FINAL-CORRECTION-8](../stages/FINAL-CORRECTION-8.md), covering every changed path, same-class paths, regression fixtures, schemas, source-of-truth and preserved boundaries. Correct any confirmed defect before handoff.
- Лена remains ACTIVE; no handoff, no CI/acceptance, no coordinator gate. Stage 6 inactive.
