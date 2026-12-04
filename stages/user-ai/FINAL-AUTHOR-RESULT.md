# User AI — итоговая авторская самопроверка, correction 5

04.12.2026. Business-Лёва, Task №2 / draft #403 `feature/user-ai-u1`.

**Stable exact head: `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`. Current main: `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`.** 104 cumulative commits / 137 cumulative paths. Один aggregate commit после reviewed `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`: **5 files, 83 insertions, 11 deletions**; production changes — три файла, остальные два — regressions. Main после `f40bc6e` изменился только одной строкой `AGENT_LOGIC_ERRORS.md`; product/runtime/dependencies не менялись.

Весь **FINAL-F02-R3** из [review 5](FINAL-COORDINATOR-REVIEW-5.md) исправлен по author self-check. Выполнена повторная assembled U1–U6 source/contract/blast-radius проверка и same-class final-fallback scan. Это author handoff; coordinator SOURCE-CLEAN/PASS нового head ещё не присвоен.

## Конечное поведение и локальное исправление

- При здоровом no-hit и late `1 usable section → 0` первоначальная category **не публикуется**. Final callback уже вычисляет актуальный placement из того же native snapshot; теперь этот результат передаётся в ответ вместо Search-only.
- Внутренний `NavigationEvidenceCheck` возвращает `true` для неизменного результата, `false` для discard/fallback либо `{ replacement: ConsultantResult }` для текущего локального no-hit placement. Action разворачивает только `replacement`, поэтому wire DTO, decoder, schema/catalog version и локализация не менялись.
- Replacement применяется только после прежних `outputAllowed` и exact current-disclosure gates. Используются `snapshot.reader` и `snapshot.restrictions`; повторного retrieval/model call, authority lookup, новой SQL-операции или external I/O не добавлено. Число native placement reads не выросло: вычисление уже существовало внутри equality callback.
- Create allow даёт текущий Help/create path либо разрешённый usable intermediary/одно уточнение по существующему placement builder. Deny и действующий/поздний AP-10 дают read-only wording. При authority revoke, недоступном final reader или иных прежних failure gates сохраняется fail-closed public fallback.
- Contextual placement сохраняет прежний `false → Home` путь; native Home содержит Help browse link. Обычный explicit empty-category browse, пригодные category с одним/несколькими sections и Section/Help не менялись.
- Source-dependent discovery/Editor checks по-прежнему возвращают boolean и отбрасывают stale evidence. Provider, summary, Watch/Save, request close/replay и final authoritative snapshot не переделывались.

Принятые D-31/PLAN и F01 совместно выполняются на конечном ответе: он содержит актуальный пригодный next step и не сохраняет старую category. Post-snapshot immutability, model retry и новый fence protocol не требуются.

## Дифференциальные доказательства

На production source predecessor `10de1d9...`, с новыми contract assertions:

- **8 unit counterexamples FAIL / 8 controls PASS / 96 skipped**: два no-hit late-`1→0` allow/deny случая из прежней матрицы и шесть новых snapshot endpoint cases. Контрпримеры проверяют функциональный конечный результат, а не только absence old card/public-route allowlist.
- **1 real-PostgreSQL counterexample FAIL / 5 skipped**: canonical `PostgresStructureWriter.moveSection` переводит real category `2→1→0` при неизменных ID/name; `2→1` подтверждается, но последний move на predecessor возвращает только false вместо актуального Help placement.

На исправленном source:

- профильный action file — **112/112 PASS**;
- native source/placement PostgreSQL file — **6/6 PASS**;
- `1→1`, `2→1`, initial `0→0`, explicit empty browse, contextual Home, AP-10 и bounded clarification controls сохранены;
- новые endpoint cases EN/RU/HE используют отдельный final snapshot reader, а request-local reader после входа в snapshot намеренно отвергает чтение. Проверены ровно один initial retrieval, один initial resolver и один fresh-discovery resolver; никакого повторного inference/retrieval/revalidation lookup после final proof;
- create allow, create deny, постоянный/поздний AP-10, authority revoke и final native-reader unavailable различаются. Old category отсутствует во всех late-`1→0` outputs. Native PG proof дополнительно проверяет read-only replacement при restriction.

Граница доказательства: новые endpoint cases используют controlled request context/final view; native PG case использует реальные readers, authorization и canonical writer на helper boundary. Это не заявление о новом whole-endpoint real-PG auth race test. Production coherent-boundary factory прочитана и не менялась; её ранее принятые regressions входят в полный PG-набор. Реальные destination UI/guards дополнительно проверены connected U4.

Local raw logs: `/tmp/user-ai-r5-before.log`, `-before-pg.log`, `-focused.log`, `-focused-pg.log`, `-unit-full.log`, `-pg-full.log`, `-browser-u{2,4,5,6}.log`, `-typecheck-final.log`, `-lint.log`, `-schema-final.log`, `-production-build.log`.

## Проверки текущего frozen source

| Проверка | Результат |
| --- | --- |
| Full unit, `pnpm test --maxWorkers=2` | **263 files / 3619 tests PASS**, 256.54s |
| Full PostgreSQL 17.6, `pnpm db:test --maxWorkers=2` | **127 files / 2158 tests PASS**, 276.27s |
| U2 built production Worker + native browser | **15/15 groups PASS**, page errors 0, external requests 0 |
| U4 connected | **PASS**: Search/Help/Consultant/Editor, actual empty-category Help create/read-only surfaces и privacy canaries |
| U5 connected | **PASS**: production composition, privacy/currentness, admission/replay |
| U6 connected | **PASS**: 66/66 cases, EN/RU/HE по 22; по каждой локали recall@3 / canonical route / exact accuracy **1.0**; 22 cross-language/code cases |
| Final production-config typecheck | **PASS** |
| Lint | **PASS**, один прежний unused-disable warning `app/forum/ui.test.tsx:174` |
| Schema check | **PASS** |
| Final production build | **PASS** |

U6 controlled corpus SHA-256: `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`. Это synthetic algorithm/output evidence, не live-model quality. Full unit, PG и browser stages запускались последовательно; source/timeouts/assertions unrelated suites не менялись. Final types/schema/build выполнены после восстановления production configuration.

Диагностика/адаптации окружения:

- После старта Cloud instance disposable PG был остановлен; первые setup attempts не достигли тестов. Собственный PG instance восстановлен с явным loopback port 5439; затем baseline/native/full suites выполнены полностью. Это не product failure и не доказательство baseline defect до реального запуска.
- Local browser использует Chromium 156 вместо отсутствующего branded Chrome channel через тот же небольшой `/tmp` path adapter; assertions unchanged. U2 использует существующий disposable X11/native context. Repository wrappers/acceptance source не менялись.
- Browser fixture временно менял только локальную config/dev-vars копию и восстановил её. Patch SHA-256 до и после всех runtime checks одинаков: `6a713499a5166ca74ccd2c39dbc5263a06fca2ac56b2136f97eda92624e10f46`. Commit содержит ровно этот проверенный source; generated Python caches удалены.
- Нефатальные pg Client.query deprecation notices и build tooling notices не потребовали product/test correction.

GitHub CI/acceptance автор **не запускал и не анализировал**. Local author evidence не заменяет coordinator runtime.

## Повторная assembled source / contract / blast-radius проверка

Метод: полный correction diff и все reverse consumers прочитаны; весь assembled contract повторно сопоставлен с текущими механизмами, exact lineage, native destinations и runtime evidence. Cumulative census ниже охватывает все 137 paths, включая unchanged generated snapshots; это не утверждение об их новом построчном чтении.

| Область | Основание текущего вывода |
| --- | --- |
| D-25–D-32 / native navigation | Current no-hit placement, честные category browse labels, Section/Help create guards, одно уточнение и отсутствие stale destination проверены до конечного action output; Home оценён отдельно от Search. |
| Session / disclosure / privacy | Same-origin/DTO, active exact session, native RBAC/Owner и AP-10 остаются до выдачи; replacement не может обойти unchanged-disclosure/outputAllowed gates. Public catalog при unavailability/revoke сохранён; client decoding и private/no-store не менялись. |
| Final output / source proof | Единственный consumer NavigationEvidenceCheck явно обрабатывает true/false/replacement. Все callback producers просмотрены: только no-hit placement выдаёт current replacement; discovery/Editor/native applicability сохраняют boolean discard. Coherent read-only RR snapshot и memoized request close сохранены. |
| Same-class fallback scan | No-hit текущий локальный placement можно перестроить; source revision/visibility failure не объявляется no-hit и остаётся safe discard. Native help-ask fallback ведёт в Help, sections/contextual fallback — в Home с Help link. Deny/unavailable не превращаются в create allow. |
| Retrieval / index / metadata | Public projection, current revisions/visibility/reasons/solved/best-answer, current structure-name ranking без reindex, generation/model/digest/lease/CAS/backfill/cleanup и canonical invalidation не изменены; source-dependent proofs не принимают replacement как true. |
| UI / Editor / memory | Wire decoder/panel/store и localized notices получают прежний DTO. Tab-local continuity, guest/credential isolation, cancellation, native public-tag projection/validation, bounds и отсутствие raw draft/attachment egress сохранены и проверены полными suites/U2/U4. |
| Provider / budget / lifetime | Query/generation source proofs отделены от NavigationEvidenceCheck. Durable dedupe/unknown settlement, required lifetime до translation dispatch, shared translation reserve, zero paid fallback и Stage-6-off не менялись; U5/U6 повторены. |
| Integration / schema / process | TypeScript graph всех consumers, workflows exact-head checkout, schema/manifest/grants/dependencies/production config не изменены. Task #1/#3 и permanent docs scope сохранены. |

Закрытые Мирой **F01-R1/F03/F04/F05/F06/F07-R1** не изменены; F02-R2 destination predicate остаётся действующим. Новый head требует самостоятельного coordinator review. Прежняя ошибка о достаточности любого public fallback уже записана в обоих журналах при [квалификации](FINAL-F02-LATE-FALLBACK-QUALIFICATION.md); duplicate entries не добавлены. Исторический R4 author report/evidence доступен в Git (`7198d9a`), review 5 и qualification не переписаны.

Conflict-free synthetic merge tree с current main: **`dc9d5d538195d722fd2e5d99e2bf3db68f6be174`**. Main `AGENTS.md`, `AGENT_LOGIC_ERRORS.md`, `PROJECT.md` и `PROJECT_STATE.md` сохранены byte-for-byte. Actual merge/main push не выполнялись.

## Границы и передача

**Информация не проверена:** live Cloudflare/Neon plans/quotas/retention/logging, actual model quality/tokenization/cost, deployed Worker/Queue/Hyperdrive capacity, production vector/grants и физическая mobile keyboard/device behavior. Это owner-gated Stage 6, локальные synthetic checks их не подтверждают. [Operations](U6-OPERATIONS.md).

Stage 6/provider/production consumer/binding/secret/cron/traffic не активированы. Task #1/#3 и permanent product/runtime docs/PROJECT_STATE/common-journal reconciliation остаются отдельно; final docs PR после acceptance. Unrelated AUTH-04 не включалась ради green.

**Следующая — Business-Мира:** весь assembled U1–U6 source/contract/blast-radius review exact **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`** против then-current main, включая FINAL-F02-R3 и same-class fallback behavior. Только SOURCE-CLEAN разрешает coordinator runtime на том же head. Затем independent whole-feature reviewer-неавтор; Лёва как автор не eligible. Merge выполняет владелец после полного цикла.

## Cumulative 137-path census

`git diff --name-only origin/main...00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`:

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
