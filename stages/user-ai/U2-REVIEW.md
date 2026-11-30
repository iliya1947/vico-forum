Этот файл фиксирует coordinator checkpoints bounded-этапа U2 самостоятельной задачи User AI / Vico Consultant.

# User AI U2 — coordinator checkpoint

Дата: 29.11.2026.

## Основание

Implementation PR: `#406`  
Branch: `feature/user-ai-u2`  
Accepted lower stage: U1 exact head `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`  
Reviewed U2 exact head: `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`

Business-Мира проверила весь U2-only diff от принятого U1 head: 15 файлов, 6 commits, без изменений U1 branch.

Подтверждено по source:

1. Scope ограничен U2: launcher/panel, in-tab store, context entry wiring, localization/RTL/accessibility и U2 identity correlation.
2. Persistent conversation storage, semantic retrieval/index, migrations, Workers AI/provider calls, production/Stage 6 и write authority не добавлены.
3. Editor context передаёт bounded destination/section identifiers; raw draft/body/attachments/DOM в Consultant request не входят.
4. Store создаётся per provider mount, не является module singleton; close сохраняет consultation, Finish/logout/account switch/revocation/pagehide/unmount очищают или инвалидируют private state.
5. U2-only `X-Vico-Consultant-Actor` не является authority: server сначала получает canonical session actor, optional header только сравнивается с ним; mismatch закрывается 409 до body/permissions. Headerless U1 contract сохранён.
6. Client принимает только same-origin localized server links и закрытый response shape.

## Checkpoint 1 — head 9c5dfd0

Итог: **HOLD**.

### Основной CI

CI run `46220626105` завершился **success** целиком.

Job `checks` — PASS:

1. accepted migration history;
2. Lint;
3. Typecheck;
4. Test;
5. Build;
6. Build UI preview;
7. migration metadata;
8. Drizzle schema parity.

Job `database` — PASS, включая PostgreSQL 17 migrations/constraints, schema/privilege checks и Worker smokes.

### Connected regression acceptance

На exact head прошли AP-10, SA01, SA03, SA04-J12/K5, SA06, SA07, SA08, AUTH-05, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block и другие завершённые triggered checks.

`AUTH-02b connected email verification Worker Chromium acceptance`, run `46220626266`, завершился **FAIL**. Business-Мира один раз повторила только failed job на том же exact head для классификации нестабильности. Attempt 2 снова завершился **FAIL** в том же browser step и после того же последнего успешного marker `AUTH07-reset-unsafe-return-falls-back-through-forgot`. Поэтому failure не классифицирован как случайный infrastructure flake.

`SA05 whole Owner deactivation connected acceptance`, run `46220625960`, на момент фиксации HOLD ещё выполнялся без зарегистрированного failure. Его итог не нужен для решения HOLD: новый correction head в любом случае потребует нового полного coordinator cycle. **Информация не проверена**: финальный conclusion этого старого-head SA05 run на момент фиксации checkpoint.

## U2-F01 — Consultant смонтирован на credential lifecycle routes и ломает существующий auth browser contract

Это current-task integration defect.

Подтверждённая цепочка:

1. Accepted U1 head проходил тот же `AUTH-02b` workflow: run `46214454304` — PASS.
2. U2 не меняет `reset-password.tsx` или credential lifecycle server modules; reset-password client chunk в U1 и U2 build остаётся тем же `reset-password-Cu-TbuXU.js`.
3. U2 меняет shared `locale-boundary.tsx`: `ConsultantProvider` теперь оборачивает весь localized `Outlet`.
4. Поэтому provider рендерит guest launcher/dialog не только на forum content, но также на `sign-in`, `sign-up`, `forgot-password`, `reset-password`, `verify-email` и `resend-verification`.
5. Guest dialog содержит собственный `a[href*="/sign-in?returnTo="]`.
6. `ResetPasswordPage` одновременно содержит штатный sign-in link.
7. После успешного reset существующий connected AUTH-02b contract обращается к unscoped strict locator `a[href*="/sign-in?returnTo="]`. На U2 DOM такой selector имеет как минимум два кандидата: штатный credential link и hidden Consultant guest-gate link. Это гарантированная strict-locator collision; ослаблять или переписывать AUTH-02b fixture ради U2 нельзя.
8. Отдельно `verify-email.tsx` явно сохраняет isolated document contract для token-bearing flow. `safeForumReturnPath` отсекает sensitive query/hash из returnTo, поэтому подтверждённого token leakage не найдено; проблема — сама лишняя U2 navigation surface внутри isolated credential lifecycle.

Требуемая correction boundary:

1. Consultant launcher/dialog не монтировать на credential lifecycle/auth routes: `sign-in`, `sign-up`, `forgot-password`, `reset-password`, `verify-email`, `resend-verification`.
2. Guest auth-gate сохранить на обычных forum surfaces, где он предусмотрен U2.
3. Не менять AUTH-02b fixture и не ослаблять его strict invariants, чтобы скрыть regression.
4. Не ломать same-actor store persistence на обычной forum/settings/locale navigation.
5. Проверить весь класс credential lifecycle routes, а не только `reset-password`.

## U2-F02 — отсутствует прямой connected Chromium acceptance нового Consultant UI

Это current-stage verification gap и blocker coordinator PASS.

U2 содержит browser-native contracts: один dialog, desktop nonmodal/mobile modal, Escape/focus return, RTL, visual viewport/mobile keyboard, route/locale continuity, guest gate и lifecycle cleanup. Текущие U2 unit/jsdom tests дают полезный source-level evidence, но real connected acceptance, который реально открывает Consultant panel, в repository/workflows не найден. Triggered generic acceptance проверяет shared shell regressions, но не проверяет новый panel как пользовательский сценарий.

Требование correction:

1. Добавить bounded U2 connected Worker/Chromium acceptance, применимый к U2 paths и `run:acceptance`.
2. Использовать реальный local Worker и canonical auth/DB path; inference/provider остаётся отсутствующим.
3. Минимально проверить:
   - guest gate на обычной forum page и отсутствие Consultant surface на credential lifecycle routes;
   - signed-in open/close/Finish;
   - same-actor route/locale continuity;
   - logout/account switch/revocation cleanup;
   - Search/topic/Help/Editor context entry boundary без raw Editor payload;
   - RTL/mobile modal, Escape и focus return;
   - reachability input/Send при narrow/visual viewport и применимом zoom/keyboard scenario.
4. Не подменять browser acceptance расширением jsdom assertions.

**Информация не проверена** на текущем head: фактическое поведение Consultant panel в real Chromium при mobile visual viewport/keyboard, native modal focus trap и 200% zoom.

## Решение

**U2 coordinator checkpoint: HOLD** на exact head `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`.

1. U2-F01 должен быть исправлен bounded correction.
2. U2-F02 должен быть закрыт прямым connected browser acceptance.
3. Ада выполняет source-level correction/self-check и не запускает/не анализирует CI.
4. После нового stable exact head Business-Мира заново запускает применимые CI/acceptance и повторяет полный U2 checkpoint.
5. U3 остаётся заблокирован до PASS U2.


## Checkpoint 2 — head dc2e89a

Reviewed exact head: `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`.  
Correction base: previous HOLD head `9c5dfd031af3dd52a9705a3fb2cf6f5337169e6a`.  
Accepted lower stage remains U1 `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; `main` remains `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

Итог: **HOLD**.

### Source correction review

Business-Мира проверила correction diff и взаимодействие с принятым U2 result.

1. Correction bounded: 7 файлов поверх предыдущего U2 head; полный U2 diff — 18 файлов. Provider/retrieval/U3+, migrations, production, secrets и write authority не добавлены.
2. `ConsultantForumBoundary` исключает шесть credential lifecycle routes по matched framework route ID, а не по строковому URL.
3. Закрытый Consultant dialog больше не содержит guest links или consultation body; instance-local store остаётся в layout и сохраняет нормальную same-actor continuity.
4. Добавлен отдельный `User AI U2 Consultant connected acceptance`: PostgreSQL 17, реальные migrations, built Worker, native auth и Chromium; UI/auth/DB не заменены mock-ами.
5. Existing AUTH-02b fixture/workflow и accepted U1 branch не изменены.

### U2-F01 — CLOSED

Credential lifecycle isolation подтверждена двумя независимыми runtime evidence:

1. Новый Consultant acceptance до последующего failure прошёл marker: guest gate + CSR/SSR exclusion всех шести credential routes + RU/HE aliases + zero turns.
2. `AUTH-02b connected email verification Worker Chromium acceptance`, run `46224127825` / run number 92, завершился **SUCCESS** на exact head `dc2e89a…`.

Следовательно прежняя regression с лишним Consultant sign-in link на reset-password закрыта. AUTH-02b fixture не ослаблялся.

### U2-F02 — direct browser acceptance добавлен, но PASS ещё не доказан

Missing-workflow finding закрыт структурно: отдельный direct Worker/Chromium acceptance существует и действительно исполняет приложение. Однако checkpoint requirement остаётся открытым до полного успешного прогона этого acceptance, потому что он дважды остановился раньше поздних lifecycle/mobile/context сценариев на U2-F03.

**Информация не проверена** на этом head для сценариев direct U2 acceptance, расположенных после точки U2-F03 и не достигнутых обоими прогонами. Физическая mobile OS keyboard и actual desktop browser zoom также не воспроизводятся буквально: текущий fixture использует bounded viewport/reflow и CDP 2x visualViewport evidence.

### Основной CI

CI run `46224128038` — **SUCCESS** целиком.

1. `checks` PASS: migration history, Lint, Typecheck, Test, Build, UI preview, migration metadata, Drizzle schema parity.
2. `database` PASS: PostgreSQL 17 migration/constraint checks, schema/privilege checks и Worker smokes, включая Better Auth Complaints, AccountState late-deactivation и protected Owner resource smoke.

### Connected regression acceptance

На exact head `dc2e89a…` завершились SUCCESS: AUTH-02b, AUTH-05, AP-10, SA01, SA03, SA04-J12, SA04-K5, SA06, SA07, SA08, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block и остальные завершённые triggered checks.

Два failure остаются current-task blockers:

1. `User AI U2 Consultant connected acceptance`, run `46224127910` — FAIL.
2. `SA05 whole Owner deactivation connected acceptance`, run `46224127821` — FAIL.

После diagnostic rerun только failed U2 job на том же exact head активных runs нет. Diagnostic rerun также FAIL.

### U2-F03 — Escape не закрывает desktop Consultant после completed turn

Это подтверждённый U2 runtime/accessibility defect.

Факты:

1. Direct U2 Chromium run `46224127910`, attempt 1, прошёл credential exclusion и затем на `check.py:287` вызвал `close_panel(page)`.
2. `close_panel` посылает только `page.keyboard.press("Escape")` и ожидает закрытия `dialog.consultant-panel`.
3. После третьего successful turn на Hebrew UI dialog остался `open` и видимым до timeout; никакого click/fixture substitute нет.
4. Business-Мира выполнила один diagnostic rerun failed job на том же exact head. Attempt 2 снова FAIL на той же `check.py:287` / `close_panel` и после того же первого `CONSULTANT_CONNECTED` marker.
5. Принятый PLAN U2 прямо требует: desktop nonmodal panel с корректным focus management и **Escape закрывает**.

Source diagnosis: Escape handler находится на самом `dialog` через `onKeyDown`; после send/pending/result focus lifecycle не имеет отдельной гарантии, что клавиатурное событие останется внутри dialog. Connected evidence доказывает внешний симптом; конкретный `document.activeElement` в момент failure не логировался, поэтому точная focus target **не проверена**.

Требуемая correction:

1. Гарантировать Escape-close после completed/error turn в реальном desktop Chromium, включая сценарий, когда submit во время pending меняет focus.
2. Не маскировать defect изменением acceptance на click Close или принудительным focus перед Escape.
3. Не красть focus у пользователя, если он сознательно перевёл его на разрешённую background surface desktop nonmodal режима.
4. Добавить source/unit regression на post-send focus/Escape lifecycle и сохранить connected assertion.
5. Повторно проверить close/reopen/Finish, mobile modal Escape/focus return и same-actor continuity как один класс focus lifecycle.

### U2-F04 — closed Consultant dialog конфликтует с существующим Owner-dialog consumer

Это current-task integration compatibility defect в результате добавления новой global dialog surface.

Факты:

1. SA05 run `46224127821` прошёл genuine Owner flow и EN/RU/HE native modal keyboard/cancel cases.
2. Затем `tests/browser/sa05/check.py:142` выполняет privacy assertion через `opage.locator('dialog').inner_text()`.
3. На U2 DOM locator разрешается в два элемента: открытый `.owner-deactivation-dialog` и закрытый `.consultant-panel`. Playwright останавливается strict-mode violation до проверки секрета.
4. Source search generic dialog consumers нашёл этот класс unscoped `locator('dialog')` в SA05, включая более позднюю проверку отсутствия dialog. Других `locator('dialog')` / `querySelector('dialog')` consumers в репозитории не найдено.

Correction boundary:

1. Сохранить production Owner dialog и его privacy/lifecycle semantics без изменений.
2. Поскольку SA05 assertions относятся именно к Owner deactivation dialog, bounded compatibility correction может сузить их к `.owner-deactivation-dialog` или эквивалентному точному role/name locator.
3. Не ослаблять secret assertion и не удалять проверку отсутствия Owner dialog; изменить только селектор так, чтобы он выражал прежний предмет проверки при появлении независимого Consultant dialog.
4. Повторно проверить весь найденный класс generic dialog consumers после правки.
5. Не расширять correction на ChatGPT-control или Admin/Moderation AI.

### Решение checkpoint 2

**U2 coordinator checkpoint: HOLD** на exact head `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`.

1. U2-F01 закрыт.
2. U2-F02 имеет настоящий direct acceptance, но его full PASS остаётся недоказан до закрытия U2-F03.
3. U2-F03 и U2-F04 требуют одного bounded correction cycle.
4. Ада выполняет полный source-level self-check correction и не запускает/не анализирует CI/acceptance.
5. После нового stable exact head Business-Мира заново запускает применимые CI/acceptance и повторяет весь U2 checkpoint.
6. U3 остаётся заблокирован до PASS U2.


## Checkpoint 3 — head e600b7e

Reviewed exact head: `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`.  
Correction base: checkpoint-2 HOLD head `dc2e89a17f6611f4c5caf0a44d83202eb5b374d5`.  
Accepted U1 remains `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`; `main` remains `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

Итог: **HOLD**.

### Correction source review

Correction diff проверен полностью:

1. 2 commits, 4 files поверх checkpoint-2 head.
2. `app/consultant/panel.tsx`: focus transfer выполняется синхронно **до** `store.prepare`, пока native Send ещё не disabled; refocus после async result не добавлен.
3. `panel.test.tsx`: добавлены success/error × desktop/mobile post-send focus/Escape regressions и отдельные desktop background-focus cases.
4. `tests/browser/sa05/check.py`: Owner-specific generic dialog selectors сужены до `dialog.owner-deactivation-dialog`; privacy/secret/absence assertions и production Owner behavior не ослаблены.
5. Repo search на exact head не находит оставшихся `locator('dialog')` в SA05.
6. Direct U2 fixture сохранил настоящий `Escape` close assertion; дополнительно corrected actor-switch identity assertion использует accessible name + canonical actor href вместо textContent декоративного avatar.
7. Provider/retrieval/U3+, production, migrations и задачи №1/№3 correction не затронула.

### Основной CI

CI run `46262593797` — **SUCCESS** целиком.

`checks` PASS:

1. accepted migration history;
2. Lint;
3. Typecheck;
4. Test;
5. Build;
6. Build UI preview;
7. migration metadata;
8. Drizzle schema parity.

`database` PASS:

1. PostgreSQL 17 migrations/constraints;
2. schema manifest and runtime privileges;
3. split-authority provisioning/credential diagnostics;
4. Worker build and split-Hyperdrive smoke;
5. Better Auth Complaints HTTP smoke;
6. AccountState late-deactivation smoke;
7. protected Owner resource/alias smoke.

### Connected regression acceptance

Все triggered generic/regression checks на exact head завершились **SUCCESS**, включая:

- AUTH-02b `46262593735`;
- AUTH-05;
- AP-10;
- SA01, SA03, SA04-J12/K5, SA05, SA06, SA07, SA08;
- Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block.

Активных exact-head runs нет.

### U2-F03 — CLOSED

Direct U2 acceptance run `46262593822` прошёл прежнюю точку F03 и продолжил выполнение:

1. guest/credential isolation — пройдено;
2. signed-in desktop Close/Finish/route-locale continuity — marker `CONSULTANT_CONNECTED signed-in desktop, Close/Finish, route/locale continuity, new tab/reload reset, responsive reflow and focus`;
3. пять real context entries и Editor canaries — пройдены;
4. real sign-out + native credential sign-in — пройдены.

Следовательно post-turn desktop Escape больше не блокирует connected Chromium path. Дополнительно main project tests на exact head PASS.

### U2-F04 — CLOSED

SA05 run `46262593948` — **SUCCESS** целиком, включая real Owner action, native dialog/privacy, late-write и cleanup scenarios. Scoped Owner selectors сохраняют прежний предмет проверки и устраняют collision с независимым Consultant dialog.

### U2-F02 — direct acceptance существует, full PASS всё ещё не доказан

Direct U2 acceptance теперь реально достигает actor-switch участка, но завершился FAIL до 401 revocation и mobile/RTL финальной части. Поэтому требование полного direct browser PASS остаётся открытым.

### U2-F05 — fixture гоняется со штатной revalidation на 409/401

Это current-task **test-fixture defect**, а не подтверждённый production runtime defect.

Подтверждённая цепочка:

1. В `tests/browser/user-ai-u2/check.py::send` после `page.expect_response` helper **безусловно** выполняет `data = response.json()` для любого ожидаемого status.
2. Actor-switch scenario меняет cookies браузерного context с actor A на actor B и отправляет реальный Consultant POST со stale expected actor A.
3. Production `requestConsultant` на 401/409 намеренно не читает JSON body, а возвращает `revoked`.
4. `panel.tsx` после `revoked` делает `store.revoke(pending)` и штатно запускает `revalidator.revalidate()`.
5. Run `46262593822` получил ожидаемый HTTP 409 и дошёл до `check.py:390`, после чего fixture упал в `send` на строке 116 при `response.json()`.
6. Playwright error: `Response body is not available for a response that was navigated away from. Read response.body() before triggering any navigation.`
7. Следовательно failure возникает из-за порядка действий fixture относительно штатной revalidation/navigation. Production status handling соответствует принятому contract; подтверждённого production defect по этому failure нет.

Correction requirements:

1. Убрать гонку чтения body после app-triggered revalidation для 409/401.
2. Не отключать/задерживать production revalidation, не добавлять sleep/retry и не мокать response.
3. Если JSON error body остаётся частью connected evidence, захватывать **реальный** Worker response body до его инвалидирования navigation/revalidation; альтернативно UI helper может проверять status/headers/request + observable app outcome, а exact body contract должен остаться проверенным отдельным real Worker request/source test.
4. Сохранить 409 stale-actor scenario, canonical actor switch assertions и 401 DB-revocation scenario.
5. Сохранить F03 real Escape assertion без принудительного focus/click workaround.
6. Новый stable head должен дать полный direct U2 PASS до конца, включая actor switch, 401 revocation, RTL native modal, Tab/Escape/focus return, reduced viewport и CDP 2x checks.

**Информация не проверена** на head `e600b7e…`: direct-U2 scenarios после точки `check.py:390`, в частности итоговая actor-B UI state после 409, real 401 revocation path и финальная mobile/RTL/visualViewport часть. Физическая mobile OS keyboard и actual desktop browser zoom также не воспроизводятся буквально; fixture использует viewport/reflow + CDP 2x proxy evidence.

### Решение checkpoint 3

**U2 coordinator checkpoint: HOLD** на exact head `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`.

1. U2-F01 — CLOSED.
2. U2-F03 — CLOSED.
3. U2-F04 — CLOSED.
4. U2-F02 остаётся open только потому, что direct acceptance ещё не завершился полным PASS.
5. U2-F05 требует bounded fixture correction.
6. Ада выполняет source-level correction/self-check и не запускает/не анализирует CI/acceptance.
7. После нового stable exact head Business-Мира заново запускает applicable checks и повторяет U2 checkpoint.
8. U3 остаётся заблокирован до PASS U2.


## Дополнительный полный проход checkpoint 3

После замечания владельца Business-Мира повторно проверила **весь U2 result на том же exact head `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`**, а не только последний CI failure. Повторно сопоставлены все 19 U2 файлов с принятым U2 contract, весь direct Chromium fixture до конца, actor/session lifecycle, dialog/focus consumers, credential boundary, context entries, persistence boundary, CSS overlay/visualViewport и accepted U1 integration.

Предыдущий handoff «исправить только U2-F05» **считать superseded**. До нового coordinator cycle Ада должна получить единый bounded package **U2-F05 + U2-F06 + U2-F07**.

### U2-F06 — cross-tab / cross-window account change не закрывает старое private consultation до следующего канонического refresh

Это current-task privacy/lifecycle defect.

Подтверждённая source chain:

1. PLAN U2 требует: logout/account switch очищают всю consultation state.
2. `ConsultantProvider` хранит actor-specific questions/draft/result в instance-local store.
3. Для изменений в другой вкладке текущий код подписан только на `visibilitychange`, и только при `actor && hasConsultation`.
4. При возврате вкладки handler сначала вызывает `store.invalidateObservation(false)`, затем `revalidator.revalidate()`.
5. `invalidateObservation(false)` отменяет pending и удаляет cards, **но сохраняет старые questions, draft, consultationId и actor**.
6. Пока async revalidation не вернула новый canonical actor, вычисления `consultation` / `admitted` не зависят от identity-refresh barrier; старый actor A state может оставаться renderable.
7. Отдельного auth BroadcastChannel/session subscription или `window.focus` refresh в текущем HeaderAuthProvider/AuthControls нет.
8. Direct fixture actor-switch это подтверждает на уровне сценария: после native cookie sign-out A + sign-in B он оставляет `U2-STALE-QUESTION` / `U2-STALE-DRAFT` в текущей странице A и очищает их только после следующего Consultant POST, который получает 409.
9. Поэтому account switch в другом tab/window может оставлять private state A видимым до revalidation либо вообще до следующего действия, если исходное окно не получает visibility transition.

Correction requirements:

1. Ввести identity-freshness barrier для возврата/фокуса tab/window и иных поддерживаемых cross-context auth changes.
2. Пока canonical identity refresh не завершён, не показывать и не разрешать отправлять старые actor-specific turns/draft/result.
3. Если canonical actor тот же — восстановить ту же in-tab consultation без потери данных; если logout/account switch — очистить state до показа новой identity.
4. Не подменять это обязательным Consultant POST: stale private data должно закрываться без «отправь вопрос, чтобы узнать, кто ты».
5. Добавить source/unit coverage и direct connected cross-tab/window scenarios с shared cookies:
   - A consultation → logout в другом page/window → возврат/фокус исходной страницы → отсутствие A canary до взаимодействия с Consultant;
   - A → B в другом page/window → то же требование;
   - logout → повторный login **того же actor A** в другом context не должен сохранять consultation через разрыв auth-session;
   - same active session/actor background→return сохраняет consultation.
6. Тот же refresh boundary должен закрывать stale privileged cards при внешнем permission downgrade: на focus/return сначала убрать stale protected result и проверить canonical loader/permission state до дальнейшей выдачи.
7. Не использовать localStorage/cookie transcript/Broadcast payload с private text.

### U2-F07 — direct U2 acceptance fail-fast скрывает независимые поздние дефекты

Это current-stage verification-harness defect и прямая причина поштучного discovery.

Факты:

1. `tests/browser/user-ai-u2/check.py` выполняет guest, desktop continuity, context entries, logout, actor-switch, 401 revocation и mobile/RTL в одной последовательной outer `try`.
2. Внутри используются обычные `assert`/Playwright expects без per-group aggregation.
3. Первый failure завершает основной сценарий; все независимые группы ниже точки failure не выполняются.
4. На checkpoint 2 F03 остановил suite до actor-switch/401/mobile.
5. После F03 correction checkpoint 3 дошёл только до F05 и снова остановил 401/mobile.
6. Такой fixture не позволяет coordinator review выполнить обязательное правило «не прекращать проверку после первой ошибки» на одном exact head.

Correction requirements:

1. Разделить direct acceptance на независимые логические группы либо jobs минимум:
   - guest/credential isolation с Sign in/Register в EN/RU/HE;
   - signed-in persistence/context с реальной continuity Search → topic → Help/Editor → Settings → locale switch;
   - logout;
   - actor-switch / real 409;
   - independently seeded session-revocation / real 401;
   - mobile/RTL/viewport.
2. Failure внутри группы может остановить зависимые шаги этой группы, но **не должен блокировать независимые последующие группы**; 409 и 401 не объединять так, чтобы первый скрывал второй.
3. Собирать все group failures с точными labels/evidence и завершать workflow failure только после выполнения всех доступных независимых групп.
4. Каждая группа должна получать собственный безопасный page/context/account/session state или явно восстанавливать необходимые preconditions, чтобы продолжение после failure не давало ложных результатов.
5. Не ослаблять assertions ради aggregation; real Worker/PostgreSQL/native auth/Chromium остаются обязательными.
6. В signed-in/identity coverage включить same-actor permission downgrade и проверить удаление stale privileged cards после canonical refresh.
7. F05 actor-switch 409/401 body race исправить внутри этой структуры, чтобы 409/401 failure не блокировал mobile/RTL группу.

### Итог полного прохода checkpoint 3

Подтверждённый единый correction package на текущем head:

1. **U2-F05** — direct fixture race чтения 409/401 body после штатной revalidation/navigation.
2. **U2-F06** — old-actor private consultation не имеет identity-freshness barrier при cross-tab/window auth change.
3. **U2-F07** — direct acceptance fail-fast не выполняет все независимые проверки после первого failure.

Дополнительных подтверждённых production defects в остальных проверенных U2 boundaries на этом head не найдено.

Не считать U2-F02 закрытым до полного direct connected PASS после исправления всего пакета. **Информация не проверена**: physical mobile OS keyboard и literal desktop browser zoom; текущая automation использует reduced viewport/reflow + CDP 2x proxy evidence.

U3 остаётся заблокирован.


## Checkpoint 4 — head e02b26a

Reviewed exact head: `e02b26a00d668bb0c1561df87b05350e5eace806`.  
Previous HOLD head: `e600b7ec34d71034752afa3ef9d661e9e1b2bb00`.  
Accepted U1 base: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.  
`main` remains `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

Итог: **HOLD**.

Business-Мира завершила весь доступный coordinator cycle до конца: correction diff, весь U2 result относительно accepted U1, основной CI, все triggered regression acceptance и все 15 direct-U2 browser groups. Проверка не остановлена после первого failure.

### Полный source review

Correction `e600b7e…e02b26a` проверена полностью: 6 commits, 19 correction files; полный U2 diff от accepted U1 — 25 files. #406 остаётся stacked непосредственно на accepted U1; lower stage не изменён.

Подтверждено:

1. F05 correction не меняет production timing: UI fixture на 401/409 проверяет status/headers/request и observable cleanup, а exact error DTO — отдельным real Worker request; retries/sleeps/mocked response не добавлены.
2. Session continuity теперь привязана к domain-separated SHA-256 observation canonical session ID + actor, а не к bearer token; смена session ID при том же actor сбрасывает private consultation.
3. Store freshness gate отменяет pending, скрывает actor text/result от render/send на suspension, сохраняет same-session turns/draft только в памяти и не принимает late response.
4. Locale loader выдаёт fresh observation, Worker делает authenticated framework HTML/Router data `private, no-store`; expected actor/session guards остаются mismatch guards и не становятся authority.
5. Cross-context notification передаёт только константу, без user/session/consultation/private payload.
6. F07 harness действительно выполняет независимые groups с isolated contexts/accounts и агрегирует failures в конце.
7. Credential isolation, context-entry boundaries, no-persistence, EN/RU/HE, RTL/modal/focus, Editor canaries, accepted U1 server navigation/authorization и shared auth/runtime reverse consumers повторно проверены. Нового подтверждённого production blocker в остальных U2 boundaries не найдено.
8. Broad auth/runtime changes проверены также существующими exact-head regression suites; подтверждённой regression вне U2 нет.

### Основной CI

CI run `46269407991` — **SUCCESS** полностью.

`checks` PASS:

1. accepted migration history;
2. Lint;
3. Typecheck;
4. Test;
5. Build;
6. Build UI preview;
7. migration metadata;
8. Drizzle schema parity.

`database` PASS:

1. PostgreSQL 17 migrations/constraints;
2. schema manifest/runtime privileges;
3. split-authority provisioning;
4. credential diagnostics/recovery/bootstrap compensation;
5. Worker build/smoke;
6. Better Auth Complaints HTTP smoke;
7. AccountState late-deactivation;
8. protected Owner resource/alias smoke.

### Общие regression acceptance

Все triggered generic/regression checks на exact head завершились **SUCCESS**; active runs отсутствуют.

В том числе PASS: AUTH-02b, AUTH-05, AP-10, SA-01, SA-03, SA04-J12/K5/L3/M2/N/S, SA05, SA06, SA07, SA08, Topic Watch, Topic Bookmarks, Own topic title, Personal Mute/Block.

### Direct U2 acceptance — полный агрегированный результат

Run `46269407950` завершился FAILURE, но F07 aggregation сработала: **все 15 groups были реально выполнены**, включая группы после failures.

PASS — 10 groups:

1. `guest-en`;
2. `guest-ru`;
3. `guest-he`;
4. `desktop-lifecycle`;
5. `context-entries`;
6. `continuity-chain`;
7. `logout-local`;
8. `stale-409`;
9. `revoked-401`;
10. `mobile-rtl-viewport`.

FAIL — 5 groups:

1. `cross-context-logout`;
2. `cross-context-switch`;
3. `cross-context-same-actor-relogin`;
4. `cross-context-same-session`;
5. `permission-downgrade`.

Все пять failures имеют **одну и ту же точку до своих различающихся auth/permission mutations**:

`tests/browser/user-ai-u2/check.py:533`

```python
page.wait_for_function("!document.hasFocus()")
```

Каждая группа timeout на этом precondition в `other_page`. Следовательно этот run **не доказывает production failure F06**: logout/switch/relogin/downgrade действия в этих пяти groups ещё не были достигнуты.

### U2-F05 — CLOSED

Direct groups `stale-409` и `revoked-401` обе PASS.

1. Real stale actor POST получил canonical 409.
2. UI cleanup/revalidation завершились без прежнего response-body race.
3. Fresh actor B consultation создана отдельно.
4. Independently seeded DB revocation получил real 401 и очистил consultation.
5. Exact 409/401 error DTO проверен отдельным real Worker request.

### U2-F07 — CLOSED

Harness больше не fail-fast на уровне whole suite:

1. после пяти cross-context failures была выполнена финальная `mobile-rtl-viewport` group и она PASS;
2. все 15 group results записаны;
3. workflow завершил failure только после агрегирования списка failed groups.

### U2-F06 — OPEN: production correction source-reviewed, connected evidence заблокирован

Source correction freshness barrier не опровергнута текущим run, но обязательные connected cross-context cases не дошли до проверяемых transitions. Поэтому F06 нельзя закрыть.

### U2-F08 — invalid cross-context focus precondition в connected fixture

Это current-task **verification-harness defect**, а не установленный production defect.

Факты:

1. `real_focus` отключает CDP focus emulation и вызывает `page.bring_to_front()`.
2. `other_page` после активации второй page требует, чтобы исходная page обязательно дала `document.hasFocus() === false`.
3. В actual headless Chromium этого не произошло ни в одном из пяти независимых scenarios; все пять timeout на одной строке 533.
4. Failure происходит до sign-out/account switch/relogin/permission mutation, поэтому outcome F06 не проверяется.
5. Остальные 10 groups, включая 409/401 и mobile/RTL, выполняются независимо и PASS.

Correction requirements:

1. Исправить только cross-context acceptance precondition/driver, не менять production freshness code без нового runtime evidence.
2. Не использовать обязательное `!document.hasFocus()` как доказательство перехода, пока выбранный Chromium primitive реально не обеспечивает этот observable state в CI.
3. Cross-context logout/switch/relogin должны использовать реальные browser pages с общими cookies и реальные native auth actions/notification path; исходная page должна доказуемо скрыть old private canary и не отправить Consultant POST до canonical refresh.
4. Same-session return и permission-downgrade должны упражнять реальный production freshness trigger через browser lifecycle/visibility/focus mechanism, который фактически воспроизводим в connected Chromium. Не подменять это ручным `window.dispatchEvent` или прямым вызовом внутренней функции.
5. Сохранить пять groups независимыми; один failure не должен скрывать остальные.
6. Сохранить уже проходящие F05/F07 groups и все прежние strict assertions.
7. Ада обязана проверить весь исправленный cross-context class и весь direct fixture до конца на source level, но не запускает/не анализирует CI/acceptance.

### Решение checkpoint 4

1. U2-F01 — CLOSED.
2. U2-F03 — CLOSED.
3. U2-F04 — CLOSED.
4. U2-F05 — CLOSED.
5. U2-F07 — CLOSED.
6. U2-F06 — OPEN до connected proof.
7. U2-F08 — OPEN, bounded acceptance-driver correction.
8. U2-F02 — OPEN до полного direct connected PASS.
9. Новых подтверждённых production defects после полного source/CI/regression/direct-group review не найдено.
10. U3 остаётся заблокирован.

**Информация не проверена**: фактические F06 cross-context outcomes на этом head из-за F08; physical mobile OS keyboard и literal desktop browser zoom. Текущая mobile automation подтверждает reduced viewport/reflow + real CDP 2x proxy evidence.


## Checkpoint 5 — head 1d7e41dc

Reviewed exact head: `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`.  
Previous HOLD head: `e02b26a00d668bb0c1561df87b05350e5eace806`.  
Accepted U1 base: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.  
`main` remains `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

Итог: **HOLD**.

Business-Мира завершила весь доступный coordinator cycle на exact head: correction diff, весь U2 scope с переносом предыдущего production review на неизменные blobs, основной CI, все triggered regression acceptance и два полных независимых direct-U2 runs. Проверка не остановлена после первого failure.

### Correction diff

`e02b26a…1d7e41dc` — ровно один commit и два verification-файла:

1. `.github/workflows/user-ai-u2-browser.yml` — direct fixture запускается под `xvfb-run -a`.
2. `tests/browser/user-ai-u2/check.py` — пять cross-context groups переведены на отдельные headed Chromium instances и новый focus driver.

Production U2, accepted U1, migrations, routes, auth implementation и DB code не изменены. #406 остаётся stacked прямо на accepted U1.

### Основной CI

Run `46512751814` — **SUCCESS** полностью.

`checks` PASS: migration history, Lint, Typecheck, Test, Build, UI preview, migration metadata, Drizzle parity.

`database` PASS: PostgreSQL 17 migrations/constraints, schema/runtime privilege probes, split-authority provisioning, credential diagnostics/recovery/bootstrap compensation, Worker build/smoke, Better Auth Complaints smoke, AccountState late-deactivation и protected Owner resource/alias smoke.

### Общие regression acceptance

Все обязательные U2-related generic/regression suites получили same-head PASS evidence, включая AUTH-02b/05, SA-01/03, SA04-J12/K5/L3/M2/N/S, SA05/06/07/08, Topic Watch, Topic Bookmarks, Own topic title и Personal Mute/Block.

AP-10 имеет один same-head success `#1820` и один duplicate-dispatch failure `#1822`. Failure `#1822` — transport `ECONNRESET` на локальный Worker POST `/en/admin/measures`; три остальные AP-10 jobs в том же run PASS. U2 correction не меняет AP-10/production code. При наличии same-head полного AP-10 PASS это классифицировано как transient runner/local-Worker failure, а не подтверждённый U2 source defect.

### Direct U2 — два независимых полного run

Из-за повторного coordinator label dispatch были получены два independent runs:

1. `46512749445` / run #7;
2. `46512777514` / run #9.

Оба выполнили **все 15 groups** и дали одинаковый результат.

PASS — 10 groups:

1. `guest-en`;
2. `guest-ru`;
3. `guest-he`;
4. `desktop-lifecycle`;
5. `context-entries`;
6. `continuity-chain`;
7. `logout-local`;
8. `stale-409`;
9. `revoked-401`;
10. `mobile-rtl-viewport`.

FAIL — те же 5 groups в обоих runs:

1. `cross-context-logout`;
2. `cross-context-switch`;
3. `cross-context-same-actor-relogin`;
4. `cross-context-same-session`;
5. `permission-downgrade`.

Во всех 10 failure instances точка одна и та же:

`tests/browser/user-ai-u2/check.py:552`

```python
page.wait_for_function("!document.hasFocus()", polling=50)
```

Она находится в `background_original` после `other.bring_to_front()`. До sign-out/switch/relogin/permission mutation сценарии не доходят.

Следовательно:

1. **F08 correction не сработал на runner.**
2. **F06 по-прежнему не имеет connected proof и не опровергнут production failure evidence.**
3. Повторяемость в двух independent runs исключает одиночный runner flake именно для F08.

### Установленная причина F08

Проверена актуальная первичная документация Playwright 1.62 API/model и Chrome DevTools Protocol:

- https://playwright.dev/python/docs/pages
- https://playwright.dev/python/docs/api/class-page#page-bring-to-front
- https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setFocusEmulationEnabled

Playwright прямо документирует, что **каждая Page в BrowserContext ведёт себя как focused, active page**; `bring_to_front()` лишь activates tab и не является контрактом, что другая Playwright Page начнёт возвращать `document.hasFocus() === false`. CDP `Emulation.setFocusEmulationEnabled` — experimental emulation control; отключение его на candidate не создало требуемой runner semantics.

Поэтому `document.hasFocus()` соседней Playwright Page нельзя использовать как обязательное доказательство production blur/background transition.

### U2-F08 — OPEN, correction 2 requirements

1. Не менять production Consultant/session freshness code без нового runtime evidence.
2. Удалить `document.hasFocus() === false` как cross-page acceptance contract.
3. Не считать `page.bring_to_front()` само по себе доказательством реального blur/visibility lifecycle.
4. Для cross-context **auth** cases (logout, A→B, same-actor relogin) отдельно проверить реальный supported notification path:
   - реальные sibling page/window, shared cookies;
   - native sign-out/sign-in;
   - constant BroadcastChannel notification без private payload;
   - original old canary/gate закрывается и canonical identity обновляется без нового Consultant POST;
   - focus precondition для этих auth events не требуется.
5. Для **same-session return** и **permission downgrade** нужен реально воспроизводимый browser/OS lifecycle trigger, потому что BroadcastChannel auth signal отсутствует:
   - passive instrumentation может только наблюдать реальные `blur`/`focus`/`visibilitychange`;
   - требовать trusted browser event (`event.isTrusted`) и observable production gate (`data-consultant-refreshing`, question hidden), а не искусственный state;
   - не использовать ручной `dispatchEvent`, прямой internal-handler call или fake auth.
6. Если остаётся headed Chromium/Xvfb, нужен actual OS/window activation primitive либо другой browser primitive, который на runner фактически создаёт trusted production lifecycle event. Playwright `bring_to_front` alone недостаточен.
7. После foreground/return подтвердить canonical revalidation:
   - same active session сохраняет consultation ID, turns/draft, но старые cards не возвращаются до нового turn;
   - permission downgrade убирает protected card и следующий result не содержит admin feature/href.
8. Сохранить real Worker/PostgreSQL/native auth, 15 independent groups и aggregate failure; 10 уже проходящих groups и F05/F07 strict assertions не ослаблять.
9. Авторская проверка должна охватить весь direct fixture и весь U2 result; CI/acceptance Ада не запускает и не анализирует.

### Решение checkpoint 5

1. U2-F01 — CLOSED.
2. U2-F03 — CLOSED.
3. U2-F04 — CLOSED.
4. U2-F05 — CLOSED.
5. U2-F07 — CLOSED.
6. U2-F06 — OPEN до connected proof.
7. U2-F08 — OPEN; first correction ineffective, требуется correction 2 по verified Playwright semantics.
8. U2-F02 — OPEN до полного direct connected PASS.
9. Новых production defects на неизменном production U2 коде этим checkpoint не подтверждено.
10. U3 остаётся заблокирован.

**Информация не проверена**: фактические F06 cross-context outcomes; physical mobile OS keyboard и literal desktop browser zoom. Mobile proxy evidence (reduced viewport/reflow + real CDP 2x) продолжает PASS.


## Checkpoint 6 — head 8eb76fe

Reviewed exact head: `8eb76fe66c263359ad95aca5f8599c171d1f1a04`.  
Previous HOLD head: `1d7e41dc804ce11b08e2fa6a5067503f655ba17c`.  
Accepted U1 base: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.  
`main` remains `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.

Итог: **HOLD**.

Business-Мира завершила весь exact-head coordinator cycle до конца: correction diff, проверка всех трёх verification-файлов, primary Playwright service-worker/network semantics, основной CI, все triggered regression acceptance и все 15 direct-U2 groups. Проверка не остановлена после первого failure.

### Correction diff

`1d7e41dc…8eb76fe` — один commit, только verification infrastructure:

1. `.github/workflows/user-ai-u2-browser.yml`;
2. `tests/browser/user-ai-u2/check.py`;
3. новый `tests/browser/user-ai-u2/native_browser.py`.

Production U2, accepted U1, routes/auth/DB implementation и migrations не изменены. #406 остаётся stacked непосредственно на accepted U1.

### Основной CI

Run `46521049739` — **SUCCESS** полностью.

`checks` PASS: migration history, Lint, Typecheck, Test, Build, UI preview, migration metadata, Drizzle parity.

`database` PASS: PostgreSQL 17 migrations/constraints, schema/runtime privileges, split-authority provisioning, credential diagnostics/recovery/bootstrap compensation, Worker build/smoke, Better Auth Complaints smoke, AccountState late-deactivation и protected Owner resource/alias smoke.

### Общие regression acceptance

Все фактически выполнявшиеся exact-head regression checks завершились **SUCCESS**; active runs отсутствуют.

В том числе PASS: AUTH-02b, AUTH-05, AP-10, SA-01, SA-03, SA04-J12/K5/L3/M2/N/S, SA05, SA06, SA07, SA08, Topic Watch, Topic Bookmarks, Own topic title и Personal Mute/Block.

### Direct U2 acceptance

Run `46521048666` / run #10 выполнил все 15 independent groups.

PASS — 13 groups:

1. `guest-en`;
2. `guest-ru`;
3. `guest-he`;
4. `desktop-lifecycle`;
5. `context-entries`;
6. `continuity-chain`;
7. `logout-local`;
8. `stale-409`;
9. `revoked-401`;
10. `cross-context-logout`;
11. `cross-context-switch`;
12. `cross-context-same-actor-relogin`;
13. `mobile-rtl-viewport`.

FAIL — 2 groups:

1. `cross-context-same-session`;
2. `permission-downgrade`.

Обе failures имеют одинаковую точку **до native hide/restore lifecycle**:

`tests/browser/user-ai-u2/check.py:224`

```python
assert not current.pages and not current.service_workers
```

Call chain в обеих groups: `run_group → scenario → account → context`.

### Что доказано по F06/F08

1. Три cross-context auth cases теперь полностью PASS:
   - logout;
   - actor A → B;
   - logout → login same actor/new session.
2. Они используют real sibling page/window, shared cookies, native auth и constant BroadcastChannel notification; прежний cross-page `document.hasFocus()` contract отсутствует.
3. Следовательно auth-notification часть F06 connected proof получена.
4. F05 и F07 остаются CLOSED; real 409/401 и aggregate independent groups PASS.
5. Native OS lifecycle часть F06 — same active session return и permission downgrade — **не проверена**, потому что обе groups останавливаются ещё при подготовке default CDP context.

### U2-F09 — overly broad native default-context emptiness invariant

Это current-task verification-harness defect; production defect этим run не подтверждён.

Факты:

1. `native_browser.native_chromium()` после `connect_over_cdp(..., no_defaults=True)` уже требует один default context и отсутствие pages перед передачей browser в scenario.
2. Затем `check.py::context` повторно требует одновременно `not current.pages and not current.service_workers`.
3. На runner обе native groups стабильно падают на этом объединённом assertion до создания app page.
4. Текущий error evidence не разделяет, какая именно половина combined assertion стала false в этот момент. **Информация не проверена:** конкретный pre-existing Worker URL либо появившаяся page между двумя assertions.
5. Для цели теста запрещать **любой** Chrome-internal service worker шире необходимого. Существенный security/network invariant — отсутствие app-origin service worker/controller, способного перехватить Vico requests и обойти ожидаемую page routing/observation.
6. По актуальной primary Playwright документации:
   - `browser_context.service_workers` перечисляет существующие Chromium service workers;
   - context `serviceworker` event наблюдает новые workers;
   - service worker способен перехватывать page requests, поэтому app-origin worker должен быть явно запрещён/проверен;
   - для externally launched default context `service_workers="block"` задать постфактум нельзя.

Primary sources:
- https://playwright.dev/python/docs/service-workers
- https://playwright.dev/python/docs/api/class-browsercontext

### F09 correction requirements

1. Не менять production Consultant/session code без нового runtime evidence.
2. Разделить page и service-worker preconditions; не оставлять combined assertion без диагностики.
3. Default context остаётся fresh disposable profile. До app navigation:
   - не должно быть Vico/app-origin HTTP(S) page;
   - не должно быть Vico/app-origin service worker;
   - если Chrome создаёт безопасную internal/blank startup page, обрабатывать её явно и детерминированно, не ослабляя external-network guard.
4. Existing/new service workers проверять по origin/scope, а не запрещать все browser-internal workers целиком. Любой service worker с Vico base origin — blocker группы.
5. После app page creation дополнительно доказать:
   - page не controlled Vico service worker;
   - app responses не получены from Vico service worker;
   - external-request guard и real Worker network observation сохранены.
6. Не маскировать failure отключением network assertions или произвольным игнорированием HTTP(S) workers/pages.
7. Сохранить actual Openbox/Xvfb native minimize/restore path и passive trusted visibility/focus instrumentation.
8. После исправления обе native groups должны дойти до и проверить:
   - same active session: private gate на hide, canonical revalidation на return, consultation ID/binding/turns/draft сохранены, stale cards не возвращены;
   - permission downgrade: protected card скрыт на hide/refresh, canonical authorization downgraded, следующий result без admin feature/href.
9. Сохранить 13 уже проходящих groups, F05/F07 и strict credential/context/mobile assertions.
10. Полный author self-check всего U2 result и всего direct fixture; CI/acceptance Ада не запускает и не анализирует.

### Решение checkpoint 6

1. U2-F01 — CLOSED.
2. U2-F03 — CLOSED.
3. U2-F04 — CLOSED.
4. U2-F05 — CLOSED.
5. U2-F07 — CLOSED.
6. U2-F08 — auth-path correction доказана; native lifecycle часть блокируется F09.
7. U2-F06 — PARTIAL: три auth cross-context cases PASS; same-session return и permission downgrade остаются OPEN.
8. U2-F09 — OPEN, bounded native-driver correction.
9. U2-F02 — OPEN до full direct connected PASS.
10. Новых подтверждённых production defects на этом exact head не найдено.
11. U3 остаётся заблокирован.

**Информация не проверена**: actual same-session/permission-downgrade F06 outcomes на native lifecycle после точки F09; physical mobile OS keyboard и literal desktop browser zoom. Mobile proxy evidence (reduced viewport/reflow + real CDP 2x) PASS.


## Checkpoint 7 — head 54d40d5

Reviewed exact head: `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.  
Previous HOLD head: `8eb76fe66c263359ad95aca5f8599c171d1f1a04`.  
Accepted U1 base: `fb1495a26ad6acfcf6e3da87fe8aeaa05c3f6712`.

Итог: **PASS**.

Business-Мира завершила полный U2 coordinator checkpoint до конца: correction diff, весь U2 source contract относительно accepted U1, direct/reverse consumers, основной CI, database job, все triggered regression acceptance и все 15 direct-U2 browser groups. Проверка не остановлена после первого finding.

### Source review

1. Correction `8eb76fe…54d40d5` — один commit и только verification infrastructure:
   - `tests/browser/user-ai-u2/check.py`;
   - `tests/browser/user-ai-u2/native_browser.py`;
   - новый `tests/browser/user-ai-u2/native_isolation.py`.
2. Production U2, accepted U1, routes/auth/session/DB/migrations не изменены.
3. F09 guard проверен по всему native lifecycle: startup → app navigation → pre-hide → trusted hide/restore → canonical refresh → final turn.
4. Fresh default context допускает только явно безопасные blank/internal startup pages; Vico/app-origin или arbitrary external HTTP(S) startup page закрывает группу.
5. Existing/new Vico-origin service worker, controller, registration и app response `from_service_worker` закрывают группу; browser-internal/non-Vico worker сам по себе не трактуется как перехват Vico traffic.
6. Existing external-network/turn observation сохранён.
7. U2 response/client DTO boundary повторно проверена. `feature` на клиенте остаётся bounded opaque server-selected token намеренно: полный privileged feature registry не экспортируется в client bundle, клиент не использует token как authority, а continuation на следующем POST заново проходит server-side `isConsultantFeature` и current permission/canonical resource checks. Это не blocker closed-DTO contract.
8. Остальные ранее проверенные U2 production blobs неизменны; новых подтверждённых source defects не найдено.

### Основной CI

Run `46530422211` / CI #10061 — **SUCCESS** полностью.

`checks` PASS:

1. accepted migration history;
2. Lint;
3. Typecheck;
4. Test;
5. Build;
6. Build UI preview;
7. migration metadata;
8. Drizzle schema parity.

`database` PASS:

1. clean PostgreSQL 17 migrations and constraints;
2. production schema manifest parity;
3. runtime privilege probes;
4. split-authority web relation provisioning;
5. web credential diagnostics/recovery/bootstrap compensation;
6. Worker build;
7. split-Hyperdrive Worker smoke;
8. Better Auth Complaints HTTP smoke;
9. AccountState late-deactivation smoke;
10. protected Owner resource/alias smoke.

### Direct U2 connected acceptance

Run `46530421977` / run #12 — **SUCCESS**.

Все 15 independent groups PASS:

1. `guest-en`;
2. `guest-ru`;
3. `guest-he`;
4. `desktop-lifecycle`;
5. `context-entries`;
6. `continuity-chain`;
7. `logout-local`;
8. `stale-409`;
9. `revoked-401`;
10. `cross-context-logout`;
11. `cross-context-switch`;
12. `cross-context-same-actor-relogin`;
13. `cross-context-same-session`;
14. `permission-downgrade`;
15. `mobile-rtl-viewport`.

Connected evidence подтверждает:

- credential route isolation и guest gates EN/RU/HE;
- desktop Close/Finish, route/locale continuity и in-tab-only consultation;
- все пять context entries без raw Editor payload/publication;
- real logout, stale actor 409 и DB-revoked 401;
- cross-context logout/switch/same-actor new-session relogin;
- native OS hide/restore with same binding/consultation preservation;
- permission downgrade removes stale privileged cards before next turn;
- RTL native modal, keyboard/focus, reduced-height and real CDP 2x visual viewport proxy;
- F09 startup/service-worker isolation guard не зафиксировал violations.

### Общие regression acceptance

Все фактически исполнявшиеся exact-head regression checks — **SUCCESS**; failures и active runs отсутствуют.

PASS в том числе:

- AUTH-02b;
- AUTH-05;
- AP-10;
- SA-01;
- SA-03;
- SA04-J12/K5/L3/M2/N/S;
- SA05;
- SA06;
- SA07;
- SA08;
- Topic Watch;
- Topic Bookmarks;
- Own topic title;
- Personal Mute/Block;
- Manual PR controls.

### Закрытие findings

1. U2-F01 — CLOSED.
2. U2-F02 — CLOSED: direct connected acceptance существует и full PASS.
3. U2-F03 — CLOSED.
4. U2-F04 — CLOSED.
5. U2-F05 — CLOSED.
6. U2-F06 — CLOSED: auth notifications + same-session native return + permission downgrade connected proof PASS.
7. U2-F07 — CLOSED.
8. U2-F08 — CLOSED.
9. U2-F09 — CLOSED.

### Решение

**U2 coordinator checkpoint: PASS** на exact head `54d40d5bf052da48a24ae8c593f4fd0ff16563c9`.

1. #406 не merge: это промежуточная stacked ступень.
2. U2 head становится accepted lower stage для U3.
3. U3 может быть активирован отдельным stacked draft PR поверх exact U2 head.
4. U4 остаётся заблокирован до PASS U3, поскольку зависит от U2 + U3.
5. External provider/Workers AI, production resources, secrets и U5/U6 не активированы.

Ограничение evidence: физическая mobile OS keyboard и буквальный desktop browser zoom автоматизацией не воспроизводятся; U2 имеет passing reduced viewport/reflow и real CDP 2x visual-viewport proxy. Это не блокирует принятый U2 checkpoint.
