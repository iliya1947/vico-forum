# Лена — UI progress preview

## Current assignment — P2-B12 Complaints

- Parent: #385 accepted B11 exact `cb234c9c16a0df9d27d996329ce643b8bdc73fa0`.
- B11 coordinator PASS: CI `46510432262` checks/database SUCCESS, 285/285 test files, 3615/3615 tests.
- Реализовать **весь Complaints lifecycle одним крупным B12**: `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext`.
- Current contract inventory: **22 methods total** (1 + 8 + 6 + 7). Inventory/bindings должны явно ловить drift.
- Связать реальные production flows submission → queue/triage/history → review/evidence/decision/result → appeal/review/resolve/result на одной controller-local state, переиспользуя accepted Forum evidence/attachments, Authorization, Measures и History boundaries.
- Сохранять настоящие route/service auth, permissions, participant/reviewer identity, validation, pagination, idempotency/version/error/private-cache semantics. Никакого generic success/Proxy, SQL/R2/provider emulation или baseline mutation.
- Representative regressions должны идти через реальные production loaders/actions/resources; reset/new controller восстанавливает baseline.
- Не начинать B13/P3. При настоящем PLAN blocker — STOP и handoff Мире/Лёве.
- Source self-check only; **CI не запускать**. По завершении записать exact #385 head и handoff Мире.

Подробная граница и readiness — `WORKFLOW.md`.
