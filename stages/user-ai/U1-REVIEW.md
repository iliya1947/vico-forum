Этот файл фиксирует coordinator checkpoints bounded-этапа U1 самостоятельной задачи User AI / Vico Consultant.

# User AI U1 — coordinator checkpoint

Дата: 28–29.11.2026.

## Основание

Implementation PR: `#403`  
Branch: `feature/user-ai-u1`  
Base: `main` `99b40480cb4d777298aafb1ffae7f28cf0c6085d`

Source review исходного U1 diff выполнен против принятого `stages/user-ai/PLAN.md`. Проверены все 17 исходно изменённых файлов U1 и критические canonical boundaries из принятого основания. Последующие corrections проверяются отдельными bounded diff.

Подтверждено:

1. Scope ограничен U1: protected navigation API, session/AccountState admission, effective-permission disclosure, server-only navigation catalog, canonical localized links и детерминированная навигация.
2. LLM/provider, semantic retrieval/index, migrations, production activation и U2+ в diff не добавлены.
3. Actor берётся из текущей Better Auth session; после bounded body выполняется повторный live AccountState admission.
4. Disclosure строится из одного current effective permission snapshot; role names не являются authority; authorization unavailability закрывает protected output.
5. Exact Owner knowledge требует trusted Owner binding и owner authority source.
6. Denied/hidden/missing targets не раскрываются; topic/post contextual links rehydrate через canonical Forum reader.
7. Tests покрывают role/grant/override/deny, exact Owner, missing authorization state, current AccountState, hidden targets, locale routes и no-provider behavior.

Подтверждённых блокирующих source findings в production/runtime части U1 не найдено.

## Checkpoint 1 — head f17bd79

Exact head: `f17bd79edb3c2b35aee47ac5669513dbd404bfda`

Итог: **HOLD**.

### U1-F01 — lint failure в новом U1 test

Основной CI run `46175857633` дошёл до `pnpm lint` и завершил job `checks` с failure.

Подтверждённая причина:

- `app/consultant/consultant.test.ts:291:58`;
- ESLint rule `no-regex-spaces`;
- сообщение: `Spaces are hard to count. Use {4}`;
- regex содержал четыре буквальных пробела перед `route\(`.

Finding относится к U1 diff и блокировал coordinator PASS.

Позднее все path-triggered connected acceptance этого head завершились **PASS**, включая AP-10, SA01, SA03, SA04-J12/L3/M2/N/S/K5, SA05, SA06, SA07, SA08, AUTH-02b, AUTH-05, Topic Watch, Topic Bookmarks, Own topic title и Personal Mute/Block. Database job основного CI также завершился **PASS**, включая PostgreSQL tests и Worker smokes. Единственный failure этого head — checks job на U1-F01.

## Correction 1

Ада заменила четыре буквальных пробела на эквивалентный quantifier ` {4}`.

Correction diff `f17bd79...d6578d0` подтверждён координатором:

1. ровно 1 commit;
2. ровно 1 файл — `app/consultant/consultant.test.ts`;
3. 1 строка заменена;
4. production-код не изменён.

Новый stable exact head: `d6578d092a62db52606bc5099b9e5d37f82e0b92`.

## Checkpoint 2 — head d6578d0

Business-Мира повторно запустила `run:ci` и `run:acceptance` на exact head `d6578d092a62db52606bc5099b9e5d37f82e0b92`.

Итог: **HOLD**.

U1-F01 закрыт фактически: `Lint` в CI run `46178325584` — **PASS**.

### U1-F02 — TypeScript project-boundary failure

В том же CI run `46178325584` следующий шаг `Typecheck` завершился **FAIL**:

`tests/database/owner-authorization.test.ts(9,35): error TS6307: File '.../app/consultant/disclosure.server.ts' is not listed within the file list of project '.../tsconfig.node.json'. Projects must list all files or use an 'include' pattern.`

Причина подтверждена по source:

1. U1 добавил import `projectDisclosure` из `app/consultant/disclosure.server.ts` в `tests/database/owner-authorization.test.ts`.
2. `tests/database/**/*.ts` входят в composite project `tsconfig.node.json`.
3. `app/consultant/disclosure.server.ts` в `tsconfig.node.json` не был включён.
4. Поэтому `tsc -b` корректно остановился на TS6307. Это не инфраструктурный сбой и относится к U1.

Все connected acceptance head `d6578d0` впоследствии завершились **PASS**. Единственный подтверждённый blocker этого head — U1-F02 в checks job.

## Correction 2

Ада добавила `app/consultant/disclosure.server.ts` в file graph `tsconfig.node.json`.

Correction diff `d6578d0...52749be` подтверждён координатором:

1. ровно 1 commit;
2. ровно 1 файл — `tsconfig.node.json`;
3. добавлена ровно 1 include-строка;
4. production/runtime и test logic не изменены;
5. transitive imports `app/authorization/catalog.ts` и `db/authorization-repository.ts` уже входят в node project graph.

Новый stable exact head: `52749be1ebd137358093a3b4b3e01645f33e7030`.

## Checkpoint 3 — head 52749be

Business-Мира заново запустила `run:ci` и `run:acceptance` на exact head `52749be1ebd137358093a3b4b3e01645f33e7030`.

Итог: **HOLD**.

U1-F02 закрыт фактически:

1. `Lint` в CI run `46205410492` — **PASS**.
2. `Typecheck` в том же run — **PASS**.

### U1-F03 — route-shape unit fixture не включает новый Consultant route

Следующий шаг `Test` в CI run `46205410492` завершился **FAIL**.

Полный Vitest результат:

- test files: 1 failed, 252 passed;
- tests: 1 failed, 3369 passed;
- единственный failure: `app/routes/not-found.test.ts > localized route shape > uses Home only as the locale index and wires a separate catch-all`.

Подтверждённая причина по CI log и source:

1. U1 корректно добавил в `app/routes.ts` локализованный route:
   `route("consultant", "routes/consultant.ts")`.
2. `app/routes/not-found.test.ts` намеренно сравнивает весь ordered `:locale` children array строгим `toEqual`.
3. Fixture содержит `search`, затем сразу `popular`, и не содержит нового `consultant`.
4. CI diff показывает единственный неожиданный route object:
   `{ path: "consultant", file: "routes/consultant.ts" }`.
5. В `app/routes.ts` нет второго Consultant alias/route; дополнительного expected entry не требуется.
6. Catch-all `{ path: "*", file: "routes/not-found.ts" }` остаётся последним и его invariant менять нельзя.

Это U1 test-maintenance defect, а не runtime/infra failure.

На exact head `52749be1...` все запущенные connected acceptance завершились **PASS**: AP-10, SA01, SA03, SA04-J12/L3/M2/N/S/K5, SA05, SA06, SA07, SA08, AUTH-02b, AUTH-05, Topic Watch, Topic Bookmarks, Own topic title и Personal Mute/Block. Database job CI также завершился **PASS**, включая PostgreSQL tests, schema/privilege checks, Worker build, split-Hyperdrive, Complaints HTTP, AccountState late-deactivation и Owner resource smokes. Единственный подтверждённый failure exact head — `Test` / U1-F03.

## Correction 3

Ада исправляет **только U1-F03** и выполняет source self-check correction diff.

Требуемое bounded исправление:

1. в `app/routes/not-found.test.ts` добавить exact expected object `{ path: "consultant", file: "routes/consultant.ts" }` в том же порядке, что и `app/routes.ts`, между `search` и `popular`;
2. сохранить строгий `toEqual` всего route array — не заменять его частичной проверкой;
3. сохранить отдельный catch-all и его позицию последним;
4. не менять `app/routes.ts`, Consultant runtime или production semantics;
5. проверить correction diff и соответствие ordered route fixture актуальному `routes.ts`.

CI/acceptance Ада не запускает и не анализирует.

После нового stable exact head Business-Мира заново запускает применимые checks и повторяет coordinator checkpoint всего U1.

U2 не активировать до PASS U1.


## Correction 3 — результат

Ада добавила ровно один expected route Consultant в `app/routes/not-found.test.ts`.

Correction diff `52749be...fb1495a` подтверждён координатором:

1. ровно 1 commit;
2. ровно 1 файл — `app/routes/not-found.test.ts`;
3. добавлена ровно 1 строка;
4. strict `toEqual`, порядок routes и последний catch-all сохранены;
5. production/runtime код не изменён.

Новый stable exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.

## Checkpoint 4 — head fb1495a

Business-Мира заново запустила `run:ci` и `run:acceptance` на exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.

Итог: **PASS**.

### CI

CI run `46214454363` завершился **success** целиком.

Job `checks` — PASS:

1. Protect accepted migration history.
2. Lint.
3. Typecheck.
4. Test — все 3370 tests проходят; U1-F03 закрыт.
5. Build.
6. Build UI preview.
7. Validate migration metadata.
8. Verify Drizzle schema parity.

Job `database` — PASS:

1. clean PostgreSQL 17 migrations and constraints;
2. production schema manifest parity;
3. runtime privilege probes;
4. split-authority web relation provisioning;
5. credential diagnostics/recovery/bootstrap compensation checks;
6. Worker build;
7. split-Hyperdrive Worker smoke;
8. Better Auth Complaints local HTTP smoke;
9. AccountState late-deactivation smoke;
10. protected Owner resource/alias smoke.

### Connected acceptance

Все запущенные exact-head connected acceptance завершились **PASS**; failing и active runs отсутствуют. В том числе: AP-10, SA01, SA03, SA04-J12/L3/M2/N/S/K5, SA05, SA06, SA07, SA08, AUTH-02b, AUTH-05, Topic Watch, Topic Bookmarks, Own topic title и Personal Mute/Block.

### Закрытие findings

1. U1-F01 — закрыт на final head: Lint PASS.
2. U1-F02 — закрыт на final head: Typecheck PASS.
3. U1-F03 — закрыт на final head: Test PASS.
4. Новых подтверждённых source/runtime blockers на полном U1 checkpoint не найдено.

## Решение U1

**U1 coordinator checkpoint: PASS** на exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.

U1 принят как нижняя ступень stacked chain и не merge в `main` отдельно. Следующая ступень U2 разрешена только поверх этого accepted head.

U2 активирован в draft PR `#406`, branch `feature/user-ai-u2`, base `feature/user-ai-u1` at `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`. Initial setup head: `ef834af6e7fb488410fcc3e405ffa757d65ed131`. U3 остаётся заблокирован до coordinator PASS U2.
