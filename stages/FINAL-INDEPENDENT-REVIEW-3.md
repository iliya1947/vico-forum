# Final independent whole-feature review 3 — Марк

Назначение файла — независимая финальная проверка всего собранного ChatGPT-control A–I перед merge gate.

## Назначение

Проверить с нуля весь итоговый implementation PR **#399** на exact head `8300941444c1ba9599a381cc0cea77447c4340a9` против актуальных требований задачи и текущего проекта.

Это не fix-verification и не повтор предыдущего отчёта. Предыдущие findings и coordinator выводы не принимаются за факт и не задают направление проверки.

Текущий `main` для сверки: `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`.

## Источники

Обязательный вход:
1. актуальный `main/AGENTS.md`;
2. локальный `RULES.md`;
3. `TASK.md`;
4. `WORKFLOW.md`;
5. `agents/mark.md`;
6. `PLAN.md`;
7. `research/product-scope-v1.md` и `research/user-journey-v1.md`;
8. актуальный diff/код #399 и относящиеся source-of-truth документы из main по мере необходимости.

Историю corrections читать только если она реально нужна для проверки основания конкретного вывода; не использовать её как список ожидаемых проблем.

## Scope review

Проверить весь cumulative результат A–I как одну feature:

- закрытый model-callable tool registry и отсутствие generic escape hatch;
- exact Owner/session/grant/scope/AccountState/current-permission admission;
- read/inspection/preparation projections, pagination, retention и protected-data boundaries;
- immutable task/target/step identity, explainable full task, single/compound/bulk semantics;
- canonical write reuse, native permission/AP-10/CAS/History parity;
- causal ordering, independent bulk targets, replay/idempotency and duplicate delivery;
- honest `pending/committed/not-committed/denied/conflict/stale/unavailable/outcome-unknown/skipped` semantics;
- request/task/command correlation and status-only reconciliation without hidden redispatch;
- private GitHub transport, webhook/Actions trust boundaries, recovery and payload minimization;
- bounded Worker/GitHub/DB behavior required by the accepted $0 repository/local-CI scope;
- Forum/Help/structure/Move, Authorization/Settings/Account and Complaints families;
- no accidental Stage-6 activation, production secrets/config or unsupported capability expansion;
- relevant interaction with current `main` contracts.

Проверка не заканчивается на первом finding. Завершить весь доступный scope и только затем дать один aggregate verdict.

## Классификация findings

Каждый возможный finding сначала установить по фактам и классифицировать:
- defect текущей ChatGPT-control задачи;
- внешний/посторонний defect, не блокирующий текущую задачу;
- future/Stage-6-only вопрос.

Future groundwork сам по себе не является дефектом текущего head.

Если finding требует изменения принятого технического плана, зафиксировать это отдельно; implementation во время review не менять.

## Результат

### PASS

PASS допустим только если на этом exact head после полного независимого review не осталось подтверждённых current-task defects, блокирующих merge gate. Отдельно перечислить фактически непроверяемые Stage-6/external свойства как непроверенные, не смешивая их с repository/local correctness.

### HOLD

При HOLD:
- перечислить **все** подтверждённые current-task defects, найденные за полный pass;
- для каждого дать минимальное доказательство причинной цепочки и критерий закрытия;
- отдельно перечислить недоступные части review;
- не исправлять реализацию и не запускать CI/acceptance.

## Handoff

Записать итог прямо в этот файл и обновить `agents/mark.md`. В #400 оставить короткий сигнал Мире с verdict и ссылкой на отчёт.

Implementation head не менять. CI/acceptance не запускать. Stage 6 не активировать.
