# Лена — final correction 3 / active assignment

Назначение — исправить единым correction cycle два остаточных дефекта final ChatGPT-control review: **R2-05-F01 + R2-06-F01**.

- Implementation PR: #399.
- Base exact head: `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`.
- Полный scope и критерии готовности: [FINAL-CORRECTION-3.md](../stages/FINAL-CORRECTION-3.md).
- Предыдущий coordinator review уже завершён полностью; не требуется повторно исследовать R2-01…R2-06 как открытый пакет, но необходимо проверить blast radius своих изменений и отсутствие их регрессии.
- Исправить оба findings до handoff; не передавать частичный результат после первого.
- Если self-check найдёт дополнительный current-task defect в затронутом классе, включить его в тот же cycle.
- CI/acceptance не запускать.

Handoff: один stable exact #399 head, краткий author result и полный source/blast-radius self-check. После этого следующая — Мира.
