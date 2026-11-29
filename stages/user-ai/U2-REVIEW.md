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
