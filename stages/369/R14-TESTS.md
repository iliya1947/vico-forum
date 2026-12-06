Этот файл задаёт свежий аудит исходников тестов, fixtures и assertions R14.

## R14 — Полный аудит актуальности тестов и fixtures

Проверить вручную:
- все новые/изменённые #373 tests;
- все существующие tests, затронутые изменёнными shared production seams;
- route/action/control inventory tests;
- browser harness assertions;
- workflow guard tests.

Искать:
- assertion на уже истинное состояние;
- ожидание `idle`, не доказывающее действие;
- старый DOM/result;
- fixture, который делает тест тривиально зелёным;
- internal shortcut вместо visible product control;
- тест, проверяющий implementation detail вместо requirement;
- skipped/условно неисполняемый путь;
- obsolete requirement.

Для каждого regression test по найденному defect установить, что faulty behavior не удовлетворяет новому доказательству.


Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Не исполнять тесты/CI/приложение. Прочитать каждый новый/изменённый test и relevant unchanged dependents из exact diff ancestry, отдельно harness/fixtures/workflow checks. Source evidence gaps записать с конкретным assertion, какой неправильный результат возможен и чем он будет отличаться от PASS. Old PASS and existence of file not evidence. Block open.
