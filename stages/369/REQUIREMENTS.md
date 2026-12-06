Этот файл хранит новый реестр требований к реализации #373 и её будущую трассировку; ни одна строка не является PASS.

# R1 — закрыт по инвентаризации и трассировке

Точный #373: `9206ffe586479c1149f4409e4222490507a78136`. Источник: [PLAN #369, §§1–4](https://github.com/iliya1947/vico-forum/blob/be7926a5686f4646a8f34afe9d2afaf3fdb9ce8a/PLAN.md#L15-L81), TASK и DECISIONS. Независимая декомпозиция PLAN §§1–19. Профильные контракты main и атомарная декомпозиция каждой строки продуктовой матрицы ещё открыты. Ни один результат реализации не засчитан.

| ID | Требование | Источник | Будущий проверяемый результат | Статус |
|---|---|---|---|---|
| REQ-001 | Только GitHub и браузер; нет runtime-зависимости от внешних сервисов и секретов | PLAN §2.1, D-06 | UI-сценарии проходят без внешних вызовов; wiring и ошибки подтверждают изоляцию | UNREVIEWED |
| REQ-002 | Реальные общие UI, loaders, actions и валидация; нет параллельного продукта | PLAN §2.2, D-04, D-07 | Прослеживаются реальные production modules от выбранного маршрута до результата | UNREVIEWED |
| REQ-003 | Изменение общего UI или поведения попадает в следующую успешную сборку без правки отдельного preview | PLAN §2.3 | Build и anti-drift доказывают актуальность route tree, module и артефакта | UNREVIEWED |
| REQ-004 | Реальные переходы, формы, меню и редактор; контроллер не подменяет действия | PLAN §2.4, §4 | Каждое применимое взаимодействие до фактического handler и UI outcome | UNREVIEWED |
| REQ-005 | Реальные состояния pending/error/success | PLAN §2.4, §4 | Они наблюдаемы через настоящую UI-цепочку на применимых сценариях отказа и успеха | UNREVIEWED |
| REQ-006 | Истинное сохранение не требуется; simulated success ограничен storage outcome | PLAN §2.5, §11, D-08 | Нет обхода UI/валидации; после reload/reset baseline допустим и доказуем | UNREVIEWED |
| REQ-007 | Временная запись только для связного UI | PLAN §2.6, D-08 | ID, redirect, revalidation, открытие записи и transient attachments проходят непрерывную цепочку | UNREVIEWED |
| REQ-008 | Существующие placeholders не превращаются в новый scope; реальные OAuth/mail/SQL/очереди не заявлены проверенными | PLAN §2, D-06 | Разделены тестовые результаты и внешние гарантии | UNREVIEWED |
| REQ-009 | Реальное дерево из app/routes.ts; нет ручной второй таблицы экранов/API | PLAN §§3–4 | Генератор, manifest и actual route objects совпадают с полным исходным перечнем | UNREVIEWED |
| REQ-010 | Production остаётся SSR/Worker, preview — браузерная composition | PLAN §§3–4 | Production-default и build boundaries сохранены | UNREVIEWED |
| REQ-011 | Свежий request context и единое состояние текущего поколения | PLAN §4 | Context создаётся отдельно на loader/action/HTTP, но работает с одной fixture DB | UNREVIEWED |
| REQ-012 | Запрещены заготовленный UI/actionData, blanket blockers и универсальный success proxy | PLAN §4 | Полная перепись адаптеров и отрицательная проверка неизвестного действия | UNREVIEWED |
| REQ-013 | Подменяются infrastructure/capabilities, не переписывается SQL/backend; нет тихого fallback | PLAN §4 | Прослежены typed порты, отказы и отсутствие production fallback | UNREVIEWED |

| REQ-014 | Реиспользование через узкие интерфейсы и neutral seams; production defaults прежние | PLAN §5 | Diff и reverse consumers: нет изменения product policy; новые schema/SQL/внешние зависимости не внесены без основания | UNREVIEWED |
| REQ-015 | Генерация build-only из default config app/routes.ts без private compiler API | PLAN §6.1 | Собрать перечень descriptors и проверить отсутствие dev/routes в браузере | UNREVIEWED |
| REQ-016 | Сохраняются explicit/derived/root IDs, files, pathless/index/wildcard, case sensitivity и children | PLAN §6.1 | Сопоставить каждый descriptor; дубли и неразрешимые files приводят к build error | UNREVIEWED |
| REQ-017 | Статический реестр подключает только настоящие модули и исключает tests | PLAN §6.1 | Сопоставить module IDs 1:1; добавление route не требует ручной записи | UNREVIEWED |
| REQ-018 | Screen Data Router и resource Static Handler используют одни descriptors/modules/context factory | PLAN §6.2 | Проверить обоих потребителей и границу различий | UNREVIEWED |
| REQ-019 | Реальные Component/default, ErrorBoundary, handle, shouldRevalidate, loader/action/middleware не теряются | PLAN §6.2 | Исходный census exports; unsupported runtime export не игнорируется | UNREVIEWED |
| REQ-020 | Общий adapter сохраняет Framework props и оригинальный ID для Data Router hooks | PLAN §6.2 | Проверить route/error props и cross-route lookup в реальном дереве | UNREVIEWED |
| REQ-021 | clientLoader/clientAction передаёт server handler один раз с теми же аргументами | PLAN §6.2 | Число вызовов, аргументы, abort, rethrow redirect/error и editor flow | UNREVIEWED |
| REQ-022 | Client/server middleware подключены в нужном контуре и не дублируются | PLAN §6.2 | Проследить заказ и кратность execution при screen/action/resource/denial | UNREVIEWED |
| REQ-023 | URL нормализуется единообразно без изменения payload, результата, thrown Response или status | PLAN §6.2–6.3 | Входы loader/action/middleware обеих композиций | UNREVIEWED |
| REQ-024 | Общий root и locale; iframe имеет валидный документ без повторной Framework hydration | PLAN §6.3 | Проверить shared header/routes, meta/links, CSS, lang/dir/theme, scroll/hash и отсутствие второго UI | UNREVIEWED |
| REQ-025 | Импорты browser-safe без pg, Cloudflare runtime, construction, secrets и провайдеров | PLAN §7 | Проследить emitted graph и фактический browser path; нет реальных DB/binding calls | UNREVIEWED |
| REQ-026 | Общие типы/errors сохраняют identity, allowlisted factory stub не допускает вызова | PLAN §7 | Проверить instanceof, alias scope/diagnostic и отказ для запрещённой зависимости | UNREVIEWED |
| REQ-027 | Transport устанавливается до оценки модулей UI и Better Auth client | PLAN §8.1 | Проверить порядок загрузки и реальное использование патча auth client | UNREVIEWED |
| REQ-028 | Все внутренние HTTP endpoints разрешаются через реальные route modules, unknown через catch-all | PLAN §8.1 | Перепись auth, attachments, mentions, presence, complaints, Owner; unknown 404/405, не Pages fallback | UNREVIEWED |
| REQ-029 | Assets, bootstrap и разрешённые внешние ссылки отделены от API; provider calls не уходят наружу | PLAN §8.1 | Разметить все классы URL и проверить неожиданную сеть | UNREVIEWED |
| REQ-030 | Запрос сохраняет method/query/headers/body/signal; GET/HEAD без тела | PLAN §8.2 | Проверить Request, FormData/File и abort без записи в устаревшее поколение | UNREVIEWED |
| REQ-031 | Virtual origin общий; к mutable same-origin добавляется только отсутствующий Origin | PLAN §8.2 | Проверить явно чужой Origin и сохранение исходного origin guard | UNREVIEWED |
| REQ-032 | Static Handler запускает middleware через публичный contract и сохраняет Response/data/thrown status/headers | PLAN §8.2 | Контрактное сравнение plain/data/Response/thrown без превращения ошибки в success | UNREVIEWED |
| REQ-033 | Redirect modes/Location, cycle bounds, HEAD/204 без тела, отсутствие фиктивной HttpOnly session | PLAN §8.2 | Проверить общее поведение navigation/fetch, auth-договор и ошибочные redirects | UNREVIEWED |
| REQ-034 | XHR facade обслуживает совпадающие upload paths и используемый browser API | PLAN §8.3 | Проверить open, headers, send(File), progress, status/responseText и callbacks success/abort/error | UNREVIEWED |
| REQ-035 | Upload использует настоящий route и validation; bytes/meta в test store | PLAN §8.3 | Связать editor UI, XHR, store и реальное отображение; проверить отказ и задержку | UNREVIEWED |
| REQ-036 | Одно поколение transport без вложения wrappers; dispose отменяет работы и снимает собственные подписки | PLAN §8.4 | StrictMode/remount/reset/actor switch; старые ответы не изменяют новое состояние | UNREVIEWED |
| REQ-037 | Virtual paths не содержат project prefix/служебных полей; один Pages codec сохраняет search/hash | PLAN §9.1 | Перебор path/query/hash и разных project bases; negative inputs | UNREVIEWED |
| REQ-038 | Build key берётся из имени текущего hashed module; парсинг old/no key с канонизацией | PLAN §9.1; UI UX §§46–62 | Проверить один codec для share/href/history, malformed/duplicate/unknown поля и отсутствие подмены пути | UNREVIEWED |
| REQ-039 | Pages href пригоден для copy/new tab, а virtual target сохраняется для Link/Form/fetcher/matching | PLAN §9.1 | Проверить public createHref, относительные ссылки, native/reloadDocument и отсутствие DOM-патчей | UNREVIEWED |
| REQ-040 | History, Back/Forward, refresh и share без повторной отправки; actor/scenario проверяются | PLAN §9.1 | Проверить переходы с invalid path/actor/scenario, external/mailto/download и отсутствие секретов | UNREVIEWED |
| REQ-041 | Общий attachment resolver принимает reference и mode до разрешения URL | PLAN §9.2 | Перепись рендереров forum/admin/editor/Markdown; прежний production URL, корректный Blob без дописанных query | UNREVIEWED |
| REQ-042 | Blob bytes scoped generation/reference/mode, корректны MIME/filename и lifetime | PLAN §9.2 | Image/text/download/new tab, cleanup и ещё используемые URLs; нет обращения к production | UNREVIEWED |
| REQ-043 | Другие native ресурсы проходят общую границу; Service Worker не обязателен | PLAN §9.2 | Перепись native href/src и проверка Pages static scope | UNREVIEWED |
| REQ-044 | Raw fixture entities покрывают все девять групп предметной модели | PLAN §10.1 | Проверить состав users/auth/roles/content/personal/settings/complaints/localization/attachments/Owner без render-ready payload | UNREVIEWED |
| REQ-045 | Референсы, ID/ownership, public/private projections и synthetic data согласованы | PLAN §10.1 | Разрешить все связи и сравнить выдачи разных readers, отсутствуют реальные secrets/data | UNREVIEWED |
| REQ-046 | Один baseline, компактные overlays, fault на operation/capability и reference clock | PLAN §10.1 | Сверить baseline/empty/deny/inactive/restricted/unavailable/delayed/conflict/translation/attachment и pagination | UNREVIEWED |
| REQ-047 | Actor ID выбирает реальные fixtures; grants/Owner binding не выводятся из подписи роли | PLAN §10.2 | Проверить Guest/User/privileged-reader/Owner/no session/inactive и неизменность ownership | UNREVIEWED |
| REQ-048 | Fresh context composition соответствует workers/app.ts и initializeAuthContext | PLAN §10.2 | Каждый production context и capability учтён: forum/auth/admin/settings/complaints/localization/Owner/telemetry | UNREVIEWED |
| REQ-049 | Общие typed interfaces, ошибка на неизвестный обязательный контракт | PLAN §10.2 | Нет broad any/default-success; build/runtime реагирует на неполное подключение | UNREVIEWED |
| REQ-050 | Локальный Test AuthRuntime и настоящий Better Auth client сохраняют envelope/session/security contract | PLAN §10.3 | Email/password без внешнего запроса; ошибки, локальный Google return без tokens, sign-out даёт guest | UNREVIEWED |
| REQ-051 | Bucket reserve/list/put/ranged get/delete и journal/store согласованы | PLAN §10.3 | Проследить каждый потребляемый метод, upload/read/delete/reservation outcomes | UNREVIEWED |
| REQ-052 | Общие locale rules и presentation; mock translation queue; реальный monitoring UI | PLAN §10.3 | EN/RU/HE samples без жёсткого предела; deterministic facts и inert Infrastructure placeholder | UNREVIEWED |
| REQ-053 | Simulated save проходит настоящий submit→validation→typed writer→handler→visible outcome | PLAN §11 | Success/typed error/delay не подделываются контроллером, button actionData или iframe | UNREVIEWED |
| REQ-054 | Redirect target, read-after-write, transient bytes/patches достаточны для следующего UI | PLAN §11 | Create/redirect/loader, upload/editor и menu/revalidation; нет лишней durable/SQL/fanout обязанности | UNREVIEWED |
| REQ-055 | Панель поясняет тестовые данные и simulated save без новых product dialogues | PLAN §11 | Проверить реальный user-facing UI и отсутствие blanket save blockers | UNREVIEWED |
| REQ-056 | Контроллер показывает actor/scenario/locale/theme/viewport/reset/path/source SHA и реальный iframe | PLAN §12 | Проверить width/document, locale route/navigation и отсутствие подмены role/author/action | UNREVIEWED |
| REQ-057 | Reset/actor/scenario смена изолируют state; locale/theme/preferences остаются общими | PLAN §12 | Проверить stale work, scoped storage keys, отсутствие очистки чужих ключей, новый instance из baseline | UNREVIEWED |
| REQ-058 | Preview build использует текущий checkout, публикует built SHA и fixture schema version | PLAN §13 | Сверить provenance; старый bundle не подписан новым SHA | UNREVIEWED |
| REQ-059 | Публикация main-only, atomic и защищена от stale runs/failed build | PLAN §13 | Проверить workflow triggers, concurrency, live-main check, branch artifacts и сохранение предыдущего deployed SHA | UNREVIEWED |
| REQ-060 | Anti-drift закрывает routes/exports/capabilities/bundle/network/дубликаты/Pages links | PLAN §13 | Сверить реальную валидность каждого обязательного check, а не наличие скрипта | UNREVIEWED |
| REQ-061 | Каждый route ID имеет representative path/actor/scenario и реальный вход/результат | PLAN §14 | Независимый route/control inventory; actual click/submit, не fixture success-text | UNREVIEWED |
| REQ-062 | Public forum: locale negotiation, home/category/section/topic/profile и списки | PLAN §14 | Проверить по отдельности pagination, tags, search, popular, unanswered, unread, anchors, empty/404 | UNREVIEWED |
| REQ-063 | Editor/Help: reply/quote/edit, варианты редактора и Markdown | PLAN §14 | Отдельные записи для Simple/Advanced/Preview/Split/Fullscreen, code/table/spoiler, mentions/clipboard, validation, upload, solve/best reply | UNREVIEWED |
| REQ-064 | Personal: Watch/bookmark/Mute/Block/Reveal и персональные поверхности | PLAN §14 | Переписать controls фильтров, прочитанности, уведомлений и profile/presence | UNREVIEWED |
| REQ-065 | Auth/Settings: sign-in/up/out и все существующие группы настроек | PLAN §14 | Registration, local Google, theme/locale/editor, account/security/session, privacy и Admin prefs | UNREVIEWED |
| REQ-066 | Admin/authorization: структурные controls и reader/Owner границы | PLAN §14 | Indexes/detail/search/pagination; category/section/topic, close/reopen, raw grants/override и History | UNREVIEWED |
| REQ-067 | Measures: own/admin lists/details и appeals | PLAN §14 | Active/expired/restricted, form и обычные результаты | UNREVIEWED |
| REQ-068 | Complaints/Attention: от submission до appeals и activity | PLAN §14 | Разнести queue/triage/context/evidence/decision/history/result/reviewer/notes/settings по ролям | UNREVIEWED |
| REQ-069 | Owner: профиль/private/deactivation и весь monitoring | PLAN §14 | Overview, все существующие области/history/events и inert Infrastructure | UNREVIEWED |
| REQ-070 | Сквозные UI constraints на scope preview | PLAN §14; UI UX §§84–109 | EN/RU/HE RTL, desktop/mobile, focus/keyboard/menu/dialog, access states, pending/error/success, deep link/resources/reset; shared canonical locale и origin guards | UNREVIEWED |
| REQ-071 | Foundation: браузерный реал-route, forms/resources, native links и generic semantics | PLAN §15 P0/P1 | Требуемые наблюдения P0/P1 на exact head, не standalone диагностический успех вместо assembled runtime | UNREVIEWED |
| REQ-072 | Fixture/capability целостность и полный охват матрицы взаимодействий | PLAN §15 P2/P3 | Каждый route/control связан с фактическим handler/result, exception scopes выписаны | UNREVIEWED |
| REQ-073 | Реальный Chromium на собранном artifact с Pages-like project subpath | PLAN §15 P4 | Browser cases и isolated anti-drift эксперимент; отрицательная сеть; эксперимент не публикуется | UNREVIEWED |
| REQ-074 | Один atomic cutover, удалены legacy preview routes/views/actions/blockers и их старые тесты | PLAN §15 P5 | Entrypoint, bundle и regression tests без смешивания legacy/new; production defaults сохранены | UNREVIEWED |
| REQ-075 | Фактический Pages smoke и docs closeout после merge отделены от source review | PLAN §15 P6; §16 | Ожидаемый deployed SHA, deep links, public/protected, form, mobile/RTL, native resources; pending до deploy | UNREVIEWED |
| REQ-076 | Unit, route integration, browser и production-regression доказательства различаются | PLAN §16 | Актуальные сценарии проходят соответствующий слой; read-only test audit не выдаётся за запуск | UNREVIEWED |
| REQ-077 | Сохранить required CI и не подменять проверяемые ветки зеркальными mocks | PLAN §16 | Проверить workflow applicability, существующий runner и реальный cross-boundary oracle на том же head | UNREVIEWED |
| REQ-078 | Финальные критерии совместно закрывают продукт, provenance и процесс; нет private APIs без основания | PLAN §17–19 | Сверить риски с соответствующими REQ, source/runtime evidence и актуальным порядком AGENTS | UNREVIEWED |


## Матрица §14: независимый нижний предел переписи

Развёрнуто 136 строк. Это критерии для трассировки, не исчерпывающий инвентарь controls: более широкие строки (например, category controls, session controls, all monitoring) дополнительно сверяются с карточками продукта, actual routes и actions. Не закрывать R1, пока предметные контракты не разложены, и не засчитывать эти строки как проверку кода.

| ID | Область | Обязательство | PLAN §14 | Как продолжить | Статус |
|---|---|---|---|---|---|
| UI-001 | Public | locale negotiation | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-002 | Public | главная | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-003 | Public | категория | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-004 | Public | раздел | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-005 | Public | тема | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-006 | Public | публичный профиль | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-007 | Public | пагинация | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-008 | Public | tags | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-009 | Public | search | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-010 | Public | popular | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-011 | Public | unanswered | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-012 | Public | unread | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-013 | Public | постоянный post anchor | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-014 | Public | empty | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-015 | Public | not-found | L323 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-016 | Editor/Help | reply | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-017 | Editor/Help | quote | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-018 | Editor/Help | редактирование своего сообщения | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-019 | Editor/Help | редактирование заголовка | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-020 | Editor/Help | Simple | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-021 | Editor/Help | Advanced | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-022 | Editor/Help | Preview | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-023 | Editor/Help | Split | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-024 | Editor/Help | Fullscreen | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-025 | Editor/Help | Markdown | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-026 | Editor/Help | inline/fenced code | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-027 | Editor/Help | таблицы | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-028 | Editor/Help | спойлер | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-029 | Editor/Help | упоминания | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-030 | Editor/Help | clipboard | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-031 | Editor/Help | вложения | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-032 | Editor/Help | validation | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-033 | Editor/Help | solved | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-034 | Editor/Help | best answer | L324 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-035 | Personal | Watch | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-036 | Personal | Bookmarks | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-037 | Personal | Mute | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-038 | Personal | Block | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-039 | Personal | Reveal | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-040 | Personal | фильтры | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-041 | Personal | read state | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-042 | Personal | notifications | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-043 | Personal | profile | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-044 | Personal | presence | L325 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-045 | Auth/Settings | sign-in | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-046 | Auth/Settings | sign-up | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-047 | Auth/Settings | sign-out | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-048 | Auth/Settings | simulated Google | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-049 | Auth/Settings | registration flags | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-050 | Auth/Settings | theme | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-051 | Auth/Settings | locale | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-052 | Auth/Settings | editor preferences | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-053 | Auth/Settings | account security | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-054 | Auth/Settings | session controls | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-055 | Auth/Settings | privacy | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-056 | Auth/Settings | Admin preferences | L326 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-057 | Admin/authorization | indexes | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-058 | Admin/authorization | details | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-059 | Admin/authorization | search | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-060 | Admin/authorization | pagination | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-061 | Admin/authorization | category controls | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-062 | Admin/authorization | section controls | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-063 | Admin/authorization | topic controls | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-064 | Admin/authorization | close | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-065 | Admin/authorization | reopen | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-066 | Admin/authorization | raw role | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-067 | Admin/authorization | raw grants | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-068 | Admin/authorization | overrides | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-069 | Admin/authorization | Owner-write | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-070 | Admin/authorization | reader-only | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-071 | Admin/authorization | History | L327 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-072 | Measures | own list | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-073 | Measures | own detail | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-074 | Measures | admin list | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-075 | Measures | admin detail | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-076 | Measures | restrictions | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-077 | Measures | active case | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-078 | Measures | expired case | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-079 | Measures | appeal form | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-080 | Measures | appeal result | L328 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-081 | Complaints/Attention | submission | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-082 | Complaints/Attention | queue | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-083 | Complaints/Attention | triage | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-084 | Complaints/Attention | activity | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-085 | Complaints/Attention | review | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-086 | Complaints/Attention | context | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-087 | Complaints/Attention | evidence | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-088 | Complaints/Attention | decision | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-089 | Complaints/Attention | history | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-090 | Complaints/Attention | result | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-091 | Complaints/Attention | participant appeal | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-092 | Complaints/Attention | reviewer flow | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-093 | Complaints/Attention | notes | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-094 | Complaints/Attention | settings | L329 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-095 | Owner | unified profile | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-096 | Owner | private sections | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-097 | Owner | deactivation | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-098 | Owner | Overview | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-099 | Owner | System | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-100 | Owner | Accounts & authentication | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-101 | Owner | Security | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-102 | Owner | Forum | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-103 | Owner | Administration | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-104 | Owner | Moderation | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-105 | Owner | Notifications | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-106 | Owner | Background | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-107 | Owner | Localization | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-108 | Owner | Files | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-109 | Owner | Data | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-110 | Owner | Integrations | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-111 | Owner | History | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-112 | Owner | Event log | L330 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-113 | Owner | inert Infrastructure | L330 | Проверить неизменный placeholder, не требовать внешней интеграции | UNREVIEWED |
| UI-114 | Cross-cutting | EN | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-115 | Cross-cutting | RU | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-116 | Cross-cutting | HE | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-117 | Cross-cutting | RTL | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-118 | Cross-cutting | desktop | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-119 | Cross-cutting | mobile | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-120 | Cross-cutting | focus | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-121 | Cross-cutting | keyboard | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-122 | Cross-cutting | menu | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-123 | Cross-cutting | dialog | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-124 | Cross-cutting | pending | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-125 | Cross-cutting | error | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-126 | Cross-cutting | success | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-127 | Cross-cutting | access denied | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-128 | Cross-cutting | inactive | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-129 | Cross-cutting | reset | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-130 | Cross-cutting | actor switch | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-131 | Cross-cutting | deep link | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-132 | Cross-cutting | refresh | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-133 | Cross-cutting | new tab | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-134 | Cross-cutting | Back | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-135 | Cross-cutting | Forward | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |
| UI-136 | Cross-cutting | native resources | L331 | Задать route/control, действующие actor/scenario и реальный результат; варианты по контракту | UNREVIEWED |

## Источники для cross-check на live main

- `PROJECT.md` и `PROJECT_STATE.md`: реализованное ядро, открытые границы, отдельный Stage 6 вместо имитации будущих функций.
- `ROADMAP.md` и `docs/UI_UX_PASS.md`: визуальный scope и отличие Pages от real-runtime/финальной приёмки; embedded key берётся из текущего hashed bundle; locale registry и границы placeholder.
- `docs/EDITOR.md`: реальные действия и варианты редактора, attachments, validation, сохранение state и accessibility.
- `docs/ADMIN_PANEL.md`, `docs/SUPER_ADMIN.md`: разделение Admin и Owner, capability-admission, все 12 измеримых областей и inert Infrastructure.
- `docs/SETTINGS.md`, `docs/auth/AUTHORIZATION.md`: авторитетные правила auth/AccountState, settings, session и Owner; тестовые outcome не заменяют server enforcement.
- `docs/moderation/COMPLAINTS.md`, `TRANSLATION_ARCHITECTURE.md`: ролевые projections, evidence, status/appeals и локализация с исходным содержимым.


## Предметные контрольные требования main — первый проход

Контракты ниже относятся к видимым результатам, общему коду и типизированным исходам preview. Гарантии реального SQL, провайдеров и внешней среды не приписываются preview. Все строки пока не проверены против реализации.

| ID | Источник | Проверяемое требование | Проверка и границы | Статус |
|---|---|---|---|---|
| CONTRACT-001 | PROJECT.md L28–43 | Watch только explicit own active user; не подписывать автоматически из авторства/ответа | Входы без сессии/inactive и no implicit change; независимо от bookmarks/read-state | UNREVIEWED |
| CONTRACT-002 | PROJECT.md L35–43 | Watch future-event behavior: совпадение оснований не дублирует видимое уведомление | Представительный notification projection; production fanout/постоянное сохранение не входят | UNREVIEWED |
| CONTRACT-003 | PROJECT.md L45–58 | Bookmarks own active user и существующая publicly-readable тема | Гость, чужая/непубличная тема, add/remove/re-add, cursor order | UNREVIEWED |
| CONTRACT-004 | PROJECT.md L60–69 | Bookmarks canonical topic, актуальный title и own-only list | Смена аккаунта сбрасывает приватный cursor; операция не меняет watch/read-state | UNREVIEWED |
| CONTRACT-005 | PROJECT.md L72–79 | Mute/Unmute suppress future обычные уведомления, не скрывают сообщения | Проверить own control; display продолжает показывать topic; нет ретроактивного поведения | UNREVIEWED |
| CONTRACT-006 | PROJECT.md L81–96 | Block direction, self refusal, fold и Reveal без Unblock | Actor pair A→B vs B→A, own private filter, отсутствие влияния на Admin/Complaints | UNREVIEWED |
| CONTRACT-007 | docs/EDITOR.md L144–157 | Quote whole/selection сохраняет автора, anchor и содержимое при переключении режима | Также короткое/длинное сворачивание по фактическим видимым строкам | UNREVIEWED |
| CONTRACT-008 | docs/EDITOR.md L159–173 | Open editor buffer/undo/attachments переживают switch, validation и topicClosed | Closed блокирует submit/Ctrl+Enter, Cancel остаётся; reopen требует нового явного действия | UNREVIEWED |
| CONTRACT-009 | docs/EDITOR.md L296–309 | Editor publication admission зависит от текста, завершённых вложений и прав/closure | Attachment-only success; pending/error блокируют, retry/remove восстанавливают; без confirmation | UNREVIEWED |
| CONTRACT-010 | docs/EDITOR.md L301–304 | Отправка блокирует дубль; потеря ответа сохраняет ввод | Проверить реальные UI/typed outcomes и разрешённую границу simulated write, не SQL parity | UNREVIEWED |
| CONTRACT-011 | docs/EDITOR.md L311–319 | Edit Save/Cancel и history отдельны; history открывается лишь effective permission | Arbitrary grants/denial, author without history, ordinary Edited timestamp | UNREVIEWED |
| CONTRACT-012 | docs/SETTINGS.md L17–36 | Settings index не шестая область; пять независимо защищённых surfaces | Проверить прямой маршрут и navigation, locale/RTL, нет искусственной permission по видимости ссылки | UNREVIEWED |
| CONTRACT-013 | docs/SETTINGS.md L21–25 | Forum & roles exact Owner; Administrator prefs только Admin/Attention | Отдельно user prefs, own account security и own privacy | UNREVIEWED |
| CONTRACT-014 | docs/SETTINGS.md L238–259 | Guest signup/recovery: verification до login; explicit POST; нейтральные ответы | Нет сессии до sign-in, no terminal mutation on open; срок/замена proof и own/ambient isolation как видимые состояния | UNREVIEWED |
| CONTRACT-015 | docs/SETTINGS.md L256–265 | Mail URL/return path локальны и приватны; fragment очищается, повторное открытие поддерживается | Проверить разные purpose и повторные native links; private/no-store/no-referrer | UNREVIEWED |
| CONTRACT-016 | docs/SETTINGS.md L261–270 | Linked methods projection без credential/provider/session secrets | Own email/verification and pending state, explicit Google link отличен от новой регистрации | UNREVIEWED |
| CONTRACT-017 | docs/SUPER_ADMIN.md L48–70 | Ровно 12 measured Owner areas, Infrastructure 13-я видимая unmeasured | Overview не дублирует readers и не выдумывает показатели; fixture не означает live integration | UNREVIEWED |
| CONTRACT-018 | docs/SUPER_ADMIN.md L72–78 | Текущий статус, adjacent History и применимые действия для каждого monitor | Global Event log отдельно; только исходные защищённые операции, без фиктивного write | UNREVIEWED |
| CONTRACT-019 | docs/SUPER_ADMIN.md L378–390 | Unavailable source не превращает соседние counts в false zeros или общий healthy | Локальная fault-презентация, честное current/freshness/coverage; реальные бюджеты SQL вне preview | UNREVIEWED |
| CONTRACT-020 | docs/SUPER_ADMIN.md L392–401 | History filters/paging bind scope, сохраняют source identity и timestamp semantics | Проверить area/monitor/origin/kind/UTC; invalid/duplicate/incompatible и URL roundtrip | UNREVIEWED |
| CONTRACT-021 | docs/SUPER_ADMIN.md L403–409 | Owner contextual links сохраняют canonical admission, no-store и stale-response isolation | Проверить sign-out/actor switch/late response, отдельно от наличия control | UNREVIEWED |
| CONTRACT-022 | docs/moderation/COMPLAINTS.md L325–349 | Пять раздельных complaint permissions; Review не даёт identity; identity не даёт Case access | Representative effective grant/deny and fresh operation, не role name | UNREVIEWED |
| CONTRACT-023 | docs/moderation/COMPLAINTS.md L344–357 | Case/Appeal identity и события имеют условные закрытые projections | Обычный reviewer не получает reporter/appellant identity; distinct content/comment authors | UNREVIEWED |
| CONTRACT-024 | docs/moderation/COMPLAINTS.md L359–365 | Participant result только author/actual reporter, без чужих complaints/notes/identity/private history | Проверить deny и ограниченный result, bounded metadata/next page | UNREVIEWED |
| CONTRACT-025 | TRANSLATION_ARCHITECTURE.md L29–41 | Generic canonical BCP-47 и registry, explicit invalid locale не negotiates | Отдельно no-segment user→cookie→header→en; technical /api non-localized; route switch вызывает loader | UNREVIEWED |
| CONTRACT-026 | TRANSLATION_ARCHITECTURE.md L42–57 | Форматирование отдельно от locale ресурсов; source/fallback/freshness сохранены | Проверить locale-specific resources, source fingerprints, canonical en и общий request snapshot | UNREVIEWED |
| CONTRACT-027 | TRANSLATION_ARCHITECTURE.md L58–66 | UI и content translation раздельны, missing/stale/unavailable content показывает original | Нет English UI fallback на пользовательское содержимое и нет реального provider в critical path | UNREVIEWED |
| CONTRACT-028 | TRANSLATION_ARCHITECTURE.md L71–81 | Направление из registry metadata, independent UI/content lang/dir, Unicode, degraded en | Не ограничивать EN/RU/HE; варианты неизвестного/неготового registry и active publication | UNREVIEWED |
| CONTRACT-029 | docs/UI_UX_PASS.md L46–62 | Pages только static representative UI; build key из текущего hashed asset | Не считать Pages доказательством runtime SSR/auth/DB; проверить cached/new bundle boundary | UNREVIEWED |
| CONTRACT-030 | docs/UI_UX_PASS.md L84–109 | Сохранить модель форума, гостевое чтение, локальные ссылки и protected validation | Новые user strings через общий каталог; unfinished approved controls ведут в честный placeholder | UNREVIEWED |

Итог: зафиксированы [предметные дополнения](DOMAIN-REQUIREMENTS.md) и [построчная перекрёстная матрица](R1-CROSSWALK.md). R1 закрыт только по требованиям и плану доказательств, не по проверке поведения реализации. Начат [R2](R2-CLASSIFICATION.md).
