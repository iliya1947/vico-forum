Этот файл хранит начало R9 по настоящим auth/session/account/Settings цепочкам на exact head.

# R9 — COMPLETE / HOLD (3 findings)

Target #373 `9206ffe586479c1149f4409e4222490507a78136`. Проверить все текущие реальные entrypoints и actor/outcome branches (session freshness, barriers, policy and lifecycle, own settings, Google stub, all accepted mail purposes, safe projections and failures). Учесть связанные source observations R4/R6/R7/R8, но не считать пройденные до этого контуры auth evidence. Без provider activation, эксплуатации уязвимости, вывода токенов, воспроизведения, CI или исправлений. Начать с полного каталога exact routes/actions.

## Свежие цепочки и назначения

- Руна: sign-in, sign-out, current session и own-session revocation.
- Вереск: guest signup/verification/resend/forgot/reset.
- Сито: own password create/change and two-phase email change.
- Клён: synthetic Google sign-in/link/unlink and correct return.
- Север: flags, identity/authorization constraints, Settings preferences/privacy.
- Такт: current dispatcher method/recognised-route map, typed fault and unavailable coverage. Искра сверяет конкретные выводы с current PLAN, R4/R6/R7 и browser-return boundary.

Original auth API route `app/routes.ts:5` and exact user routes L37–48; P2 dispatch first delegates explicit account/credential/Google subhandlers, then exact session/change-password/verification/resend/signup/sign-in/sign-out cases (`session-context.ts:397–773)). Each scenario must be traced through actual UI and resource context, not a mock clicking only the wrapper. Address diagnostics already R4; clock expiry already R7; known stale private mounted views already R6. Do not count those twice.

### R9-F01 — UI неверно называет ошибку доступности смены пароля из recovery

Свежий source finding в штатном guest password-reset. `credential-recovery-client.ts:17–22` различает unavailable (серверные 5xx/transport) и invalid. `reset-password.tsx:59–62` отображает для каждого non-ok исхода, кроме rate-limited, общий текст invalid credential. Таким образом серверный сбой выглядит как недействительное подтверждение. Это inherited shared UI по текущему исходнику; не утверждение, что #373 впервые ввёл его, и не подтверждённая ошибка production запуска. Критерий: отдельный переведённый текст для unavailable, корректная политика продолжения без потери контекста, invalid/expired отдельно от 429; source tests не заменяют browser oracle.

### Граница: представитель отказов для пяти auth mail/credential целей

Не путать `mail-unavailable` с endpoint storage outage. Настоящая privacy-neutral команда может вернуть то же acknowledgement при отказе mail provider и не создать inbox item, как задумано. Но отдельные production-семейства умеют rate/unavailable outcomes; shipped P3 auth scenarios должны быть проверены на реальную достижимость этих эффектов. Собирать единый класс coverage gaps, не передавать по одному и не считать отсутствующий live vendor ошибкой. Existing change-password имеет локальную budget branch, не обобщать на все intent.

### R9-F02 — нельзя вызвать несколько обязательных классов auth-отказов в штатных сценариях

Source coverage finding, один класс вместо списка мелких одинаковых handoff. P3 scenarios selector перечисляет 24 сценария; среди них mail accepted/rejected/unavailable/uncertain, но нет операция-специфичной симуляции AuthSessionUnavailable/global lookup, AccountSecurity/registration/privacy storage-unavailable, or auth rate outcomes for ordinary sign-in/signup/verification/resend/forgot/reset/own create/email change. Exact auth `p2/session-context.ts:393–395,415–481,483–741` and `p2/account-security.ts` show the only modeled Auth request budget is existing-password change (shared typed 429 with Retry-After across UI/direct endpoint); delegated own account/credential flows don't supply an equivalent case. Real Worker handles classified session unavailability 503, and original account/register routes separately classify storage outages, not generic errors or policy refusal. Separate manifest flags, owner privileges and mail delivery outcomes do not fill these gaps. Native Better Auth DB/IP limiter, real external mail/provider and anti-bot are out of preview; requirement is operation-specific synthetic negative outcomes for existing UI paths, never fake outward success. Existing baseline happy path is not claimed broken. No runtime test or production incident asserted.

### R9-F03 — порядок отказов при отзыве сессии расходится с исходным обработчиком

Source contract divergence. For same current, valid identity with an aged session, production `app/auth/auth.server.ts:700–709` rejects a target equal to current before calling fresh-only native list, canonical surface maps current-session to 409. Preview `p2/account-security.ts:78–83,142–149` checks freshness first, returns not-fresh→403 even when requested target is the current session. Both fail closed without revocation; ordinary UI never offers current-target revoke. This affects exact accepted rejection semantics, not access/authority. Test cases assert these dimensions separately; combined order is unverified. Criteria: use same shared guard ordering or equivalent typed outcome for current-session/stale combos; no scope expansion beyond current own-session operation.

### Связанные границы не считаются новыми дефектами

R7 clock F01 covers same frozen presence window and R7 F02 session age. R6 F05 already records stale mounted private form/data until refresh, without claiming new request admission. R8 source-only privacy read actor-state ordering difference: exact P2 repeats live scope after identity, production read checks existence; presentation and future policy review not proof of exploit or introduced pipeline regression. Preview direct `get-session` returns Better Auth-shaped synthetic session/user DTO; account UI only safe labels and metadata, no actual session value disclosed in this audit. Production credentials/transport and live provider acceptance not tested.


Полная матрица текущих потоков, границы runtime и назначенные оставшиеся доказательства сведены в [R9-RESULT](R9-RESULT.md). R10 начат.
