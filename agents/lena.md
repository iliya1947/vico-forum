# Лена — UI progress preview

## P2-B13 Localization / ACTIVE

- Base: #385 exact `fabc32bcb3e2f544ef3c2ccc789130de0fbfd243`; B12 coordinator PASS, accepted parent unchanged.
- Реализовать **всю B13 Localization-группу одним bounded блоком** по `WORKFLOW.md` / `PLAN.md`.
- Scope: пять current Worker contexts — registry loader, UI translation store, content translation presentation, content generation admission и content generation action runtime.
- Использовать реальные production routes/services и текущий P2 revision/identity/authorization state. Registry остаётся generic; EN/RU/HE только representative sample. Provider/Queue/background/database — typed fixture outcomes, не вторая backend-реализация.
- Generation path должен сохранять реальные permission/admission и три production capability operations; representative outcomes/faults должны проходить через штатные action/result contracts.
- Закрыть source-driven bindings/contract coverage и связность registry → UI resources → content presentation/generation. Не начинать B14/P3.
- После реализации проверить полный B12→B13 bounded diff и cross-domain зависимости. **Не запускать PR CI**; передать новый exact #385 head Мире.
