Этот файл хранит author handoff User AI U5 и границы собственной проверки Business-Лёвы.

# U5 — provider и grounded ответы

Дата: 02.12.2026. **Author handoff; независимый coordinator checkpoint ещё не выполнен.**

- Implementation: [#416](https://github.com/iliya1947/vico-forum/pull/416).
- Stable exact head: `8867f21b0a310e10143e8a9b6864407031726f86`.
- Accepted lower U4: `f93a602df6634285ab4960151f4fba09e72888cb`.
- Автор: Business-Лёва. Независимого координатора назначает владелец; автор не принимает собственную работу. U6 не активирован.
- Scope и порядок поставки остаются [принятым PLAN](PLAN.md). ChatGPT-control и Admin/Moderation AI не затронуты.

## Реализация

1. `app/consultant/workers-ai.server.ts`: mockable прямой Workers AI binding, фиксированные EmbeddingGemma-2 и Gemma-4 model keys, официальные retrieval prefixes, общие 256 dimensions, ограниченные text-only вход/выход. Нет tools, произвольного fetch, gateway, provider storage или paid fallback. Адаптер M2M100 переиспользуется через отдельный translation runner с собственным проверенным cost envelope; translation capabilities не расширены.
2. `db/workers-ai-admission.ts`, `provider-policy.server.ts`: один PostgreSQL row lock на Cloudflare account для translation/query/document/generation. Integer micro-neurons, UTC database clock, общий hard cap, отдельные interactive/backfill ceilings, резерв переводов по расходу, calls и concurrency, per-user admission, durable occurrence/turn markers. Смена лимитов не сбрасывает счётчики; account identity не меняется при ротации HMAC key. Неоднозначный/неуспешный вызов остаётся полностью списанным. Unknown concurrency не освобождается по одному лишь истечению времени; очистка не удаляет неразрешённые calls.
3. `grounded.server.ts`, `routes/consultant.ts`: естественное короткое объяснение текущей публичной темы в общем Consultant path. Только bounded current title/root/best-answer evidence; ссылки строит сервер. Повторная проверка session/AccountState/disclosure и public revision signatures до egress и выдачи. Подмена evidence ID, скрытие/редактирование источника, невалидный ответ или timeout дают локальный U4 fallback. Повтор использованного turn ID возвращает только `in-progress`/`completed` marker; transcript/result для replay не сохраняется.
4. Общий U3/U4 retrieval допускает фиксированный U5 vector-space ID и использует тот же canonical rehydration. Index drain передаёт повторный source/lease gate после admission; query vectors остаются transient. Scheduled drain не активирован.
5. `workers/user-ai.ts`: request-local composition с выключенным по умолчанию внешним путём. Нужны одновременно binding, server-only admission key и проверенная policy с явными числами/Free/account-wide/data/token gates. GET/SSR и guest не получают inference. В репозитории не добавлены deployed binding, secret, cron или rollout.
6. `client.ts`, `panel.tsx`: bounded plaintext answer и только server-built public topic citations. Сохранены одна вкладочная консультация, отсутствие persistent history, сброс при account/session/permission observation changes и отсутствие отправки прежних ответов обратно провайдеру. Disclosure о передаче отправленного вопроса и публичных выдержек обновлён в canonical EN и существующих RU/HE resources.
7. Forward migration `0080_workers_ai_admission` добавляет две таблицы без prompt/query/output. Drizzle snapshot/journal, structural manifest (79 таблиц), web privileges и отрицательные probes синхронизированы. Accepted migrations не переписаны; localization role не получает AI tables.

## Самопроверка накопленного U1–U5 результата

Проверены связи auth/closed DTO → server-selected disclosure → canonical navigation/retrieval → bounded provider egress → late session/source checks → client memory/rendering. Отдельно проверялись SSR/guest/off, raw Editor и private profile/session canaries, model false sources/URL/markup, source revision/visibility races, duplicate/quota denial, shared translation reserve, concurrent reservations, key rotation, timeout/unknown outcome и lexical fallback. Это author self-check, не независимый review и не coordinator PASS.

Локально выполнены:

- полная application suite на stable exact head: **262 files / 3494 tests PASS**;
- PostgreSQL 17.6 + pgvector: **4 files / 106 tests PASS**, включая настоящий canonical source lifecycle, persisted sessions и U5 index/query adapters;
- TypeScript, lint, production build, Drizzle metadata check — PASS; lint имеет один существующий unrelated warning в `app/forum/ui.test.tsx`;
- PostgreSQL structural manifest parity для 79 таблиц и runtime privilege positive/negative probes — PASS;
- отсутствие provider/admission implementation и ключей конфигурации в клиентской сборке — PASS;
- `git diff --check` — PASS.

Локальный toolchain: Node 24.22.3, pnpm 11.25.0; зависимости установлены по frozen lockfile. Пинованный repository toolchain и GitHub CI/connected workflows остаются проверкой независимого координатора. GitHub CI/acceptance автор не запускал и их результаты не анализировал.

## Непроверенные границы и следующий переход

**Информация не проверена:** реальный Free/Paid режим и остаток Cloudflare account, учёт всех иных account consumers, доказанная token/framing upper bound для фактического provider, реальное RU/HE/EN/code качество, production latency/CPU/storage и deployed pgvector/migrator privileges. Эти проверки и production/external activation сохраняют Stage-6 gates; текущая реализация не даёт разрешения на rollout.

Browser/connected Worker acceptance U5 и полный database regression suite автор не выполнял. Подготовленные repository cases используют mock inference с реальными PostgreSQL/auth/source boundaries; это не live model acceptance.

Следующий шаг: назначенный независимый координатор проверяет **весь U5 bounded diff и взаимодействие с U1–U4 на указанном stable exact head**, затем запускает применимые CI/connected checks согласно актуальному `AGENTS.md`. Только coordinator PASS U5 допускает U6. При включении внешнего пути все translation/AI account consumers должны использовать общий admission; независимые legacy counters не заменяют этот gate.
