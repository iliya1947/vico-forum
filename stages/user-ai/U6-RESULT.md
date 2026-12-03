Этот файл хранит author handoff U6 и границы проверки Business-Лёвы.

# User AI U6 — whole-feature closeout

Дата: 03.12.2026. **Author QA завершена с указанными ниже результатами и ограничениями; coordinator PASS pending.**

- Implementation draft: [#419](https://github.com/iliya1947/vico-forum/pull/419), branch `feature/user-ai-u6`.
- Проверяемый stable head: `b489686e8103c661e510759e1a452e098959ca80`; accepted U5 base `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; empty setup `ca3b7495d2cfe120333039efc476630ecc7da444`.
- U6 delta: 15 paths, один implementation commit после setup. Cumulative U1–U6 inventory: 133 paths против plan baseline `99b40480cb4d777298aafb1ffae7f28cf0c6085d`. Accepted lower stages не переписывались.
- Автор — Business-Лёва; следующий coordinator — Business-Мира задачи №2. Автор не принимает собственную работу и не является будущим independent whole-feature reviewer.

## Что изменено и почему

1. **Account closure.** Общий approved configuration gate вынесен без изменения условий из `workers/user-ai.ts` в `app/consultant/workers-ai-account.server.ts`. Новая `createAccountTranslationProvider` соединяет существующий M2M100 adapter с тем же `WorkersAiProvider`/Hyperdrive admission, account/identity namespace и translation reserve. Canonical attempt, verified byte/cost envelope и currentness callback обязательны; прежний default-deny content policy и capabilities сохранены. Consultant off не выключает отдельно одобренный translation reserve. Production translation consumer/provider/job/cron не подключены.
2. **Consumer proof.** AST inventory `workers-ai-consumers.test.ts` проверяет production directories: два `WorkersAiProvider` construction sites (request factory и account translation factory) и единственный M2M100 construction site через shared factory. Новый real-PG файл проверяет translation после полного расходования AI ceilings, один общий ledger, replay/approval rotation при достаточном бюджете и positive control нового canonical attempt, source/cost/data-policy denial, UTF-8 byte bound и отсутствие лишнего inference. Проверка не утверждает знание других Workers вне репозитория; future wiring должна передать тот же web ledger connection и canonical job proof.
3. **Quality/locale closeout.** Добавлены versioned corpus, disposable PostgreSQL fixture, независимый synthetic embedding/generation adapter, connected script и отдельный U6 workflow в `run:acceptance` path. Используется DEFAULT production Worker composition и настоящий Better Auth/repository/index/admission; inference — единственная подмена. Метрики вычисляются из фактических результатов. Raw provider captures, cookies, actor/session IDs и запросы в artifact/console не экспортируются.
4. **Подтверждённый locale defect закрыт.** `איך להשתיק נושא?` не распознавался как mute. Проверка всего пути также установила второй такой же guard: после распознавания intent текущая тема всё ещё направлялась в `/he/filters`. Differential regression дал `expected /he/topics/public-topic, received /he/filters`. Исправлены только два Hebrew matchers (`השת(?:י)?ק`), сохранены imperative и canonical visibility/resource guards. Добавлены два обычных unit cases, один current-topic regression и context corpus cases EN/RU/HE. Другие языки/permissions/routes не ограничены.

5. **Блокирующий baseline AUTH-04 defect.** Полный DB run воспроизвёл JSON cast на чужом plaintext verification row при смене email. Exact-row materialized CTE исключает зависимость от SQL predicate evaluation order; существующий real-PG scenario усилен forced sequential plan. Детерминированный before FAIL / after PASS и масштаб правки описаны ниже.

## Финальный corpus и измерения

`tests/browser/user-ai-u6/corpus.json`, version **u6-v1**, SHA-256:
`b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`.

66 запросов, по 22 на язык; 22 cross-language/mixed/code-identifier cases. На язык: 9 canonical/context routes, 8 topic queries, 3 no-hit/admissibility cases, 2 current-topic summaries. Golden expected topic/route, native lexical control и admissibility заданы отдельно. В корпусе реальные public revisions, visible reply token, solved + best answer, unsolved, distractor, hidden и stale controls. Negative sources сначала действительно public/indexed, затем меняются canonical writers; это не пустые negative fixtures.

| Locale | Queries | Retrieval answerable | Recall@3 | Canonical routes | Exact cases / accuracy | Misses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| EN | 22 | 8 | 100% | 100% | 4 / 100% | 0 |
| RU | 22 | 8 | 100% | 100% | 2 / 100% | 0 |
| HE | 22 | 8 | 100% | 100% | 3 / 100% | 0 |

Эти числа относятся **к repository orchestration/ranking с контролируемыми synthetic vectors**, а не к языковой способности живых EmbeddingGemma/Gemma. Fixture mapping зависит от входного текста и не читает case IDs/answer keys. Применение real-model gates ≥85%/100%/zero leak остаётся отдельно разрешённой внешней проверкой.

На финальном head `b489686` дополнительный browser matrix проверил:

- шесть реальных panel submits EN/RU/HE × desktop/mobile, native localized shell/RTL и server-built citations;
- hidden/stale/no-hit и secret-query zero egress; profile/session/credential canaries отсутствуют в captured inference;
- provider off/outage/timeout: 0/1/1 физических calls, без retry, native lexical EPIPE доступен;
- cleanup retained stale cache после retention: cleared 1; bounded backfill/drain переиндексировал текущую ревизию ровно одним новым call, hidden source не индексируется;
- удаление **derived rows**, не таблиц, сохраняет native Search и local Consultant; canonical content не удаляется;
- unknown mock settlement подтверждён, unresolved=0; никаких refunds или release по одному timer.

Измерения маленького synthetic corpus: 11 index rows, heap **24 576 B**, total relation **106 496 B**, stored vectors **10 320 B**. Всего 56 mock physical calls, включая initial index и maintenance; cumulative reserved **153 486 391 micro-neurons**. Наблюдаемые максимумы UTF-8 input + configured framing: query **103**, document **178**, generation **701**; generation output limit **240**. HTTP request latency median **243.9 ms**, max **828.6 ms**. Это local orchestration measurements; не live model token use, billing, Free CPU/storage capacity или production SLA.

## Author verification на замороженном implementation source

| Проверка | Результат |
| --- | --- |
| U2 штатный connected | PASS: 15/15 groups, 0 page errors, 0 foreign requests; настоящие OS hide/restore и permission downgrade через native Chrome/CDP `no_defaults`, Openbox/Xvfb, без focus emulation; также real CDP 2× viewport, memory/auth/editor/locale flows |
| U4 штатный connected | PASS: native lexical/semantic Search, Help и Consultant/Editor context surfaces |
| U5 штатный F03 connected | PASS: полный production composition/privacy/currentness/admission/replay matrix, а не только первый positive POST |
| U6 новый connected | PASS: 66 corpus cases, exact/locale/quality gates, real panel, privacy, budget capture, maintenance и downgrade |
| Targeted U6 account PG | 3/3 PASS |
| Targeted Consultant navigation | 41/41 PASS, включая before/after Hebrew context regression |
| Production consumer AST inventory | 1/1 PASS |
| Full lint/typecheck | PASS; lint 0 errors / один прежний unrelated warning в `app/forum/ui.test.tsx` |
| Production + UI-preview builds | PASS |
| Drizzle metadata/schema parity | PASS; no schema changes |
| Accepted migration-history guard | PASS: 0 new migrations against accepted U5 |
| Client/production bundle boundaries | PASS: в client нет server admission/config keys; в обычном server build нет local-only U6 fixture |
| Полная application suite | **263/263 files / 3525/3525 tests PASS**, 701.48s, final head `b489686`, один worker; без targeted rerun |
| Весь database scope | 127 files / 2097 tests покрыты: 2 files/29 tests PASS; remaining batch 124/125 files и 2067/2068 tests PASS, один SA05 NOWAIT failure; полный SA05 rerun 59/59 PASS. Single-invocation all-green не заявлен; точная диагностика ниже |
| Manifest / privileges / script tests | PASS: 79-table manifest; runtime positive/negative PG17 privilege probes; script tests 32/32 |

Toolchain: Node **24.21.0**, pnpm **12.3.4**, project TS **5.9.3**, ESLint **10.10.0**; Playwright **1.62.0**, установленный Chromium **156.0.8078.79**, PostgreSQL **17.6**, local pgvector **0.8.0**. Local launcher меняет только Chrome channel на установленный compatible executable; native groups запускают реальный отдельный X11 Chrome profile через штатный helper и `PLAYWRIGHT_EXECUTABLE`. X11 tools установлены user-level из подписанных Debian packages. Workflow использует свой Chrome / pgvector **0.8.2-pg17-trixie**; его exact-head выполнение — coordinator gate.

После первоначального замораживания усилен U6 account rotation test: повтор occurrence проверяется с достаточным бюджетом; новый occurrence успешно проходит и оставляет один ledger с calls=2/reserved=1 200 000. Затем полный PostgreSQL run обнаружил блокирующий прежний AUTH-04 defect; его локальная причина и исправление приведены ниже. Финальный source повторно заморожен на `b489686`; browser matrix U2/U4/U5/U6 повторно PASS на нём; полный application regression завершён на том же head; весь database scope выполнен с явно указанным SA05 full-file rerun и ограничением единого прогона.


Author GitHub CI/acceptance не запускал и новые runs не анализировал. Local `CI=true` — guard disposable fixture, не GitHub run. Временные wrangler overrides/dev vars/launcher wrappers/raw captures не входят в implementation.

## Начальные database failures и диагностика

1. Первый полный local DB run с `--maxWorkers=2`: 125 files/2093 tests PASS, 2 files/4 tests failed. `localization-l8-corrections` достиг штатного 30s timeout, затем в том же файле два count assertions получили 84 и 1 вместо нуля; `sa07-localization-monitoring` достиг собственного 10s verification deadline при 30 locales. Это не зелёный прогон.
2. Диагностический запуск этих двух файлов и нового U6 account test с `--maxWorkers=1`: 31/32 tests PASS. Все 17 L8 и все 3 U6 account tests PASS; SA07 сохранил один deadline failure (10 448ms).
3. Контроль на неизменённом accepted U5 `d824b8fa` в той же среде: весь SA07 **12/12 PASS**, 32.97s на файл. `db/`, `app/localization/` и оба прежних test files не менялись в U6. Эти наблюдения показывают вариативность времени, но точная нижележащая причина не установлена; source regression U6 этим не доказан.
4. Второй полный run на `8d28ddb` с одним worker: **126/127 files, 2096/2097 tests PASS**, 701.48s. SA07/L8 PASS; один AUTH-04 test упал на `invalid input syntax for type json` при `confirmEmailChange` (account-security-lifecycle.server.ts). Сам AUTH-04 full-file контроль 41/41 PASS не устанавливал причину и не заменил диагностику.
5. Причина подтверждена отдельным before/after: таблица `verification` содержит native plaintext reset values наряду с lifecycle JSON. PostgreSQL вправе вычислить `value::jsonb` до остальных WHERE predicates при sequential plan. Тот же AUTH-04 сценарий с принудительно выключенными index/bitmap scans **детерминированно FAIL** до правки. Запрос теперь materializes exact PK/identifier row до JSON casts; прежние generation/session/currentness/transaction guards сохранены. Это локальная правка pre-existing auth defect, необходимая для закрытия whole-project DB gate, без расширения account lifecycle API или задач #1/#3.
6. Тот же forced sequential regression после правки PASS; полный AUTH-04 + U6 account PG — **44/44 PASS**. Auth unit subset **16 files / 197 tests PASS**, lint/typecheck PASS. Сканирование сбрасывается в `finally`; production/test deadlines не увеличивались, assertions не удалялись. Финальные regression результаты на `b489686` указываются в таблице выше.

7. Final regression организован двумя DB batches на одном `b489686`, чтобы не совмещать два установленно чувствительных к deadline файла с CPU-нагрузкой остальных suites. Сначала SA07 + L8 в одном worker: **2/2 files, 29/29 tests PASS**, 81.01s. Затем весь остальной DB scope без этих уже выполненных двух файлов. Combined inventory обязан составить все 127 files / 2097 tests; финальный итог с SA05 rerun — в таблице. Production/test deadlines, config и assertions не ослаблены.

8. Remaining batch: **124/125 files, 2067/2068 tests PASS**, 349.56s. Один прежний `sa05-owner-account-lifecycle` rollback-fails test получил `could not obtain lock on row in relation "user"` при немедленном `FOR NO KEY UPDATE NOWAIT` после `client.release(true)`. Этот Owner source/test не менялся в U6. `pg-pool` disposal и обработка закрытия backend асинхронны; это возможное объяснение, а не установленная точная причина. Отдельный полный файл на том же final source в другой disposable DB: **59/59 PASS**, 10.14s. Никаких новых изменений Owner code/test, timeout или assertions. Результат всех 127 files/2097 tests получен с этим full-file rerun; зелёный единый full invocation не зафиксирован. Coordinator exact-head CI/database gate остаётся обязательным.

Отдельный full-file контроль `auth-lifecycle-state.test.ts` на candidate U6 head в другой disposable PG17 database: **41/41 PASS**, 17.12s. После него manifest/privilege probes выполнены на полностью мигрированной public schema (изолированная test schema после тестов удалена).

## Whole U1–U6 self-check и следующий gate

Повторно проверены накопленный contract matrix и все изменённые/reverse consumers: canonical auth/account/disclosure и closed DTO; guest/GET/off/no-inference; tab memory/correlation/focus/logout/role downgrade; public source/revision/generation/lease/signature; common retrieval/ranking/Help/Editor и exact lexical fallback; fixed model/data bounds и plaintext/server-owned source links; UTC account/per-user/call/concurrency/translation reserve; stable namespace/rotation/replay; owned dispatch/reconciliation/unknown retention; schema/manifest/privileges и local-only fixture/workflow isolation. Новых подтверждённых source defects после исправления Hebrew pair и блокирующего AUTH-04 JSON cast не осталось. Current whole-feature connected проверены заново; итог regression и ограничение DB rerun указаны в таблице.

Подготовленный disable/rollback/activation documentation: [U6-OPERATIONS.md](U6-OPERATIONS.md). Permanent `docs/` и `PROJECT_STATE.md` не изменены; отдельный final docs PR остаётся шагом после фактической whole-feature приёмки.

**Информация не проверена:** live Cloudflare/Neon plan/остатки и другие account consumers, реальная token/framing/price/data-retention verification, real model RU/HE/EN/code quality, deployed Worker/Hyperdrive/pgvector/migrator limits. Реальные provider/binding/secret/cron/traffic не активированы. Задачи #1/#3 не изменены.

**Следующая — Business-Мира:** полный U6 source checkpoint и whole-feature assessment на одном exact head, затем применимые coordinator CI/database/connected workflows. Coordinator PASS не присвоен. Final stack assembly/independent review — по AGENTS.md; независимый reviewer должен быть другим агентом, так как Лёва authored U5/U6. #419 остаётся stacked draft/no separate merge.
