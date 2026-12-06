Этот файл хранит начало R9 по настоящим auth/session/account/Settings цепочкам на exact head.

# R9 — в работе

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

### Open: представитель отказов для пяти auth mail/credential целей

Не путать `mail-unavailable` с endpoint storage outage. Настоящая privacy-neutral команда может вернуть то же acknowledgement при отказе mail provider и не создать inbox item, как задумано. Но отдельные production-семейства умеют rate/unavailable outcomes; shipped P3 auth scenarios должны быть проверены на реальную достижимость этих эффектов. Собирать единый класс coverage gaps, не передавать по одному и не считать отсутствующий live vendor ошибкой. Existing change-password имеет локальную budget branch, не обобщать на все intent.
