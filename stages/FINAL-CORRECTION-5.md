# Final correction 5 — runtime-gate aggregate

Назначение файла — единый correction package после завершённого coordinator runtime gate Final correction 4.

Implementation PR: #399.
Failed exact head: `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.
Current main при формировании пакета: `9cbe6e29471d9ad0239b8996380a484339201bc0`.
Main drift после запуска runtime касается только `AGENT_LOGIC_ERRORS.md`; implementation/source contracts не изменились.
Основание: [Final correction 4 coordinator review](FINAL-CORRECTION-4-REVIEW.md).

## Runtime evidence

На exact head выполнен весь запущенный coordinator runtime set:

- 21 применимый connected/browser acceptance workflow: **20 SUCCESS, 1 FAILURE**.
- Единственный acceptance failure: `Forum control local OAuth Chromium acceptance`, run `47220319115`, job `144660533130`.
- Main CI run `47220311503`: database job `144660505563` — **SUCCESS**; checks job `144660505991` — **FAILURE** на `pnpm lint`.
- Из-за lint failure последующие checks-job шаги Typecheck/Test/Build/UI-preview/db:check/schema parity не исполнялись.
- 22 sibling runs от противоположной одноразовой label-команды завершились `SKIPPED` по workflow guards; два `Manual PR test controls` — SUCCESS. Это ожидаемая механика label-trigger, не отдельный defect.
- Stage 6 не активировался.

Runtime gate: **HOLD**.

## Scope correction cycle

Исправить одним циклом **2 подтверждённых current-task defects**.

### FC5-01 — correction fixture breaks project lint

В `tests/browser/forum-control/worker-entry.ts` новый Final correction 4 transport branch ловит `catch (error)`, а затем при отсутствующей write task identity выбрасывает новый symptom `Error` без сохранения исходной причины. Действующий ESLint rule `preserve-caught-error` детерминированно валит Main CI:

`tests/browser/forum-control/worker-entry.ts:225:71 — There is no cause attached to the symptom error being thrown`.

**Готово, когда:** correction fixture соответствует действующим lint/error-causality правилам без отключения/обхода правила. Поведение R3-04 не меняется: proven pre-registration budget refusal остаётся установленным отказом, possible-registration response loss остаётся unknown с исходной correlation, автоматического retry/new ID нет.

### FC5-02 — category-outage fault injection violates pg Pool query protocol and hangs acceptance

Final correction 4 добавил `Client.prototype.query` fault injection для `forum_categories`. При category outage override возвращает rejected Promise напрямую. Canonical `read_category` идёт через `createHyperdriveAdminForum` → `pg.Pool.query`. Пиннутый runtime — `pg@8.23.0` / `pg-pool@3.14.0`; `Pool.query` вызывает `client.query(..., callback)` и освобождает pooled client/settles outer promise из этого callback. Fixture override callback не вызывает, поэтому искусственный outage оставляет `Pool.query` незавершённым.

Наблюдаемая цепочка совпадает:
- browser acceptance проходит до `FORUM_CONTROL_BROWSER closed-read-preflight-immutable-task`;
- первый R3 category-outage replay начинает verified-receipt path;
- затем нет ни `r3-native-revalidation-outage-and-recovery`, ни нового durable request outcome;
- через ~30 s Playwright/harness завершается generic timeout failure;
- DB diagnostic остаётся `registered=6 accepted=6 started=6 finished=6 published=6 read_ok=6`.

Это defect тестового fault-injection seam, а не установленный production/domain failure.

**Готово, когда:** искусственный native category-source outage соблюдает фактический query contract используемого `pg` пути и не зависает на pooled reader. Ordinary same-ID request/status revalidation должен фактически доказать:
- category source unavailable → `unavailable / canonical-reader-unavailable`, protected payload withheld;
- recovery → исходный immutable published result;
- inspection / `prepare_task` / undispatched `read_task_status` проходят тот же typed revalidation class;
- retained-payload outage остаётся `unavailable / retained-projection-unavailable`;
- весь browser flow проходит дальше marker `r3-native-revalidation-outage-and-recovery`, а не только первый outage case.

Не ослаблять timeout, не skip-ать R3 regression и не заменять outage проверкой, которая не проходит через фактический ordinary tools/request/status route. Production/domain code не расширять без отдельного доказанного production defect.

## Required same-class self-check

Перед handoff проверить одним проходом:
- все новые Final correction 4 fault-injection seams в `tests/browser/forum-control/worker-entry.ts`, включая callback/promise call shapes тех dependency methods, которые они подменяют;
- error rethrows внутри новых caught-error branches на соответствие действующим project lint/error-causality rules;
- R3-04 budget/refusal/response-loss/status semantics после локального fixture correction;
- R3-05 read/inspection/preparation/status unavailable-vs-denied-vs-stale semantics и withholding protected payload;
- browser fixture продолжает использовать disposable local DB/GitHub/OAuth seams и не активирует Stage 6.

Если same-class scan найдёт ещё один current-task defect, закрыть его в этом же correction cycle до handoff; не передавать по одному.

## Handoff criterion

Лена передаёт Мире **один stable exact #399 head** после исправления обоих findings и полного author source/blast-radius self-check correction diff + затронутого fixture lifecycle.

В handoff перечислить:
- закрытие FC5-01 и FC5-02;
- изменённые пути;
- результат same-class scan;
- почему production/domain behavior не был расширен, либо отдельное доказательство, если такое изменение всё же оказалось необходимым.

GitHub CI/browser/connected acceptance автор не запускает. Новый head сначала проходит самостоятельную coordinator source/blast-radius проверку Миры; только после SOURCE-CLEAN Мира повторяет применимые `run:ci` / `run:acceptance`.

Stage 6, external resources, secrets и production activation не трогать.

## Author result — source self-check complete / coordinator pending

Author: Лена. Implementation #399 stable exact `1341954ddbdc86672bc4de9388a7b863aaef2080`, one commit from `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`. Only changed path: `tests/browser/forum-control/worker-entry.ts` (+21/-5). Current main `f40bc6e76cad778b2cf768e22d03c7d269beae61` differs from package main `9cbe6e294...` only by the one new agent-logic journal line; no source/dependency/contract change.

- FC5-01 — source-closed: the missing-write-identity symptom Error preserves the caught error as `cause`; all three caught-error branches in the fixture were checked (status budget refusal/rethrow, initial response loss/refusal, pending poll failure). No change to tool status/correlation/retry semantics. The actual pinned ESLint config enables recommended rules; lint execution is reserved to coordinator.
- FC5-02 — source-closed: checked actual upstream [pg-pool 3.14.0 Pool.query](https://github.com/brianc/node-postgres/blob/pg-pool@3.14.0/packages/pg-pool/index.js), [pg 8.23.0 Client.query](https://github.com/brianc/node-postgres/blob/pg@8.23.0/packages/pg/lib/client.js) and [query argument normalization](https://github.com/brianc/node-postgres/blob/pg@8.23.0/packages/pg/lib/utils.js). The string-query override now selects the supplied callback in slot 3 or slot 2, schedules exactly one asynchronous completion and returns undefined; promise callers receive the existing rejection/empty result. Nonmatching queries delegate all arguments and receiver unchanged. Category failure uses the existing error/code. Retained payload injection also preserves callback and Promise shapes (same-class seam; actual current retained reader uses direct Client promise). No production or dependency change.
- R3-05 trace: ordinary same-ID replay/status -> verified published receipt -> canonical read_category -> createHyperdriveAdminForum -> Pool.query -> callback error -> pool release/settlement -> typed canonical-reader-unavailable. For inspect_rename_category and prepared/undispatched task status, createHyperdriveStructurePreparation obtains a PoolClient and awaits query; error triggers rollback/release, then typed classification. SQL predicates match the actual category reader and structure preparation SQL. Retained query select result,input goes through createWebClient -> readPublished; empty rows keep metadata/receipt but withhold protected payload. AsyncLocalStorage and local secret header scope remain intact; recovery uses original stored result. Existing denied/stale assertions, all outage/recovery assertions and terminal marker in check.py remain unchanged.
- R3-04 trace: ingress zero/consumed budget 429 is before registration and maps to unavailable/request-budget-exhausted; status observation maps to unavailable/status-budget-exhausted; simulated lost initial response after possible registration remains outcome-unknown/transport-unavailable with original request and task IDs. Actual connected MCP adapter validates write coordinates before invocation. No changed branch creates a new request, retries or changes receipts. Existing zero/one-budget, durable row absence, same-ID recovery, schema and no-extra-delivery assertions unchanged.
- Same-class scan: full worker-entry reviewed; only two query result overrides, both corrected; budget, initial loss, poll injection and local GitHub/JWKS/OAuth/disposable database boundaries unchanged. Other FC4 DB query spies observed are pass-through vi.spyOn, not replacement completion handlers. Checked correction diff is exactly these two edits (reverse substitution restores the predecessor byte-for-byte); no other changed path. No further current-task fixture defect confirmed in the assigned scope.

Author source/blast-radius self-check complete. No compiler, lint, tests, CI or browser/connected acceptance executed by author. Actual runtime marker, typed outcomes and full acceptance remain unverified on this head; coordinator must independently review before running. Stage 6 inactive. Handoff: Мира, one complete correction package; no partial handoff.



## Coordinator review — SOURCE-CLEAN

Мира независимо проверила stable exact #399 `1341954ddbdc86672bc4de9388a7b863aaef2080` после author handoff.

- Correction delta: ровно один commit от `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`, один изменённый путь `tests/browser/forum-control/worker-entry.ts` (+21/-5).
- FC5-01: **PASS**. Новый symptom Error в caught transport branch сохраняет исходную ошибку через `cause`; остальные caught-error ветки не создают новый symptom без причины.
- FC5-02: **PASS**. Repository pins `pg@8.23.0`, `pg-pool@3.14.0`; tagged upstream source подтверждает callback settlement/release для `Pool.query` и Promise path для прямого Client/PoolClient query без callback. Fixture корректно завершает именно фактически переданный канал для category failure и retained-result injection.
- Blast radius: canonical `read_category` идёт через `createHyperdriveAdminForum`/Pool; structure preparation — через connected Client promise calls; retained result read совместим с Promise branch. R3-04/R3-05 semantics, request correlation, no-retry boundary и protected-payload withholding не изменены.
- Same-class scan: других replacement completion handlers в назначенном fixture scope не найдено; соседние `vi.spyOn(Client.prototype, "query")` являются наблюдением вызовов, не подменой completion protocol.
- #399 head повторно проверен неизменным; current main `f40bc6e76cad778b2cf768e22d03c7d269beae61` не сдвинулся после author self-check.

Итог: **SOURCE-CLEAN**, открытых current-task source findings нет. CI/browser/connected acceptance на corrected head ещё не запускались. Следующий отдельный gate — coordinator runtime на том же exact head. Stage 6 inactive.
