# WORKFLOW.md — текущее оперативное состояние

## FC-GATE-F03: correction candidate / verification HOLD

Implementation #373 exact `15b21a8c808cfadea842b994e43baddf332e6e42`, parent `fbea5ba11317b64b62a7316f42cb12161a7a82eb`.

Лена внесла узкое типовое исправление обоих delegate paths; [source evidence и blocker](stages/FINAL-CORRECTION-GATES-R3.md). Runtime unchanged. Обязательные local typecheck и changed-boundary tests не выполнены: доступный container не имеет pnpm/checkout/dependencies, npm registry DNS недоступен. CI/acceptance не запускались. FC-GATE-F03 не объявлен закрытым.

**Мира — разрешить verification blocker**: организовать обязательную локальную проверку нового exact head в подходящем разрешённом окружении/у назначенного агента либо согласовать ограничение с владельцем. Лена STOP. Не подменять обязательную самопроверку прежним acceptance PASS.

После завершённой author verification: Mira source/blast-radius recheck → full fresh CI/acceptance → independent whole-feature review Марком → owner merge → P6 → documentation closeout.

#373 open/draft; HOLD. Служебный #369 никогда не merge.
