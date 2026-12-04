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

- R4-01 implemented; seven canonical argument operations and regressions added. Intermediate exact #399 head `2289ae4cb01d7e736fa05d09f976c8b3e3f6396d`. Regressions not executed; aggregate self-check pending.
- R4-02–R4-04 outstanding. Next: R4-02 durable task-progress observation correlation. See [author progress](../stages/FINAL-CORRECTION-8.md#author-progress--r4-01-implemented--aggregate-correction-remains-active).
- Лена remains ACTIVE; no handoff, no CI/acceptance, no coordinator gate.
