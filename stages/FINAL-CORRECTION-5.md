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
