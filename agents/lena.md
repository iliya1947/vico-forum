# Лена — активное назначение

**Final correction #399: FC-F01.**

Исходный HOLD exact head: `bf50d5671333fb426eb66a9732527a890c6717f8`.

Рабочий документ: [stages/FINAL-CORRECTION-FC-F01.md](../stages/FINAL-CORRECTION-FC-F01.md).

Требуемый результат:
1. устранить FC-F01 в существующем PR #399: любой допустимый post с >200 attachments должен оставаться полностью читаемым через утверждённый `read_topic` contract без потери/дублирования identities;
2. выбрать минимальное корректное решение самостоятельно, сохранив byte ceilings, privacy projection, deterministic continuation и обычные 0/1/200 cases;
3. добавить regression через фактический canonical path с >200 attachments и провести same-class blast-radius check;
4. если локального решения недостаточно и требуется существенный пересмотр публичного read contract/архитектуры — остановиться и вернуть техническую эскалацию вместо самовольного расширения scope;
5. выполнить полный author source self-check FC-F01 diff/blast radius;
6. не запускать coordinator CI/acceptance и не активировать Stage 6;
7. передать Мире один новый stable exact #399 head, source map и фактически выполненные author checks.
