Этот файл фиксирует coordinator checkpoint U6 задачи User AI / Vico Consultant.

# U6 — coordinator review

Implementation PR: **#419**  
Accepted U5 base: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`  
Reviewed exact head: `b489686e8103c661e510759e1a452e098959ca80`  
Decision: **HOLD**.

Business-Мира завершила полный доступный source/contract checkpoint U6 до coordinator CI/acceptance. Проверены все 15 U6 changed paths, cumulative U1–U6 inventory против plan baseline (133 paths), принятый product contract D-25–D-32, U6 criteria/operations, reverse consumers admission/retrieval/translation и inherited accepted U1–U5 boundaries. Первый finding проверку не останавливал.

## 1. Принято на source level

1. U6 остаётся stacked на exact accepted U5; нижний U1–U5 implementation не переписан.
2. Hebrew mute/current-topic correction локальна и закрывает два реально воспроизведённых intent paths.
3. Versioned 66-case RU/HE/EN corpus не читает expected answers из inference fixture; cross-language/code, exact/no-hit, hidden/stale, secret no-egress и localized panel assertions содержательно соответствуют заявленным gates.
4. Dedicated U6 path строит Worker через Cloudflare Vite runtime с disposable PostgreSQL/Better Auth/admission/index и synthetic-only inference seam; live-model quality не выдаётся за repository acceptance.
5. Shared account ledger/reserve logic реально сохраняет translation reserve для non-translation User AI и использует один PostgreSQL budget store.
6. Production `wrangler.jsonc` не содержит AI binding/cron; provider/production activation не выполнена и остаётся отдельным owner gate.
7. Prepared operations plan правильно отделяет repository evidence от live Cloudflare/Neon/model/cost/data-retention/latency gates.
8. Author local DB evidence не считается coordinator PASS: сам author report честно не заявляет один полностью зелёный full-DB invocation. Coordinator runtime на этом head не запускался из-за открытых source findings.

## 2. U6-F01 — OPEN: unrelated AUTH-04 production correction включена в U6

#419 меняет `app/auth/account-security-lifecycle.server.ts` и `tests/database/auth-lifecycle-state.test.ts`: email-change verification query сначала materializes exact verification row, а затем приводит `value` к JSON. Диагностика автора подтверждает реальный baseline auth defect: при другом PostgreSQL plan plain password-reset rows могли попасть под `value::jsonb` до фильтра exact verification row.

Само исправление технически локально и обоснованно, но это **не дефект User AI U6**:

1. bug существовал в accepted U5 base и не внесён U6;
2. User AI request/retrieval/provider/translation paths не зависят от семантики смены email;
3. U6 может быть функционально корректен без изменения этого auth writer;
4. AGENTS.md разрешает исправлять внешний дефект в текущем implementation PR только когда без него текущую задачу нельзя корректно завершить; факт, что unrelated baseline bug встретился в полном regression, сам по себе не расширяет U6 scope.

### Required correction F01

1. Удалить production/test AUTH-04 correction из bounded U6 diff #419.
2. Сохранить установленную диагностику для отдельного корректного маршрута исправления; не выдавать удаление из U6 за отсутствие самого auth defect.
3. Не менять другие auth lifecycle contracts ради U6.

## 3. U6-F02 — OPEN: translation retries не fenced по stable logical task

Новый `createAccountTranslationProvider` проводит M2M100 через общий `WorkersAiProvider.translationRunner`, но bridge передаёт только exact `occurrence` текущего provider attempt. В admission нет стабильного translation-task scope, эквивалентного document scope.

Это ломает требуемое различие между unknown physical call и безопасным bounded retry:

1. Translation Queue классифицирует provider temporary/rate-limit/timeout как retryable и позже создаёт новый task attempt.
2. `WorkersAiProvider.call()` после UX/provider deadline может вернуть `null`, пока физический `binding.run()` ещё не settled; reservation остаётся charged/active до settlement.
3. Если следующий queue attempt получает новый canonical occurrence, общий account/concurrency gate может разрешить **второй physical translation call того же logical task**, пока первый outcome ещё unknown: exact occurrence dedupe этого не запрещает.
4. Если вместо этого caller переиспользует один occurrence для всех retries, known-settled retryable failure не сможет сделать разрешённый следующий bounded provider attempt, потому что completed occurrence уже существует. Это та же logical-attempt/scope развилка, которая ранее была закрыта для document retry в U5-F07.
5. `keepAlive` в factory input дополнительно optional. После timeout factory API не гарантирует, что физический settlement и durable completion доживут до конца Worker/Queue event. Для durable translation job `ctx.waitUntil()` не должен подменять сам job, но runtime всё равно обязан гарантировать завершение bookkeeping фактически начатого provider attempt.
6. Текущий real-PG U6 test проверяет reserve, rotation, duplicate **одного occurrence** и следующий attempt после уже завершённого вызова, но не сценарий `unknown attempt A → retry attempt B`.

Это blocking U6 defect, потому что U6 закрывает общий account admission/translation-priority contract перед возможной external activation. Отсутствие активного translation consumer сегодня не делает опубликованный future bridge безопасным.

### Required correction F02

1. Ввести стабильный logical translation-task scope отдельно от exact provider-attempt occurrence либо эквивалентное fencing.
2. Пока предыдущий physical attempt этого task остаётся unknown/unsettled, следующий retry не должен выполнять второй provider call.
3. После **известного** settlement retryable failure следующий bounded task attempt должен иметь возможность выполнить ровно один новый call; duplicate delivery того же attempt остаётся deduped.
4. Unknown/failed calls остаются charged; refund/double charge/automatic same-request retry не добавлять.
5. Гарантировать settlement bookkeeping в реальном Queue/Worker lifetime; optional continuation hook без обязательного caller contract недостаточен.
6. Добавить provider + real-PG regressions:
   - attempt A physical timeout/unsettled → attempt B не вызывает provider;
   - после доказанного settlement A как retryable → B вызывает provider ровно один раз;
   - duplicate B не вызывает второй раз;
   - completion/reconciliation не оставляет leaked active concurrency и не возвращает charge;
   - rotation shared identity/account semantics сохраняются.
7. Уточнить U6 operations handoff: future translation wiring обязана передавать stable task scope, exact attempt identity, currentness proof и корректную runtime settlement lifetime.

## 4. Проверенные альтернативы / не-findings

1. Сам факт отсутствия активного translation consumer не является defect: внешний provider/Queue остаётся Stage-6 owner gate. Finding F02 относится к unsafe bridge contract, а не к требованию активировать translation сейчас.
2. Live Cloudflare Free/Paid mode, остаток neurons, реальные тарифы/token framing, production pgvector/migrator grants, real RU/HE/EN model quality и deployed latency **не проверены** и правильно оставлены external gate. **Информация не проверена.**
3. Author DB reruns/isolated passes не заменяют coordinator full DB gate; это evidence limitation, не отдельный source defect.
4. U6 synthetic Recall@3=100% не трактуется как реальное качество моделей; corpus проверяет orchestration/ranking/contracts.
5. Consumer census test не считается самостоятельным доказательством всех будущих egress paths; текущий source census дополнительно проверен вручную.

## 5. Decision / handoff

**U6 checkpoint 1: HOLD** on exact head `b489686e8103c661e510759e1a452e098959ca80`.

Один aggregate correction package — **U6-F01 + U6-F02**. Автор correction — Business-Лёва, поскольку он реализует U6 по прямому owner assignment.

До нового handoff:

1. не запускать coordinator CI/acceptance;
2. не активировать provider/binding/cron/traffic;
3. исправить оба finding, затем повторно проверить весь U6 diff и same-class translation retry/settlement paths, а не только новые строки;
4. передать Business-Мире один stable exact #419 head после полного author source/blast-radius self-check.

После handoff Business-Мира повторяет полный exact-head U6 source checkpoint. Только SOURCE-CLEAN head переходит к coordinator CI/database/connected acceptance. Финальный independent reviewer после U6 не может быть Business-Лёвой, потому что он authored U5/U6.
