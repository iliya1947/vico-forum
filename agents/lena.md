# Лена — UI progress preview

## Current assignment — P2-B11 Administration / Structure / Measures

- Parent: #385 accepted B10 exact `103304000196880be6fefb4c73219e171c3fbbba`.
- B10 coordinator PASS: CI `46496300846` checks/database SUCCESS, 284/284 test files, 3609/3609 tests; Typecheck, Chromium P0/P1, production/UI-preview builds, PG17/Worker/Better Auth smokes green.
- Реализовать **весь B11 одним крупным связным блоком**: `adminForumContext`, `adminUsersContext`, `adminHistoryContext`, `forumStructureReaderContext`, `forumStructureWriterContext`, `topicMoveWriterContext`, `hiddenQueueContext`, `userMeasureContext`.
- Использовать accepted Auth/Authorization/Settings/Forum controller state. Реальные production routes/helpers сохраняют auth/RBAC/Owner/AP-10, validation/origin/version/error semantics; preview даёт typed local state/results, без generic success/Proxy, SQL copy или baseline mutation.
- Structure/move/hidden/Admin/Measures read-after-write должны быть согласованы с B10 Forum state и reset-isolated. Admin History не должен выдавать preview за production durable/transactional audit.
- Выполнить source-driven method/context inventory и representative реальные production loader/action regressions для всего B11; проверить Guest/active/inactive, Owner/manager/ordinary, forged/stale/cross-account/version/conflict boundaries.
- Не начинать Complaints/B12, Localization/B13, Owner/B14, B15 или P3. При реальном PLAN blocker — STOP и handoff Мире/Лёве, не дробить B11 автоматически.
- Source self-check only; **CI не запускать**. По завершении записать exact #385 head и handoff Мире.

Подробная текущая граница и acceptance — `WORKFLOW.md`.
