Этот материал подготовлен в U6 для отдельного final documentation PR. Он не разрешает внешнюю активацию и пока не заменяет постоянные профильные документы `main`.

# User AI — эксплуатация, отключение и внешние gates

## Что реально подключено

По принятому U1–U5 и U6 source census:

| Consumer | Единственный repository path к inference | Допуск |
| --- | --- | --- |
| Consultant / Search / Help query | `workers/user-ai.ts` → `WorkersAiProvider.embedQuery` | Signed-in POST, enabled Consultant, current session/account/disclosure; один query occurrence, transient vector |
| Короткое объяснение темы | `explainCurrentTopic` → `WorkersAiProvider.generate` | Только текущий public context, bounded evidence, повторные source/session/disclosure checks, server-built citations |
| Индекс | `ForumRetrievalIndex.drainOne` → `WorkersAiProvider.embed` | Public source/lease/generation; stable document scope + exact claim attempt, account/backfill admission |
| Будущий M2M100 translation consumer | `createAccountTranslationProvider` → `WorkersAiProvider.translationRunner` → существующий `CloudflareM2m100TranslationProvider` | Тот же account/identity/admission; stable logical task, exact canonical attempt, обязательный runtime lifetime, verified cost/byte envelope, currentness callback и прежняя translation data policy |

В фабрику перевода передают тот же `webConnectionString` (`WEB_HYPERDRIVE`), что используется account admission в `workers/app.ts`; localization store/credential не заменяет shared ledger. Внешняя wiring должна подтвердить фактическую общность database/account и применять согласованную версию factory/provider/admission; consumer сейчас не подключён.

Фабрика перевода не зависит от `VICO_CONSULTANT_ENABLED`: отключение Consultant не отнимает translation reserve. Она не подключает consumer, cron, binding или job. UI/content/post-body translation execution в текущем production composition остаётся без внешнего provider/enqueuer/consumer. M2M100 adapter не получает новых content capabilities: default deny для content сохранён, неподдерживаемые body/structured/non-public requests не разрешены.

### Обязательный contract будущего translation consumer

`createAccountTranslationProvider(env, webConnectionString, input)` требует:

- `task`: canonical logical translation-task identity, неизменный между retries; не claim token/номер attempt. Canonical identity различает source revision/fingerprint, source/target locale, kind и policy по существующему job contract.
- `attempt`: точная canonical attempt/claim identity. Redelivery той же попытки повторяет её identity; разрешённый bounded retry после известного settlement получает новую.
- `revalidate`: текущие canonical task/generation/lease/source/data-policy proofs; проверяется до admission и непосредственно перед egress. Успешный перевод публикуется только существующим canonical job writer с актуальными fences.
- `lifetime`: **реальный Worker/Queue execution context с `waitUntil`**, не optional callback. Factory без него закрыта. Physical-settlement continuation регистрируется до `binding.run`; отказ регистрации даёт ноль physical calls и owned undispatched completion без refund.
- Отдельно verified `envelope` и прежний `dataPolicy`; private/structured/unsupported inputs не получают новых capabilities.

Task scope и exact-attempt occurrence вычисляются раздельными HMAC. Существующий legacy `workers_ai_attempts.document_key` хранит opaque task scope и для document, и для translation; application guard требует scope для обоих, а поиск активного scope разделён `purpose`. Domain `document` не изменён, translation использует `translation-task`; schema/manifest/миграция не меняются.

Один account lock атомарно запрещает retry того же task, пока предыдущий physical attempt unknown/unsettled. При этом другой task допускается в пределах общего account/concurrency budget. После **доказанного** settlement следующий bounded attempt может пройти один раз; duplicate этого attempt остаётся deduped. Denied retry не создаёт дополнительного charge, admitted failed/unknown calls остаются charged. Timer, lease expiry и cleanup не доказывают settlement.

`waitUntil` не заменяет durable job и не доказывает отмену модели. При завершении/аварии event раньше settlement durable unknown scope остаётся закрыт до авторитетной reconciliation; его нельзя открывать одним timeout или сменой attempt/approval key. Перед активацией требуется проверить реальные Worker/Queue event limits и provider SLA, а не предполагать бесконечный runtime lifetime.

`workers-ai-consumers.test.ts` проверяет census прямых constructor entry points в production directories. Новое подключение требует source review полного egress path; этот guard не заменяет такой review и не доказывает состояние других Cloudflare Workers вне репозитория.

## Конфигурация и границы бюджета

В обычном `wrangler.jsonc` нет AI binding или scheduled drain. Для внешнего пути нужны одновременно `VICO_USER_AI`, валидный `VICO_USER_AI_POLICY`, разные server-only `VICO_USER_AI_ADMISSION_KEY` и `VICO_USER_AI_IDENTITY_KEY`. Отсутствующий/невалидный gate даёт локальную деградацию; presence binding сама по себе ничего не разрешает.

- Один `workers_ai_budget` row lock на стабильный account; database UTC clock. Все physical attempts проходят reserve и owned dispatch CAS до egress.
- Общий hard ceiling; отдельные interactive/backfill ceilings; зарезервированы translation cost, calls и один concurrency slot. Per-user/turn/replay caps также остаются обязательными.
- Вызов остаётся полностью charged при ошибке/неизвестном исходе. UX timeout не доказывает отмену provider; armed unknown и незавершённый parent удерживаются до доказанного physical settlement.
- Ротируется admission approval, не identity namespace. `account` и identity key не меняют для сброса quota; pin mismatch закрывает допуск. Не обнулять ledger и не удалять unknown markers ради восстановления доступности.
- Translation envelope отдельно подтверждает максимальный UTF-8 source size и micro-neuron charge; generation price не заменяет стоимость M2M100. Неподтверждённый envelope не вызывает модель.

Repository ceilings: query 256, document 1000, generation 1200 input units (консервативный UTF-8 bound + approved framing), generation output 240 tokens. Из принятой cost model upper reservations: query 39 424, document 154 000, generation 17 454 720 micro-neurons. Это расчёт по принятой модели, не измерение live tokenizer, тарифа или доступного остатка. Синтетические policy/envelopes из тестов не являются production recommendations.

## Отключение и rollback

Операции ниже — подготовленный порядок для будущего отдельно разрешённого rollout, не команды, выполненные в U6.

1. Сначала прекратить новые внешние admissions: убрать/не предоставлять AI binding или закрыть approved policy. Это отключает query/generation и будущий перевод через ту же неподтверждённую account configuration. Если нужен только AI UI off при сохранении отдельно одобренного translation path, `VICO_CONSULTANT_ENABLED=false` закрывает Consultant/User AI; translation factory не зависит от этого флага.
2. Public forum, обычные Search/Help/Editor и canonical navigation продолжают работать без модели. С отсутствующим binding Consultant использует локальный U1–U4 путь; Search GET не рекламирует progressive inference. При выключенном самом Consultant endpoint отдаёт unavailable, обычные forum routes остаются доступны.
3. Не планировать новые index drains. В текущем repository production composition они и так не запланированы; manual backfill/drain не заменяет разрешение на внешние вызовы.
4. Сохранить forward-compatible schema и cheap dirty writes. Можно отключить чтение derived vectors и очищать derived rows; **не удалять таблицу**, пока canonical writers продолжают обращаться к ней. Не удалять Forum content/revisions и budget ledger. Local U6 rollback проверяет удаление только derived index rows, а не schema rollback.
5. `ForumRetrievalIndex.cleanup` ограничен batch 16: не забирает здоровую lease, terminalizes exhausted work и очищает устаревшие vectors после retention. Read-side guards запрещают stale/hidden сразу, до cleanup. Backfill — keyset/идемпотентный, не перезаписывает более новый generation; provider I/O не держит canonical transaction.
6. Перед повторным включением сохранить exact model/projection/vector space и заново проверить source signatures/current revisions. После отключения dirty tracking или смены модели нужен bounded reconcile/rebuild. Старый vector не становится актуальным от одного включения флага.
7. Уже просмотренный текст невозможно отозвать. Новый вывод/egress всё равно требует current source/authorization; tab state сбрасывается по существующим session/permission/focus lifecycle boundaries.

Нет paid fallback, автоматического повторного inference на request, background summary, persistent transcript или внешнего web/tool escape hatch.

## Repository acceptance и измерения

Полный U6 corpus лежит в `tests/browser/user-ai-u6/corpus.json`: versioned synthetic topics, отдельные expected topic/route, admissibility/no-hit и native lexical controls. Embedding fixture — независимый keyword-to-vector mapping без чтения answer keys. Он проверяет orchestration/ranking/contracts; его Recall@3 не является языковой оценкой EmbeddingGemma/Gemma.

Dedicated U6 workflow строит production Worker с disposable-only inference seam, настоящими PostgreSQL/Better Auth/admission/index и Chromium. Проверяются EN/RU/HE, desktop/mobile/RTL panels, canonical links, no-hit/hidden/stale, secret query zero egress, no retry, provider/index downgrade и bounded maintenance. Export — только synthetic case IDs/aggregate metrics; provider captures, cookies, actor/session IDs и raw logs не экспортируются.

U2, U4, U5 workflows продолжают проверять native tab/window lifecycle, retrieval и provider privacy/currentness/admission/replay на том же implementation head. GitHub coordinator gates запускает Мира после source-clean handoff; author local evidence и limits фиксируются отдельно в `U6-RESULT.md`.

Для локального сравнения сохранять corpus SHA-256, versions, per-locale Recall@3/route accuracy/misses, lexical controls, UTF-8/framing envelopes, cumulative reserved charge, unresolved count, index heap/vector/total bytes и request latency. Маленький синтетический корпус не доказывает Free CPU/storage capacity или production SLA.

## Внешняя активация — отдельное разрешение владельца

До любого реального binding/provider/cron/traffic:

- Проверить актуальные Cloudflare/Workers AI Free/Paid settings, account-wide hard cutoff, остаток и **все** иные account consumers. Ни два независимых ledger, ни approval boolean не доказывают контроль всего внешнего аккаунта.
- Проверить текущие тарифы и token/framing upper bounds выбранных моделей; согласовать реальные числа reserve/ceilings/concurrency. При неопределённости путь остаётся выключенным.
- Подтвердить stateless/data-retention режим и отсутствие payload logging/Gateway/storage; сохранить прежние translation classifications и canonical job/currentness proof при будущей wiring.
- Подтвердить production pgvector/vector space, migrator extension authority, точные web grants/79-table manifest и поведение Hyperdrive без stale result cache.
- Измерить на разрешённом corpus real RU/HE/EN/code quality, Recall@3 ≥85% на answerable subset, exact identifiers/routes 100%, ноль leaks/false IDs, сохранение lexical baseline. Grounded summary проверяется по фактическим evidence; mock не заменяет языковую приёмку.
- Измерить реальные Worker CPU/latency, Neon growth/compute/storage, Hyperdrive и index backlog; предусмотреть запас основному форуму и translation priority.
- После отдельного разрешения: сначала lexical/local, затем небольшой bounded backfill/hybrid, затем generation; на каждом шаге проверить расход и мгновенное отключение. До этих проверок никаких обещаний rollout-ready/$0/live quality.

Дальше — coordinator checkpoint U6, сборка/final whole-feature acceptance и независимый reviewer, не являющийся автором U5/U6. Постоянные `docs/` и `PROJECT_STATE.md` обновляются отдельным final docs PR по фактически принятому состоянию.
