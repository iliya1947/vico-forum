# User AI — квалификация R2-01–R2-03

**Business-Лёва: 3 current-v1 defects; 0 non-defects; 0 future-readiness-only.** Это техническая квалификация трёх наблюдений, а не независимый whole-feature PASS собственной реализации. Independent HOLD остаётся. Исправления не выполнялись; отдельный bounded correction package назначает Business-Мира.

Основание: [назначение Миры](FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION-REQUEST.md), [наблюдения Марка](FINAL-INDEPENDENT-REVIEW-2.md), принятые [product concept](../../research/user-ai-product-concept.md) и [PLAN](PLAN.md). Frozen #403: **`033d4c8a74a3d651960e64716b5e32f29db282f9`**, tree `800403f9da662a35277cbc8acff945588a181dfa`. Source и product tree во время диагностики не менялись. Проверенный current main `9f8053057c8beb840c096c0c335e15e582813cfd` отличается от `973f808...` только тремя добавленными строками `AGENT_LOGIC_ERRORS.md`; продуктовый контракт не изменился.

| Finding | Вердикт | Нарушение current v1 |
|---|---|---|
| R2-01 | **Дефект** | Неизвестный результат чтения представлен как успешный no-hit и основание предложить новый вопрос. |
| R2-02 | **Дефект** | Дословный принятый сценарий о неправильном переводе теряет уже существующую специализированную Help-инструкцию из-за порядка веток. |
| R2-03 | **Дефект** | Предусмотренные протоколом `in-progress`/`completed` декодируются как неуспешный ответ и показываются как недоступность сервиса. |

## R2-01 — failure не является verified-empty

### Применимый контракт и причинная цепочка

Product concept §4 требует: **«Если хорошего совпадения нет — честно сказать об этом и предложить правильное место для новой темы»**; §5 определяет такой следующий шаг именно для отсутствия подходящей темы. PLAN §4 сохраняет оба canonical lexical reader и fallback; §2 требует актуальной проверки публичных источников. Эти требования действуют вместе: нельзя публиковать неподтверждённую topic-card, но и невозможность проверить источник не доказывает отсутствие совпадения.

Самостоятельно подтверждены два разных пути потери информации:

1. [discovery.server.ts:83–99](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/discovery.server.ts#L83) ловит `ForumStorageUnavailableError` lexical reader и возвращает `cards: []`, без признака ошибки.
2. [forum-retrieval.ts:165–177](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/db/forum-retrieval.ts#L165) при неуспешной hydration сохраняет native lexical items, но возвращает `ranked: []`. Для Search/Help сохранение lexical правильно; для Consultant пустой `ranked` не сообщает, удалось ли вообще проверить источники.

[navigation.server.ts:146–159](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/navigation.server.ts#L146) оба состояния передаёт в `consultantPlacement(..., noMatch=true)`. Final evidence check проверяет destination, а не утраченное основание отрицательного вывода. В итоге source failure проходит до HTTP 200 `notice: no-match`. Панель выводит RU «Подходящая тема не найдена. Здесь можно задать новый вопрос»; HE также утверждает отсутствие темы. Более осторожный EN «No suitable topic was confirmed» не восстанавливает различие verified-empty/unavailable и основание placement advice.

### Независимая диагностика

Actual `ForumRetrievalService` → actual Consultant HTTP action, синтетический публичный EPIPE topic, одинаковый вопрос. По семь состояний в **forum и Help**:

| Состояние | Native lexical / ranked | Конечный HTTP результат в обоих scopes |
|---|---|---|
| Успешно пусто | 0 / 0 | `no-match`, Help placement — корректный контроль. |
| Валидный текущий topic | 1 / 1 | `/en/topics/epipe` — корректный контроль. |
| Lexical reader отказал | error | Тот же `no-match` и placement — **дефект**. |
| Lexical hit есть, snapshot отказал | 1 / 0 | Тот же `no-match` и placement — **дефект**. |
| Успешный snapshot исключил hidden topic | 1 / 0 | `no-match`, без hidden topic-card — допустимый контроль. |
| Необязательная semantic lookup отказала, canonical read исправен | 1 / 1 | Текущий topic сохранён. |
| Необязательный structure matcher отказал, canonical read исправен | 1 / 1 | Текущий topic сохранён. |

Ещё шесть controls: в каждом scope verified-empty без create permission и при AP-10 даёт `no-match-read` без creation instruction; отказ **финальной** проверки уже найденного источника удаляет topic и возвращает нейтральный Search fallback без no-match. Последняя ветка не является новым дефектом и должна сохраниться.

**Почему current, а не Stage 6:** воспроизводится без модели, production, внешних квот и оценки качества embeddings; это детерминированное преобразование storage failure в пользовательское утверждение. Не требуется доказывать полное отсутствие темы во всей БД: verified-empty означает успешный допустимый bounded поиск без хорошего текущего кандидата, включая разрешённую lexical-only деградацию.

### Минимальная обязательная closure и census

Сохранить различие успешного пустого результата и невозможности canonical/source verification до выбора no-hit advice. При последнем — нейтральное ограничение проверки/локальный fallback и доступная canonical навигация, без утверждения «темы нет» и без предложения нового вопроса **на основании неудачного поиска**. Пользовательский явный запрос о размещении сам по себе остаётся допустимым. Topic-card по-прежнему требует current public evidence; здоровый no-hit сохраняет нужный следующий шаг и финальную проверку placement.

Reverse-consumer scan `hybridSearch`/`lexicalSearch` охватил:

- `app/routes/search.tsx`: исходная native lexical выдача;
- `app/routes/search-related.ts`: проверенные related cards дополняют, а не заменяют native items;
- `app/forum/actions.server.ts`: Help lexical-only и hybrid пути, позднее native перечитывание;
- Consultant discovery/navigation и Editor title/tags/placement в `discovery.server.ts`;
- shared hydration, semantic fallback, optional structure matcher и final output snapshot.

Нельзя закрыть finding глобальным throw/удалением native lexical результата при optional semantic/index error. В correction проверить обе области; empty/valid/lexical failure/canonical snapshot failure/hidden/semantic-only failure; отсутствие projection dependency, частичную неудачу hydration и cancellation как соседние ранние выходы. Ни отсутствие зависимости, ни прерванный read не должны неявно означать проверенный no-hit. Editor при отсутствии проверенных evidence не должен выдумывать tags/section; отсутствие suggestion само по себе не является заявлением, что подходящей темы нет.

## R2-02 — общий placement обходит уже выбранный Help intent

### Применимый контракт и доказательство

Product concept §2 прямо содержит **«Куда писать, если перевод сообщения неправильный?»**. §3/§6 требуют ориентировать по механизму форума и Help, не заставляя пользователя выбирать режим. PLAN §1 разделяет Help/navigation и размещение вопроса. Это конкретный принятый сценарий, а не требование неограниченного NLP.

[navigation.server.ts:68](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/navigation.server.ts#L68) уже распознаёт `translation-help` и выбирает `consultantTranslationHelp`. Priority selection также ставит его выше общих Help/Search entries. Однако ранний placement return на [строках 119–134](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/navigation.server.ts#L119) исполняется до возврата специализированной карточки. Это ошибка arbitration существующих намерений, не отсутствие знаний модели.

Через actual HTTP action проверены **12 сочетаний**: RU/EN/HE × page none/unrelated SQL section × длинная/короткая формулировка:

- RU exact product example: none → `clarify: placement`; SQL → `/ru/sections/sql`, общая `consultantPlacement`.
- EN `Where can I post about an incorrect translation?` и HE `איפה לפרסם על תרגום שגוי?`: общая placement-инструкция вместо специализированной Help-инструкции. Конкретный общий destination зависит от наличия извлечённого subject/page context; для вердикта существенно отсутствие нужного intent.
- Короткие RU «Перевод сообщения неправильный», EN `Incorrect translation`, HE `תרגום שגוי`: во всех шести случаях правильные `translation-help` + `consultantTranslationHelp` + локализованный `/categories/help-solutions`.

Следовательно, полная формулировка уже поддержанного продуктового сценария теряет конкретную помощь о переводе и получает общую инструкцию о размещении/текущий SQL-раздел. Будущая live-model quality не является условием исправления.

### Минимальная обязательная closure и same-class граница

Довести уже распознанный конкретный Help intent до canonical Help destination и специализированной инструкции, как без page context, так и из постороннего section. Сохранить RU/EN/HE, текущие permission/disclosure/final-output guards. Не подменять всё общим Help-placement и не расширять free-text parsing/режимы/модели.

Проверены соседние branches и 12 контрольных запросов: bookmarks, language settings, report, select-best-answer, watch/save, placement SQL, discovery без названной ошибки, placement без предмета, явный поиск темы про incorrect translation и два запроса о жалобе. Обычная навигация работает; generic placement без предмета и discovery без ошибки обоснованно уточняют; явный `Find a topic about incorrect translation` сохраняет **поиск обсуждения**, а не должен безусловно превращаться в Help feature.

Same-class scan обнаружил тот же ранний возврат для уже существующего `report`: `Where can I post a complaint about a message?` и «Куда писать жалобу на сообщение?» дают generic placement clarification, хотя разрешённый каталог распознаёт механизм жалобы. Это соседний пример **той же семьи порядка намерений**, не четвёртая finding family. Текущий concept §2/§6 уже включает помощь с жалобой; однозначный запрос о механизме жалобы должен сохранять соответствующую инструкцию. При этом «где разместить обсуждение про X» не обязано открывать feature только из-за слова X.

До closure проверить permitted catalog → selected intent → placement/discovery early returns → topic action guards → final disclosure/placement validation; продолжение после clarification и `Open it`; Editor, неполный disclosure, denied report и AP-10. Минимум — исправление приоритета **однозначных уже поддержанных forum Help/navigation intents** над общим placement, с регрессиями exact translation scenario и установленного report overlap. Не требуется глобально отдавать приоритет любому совпадению regex над явным discovery/placement или реализовывать универсальное понимание языка.

## R2-03 — штатный status принят за ошибку сервиса

### Контракт и независимая квалификация

PLAN §5, пункт «Сбои», явно устанавливает: **«Повтор с тем же ID возвращает только безопасный маркер in-progress или completed. Browser может использовать уже полученный локальный результат. После потери результата нужен новый явный turn»**. Там же запрещены private output replay storage и автоматические paid retries. PLAN §3 задаёт session-only tab state и объявление pending/result/error пользователю.

Серверная dedupe часть **корректна**. [consultant.ts:77–85](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/routes/consultant.ts#L77) после свежих session/disclosure checks возвращает HTTP 202 с безопасным status. Но [client.ts:88–110](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/client.ts#L88) знает только result/revoked/invalid/unavailable и декодирует 202 как обычный карточный DTO; decoder его отвергает. [panel.tsx:350–361](https://github.com/iliya1947/vico-forum/blob/033d4c8a74a3d651960e64716b5e32f29db282f9/app/consultant/panel.tsx#L350) вызывает `store.fail(..., "unavailable")`; live region отображает «Консультант недоступен».

Рассмотренная альтернатива: контракт действительно **не требует** polling, возврата прежнего текста, автоматического восстановления ответа или особого визуального дизайна. Сам по себе консервативный запрет нового inference был бы допустим. Но здесь предусмотренный положительный протокольный статус трактуется как ошибочный ответ и известное состояние заменяется сообщением о сбое. «Ответ не доступен локально» и «сервис недоступен» — разные факты. Правдивое отображение этого различия входит в текущую интеграцию принятого retry/status контракта; это не требование Stage-6 polishing.

### Диагностика до состояния панели

Actual `WorkersAiProvider` + actual `WorkersAiAdmissionStore`/0080 в **native PostgreSQL 17.6**, изолированная схема; actual HTTP action → `requestConsultant` → actual tab store. Только physical binding, auth/current-source reads — управляемые fixtures.

| Случай | Сервер | Клиент / конечное состояние | Physical calls |
|---|---|---|---|
| Binding удерживается; другой turn той же consultation | `202 {status: "in-progress"}` | `unavailable` | 1 |
| Исходный turn завершён; повтор того же ID | `202 {status: "completed"}` | `unavailable` | Всё ещё 1 |
| Обычный 200 с проверенным result | Result DTO | `result` | Без дополнительного вызова |
| Реальный 503 | unavailable error | `unavailable` — корректно | Без дополнительного вызова |
| Неизвестный/невалидный status в 202 | malformed DTO | `unavailable` — fail-closed контроль | Без дополнительного вызова |

Проверена и **достижимость без двойного submit**: tab store отправляет первый topic-summary turn; 1500 ms provider timeout возвращает обычный navigation result без answer и снимает локальный pending, физический binding остаётся незавершённым. Пользователь явно отправляет второй turn через `store.prepare` той же consultation с новым turn UUID. Сервер возвращает `in-progress`, клиент/панель показывают unavailable. В этой отдельной последовательности физический вызов также **один**. Поэтому finding не зависит только от искусственного повторного HTTP запроса при заблокированной Send.

### Минимальная closure и допустимый completed

- Декодировать только предусмотренные безопасные 202 markers отдельными исходами; перенести их через существующие actor/session/consultation/turn/generation guards в понятное локализованное состояние панели/live region. Не превращать неизвестный status или malformed response в доверенный результат.
- `in-progress`: сообщить, что ранее начатая работа этой консультации ещё выполняется. Это не доказательство, что новый turn был запущен. Не считать завершившийся HTTP fetch бесконечным локальным pending и не запускать автоматическое polling/retry/inference. Canonical navigation остаётся доступной.
- `completed`: сообщить, что этот ход ранее обработан/закрыт. Marker не обещает успешную генерацию или существование доступного ответа. Уже имеющийся подходящий локальный результат **можно** использовать, если он ещё допустим текущими identity/currentness guards; делать новый response cache для этого не требуется. Если результат потерян — честно сказать об этом и оставить **новый явный turn** пользователя. Не генерировать повтор автоматически, не сохранять private transcript/query/output на сервере и не возвращать прежний текст из durable marker.
- Настоящие unavailable/revoked/invalid остаются отдельными исходами. Сохранить single physical call, unknown-outcome hold, quotas/no-refund, purpose dedupe и финальную session/disclosure проверку 202.

Reverse consumers: единственный production caller `requestConsultant` — panel; его result/error проходит session-store и localized live region. Server marker создаётся из `observeBoundTurn`/`beginTurn` и закрывается через `endTurn`; бухгалтерский marker не содержит answer. Direct Search/Help используют provider для optional embedding, но сохраняют native lexical contract и не потребляют Consultant 202 DTO. Index/document и future translation bridge не становятся новыми UI callers. В correction нужны оба markers, 200/503/malformed controls, timeout→explicit next turn, stale-response/identity cancellation и RU/EN/HE messages; не новая архитектура recovery.

## Один предлагаемый bounded correction scope

После отдельного назначения Миры закрыть все три семьи одним согласованным пакетом:

1. Verified-empty/source-unavailable distinction для Consultant, сохраняя Search/Help lexical fallback и source verification.
2. Арбитраж уже поддержанных специализированных Help/navigation intents перед общим placement, с exact translation и same-class report controls; explicit discovery и обычное размещение сохраняются.
3. Безопасные 202 outcomes в client/store/panel с bounded truthful presentation, без persistent private response storage и auto retries.

Не требуется менять product concept/PLAN, схему accounting, модели/провайдера, бюджеты, постоянные runtime docs или включать Stage 6. FC-I01–FC-I04 и прежние FINAL-F01–F07 не переоткрываются этой квалификацией. Task #1/#3 не затронуты. После correction — авторская проверка нового exact head, затем Мира по действующему review cycle; независимую проверку собственной реализации Лёва не выполняет.

## Доказательства и пределы

Локальный standalone diagnostic: `/workspace/vico-user-ai-probe/review2-qualification.mts`, SHA-256 **`34854171a6ae558c9ac5f5b540cf7272c0d0fdce3a9b9506c717d5de544ef364`**. Команда: `source /tmp/u6-local-env.sh && node_modules/.bin/tsx review2-qualification.mts` из probe directory. Итоговый полный прогон **exit 0**, 48 JSON evidence rows: 20 source/fallback cases, 12 translation cases, 12 navigation controls, 4 provider/client/store sequences. Лог `/tmp/leva-review2-qualification.jsonl`, SHA-256 **`745648771d2cad5826b27af3ad674cc3bc5ad6a0d773a63cfe95965a9aad443d`**. Существенные результаты и ограничения перенесены выше; доступность временных локальных файлов следующему агенту не является условием verdict.

PostgreSQL работал локально на loopback, в disposable `*_test` database; созданная диагностическая схема удалена в `finally`. Продуктовый код/тесты/workflows не менялись. Ошибки первоначальной настройки probe (порт БД и обращение к API store) исправлены до приведённого полного успешного прогона; это не failures продукта. Full suites, GitHub CI и acceptance не запускались и не анализировались. Браузерный DOM/runtime, реальный Better Auth endpoint, внешняя модель, billing и production outage **не проверены**. Вывод о тексте панели опирается на проверенную actual client→store цепочку и явный render branch, не выдаётся за браузерную приёмку.
