# Марк

Текущее назначение — **независимый whole-feature review ChatGPT-control #399**.

Проверяемый stable exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.

## Задача

Независимо проверить весь cumulative A→I implementation #399 против актуального `main`, `TASK.md`, принятого `PLAN.md`, действующего product/user-journey scope и относящихся source-of-truth документов.

Проверка относится ко всему текущему feature scope и cross-stage интеграции, а не только к последним corrections.

## Независимость

Не принимать выводы предыдущего independent review, coordinator review, corrections или CI как доказательство корректности либо дефектности текущего head. Существенные выводы установить самостоятельно по текущему коду и действующим требованиям. Прежние findings не являются исходными предпосылками нового review.

## Границы review

- не менять implementation #399;
- не запускать CI/acceptance;
- первый finding не завершает review;
- завершить все доступные проверки всего заданного scope;
- findings классифицировать как current-task defect, посторонний дефект текущего Stage либо future work;
- future-only groundwork не считать дефектом текущей задачи;
- явно перечислить фактически непроверенные части, если они останутся.

## Результат

После полного review зафиксировать в служебном PR:
- **PASS**, если подтверждённых current-task blockers не осталось; либо
- **HOLD** и один полный aggregate package всех подтверждённых current-task findings с доказательствами и критериями закрытия.

Проверка и итог относятся только к exact head `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. При его изменении остановиться и передать состояние Мире.

Stage 6 не активировать.
