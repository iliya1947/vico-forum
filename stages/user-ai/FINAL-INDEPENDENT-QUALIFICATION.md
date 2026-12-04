# User AI — квалификация четырёх наблюдений independent review

04.12.2026, Business-Лёва. [Назначение владельца через Business-Миру](https://github.com/iliya1947/vico-forum/pull/400#issuecomment-7403613287); исходные наблюдения — [independent review Марка](FINAL-INDEPENDENT-REVIEW.md).

Frozen #403 **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**; main при квалификации `6804f7c279e54f82b4c310e04e9e7f6ec2883212`, service source `5493d76c2e0c00455e16ba8482b27b65e17c0410`. Проверены актуальные accepted PLAN/product и исходники этого exact head. **Implementation не менялся.** Это техническая квалификация по owner rule, не independent PASS собственной реализации и не новый correction implementation.

## Итог — четыре отдельных verdict

| Наблюдение Марка | Verdict | Класс / основание |
| --- | --- | --- |
| 1. Midnight budget rollover | **Дефект** | **A — current runtime**: новый dispatch grant использует вчерашний charge после сброса текущего budget window |
| 2. Topic summary пропускает ordinary visible reply | **Дефект** | **A — current product/runtime**: topic-level selection полностью исключает доступный полезный обычный ответ |
| 3. Open it после одной однозначной topic-card | **Дефект в этом узком случае** | **A — current continuation**: существующий selected-value flow сохраняет feature, но теряет идентичность выбранного результата |
| 4. Explicit response language отменяет summary | **Дефект** | **A — current product/runtime**: уже принятый explicit-language override выключает intent и не выбирает generation locale |

**Всего: 4 current defects; 0 non-defects; 0 Stage-6/future-readiness.** Наблюдения 2/4 — независимые predicates одного генерационного пути, а не одна family: состав evidence и выбор языка исправляются/проверяются независимо. 1 и 3 также не residual suffix прежних F01/F02. В ретроспективный census прежних 16 назначенных families эти новые наблюдения задним числом не добавляются.

## 1. Midnight rollover — дефект текущего hard admission

**Принятый контракт.** [PLAN §5](PLAN.md#5-провайдер-лимиты-данные-и-эксплуатация), строки 86–91: дневной Free/account budget с reset 00:00 UTC, общий hard admission, отдельные interactive/backfill limits, translation reserve, учёт неизвестного исхода без refund. [PLAN §8](PLAN.md#8-repositorylocal-ci-и-quality-acceptance), строка 126, прямо требует проверять reset окна и конкурентные reservations. Это уже используемые query/document paths v1, а не будущий translation consumer.

**Цепочка source.** [`account()`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/db/workers-ai-admission.ts#L21) под account lock получает текущий DB clock и сбрасывает budget counters при новом UTC day. `reserve()` увеличивает эти counters. Но [`startDispatch()`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/db/workers-ai-admission.ts#L225), вызвав тот же reset, проверяет лишь owner/lease/current parent и помечает `dispatch_started_at`. Он не доказывает, что reservation покрывает **текущее** charge window, и не относит её стоимость к новому дню. Двухсекундный rollover укладывается в живую 60-second lease, поэтому это не stale/expired synthetic call.

**Независимое native PG доказательство.** Выполнен оригинальный `WorkersAiAdmissionStore` через Drizzle + native PostgreSQL на disposable loopback `*_test`, отдельной schema. Использована migration 0080; единственное schema mapping — FK с public на ту же изолированную fixture schema. Подставлены только `clock_timestamp()`/`statement_timestamp()` SQL clock expressions; SQL бизнес-логика, policy validation, account locks, insert/update predicates и оба pg completion overloads сохранены. Тестовая schema удалена в finally.

| Purpose | Контроль | Daily cap | Разрешено к dispatch в дне отправки | Учтено после двух grants | Второй reserve |
| --- | --- | ---: | ---: | ---: | --- |
| query | один день | 50 000 | 32 032 | 32 032 | denied |
| query | `23:59:59 → 00:00:01` | 50 000 | **64 064** | **32 032** | allowed |
| document | один день | 100 000 | 92 400 | 92 400 | denied |
| document | тот же rollover | 100 000 | **184 800** | **92 400** | allowed |

Сразу после первого post-midnight grant `reserved/calls/ai_calls` нового window равны нулю. После его доказанного завершения второй независимый current reserve получает бюджет. Policies проходят реальный `validUserAiPolicy`; это не bypass constructor. Цифры — **выданные dispatch authorities**, не фактическое списание Cloudflare: внешних calls не было.

**Минимальный обязательный closure.** Под account lock старый **unarmed** reserve либо отвергается в новом окне, либо учитывается в нём с повторной проверкой действующих account/purpose/call/user/reserve limits до нового grant. Не обязательно выбирать именно rebooking: отказ допустим. Сохранить no-refund, dedupe/owner proof, translation reserve и unknown armed exclusion; rollover сам по себе не доказывает settlement и не разрешает retry неизвестного вызова. Проверить обе стороны midnight и query/document, same-window positive/negative controls. Не требуется гарантировать неизменность часов/мира после принятой последней логической точки или переносить locks через provider I/O.

## 2. Ordinary visible reply в topic summary — дефект

**Принятый контракт.** [PLAN §1](PLAN.md#1-архитектура-и-путь-запроса), строка 27: передать разрешённые выдержки current title, исходного вопроса **и полезных видимых ответов**, дать краткое объяснение с привязкой к постам. [Product concept §8](../../research/user-ai-product-concept.md#8-summary-не-отдельная-фича): естественно объяснять «О чём тема?», «К чему пришли?», без отдельного режима/истории. Bounded контекст не обязывает читать все ответы, но не разрешает безусловно исключить целый поддерживаемый тип доступного материала.

**Source.** Native public projection уже выбирает до четырёх ordinary visible replies (`db/forum-retrieval-source.ts:128–146`). [`explainCurrentTopic`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/consultant/grounded.server.ts#L29) при `topicId` оставляет только `question`/`best-answer`. Поэтому при наличии question + обычного единственного решения generation видит только вопрос. Если question hidden и остался один допустимый reply, generation не вызывается вообще. Explicit `postId` работает, но реальный topic entry передаёт `topicId`; скрытая test seam не закрывает обычный пользовательский путь.

**Controlled endpoint proof.** На реальном frozen `action()`/`explainCurrentTopic`, с controlled canonical sources и mock generation:

- question + обычный reply «Set the clock source to UTC» → generation call=1, но payload содержит только title + question, решения нет;
- только visible reply → HTTP 200, generation calls=0, `answer` отсутствует;
- тот же source с explicit reply postId → call=1, reply попадает в evidence и получает `/en/topics/topic#post-reply` citation;
- hide source после generation → answer подавлен текущим proof (positive safety control).

**Минимальный closure.** Topic-level bounded selection должна уметь использовать содержательный ordinary reply, в частности при отсутствии best answer и при hidden question/visible reply. Детерминированного ограниченного fallback в существующей public projection достаточно; все posts/новый ranking/дополнительный model call не требуются. Сохранить byte/token/evidence-ID bounds, source eligibility, pre-egress/final visibility proof и server-built citations. Если реально пригодного источника нет, truthful local fallback остаётся допустимым.

## 3. Open it после единственной topic-card — текущий continuation defect

**Принятый контракт и узкая граница.** PLAN §1, строка 20, задаёт typed context и bounded **IDs/выбранные значения для продолжения** с серверным восстановлением current applicability. PLAN §3, строка 57, включает sources/intent в память текущей консультации. Здесь не требуется общее понимание любых местоимений: `Open it` уже является явным deterministic follow-up intent в `navigation.server.ts:103–104`. Рассматривается только одна однозначная canonical topic-card в том же actor/session/consultation, без изменений страницы и материала.

**Почему это не новая dialogue feature.** Сам [`store.prepare()`](https://github.com/iliya1947/vico-forum/blob/00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb/app/consultant/session-store.ts#L159) уже выбирает единственную предыдущую card для `selectedFeature`. Но identity этой выбранной topic-card не переносится: `selectedTopicId` берётся из current page, а не из выбранного результата. У topic search-card feature=`search`; серверный known follow-up поэтому выбирает generic Search. Это потеря resource identity **в существующем continuation flow**, а не требование строить свободную conversation memory/NLP.

**Controlled store → HTTP proof.** Реальный store + initial action + append + prepare + второй action:

| Цепочка | Сохранённый continuation | Ответ Open it |
| --- | --- | --- |
| `Find a topic about Clock discussion` → единственная `/en/topics/topic` | `{ selectedFeature: search }` | **`/en/search` без term** |
| Текущая topic page → native watch card той же темы | `{ selectedFeature: watch, selectedTopicId: topic }` | `/en/topics/topic` |

Начальный уникальный search result получен настоящим retrieval/navigation service на controlled source; это не вручную подставленная card. Нативный control доказывает, что follow-up recognizer/session-only flow работает, а проблема относится к identity найденного resource. Одно исправление client hint недостаточно, если server continuation по-прежнему понимает `search` только как общую поверхность: closure проверяется до конечной карточки.

**Минимальный closure.** Сохранить bounded identity однозначно выбранной topic-card и вернуть для известного follow-up текущую карточку **той же** темы после canonical server revalidation. Hint не становится authority; arbitrary client URL принимать нельзя. Hidden/unavailable target не подтверждать; multiple/неоднозначные результаты не требуют автоматического выбора — допустим bounded clarification/правдивый fallback. Не нужны provider retry, LLM intent parser, полная история, automatic browser redirect или новые publication actions.

В [review 2](FINAL-COORDINATOR-REVIEW-2.md#10-findings-investigated-and-not-retained) общее «Open it after discovery» было снято как недостаточно определённое. Тот прежний broad non-finding не является owner decision отменить selected-ID continuation. Теперь установлена конкретная **уже реализованная** single-card selection → lost identity → wrong destination цепочка. Квалификация ограничена ею; generic/multi-result anaphora не расширяется в blocker. Исторический review не переписывается.

## 4. Explicit response language — дефект

**Принятый контракт.** [PLAN §3](PLAN.md#3-память-консультации-и-ux), строка 61: «Вопрос на другом языке не переключает UI locale. Обычный ответ следует текущей локали **или явно указанному языку**, RU/HE/EN — проверяемые примеры». Это уже согласованный v1 behavior, не будущая multilingual model-quality acceptance.

**Source и proof.** `wantsTopicExplanation` (`grounded.server.ts:11–13`) якорит весь вопрос концом строки и не принимает language suffix. `provider.generate` получает только `locale: deps.locale()` (`:52`). Controlled action pairs для одного source/session:

| UI locale | Plain summary | С явным другим языком |
| --- | --- | --- |
| EN | `Summarize this topic` → generation=1, locale=en, answer есть | `… in Russian` → **generation=0, answer нет** |
| RU | `Кратко объясни эту тему` → generation=1, locale=ru | `… на английском` → **generation=0, answer нет** |
| HE | `סכם את הנושא` → generation=1, locale=he | `… באנגלית` → **generation=0, answer нет** |

Ошибка происходит до модели. Actual fluency/качество перевода провайдера здесь не заявляется и не требуется для квалификации.

**Минимальный closure.** Распознать разрешённое language уточнение того же supported explanation intent и отдельно выбрать requested **response locale** для generation. Без override — прежний UI locale. UI/route/citation locale не переключать вслед за языком текста. Использовать валидный поддерживаемый/registered язык и прежние bounds/guards; RU/HE/EN — минимальные положительные regression examples, не новый искусственный locale ceiling. Не вводить отдельный summary mode, background translation или второй model call. Ambiguous/unsupported request обрабатывать явно и безопасно, не обещая недоказанного языка.

## Доказательства, ограничения и передача

Независимые diagnostics на неизменённом source:

- `/workspace/vico-user-ai-probe/midnight-native-qualification.mts` — 4 native SQL scenarios, `/tmp/user-ai-independent-midnight-qualification.jsonl`;
- `/workspace/vico-user-ai-probe/dialogue-independent-qualification.mts` — 12 controlled endpoint/store cases (4 evidence, 6 language, 2 continuation), `/tmp/user-ai-independent-dialogue-qualification.jsonl`.

Первый native harness attempt не прошёл constructor policy validation (`perUserDailyCalls` оказался больше AI daily-call allowance). Он не достиг проверяемой ветки и не считается product failure. Исправлена только synthetic policy: после этого все четыре SQL сценария выполнены с настоящим validator. Clock substitution не меняет admission SQL decisions/parameters. Dialоgue fixtures подменяют auth/source/provider responses; это не whole-endpoint native-PG auth acceptance. Native budget proof не является actual provider billing или Stage-6 account verification.

Production/test/workflow source #403 не менялся, full suites/GitHub CI/acceptance не запускались и их результаты не анализировались. Все новые утверждения основаны на contract/source + ограниченных diagnostics, а не на прежнем green coordinator gate. Собственный пропуск этих текущих contract transitions в author self-check зафиксирован в обоих service journals.

**Следующая — Business-Мира:** учесть четыре отдельных подтверждённых current defects и сформировать один bounded correction package с назначением исполнителя по owner workflow. Не считать этот report готовым исправлением или independent PASS. До нового назначения #403 остаётся frozen; прежний independent HOLD не снят, owner merge остаётся blocked. Stage 6, Task #1/#3 и permanent docs PR отдельно.
