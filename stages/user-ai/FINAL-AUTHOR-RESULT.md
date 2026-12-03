# User AI — final assembled author self-check

03.12.2026 · Business-Лёва · author verification, не independent review.

## Результат и проверяемый объект

Полный source/contract/blast-radius проход собранного U1–U6 завершён. Подтверждённых функциональных дефектов текущей задачи не найдено. Исправлена одна неблокирующая whitespace-ошибка H01; после неё повторно проверены cumulative diff, интеграционные границы и эквивалентность всего исполняемого кода.

- Единственный implementation merge target: [#403](https://github.com/iliya1947/vico-forum/pull/403), `feature/user-ai-u1`, draft.
- **Stable author handoff head: `25a16b2d409ace0ccdc93419a62d196a199dc6eb`.** 99 commits / 131 changed paths.
- Проверенный актуальный `main`: `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`.
- Общий предок / исходное основание diff: `99b40480cb4d777298aafb1ffae7f28cf0c6085d`. Это не актуальный tip `main`.
- После принятого U6 `48b039d640354d3015c3928530d3ec8babae87c5` добавлен только commit `25a16b2`: удалён один завершающий LF в `db/forum-help-similarity-terms.ts`. Остальные 130 изменённых путей побайтно прежние; код этого файла также прежний.
- #406/#410/#414/#416/#419 закрыты/superseded. Их не merge отдельно и не использовать для новых implementation commits.

Основания проверки: [назначение](FINAL-AUTHOR-SELF-CHECK.md), [принятый технический план](PLAN.md), [product concept / D-25–D-32](../../research/user-ai-product-concept.md), актуальные `main` и `AGENTS.md`. Bounded checkpoints использованы как контекст и evidence, а не как замена cumulative source review.

## Findings и correction

**H01 — лишняя пустая строка EOF, CLOSED автором.** `git diff --check origin/main...48b039d6` сообщал `db/forum-help-similarity-terms.ts:94: new blank line at EOF`. После полного прохода удалён только лишний LF. Проверено точное равенство `oldBytes === newBytes + LF`; новый файл сохраняет обычный завершающий newline. Функциональной коррекции, изменения SQL, требований, тестов или provider policy нет. На final head `git diff --check origin/main...HEAD` — PASS.

Других подтверждённых findings, открытых correction items или изменений чужих задач в этом проходе нет. AUTH-04 baseline diagnosis остаётся [отдельной](../../research/auth-04-json-cast-baseline.md); её исправление не возвращено в #403.

## Проверенный cumulative scope

| Область | Что прослежено в исходниках и обратных потребителях |
| --- | --- |
| Продукт / discovery / placement | Provider-free feature catalog и intent selection; фильтрация knowledge до выбора по effective permissions; доверенный Owner binding; public forum/Help/section placement; максимум три актуальных темы, без заполнения нерелевантными; continuation hints повторно разрешаются через canonical readers. |
| Request / identity / privacy | Закрытый bounded POST DTO, same-origin, серверная session identity, AccountState и session binding; GET/guest/off без inference/admission; fresh persisted session и независимый fresh resolver после долгого retrieval/provider пути; downgrade/session revoke; private/no-store и безопасные ошибки, включая Router aliases. Client hints не являются credentials или authority. |
| Consultation / late output | Один instance-local store во вкладке, один pending turn; Close сохраняет текст, Finish/account/session change/pagehide/unmount очищают; route/locale переходы убирают старые cards; blur/focus требует новой canonical observation; late/aborted/noncooperative ответы отсекаются по generation, actor, binding, consultation и turn. Transcript не сохраняется и не пересылается модели. |
| Панель / UX / locales | Единственная панель в locale layout, шесть credential routes исключены по настоящим route IDs; guest auth gate/return links; пять context entries; editor raw title/body/attachments не читаются автоматически; EN/RU/HE, physical-right RTL launcher, native narrow modal, Tab/Escape/focus, visual viewport и safe-area. Различены browser viewport proxy и непроверенная физическая клавиатура. |
| Retrieval / ranking / Search / Help | Общий hybrid service, независимый native lexical baseline; current public projection, owner-matched current revisions, question/best answer/bounded replies, отсутствие private/profile/attachment/History input; exact technical-token precedence, RRF, solved tie-break, честные reasons; повторная hydration identity/model/generation/projection/digests и live visibility. Search enhancement после committed query, Help semantic input только explicit title; native body-based similarity остаётся локальной. |
| Grounded explanation / Editor | Только явный summary intent текущей public topic/post; bounded evidence и opaque evidence IDs, text-only output validator, server-built citations; source/currentness проверки до egress, после model и после admission close. Title/tag/section hints advisory, не изменяют и не публикуют редактор. |
| Derived-index lifecycle | Canonical writer → SQL invalidation → dirty generation → bounded backfill/claim → prepare → physical inference вне DB transaction → source/model/lease CAS complete. Hide/restore, selected answer, revision/source-locale/tag/post changes; same-input reuse; known retry/backoff/max attempts, model-space switch, terminal/cleanup. Проверены lock order, rollback trigger effects, старые writers и late completions. |
| Общий provider/admission | Все четыре purpose: query/document/generation/translation; фиксированные text-only модели и server approval; stable account/identity namespace, actor/consultation/turn/query/document/task identities; PostgreSQL UTC account lock, charged limits/per-user/concurrency/translation reserve; owned reserve и dispatch CAS, revalidation непосредственно до egress; unknown не считается cancellation, не освобождается таймером, не refund и не вызывает inference retry. Metadata reconciliation отдельно, request finish отдельно от physical settlement. |
| Translation bridge | Единственная production construction point переиспользует существующий adapter/data policy и тот же account ledger; stable canonical task отличается от exact attempt и purpose document. Unknown A блокирует B того же task, known settlement допускает один B; независимый task не блокируется этим fence. Verified envelope/currentness и real event lifetime обязательны до dispatch. Factory остаётся inactive: consumer/binding/cron не добавлены. |
| Schema / privileges / reverse consumers | SQL 0079/0080, schema, journal/snapshots, manifest extractor/probes и runtime grants; trigger SECURITY DEFINER, owner/search_path/EXECUTE restrictions, native pgvector identity. Web и localization capabilities разделены; 22 существующих workflow изменяют только PG17 image для pgvector. Проверены новые workflow/fixture entrypoints, database setup, изменённые auth/Owner/monitoring/navigation regressions и TS project includes. |
| Downgrade / scope / current main | Нет AI — остаются local navigation, native Search/Help/Editor; semantic/index failures не делают lexical dependency обязательной; отсутствует paid fallback. Нет Task #1/#3 реализации, deploy/secret/binding/traffic/cron activation. Main drift независимо сверен: только AGENTS.md и AGENT_LOGIC_ERRORS.md. Пробное слияние сохраняет обе текущие main-версии, а implementation tree отличается от final head только этими process-файлами. |

Поиск однотипных дефектов охватил все поверхности одного механизма: Search↔Help query identity, bound/unbound turn lifetime, все четыре purpose, approval rotation/identity pin, document/translation stable scope, source изменения до/во время/после inference, оба порядка finish/settlement, native/raw API и UI late output. Нового функционального противоречия не подтверждено.

## Локальные проверки этого final author pass

1. Зафиксированы head/main/merge-base и полный 131-path census. Повторно после H01: только один удалённый EOF LF относительно `48b039d6`, clean worktree, `git diff --check` PASS, тот же cumulative набор путей.
2. Структурное JSON-сравнение snapshots 0078→0079→0080: корректная prevId цепочка; 0079 добавляет retrieval table и два `forum_posts` index; 0080 добавляет две admission tables; прежние table definitions не переписаны. Journal append-only, старые entries побайтно эквивалентны JSON-значениям.
3. Manifest сравнен по именам объектов: добавлены ровно три таблицы, два post index, одна invalidate function и три triggers; прежние trigger/function definitions и прежние indexes не изменены. Перестановка JSON keys не принята за удаление объектов.
4. `git merge-tree --write-tree origin/main HEAD` завершён без конфликтов. Final synthetic merge tree `7728a70a058a824a7a2bdf734829e55ecad6ef26`: относительно final implementation head различаются только `AGENTS.md` и `AGENT_LOGIC_ERRORS.md`, обе равны current main. Branch merge/rebase не выполнялся.
5. Проверка 40 новых Consultant/retrieval keys: EN descriptors, непустые RU/HE manual values и все reviewed fingerprints — PASS. Corpus referential integrity — PASS: 66 уникальных cases, 22 на locale, 11 topic keys, все expected/lexicalControl references существуют. Это проверка fixture consistency, не live model quality.
6. Независимый local PostgreSQL diagnostic для гипотезы temp-function override в trigger search_path: транзакция только с temp objects, `pg_temp.unnest` не перехватывает вызов при `search_path=pg_catalog,pg_temp`; результат `temporaryFunctionOverride=false`, затем rollback. Подтверждённого exploit/finding нет; persistent schema/provider не изменялись.
7. Production consumer inventory: `WorkersAiProvider` создаётся только в `workers/user-ai.ts` и account factory; существующий Cloudflare translation adapter — только в account factory. Test seam находится в отдельных local-only entrypoints; production config не переписан.

Новых full test/compiler/build/connected прогонов после односимвольной EOF-коррекции не выполнял: исполняемые байты всех U1–U6 механизмов не изменились. GitHub CI/acceptance в этом author pass не запускал и не анализировал.

Предыдущие локальные проверки того же функционального кода и точные initial failures/reruns сохранены в [U6 result](U6-RESULT.md). Coordinator evidence на `48b039d6` — в [U6 review](U6-REVIEW.md): main CI, database и применимые connected checks были приняты Мирой. Это predecessor evidence, **не новый final-head runtime PASS**.

## Ограничения и следующий gate

Информация не проверена: live availability/model response/tokenization/стоимость, текущие Cloudflare/Neon quotas и account-wide cutoff, реальное stateless retention, deployment/latency/capacity и физические мобильные устройства. Controlled vectors/grounded responses доказывают orchestration, не качество настоящих моделей. Exact semantic lookup ограничен 1024 derived rows и при превышении отказывается от semantic части с lexical fallback; это не доказательство масштабирования на произвольный corpus. Public source и provider excerpts также намеренно bounded.

External Stage 6 **не активирован**. Нет production provider/translation consumer/binding/secret/cron/traffic changes; deployment approval и реальные $0/translation-priority gates остаются отдельно по [operations](U6-OPERATIONS.md). Постоянные product/runtime docs, PROJECT_STATE и подготовленные common logic-log entries — отдельный final docs PR после acceptance, не #403.

**Следующая — Business-Мира:** whole-feature source/contract review всего #403 на exact `25a16b2d409ace0ccdc93419a62d196a199dc6eb` против current main. Только после её SOURCE-CLEAN — final coordinator runtime; затем независимый whole-feature reviewer, не участвовавший в реализации. Лёва как автор U5/U6 не присваивает coordinator/independent PASS. Merge выполняет владелец после полного цикла. Task #1/#3 остаются на своих текущих маршрутах.

## Census 131 paths

Ниже полный набор `git diff --name-only origin/main...25a16b2`. Application/server/schema изменения проверялись по control flow и changed hunks с canonical consumers; tests/fixtures — по boundaries, сценариям и assertions; generated JSON — структурно, без заявления о построчном аудите 20 тысяч строк snapshots. Census не является заявлением о новом runtime выполнении всех тестов.

```text
001 .github/production-schema-manifest.json
002 .github/scripts/production-schema-manifest.mjs
003 .github/scripts/production-schema-manifest.test.mjs
004 .github/scripts/runtime-privileges.mjs
005 .github/scripts/verify-runtime-privilege-probes.mjs
006 .github/workflows/ap10-browser.yml
007 .github/workflows/auth-02b-browser.yml
008 .github/workflows/auth-05-browser.yml
009 .github/workflows/ci.yml
010 .github/workflows/forum-structure-f5-browser.yml
011 .github/workflows/personal-filters-browser.yml
012 .github/workflows/production-worker-rollout.yml
013 .github/workflows/sa01-browser.yml
014 .github/workflows/sa03-browser.yml
015 .github/workflows/sa04-j12-browser.yml
016 .github/workflows/sa04-k5-attachments-browser.yml
017 .github/workflows/sa04-l3-authorization-browser.yml
018 .github/workflows/sa04-m2-measures-browser.yml
019 .github/workflows/sa04-n-complaints-browser.yml
020 .github/workflows/sa04-s-completion-browser.yml
021 .github/workflows/sa05-browser.yml
022 .github/workflows/sa06-browser.yml
023 .github/workflows/sa07-browser.yml
024 .github/workflows/sa08-browser.yml
025 .github/workflows/topic-bookmarks-browser.yml
026 .github/workflows/topic-title-browser.yml
027 .github/workflows/topic-watch-browser.yml
028 .github/workflows/user-ai-u2-browser.yml
029 .github/workflows/user-ai-u4-browser.yml
030 .github/workflows/user-ai-u5-browser.yml
031 .github/workflows/user-ai-u6-browser.yml
032 app/auth/auth-client.ts
033 app/auth/session-change.ts
034 app/consultant/client.test.ts
035 app/consultant/client.ts
036 app/consultant/consultant.test.ts
037 app/consultant/contract.ts
038 app/consultant/dependencies.server.ts
039 app/consultant/disclosure.server.ts
040 app/consultant/discovery.server.ts
041 app/consultant/features.server.ts
042 app/consultant/grounded.server.ts
043 app/consultant/identity.server.ts
044 app/consultant/input.server.ts
045 app/consultant/navigation.server.ts
046 app/consultant/panel.test.tsx
047 app/consultant/panel.tsx
048 app/consultant/provider-context.server.ts
049 app/consultant/provider-policy.server.ts
050 app/consultant/session-store.test.ts
051 app/consultant/session-store.ts
052 app/consultant/workers-ai-account.server.ts
053 app/consultant/workers-ai-consumers.test.ts
054 app/consultant/workers-ai.server.test.ts
055 app/consultant/workers-ai.server.ts
056 app/forum/actions.server.ts
057 app/forum/content-generation-navigation.test.tsx
058 app/forum/mutations.server.ts
059 app/forum/request-context.ts
060 app/forum/retrieval-contract.ts
061 app/forum/retrieval-navigation.test.tsx
062 app/forum/retrieval-presentation.test.ts
063 app/forum/retrieval-presentation.ts
064 app/forum/retrieval-routes.test.ts
065 app/forum/retrieval-view.tsx
066 app/forum/views.tsx
067 app/localization/catalog.ts
068 app/localization/manual-fingerprints.ts
069 app/localization/manual-values.ts
070 app/routes.ts
071 app/routes/consultant.ts
072 app/routes/locale-boundary.test.ts
073 app/routes/locale-boundary.tsx
074 app/routes/not-found.test.ts
075 app/routes/search-related.ts
076 app/routes/search.tsx
077 app/styles.css
078 db/forum-help-similarity-terms.ts
079 db/forum-repository.ts
080 db/forum-retrieval-document.test.ts
081 db/forum-retrieval-document.ts
082 db/forum-retrieval-index.ts
083 db/forum-retrieval-ranking.test.ts
084 db/forum-retrieval-ranking.ts
085 db/forum-retrieval-source.ts
086 db/forum-retrieval.ts
087 db/hyperdrive-consultant-admission.ts
088 db/hyperdrive-forum.ts
089 db/schema.ts
090 db/user-measure-admin-forum.ts
091 db/web-runtime-wiring.test.ts
092 db/workers-ai-admission.ts
093 drizzle/0079_forum_retrieval_index.sql
094 drizzle/0080_workers_ai_admission.sql
095 drizzle/meta/0079_snapshot.json
096 drizzle/meta/0080_snapshot.json
097 drizzle/meta/_journal.json
098 tests/browser/sa05/check.py
099 tests/browser/user-ai-u2/check.py
100 tests/browser/user-ai-u2/native_browser.py
101 tests/browser/user-ai-u2/native_isolation.py
102 tests/browser/user-ai-u2/pg.mjs
103 tests/browser/user-ai-u4/check.py
104 tests/browser/user-ai-u4/fixture.ts
105 tests/browser/user-ai-u4/pg.mjs
106 tests/browser/user-ai-u4/worker-entry.ts
107 tests/browser/user-ai-u5/check.py
108 tests/browser/user-ai-u5/mock.ts
109 tests/browser/user-ai-u5/pg.mjs
110 tests/browser/user-ai-u5/policy.ts
111 tests/browser/user-ai-u5/worker-entry.ts
112 tests/browser/user-ai-u6/check.py
113 tests/browser/user-ai-u6/corpus.json
114 tests/browser/user-ai-u6/fixture.ts
115 tests/browser/user-ai-u6/pg.mjs
116 tests/browser/user-ai-u6/worker-entry.ts
117 tests/database/account-state.test.ts
118 tests/database/forum-retrieval-index.test.ts
119 tests/database/forum-retrieval-source.test.ts
120 tests/database/global-setup.ts
121 tests/database/migrations.test.ts
122 tests/database/owner-authorization.test.ts
123 tests/database/sa07-data-monitoring.test.ts
124 tests/database/user-ai-u6-account.test.ts
125 tests/database/workers-ai-admission.test.ts
126 tsconfig.cloudflare.json
127 tsconfig.node.json
128 vitest.database.config.ts
129 workers/app.ts
130 workers/private-failure-response.ts
131 workers/user-ai.ts
```
