# Final correction 8 — R4-01–R4-04

Назначение файла — единый correction package после Final independent review 4 и coordinator verification.

Implementation PR: #399 `feature/chatgpt-forum-control`.  
Correction base exact head: **`293c6f6075c6db0266fb5e55f6d070b514e532ce`**.  
Исполнитель: **Лена**.  
Stage 6 inactive.

## Требуемый результат

Исправить **весь пакет R4-01–R4-04 одним correction cycle**. Не передавать работу после отдельного finding. После исправлений выполнить полный author source/blast-radius self-check всей затронутой ChatGPT-control поверхности и передать Мире один stable exact #399 head.

### R4-01 — canonical planning arguments

Для семи операций planning/confirmation identity сейчас расходится с нативной нормализацией исполнения:

- `correct_topic_title_locale`;
- `correct_post_locale`;
- `hide_topic`;
- `restore_topic`;
- `hide_post`;
- `restore_post`;
- `set_help_solution_moderation` для `outdatedReason`.

Готово, когда:
- inspection artifact, immutable manifest/duplicate identity и canonical execution используют один доменный смысл параметров;
- канонически эквивалентные пары для всех семи operations отклоняются как `duplicate-task-step`;
- одиночный шаг показывает владельцу то значение, которое будет реально применено;
- действительно разные значения остаются различимыми.

Не требуется поддерживать inspection artifacts от гипотетической старой deployed версии: Stage 6 ещё не активирован.

### R4-02 — durable correlation для read_task_status

После появления command rows `read_task_status` не должен терять собственный observation `requestId`.

Готово, когда для страницы task progress до/после первого шага:
- тот же request UUID + те же arguments относится к тому же observation;
- тот же UUID + другой task/cursor даёт `request-id-conflict`;
- при потере первого ответа `read_request_status` узнаёт выданный UUID и возвращает допустимое текущее состояние после fresh admission;
- status/read observation не создаёт и не повторяет domain command.

### R4-03 — один общий MCP wait budget

Заявленный bounded synchronous wait должен ограничивать **весь** один MCP call, а не только промежутки между awaits.

Готово, когда:
- общий deadline охватывает initial delivery, polling и разрешённые recovery/re-delivery waits;
- начатый до deadline внутренний await не позволяет tool-call бесконтрольно выйти за общий budget;
- при исчерпании общего budget возвращаются исходный `requestId` и последнее доказанное безопасное состояние/correlation без автоматической новой мутации;
- regressions покрывают медленную initial delivery и poll/recovery boundary, включая случай возможной durable registration.

Это repository/local acceptance requirement. Live ChatGPT Site/platform timing не входит в correction и остаётся Stage 6.

### R4-04 — Super-admin Overview coverage

`read_super_admin_overview` должен сохранять безопасные native факты неполного покрытия:

- recent History source unavailable;
- retained sample-coverage source unavailable.

Готово, когда:
- каждый отказ явно различим в model-facing projection безопасным признаком;
- каждый такой отказ делает общий result coverage/partial неполным;
- успешный пустой History/sample result отличим от unavailable;
- существующие area/source semantics, `recording` и `terminalCoverage` сохраняются.

## Preserve / не расширять

- accepted A–I domain behavior вне R4-01–R4-04;
- exact Owner/session/grant/resource/AP-10 boundaries;
- closed tool registries, untrusted-content isolation, write replay/CAS/History;
- FC5/FC6/FC7 fixes;
- no production bindings, secrets, deployed resources or live Site acceptance;
- no old pre-deploy artifact compatibility layer;
- no new generic executor/domain capabilities;
- no unrelated Monitoring/transport refactor.

## Author self-check before handoff

До передачи Мире:

1. завершить все четыре исправления;
2. проверить same-class blast radius вокруг canonical arg normalization, all pre-registration ingress branches, all shared MCP wait paths and OwnerOverview explicit coverage flags;
3. проверить, что correction не ослабила replay/unknown/stale/permission/privacy semantics и не меняет unrelated domain behavior;
4. добавить/обновить точечные regressions для каждого R4 finding;
5. не запускать и не анализировать coordinator GitHub CI/acceptance;
6. передать один stable exact #399 head и краткий author result через #400.

После handoff Мира заново проводит source/blast-radius review нового exact head; CI/acceptance разрешены только после SOURCE-CLEAN.

## Author progress — R4-01 implemented / aggregate correction remains ACTIVE

Лена, intermediate exact #399 `2289ae4cb01d7e736fa05d09f976c8b3e3f6396d`, base `293c6f6075c6db0266fb5e55f6d070b514e532ce`, 7 changed paths. **Not a handoff, no coordinator gate.** R4-02–R4-04 are outstanding.

R4-01: normalize the seven forum inspection argument families using the actual native functions: source locale (2), visibility reason (4) and Help moderation reason (1). The same helper is used by preflight before the inspection artifact/public args are constructed, on replay/revalidation, at prepare_task canonicality/duplicate checks, and in readPreparedTask before execution. The native visibility validator now delegates to an extracted shared reason function; reverse comparison confirms the rest of db/forum-service.ts is byte-identical. Native writer reuses these same normalizers; no CAS/permission/History change. Typed normalization errors are classified as conflicts with original safe codes, causes retained. Locale alias expansion must fit the existing closed inspection schema. Account/complaint/structure normalization remains unchanged. No old deployed-artifact compatibility layer.

Regressions added in stage-c-contract.test.ts (all 7: raw/canonical/different values, public and stored arguments, same raw-args revalidation, canonical single task, status page, equivalent compound duplicate-task-step) and stage-e-contract.test.ts (all 7: canonical manifest accepted; raw noncanonical args rejected even with recomputed digest). Source traced through preflight, readPreparedTask, native writer and causal receipt comparison; checked affected validation and test fixture shape. Runtime/compiler/tests not executed by author. Final cross-package self-check still pending.

Next bounded implementation part: R4-02 durable correlation for task progress. Preserve read-only existing receipt observation (no new execution) and page GitHub cost bound; check pre-registration branches, same-ID/different digest, expiry, admission, all consumers/schemas including request_status and before/after first command. Then R4-03 and R4-04, followed by aggregate self-check and single handoff to Mira. Stage 6 inactive.

