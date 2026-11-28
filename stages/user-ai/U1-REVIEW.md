Этот файл фиксирует coordinator checkpoints bounded-этапа U1 самостоятельной задачи User AI / Vico Consultant.

# User AI U1 — coordinator checkpoint

Дата: 28.11.2026.

## Основание

Implementation PR: `#403`  
Branch: `feature/user-ai-u1`  
Base: `main` `99b40480cb4d777298aafb1ffae7f28cf0c6085d`

Source review всего U1 diff выполнен против принятого `stages/user-ai/PLAN.md`. Проверены все 17 изменённых файлов U1 и критические canonical boundaries из принятого основания.

Подтверждено:

1. Scope ограничен U1: protected navigation API, session/AccountState admission, effective-permission disclosure, server-only navigation catalog, canonical localized links и детерминированная навигация.
2. LLM/provider, semantic retrieval/index, migrations, production activation и U2+ в diff не добавлены.
3. Actor берётся из текущей Better Auth session; после bounded body выполняется повторный live AccountState admission.
4. Disclosure строится из одного current effective permission snapshot; role names не являются authority; authorization unavailability закрывает protected output.
5. Exact Owner knowledge требует trusted Owner binding и owner authority source.
6. Denied/hidden/missing targets не раскрываются; topic/post contextual links rehydrate через canonical Forum reader.
7. Tests покрывают role/grant/override/deny, exact Owner, missing authorization state, current AccountState, hidden targets, locale routes и no-provider behavior.

Других подтверждённых блокирующих source findings в production/runtime части U1 не найдено.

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

- ровно 1 commit;
- ровно 1 файл — `app/consultant/consultant.test.ts`;
- 1 строка заменена;
- production-код не изменён.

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
3. `app/consultant/disclosure.server.ts` в `tsconfig.node.json` не включён.
4. Поэтому `tsc -b` корректно останавливается на TS6307. Это не инфраструктурный сбой и относится к U1.

Минимальное исправление должно восстановить корректную границу node composite project без дублирования authorization/disclosure логики и без изменения U1 product/runtime semantics. Допустимый прямой вариант — включить требуемый server module в `tsconfig.node.json`, если его transitive node dependencies остаются в допустимой node file graph; альтернативное решение допустимо только если сохраняет единый canonical `projectDisclosure` и не копирует его логику в тест.

На новом head до фиксации HOLD уже повторно завершились PASS SA04-M2, AUTH-05, SA04-L3 и Topic Watch; остальные acceptance выполнялись. Эти результаты не могут дать PASS при failed Typecheck и после correction нового exact head должны быть перезапущены.

## Correction 2

Ада исправляет **только U1-F02** и выполняет source self-check correction diff.

Обязательно проверить до handoff:

1. новый stable exact head отличается от `d6578d092a62db52606bc5099b9e5d37f82e0b92` только bounded correction U1-F02;
2. node composite project включает весь импортируемый U1 server graph без TS6307;
3. canonical `projectDisclosure` не дублируется;
4. production/runtime behavior U1 не изменяется без необходимости.

CI/acceptance Ада не запускает и не анализирует.

После нового stable exact head Business-Мира заново запускает применимые checks и повторяет coordinator checkpoint всего U1.

U2 не активировать до PASS U1.
