# User AI — final assembled author result, aggregate correction 3

03.12.2026. Автор: Business-Лёва. Task №2, final draft #403 `feature/user-ai-u1`.

Stable implementation head: **`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`**. Current main: **`a678051c0403d1734a2aab649b3458c987b4cf22`**. One aggregate correction from reviewed `0b14ca93a592d72f1907a61fe38a9c3df44f32bd`; 102 cumulative commits / 137 cumulative paths. Correction: 23 files changed, 309 insertions(+), 40 deletions(-). [Coordinator review 3 / исходный HOLD](FINAL-COORDINATOR-REVIEW-3.md).

Оба residual independently reproduced и исправлены одним пакетом. Повторный assembled author source/contract/blast-radius self-check завершён. Это author evidence; coordinator closure, CI/acceptance и independent PASS не присваиваются. Review-3 HOLD относится к прежнему head; новый exact head передаётся Business-Мире для полного review.

## FINAL-F02-R1 — truthful category destination

Category-only evidence теперь возвращает existing `categoryLabel` и локализованное `consultantCategoryBrowse`: открыть категорию для просмотра её разделов. Category является явным промежуточным browse path, включая пустую категорию; она не называется разделом или topic composer. Даже при create allow no-hit использует `no-match-read`, а не обещание “You can start a question here”. Actual Section/Help behavior и native create/AP-10 guards сохранены.

Тот же semantic effect устранён в contextual/native navigation: category card не получает общий `consultantPlacement` override. Финальная evidence-проверка повторно вычисляет результат из current native snapshot; позднее переименование/изменение destination отбрасывает старую подсказку. Новый EN/RU/HE descriptor имеет собственный reviewed fingerprint; остальные fingerprints не обновлялись.

Regressions: category-only с 0/1/2 child sections × create allow/deny; late category change. Реальный U4 следует всем шести category destinations, проверяет доступные child links и отсутствие native topic/question composer. Existing Section/Help regressions сохранены.

## FINAL-F07-R1 — existing public keys before serialization

Нативные create-capable Help/Section loaders получают небольшой projection из **того же `ForumReader.readTags`**, который обслуживает ordinary public tag directory. Его public eligibility не менялась: tag обязан использоваться хотя бы одной non-hidden темой; hidden-only/unused names отсутствуют. Projection содержит только keys, без topic/profile/body metadata.

`readTags` получил optional SQL limit; вызовы без аргумента и ordinary Tags page сохраняют прежний результат. Helper запрашивает 257 rows и допускает только полный directory не более 256 syntactically safe public keys. Overflow/unavailable → unknown, не частичная taxonomy. Это предел доступности hint в v1: при более 256 public tags непустой selected-tag context опускается, а tag advice закрывается; native Editor, title/placement и ordinary tag directory продолжают работать. Новой taxonomy authority, schema, grants или lookup endpoint нет.

Hook локально нормализует comma field по нативным правилам и передаёт только пересечение с loader-proven public keys. Пример: `NODE, PRIVATE_R3_DRAFT_TAG, hidden_r3_only_tag` → `tagIds: ["node"]`. Новые/private/hidden-only draft names не сериализуются и не отправляются на tag-validation endpoint. Изменение поля не делает HTTP/inference request. Native title/body и attachment state hook не читает и не изменяет.

Known empty selection остаётся `[]`; unavailable/incomplete selection остаётся omitted/unknown. Native ten-tag cap, Consultant eight-key cap и fail-closed behavior не расширялись. Dictionary refresh пересчитывает safe intersection; actor change сбрасывает proof, deferred field reads также привязаны к actor. Возврат A→B→A не возрождает старый selection.

Сервер считает hints недоверенными: для tag advice сначала проверяет выбранные IDs против native public taxonomy до retrieval; затем повторяет proof через transaction-backed `snapshot.reader.readTags` в общем final output view. Late withdrawal/forged/private key не допускает старую рекомендацию. Provider получает только явно отправленный вопрос и разрешённые evidence, не draft names/dictionary.

Regression source: mixed existing/new/private/hidden-only tags, known-empty/unknown, 8/10 and 256/257 bounds, refreshed dictionary, account isolation, optional reader outage, forged nonpublic hints and late public-key withdrawal. Real-PG test proves native public filtering, SQL bound and removal after last visible use. Real Help **и** Section browser checks verify public selected tag exclusion and absence of raw title/body, private/hidden tag names and selected file name/bytes from Consultant request. Attachment upload deliberately returns local 503 in this canary probe so file selection stays in the native draft; this probe does not claim successful upload/storage acceptance.

U2 fixture tag теперь связан с видимой native topic: одна строка в `forum_tags` без public use не выдаётся за existing public context.

## Local verification of frozen source

Runtime: pinned Node 24.21.0 / pnpm 12.3.4, PostgreSQL 17.6 + pgvector 0.8.0, repo Playwright 1.62, installed Chromium 156.0.8078.79. Branded Chrome channel отсутствует; local launch adapter выбирает installed Chromium без изменения assertions. U2 — production Worker entrypoint + real X11 lifecycle; U4/U5/U6 — disposable fixture composition. Paid/live inference не использовался. Temporary fixture configuration восстановлена; final production build использует штатный `workers/app.ts`.

| Проверка | Результат |
| --- | --- |
| Independent reviewed-source reproduction | 7 expected failures: 6 category cases + raw draft tag exposure |
| Focused Consultant/panel | 118 PASS |
| Native PostgreSQL retrieval/public-tag suite | 5 PASS |
| Full unit `pnpm test --maxWorkers=2` | 263 files / 3577 tests PASS (319.73s (environment 41%, tests 31%, import 25%, transform 3%)) |
| Full PostgreSQL `pnpm db:test`, own loopback `*_auth_test` | 127 files / 2157 tests PASS (264.17s (tests 82%, import 17%, transform 1%)) |
| U2 native connected | 15/15 groups PASS |
| U4, U5, U6 connected | PASS, PASS, PASS |
| Final typecheck / lint / schema check / production build | PASS / PASS (one existing warning) / PASS / PASS |
| `git diff --check` / synthetic merge with current main | PASS / conflict-free; main process blobs preserved |

U6 bounded synthetic corpus: **66/66**, 22 each EN/RU/HE; per-locale recall@3, canonical route and exact accuracy = 1.0, no misses. Corpus SHA256 `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`. Эти числа описывают controlled orchestration; live model quality не проверена.

Local evidence paths: `/tmp/user-ai-r3-before.log`, `*-focused-final.log`, `*-pg-focused.log`, `*-official-unit-final.log`, `*-official-pg.log`, `*-official-{typecheck,lint,dbcheck,build}.log`, `*-browser-{u2,u4,u5,u6}-final.log`, `*-u2-evidence`, `*-u6-metrics/metrics.json` (prefix `user-ai-r3`).

Initial full unit attempt при одновременных browser/build/lint завершился 3575 PASS / 2 failures: ожидание раскрытия Block message (`public-read.test.tsx:5117`) и второго manual POST (`visibility-pending.test.tsx:118`). Это не объявлено PASS. Оба existing cases затем прошли отдельно без source/timeout изменений; итоговый полный прогон выполнен с двумя workers. Final 263/3577 PASS без других параллельных browser/build jobs; source/таймауты этих двух cases не менялись. Точная первопричина transient failures не доказана; воспроизводимого product regression не установлено. Existing unused-eslint-disable warning `app/forum/ui.test.tsx:174` сохранён. Промежуточный новый final-key test первоначально не достигал final gate из-за ordinary source в Help-only fixture; fixture исправлена на public Help source, assertion не ослаблен.

Cloud transport кратко сообщил environment starting; ожидание того же environment восстановило доступ, процессы и логи сохранились. U5/U6 completion и config restoration проверены по фактическим итогам, а не угаданы по живому порту. Raw cookies, credentials, transcripts и provider payload logs не публикуются.

GitHub CI/acceptance автор не запускал и не анализировал. Предыдущие stage/runtime PASS не выдаются за coordinator acceptance этого нового head.

## Repeated assembled contract / runtime / reverse-consumer pass

| Scope | Проверенный конечный контракт |
| --- | --- |
| Product / native intent | D-25–D-32, function catalog, discovery/no-hit/one clarification, truthful category versus actual Section/Help, Editor advisory only, grounded current-topic explanation. |
| Session / authority / privacy | Bounded same-origin POST/DTO, exact current session, canonical RBAC/Owner/AP-10, private/no-store aliases/errors, provider-free fallback; request and final output traced through native shared snapshot. |
| Browser / Editor / memory | One tab-local store, credential-route exclusion, Close/Finish/account/locale/focus/pagehide, stale cancellation; real native Editor→public taxonomy proof→bounded DTO→server canonical proof, no raw draft or persistent transcript. |
| Retrieval / ranking / metadata | Native lexical independence and Help isolation, public eligibility/current revisions, current structure names without reindex, no padding/fabricated reason, solved/visible best-answer and personal Watch/Save currentness. |
| Index / native writes | Current source generation/model/projection/digest/lease/CAS/backfill/retry/cleanup, canonical invalidation/rollback and final source proof preserved; no inference inside transaction. |
| Provider / account / translation | Current production composition and query/document/generation/translation consumers, coherent interactive physical pre-egress fence, Editor create requirement, fixed text-only models, purpose identities, reserve/translation priority, exact owned settlement/charged unknown/no paid retry, lifetime registration. |
| Integration / reverse consumers | Native `readTags` callers and both optional loader consumers, Hyperdrive and final transaction reader, TS project graphs/mocks, localization/fingerprints/client decode, exact-head U2/U4/U5/U6 workflows, schema/manifest/ACL and current main compatibility. |
| Downgrade / external limits | Ordinary Search/Help/Editor/local navigation survive unavailable AI/index/taxonomy; no provider/schema/grant/dependency/config activation in this correction. |

Source-closed by Mira in review 3: **FINAL-F01-R1, F03, F04, F05, F06**. Эти механизмы сохранены и проверены в assembled flow; новый пакет не пересматривает принятый coherent MVCC point и не вводит обязательное mixed-query decomposition. Изменённые source/fixture hunks проверены полностью, current control/data flow и reverse consumers — по contract matrix; generated metadata — структурно. Это не заявление о построчном чтении generated snapshots или выполнении всех GitHub workflows.

Synthetic merge tree: `34a79be277c2210b577f9b4476e1fa433ad639f8`; current main process blobs AGENTS/log сохраняются. Actual merge/main push не выполнялись. Avoidable author omission на `0b14ca93` независимо подтверждена и уже записана Мирой в обоих service journals; duplicate error entries не добавлены.

## Limits and next gate

**Информация не проверена:** live Cloudflare/Neon quota/plan/retention/logging, real model quality/tokenization/cost, deployed Worker/Queue/Hyperdrive capacity and production pgvector/grants, physical mobile keyboard/device behavior. Controlled vectors/answers и viewport tests этого не доказывают. Semantic corpus, source/provider excerpts и public-tag projection остаются bounded.

External Stage 6 inactive: production consumer/provider/binding/secret/cron/traffic не активированы. [Operations and future live gates](U6-OPERATIONS.md). Unrelated AUTH-04 не возвращается ради green. Task #1/#3 отдельно; permanent product/runtime docs / PROJECT_STATE / common journal reconciliation — отдельный final docs PR после acceptance.

**Следующая — Business-Мира:** заново выполнить **весь assembled U1–U6 source/contract/blast-radius review** exact **`d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`** против then-current main, включая оба residual и adjacent category/taxonomy seams. Только SOURCE-CLEAN допускает final coordinator runtime на том же stable head. Только coordinator PASS допускает independent whole-feature reviewer, не участвовавшего в реализации. Business-Лёва как автор не eligible. Merge — после полного цикла владельцем.

## Cumulative 137-path census

`git diff --name-only origin/main...d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`:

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
048 app/consultant/placement.server.ts
049 app/consultant/provider-context.server.ts
050 app/consultant/provider-policy.server.ts
051 app/consultant/session-store.test.ts
052 app/consultant/session-store.ts
053 app/consultant/workers-ai-account.server.ts
054 app/consultant/workers-ai-consumers.test.ts
055 app/consultant/workers-ai.server.test.ts
056 app/consultant/workers-ai.server.ts
057 app/forum/actions.server.ts
058 app/forum/content-generation-navigation.test.tsx
059 app/forum/mutations.server.ts
060 app/forum/public-read.test.tsx
061 app/forum/request-context.ts
062 app/forum/retrieval-contract.ts
063 app/forum/retrieval-navigation.test.tsx
064 app/forum/retrieval-presentation.test.ts
065 app/forum/retrieval-presentation.ts
066 app/forum/retrieval-routes.test.ts
067 app/forum/retrieval-view.tsx
068 app/forum/views.tsx
069 app/localization/catalog.ts
070 app/localization/manual-fingerprints.ts
071 app/localization/manual-values.ts
072 app/routes.ts
073 app/routes/category.tsx
074 app/routes/consultant.ts
075 app/routes/locale-boundary.test.ts
076 app/routes/locale-boundary.tsx
077 app/routes/not-found.test.ts
078 app/routes/search-related.ts
079 app/routes/search.tsx
080 app/routes/section.tsx
081 app/styles.css
082 db/forum-help-similarity-terms.ts
083 db/forum-output-snapshot.ts
084 db/forum-repository.ts
085 db/forum-retrieval-document.test.ts
086 db/forum-retrieval-document.ts
087 db/forum-retrieval-index.ts
088 db/forum-retrieval-ranking.test.ts
089 db/forum-retrieval-ranking.ts
090 db/forum-retrieval-source.ts
091 db/forum-retrieval.ts
092 db/hyperdrive-consultant-admission.ts
093 db/hyperdrive-forum.ts
094 db/schema.ts
095 db/user-measure-admin-forum.ts
096 db/user-measure-read.ts
097 db/web-runtime-wiring.test.ts
098 db/workers-ai-admission.ts
099 drizzle/0079_forum_retrieval_index.sql
100 drizzle/0080_workers_ai_admission.sql
101 drizzle/meta/0079_snapshot.json
102 drizzle/meta/0080_snapshot.json
103 drizzle/meta/_journal.json
104 tests/browser/sa05/check.py
105 tests/browser/user-ai-u2/check.py
106 tests/browser/user-ai-u2/native_browser.py
107 tests/browser/user-ai-u2/native_isolation.py
108 tests/browser/user-ai-u2/pg.mjs
109 tests/browser/user-ai-u4/check.py
110 tests/browser/user-ai-u4/fixture.ts
111 tests/browser/user-ai-u4/pg.mjs
112 tests/browser/user-ai-u4/worker-entry.ts
113 tests/browser/user-ai-u5/check.py
114 tests/browser/user-ai-u5/mock.ts
115 tests/browser/user-ai-u5/pg.mjs
116 tests/browser/user-ai-u5/policy.ts
117 tests/browser/user-ai-u5/worker-entry.ts
118 tests/browser/user-ai-u6/check.py
119 tests/browser/user-ai-u6/corpus.json
120 tests/browser/user-ai-u6/fixture.ts
121 tests/browser/user-ai-u6/pg.mjs
122 tests/browser/user-ai-u6/worker-entry.ts
123 tests/database/account-state.test.ts
124 tests/database/forum-retrieval-index.test.ts
125 tests/database/forum-retrieval-source.test.ts
126 tests/database/global-setup.ts
127 tests/database/migrations.test.ts
128 tests/database/owner-authorization.test.ts
129 tests/database/sa07-data-monitoring.test.ts
130 tests/database/user-ai-u6-account.test.ts
131 tests/database/workers-ai-admission.test.ts
132 tsconfig.cloudflare.json
133 tsconfig.node.json
134 vitest.database.config.ts
135 workers/app.ts
136 workers/private-failure-response.ts
137 workers/user-ai.ts
```
