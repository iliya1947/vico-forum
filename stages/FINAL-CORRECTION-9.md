Этот файл фиксирует единый correction package после coordinator runtime failure Final correction 8.

# Final correction 9

## Основание

Implementation PR #399 frozen exact **`f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`**, current main **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.

Coordinator CI **`47299664012` = FAILURE**. Acceptance не запускался. Оба CI job завершились, поэтому пакет сформирован по полному доступному runtime census, а не по первому падению.

## Подтверждённые current-task findings

### FC9-01 — R4-04 typed regression не компилируется

`checks` job `144927747268` дошёл до `pnpm typecheck` и остановился на:

`app/forum-control/stage-c-contract.test.ts(169,56): TS2322`.

Новый R4-04 test case формирует union для `OwnerOverview["terminalCoverage"]`; ветка `status: "unavailable"` с `values: {}` выводится TypeScript как несовместимая с `Record<string, never>`.

Это deterministic current-task test/source defect, не инфраструктура и не Stage 6.

Готово, когда:
- R4-04 regression типизируется по фактическому `OverviewTerminalCoverage` без ослабления production type или смысла проверки;
- measured/limited и unavailable branches по-прежнему проверяют независимые coverage semantics;
- не добавляется `any`/широкий cast, скрывающий несовместимость.

### FC9-02 — R4-01 оставил stale manual persisted-manifest fixtures

`database` job `144927746664`: **127/128 test files PASS; 2125/2128 tests PASS; 3 deterministic failures** — все в `tests/database/forum-admin-history.test.ts`:

1. `matches canonical web visibility, neutral History, and exact no-op versions (post=false)`;
2. тот же test для `post=true`;
3. `shares canonical Help moderation and exact terminal signal effects with web`.

Все три падают в `request-store.server.ts` с `prepared-step-mismatch`, потому что старый manual helper напрямую сохраняет raw args в prepared manifest. Visibility cases сохраняют padded reason, Help moderation case — noncanonical outdatedReason. После R4-01 `readPreparedTask` правильно требует persisted canonical args и отвергает эти synthetic artifacts.

Production diagnosis: current inspection/preflight path уже canonicalizes эти семь families до persisted manifest; CI не доказал production-domain regression. Исправлять production canonicality gate или добавлять compatibility для старых synthetic artifacts **не нужно**.

Готово, когда:
- manual fixture builders, которые создают текущий persisted prepared-manifest shape для R4-01 families, используют тот же canonical contract, что production;
- тесты сохраняют исходный смысл web/native parity, no-op/version/History и raw-input normalization, а не обходят новый invariant;
- выполнен same-class census всех прямых manual prepared-manifest builders/consumers, затронутых R4-01; исправляются только подтверждённые current-task mismatches;
- unrelated canonical builders не меняются «на будущее» без текущего дефекта.

## Preserve

- R4-01 production canonical normalization и rejection noncanonical persisted manifests;
- R4-02 durable task-progress correlation;
- R4-03 common MCP wait budget;
- R4-04 model-facing coverage flags;
- FC5–FC7 fixes;
- Owner/session/grant/resource/AP-10, replay/stale/unknown/privacy, closed registries/schemas, canonical writers/History;
- никаких production bindings/secrets/deploy/Stage-6 действий;
- никаких unrelated refactors.

## Author self-check перед handoff

Лена должна завершить **оба** finding одним пакетом и до handoff:

1. сделать same-class source census по R4-01 direct artifact builders и R4-04 typed consumers;
2. исправить все подтверждённые current-task mismatches этого класса, если найдутся;
3. проверить typecheck-relevant source и затронутые database regressions локально доступным способом;
4. не запускать и не анализировать coordinator GitHub CI/acceptance;
5. передать один stable exact #399 head и aggregate author result в #400.

Coordinator после handoff заново проводит source/blast-radius review нового exact head. Только SOURCE-CLEAN разрешает новый `run:ci`; acceptance — только после CI SUCCESS.

Stage 6 inactive.
