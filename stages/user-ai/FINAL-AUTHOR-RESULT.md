# User AI — author self-check: FC-I01 post-CAS residual

04.12.2026, Business-Лёва. Task №2, [bounded residual package](FINAL-FCI01-POST-CAS-CORRECTION.md).

**Stable exact head #403: `033d4c8a74a3d651960e64716b5e32f29db282f9`, tree `800403f9da662a35277cbc8acff945588a181dfa`.** Один опубликованный aggregate implementation commit после `71880f6bf693e6c99519ad8512e63b79570cf267`: **2 files, +267/-17**. Cumulative 106 commits / 139 paths; current main `973f808146b25559d1f1f04fb8b51bf538dbebe8`.

Полный назначенный residual исправлен по author self-check и передан Business-Мире одним stable head; это не SOURCE-CLEAN/coordinator/independent PASS. Владелец подтвердил продолжение технической публикации; implementation tree после проверок не менялось.

## Конечное поведение

1. Под прежним account row lock UTC reset учитывает prior-window **armed + unresolved** child attempts вместо обнуления их потенциальной нагрузки. Переносятся total, interactive, backfill, calls и AI calls. Первое new-day admission и первый late completion используют один и тот же serialized path, поэтому ни порядок callbacks, ни ожидание final source proof не дают заново полный headroom.
2. Per-user physical-call guard учитывает old armed attempts, которые ещё pending либо завершились в текущем дне. После известного settlement их уже потреблённый дневной allowance не возвращается; terminal marker хранится прежним completion/expiry механизмом.
3. Before-CAS old-unarmed reject, owner/dedupe, request/turn finish, known settlement, unknown concurrency и translation reserve остаются прежними. Календарь сам по себе не завершает attempt и не открывает retry. Old request с armed child остаётся unfinished даже после expiry; known callback может закрыть его после request finish.
4. Известный settlement до полуночи не переносится в новый день. Fresh child у ещё живого prior-day parent допустим, если он зарезервирован в текущем окне и проходит прежние caps.
5. При сумме old pending rows выше существующего schema ceiling используется насыщение counter ceiling: любой valid policy отвергает новый положительный reserve, а owned settlement продолжает работать. Individual ledger rows и их charges не меняются. Это структурный boundary control aggregation на существующих колонках, не обещание стоимости реальной модели или новый future consumer.
6. Normal-day path читает window из уже locked account row и не выполняет carry aggregation. Schema, migrations, dependency/public DTO/provider API не менялись. `WorkersAiProvider.call`, `startDispatch` и final source/session/authority egress fence не менялись; SQL waits после final proof и locks через inference не добавлены. Worker wall-clock assumptions не используются.

Conservative carry может оставить потраченное headroom даже при последующем доказанном no-send denial: в момент rollover armed exposure ещё могло начаться/оставаться unknown. Это сохранение no-refund, а не permission/settlement proof.

## Differential proof и новые regressions

На **неизменённой implementation `71880f6...`**, с окончательными regression assertions: **17 FAIL / 10 PASS**, всего 27 midnight tests. После correction тот же файл **27/27 PASS** внутри focused и полного PG suites.

Primary adapter matrix — query/document × 5 cases:

| Case | Проверенный конечный результат |
| --- | --- |
| CAS-before-midnight → final proof crosses → binding | Первый actual call проходит в новом дне; второй current-day reserve отклоняется, charge/calls сохранены. Query exposure 10 164 при daily cap 12 164; document 10 318 при cap 12 318. |
| Actual binding ещё pending при следующем admission | Следующий запрос отвергается до второго binding; old child не закрыт. Request-side finish допустим, но parent query turn остаётся unfinished до actual settlement. |
| Same-day | Первый actual call проходит, второй отвергается прежним purpose cap. |
| Rollover до CAS | Old unarmed не получает dispatch; fresh current-day call проходит. |
| Post-CAS final proof=false | Первый binding не вызывается; owned proven-no-send settlement закрывает marker без refund. Нового физического call/retry нет. |

Использованы настоящий `WorkersAiProvider`, Drizzle и PostgreSQL 17.6 `WorkersAiAdmissionStore`; synthetic binding возвращает фиксированный vector. Admission wrapper только наблюдает/делегирует. Clock/statement_timestamp подменены schema-local SQL functions на fixture instant; business SQL/locks/counters не подменяются. Переход `23:59:59.950Z → 00:00:00.050Z` не требует превышать 1500 ms SLA. Actual binding проверяет `FOR UPDATE NOWAIT` через независимый PG connection, пока admission connection остаётся checked out: lock через provider I/O не удерживается.

Остальная matrix проверяет все четыре purposes при carry; per-user query/generation после completion; translation cost и call reserve; смешанные pending purposes; owner/replay; повторный rollover unknown; известный old-day settlement; current-day child у prior-day parent; completion при большой сумме individually-valid native ledger rows без нарушения storage bounds. Последний structural test не является измерением/моделированием actual provider pricing.

Полный causal before/after находится в test file. Existing 63 admission/shared-account tests и новые 27 составляют focused **90/90 PASS**. Raw baseline `/tmp/user-ai-r7-midnight-red.log`; focused `/tmp/user-ai-r7-pg-focused.log`.

## Проверки frozen candidate

| Проверка | Результат |
| --- | --- |
| Full unit, `pnpm test --maxWorkers=2` | **263 files / 3649 tests PASS**, 249.82s |
| Full PostgreSQL 17.6, `pnpm db:test --maxWorkers=2` | **128 files / 2185 tests PASS**, 324.07s |
| Focused admission / midnight / shared account | **3 files / 90 tests PASS**, 10.85s |
| Differential native midnight assertions on base 71880f6 | **17 FAIL / 10 PASS**, expected pre-correction behavior |
| U5 built Worker + actual panel | **PASS**: production composition, privacy/currentness, admission/replay; FC-I04 response ru / UI-citations en supplement PASS |
| U6 built Worker | **66/66 PASS**, EN/RU/HE22 each; per-locale recall@3 / canonical route / exact accuracy **1.0**, 22 cross-language/code cases |
| Final production-config typecheck | **PASS** |
| Lint | **PASS**, прежний unused-disable warning `app/forum/ui.test.tsx:174` |
| Final schema check | **PASS** |
| Final production build | **PASS** |
| Freeze/config restoration/whitespace | **PASS**, candidate tree `800403f...` неизменно, product worktree clean |

U6 corpus SHA-256 **`b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`**, unchanged. Метрики относятся к orchestration с controlled synthetic inference, не к live-model quality. Сохраняются прежние pg concurrent-query deprecation warnings; новых необъяснённых локальных failures не осталось.

Local evidence: `/tmp/user-ai-r7-midnight-red.log`, `/tmp/user-ai-r7-pg-focused.log`, `/tmp/user-ai-r7-unit-full.log`, `/tmp/user-ai-r7-pg-full.log`, `/tmp/user-ai-r7-u5.log`, `/tmp/user-ai-r7-u6.log`, `/tmp/user-ai-r7-u6-metrics/metrics.json` и final types/schema/build logs с prefix `/tmp/user-ai-r7-`. Frozen wrapper SHA-256 **`e311c49bc2c4f079c6e25283f61caf6a48abf62c63329e536e3857f2a2da986d`**, U5 supplement **`ec66608870fcc869bd1fac4c0a28c18ace976c64056ef590539f8429076d8754`**. Product regressions сохранены в implementation commit; ephemeral logs находятся в текущем execution workspace.

Unit и полный PG запускались последовательно; browser U5/U6 — последовательно на собственных disposable DB. Frozen wrapper подготовлен и проверен до запуска; во время runs не редактировался. Локальная подмена entrypoint/.dev.vars восстановлена по EXIT. Пинованные Node24.21.0 / pnpm12.3.4, native PG17.6, Chromium local adapter и repository assertions сохранены. GitHub CI/acceptance не запускались и не анализировались.

U2/U4 browser повторно не запускались: их provider-disabled orchestration/UI source не затронуты; prior exact `71880f6` evidence — в [предыдущем author snapshot](https://github.com/iliya1947/vico-forum/blob/0d48910bba2ff1391a3b3527c3c8139251e6efba/stages/user-ai/FINAL-AUTHOR-RESULT.md). Это не U2/U4 acceptance нового head. UI/store/decoder/locale source покрыты текущим полным unit suite, а deployed acceptance остаётся назначением Миры.

## Source / contract / blast-radius self-check

Полный diff от `71880f6...` прочитан, direct/reverse consumers прослежены:

| Mechanism | Результат author pass |
| --- | --- |
| Account / UTC rollover | Locked row + DB clock; aggregation до operation, прежде чем first new admission или known completion меняет markers. Same-day counters не переинициализируются; config/key rotation не открывает новый namespace. |
| Reserve / daily / purpose / call / subject | Перенос участвует в прежних account/purpose/AI/translation/call guards; subject включает old pending и current-day settlement, исключает known old-day settlement и недопустимый old unarmed. |
| Dispatch / source currentness | Before-CAS day/lease/owner CAS unchanged. FINAL-F01-R1 post-admission coherent source/session/authority proof unchanged; last physical microtask и inference count unchanged. |
| Completion / request finish / cleanup | Account lock сохраняет carry перед известным settlement; no refund. Turn закрывается только после всех детей. Неподтверждённые armed markers/parent не удаляются timeout/cleanup. Refresh expiry защищает current-day subject usage. |
| Shared-account / translation | Cost/calls/concurrency reserve, account identity proof, exact owner, stable attempt/scope dedupe и mandatory lifetime before translation dispatch сохраняются. Production consumer activation и future task protocol не добавлены. |
| FC-I02 / I03 / I04 | Grounded selection/citations/currentness, canonical unique-topic store/server follow-up и healthy active response-language registry byte-for-byte unchanged. Their unit cases and U5 language supplement остаются зелёными. |
| Previous FINAL F01–F07 | Egress snapshot/placement replacement/checkout/Watch-Save/current best-answer/structure ranking/Editor selected tags не менялись. Source-dependent checks не превращены в current-placement replacement, private/raw-editor egress не добавлен. |
| Integration / scope | Только два назначенных files. Schema/dependencies/provider binding/secrets/cron/traffic/Task №1/№3/permanent docs unchanged. No Stage-6 activation. |

Новых blocking observations после полного affected/same-class pass не осталось по author self-check. Это не независимый review собственной реализации. Предыдущая ошибка CAS-day sufficiency уже записана при qualification в обоих служебных журналах; duplicate entries не добавляются.

Current main после coordinator baseline изменил только общий logic journal. Conflict-free synthetic merge tree: **`e6161f9e2431e1193c7638e338bfa4536b64216d`**; main AGENTS/logic journal/PROJECT/PROJECT_STATE сохраняются byte-for-byte. Actual merge/main push не выполнялись.

## Передача и limits

Implementation head `033d4c8...` опубликован в `feature/user-ai-u1`; этот service author package передаёт один stable exact head. **Следующая — Business-Мира:** fresh complete affected source/contract/blast-radius review exact head → только SOURCE-CLEAN coordinator CI + applicable acceptance → только coordinator PASS repeat independent whole-feature Марк того же head. Owner merge закрыт до independent PASS.

**Информация не проверена:** live Cloudflare/Neon plans/quotas/retention/logging, actual model quality/tokenization/cost, deployed Worker/Hyperdrive/Queue capacity и production grants/traffic. Эти owner-gated Stage-6 вопросы не подтверждаются local synthetic checks. [Operations](U6-OPERATIONS.md). Unrelated AUTH-04 не включалась ради green. Permanent docs/common main-log reconciliation — отдельный final docs PR после acceptance.

## Exact correction inventory

```text
db/workers-ai-admission.ts                 +31  -5
tests/database/workers-ai-midnight.test.ts  +236 -12
```

## Cumulative 139-path census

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

## R2-01–R2-03 aggregate author correction (Ада, 05.12.2026)

- Assigned frozen base: `033d4c8a74a3d651960e64716b5e32f29db282f9`; published draft #403 exact head: `5f4e93397137d3b892f757422d57e3c49a52df59`; tree `98616df56ecb351af37e0da7040768fc5787b54b`. Fast-forward verified, one commit, exactly 15 modified paths; no unrelated Task #1/#3 or Stage 6 changes.
- R2-01: internal `ForumHybridResult.verification` distinguishes verified empty from unavailable canonical evidence, including missing projection, cancellation, failed/partial hydration and ambiguous duplicate canonical identity. Optional semantic/structure failure retains native lexical fallback. Discovery propagates known lexical failure and unavailable evidence; only verified empty reaches no-hit placement; other empty results show localized search limitation with safe native navigation. Independently verified positive cards and final source checks remain intact.
- R2-02: preserve selected translation-help and unambiguous complaint mechanism ahead of generic placement. Explicit discovery, discussion subject, ordinary placement, Editor title/tag advice, report permission/AP-10 and final guards remain in their existing paths. Clear obsolete clarification for specialized navigation.
- R2-03: exact two closed 202 status values and allowlisted body; other malformed responses fail closed. Existing store acceptance fence controls settlement; status is in-memory only, clears on invalidation/new turn and never retains/reconstructs an answer or triggers automatic transport. RU/EN/HE live-region messages plus canonical Search/Help. Provider, durable admission, schema, account, and route response semantics unchanged.
- Inventory: production `db/forum-retrieval.ts`, `app/consultant/{discovery.server,navigation.server,contract,client,session-store}.ts`, `app/consultant/panel.tsx`, `app/localization/{catalog,manual-values,manual-fingerprints}.ts`; regressions `db/forum-retrieval-ranking.test.ts`, `app/consultant/{client,session-store,consultant}.test.ts`, `app/consultant/panel.test.tsx`.
- Author source/contract review: followed lexical/hybrid consumers in native Search, search-related, Help actions, Editor discovery and final Consultant action; checked direct Search/Help output does not consume new DTO. Checked specialized catalog/early-return/final navigation guards including Editor and explicit discovery/placement. Traced HTTP decode, pending object identity, actor/session/generation, state invalidation and panel rendering. Added both scopes' canonical verification/error/optional fallback/partial/cancel controls, exact localized Help examples, report permission/restriction controls, explicit discovery/placement and Editor controls, strict malformed/status controls, stale identity guards and localized panel sequence 200 fallback → explicit next question → in-progress → explicit next question → completed. Existing connected U5 scenario covers actual provider timeout, next-turn 202, completed replay and accounting invariants; new panel test exercises matching HTTP shape without network.
- Executed isolated actual method-body checks with TypeScript type syntax removed and dependency seams: 84 assertions across hybrid verification, HTTP status dispatch and arbitration; 32 across store replay and cancellation = **116/116**. Not project Vitest/compiler/PG/browser. Verified exact final commit file inventory; production bodies of the first isolated checks unchanged by the final panel-test-only refinement. Localization entries and reviewed fingerprints prepared in all three languages.
- **Информация не проверена:** full pinned lint/typecheck/Vitest/build/real PostgreSQL/connected browser execution unavailable in this author environment (no checkout, dependencies, pnpm/PG or GitHub/npm DNS; earlier local HTTP browser blocked). Attempt to edit the connected fixture was blocked by the tool; fixture left unchanged. Combined physical-timeout-to-panel browser execution remains unverified; existing raw connected controls and new panel controls are not presented as that execution. These checks remain for permitted later runtime gate; no author CI/acceptance launch, analysis or PASS claim.
- Handoff Business-Мире for affected source/contract/blast-radius review on this exact head. Current main AGENTS.md §§86–100 supersedes older sequence in assignment: whole-feature coordinator review → independent review same head → applicable CI/acceptance by Мира only when both checks complete without open findings. Owner merge blocked until all gates pass.
