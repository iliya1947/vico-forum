# Лена — UI progress preview

## P2-B14 Owner / ACTIVE

- Base: #385 exact `203c1083e03d93183775dff763d11d016e3d39f5`; B13 coordinator PASS.
- Реализовать **всю B14 Owner-группу одним bounded блоком** по `WORKFLOW.md` / `PLAN.md`.
- Current main inventory: **10 Owner contexts / 16 methods**. Точный breakdown и readiness — в `WORKFLOW.md`.
- Использовать реальные Super-admin/profile routes, exact-Owner guards и current P2 facts. Monitoring — deterministic truthful fixtures; не активировать external provider/Queue/R2/cleanup/credentials и не создавать второй monitoring/mutation backend.
- `Infrastructure` остаётся честным Stage-6 placeholder. Existing Admin/Settings/Attention destinations остаются canonical.
- Canonical profile Owner section + account deactivation должны иметь связный preview flow с минимальным transient lifecycle state, без симуляции production transaction/audit/session-revocation parity.
- Проверить guest/non-Owner/inactive/Owner boundaries, current/history/source coverage, reset и cross-domain consequences.
- После реализации проверить полный B13→B14 bounded diff. **Не запускать PR CI**; передать новый exact #385 head Мире.
- B15/P3 не начинать.

### Resume — partial implementation, not a gate

- #385 current implementation head `5ac63eaa2c2a917bd1957028d87cd97f5ae34929`: System/SA02/native/files registered (4/10 contexts, 9/16 methods); two commits after accepted B13. No CI launched, no coordinator handoff. Source/build readiness not established.
- Continue the same B14: Data, Localization, Integrations, Overview, canonical profile reader/history and lifecycle (6 contexts / 7 methods). Share current P2 facts; no second domain backend. Extend history with actual P2 admin/native/security facts and correct scope, cursor, coverage; reconcile SA02 account/session counts with lifecycle and attachment security facts. Check file draft-context counts and task status provenance rather than claiming unmodeled production facts.
- Complete real-route tests including guards, all sources/current/history, lifecycle cross-domain/reset; inspect full exact B13→B14 diff. No CI, no B15/P3 until handoff and coordinator gate.
