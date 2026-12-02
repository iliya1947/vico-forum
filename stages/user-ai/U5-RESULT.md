Этот файл хранит author handoff User AI U5 и границы проверки авторов. Актуальное продолжение — correction 3 в конце файла; прежние counts относятся только к указанным историческим heads.

# U5 — provider и grounded ответы

Дата: 02.12.2026. **Исторический исходный author handoff; последующие HOLD/corrections — ниже и в U5-REVIEW.md.**

- Implementation: [#416](https://github.com/iliya1947/vico-forum/pull/416).
- Stable exact head: `8867f21b0a310e10143e8a9b6864407031726f86`.
- Accepted lower U4: `f93a602df6634285ab4960151f4fba09e72888cb`.
- Автор: Business-Лёва. Координатор задачи №2 — Business-Мира; автор не принимает собственную работу. U6 не активирован.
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

Следующий шаг: Business-Мира проверяет **весь U5 bounded diff и взаимодействие с U1–U4 на указанном stable exact head**, затем запускает применимые CI/connected checks согласно актуальному `AGENTS.md`. Только coordinator PASS U5 допускает U6. При включении внешнего пути все translation/AI account consumers должны использовать общий admission; независимые legacy counters не заменяют этот gate.

## Correction 1 — author handoff Ада (02.12.2026)

The preceding original-author report and its full-suite/PG/build counts apply **only** to the original head `8867f21b0a310e10143e8a9b6864407031726f86`. They are not evidence of runtime success on this corrected head.

- Draft implementation [#416](https://github.com/iliya1947/vico-forum/pull/416), stable exact head `268eeb96bfb0d7cb93444f312f365c030a9612b7`.
- Accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb` unchanged; 45 files / 16 cumulative commits, fast-forward 14 correction commits from original U5.
- Assignment: [U5 checkpoint 1 findings](U5-REVIEW.md), one package F01–F03; not coordinator PASS.

### Corrected behavior and author source review

1. F01: admission tracks durable parent/child lifecycle. Request-side timeout/close does not release unresolved physical provider calls or finish their parent turn. Parent finishes only after request completion and all physical child settlement; unknown calls still count against concurrency. Direct and bound lookup cancellation and late reservations retain safe settlement responsibility. Same-consultation replay is observable without re-inference, including changed intent.
2. F02: independent pinned identity namespace is separate from rotatable approval. Stable HMAC actor/consultation/turn/occurrence identities preserve quota, replay and dedupe continuity; mismatched identity proof fails closed. Parent turns carry subject identity; both per-subject turn and physical-call caps survive new consultation IDs, with exact parent subject validation.
3. F03: dedicated U5 connected workflow uses built production Worker via actual request factory, disposable PostgreSQL17/pgvector, Better Auth and Chromium. Only external inference is mocked. Tests cover configuration, guest/off, quota/rotation/replay, unknown timeout, grounded output, forged sources/URLs, visibility/revision/session/permission races, privacy canaries, Search and Editor. No production binding, secret, cron or rollout.
4. Reverse-consumer fixes: Search GET advertises eligibility without reserving; late canonical source and destination checks after admission close, fresh session/disclosure and bounded citations prevent stale evidence or unauthorized output. Temporary document admission denial defers index work without consuming a retry (5-minute delay); malformed vector remains terminal. Tests include positive and negative late evidence cases and independent physical-call quota.
5. Cumulative source review covered U1 auth/closed DTO, U2 consultation lifecycle/client isolation, U3 canonical source/revision/lease/index behavior, U4 Search/Help/Editor retrieval/ranking/late fences, U5 provider/policy/admission/Worker composition, migration/schema/manifest/privilege and test consumers. Confirmed issues in the assigned scope were corrected together. Earlier accepted stages are not rewritten. Shared translation admission at external activation remains U6 gate; tasks #1/#3 unchanged.

### Author verification on corrected sources

- Git comparison: exact accepted base; complete cumulative 45-path inventory; no unrelated task files, accepted migration or lower branch changes.
- Isolated strict TypeScript compilation (Node 22.16 / TS 5.8.3, limited dependency shims) and 13 actual Node checks against exact provider `2c8eb3a4630a9a8374df10c31ab1d1b9fc68c7e7`, policy `b2d7a86984c857754e37a875e1b5dcfa338316fb`, projection `c344003e0cbc2a0abb443b5c3ea825dbb0941198`. Checks cover policy/key gates, no-reserve replay, shared stable identity, independent occurrences, generation/direct retrieval timeout and physical settlement, late auth and cancellation, reserve denial, bad output, document defer/error and early authorization denial. Admission seam in memory, not PostgreSQL.
- Static graph check of 114 relative imports in bounded diff against both TypeScript composite projects: zero unresolved/missing includes. All beginTurn call sites and tests updated for subject key.
- Normalized 0079→0080 snapshot and manifest comparison: exactly two new tables, 9 budget/11 attempt columns, SQL/snapshot/manifest constraints aligned, journal 81/0080; existing tables unchanged. This is structural source evidence, not a real PostgreSQL catalog/ACL run.
- Exact connected Python blob `f433b84068f67424f5b03e0ef80d8b57be8abed3`: local AST/compile PASS. Browser execution not performed.

**Информация не проверена:** corrected-head full pinned lint/typecheck/application/database tests/build and real connected PostgreSQL/Worker/Chromium run. Local DNS, project dependency/toolchain and PostgreSQL availability prevent them. No CI/acceptance launched or analyzed by Ада under the explicit correction assignment. External model quality/account-wide economics and activation remain Stage 6 gates.

Next: **Business-Мира**, full independent exact-head source checkpoint of #416 including interactions with accepted U1–U4, then applicable CI/database and U5 connected acceptance if source-clean. U5 is not PASS; U6 remains blocked. No merge or production activation.

## Correction 2 — author handoff Ада (02.12.2026)

- Stable exact #416 head: `b13dd259b555bdff5b046df9b581889d941aa5af`; tree `3094887671643bd0917fc7e7ad26cb754bf96fb5`; accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`.
- Aggregate F04–F06 correction since rejected head `268eeb96bfb0d7cb93444f312f365c030a9612b7`: 11 commits, 20 paths. Complete U5 diff against U4: 27 commits, 47 paths (earlier recorded count 46 was arithmetic error). Fast-forward publication verified against both branch and PR. No merge.

### Corrected behavior

1. F04: query-specific normalized direct retrieval identity shared by Search/Help; unresolved same query blocks across minute boundaries, distinct query independently subject to per-user/account limits. Completed same-query short-window dedupe preserved. Added real-PG and cross-surface connected regressions in both directions.
2. F05: canonical React Router 8.3.1 helpers receive raw params, validator uses same encoding, fragment encoding remains separate. Colon/Unicode regressions for retrieval cards, Editor suggestions, grounded citations and client decode.
3. F06: random invocation ownership, durable reserve/arm CAS, bounded idempotent reconciliation of known settlement/finish/never-dispatched work; no inference retry or refund; suppress unconfirmed output. A 60-second lease recovers only provably never-armed work; unresolved armed work stays fail-closed. Added 32 real-PG fault cases plus ownership, expiry, cancellation.
4. Further author findings: canonical UUID hex case only for durable admission identities (not actor or API correlation DTO); bounded embedding input retains primary question/best answer instead of allowing tag inventory to exhaust the entire text. Same total byte/cost gate, accepted U3/U4 projection unchanged; initial unactivated U5 model identifier retained.

### Author verification

Cumulative source review covered U1–U5 interfaces (auth/disclosure, tab/client correlation, public projection/leases, Search/Help/Editor, provider/admission/late gates, migrations/privileges and reverse consumers). All 47 U5 paths inventoried; no remaining confirmed source finding identified within available checks. This is not a claim of full runtime validation.

- 32/32 isolated checks on earlier provider blob `e776195644ef623a79d60b476fd2165e183f6c70` (mechanical TS annotation removal and synthetic crypto/admission/projection seams); 19/19 UUID checks on blob `d3ca03f131ede49bb5c93acee788cb2ab51808e0` (deterministic identity/observation seams); 43/43 input-packing checks on final provider blob `9655fbb442e554237e3c2de8f0ae96bc5633e669` including old counterexample, Unicode and byte bounds. Scoped checks on respective blobs, not a final-head full execution.
- Static relative import/include check on prior candidate: 36 changed TS files, node 154 edges, Worker 255 edges, no missing includes. Later corrections add no imports; not a tsc run.
- Semantic schema/snapshot/manifest comparison: only intended two admission tables added, new owner_token and dispatch_started_at in unmerged U5 attempts table; accepted schema and 0079 migration unchanged; valid snapshot parent/journal prefix. Not actual PG execution.
- Final diff and blobs verified; connected fixture paths and assertions reviewed. **Информация не проверена:** final pinned lint/typecheck/test/build, full PostgreSQL migration/database tests, Worker/Chromium connected acceptance and localization fingerprint execution. Prior local environment lacked GitHub/npm DNS, dependencies/pnpm and PG. CI/acceptance not launched/analyzed by Ада.
- If all durable reconciliation writes fail and Worker terminates, no durable proof of settlement exists; armed marker deliberately remains fail-closed. External account limits, all translation consumers, actual provider quality and activation remain Stage-6 gates.

**Next — Business-Мира:** repeat whole U5 bounded coordinator checkpoint against this exact head and U1–U4 interactions; only after no open findings run applicable CI/database/connected checks. U5 not PASS; U6 blocked; no production activation or changes to tasks #1/#3.

<a id="correction-3"></a>
## Correction 3 — техническая эскалация Business-Лёве (03.12.2026)

Stable exact implementation handoff: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`, accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`. Продолжение detached WIP Ады `38d876511fc1b824011a72ee058246abd9f94672`; один совокупный пакет F07–F09. Aggregate correction и whole U1–U5 author self-check завершены. Следующий — Business-Мира: полный exact-head source checkpoint, затем применимые coordinator CI/database/U5 connected checks. U5 coordinator PASS этим не присваивается.

### Исправления и установленная причина

- F07 независимо проверен: stable HMAC `documentKey` отделён от occurrence конкретного index claim (`attempt=claim.token`). Account lock не допускает второй unresolved вызов в том же scope; подтверждённое завершение позволяет следующую due claim после backoff. Тот же attempt остаётся deduped, charge не возвращается, неизвестный физический исход не освобождается по таймеру; прежний предел трёх index attempts сохранён. Проверены все reserve/embed/context consumers, schema/0080/snapshot/manifest и table-level privileges. Реальный PostgreSQL catalog подтверждает новый check hash, это уже не только предсказанный deparse.
- F08 независимо проверен точным ESLint 10.10.0: снята только лишняя инициализация `vector`; `finally` по-прежнему подавляет результат при неподтверждённом `endTurn`. Project TypeScript также проходит.
- F09 первая граница воспроизведена локально с исходной b13 UI-последовательностью на built candidate Worker: `click → request-dispatched → net::ERR_ABORTED`; публичный UI помечает запрос устаревшим. Статические Worker phases подтверждают вход, единственный физический mock и HTTP 200. Временная bounded диагностика локального client bundle установила событие: `loader-observation-changed → consultant-signal-aborted → header-user-changed`, без blur/visibility transitions. До завершения начальной loader/header reconciliation тест уже отправлял вопрос, а действующая защита U2 отменяла его. Контроль с той же старой submit-последовательностью и только document readiness (`networkidle`, foreground/focus) проходит. Readiness соответствует принятому U2 harness; production auth/focus/currentness guards и POST timeout не изменены.
- После первой границы полный F03 выявил вторую ошибку самого harness: `start()` запускает browser fetch, а синхронный Python poll с `time.sleep` не обслуживает Playwright `ctx.route` callbacks. Вариант с Playwright event pumping прошёл всю матрицу. Итоговая минимальная правка: явный `page` у пяти poll consumers и `page.wait_for_timeout(20)` в прежнем 10-second loop. Одиночная 200-ms прокачка после истечения deadline сама по себе не дала результата и доказательством не считается. Повторный полный прогон реального исправленного файла также PASS. Таймауты, assertion gates и production logic не ослаблены.
- Bounded request/requestfailed/response и Worker/mock diagnostics из candidate сохранены. stdout Node fixture остаётся чистым JSON RPC. Временная диагностика bundle, launcher wrapper, synthetic `.dev.vars`, wrangler entrypoint override и локальные canary/log artifacts не включены в implementation.

### Whole U1–U5 author self-check

Повторно прослежены closed request DTO и canonical Better Auth/AccountState/disclosure; tab-memory store, actor/session correlation, request cancellation и plain-text/server-built citations; public canonical projection, source generation/lease/digest и dirty/backoff lifecycle; единый Search/Help/Consultant retrieval, exact lexical fallback, Editor metadata и late source/capability fences; fixed-model/payload bounds, shared translation reserves, integer account/per-user/concurrency caps, stable identity/rotation/replay, ownership/CAS и metadata-only reconciliation, unknown physical settlement/keepAlive; schema/snapshot/journal/manifest/privileges и все reverse consumers. Инвентаризация: 47 cumulative U5 paths, 31 commits против U4; F07–F09 correction — 16 paths / четыре commits против b13. Новых подтверждённых дефектов текущего scope при этой самопроверке не установлено. Это author self-check, не независимый review и не coordinator PASS.

### Локальные проверки и границы

- Полный connected F03 на built production composition Worker + disposable PostgreSQL + настоящий Better Auth + Chromium, только inference mock: **PASS**. Выполнены guest/GET/SSR/off/invalid config zero-call gates, реальный index, grounded panel/citations, Search/Help/Editor, false source/URL/malformed/error, положительный pause-control, hide/edit/revoke/downgrade, quota/rotation/replay/unknown-settlement и privacy egress assertions.
- Targeted real-PG F07/admission/index: **2 files / 91 tests PASS**; provider unit **36 tests PASS**.
- Полный database suite в UTC, как в штатном CI: **126 files / 2094 tests PASS**, 319.81s. Первый локальный запуск с Node/PostgreSQL Asia/Jerusalem дал 12 failures в восьми старых файлах (sessions/retention/upgrade/localization); среди наблюдений было точное расхождение timestamp на 7200000 ms. После изменения только локального test runtime/database timezone на UTC весь suite проходит без изменений исходников.
- Полная application suite: **262 files / 3521 tests**, первый совместный запуск с database/build дал **3520 PASS / 1 FAIL** (`app/forum/edit-recovery.test.tsx`, `destination-like-label`, ожидание снятия формы). Последующий отдельный прогон всего этого файла на том же head: **15/15 PASS**. Это проход с targeted rerun, не заявление о зелёном первом full run; точная причина transient unit failure не установлена.
- Полные `pnpm lint`, `pnpm typecheck`, production build и UI-preview build, `pnpm db:check`, Drizzle generate parity (no schema changes) — **PASS**. Lint: ноль ошибок, один прежний unrelated warning в `app/forum/ui.test.tsx`.
- Реальный PG structural manifest для **79 public tables**, runtime privilege positive/negative probes и migration-history guard against accepted U4 — **PASS**; script-level migration/manifest/privilege tests **32/32 PASS**. Accepted SQL/snapshots не изменены; только новая 0080 и её metadata.
- Client build не содержит provider/admission config keys или implementation; обычный production build не содержит local-only entrypoint/diagnostic fixture. Временная конфигурация восстановлена, tree clean; `git diff --check` — **PASS**.
- Пинованные Node **24.21.0**, pnpm **12.3.4**, project TS **5.9.3** / ESLint **10.10.0**; Playwright **1.62.0**, установленный Chromium **156.0.8078.79**, PostgreSQL **17.6**, local pgvector **0.8.0**. Локальный launcher меняет только `channel=chrome` на установленный executable; workflow остаётся на Chrome и pgvector **0.8.2-pg17-trixie**. Их GitHub exact-head исполнение — следующий coordinator gate, локальная проверка его не подменяет.
- GitHub CI/acceptance автор не запускал и их результаты не анализировал. Временный `CI=true` используется только как guard disposable local fixture.

**Информация не проверена:** live Cloudflare Free/Paid/остатки и все account consumers, реальные token/framing bounds/качество/locale/provider SLA, production pgvector/grants и deployed Worker limits. Внешний provider, binding/secret/cron/traffic не активированы. U6 blocked до coordinator PASS U5; ChatGPT-control и Admin AI не изменены.
