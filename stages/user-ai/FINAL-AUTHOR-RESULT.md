# User AI — авторская самопроверка independent correction FC-I01–I04

04.12.2026. Business-Лёва, Task №2 / draft #403 `feature/user-ai-u1`.

**Stable exact head: `71880f6bf693e6c99519ad8512e63b79570cf267`. Current main: `6804f7c279e54f82b4c310e04e9e7f6ec2883212`.** 105 cumulative commits / 139 cumulative paths. Один aggregate commit после frozen `00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`: **9 files, +337/-16**; шесть production files и три regression files. Проверяемое source tree: **`a4321af34515cd8e09fa721f5ca901c485e261e3`**.

Все четыре пункта [пакета Миры](FINAL-INDEPENDENT-CORRECTION.md) исправлены по author self-check. [Independent review Марка](FINAL-INDEPENDENT-REVIEW.md) и [квалификация Лёвы](FINAL-INDEPENDENT-QUALIFICATION.md) остаются историческими входами; они не переписаны. Новый coordinator SOURCE-CLEAN/PASS и repeat independent PASS этому head ещё не присвоены.

## Изменение конечного поведения

| Пункт | Исправление и сохранённая граница |
| --- | --- |
| FC-I01 | `startDispatch` под прежним account row lock требует `child.created_at >= current UTC day`. Старый unarmed reserve отклоняется после rollover; нового rebooking/refund нет. Неоконченный armed physical call не становится settled/retryable из-за часов. Свежий current-day child у ещё живого parent прошлого дня разрешён и учитывается в текущем бюджете. Query/document/generation/translation используют один CAS; translation reserve и прочие caps не менялись. |
| FC-I02 | В canonical bounded projection приоритет получают непустые question/best-answer, свободные места занимают ordinary replies. Не более двух post excerpts плюс title: прежние `e0..e2`, 140/180 UTF-8 bytes, один generation call и server-built citations. Reply-only и explicit selected reply работают; empty/непригодный/недоступный источник остаётся fallback. Source signature/digest/solved/best-answer и final native snapshot proof сохранены. |
| FC-I03 | Store извлекает bounded ID из единственной canonical found-topic card (и её последующего topic card), включая canonical Unicode/legacy ID и post fragment. Несколько cards не выбираются автоматически. На существующий `Open it` server повторно читает native public topic, возвращает current title/destination и повторно проверяет их в final snapshot. Hint не предоставляет authority; скрытая/недоступная/поздно скрытая тема не подтверждается. Native Watch/current-topic follow-up сохранён. |
| FC-I04 | На прежнем topic-summary intent допускается один explicit language suffix. Только generation получает response locale; UI/route/citations сохраняют request locale. Healthy request `LocaleRegistry` определяет supported active languages по точному tag/alias/native/display name; EN/RU/HE грамматические формы дополняют имена, без потолка в три языка. Unsupported/ambiguous/degraded/unavailable qualifier не запускает generation. Plain summary сохраняет UI locale. Нет UI switch, второй model call или background translation. |

## Дифференциальные доказательства

Те же окончательные regression files запущены в отдельном detached worktree с **неизменённым production source `00029865...`**:

- action/store unit files: **16 FAIL / 137 PASS**, всего 153. Контрпримеры покрывают ordinary replies, paired plain/explicit EN/RU/HE, active German по имени/tag/native name, потерю unique-topic identity и canonical Unicode/legacy extraction. Plain language control использует question+reply, поэтому языковой дефект проверяется отдельно от reply-only.
- real PostgreSQL midnight file: **4 FAIL / 3 PASS**. До исправления старые unarmed query/document/generation/translation получают grant после midnight; armed-unknown и свежий child от live old parent — отдельные controls.
- После исправления те же два unit files и новый PG file входят в полные зелёные suites ниже.

Midnight fixture — реальный PostgreSQL 17.6 и неизменённый store/SQL business logic/transactions/locks. Только schema-local `clock_timestamp()` читает fixture instant; `pg_catalog` явно стоит после изолированной schema. Время `23:59:59Z → 00:00:01Z` не зависит от wall clock/таймера. Схема удаляется после теста. Проверены no-refund, owner mismatch, one dispatch, replay, same-window cap denial, translation protected capacity и unknown exclusion. Production clock API/schema не менялись.

Dialogue regressions используют настоящий action → dependencies → bounded retrieval → `WorkersAiProvider`/generation parsing → final proof, а continuation дополнительно проходит реальный store prepare/append. Подменены inference binding/admission и request/native fixture data; это deterministic source proof, не внешний model-quality или whole-endpoint real-PG auth-race acceptance.

## Локальные проверки frozen source

| Проверка | Результат |
| --- | --- |
| Full unit, `pnpm test --maxWorkers=2` | **263 files / 3649 tests PASS**, 265.94s |
| Full real PostgreSQL 17.6, `pnpm db:test --maxWorkers=2` | **128 files / 2165 tests PASS**, 284.15s |
| U2 built production Worker + native browser | **15/15 groups PASS**, page errors 0, external requests 0; clean повтор wrapper exit 0 |
| U4 connected | **PASS**: Search/Help/Consultant/Editor, native placement/tag/privacy boundaries |
| U5 connected | **PASS**: production composition, source currentness, admission/replay/privacy; дополнительный actual-panel FC-I04: response payload `ru`, UI и server citations `en` |
| U6 connected | **66/66 PASS**, EN/RU/HE по 22; по каждой локали recall@3 / canonical route / exact accuracy **1.0**; 22 cross-language/code cases |
| Final production-config typecheck | **PASS** |
| Lint | **PASS**, один прежний warning `app/forum/ui.test.tsx:174` |
| Final schema check | **PASS** |
| Final production-config build | **PASS** |
| Source freeze / whitespace / config restoration | **PASS**: source tree `a4321af...` неизменно, tracked worktree clean после каждого завершённого wrapper и финального build |

U6 corpus SHA-256: **`b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`**, unchanged. Результаты относятся к repository orchestration с controlled synthetic inference, не к live-model quality.

Локальные evidence: `/tmp/user-ai-r6-unit-final.log`, `/tmp/user-ai-r6-pg-full.log`, `/tmp/user-ai-r6-final-baseline-unit.log`, `/tmp/user-ai-r6-final-baseline-pg.log`, `/tmp/user-ai-r6-u2-evidence/results.json`, `/tmp/user-ai-r6-u6-metrics/metrics.json`, U4/U5/U6 и final types/schema/build logs с prefix `/tmp/user-ai-r6-`. Frozen browser wrapper SHA-256 `24a899d2ad51cceeba93305c4814db67f39d9e9685b010cedf0093382bd27851`; дополнительный local U5 runner только добавляет FC-I04 assertion к неизменённому repository check, SHA-256 `ec66608870fcc869bd1fac4c0a28c18ace976c64056ef590539f8429076d8754`. Эти файлы находятся в текущем execution workspace; воспроизводимые регрессии и основной browser harness входят в #403.

Проверки выполнялись локально, без запуска/анализа GitHub CI или coordinator acceptance. Browser wrappers временно переключали только локальный fixture entrypoint и disposable `.dev.vars`, с восстановлением по EXIT. Использован системный Chromium через прежний local launch adapter; repository assertions не обходились. Unit и полный PG выполнялись последовательно, browser stages — последовательно; TypeScript/lint/schema — без активной подмены browser config.

На стадии настройки real-provider regression helper неверная сигнатура authorize callback дала локальные test failures и TypeScript errors; helper исправлен до freeze, production correction из-за этого не менялась. Первоначальный полный unit проходил 3649/3649; затем language control изолирован от ordinary-reply дефекта и полный suite повторён на окончательном tree. Первый U2 выполнил все 15 groups, но wrapper завершился exit 2: я изменил файл исполняемой bash-обёртки во время ожидания browser subprocess. Синтаксически исправный новый текст нарушил позицию чтения уже запущенного shell. Этот wrapper outcome не принят как PASS; выполнен полный повтор с заранее проверенной замороженной копией. Ошибка и правило не изменять активный runner записаны в обоих служебных журналах; implementation tree не менялся. Известное lint warning в `app/forum/ui.test.tsx:174` и прежние pg client.query deprecation warnings не менялись. Иных локальных failures, остающихся без объяснения, нет.

## Повторная assembled source / contract / blast-radius проверка

Полный correction diff (включая новые files) прочитан. Direct/reverse consumers четырёх механизмов повторно проверены; assembled U1–U6 сопоставлен с исходной задачей, current PLAN/product contract, native routes, previous correction mechanisms и текущим source inventory. Census 139 paths ниже — полный cumulative scope, а не заявление о новом построчном чтении всех unchanged generated snapshots.

| Область | Результат author pass |
| --- | --- |
| Admission / same class | `account` UTC reset → reserve counters → startDispatch owner/lease/CAS → completion/recovery/turn state. Day gate применяется к child, не к parent; unknown marker не закрывается clock rollover. Query/document/generation/translation identities, protected slots/calls/budget и factory-only consumers сохранены. Нет locks через inference. |
| Summary / same class | Canonical public projection максимум шесть posts; hidden root/reply membership, question/best/reply selection, empty evidence, explicit post, UTF-8 bounds, model `e0..e2`/token/output validation, server paths и repeated currentness proofs сохранены. Новых scans/ranking/provider phases нет. |
| Continuation / same class | Client decoder → in-tab store → bounded request parser → permitted Search follow-up → native reader → coherent final view. URL не передаётся как authority; IDs валидируются. Exactly-one/multiple, other current page, Unicode/fragment, hidden/unavailable/late hidden, native Watch и identity reset/cancellation проверены. General pronoun resolution/persistence/redirect не добавлены. |
| Response language / same class | Старый anchored summary vocabulary сохранён; suffix bounded, matching exact, supported active registry authoritative. Paired UI/response cases и unknown/ambiguous/inactive/unavailable/degraded cases проверены; дополнительная active German исключает искусственный EN/RU/HE ceiling. Provider locale и citation locale разделены до inference; финальный source proof не менялся. |
| FINAL-F01-R1 | Post-startDispatch coherent authority/session/restrictions/source egress fence в production factory сохраняется. Новая registry resolution выполняется до provider/source boundary; final reply snapshot не получает посторонний registry wait. |
| FINAL-F02 / R2 / R3 | No-hit placement по-прежнему строит current replacement внутри native snapshot; current usable category/Help/create, deny/AP-10, explicit empty browse и contextual Home сохраняются. Новый topic-follow-up callback остаётся boolean, не превращает stale source в no-hit replacement. |
| FINAL-F03 | Exact-head workflow checkout/dispatch fallback неизменны; workflow consumer guard входит в unit suite. Runtime/CI results не читались. |
| FINAL-F04 | Watch/Save active state и final applicability остаются native; topic identity branch узко ограничена Search+follow-up и не меняет precedence existing actions. |
| FINAL-F05 / F06 | Current visible best-answer boolean и solved metadata, category/section read-side names/ranking/current source matching сохраняются. Они не превращены в vector identity и не требуют reindex. |
| FINAL-F07-R1 / Editor | Native public tags before serialization, bounded selected tags, completeness/unknown, exact public validation, AP-10 and final selected-tag/source checks неизменны. Raw draft/attachment/private content не добавлено ни в request, ни в provider context. |
| Integration / scope | Wire DTO/catalog version, schema/migrations, dependencies, grants, production config/bindings/cron/traffic неизменны. U1–U6 lifecycle/index/CAS/backfill/cleanup/private-no-store/fallback/UI boundaries подтверждены общими suites и локальными browser stages. Task №1/№3 и permanent docs не менялись. |

Новых blocking observations после correction/anti-confirmation pass не осталось по авторской проверке. Это не independent review собственной реализации. Ошибки пропуска четырёх defects уже отражены при квалификации в обоих журналах; дубли не добавлены.

## Current-main и границы передачи

Current main не изменился относительно independent qualification: `6804f7c...`. Conflict-free synthetic merge tree: **`51777ab5b679408db5826866436496853f48bc4d`**. Main `AGENTS.md`, `AGENT_LOGIC_ERRORS.md`, `PROJECT.md`, `PROJECT_STATE.md` сохранены byte-for-byte; actual merge/main push не выполнялись.

**Информация не проверена:** live Cloudflare/Neon plans/quotas/retention/logging, actual model language quality/tokenization/cost, deployed Worker/Queue/Hyperdrive capacity, production vector/grants, физическая mobile keyboard/device behavior. Это отдельные Stage-6 gates; synthetic metrics их не подтверждают. [Operations](U6-OPERATIONS.md). Stage 6 и реальный provider/production consumer остаются inactive. Unrelated AUTH-04 не возвращалась ради green. Permanent docs/PROJECT_STATE/common-journal reconciliation — отдельный final docs PR после acceptance.

**Следующая — Business-Мира:** новый complete affected-source/contract/blast-radius review всего assembled U1–U6 на exact **`71880f6bf693e6c99519ad8512e63b79570cf267`**, включая FC-I01–I04 и прежние closed mechanisms. Только SOURCE-CLEAN допускает coordinator CI + applicable acceptance; только coordinator PASS — повторную independent whole-feature проверку **Марка** на том же head. Owner merge остаётся закрыт до independent PASS.

## Correction inventory

```text
app/consultant/consultant.test.ts          +137 -5
app/consultant/dependencies.server.ts      +6   -1
app/consultant/grounded.server.ts          +20  -5
app/consultant/navigation.server.ts        +11  -2
app/consultant/response-language.server.ts +23  -0
app/consultant/session-store.test.ts       +16  -0
app/consultant/session-store.ts            +13  -1
db/workers-ai-admission.ts                +5   -2
tests/database/workers-ai-midnight.test.ts +106 -0
```

## Cumulative 139-path census

`git diff --name-only origin/main...71880f6bf693e6c99519ad8512e63b79570cf267`:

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
051 app/consultant/response-language.server.ts
052 app/consultant/session-store.test.ts
053 app/consultant/session-store.ts
054 app/consultant/workers-ai-account.server.ts
055 app/consultant/workers-ai-consumers.test.ts
056 app/consultant/workers-ai.server.test.ts
057 app/consultant/workers-ai.server.ts
058 app/forum/actions.server.ts
059 app/forum/content-generation-navigation.test.tsx
060 app/forum/mutations.server.ts
061 app/forum/public-read.test.tsx
062 app/forum/request-context.ts
063 app/forum/retrieval-contract.ts
064 app/forum/retrieval-navigation.test.tsx
065 app/forum/retrieval-presentation.test.ts
066 app/forum/retrieval-presentation.ts
067 app/forum/retrieval-routes.test.ts
068 app/forum/retrieval-view.tsx
069 app/forum/views.tsx
070 app/localization/catalog.ts
071 app/localization/manual-fingerprints.ts
072 app/localization/manual-values.ts
073 app/routes.ts
074 app/routes/category.tsx
075 app/routes/consultant.ts
076 app/routes/locale-boundary.test.ts
077 app/routes/locale-boundary.tsx
078 app/routes/not-found.test.ts
079 app/routes/search-related.ts
080 app/routes/search.tsx
081 app/routes/section.tsx
082 app/styles.css
083 db/forum-help-similarity-terms.ts
084 db/forum-output-snapshot.ts
085 db/forum-repository.ts
086 db/forum-retrieval-document.test.ts
087 db/forum-retrieval-document.ts
088 db/forum-retrieval-index.ts
089 db/forum-retrieval-ranking.test.ts
090 db/forum-retrieval-ranking.ts
091 db/forum-retrieval-source.ts
092 db/forum-retrieval.ts
093 db/hyperdrive-consultant-admission.ts
094 db/hyperdrive-forum.ts
095 db/schema.ts
096 db/user-measure-admin-forum.ts
097 db/user-measure-read.ts
098 db/web-runtime-wiring.test.ts
099 db/workers-ai-admission.ts
100 drizzle/0079_forum_retrieval_index.sql
101 drizzle/0080_workers_ai_admission.sql
102 drizzle/meta/0079_snapshot.json
103 drizzle/meta/0080_snapshot.json
104 drizzle/meta/_journal.json
105 tests/browser/sa05/check.py
106 tests/browser/user-ai-u2/check.py
107 tests/browser/user-ai-u2/native_browser.py
108 tests/browser/user-ai-u2/native_isolation.py
109 tests/browser/user-ai-u2/pg.mjs
110 tests/browser/user-ai-u4/check.py
111 tests/browser/user-ai-u4/fixture.ts
112 tests/browser/user-ai-u4/pg.mjs
113 tests/browser/user-ai-u4/worker-entry.ts
114 tests/browser/user-ai-u5/check.py
115 tests/browser/user-ai-u5/mock.ts
116 tests/browser/user-ai-u5/pg.mjs
117 tests/browser/user-ai-u5/policy.ts
118 tests/browser/user-ai-u5/worker-entry.ts
119 tests/browser/user-ai-u6/check.py
120 tests/browser/user-ai-u6/corpus.json
121 tests/browser/user-ai-u6/fixture.ts
122 tests/browser/user-ai-u6/pg.mjs
123 tests/browser/user-ai-u6/worker-entry.ts
124 tests/database/account-state.test.ts
125 tests/database/forum-retrieval-index.test.ts
126 tests/database/forum-retrieval-source.test.ts
127 tests/database/global-setup.ts
128 tests/database/migrations.test.ts
129 tests/database/owner-authorization.test.ts
130 tests/database/sa07-data-monitoring.test.ts
131 tests/database/user-ai-u6-account.test.ts
132 tests/database/workers-ai-admission.test.ts
133 tests/database/workers-ai-midnight.test.ts
134 tsconfig.cloudflare.json
135 tsconfig.node.json
136 vitest.database.config.ts
137 workers/app.ts
138 workers/private-failure-response.ts
139 workers/user-ai.ts
```
