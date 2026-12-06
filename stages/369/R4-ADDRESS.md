Этот файл хранит начало свежего R4, не подтверждённый verdict.

# R4 — COMPLETE / HOLD по шести source-дефектам

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Состояние: R3 завершён по исходникам. Начальный scope R4: объединённая проверка Pages codec и native address port, обычных ссылок и document aliases, build-key/path/query/hash canonicalization, History/popstate/reload/new tab, navigation and action side effects, complete exact producers/consumers inventory. Сохранять внешний Pages artifact и production-native раздельно.

Проверить также open source concern из R2: raw virtual URL/diagnostics могут обойти существующую защиту controller exchange прежде, чем page-компонент очистит synthetic credential proof. Разобрать только защитную source границу и ожидаемое безопасное логирование, без вывода значений или воспроизведения.

## Команда и свежие наблюдения

- Руна — codec, build key и bootstrap/paste subpath: strict singleton known outer fields, closed actor/scenario, active bundle-derived key, old-key and no-key decoding, fragment canonicalization, external/relative distinction. Исходники и source tests прочитаны. Кандидат R4-CODEC: повторно проверить инвариант безопасного path-only результата **после** нормализации, а не только исходный текст/parsed origin; не принимать новый Origin на последующей интерпретации. Не было испытаний или payload.
- Такт — история, root controller/iframe, BFCache и restore races. Открыты mixed normal navigation/POP и duplicate virtual URL with separate history identities; действующий тест параллельных POP не доказывает оба класса.
- Вереск — обычные public/personal/editor навигационные surfaces; Север — Admin/Owner/Attention/Complaints/Measures; Сито — Auth/Settings account routes; Клён — отдельная defensive safe diagnostics map. Все ведут exact-head source analysis. Ни один старый R4 verdict не взят как доказательство.

### R4-F01 — raw virtual URL в диагностике synthetic preview

Текущий source дефект конфиденциальности diagnostics, не факт production leak. `p3/runtime.ts:72–83` открывает проверенный локальный inbox path внутри iframe; `p3/preview-mail.ts:24–42` хранит адрес только внутренно и экспортирует parent opaque metadata. Из `runtime.ts:125–139` видно намеренную фильтрацию proof-bearing URLs на отправке controller state. Но `p0/pages-location.ts:114–141,143–165` отдельно передаёт полное виртуальное значение в history/POP console diagnostics без redaction; обработчики `app/routes/verify-email.tsx:10–15,33–44` и `reset-password.tsx:18–28` очищают соответствующий адрес уже в screen effect, а не на диагностической границе. Browser harness `tests/browser/ui-preview-p4/check.py:71–81,746–749` собирает console messages и включает их вместе с URL при failure, что расширяет аудиторию diagnostics. Это statically confirmed direct logging path; фактический runtime вывод и доступность логов не проверялись, значения не получались и не записывались.

Критерий устранения: диагностические события и failure artifacts должны передавать только не чувствительный тип перехода, route id и явно разрешённые поля без полного адреса/доказательств. Сверить весь класс console/error/failure report (History/POP, main/embedded, адресные stringify), не чинить один вызов. Проверки и исходы R9/R17 связать с этой строкой; исправление до полного прохода не назначать.

### R4-F02 — нормализованный адрес может перестать быть однозначно локальным

Source finding, без выполнения. `p0/pages-address.ts:11–20` отсекает protocol-relative форму только у исходной строки; позже берет pathname уже после URL normalization, но не проверяет повторно single-slash/path-only инвариант. При нормализации структура path может измениться, и следующий потребитель повторно интерпретирует результат как URL, а не непрозрачный путь (`main.tsx:29–32`, `pages-location.ts:46`). Даже без доказательства ухода на сеть это нарушает обязательный codec round-trip и гарантию одного origin. Сохранять тип/целостность canonical path на нормализованном выходе, одинаковые guards для href/fromUrl/parent inputs и не позволять последующему consumer менять authority. Не сохранять тестовый URL или вход, воспроизводящий нарушение, в аудите.

### R4-F03 — POP с одинаковым URL пропускает восстановление другой записи

Source finding. `pages-location.ts:134–138` хранит scroll identity по каждой браузерной history entry; `onPop:143–165` декодирует только virtual target и ранним return L153–155 пропускает смену идентичности, если pathname/query/hash совпали с последней записью. Разные реальные entries могут иметь одинаковый canonical path вследствие обычного PUSH с последующим REPLACE; scroll restore должно различать их по entry key, не по URL. Существующие POP-to-POP тесты не доказывают этот класс (`pages-location.test.ts:30–69`). Mixed POP→ordinary navigation отдельно квалифицирован ниже.

### R4-F04 — часть внутренних Markdown-ссылок на not-found уходит мимо форумного 404

Source finding. Обычная same-origin ссылка в форумном Markdown проходит shared port (`app/forum/markdown.tsx:324–329`). Для неизвестного виртуального пути внутри locale namespace реальный wildcard route `app/routes/not-found.ts:1–5` намеренно выдаёт canonical форумный 404. Но `pages-location.ts:16–31` классифицирует его как native только потому, что у leaf нет компонента/documentNavigation handle, и оставляет raw href вместо Pages bootstrap. Это отличие от обычного форумного Link и от требуемого forum wildcard/404 в текущем preview. Scope исправления: сохранять semantic 404 для обращений внутри виртуального route namespace, не переписывая выделенные static asset/resource/external/foreign-origin link classes.

### R4-F05 — незаконченный POP может присвоить свою history identity новому переходу

Подтверждено по источнику для явно отдельной семантики, не исполнялось. Одно общее состояние `restoringFromBrowser`/`browserScrollKey` (`pages-location.ts:99–101,129–138,157–165`) действует до callback завершения POP, но не привязано к тому router transition, чей commit обрабатывается. Обычный controller navigation вызывает тот же router, без передачи POP identity (`p3/runtime.ts:77–80`). В pinned [React Router 8.3.1 startNavigation](https://raw.githubusercontent.com/remix-run/react-router/react-router@8.3.1/packages/react-router/lib/router/router.ts#L1777-L1845) новый переход отменяет предыдущий и есть синхронная ветка успешного commit для hash-only навигации; она не ждёт callback завершения прерванной Promise. Поэтому новая обычная запись может быть ошибочно обработана как restoration старого POP: replace вместо push и неверный scroll key. Scope: привязать policy/history key к совпадающей transition и отдельно проверять прежние canceled/stale continuations. Существующая source-фиксация rapid POP→POP это не закрывает.

### Подтверждённые границы Auth и диагностики

- Источники Auth: `credential-path.ts` path-only/same-locale returns, `auth-mail-urls.server.ts` пять synthetic landing purposes, shared BrowserAddress scrub и explicit POST в verify/reset/credential/account; email/Google provider остаются локальными fixture transitions. Новая вкладка по clean URL создаёт новый runtime; та же вкладка, текущий синтетический inbox и защищённый переход — отдельный поддерживаемый сценарий. Production SSR no-store/referrer не означает такую гарантию для raw static preview address. Отдельные факты R9/R17 не выполнялись.
- Для R4-F01 проверены также downstream event sinks: P4 собирает console/error/network/socket; failure serializer и необработанный traceback проходят в запущенный workflow log/artifact. Static host обычные HTTP access logs отключает. Критерий допуска: только структурированные разрешённые поля (ID типа перехода, route/test ID, method/status/count), без произвольного URL/query/fragment, console/error/traceback, DOM или clipboard. Сохранять P0/P1 diagnostic contracts без сырых URL. Синтетические значения не выводились; фактический запуск не проводился.

### R4-F06 — профильный Website URL обходит общий адаптер для same-origin форумной страницы

`app/forum/profile.ts:24–47` разрешает Website URL как обычный HTTP(S) адрес без ограничения на внешний origin (жёсткая внешняя canonicalization касается поля GitHub). В `app/forum/profile-view.tsx:100` Website выводится непосредственным `href`, не `browserAddress().linkHref`, поэтому разрешённый адрес реального same-origin forum route не попадает в Pages codec. Scope по PLAN §9.1 распространяется на native same-origin anchors независимо от поля; внешний сайт/GitHub, rel, относительное ведение и production identity не меняются. Исправление должно сохранить допустимые внешние ссылки, а виртуальную форумную страницу превращать в canonical bootstrap. Не запускалось.

Весь класс найденных способов адресации закрыт по источникам; см. [сверку](R4-CENSUS.md) и [итог](R4-RESULT.md). Браузерная приёмка и fixes не запускались; найденные дефекты передаются не по одному, а по окончании полного прохода.
