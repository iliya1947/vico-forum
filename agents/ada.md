## User AI — repeat independent review 2 correction ACTIVE

Business-Мира назначила один aggregate correction package по #403 frozen base `033d4c8a74a3d651960e64716b5e32f29db282f9` после mandatory qualification Business-Лёвы: **R2-01–R2-03 = 3 current-v1 defects / 0 non-defects / 0 future-only**.

Пакет: [FINAL-INDEPENDENT-REVIEW-2-CORRECTION.md](../stages/user-ai/FINAL-INDEPENDENT-REVIEW-2-CORRECTION.md).

Обязательная граница:
1. R2-01 — различить verified-empty и source-unavailable до no-hit/placement advice, сохранив Search/Help lexical fallback и current public evidence.
2. R2-02 — уже распознанные специализированные Help/navigation intents (exact translation scenario + same-class report overlap) не должны проигрывать generic placement; explicit discovery и обычное размещение сохранить.
3. R2-03 — штатные `202 in-progress/completed` провести как отдельные truthful client/store/panel outcomes, без persistent private replay, auto polling/retry и без изменений accounting/provider budgets.
4. Один полный same-class/reverse-consumer author pass, без partial handoff. Первый исправленный пример не завершает проверку.
5. Не менять product concept/PLAN, schema, provider models, budgets, FC-I01–FC-I04, prior FINAL-F01–F07, Task #1/#3 или Stage 6 без нового concrete contradiction/назначения.
6. Автор не запускает и не анализирует coordinator CI/acceptance. Передать Business-Мире один stable exact #403 head с полным author result/evidence/limits.

После handoff — Business-Мира fresh source/contract/blast-radius review; только SOURCE-CLEAN → coordinator runtime; только coordinator PASS → repeat independent whole-feature review Марка.

# Текущее состояние — #399 independent review не назначен

По прямому решению владельца independent whole-feature review ChatGPT-control #399 выполняет Марк, не Ада. Это изменение не затрагивает другие назначения Ады.

## Обязательная процедура авторской проверки

Причина U1-F01–F03 — преждевременное сужение: проверка собственной реализации была принята за проверку готовности всего затронутого результата. Недопустимо считать source self-check завершённым по набору успешно проверенных примеров.

1. Перед реализацией вывести из задачи и актуального основания проверяемые требования, инварианты и границы. Определить прямых и транзитивных потребителей изменяемых контрактов, inventories, типов, конфигураций и данных; искать их по ссылкам и смыслу, в том числе среди существующих тестов и tooling. Учитывать обратные зависимости, не только новые imports.
2. После реализации начать отдельный проход на точном candidate head от исходной задачи, а не от отчёта об имплементации: проверить, что каждое требование выполнено, отсутствует лишний scope и сохранены существующие инварианты. Раздельно искать контрпримеры, ошибки на стыках, регрессии и противоречия. Первый finding не завершает проверку.
3. Для каждого изменения проверить его последствия до конечного потребителя. Например, новый маршрут → регистрация, guards, links, строгие route fixtures; новый import → file graphs всех применимых TS-проектов; новый тест → применимые lint rules, типы, реальные fixtures, позитивные и негативные сценарии. Это примеры общего принципа, а не закрытый список.
4. По подтверждённому дефекту проверить аналогичные места и весь релевантный класс причин до исправления; исправить подтверждённые дефекты в разрешённом scope. На новом head повторить затронутые проверки. Не расширять correction без основания и назначения.
5. До handoff зафиксировать краткую проверяемую сводку на exact head: требования/инварианты → затронутые потребители → выполненные проверки и evidence → результат, оставшиеся ограничения и неизвестное. Там, где целесообразно, использовать воспроизводимые проверки исходников; не заменять их декларациями. Если существенная доступная проверка не выполнена, продолжать работу, не передавать как завершённую.
6. Не выдавать отсутствие найденной ошибки за доказательство полноты. Чётко разграничивать source-level evidence и непроверенный runtime. CI/acceptance запускает и анализирует Business-Мира; их результаты не являются основанием авторской проверки и не заменяют её.

Это личный обязательный порядок Ады на последующих этапах задачи №2; не изменяет общего AGENTS.md, распределения ролей или утверждённых границ этапов.

## U1 — реализация передана координатору

Implementation PR: **#403**  
Branch: `feature/user-ai-u1`  
Base: `main` at `99b40480cb4d777298aafb1ffae7f28cf0c6085d`  
Stable implementation head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`

Обязательный вход:

1. Актуальные `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md` и профильные source-of-truth.
2. `research/user-ai-product-concept.md`.
3. Принятый `stages/user-ai/PLAN.md`, особенно U1.
4. `stages/user-ai/REVIEW.md`.
5. Текущие auth/session/AccountState, permission resolver, locale/route helpers и canonical forum navigation surfaces из `main`.

## Требуемый результат U1

1. Защищённый same-origin API boundary без LLM/provider calls.
2. Live Better Auth session и active AccountState guards.
3. Один current server-side permission snapshot и fail-closed disclosure projection.
4. Capability-filtered versioned navigation/knowledge catalog.
5. Canonical server-built localized links для утверждённых User/Moderator/Administrator entries.
6. Детерминированные navigation ответы на Watch/Bookmarks/Settings/Help/reporting и другие включённые product scenarios.
7. Тесты role/grant/override/deny, exact Owner, missing permission state, locale routes и no-provider behavior.

## Не входит

- launcher/panel/dialog и consultation store (U2);
- semantic index, retrieval, migrations и background jobs (U3+);
- Workers AI, embeddings, generation и external provider calls;
- production/Stage 6, secrets и deployed resources;
- ChatGPT-control `#399/#402`;
- Admin/Moderation AI;
- несвязанный refactor и работа будущих U2–U6.

## Передача U1 (28.11.2026)

Реализация и source-level author self-check завершены на exact head `f17bd79edb3c2b35aee47ac5669513dbd404bfda`; PR #403 и ветка подтверждены. Diff от принятого main: 17 файлов, только U1.

1. `POST /:locale/consultant`: request-local Worker dependencies, native Better Auth session/active AccountState и дополнительный canonical AccountState read после bounded body; same-origin, закрытый JSON DTO, UUIDv4 consultation/turn, максимум 8192 bytes / 1000 code units вопроса, private/no-store, no-referrer, безопасные ошибки и aliases. Нет записи в БД.
2. Один текущий effective resolver snapshot из существующего AP-10-aware runtime; layer anchors ровно из принятого плана; exact Owner binding + authoritySource, отдельные permission predicates, public-only fallback при typed authz unavailability. Нативные routes/actions остаются собственными authorization boundaries.
3. Server-only versioned catalog: 37 feature keys, локализованные EN/RU/HE cards и существующие canonical path helpers. Детерминированные Search/Help/Settings/Watch/Bookmarks/Mute/Block/report/best-answer, public structure placement и разрешённая Moderator/Administrator navigation. Context IDs и continuation — только hints, сверяются с native public readers; скрытые/отсутствующие цели не раскрываются. Никакого model/provider/allowance, нового RBAC или retrieval index.
4. `VICO_CONSULTANT_ENABLED`: при отсутствии значения или `true` доступен только provider-free локальный navigation API; `false` и любые другие значения закрывают endpoint. Никакой внешней активации/изменения environment не выполнено.
5. Добавлены `app/consultant/consultant.test.ts`, реальные PG fixtures в `tests/database/account-state.test.ts` и `tests/database/owner-authorization.test.ts`: guard, DTO, effective role/override, Owner, restricted/hidden/missing target, locale, catalog route/key/fingerprint, no-provider, live AccountState и dynamic grants/overrides.
6. Source self-check: прочитан diff/изменённый runtime, сверены native auth/locale/permission/public reader contracts и scope; exact-head source assertions подтвердили 17 файлов, 37 уникальных feature keys, 58 связанных message keys в canonical EN/ru/he packs и fingerprints, 12 intent patterns и Worker/private route wiring. Исправлены выявленные до handoff недостатки: admission после body, контекстные best-answer/report/placement predicates, различение search/feature intent, закрытый server-only registry, private 5xx, точное сопоставление public section names.
7. Ограничения: это детерминированные правила, не multilingual semantic retrieval и не модель. Для локального contextual navigation переиспользован существующий public topic-page reader; bounded retrieval projection принадлежит U3. Полный build/typecheck/lint/unit/database runtime и connected acceptance **не проверены** — CI/checks/acceptance не запускались и их результаты не читались Ада. Stage 6 и U2+ не начаты.

## Correction U1-F01 (28.11.2026)

По [coordinator finding](../stages/user-ai/U1-REVIEW.md) заменены четыре буквальных пробела перед `route` на эквивалентный quantifier ` {4}` в `app/consultant/consultant.test.ts:291`. Production-код не изменён.

- Предыдущий head: `f17bd79edb3c2b35aee47ac5669513dbd404bfda`.
- Новый stable exact head: `d6578d092a62db52606bc5099b9e5d37f82e0b92`.
- Source self-check: сравнение Git подтвердило ровно один изменённый файл, одну заменённую строку; прочитан новый blob и проверено полное равенство ожидаемому локальному изменению. JS-сопоставление исходного и исправленного regex на текущем routes.ts дало одинаковые 79 совпадений (значения и позиции); на дополненных примерах с 0–8 пробелами и табуляцией — одинаковые 80 совпадений. PR #403 и ветка подтверждены на новом head.
- CI/acceptance не запускались и не анализировались Адой. Фактическое прохождение lint и runtime checks не проверено.

## Correction U1-F02 (29.11.2026)

По [coordinator finding](../stages/user-ai/U1-REVIEW.md) устранена подтверждённая причина TS6307: в `tsconfig.node.json` добавлен единственный явный include для `app/consultant/disclosure.server.ts`.

- Предыдущий head: `d6578d092a62db52606bc5099b9e5d37f82e0b92`.
- Новый stable exact head: `52749be1ebd137358093a3b4b3e01645f33e7030`.
- Source self-check: Git compare подтвердил ровно один commit, один файл, одну добавленную строку; прочитан новый blob и проверено полное равенство ожидаемой правке. JSON-конфигурация отличается только новым include. Проверены imports всех новых U1-модулей, достижимых из node project: disclosure, DB admission и оба изменённых DB tests. Все их прямые зависимости включены в node graph; ранее существовавшие транзитивные зависимости не изменены относительно принятого main. Cloudflare project уже покрывает app/**/* и db/**/*.
- `projectDisclosure` остаётся единым canonical module, runtime и тесты не изменены. PR #403 и ветка подтверждены на новом head.
- CI/acceptance не запускались и не анализировались Адой. Фактическое прохождение Typecheck и остальных checks не проверено.

## Correction U1-F03 (29.11.2026)

По [coordinator finding](../stages/user-ai/U1-REVIEW.md) добавлена одна строка в `app/routes/not-found.test.ts`: точный expected object Consultant между Search и Popular.

- Предыдущий head: `52749be1ebd137358093a3b4b3e01645f33e7030`.
- Новый stable exact head: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.
- Source self-check: Git compare и чтение blobs подтвердили один файл, одну добавленную строку; всё остальное неизменно. Полностью сопоставлены упорядоченные 81 entry из актуального `routes.ts` и исправленного fixture: совпадают path/file/index и порядок. До исправления отсутствовал ровно Consultant. Строгий `toEqual`, единственный Home index и последний catch-all сохранены. PR #403 и ветка подтверждены на новом head.
- CI/acceptance не запускались и не анализировались Адой. Фактическое прохождение unit Test и остальных checks не проверено.
- Авторская ошибка: первоначальная source-проверка не охватила связанные lint constraints, node composite file graph и существующий strict route fixture; это привело к трём отдельным correction cycles. Для последующих этапов до handoff сверять новые модули с обоими TS project graphs, изменения inventories с существующими consumers/fixtures, тесты с действующими lint rules и явными инвариантами, а не только с новым runtime.

U1 coordinator checkpoint завершён Business-Мирой: **PASS** на exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`. CI и acceptance результаты принадлежат coordinator cycle и не используются как основание авторской проверки Ады.

## U2 — активное назначение

Implementation PR: **#406**  
Branch: `feature/user-ai-u2`  
Base: `feature/user-ai-u1` at accepted U1 head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Initial setup head: `ef834af6e7fb488410fcc3e405ffa757d65ed131`

### Требуемый результат U2

1. Один persistent localized Consultant launcher/button в forum layout и один panel/dialog.
2. Signed-in UI admission; для guest — auth gate без inference/provider вызова.
3. Session-only in-tab consultation store: закрытие panel сохраняет текущую consultation; явный Finish, logout и account switch очищают её.
4. Никакой persistent conversation memory: не использовать localStorage/sessionStorage/IndexedDB/cookie/server conversation storage.
5. Context entries из Search/topic/Help/Editor передают только bounded typed hints; server остаётся authority и перестраивает допустимый context. Raw Editor draft/body, attachments и произвольный DOM не передавать.
6. Localization EN/RU/HE, RTL, keyboard navigation, focus management и доступный dialog/launcher contract.
7. Переиспользовать U1 API/navigation foundation; U2 не добавляет semantic retrieval, provider inference или write authority.
8. Тесты должны покрывать guest/signed-in admission, open/close/Finish lifecycle, logout/account switch cleanup, context-entry boundaries, locale/RTL/accessibility и отсутствие persistent storage/provider coupling.

### Не входит

- semantic index/retrieval, migrations и background lifecycle — U3+;
- hybrid Search/Consultant retrieval — U4+;
- Workers AI, embeddings, generation, external provider calls — U5+;
- production/Stage 6, secrets и paid resources;
- ChatGPT-control и Admin/Moderation AI;
- изменение принятого U1 без отдельного correction assignment.

### Обязательный U2 self-check перед handoff

1. Применить обязательную процедуру авторской проверки из начала этого файла ко всему U2 result, а не только новым компонентам.
2. Проверить прямых и обратных consumers layout/auth/session/context contracts и существующие strict fixtures.
3. Проверить отсутствие persistent storage и raw Editor payload не только в основном path, но и в close/reopen/logout/account-switch/context-entry paths.
4. Проверить, что U2 branch остаётся stacked на accepted U1; если lower stage изменится, остановиться до синхронизации основания.
5. Передать Business-Мире stable exact head и краткий source evidence. CI/acceptance не запускать и не анализировать.

Следующий агент после реализации U2: Business-Мира. U3 не начинать до coordinator PASS U2; merge не выполнять.

## Передача U2 (29.11.2026)

Stable implementation head: `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`, PR #406. Accepted U1 base `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` не изменён. Реализация, author source-check, точные основания локальных проверок и ограничения: [U2-RESULT.md](../stages/user-ai/U2-RESULT.md). U2-only actor correlation добавлен на верхней ступени, не исправляет и не переписывает accepted U1 branch; прежний headerless API contract сохранён. CI/acceptance не запускались и не анализировались Адой. Coordinator checkpoint ожидается; U3 не начат.


## U2 correction — coordinator HOLD

Business-Мира проверила U2 exact head `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**.

### U2-F01 — credential lifecycle route isolation

U2 global ConsultantProvider сейчас монтирует launcher/dialog на всех localized child routes, включая `sign-in`, `sign-up`, `forgot-password`, `reset-password`, `verify-email`, `resend-verification`.

Требуемая correction:

1. Исключить эти credential lifecycle/auth routes из Consultant launcher/dialog mounting.
2. Сохранить guest Consultant auth-gate на обычных forum surfaces.
3. Сохранить same-actor session-only store continuity на обычной forum/settings/locale navigation.
4. Не менять и не ослаблять существующий AUTH-02b fixture ради U2.
5. Проверить весь класс credential routes и их isolated/token-safe contracts, не только reset-password.

Причина относится к U2 shared-shell integration: на reset-password U2 guest dialog добавляет второй `a[href*="/sign-in?returnTo="]` рядом со штатным credential link. Это нарушает существующий browser contract. Исправление должно убрать лишнюю U2 surface на credential lifecycle pages, а не маскировать regression тестом.

### U2-F02 — прямой connected browser acceptance

Добавить bounded U2 connected Worker/Chromium acceptance, применимый к U2 paths и coordinator `run:acceptance`.

Проверить минимум:

1. guest gate на обычной forum page;
2. отсутствие launcher/dialog на credential lifecycle routes;
3. signed-in open/close/Finish;
4. same-actor route/locale continuity;
5. logout/account switch/revocation cleanup;
6. Search/topic/Help/Editor context boundary без raw Editor payload;
7. RTL/mobile native modal, Escape и focus return;
8. narrow/visual viewport reachability input/Send и применимый zoom/keyboard case.

Использовать local real Worker и canonical auth/DB path, без provider/inference.

### Self-check correction

1. Начать отдельный self-check с исходных U2 требований и обоих findings, а не только с внесённых строк.
2. Проверить direct и reverse consumers shared locale boundary, credential lifecycle routes, strict browser selectors/contracts и new workflow path filters.
3. Проверить, что U1 accepted branch не изменён и U2 остаётся stacked на `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.
4. Не использовать результаты coordinator CI как авторское доказательство; CI/acceptance не запускать и не анализировать.
5. После полного source-level correction check передать Business-Мире новый stable exact head и bounded diff evidence.

U3 не начинать до coordinator PASS U2; merge не выполнять.

## U2 correction handoff (29.11.2026)

PR #406, новый stable exact head `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`, предыдущий reviewed HOLD head `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`, accepted U1 base `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` неизменён. U2-F01/F02 implementation correction передана Business-Мире. Проверены exact diff, route inventory, strict AUTH-02b fixture preservation, layout/credential/store/context consumers, acceptance workflow wiring и синтаксис Python/JS/YAML/shell. [Evidence, решения и ограничения](../stages/user-ai/U2-RESULT.md). CI/acceptance не запускались и не анализировались Адой. Повторный coordinator checkpoint ожидается; U3 не начат.


## U2 correction 2 — coordinator HOLD

Business-Мира повторно проверила exact head `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**. U2-F01 закрыт; direct U2 acceptance добавлен, но полный PASS U2-F02 ещё не доказан из-за нового runtime blocker.

### U2-F03 — post-turn Escape/focus lifecycle

Direct U2 Chromium acceptance `46224127910` на exact head дважды завершился failure в одном месте: `tests/browser/user-ai-u2/check.py:287`, `close_panel(page)`. После completed Hebrew turn `page.keyboard.press("Escape")` не закрывает видимый desktop Consultant dialog. Business-Мира выполнила один diagnostic rerun failed job на том же SHA; он повторил failure на той же строке.

Correction requirements:

1. Гарантировать Escape-close после completed/error turn в real desktop Chromium.
2. Не менять acceptance на click Close и не добавлять искусственный focus перед Escape, скрывающий defect.
3. Учесть pending → completed focus lifecycle: submit может становиться disabled; исправление не должно красть focus, если пользователь сознательно ушёл на разрешённую background surface desktop nonmodal режима.
4. Добавить unit/source regression именно для post-send Escape/focus, а не только pre-send Escape.
5. Повторно проверить close/reopen/Finish, mobile modal Escape/focus return, route/locale continuity и error result как связанный focus lifecycle.

Connected evidence доказывает внешний симптом. Точный `document.activeElement` в момент failure не логировался; конкретная focus target **не проверена** и не должна выдаваться за установленный факт.

### U2-F04 — existing Owner dialog consumer после добавления Consultant dialog

SA05 run `46224127821` упал после успешных Owner/EN/RU/HE modal cases на `tests/browser/sa05/check.py:142`: unscoped `locator('dialog')` теперь разрешается одновременно в открытый `.owner-deactivation-dialog` и независимый closed `.consultant-panel`.

Correction requirements:

1. Не менять production Owner behavior и не ослаблять privacy assertion.
2. Bounded integration correction: Owner-specific assertions SA05 должны выбирать точный `.owner-deactivation-dialog` или эквивалентный точный role/name locator.
3. Сохранить проверку `SA05_PRIVATE_SQL_SECRET` и более позднюю проверку отсутствия именно Owner dialog; не заменять их общими/слабыми assertions.
4. Повторно найти весь класс generic `dialog` consumers; coordinator search нашёл unscoped `locator('dialog')` в SA05, но авторская проверка должна подтвердить весь актуальный source на новом head.
5. Не расширять correction на ChatGPT-control или Admin/Moderation AI.

### Состояние coordinator evidence

1. Main CI `46224128038` — полностью PASS.
2. AUTH-02b `46224127825` — PASS, поэтому U2-F01 CLOSED.
3. AP-10, AUTH-05, SA01, SA03, SA04-J12/K5, SA06, SA07, SA08, Topic Watch/Bookmarks, Own topic title, Personal Mute/Block — PASS на exact head.
4. Direct U2 acceptance `46224127910` — FAIL дважды на U2-F03.
5. SA05 `46224127821` — FAIL на U2-F04.
6. Active exact-head runs отсутствуют.

Эти CI/acceptance результаты принадлежат coordinator cycle и **не являются основанием авторской проверки Ады**.

### Обязательный self-check correction 2

1. Начать с полного U2 contract и findings F03/F04, а не только изменённых строк.
2. Проверить focus lifecycle до конечного browser consumer и все affected dialog selectors.
3. Убедиться, что accepted U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` не изменён и branch остаётся stacked.
4. Не запускать и не анализировать CI/acceptance.
5. После нового stable exact head обновить author evidence и передать Business-Мире bounded diff.

**Информация не проверена** до нового coordinator cycle: сценарии direct U2 acceptance после прежней точки F03, physical mobile OS keyboard и actual desktop zoom.

U3 не начинать до coordinator PASS U2; merge не выполнять.

## U2 correction 2 handoff (29.11.2026)

PR #406: stable exact head `e600b7ec34d71034752afa3ef9d661e9e1b2bb00` поверх HOLD head `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`; accepted U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` неизменён. Исправлены F03/F04 и обнаруженный при проверке последующих direct U2 сценариев avatar/name selector. Самостоятельная проверка: native Chromium reduced-DOM repro/fix, isolated strict TS focus block, проверка всех 16 SA05 selectors и всего correction diff, indexed dialog consumer search + полный scan изменённых файлов U1/U2. [Подробности и границы evidence](../stages/user-ai/U2-RESULT.md). CI/acceptance не запускались и не анализировались Адой; U2-F02 требует full coordinator PASS. Следующий агент — Business-Мира; U3 не начат.


## U2 correction 3 — coordinator HOLD

Business-Мира проверила exact head `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**.

### Что закрыто

1. U2-F01 — CLOSED: AUTH-02b `46262593735` PASS.
2. U2-F03 — CLOSED: direct U2 acceptance прошёл прежний Escape blocker и дошёл до actor-switch.
3. U2-F04 — CLOSED: SA05 `46262593948` PASS целиком.
4. Main CI `46262593797` — PASS; все generic/regression acceptance — PASS.

Эти coordinator результаты не использовать как основание авторской проверки.

### U2-F05 — fixture race на 409/401 response body

Current direct fixture `tests/browser/user-ai-u2/check.py::send` после `page.expect_response` безусловно делает `response.json()`.

В actor-switch scenario реальный Worker вернул ожидаемый 409. Production `requestConsultant` для 401/409 body не читает, возвращает revoked; panel затем штатно вызывает `revalidator.revalidate()`. Playwright упал при позднем `response.json()` с сообщением, что response body недоступен после navigation.

Это подтверждённый defect connected fixture. Production 409/revalidation path этим failure не опровергнут.

### Correction requirements

1. Устранить race чтения 409/401 body относительно app-triggered revalidation/navigation.
2. Не отключать/не задерживать production revalidation, не добавлять sleep/retry и не мокать response.
3. Если connected scenario обязан проверять exact JSON error body, захватить **реальный** Worker response до того, как navigation сделает body недоступным. Допустим другой bounded способ, если он не изменяет production timing/semantics.
4. Альтернатива допустима только при сохранении contract evidence: UI path проверяет status/headers/request и observable cleanup/identity outcome, а exact body проверяется отдельным real Worker/source contract.
5. Сохранить stale actor A → cookies actor B → real 409 → canonical actor-B UI/clean consultation.
6. Сохранить subsequent direct DB session deletion → real 401 → guest gate/private-state cleanup.
7. Сохранить поздний RTL/native modal/Tab/Escape/focus/reduced-height/CDP 2x сценарий.
8. Не ослаблять F03 Escape assertion и SA05 privacy/absence assertions.
9. Не менять production Consultant code без нового подтверждённого production defect.

### Обязательный self-check

1. Пройти весь direct-U2 fixture после correction по source flow, включая все call sites `send(... status=409/401)`.
2. Искать аналогичные response-body/navigation races во всём U2 fixture, не только строку 116.
3. Проверить, что correction не превращает real Worker response в mock и не скрывает actor/revocation outcome.
4. Проверить полный correction diff и неизменность accepted U1.
5. Не запускать и не анализировать CI/acceptance.
6. Передать Business-Мире новый stable exact head и source evidence.

**Информация не проверена** до нового coordinator cycle: поздние direct-U2 scenarios после прежней 409 точки, physical mobile OS keyboard и actual desktop zoom.

U3 не начинать до coordinator PASS U2; merge не выполнять.


## U2 correction 4 — единый пакет после полного coordinator re-review

Предыдущий раздел **U2 correction 3 / F05-only superseded**. Не исправлять F05 изолированно и не передавать очередной head после одного локального finding.

Business-Мира после замечания владельца повторно проверила **весь U2 result** на exact head `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`: все 19 U2 files, весь U2 contract, actor/session lifecycle, credential boundary, context entries, dialog/focus consumers, persistence, CSS/viewport и direct Chromium fixture до конца. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Активный единый correction package: **U2-F05 + U2-F06 + U2-F07**.

### U2-F05 — response-body race в direct fixture

1. `send` безусловно читает `response.json()` и для 409/401.
2. Production client на 401/409 использует status → revoked → штатная `revalidator.revalidate()`.
3. На real 409 Playwright потерял body после navigation/revalidation.
4. Устранить race fixture без изменения production timing, sleep/retry или mocked response.
5. Сохранить real stale-actor 409, canonical actor-B outcome и real DB-revoked 401. Если exact JSON error body нужен как evidence, получить его безопасным real-Worker способом, не конфликтующим с UI revalidation.

### U2-F06 — cross-tab/window identity freshness

PLAN требует очистку consultation на logout/account switch. Текущий provider имеет только `visibilitychange`; он сначала `invalidateObservation(false)`, который удаляет cards/pending, но сохраняет turns/draft/consultation/actor, и только затем asynchronously revalidates canonical identity. Отдельного window-focus/auth-session refresh нет. Direct fixture также сейчас сохраняет stale A text после cookie switch A→B до следующего Consultant POST/409.

Исправить весь класс:

1. При возврате/фокусе tab/window и поддерживаемом cross-context auth change начать canonical identity refresh.
2. Пока refresh не завершён, старые actor-specific turns/draft/result не должны быть видимы и отправляемы.
3. Если canonical actor **и active auth-session continuity** после refresh подтверждены — вернуть/сохранить ту же in-tab consultation.
4. Если logout или actor изменился — очистить private consultation до отображения новой identity. Logout → повторный login того же actor также считается разрывом session lifecycle и не должен автоматически восстанавливать старую consultation.
5. Тот же freshness boundary должен закрывать stale protected cards при внешнем permission downgrade: на return/focus старые privileged results скрываются до canonical authorization refresh.
6. Не использовать localStorage/cookie transcript и не передавать private text через межвкладочный канал.
7. Добавить source/unit tests и direct shared-cookie browser scenarios:
   - actor A consultation → logout в другом page/window → возврат/фокус исходного → A canary отсутствует до нового Consultant action;
   - A → B в другом page/window → то же требование;
   - logout → новый login того же A → старая consultation не восстанавливается;
   - same active session/actor background→return → consultation сохраняется;
   - same actor permission downgrade → stale privileged card исчезает после canonical refresh.
8. Не требовать отправки нового Consultant POST для обнаружения stale actor.

### U2-F07 — direct acceptance не должен прекращать весь review на первом failure

Текущий `check.py` — одна последовательная outer try: guest → desktop → context → logout → actor-switch → 401 → mobile/RTL. Первый assert завершает script и скрывает независимые поздние группы. Именно так F03 затем F05 блокировали остальные проверки.

Исправить harness:

1. Разделить на независимые группы или jobs минимум:
   - guest/credential isolation + Sign in/Register EN/RU/HE;
   - signed-in persistence/context с continuity Search → topic → Help/Editor → Settings → locale;
   - logout;
   - actor-switch + real 409;
   - independently seeded DB session revocation + real 401;
   - mobile/RTL/viewport.
2. Failure зависимых шагов может остановить только свою группу; остальные независимые группы должны выполниться. 409 и 401 не связывать одной зависимой цепочкой.
3. Каждая группа получает собственный page/context/account/session fixture либо явно восстанавливает preconditions.
4. Signed-in/identity coverage включает permission downgrade и удаление stale privileged cards после canonical refresh.
5. Собрать все group failures с labels/evidence и завершать workflow failure после выполнения всех доступных независимых групп.
6. Assertions не ослаблять; Worker, PostgreSQL, native auth и Chromium остаются реальными.
7. F05 correction встроить в новую структуру так, чтобы 409/401 failure не мог скрыть mobile/RTL results.

### Что уже закрыто и не переписывать без нового основания

1. U2-F01 — CLOSED.
2. U2-F03 — CLOSED.
3. U2-F04 — CLOSED.
4. Accepted U1 branch не изменять.
5. Не добавлять U3 retrieval/provider/migrations/production scope.
6. Не затрагивать ChatGPT-control и Admin/Moderation AI.

### Обязательная авторская проверка перед следующим handoff

1. Начать новый self-check с **полного U2 contract**, а не списка внесённых строк.
2. Проверить все прямые и обратные consumers identity/session/focus/dialog/context/test-harness изменений.
3. Искать весь класс аналогичных cross-tab identity races и fail-fast verification gaps, не останавливаться на F05/F06/F07.
4. Проверить весь direct fixture по source path до последней mobile/RTL группы и убедиться, что ранний failure больше не скрывает поздние независимые проверки.
5. Зафиксировать единый список всех найденных source defects и исправить их **до одного** handoff.
6. CI/acceptance не запускать и не анализировать.
7. Передать Business-Мире один stable exact head и source evidence только после завершённого полного self-check.

**Информация не проверена** до следующего coordinator cycle: physical mobile OS keyboard и literal desktop browser zoom; automation может использовать documented viewport/reflow + CDP proxy evidence.

U3 не начинать до coordinator PASS U2; merge не выполнять.

## U2 correction F05/F06/F07 handoff — 29.11.2026

PR #406 stable exact head `e02b26a00d668bb0c1561df87b05350e5eace806`; previous HOLD `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`; accepted U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` unchanged. Единый пакет реализован: status-only error fixture + separate real DTO check; canonical session continuity/refresh gate, supported auth notifications, no stale private rendering/send; 15 isolated browser groups with aggregate results. Дополнительно исправлены defer/open focus, obsolete refresh cleanup, context projection и narrow native dialog edge Tab. [Source/isolated evidence and limitations](../stages/user-ai/U2-RESULT.md). CI/acceptance не запускала и не анализировала. Full project and browser integration ещё не подтверждены. Business-Мира проводит полный coordinator review; U3 не начат.


## U2 correction 5 — F08 + F06 connected proof

Business-Мира завершила полный coordinator cycle на exact head `e02b26a00d668bb0c1561df87b05350e5eace806`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**.

### Что закрыто фактически

1. **U2-F05 CLOSED.** Direct `stale-409` и `revoked-401` groups PASS на real Worker/auth/DB. UI path больше не теряет body, потому что 401/409 status-only; exact DTO проверен отдельным real request.
2. **U2-F07 CLOSED.** Direct suite выполнил все 15 independent groups и агрегировал failures в конце; поздний `mobile-rtl-viewport` PASS даже после пяти failures.
3. Main CI `46269407991` полностью PASS.
4. Все generic/regression acceptance на exact head PASS.
5. Full coordinator source review correction + всего U2 result не подтвердил нового production blocker.

Эти coordinator результаты не являются основанием author self-check.

### U2-F06 — source correction не опровергнута, connected evidence не получен

Пять groups должны были проверить cross-context freshness:

- logout;
- actor A → B;
- logout → login same actor/new session;
- same active session return;
- permission downgrade.

Все пять упали **до своих различающихся transitions** в общем helper `other_page`.

### U2-F08 — invalid connected focus precondition

Все пять failures имеют одну точку:

`tests/browser/user-ai-u2/check.py:533`

```python
page.wait_for_function("!document.hasFocus()")
```

Current driver делает `Emulation.setFocusEmulationEnabled(false)` и `bring_to_front()` второй page, затем требует, чтобы исходная page обязательно дала `document.hasFocus() === false`. В actual connected headless Chromium это precondition не наступает; каждая group ждёт timeout. Поэтому дальнейшие auth/permission assertions не исполняются.

Это подтверждённый defect **acceptance driver**, а не подтверждённый production defect.

### Correction requirements

1. Не менять production Consultant freshness/session code без нового runtime evidence.
2. Устранить зависимость от недоказанного `!document.hasFocus()` precondition либо выбрать другой browser primitive, который в CI реально воспроизводит production focus/visibility lifecycle.
3. Не использовать ручной `window.dispatchEvent("blur"/"focus"/"visibilitychange")` и не вызывать internal freshness functions напрямую в connected acceptance.
4. Сохранить реальные pages/shared cookies/Worker/PostgreSQL/native auth.
5. Cross-context auth groups должны реально дойти до:
   - sign-out other page → original old canary скрыт, guest gate после canonical refresh, zero Consultant turn;
   - A→B → old A state скрыт, B identity + fresh consultation;
   - logout→login same A/new session → old consultation не восстанавливается.
6. Same-session return должен подтвердить preservation consultation при canonical same binding.
7. Permission downgrade должен подтвердить скрытие old protected card до next turn и отсутствие privileged result после canonical refresh.
8. Пять groups остаются независимыми и не могут скрывать друг друга.
9. Сохранить все 10 PASS groups и строгие F05/F07/credential/context/mobile assertions без ослабления.
10. После correction выполнить **полный author self-check всего U2 result**, включая reverse consumers auth/session/cache/focus и весь direct fixture до конца; первый найденный source issue не завершает self-check.
11. CI/acceptance не запускать и не анализировать.
12. Передать Business-Мире один stable exact head + source evidence только после завершения всего self-check.

**Информация не проверена** до следующего coordinator run: actual F06 cross-context outcomes, physical mobile OS keyboard и literal desktop browser zoom.

U3 не начинать до coordinator PASS U2; merge не выполнять.

## U2 correction F08 handoff — 30.11.2026

PR #406 stable exact head `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`; previous HOLD `e02b26a00d668bb0c1561df87b05350e5eace806`; accepted U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712` unchanged. Исправлен общий F08 driver: headed Chromium под Xvfb только для пяти cross-context groups, обе страницы создаются до seed приватной консультации, реальный tab/window focus transfer и native gate assertions. Production code, all other groups and canonical auth/DB paths unchanged. Полный exact-blob Python compile и workflow YAML/bash parse PASS; 10/10 native reduced-DOM probes PASS; actual run_group isolated failure/cleanup aggregation PASS. [Полный author evidence и ограничения](../stages/user-ai/U2-RESULT.md). F06/F08/F02 connected closure остаётся за Business-Мирой. Ада CI/acceptance не запускала и не анализировала. U3 не начат.


## U2 correction 6 — F08 correction 2 + F06 connected proof

Business-Мира завершила checkpoint 5 на exact head `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**.

### Фактический coordinator evidence

1. Main CI `46512751814` полностью PASS.
2. Direct U2 выполнен **дважды**: `46512749445` (#7) и `46512777514` (#9).
3. Каждый run выполнил все 15 groups.
4. В обоих runs те же 10 groups PASS: guest EN/RU/HE, desktop lifecycle, context entries, continuity, logout-local, stale-409, revoked-401, mobile-rtl-viewport.
5. В обоих runs те же 5 groups FAIL: cross-context logout/switch/same-actor-relogin/same-session + permission downgrade.
6. Все 10 failure instances — один timeout в `background_original`, candidate line 552:
   `page.wait_for_function("!document.hasFocus()", polling=50)`.
7. Failure происходит до sign-out/switch/relogin/permission mutation. F06 connected outcome поэтому не проверен.
8. F05/F07 остаются CLOSED.
9. AP-10 duplicate `#1822` дал local Worker `ECONNRESET`, но same-head AP-10 `#1820` full PASS; production/AP-10 code candidate не менял.

Coordinator CI/acceptance не является author evidence.

### Причина F08 уточнена по primary docs

Актуальные primary sources:

- https://playwright.dev/python/docs/pages
- https://playwright.dev/python/docs/api/class-page#page-bring-to-front
- https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setFocusEmulationEnabled

Playwright документирует multiple Pages как independently focused/active; `bring_to_front` activates tab, но не задаёт контракт, что другая Page должна вернуть `document.hasFocus() === false`. Candidate отключил experimental CDP focus emulation, однако actual runner дважды подтвердил, что required cross-page `hasFocus` transition не возникает.

Следовательно прежний подход исправлять ещё одной вариацией `bring_to_front` не использовать.

### Correction requirements

1. Не менять production Consultant/session freshness code без нового runtime evidence.
2. Полностью убрать cross-page `document.hasFocus() === false` как acceptance precondition/доказательство.
3. **Auth cases** — logout, A→B, same-actor relogin:
   - реальные sibling page/window и shared cookies;
   - native sign-out/sign-in;
   - реальный constant BroadcastChannel auth notification;
   - original old canary/private controls должны закрыться и canonical identity обновиться без нового Consultant POST;
   - не требовать blur/focus для самого auth signal path.
4. **Same-session return** и **permission downgrade**:
   - BroadcastChannel auth signal отсутствует, поэтому нужен реальный browser/OS lifecycle trigger;
   - passive test instrumentation может только слушать реальные `blur`/`focus`/`visibilitychange` и проверять `event.isTrusted`;
   - до canonical refresh Consultant gate должен фактически стать refreshing/private question скрыта;
   - manual `window.dispatchEvent`, internal freshness handler и fake auth запрещены.
5. Если сохраняется headed Chromium/Xvfb, использовать actual OS/window activation primitive либо иной browser primitive, который на доступной среде действительно генерирует trusted lifecycle event. `page.bring_to_front` alone больше не принимать.
6. Same active session после return: consultation ID/turns/draft сохраняются, старые cards не считаются свежими.
7. Permission downgrade: privileged card исчезает до следующего turn; next real result не содержит admin feature/href.
8. Пять cross-context groups остаются независимыми; failure одной не скрывает остальные.
9. Сохранить все 10 PASS groups, F05 409/401, F07 aggregation, credential/context/mobile strict assertions без ослабления.
10. Выполнить полный author self-check всего U2 result и direct fixture до конца; искать опровержения собственного решения.
11. CI/acceptance не запускать и не анализировать.
12. Передать один stable exact head Business-Мире только после завершённой self-check.

**Информация не проверена** до следующего coordinator run: actual F06 outcomes, physical mobile OS keyboard и literal desktop zoom.

U3 не начинать; merge не выполнять.

## U2 correction 6 handoff — 30.11.2026

Second F08 correction published in #406 at `8eb76fe66c263359ad95aca5f8599c171d1f1a04`; parent checkpoint-5 HOLD `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`, accepted U1 unchanged. Three auth groups via real BroadcastChannel/shared-cookie/native UI, two lifecycle groups via actual Openbox-managed Chrome minimize/restore and no-defaults CDP default context. All 15 groups retained, production unchanged. Source self-check + isolated native raw CDP 10/10 and BC reduced-DOM 6/6, changed Python blocks and workflow syntax, independent cleanup/failure aggregation checked. [Author evidence and explicit limitations](../stages/user-ai/U2-RESULT.md). F06/F08/F02 remain OPEN pending Business-Мира's full checkpoint. CI/acceptance not launched or analyzed by Ada. U3 blocked.


## U2 correction 7 — F09 + remaining F06 connected proof

Business-Мира завершила checkpoint 6 на exact head `8eb76fe66c263359ad95aca5f8599c171d1f1a04`. [Coordinator review](../stages/user-ai/U2-REVIEW.md)

Решение: **HOLD**.

### Coordinator evidence

1. Main CI `46521049739` — full PASS.
2. Все generic/regression acceptance на exact head — PASS.
3. Direct U2 `46521048666` выполнил все 15 independent groups.
4. 13 groups PASS, включая три auth cross-context cases: logout, A→B switch, logout→login same actor/new session.
5. FAIL только `cross-context-same-session` и `permission-downgrade`.
6. Обе падают до native hide/restore на `tests/browser/user-ai-u2/check.py:224`:
   `assert not current.pages and not current.service_workers`.
7. F05/F07 остаются CLOSED. F06 auth-notification часть доказана; same-session/permission-downgrade всё ещё не проверены.
8. Production U2 и accepted U1 candidate не менял.

Coordinator CI/acceptance не использовать как author evidence.

### U2-F09 — native default-context invariant шире цели проверки

`native_chromium()` уже передаёт browser после проверки одного default context и отсутствия pages. Затем `context(..., browser_instance)` снова требует одновременно zero pages и zero service workers. На runner обе native groups стабильно валятся на объединённом assertion.

**Информация не проверена:** какая именно subcondition false в момент line 224; current group evidence не логирует отдельно page/service-worker state.

Для security/network цели acceptance существенно другое:

1. Не должно быть Vico/app-origin page до test navigation.
2. Не должно быть Vico/app-origin service worker/controller, который может перехватывать app traffic.
3. Browser-internal service worker не равнозначен Vico-origin interception.
4. Safe internal/blank startup page можно обрабатывать только явно; arbitrary HTTP(S) startup page нельзя молча игнорировать.

Primary Playwright docs:
- https://playwright.dev/python/docs/service-workers
- https://playwright.dev/python/docs/api/class-browsercontext

### Correction requirements

1. Production Consultant/session code не менять без нового runtime evidence.
2. Разделить page и service-worker preconditions; diagnostic evidence должно показывать sanitized reason без private/session data.
3. Existing pages:
   - reject Vico-origin и arbitrary external HTTP(S) page before scenario;
   - safe blank/internal Chrome startup page, если присутствует, закрыть/нормализовать детерминированно и проверить, что context после этого пригоден для test page.
4. Existing/new service workers:
   - reject любой worker с Vico base origin;
   - не валить группу только из-за browser-internal/non-Vico worker;
   - listener должен фильтровать по relevant origin, а не записывать любой Chrome worker как page error.
5. После `document(page, "/en/search")` подтвердить отсутствие Vico service-worker controller/registration и отсутствие app response `from_service_worker`.
6. External request guard, same-origin network observation и zero unsolicited Consultant turn должны сохраниться.
7. Сохранить native Chrome + Openbox + Xvfb + no_defaults + real minimize/restore; не возвращаться к Playwright `bring_to_front`/cross-page hasFocus.
8. `cross-context-same-session` должен доказать hide gate → trusted visible return → canonical refresh → same binding/consultation/turns/draft, cards invalidated.
9. `permission-downgrade` должен доказать hide gate → DB downgrade → trusted return/revalidation → no admin card/link → next real result без admin feature/href.
10. Все 15 groups остаются independent; 13 текущих PASS groups не ослаблять.
11. Полный author self-check всего U2 result и direct fixture до конца; искать весь класс page/service-worker assumptions, не только line 224.
12. CI/acceptance не запускать и не анализировать.
13. Передать один stable exact head Business-Мире после завершения всего self-check.

**Информация не проверена** до следующего coordinator run: final native same-session/downgrade outcomes, physical mobile OS keyboard и literal desktop zoom.

U3 не начинать; merge не выполнять.

## U2 correction 7 handoff — 01.12.2026

F09 correction published #406 at `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`, previous HOLD `8eb76fe66c263359ad95aca5f8599c171d1f1a04`; accepted U1 unchanged. New explicit startup-page/app-origin SW guard, controller/registration/response checks and sanitized evidence; all 15 groups preserved. Full exact-blob Python compilation of all three files, 39 isolated assertion checks, two actual default-context startup normalizations and independent aggregation/cleanup PASS. [Author evidence and limits](../stages/user-ai/U2-RESULT.md). Actual remaining F06/F08/F09/F02 connected proof pending Business-Мира; local browser policy/older Playwright constrain runtime evidence. CI/acceptance not launched/analyzed. U3 blocked.


## U2 PASS / U3 active — retrieval and source lifecycle

Business-Мира приняла U2 на exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`. [U2 review](../stages/user-ai/U2-REVIEW.md)

U2:

1. main CI `46530422211` — PASS;
2. direct U2 `46530421977` — PASS all 15 groups;
3. all exact-head regression acceptance — PASS;
4. U2-F01–F09 CLOSED;
5. #406 остаётся промежуточным draft, не merge.

### Активный U3

PR: **#410**  
Branch: `feature/user-ai-u3`  
Accepted base: U2 `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`  
Empty setup head: `4a689abd47610961b213e8cc05f71f53bfb9504f`

Реализовать полный bounded U3 из принятого `stages/user-ai/PLAN.md`:

1. Узкие canonical projections/readers форума для retrieval. Не использовать `readTopicPage` как безлимитный LLM/retrieval reader.
2. Derived source/index schema в существующей PostgreSQL web-БД с forward-compatible migration, Drizzle metadata/manifest и точными migrator/web grants.
3. Source generation/version lifecycle: create/edit текущего title/post, source-locale revisions, tags, best answer, visibility/hide/restore; stale derived row не может считаться current.
4. Hide делает semantic derived source непригодным немедленно; restore остаётся доступен lexical path сразу и становится semantic-current только после корректной regeneration.
5. Bounded lease/claim/cleanup и backfill/reconcile без зависимости publish/edit/hide от AI availability; late worker не должен оживить stale generation.
6. Lexical/fallback Search/Help foundation для отсутствующего/невалидного derived evidence.
7. Fake/mock provider boundary только для архитектуры/тестов. Никаких Workers AI, external provider calls, paid resources или secrets.
8. Current public visibility/revision/permission semantics сохраняются; hidden/private/draft/service records не попадают в projection/index.
9. Backfill и lifecycle acceptance должны работать на disposable PostgreSQL 17 и проверять create/edit/hide/restore/best-answer, stale/late completion, lease expiry/cleanup и bounded batches.

### Не входит

1. U4 hybrid Search + Consultant discovery wiring.
2. U5 embeddings/generation/Workers AI.
3. U6 production rollout/resources/secrets.
4. Persistent consultation transcript.
5. ChatGPT-control и Admin/Moderation AI.

### Обязательная авторская проверка U3

1. Проверить весь U3 result относительно accepted U2 base, а не только новые файлы.
2. Полностью проверить migrations, Drizzle metadata, structural manifest, web/migrator privileges и rollback/fail-closed behavior.
3. Проверить все write lifecycle entry points, которые могут менять source generation/signature: create/edit/hide/restore/tags/best-answer и применимые Help/admin paths.
4. Проверить direct и reverse consumers canonical projection readers; исключить hidden/stale/current-revision bypass.
5. Проверить concurrency: lease ownership, late completion, generation mismatch, cleanup/retry и crash recovery.
6. Проверить bounded backfill/reconcile и отсутствие unbounded full-table work в request path.
7. Проверить provider boundary: только fake/mock; никакого external egress/inference.
8. Искать весь класс defects и основания для опровержения, не останавливаясь на первом finding.
9. Исправить все найденные source defects одним author cycle.
10. CI/acceptance не запускать и не анализировать.
11. После полного self-check передать Business-Мире один stable exact head #410 и author evidence.

U4 не начинать до coordinator PASS U3; merge не выполнять.


## U3 correction 1 — public retrieval projection privacy

Business-Мира завершила U3 checkpoint 1 на exact head `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`. [Coordinator review](../stages/user-ai/U3-REVIEW.md)

Решение: **HOLD**.

### Full checkpoint evidence

1. Reviewed all 43 U3 changed files and the complete relevant source classes: projection/document/index, migration/schema/manifest/grants, trigger/writer closure, lifecycle, lease/CAS, stale fencing, backfill/cleanup, Help/Search fallback and fake-provider boundary.
2. Actual PostgreSQL 17 + pgvector database job PASS.
3. Database Vitest: 125 files / 2016 tests PASS.
4. `forum-retrieval-index.test.ts`: 13/13 PASS.
5. `forum-retrieval-source.test.ts`: 3/3 PASS.
6. Production schema manifest parity, runtime privilege probes, split-authority web relation provisioning and Worker smokes PASS.
7. All actually running exact-head generic/regression acceptance PASS.
8. Main checks was not clean:
   - initial attempt: one `app/settings/shell.test.tsx` timing failure;
   - one same-head diagnostic rerun: Settings passed 9/9, but one different `app/forum/content-generation-navigation.test.tsx` timing failure;
   - both affected test and production blobs are unchanged from accepted U2.
   These are not assigned as U3 source corrections. Do not touch unrelated code without new causal evidence.
9. Because Test failed, downstream Build/UI preview/migration metadata/Drizzle parity in the checks job were skipped. Business-Мира will require the normal full checks chain on the correction head.

Coordinator CI/acceptance is not author evidence.

### U3-F01 — OPEN

`db/forum-retrieval-source.ts` currently puts:

```ts
moderationStatus: "needs-review" | "outdated" | null
```

into `PublicRetrievalSource.posts[]`, directly from `forum_posts.solution_moderation_status`.

Canonical public behavior already proves the boundary:

1. `outdated` is ordinary-public;
2. `needs-review` is hidden from ordinary public readers;
3. `needs-review` is shown only with solution-moderation permission.

See existing `app/forum/public-read.test.tsx` and `app/forum/views.tsx`.

The current U3 document builder does not use this property and no external provider exists yet, so this is not evidence of current external egress. It is nevertheless a defect in the object explicitly defined as `PublicRetrievalSource`, and would carry protected moderation state into later U4/U5 consumers.

### Correction requirements

1. Keep the retrieval source strictly ordinary-public.
2. `needs-review` must never cross the public retrieval projection boundary.
3. Preferred bounded fix: remove `moderationStatus` from `RetrievalSourcePost` and from the SQL JSON projection entirely, because no current U3 consumer uses it.
4. If a moderation-derived public property is retained for a demonstrated U3 reason, it may only contain state visible to an ordinary public reader; protected `needs-review` must be removed before constructing `PublicRetrievalSource`.
5. Add a real PostgreSQL integration regression:
   - seed a public topic/answer;
   - set solution moderation to `needs-review`;
   - read `readPublicRetrievalSources`;
   - prove protected moderation state is absent from the returned/serialized projection;
   - prove `buildRetrievalIndexDocument` input also contains no protected state.
6. Preserve canonical public `outdated` UI behavior and all existing moderation authorization. Do not weaken or alter those features.
7. Re-audit all fields emitted by `readPublicRetrievalSources` against ordinary-public visibility; search the whole DTO/query, not only the known property.
8. Recheck `sourceSignature`, `inputDigest`, index reuse/currentness and tests for accidental dependence on the removed field.
9. Preserve the already reviewed migration, trigger invalidation, lease/CAS, stale fencing, bounded backfill/cleanup, lexical fallback and fake-provider-only boundaries unless the correction genuinely requires a related change.
10. Do not change unrelated Settings/content-generation tests or production code to chase the two different CI timing failures.
11. Do not add U4 hybrid/semantic orchestration or U5 real provider behavior.
12. Do not change production role memberships or perform production migration.
13. Full author self-check of the entire U3 result on the new head, not just F01; collect/fix all source defects before handoff.
14. CI/acceptance не запускать и не анализировать.
15. Передать Business-Мире один stable exact head #410.

### Production prerequisite outside this correction

**Информация не проверена:** может ли current production `vico_forum_migrator` с фактическими Neon memberships выполнить first-time `CREATE EXTENSION vector`.

Не расширять privileges и не делать production action в U3. Это отдельный production/U6 prerequisite.

U4 не начинать; merge не выполнять.


## U3 correction 1 superseding addendum — F01 + F02

This addendum supersedes the earlier F01-only correction assignment on the **same** reviewed exact head `76dd67c111e38080c2527a0e6b4752f4c7df8c0a`.

Business-Мира completed another exact-head coordinator cycle after the first HOLD record. The new evidence changes the classification of the existing content-generation navigation test: it is now reproducible and is part of the bounded correction package.

### Current HOLD package

1. **U3-F01 — public retrieval projection privacy**
   - `PublicRetrievalSource.posts[].moderationStatus` can contain protected `needs-review`;
   - actorless public retrieval must not expose that moderation-only fact;
   - preferred correction: remove `moderationStatus` from the retrieval source/SQL projection because no current U3 consumer uses it;
   - add real PostgreSQL regression proving `needs-review` is absent from returned/serialized source and embedding input;
   - preserve ordinary-public `outdated` UI semantics and all existing moderation authorization;
   - re-audit the whole retrieval DTO/query for any other permission-only/internal fields;
   - recheck source signature/input digest/index reuse/currentness after correction.

2. **U3-F02 — content-generation navigation test synchronization**
   - exact same test `app/forum/content-generation-navigation.test.tsx > does not attach an old page in-flight result to the newly navigated page` failed again on fresh coordinator CI `46555309004`;
   - same observable failure: new topic's `translationRequesting` is absent at the synchronous assertion after resolving the old topic promise;
   - this now reproduces twice on the unchanged U3 head;
   - U3 does not change `content-generation-controls.tsx` or this test, so do **not** change production behavior from this evidence;
   - after topic-2 action submission is observed, explicitly wait until topic-2 `translationRequesting` is committed to the rendered DOM;
   - resolve the old topic-1 promise using supported RTL/Vitest async synchronization (`act` / rendered-state wait), not a single bare `Promise.resolve()`;
   - preserve the original race contract: old `translationUnavailable` must never appear on topic 2, topic-2 requesting remains until its own result, then topic-2 `translationPending` appears;
   - no skipped test, arbitrary sleep, removed assertion or production workaround;
   - inspect the complete navigation test file for the same callback-vs-render synchronization assumption.

### Current coordinator evidence

1. Full 43-file U3 source review completed before CI; no other confirmed U3 production defect.
2. Main checks: migration-history guards, Lint and Typecheck PASS; Test FAIL on F02.
3. Current database job PASS fully on real disposable PostgreSQL 17 + pgvector.
4. Database Vitest: 125 files / 2016 tests PASS; U3 retrieval index/source integration PASS.
5. Production schema manifest parity, runtime privilege probes, split-authority provisioning and Worker smokes PASS.
6. All actually executing exact-head generic/regression acceptance PASS; no active runs.
7. Because Test fails first, Build/UI preview/migration metadata/Drizzle parity in main checks are not yet proven on this head; Business-Мира requires full normal CI PASS on the correction head.

### Author self-check after correction

1. Review the entire U3 result relative to accepted U2, not only F01/F02 patches.
2. Recheck migration/schema/manifest/grants, trigger/writer closure, lifecycle, lease/CAS/stale fencing, backfill/cleanup, lexical fallback and fake-provider-only boundary.
3. Verify F01 with real/source-level PostgreSQL fixture changes available to the author; do not claim coordinator connected evidence.
4. Verify F02 test synchronization preserves the substantive old-response isolation semantics.
5. Re-search all public retrieval DTO fields and the whole navigation test file for same-class defects.
6. Do not add U4/U5 behavior or external provider egress.
7. Do not change production role memberships or perform production migration.
8. CI/acceptance не запускать и не анализировать.
9. Handoff one stable exact head #410 only after the complete source self-check.

**Информация не проверена:** whether the actual production `vico_forum_migrator` role can perform first-time `CREATE EXTENSION vector`; this remains an external production/U6 prerequisite, not a correction action.

U4 не начинать; #410 не merge.

## U3 correction 2 assignment — U3-F03

Business-Мира checkpoint 2 reviewed #410 exact head `83cf92398ffb644b1345f1e97aca6d8e582036d9` and remains **HOLD**.

Coordinator evidence:
1. F01 corrected source boundary is accepted at source level; real PG17+pgvector regression executes successfully.
2. Database job PASS: 125/125 files, 2017/2017 tests; retrieval-index 14/14, retrieval-source 3/3.
3. F02 source correction remains test-only with production unchanged, but main React/Vitest suite is not reached.
4. Both main CI runs `46566269799` and `46566292393` fail deterministically at Typecheck:
   `tests/database/forum-retrieval-index.test.ts(215,65): TS2339 Property 'solutionModerationStatus' does not exist on type 'ForumThreadPost'.`
5. Cause: `readTopicPage().posts` is intentionally `ForumVisibleThreadPost | ForumHiddenThreadPost`; `find(post => post.id === answerId)` does not narrow away the hidden tombstone.

### Correction

1. Fix only the test contract: explicitly narrow the found answer to a visible post before accessing `solutionModerationStatus`, or use an equivalent type-safe assertion preserving the same proof.
2. Do not widen `ForumThreadPost`, add moderation fields to hidden tombstones, weaken TypeScript, or modify `readTopicPage`, moderation production code or UI for this compiler error.
3. Preserve the canonical Help moderation writer and explicit proof that `needs-review` was stored before asserting it is absent from retrieval source/serialization/document/provider/index evidence.
4. Re-audit the entire added F01 regression for other visible-only property accesses without narrowing; do not stop at line 215.
5. Re-run the complete U3 source-level author self-check against accepted U2 and correction head; hand off one stable exact head.
6. CI/acceptance not launched or analyzed by Ada.

U4 blocked; #410 no merge; no production/provider action.

## U3 correction 2 — handoff (01.12.2026)

U3-F03 исправлен test-only в #410 на stable exact head `d4be17cf363587c5fe31dffc5db0d648cebcc983`, accepted U2 `54d40d5bf052da48a24ae8c593f4fd0ff16563c9` сохранён. Explicit missing/hidden guard, actual canonical Help-writer proof and full F01/F02 assertions preserved. Whole-U3 source re-audit + exact trees and strict TS red/green + 8/8 isolated runtime cases complete; additional confirmed source defects not found. [Author result and explicit limits](../stages/user-ai/U3-RESULT.md). CI/acceptance не запускала и не анализировала. Следующий владелец — Business-Мира, checkpoint 3. U4 blocked; no merge/production/provider action.

Урок F03: проверять фактический discriminated union нового теста, включая optional discriminator, missing/hidden negative cases и return type canonical reader, а не ограничиваться синтаксической транспиляцией или неполными stubs.


## U3 coordinator PASS / U4 assignment — 01.12.2026

Business-Мира приняла U3 на exact head `d4be17cf363587c5fe31dffc5db0d648cebcc983`. [Coordinator review](../stages/user-ai/U3-REVIEW.md)

U3-F01–U3-F03 CLOSED. Main CI `46646202176` full PASS: checks + database; 257/257 project test files / 3440/3440 tests, real PG17+pgvector 125/125 files / 2017/2017 tests, retrieval-index 14/14, retrieval-source 3/3, build/Drizzle/schema/privileges PASS. Все actually executing connected acceptance PASS, active/failing exact-head runs отсутствуют. #410 остаётся intermediate draft и не merge.

### U4 activated

PR: **#414**  
Branch: `feature/user-ai-u4`  
Base: accepted U3 `d4be17cf363587c5fe31dffc5db0d648cebcc983`  
Setup head: `af2a47b485bd6217c7253a08080aa05e3b469c6f`  
Initial changed files: 0.

### Реализовать

1. Один shared hybrid retrieval orchestration path для ordinary Search, Help и Consultant discovery.
2. Canonical lexical Search/Help сохранить как baseline/fallback; retrieval outage/invalid semantic evidence не ломает lexical.
3. Bounded deterministic lexical+semantic fusion по canonical topic ID; exact lexical signals сохраняют приоритет, слабые semantic-only matches не используются как padding.
4. Consultant: до 3 current public topic cards. Search: более полная bounded выдача, не ограниченная Consultant cap.
5. Перед output всегда rehydrate/revalidate current public topic/revisions/evidence; hidden/stale/invalid candidate fail-closed.
6. Card reason только из реально проверенного title/tag/visible excerpt/best-answer evidence; никаких model-generated причин.
7. Help hybrid не расширяет canonical Help corpus.
8. Editor placement/tags/title suggestions подключить через существующий Consultant panel и bounded typed context; raw draft/body, attachments, arbitrary DOM и protected/private data не отправлять в shared retrieval.
9. Сохранить U1 disclosure/session/navigation и U2 consultation lifecycle; AI не получает write authority.
10. Query/embedding provider в U4 — только fixture/mockable boundary. Никакого Workers AI/external provider/paid fallback/secrets/production activation.
11. Не включать U5 grounded generation, U6 rollout и задачи №1/#3.

### Обязательная авторская проверка U4

1. Проверить весь U4 diff относительно accepted U3 и все reverse consumers.
2. Search: exact title/tag/code token, visible reply, solved/unsolved, long result set, semantic-only threshold, no-hit и lexical-only fallback.
3. Help: exact corpus restriction, duplicate/similar entry semantics и fallback.
4. Consultant: max 3, current visibility, truthful reason/link, no weak padding, stale/hidden removal.
5. Editor: placement/tag/title typed context без raw draft/body/attachments и без обхода existing panel/session/disclosure.
6. Ranking/fusion: deterministic ordering/tie-break, dedupe by canonical topic id, explicit counterexamples where lexical must win.
7. Currentness: mutation/hide/revision/best-answer after index readiness cannot leak stale card/reason.
8. Privacy: shared query/evidence context не содержит moderation-only, staff/private/account/session data.
9. Stage boundary: no real provider egress, Workers AI, secrets, cron/production resources, paid fallback or U5 generation.
10. Не считать набор позитивных примеров полной проверкой: искать тот же класс defects по всем U4 surfaces; исправить всё найденное одним author cycle.
11. CI/acceptance не запускать и не анализировать.
12. Handoff Business-Мире одного stable exact head #414 только после полного source self-check.

U5 blocked; #414 no merge.

**Информация не проверена:** production first-time pgvector extension capability remains U6 prerequisite; U4 не изменяет production roles/resources.

## U4 implementation WIP — 01.12.2026

Current #414 head `bd5d74c8bb07c3d00ef90e0af8ca02d28ffbfd15`, accepted U3 base `d4be17cf363587c5fe31dffc5db0d648cebcc983`, 8 changed files. Shared lexical/hybrid orchestration and fixture-only PostgreSQL adapter published; strict isolated TS + 11 test groups / 16 ranking cases / 46 adapter mock assertions (not PG execution). [Progress and limitations](../stages/user-ai/U4-RESULT.md). U4 remains Ада; not handed off. Next: runtime context and surface integrations Search/Help/Consultant/Editor, localization/client contract, all acceptance-source fixtures and complete author self-check. CI/acceptance not launched/analyzed; U5 blocked. No external provider or production action.


## U4 surface integration WIP — 01.12.2026

#414 verified head `c4a4fbda8421eb17b06e89ad77500408368cfebb`, accepted U3 base unchanged, 34 changed files. Request-local fixture-only capability; Search native lexical + up to 16 distinct supplemental cards, Help native cap 5 with only remaining slots filled by verified semantic candidates, Consultant max 3, Editor bounded typed advisory placement/tag/title. New routes, localization, client decoding and account/session/freshness guards published. Regression source tests added; not executed. Full author self-check, UI lifecycle/connected fixture coverage and reverse-consumer checks remain. No handoff; Ada retains task. CI/acceptance not launched or analyzed. U5 blocked, no production/provider action. [Details](../stages/user-ai/U4-RESULT.md).


## U4 author handoff — 01.12.2026

#414 published at stable exact head `0ab580730ba533fd67085d888e0e262a819fb3cc`, base `d4be17cf363587c5fe31dffc5db0d648cebcc983` unchanged, 43 changed files. Available whole-result source-level self-check against accepted U3 completed, including direct/reverse consumers and corrections after counterexamples. Shared query abort/admission, Help per-submit UUID/session/locale/observation fence and authoring restrictions, strict reason/current-best-answer/link proof, canonical full Search link, native Help term extraction and technical tokens, i18n and fixture composite inputs addressed. Opt-in U4 connected Worker/PG/Chromium fixture authored, not executed. Exact local service/ranking/test and presentation/test blob hashes match; strict isolated TS 5.8.3 with narrow stubs, 16 standalone ranking cases, 15 retrieval test groups and 3 presentation groups PASS. No unresolved confirmed source defects identified in the available pass; not a claim of full runtime PASS. Full pinned dependencies unavailable locally (DNS), no real PG/React/Worker execution; CI/acceptance neither launched nor analyzed by Ada. [Author result](../stages/user-ai/U4-RESULT.md). Next owner Business-Мира, checkpoint 4 on this exact head. U5 blocked; no merge, production or external provider.


## U4 correction 1 assignment — F01–F04, 01.12.2026

Business-Мира completed full U4 checkpoint 4 on #414 exact head `0ab580730ba533fd67085d888e0e262a819fb3cc`. [Coordinator review](../stages/user-ai/U4-REVIEW.md)

Decision: **HOLD**.

This is one aggregate correction package after whole 43-file source review and exact-head runtime cycle. Do not hand off after repairing only one finding.

### U4-F01 — fresh exact session after retrieval

1. Search-related, Help hybrid and Consultant currently reuse the initial pre-routing `AuthSession` snapshot after long lookup.
2. Active AccountState, local expiry and old binding do not prove the exact persisted session was not revoked/deleted concurrently.
3. Add a bounded late-session admission through the cache-disabled web DB path. It must prove the same exact session + same actor are still current after lookup and before U4 output.
4. Do not count `authSessionContext`, recomputed old binding or local expiry as fresh proof.
5. Prefer a dedicated read-only session freshness capability rather than redesigning all pre-routing auth/session resolution.
6. Add paused-lookup regressions with real/persisted session revoke/delete for Consultant, Search-related and Help; resumed stale request must not publish U4 output.

### U4-F02 — fresh authorization/disclosure after retrieval

1. Production `createHyperdriveAuthorization.forUser()` caches one resolve promise per user for the whole request.
2. Therefore Help's second `requireForumPermission` and Editor's final `deps.disclosure(actor)` currently reuse the pre-lookup authorization snapshot.
3. Keep the intentional ordinary request cache.
4. The late U4 permission/disclosure gate must perform an explicit fresh cache-disabled authorization read. Existing management `resolveUser(userId)` is noncached; a dedicated equivalent is acceptable.
5. Help must re-prove current `forum.topic.create` after lookup; Editor must rebuild current eligibility before title/tag/placement output.
6. Add production-like paused-lookup tests: initial allow → persisted role/grant/override revoke → resume → no protected U4 output.
7. Recheck every U4 late `has/resolve/disclosure` call for the same cached-snapshot mistake.

### U4-F03 — Search related must safely re-arm

1. Current `SearchRelatedResults.invalidate()` clears result/aborts but leaves `attempted.current = current attemptKey`.
2. After blur/pagehide/hidden/auth notification the same Search URL/query cannot request related results again.
3. Preserve fail-closed invalidation.
4. Do not simply clear the latch on focus and reuse stale identity.
5. On safe return, obtain a fresh committed auth/session observation through canonical revalidation/fence, then re-arm exactly once after idle.
6. Old delayed pre-invalidation response must never publish after re-arm.
7. Test blur/focus, visibility restore and auth-notification path with new observation + stale promise.

### U4-F04 — lint

Main CI `46671671746` #10090:
`app/forum/retrieval-routes.test.ts:58` — unused `_scope/_query/_signal` under `@typescript-eslint/no-unused-vars`.

Fix the fixture without disabling/weakening lint/config. Recheck all U4 changed tests against actual project ESLint rules.

### Evidence / boundaries

1. Dedicated U4 connected browser `46671682362` PASS.
2. All actually executing connected regression acceptance PASS.
3. Database same-head rerun `142731601625` SUCCESS: 125/125 files, 2019/2019 tests; U4 retrieval-index 16/16; retrieval-source 3/3; manifest/privileges/provisioning/Worker smokes PASS.
4. Initial database attempt's unrelated concurrency unhandled error did not reproduce and is not assigned.
5. Main Typecheck/Test/Build/Drizzle steps were not reached because F04 lint failed.
6. Ranking/current PG snapshot/public DTO/evidence proof/Help corpus/raw Editor boundary/local-only provider workflow were fully reviewed; no other confirmed source defect identified.

### Mandatory author self-check before handoff

1. Review the entire U4 result from accepted U3, not just F01–F04 patches.
2. Verify every Search/Help/Consultant/Editor post-retrieval admission path for fresh session, current authorization where applicable, current account/restrictions and current evidence.
3. Verify mocks match production cache/freshness semantics.
4. Verify all client invalidation/re-arm paths and late-response fencing.
5. Recheck all 43-file reverse consumers, privacy/provider stage boundary, lint/type graphs and connected fixture source.
6. Search for counterexamples and same-class defects after fixes; repair all confirmed source defects in this one cycle.
7. CI/acceptance not launched or analyzed by Ada.
8. Handoff one stable exact head #414 only after complete source-level self-check.

U5 blocked. #414 no merge. No external provider/production action/tasks #1/#3.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; U6 prerequisite only.


## Owner assignment override — после U4

Прямое назначение владельца от 01.12.2026:

1. Ада завершает текущий **U4 correction F01–F04** и whole-U4 author self-check на #414.
2. После stable U4 handoff Business-Мире и coordinator PASS Ада **не начинает U5 и U6**.
3. U5 и U6 задачи №2 выполняет **Business-Лёва**.
4. До U4 PASS это назначение не меняет текущий correction scope Ады и не разрешает U5/provider/production работу.


## U4 correction 1 — handoff

Aggregate F01–F04 correction published at exact head `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f`; available whole-U4 author source-level re-audit completed. [Evidence and limits](../stages/user-ai/U4-RESULT.md). Next owner Business-Мира for full repeated checkpoint. No CI/acceptance run or analysis by Ada; U5/U6 blocked until PASS and assigned to Business-Лёва. No merge.


## U4 correction 2 assignment — F05–F06, 01.12.2026

Business-Мира completed repeated checkpoint 5 on correction-1 exact head `5d1bb518cc18cbc6e8edd33d7d38c055d38f353f`. Decision: **HOLD**. [Review](../stages/user-ai/U4-REVIEW.md)

F01–F03 source corrections remain accepted; F04 is closed by actual project Lint. Do not reopen or redesign them without a concrete new defect.

### U4-F05 — route TypeScript export portability

Main CI #10094 Lint PASS, then Typecheck reports exactly four TS2742 errors:
1. `app/routes/consultant.ts` exported `loader`;
2. `app/routes/consultant.ts` exported `action`;
3. `app/routes/search-related.ts` exported `loader`;
4. `app/routes/search-related.ts` exported `action`.

Their inferred exported types require a private pnpm `undici-types` path and cannot be emitted portably.

Correction:
1. add explicit portable return types for these resource-route exports;
2. preserve current HTTP/status/header behavior;
3. no direct undici import/dependency, no tsconfig/composite weakening, no `any`/unsafe cast workaround;
4. scan all U4 route/module exports newly covered by the node composite for the same class.

### U4-F06 — real-PG late-admission fixture misses mandatory context

Two new tests fail before their assigned mutation boundary:
- revoked exact session on Consultant;
- persisted permission downgrade on Editor.

Both fail with `No value found for context` from `createConsultantDependencies.disclosure()` because `tests/database/forum-retrieval-index.test.ts` correction fixture does not set `authorizationOwnerContext`.

Correction:
1. make the test RouterContextProvider match the mandatory production Owner-binding context contract while keeping the fixture actor non-Owner;
2. do not catch/suppress the context error or mock around disclosure;
3. positive control must prove the real Consultant/Editor action returns protected U4 output before mutation;
4. after paused retrieval, mutate persisted session / permission state and prove resumed output is rejected/fallback;
5. scan all correction-1 production-like RouterContextProvider fixtures for the same missing-context class.

Current real-PG evidence:
- Search exact-session revoke PASS;
- Help exact-session revoke PASS;
- Help permission downgrade PASS;
- Consultant session + Editor permission are invalid tests until F06 is repaired.

### Mandatory author self-check

After both fixes:
1. re-read the whole U4 result against accepted U3 and checkpoint-4/5 findings;
2. recheck F01–F04 for accidental regression;
3. recheck route exports, TS composite reachability and all mandatory Router contexts;
4. recheck late admission, re-arm and stale-response fences across Search/Help/Consultant/Editor;
5. search for additional same-class defects; fix all confirmed findings before handoff;
6. hand one stable exact #414 head to Business-Мира;
7. do not run/analyze CI/acceptance.

U4 not PASS. U5/U6 remain blocked and after U4 PASS belong to Business-Лёва.


## U4 correction 2 — handoff

F05+F06 source correction at `519e6d53229c1c78e71408e33cece38326d33126` (46 paths / 27 commits cumulative). Verified exact previous parent, only 3 changed files, annotation-only route behavior preservation and mandatory explicit non-Owner PG context. Available whole-result cumulative source re-audit, node export/import and fixture context scans completed. [Detailed evidence and limits](../stages/user-ai/U4-RESULT.md). Next owner Business-Мира for repeat checkpoint; no CI/acceptance by Ada. U4 not PASS; U5/U6 blocked until PASS and assigned to Business-Лёва.


## U4 correction 3 assignment — F07, 01.12.2026

Business-Мира completed checkpoint 6 on exact head `519e6d53229c1c78e71408e33cece38326d33126`. Decision: **HOLD**. [Review](../stages/user-ai/U4-REVIEW.md)

**F01–F06 are CLOSED. Do not redesign them.**

### U4-F07 — stale reverse-consumer web-runtime wiring test

Main CI #10096:
- Lint PASS;
- Typecheck PASS;
- database fully PASS;
- main Test fails in `db/web-runtime-wiring.test.ts` because it expects exactly 2 occurrences of the shared forum `createWebClient(connectionString)` default but U4 correctly introduces a third one for `createHyperdriveForumRetrieval`.

Correction is test-only:

1. Update `db/web-runtime-wiring.test.ts` so the Stage-6 shared-web-factory contract explicitly covers all three current forum capabilities: Reader, Retrieval, Writer.
2. Prefer explicit named/source assertions over a brittle anonymous occurrence count.
3. Do not remove/change the production `createHyperdriveForumRetrieval` default factory, do not reduce the count back to 2, and do not weaken/delete the guard.
4. Scan same-class static source-text/wiring tests. Coordinator search found no second current hyperdrive-forum/clientFactory count guard.
5. Preserve F01–F06 source and tests.

### Do not absorb unrelated visibility failure

The same main Test run had one `app/admin/visibility-pending.test.tsx > hide post` failure. The test file and both `VisibilityHideForm` / `VisibilityRestoreForm` implementations are byte-identical to accepted U3; the other 4 sibling cases PASS. No U4 causal change is established.

Do **not** touch visibility production/test code as part of F07.

### Evidence already closed

- Typecheck PASS: F05 closed.
- Real PG: 125/125 files, 2024/2024 tests; retrieval-index 21/21; late-admission group 5/5: F01/F02/F06 closed.
- Search re-arm 4/4 PASS: F03 closed.
- Acceptance event 23/23 SUCCESS including dedicated U4 browser #6.
- F04 lint remains closed.

### Mandatory author self-check

After F07:
1. re-read whole U4 against accepted U3 and F01–F07;
2. verify correction is test-only and production retrieval/session/auth/re-arm blobs remain unchanged;
3. recheck static source/wiring guards for same-class stale cardinality assumptions;
4. search for additional reverse-consumer defects;
5. hand one stable exact #414 head only after complete source-level self-check;
6. do not run/analyze CI/acceptance.

U4 not PASS. U5/U6 remain blocked and after U4 PASS belong to Business-Лёва.


## U4 correction 3 — handoff

F07 test-only correction published at `f93a602df6634285ab4960151f4fba09e72888cb` (47 cumulative paths / 28 commits). Independent exact-source red/green and five mutation counterexamples, isolated strict/noUnused TS and complete Git-tree/cumulative comparison; all production and F01–F06 blobs identical. Reverse static guard and Worker binding re-audit completed within available source access. [Evidence and limits](../stages/user-ai/U4-RESULT.md). Next: Business-Мира repeats full checkpoint. No CI/acceptance by Ada; U4 not PASS; U5/U6 blocked until PASS, then Business-Лёва.


## User AI U4 accepted — assignment complete

U4 coordinator PASS on exact #414 head `f93a602df6634285ab4960151f4fba09e72888cb`.

1. U4-F01–F07 CLOSED.
2. Main CI #10101 fully SUCCESS; 261/261 files / 3474/3474 tests.
3. Database 125/125 files / 2024/2024 tests; retrieval-index 21/21.
4. Exact-head connected acceptance 23/23 SUCCESS.
5. #414 remains intermediate stacked draft/no separate merge.
6. Эта прежняя граница superseded прямой командой владельца от 02.12.2026: U5 correction-циклы после coordinator HOLD в #416 выполняет Ада; актуальный пакет указан ниже.
7. Исходное авторство U5 и последующий U6 owner остаются Business-Лёва; текущий override касается U5 corrections, а не U6.


## User AI U5 correction 1 — direct owner assignment, 02.12.2026

Business-Мира checkpoint 1: **HOLD** on #416 exact head `8867f21b0a310e10143e8a9b6864407031726f86`. [Review](../stages/user-ai/U5-REVIEW.md)

Ада выполняет один aggregate correction package **U5-F01–F03**. Не передавать работу после исправления отдельного finding.

1. **F01:** UX timeout может вернуть локальный fallback, но durable consultation turn должен оставаться `in-progress`, пока физический provider call unresolved/unknown. Второй turn той же consultation не допускается; после реального settlement/reconciliation turn закрывается безопасно. Проверить тот же класс на Search/Help short-turn paths.
2. **F02:** admission identity для actor/consultation/turn/call должна сохранять pseudonymized continuity через ротацию credential в активном quota/replay window. Не хранить broad/raw user IDs и не ослаблять per-user quota, one-in-flight, replay или occurrence dedupe. Добавить cross-key regressions.
3. **F03:** добавить triggerable U5 connected acceptance через built Worker + disposable PostgreSQL 17/pgvector + Better Auth + real repository/admission/currentness + Chromium, заменяя mock только external inference. Обязательно покрыть production `createRequestUserAi` gates, guest/off/invalid-config zero-call, grounded answer, false source/URL rejection, hide/edit/session/permission races, quota/timeout fallback, zero private/raw-editor egress, F01 и F02.

### Preserve

- accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`;
- U5 provider/privacy/currentness/retrieval/migration behavior, не затронутое F01–F03;
- no production binding/secret/cron/traffic activation;
- translation shared-admission activation remains U6 gate;
- tasks #1/#3 untouched.

### Mandatory author self-check before handoff

После всех трёх исправлений перечитать полный U1–U5 result и весь U5 blast radius; проверить same-class unknown-outcome, key-rotation, replay/dedupe, provider egress/currentness/fallback и connected-boundary defects. Исправить все подтверждённые current-scope defects до одного handoff. Передать Business-Мире один stable exact #416 head. Coordinator CI/acceptance не запускать и не анализировать. U6 blocked.

## U5 correction 1 — author handoff (02.12.2026)

F01–F03 aggregate correction published at exact #416 head `268eeb96bfb0d7cb93444f312f365c030a9612b7` (45 cumulative files / 16 commits from accepted U4). Cumulative source/blast-radius self-check and available isolated/static checks completed; evidence and unavailable runtime checks: [U5-RESULT.md](../stages/user-ai/U5-RESULT.md). Next Business-Мира performs full repeated checkpoint and applicable checks. No CI/acceptance launched/analyzed by Ада. U6 blocked until U5 coordinator PASS.

## User AI U5 correction 2 — F04–F06, direct owner assignment continues

Business-Мира checkpoint 2: **HOLD** on #416 exact head `268eeb96bfb0d7cb93444f312f365c030a9612b7`. [Review](../stages/user-ai/U5-REVIEW.md)

Ада выполняет один aggregate correction package **U5-F04–F06**. Не передавать работу после отдельного finding.

1. **F04 — direct Search/Help query isolation.** Unknown/timed-out Q1 must keep the same logical direct query occurrence deduped, but a distinct Q2 by the same actor must not be classified as Q1's `in-progress` solely through one actor-wide synthetic retrieval consultation. Preserve account/per-user quota/concurrency and deliberate same-query short-window dedupe. Replace the current regressions that expect a different query to be blocked.
2. **F05 — React Router 8.3 path encoding.** Pass raw topic/section/category path params to canonical helpers; React Router 8.3.1 `generatePath` owns path-segment encoding. Align retrieval href validation with the same canonical router encoding and keep fragment encoding separate. Scan all U4/U5 retrieval/Consultant path builders. Add `:` and non-ASCII route-ID regressions across retrieval cards, Editor/section suggestions, grounded citations and client decode.
3. **F06 — durable settlement/reconciliation.** Do not swallow `complete/endTurn` persistence failure as durable success. Add idempotent reconciliation for physically settled/request-finished occurrences and safe handling of begin/reserve acknowledgment loss before provider dispatch. Preserve charged usage/dedupe; never auto-retry the external provider; truly unknown physical calls remain fail-closed. Add unit + real-PG cases for begin/reserve/complete/endTurn failures and prove no leaked concurrency, duplicate call, refund/double charge or wrong replay marker.

### Preserve

- accepted U4 base and U5 behavior not implicated by F04–F06;
- F01 original unknown-provider overlap correction and F02 identity continuity;
- F03 built-Worker/PG/Better Auth/Chromium harness, extending it where needed for F04/F06;
- zero private/hidden/raw-editor provider egress;
- no production binding/secret/cron/traffic activation;
- tasks #1/#3 untouched.

### Mandatory author self-check before handoff

After all F04–F06 fixes, re-read the complete U1–U5 result and the entire current U5 blast radius. Re-run same-class contradiction scans for direct-query identity/replay, all route-param builders/validators, provider settlement/admission acknowledgment paths, provider egress/currentness/fallback and migration/privilege reverse consumers. Fix every confirmed current-scope source defect before one stable exact #416 handoff to Business-Мира. Coordinator CI/acceptance must not be launched or analyzed by Ada. U6 blocked.

## U5 correction 2 — author handoff (02.12.2026)

Aggregate F04–F06 и два дополнительных исправления опубликованы в #416 на exact head `b13dd259b555bdff5b046df9b581889d941aa5af`. Авторский результат и границы проверки: [U5-RESULT.md](../stages/user-ai/U5-RESULT.md). Следующий агент — Business-Мира; U5 не PASS, U6 заблокирован. CI/acceptance автор не запускала.

## User AI U5 correction 3 — F07–F09

Business-Мира checkpoint 3: **HOLD** on #416 exact head `b13dd259b555bdff5b046df9b581889d941aa5af`. [Review](../stages/user-ai/U5-REVIEW.md)

Изначально Ада выполняла один aggregate correction package **U5-F07–F09**; это назначение superseded технической эскалацией к Business-Лёве от 03.12.2026 ниже. Пакет остаётся неделимым.

1. **F07 — document retry vs durable occurrence.** A known-settled retryable document provider failure must be able to perform the later bounded index retry; the current deterministic completed occurrence makes every later claim a duplicate/defer. Preserve no-retry fail-closed behavior while a physical call is unknown/unsettled, preserve charges/dedupe, lease/source gates and bounded attempts. Add real-PG known-failure→due-retry→second-call→ready plus unknown-timeout→no-second-call regressions.
2. **F08 — lint.** Exact head fails `no-useless-assignment` at `workers-ai.server.ts:300`. Remove the useless vector initialization without weakening abort/invalid-vector/F06 endTurn suppression. Final pinned lint is mandatory before handoff.
3. **F09 — connected positive path.** U5 connected run #2 and its exact-head rerun both fail at the first grounded UI submit, `check.py:199`, waiting 30s for a POST `/consultant` response. First make the boundary safely observable: pre-click enabled assertion, bounded Consultant request/requestfailed phase, sanitized Worker/fixture failure phase with no cookies/payload/IDs/private text. Determine and fix the actual Workerd/browser cause; do not just increase timeout. Then execute the complete connected F03 matrix beyond the first case.

### Preserve

- F04 query-specific direct replay isolation;
- F05 React Router 8.3 canonical path-param behavior;
- F06 owner-token/dispatch/reconciliation fail-closed semantics;
- accepted U1–U4 behavior;
- zero private/raw-editor/session/attachment provider egress;
- no production binding/secret/cron/traffic activation;
- tasks #1/#3 untouched.

### Mandatory author self-check before handoff

After all F07–F09 fixes, re-read the complete U1–U5 result and the full current U5 blast radius. Continue after every finding. Recheck same-class document known-failure/unknown-outcome/retry/dedupe, all query/replay identities, route builders/validators, settlement/admission persistence, provider privacy/currentness/fallback, migration/privilege reverse consumers and every connected F03 scenario. Run final pinned lint/typecheck/tests/build and available local source checks where the environment permits. Hand Business-Мира one stable exact #416 head only after all confirmed current-scope defects are corrected. Ада does not launch/analyze coordinator CI/acceptance. U6 blocked.

## U5 correction 3 — technical escalation routed to Business-Лёва, 03.12.2026

Business-Мира confirmed the execution blocker and routed the **complete F07–F09 aggregate correction** to Business-Лёва under AGENTS.md §9.

1. Detached WIP candidate remains `38d876511fc1b824011a72ee058246abd9f94672`; it is not a stable handoff and is not published as #416 head.
2. F07/F08 source work and F09 privacy-safe diagnostic/readiness changes are continuation context only; no claim of F09 closure.
3. Ада does not continue or independently publish correction 3 unless reassigned. No coordinator CI/acceptance is launched by Ада.
4. #416 remains HOLD on `b13dd259b555bdff5b046df9b581889d941aa5af`; U6 blocked.

## User AI U5 accepted — correction assignment complete

Business-Мира final checkpoint: **PASS** on #416 exact `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; U5-F01–F09 CLOSED. Main CI #10130, database and U5 connected #4 all PASS; all actually executing acceptance workflows PASS.

1. Ада's U5 correction assignments are complete/superseded; do not modify U5/U6 without a new assignment.
2. U6 is now unblocked and belongs to Business-Лёва under the existing owner instruction.
3. #416 remains intermediate stacked draft/no merge.

## User AI R2 aggregate correction — author handoff 05.12.2026

R2-01–R2-03 corrected together in draft #403 exact `5f4e93397137d3b892f757422d57e3c49a52df59`. 15 paths, one aggregate commit. 116/116 isolated checks, project/runtime checks unverified. No CI/acceptance launched. See stages/user-ai/FINAL-AUTHOR-RESULT.md and WORKFLOW.md. Next Business-Мира on exact head, then independent reviewer, then coordinator runtime per current AGENTS.md. Do not continue without reassignment.
