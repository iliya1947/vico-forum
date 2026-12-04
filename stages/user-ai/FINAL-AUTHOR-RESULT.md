# User AI — итоговая авторская самопроверка, correction 4

04.12.2026. Business-Лёва, Task №2 / draft #403 `feature/user-ai-u1`.

**Уточнение после handoff:** [квалификация late fallback](FINAL-F02-LATE-FALLBACK-QUALIFICATION.md) подтвердила D-31 defect в здоровой no-hit `1→0` Search-only ветке на том же `10de1d9`. Ниже сохранены факты прежних проверок; утверждение о достаточности любого Home/Search/Help fallback отозвано для этого случая. Implementation frozen, следующий шаг — Business-Мира / единый correction package.

**Stable exact head: `10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`.** Current main: `9cbe6e29471d9ad0239b8996380a484339201bc0`. 103 cumulative commits / 137 cumulative paths. Один aggregate commit после reviewed `d9c5011dc284d8d1714a2bddc8b1be4cacb9b229`: 6 files changed, 187 insertions(+), 24 deletions(-).

Runtime/source pass использовал main `999ff99eeaf3bbca320185ded793440b90c471a5`; финальный fetch обнаружил `9cbe6e29471d9ad0239b8996380a484339201bc0`. Exact delta — только две строки `AGENT_LOGIC_ERRORS.md`, без User AI/product/runtime/workflow/dependency changes; текущий verdict и проверки применимы к тому же source. Synthetic merge ниже сохраняет новые main process blobs.

Исправлен весь **FINAL-F02-R2**, включая начальную пригодность destination, late `1 usable section → 0` и соседние уже существующие create-navigation paths. Повторная assembled U1–U6 author source/contract/blast-radius самопроверка завершена. Это author evidence, не coordinator closure или independent review. [Исходный review-4 HOLD](FINAL-COORDINATOR-REVIEW-4.md) · [Запрошенная владельцем квалификация до исправления](FINAL-F02-R2-QUALIFICATION.md).

## Конечное поведение

- **No-hit, category без пригодного section:** она исключается из placement candidates до выбора лучшего совпадения. При однозначном отсутствии альтернатив Consultant ведёт в существующий Help: разрешённая native creation surface при create allow, read-only instruction при deny/AP-10. При неоднозначных пригодных альтернативах остаётся одно bounded уточнение.
- **Contextual placement на пустой category:** она не используется как промежуточный выбор section; сохраняется Help и одно уточнение цели. Повторное уточнение не образует цикл.
- **Category с одним/несколькими пригодными sections:** остаётся допустимым промежуточным browse path, даже если в самих sections пока нет тем.
- **Последний section потерян до final snapshot:** повторное вычисление больше не подтверждает старую карточку. Неактуальная карточка отбрасывается в существующий безопасный public catalog fallback; в зависимости от исходного intent это Home/Search/Help, без прежнего no-hit/create promise. При `2→1` путь сохраняется, если остался пригодный section.
- **Соседняя native navigation:** уже распознаваемые `help-ask` и catalog phrase `new topic` тоже не направляют создание в пустую category, включая named/contextual cases. Новых intents или UI-входов не добавлено.
- **Обычный явный browse:** запрос открыть конкретную пустую category по-прежнему открывает её. Само существование пустой category не запрещается; denied не получает право публикации.

Пригодность проверяет общий `hasPlacementSection`: есть текущий ordinary child с допустимым native route ID, отличный от reserved Help service section. Используются уже возвращаемые canonical arrays; новых SQL queries, taxonomy, структуры permissions или дополнительных полей DTO нет. Фильтрация пустой сильнее совпавшей category не маскирует существующий пригодный Section.

Final callback по-прежнему исполняется в принятом общем native snapshot: реальная session, authority/AP-10 и актуальные native readers согласованы существующим boundary. Изменение до этого snapshot наблюдается; гарантировать неизменность структуры после snapshot/между ответом и будущим кликом не требуется. Не добавлены блокировки через network, versioning всей структуры, новый fence protocol или model calls.

## Исходное поведение и дифференциальные доказательства

На reviewed `d9c5011...` получены **22 контрпримера в unit-тестах**: 17 начальных, 4 дополнительных late native-create cases и 1 ambiguous-destination case. Positive controls сохраняют пригодный путь. Это один finding, а не 22 отдельных дефекта.

Отдельный PostgreSQL regression исполняет реальный `PostgresStructureWriter.moveSection` с canonical RBAC на собственном disposable schema:

1. Два существующих пустых child sections, native category reader и актуальный native permission snapshot: карточка category пригодна.
2. Перенос первого section: ID/name category прежние, `2→1`; callback принимает результат.
3. Перенос последнего section: ID/name category прежние, `1→0`; **baseline принимает**, исправленный callback отклоняет результат.
4. Новое вычисление на пустой category даёт существующий Help creation path.

Baseline test падает именно на принятии `1→0`; после correction весь native file проходит. Это тест destination predicate на реальных native readers/writer, не замена request auth factory. Существующие F01 coherent-boundary regressions сохранены в полном наборе.

Regression matrix включает no-hit/contextual allow+deny, AP-10, `0/1/multiple`, `1→0`/`2→1`, отсутствие маскирования пригодного Section, one-turn clarification, named/contextual native-create navigation, explicit empty-category browse и late rename control.

Real U4 проходит фактические destinations: при пустой category Help ask form открывается и видима при allow, а при deny отсутствуют ask toggle/form; при nonempty category сохранены child links. Все прежние real Help/Section public/new/private/hidden-only tag и title/body/file canary checks сохранены.

## Локальные проверки frozen source

| Проверка | Результат |
| --- | --- |
| Baseline unit counterexamples | 22 expected failures, controls reached |
| Baseline native PostgreSQL | expected failure after canonical last-section move |
| Focused Consultant | 104 PASS |
| Focused native PostgreSQL | 6 PASS |
| Full unit | 263 files / 3611 tests PASS (281.59s) |
| Full PostgreSQL | 127 files / 2158 tests PASS (242.19s) |
| U2 connected / native OS lifecycle | 15/15 groups PASS |
| U4 / U5 / U6 connected | PASS / PASS / PASS |
| Final typecheck / lint / schema check / production build | PASS / PASS (one existing warning) / PASS / PASS |
| `git diff --check` / synthetic merge with current main | PASS / conflict-free; current-main process blobs preserved |

U6: **66/66**, по 22 EN/RU/HE; per-locale recall@3 / canonical route / exact accuracy = 1.0, misses нет. Закреплённый corpus SHA256: `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`. Это controlled synthetic orchestration, не live-model quality.

Среда: pinned Node 24.21.0 / pnpm 12.3.4, PostgreSQL 17.6 / pgvector 0.8.0, Playwright 1.62 / installed Chromium 156.0.8078.79. Branded Chrome channel локально отсутствует; launch-only adapter выбирает installed Chromium, assertions не изменяет. U2 использует production Worker и настоящий X11 lifecycle; U4/U5/U6 — disposable fixture compositions. Live/paid inference не применялся. Temporary wrangler main/.dev.vars восстановлены; final production build использует штатный `workers/app.ts`.

Evidence prefix `/tmp/user-ai-r4-`: `before.log`, `before-extra.log`, `before-ambiguity.log`, `before-pg.log`, `focused-final.log`, `pg-focused-final.log`, `official-{unit,pg,typecheck,lint,dbcheck,build}.log`, `browser-{u2,u4,u5,u6}-final.log`, `u2-evidence`, `u6-metrics/metrics.json`. Baseline worktree `/workspace/vico-user-ai-r4-before` имеет только скопированные diagnostic tests поверх `d9c5011`.

### Промежуточная диагностика

- Новые unit assertions первоначально требовали именно Help после проваленного final proof. Existing public catalog fallback также корректно использует Search/Home. После проверки неизменённого fallback handler assertions проверяют invalidation, отсутствие старой карточки/notice и только известные public routes; handler ради теста не менялся.
- В native-PG fixture имя `Placement child` само совпадало с запросом после move и создавало допустимую ambiguity. Fixture child назван `Child`; проверка потери последнего section и её positive controls не ослаблены. Baseline и corrected runs используют одну итоговую fixture.
- Первый U4 probe получил разрешённое одно уточнение: `Storage Atlas Zero/One/Many` пересекались по словам после исключения empty exact category. Отдельный unit regression закрепляет bounded clarification; browser fixture использует непересекающиеся names, чтобы проверить прямой Help/form path.
- Предварительный typecheck прошёл, но временная browser configuration могла пересекаться с его поздней фазой; в итоговую таблицу входит новый final production-config typecheck. Full unit исполнялся отдельно с двумя workers, полный PG — после него. Старые source/timeouts для unrelated UI/DB tests не менялись.
- Existing unused-eslint-disable warning `app/forum/ui.test.tsx:174` сохранён; исправления unrelated source не выполнялись.

GitHub CI/acceptance автор **не запускал и не анализировал**. Historical stage/local PASS не объявляется coordinator PASS нового head. Raw credentials, cookies, transcript и provider payload logs не публикуются.

## Повторная assembled source / contract / blast-radius самопроверка

Проверка выполнялась по текущим D-25–D-32, принятому product concept/PLAN, source-of-truth main, review-4 и отдельной квалификации владельцу. Все production correction hunks и их reverse consumers прочитаны; проверена достижимость новых regressions из существующих API/native UI. Полный cumulative census ниже фиксирует scope, а не заявление о построчном чтении generated snapshots.

| Область | Проверенный текущий контракт |
| --- | --- |
| Intent / native destination | Discovery/no-hit/placement/одно уточнение, actual Section/Help versus category browse, usable child без требования существующих topics; explicit browse и canonical permission/AP-10 retained. |
| Session / authority / privacy | Same-origin bounded POST/DTO, canonical active exact session/RBAC/Owner/restrictions, protected unavailable fail-closed, private/no-store aliases/errors, actor/locale/focus/stale cancellation. |
| Final output / pre-egress | Native shared snapshot остаётся единственной финальной точкой; новый predicate исполняется через те же readers. Physical inference, request lifetime, durable admission/settlement/unknown handling и запрет external I/O внутри transaction сохранены. |
| Retrieval / index / metadata | Native lexical и Help isolation, current revisions/visibility/reasons/solved/best-answer, current structure ranking без reindex, generation/model/digest/lease/CAS/backfill/cleanup и canonical writer invalidation не изменены. |
| UI / Editor / memory | Один tab-local panel, guest/credentials isolation и native lifecycle; existing public-tag projection до request и повторная native taxonomy validation, bounds 8/10/256/257, no raw draft/attachments or persistent transcript. |
| Integration / reverse consumers | Два использующих category placement paths, final callbacks, typed readers/TS graphs, localization/client decoding, all four exact-head workflows и native source fixtures; schema/grants/dependencies/production config не изменены. |
| Degradation / limits | Existing Home/Search/Help public fallback при invalidation; ordinary forum/editor and translation priority, zero paid fallback, Stage-6-off boundaries сохранены. |

**F01-R1/F03/F04/F05/F06/F07-R1**, закрытые Мирой на source level, не возобновлены. Provider, ledger, index, public-tag/privacy, workflows, migrations и localization correction не менялись. Не вводились обязательная mixed-query decomposition или post-snapshot immutability. Подтверждённая R3 author omission уже записана Мирой в обоих service journals; duplicate entries не добавлены.

Synthetic merge tree with current main: `af6cfec24e3bc4b3258f77ca4bd5f23efde19610`. Main `AGENTS.md` и `AGENT_LOGIC_ERRORS.md` сохраняются. Actual merge/main push не выполнялись. Более поздние Task #1 service changes сохранены отдельно.

## Ограничения и следующий переход

**Информация не проверена:** live Cloudflare/Neon plan/quota/retention/logging, реальные model quality/tokenization/cost, deployed Worker/Queue/Hyperdrive capacity и production pgvector/grants, physical mobile keyboard/device behavior. Эти owner-gated Stage 6 проверки не подменяются локальной synthetic acceptance. [Operations](U6-OPERATIONS.md).

External Stage 6 inactive; production provider/translation consumer/binding/secret/cron/traffic не активированы. Task #1/#3 и permanent product/runtime docs / PROJECT_STATE / reconciliation common journals — отдельно; final docs PR после acceptance. Unrelated AUTH-04 не возвращалась ради green.

**Следующая — Business-Мира:** повторить **весь assembled U1–U6 source/contract/blast-radius review** exact **`10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`** против then-current main, включая F02-R2 и same-class effects. Только SOURCE-CLEAN допускает coordinator runtime на этом же stable head. После coordinator PASS — independent whole-feature reviewer, не участвовавший в реализации. Лёва как автор не eligible. Merge — владельцем после полного цикла.

## Cumulative 137-path census

`git diff --name-only origin/main...10de1d9e99b8f42ff7dba08c5cfccee4e4035b6d`:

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
