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
