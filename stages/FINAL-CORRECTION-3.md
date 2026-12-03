# Final correction 3 — aggregate package R2-05-F01 + R2-06-F01

Назначение файла — единый bounded correction package для двух остаточных дефектов, подтверждённых полным coordinator review #399 после correction R2-01…R2-06.

## База

- Implementation PR: #399.
- Stable HOLD exact head: `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`.
- Coordinator whole-feature/source review этого head завершён тремя проходами и cross-stage census.
- R2-01, R2-02, R2-03, R2-04 и исходный R2-06 source-closed.
- Открыты только два подтверждённых current-task defect: R2-05-F01 и R2-06-F01.
- Stage 6, production/external configuration и несвязанный product scope не затрагивать.

## Требуемый результат

Один новый stable exact head #399 закрывает оба дефекта ниже без ослабления действующих Owner/grant/session/permission, privacy, replay, immutable-task и retention границ.

### R2-05-F01 — retained negative write result не идентифицирует фактическую цель

**Дефект.** После утраты private preparation artifact или разрешённого rebind `read_task_status` может вернуть завершённый negative step и пригодный `requestId`, но последующий `read_request_status` для `stale/denied/conflict/not-committed/unavailable` возвращает только correlation/status и не позволяет установить canonical target. Два одинаковых неуспешных действия над разными объектами остаются неоднозначными по одному retained `taskId`.

**Готово, когда:**
- для каждого retained завершённого write step, включая допустимые terminal negative outcomes, по `taskId` можно однозначно установить разрешённую минимальную фактическую цель непосредственно либо через выдаваемый `requestId`;
- две одинаковые операции над разными объектами остаются различимы и при negative outcome;
- старые private args/preconditions/preparation snapshot не раскрываются;
- fresh permission/retention/rebind admission и отсутствие повторного исполнения сохраняются.

### R2-06-F01 — потеря первого non-write transport response теряет известный requestId

**Дефект.** Connected MCP path генерирует request UUID до первого вызова Vico. Если первый transport response теряется после возможной durable registration, для write tools correlation сохраняется, а для read/inspection/preparation исключение пробрасывается наружу и превращается в generic MCP error без UUID. Возможную зарегистрированную non-write операцию нельзя штатно сверить через `read_request_status`.

**Готово, когда:**
- потеря первого response после возможной регистрации non-write запроса возвращает безопасную структурированную correlation с тем же локально известным requestId и честным non-success состоянием;
- caller может использовать этот ID в `read_request_status` для сверки уже существующей записи без создания нового запроса;
- решение не утверждает регистрацию или успех там, где факт регистрации неизвестен, и не раскрывает protected payload;
- проверка покрывает canonical read, inspection и preparation path; повторная отправка как способ восстановления не требуется и не должна скрывать outcome uncertainty.

## Author self-check

Перед handoff проверить весь изменённый scope и непосредственный blast radius двух контрактов:

1. retained write receipts/status/rebind/expiry/permission paths;
2. task-status schema и correlation consumers;
3. connected MCP initial-request/poll/status recovery для read, inspection, preparation и write;
4. отсутствие утечки private preparation data и отсутствие скрытого redispatch;
5. отсутствие регрессии уже закрытых R2-01…R2-06.

Не останавливать self-check на первом найденном дефекте. Если обнаружится ещё одна проблема текущего scope, включить её в тот же correction cycle до handoff.

## Handoff

Лена возвращает один stable exact #399 head после полного исправления обоих defects и author source/blast-radius self-check. Кратко зафиксировать изменённые файлы, доказательство закрытия обоих случаев и непроверенные runtime части.

CI/acceptance не запускать. После handoff Мира выполняет повторный source/blast-radius review; только SOURCE-CLEAN разрешает coordinator CI/acceptance. Stage 6 не активировать.
