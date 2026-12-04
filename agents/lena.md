Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 7 / handed off

Implementation #399 stable exact `293c6f6075c6db0266fb5e55f6d070b514e532ce`.

FC7-01 author correction завершён и independently accepted by Mira source/blast-radius review:
- ordinary first-split page replay after Hide = `stale/projection-changed`;
- actual attachment continuation after Hide and Hide→Restore ABA = exact `denied/resource-unavailable`, no protected result, schema-valid;
- only `tests/browser/forum-control/check.py` changed; production/domain source unchanged;
- all 12 replay call sites covered by author census; coordinator found no second current-task mismatch.

Coordinator verdict: **SOURCE-CLEAN**. Лена сейчас не активна. Следующая — Мира: runtime gate on the same exact head. Stage 6 inactive.
