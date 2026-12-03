# User AI — final author self-check / aggregate correction 2

03.12.2026 · Business-Лёва · author verification, не independent/coordinator review.

## Объект и решение автора

- Единственный implementation merge target — [#403](https://github.com/iliya1947/vico-forum/pull/403), `feature/user-ai-u1`, draft.
- **Stable corrected head: `0b14ca93a592d72f1907a61fe38a9c3df44f32bd`**: 101 commits / **134 cumulative changed paths**. От reviewed `0d98e90ca1077063ad72c5168ad3517c6ecaefcc` — один aggregate commit, **42 paths, 736 additions / 96 deletions**.
- Повторены весь assembled U1–U6 author source/contract pass и correction blast radius. **FINAL-F01-R1 + FINAL-F02–F07 addressed автором.** Другой подтверждённый открытый функциональный finding текущей задачи после этого прохода не оставлен. Это не присвоение coordinator closure/PASS.
- [Исходный полный HOLD package](FINAL-COORDINATOR-REVIEW-2.md) независимо проверен по принятым [product contract](../../research/user-ai-product-concept.md), D-25–D-32 и [PLAN](PLAN.md). Первоначальный [output-side FINAL-F01](FINAL-COORDINATOR-REVIEW.md) остаётся исправленным; текущий пакет не отменяет его защиту.
- Проверенный current main — `a678051c0403d1734a2aab649b3458c987b4cf22`, planning / merge base `99b40480cb4d777298aafb1ffae7f28cf0c6085d`. Main-only changes — AGENTS.md / AGENT_LOGIC_ERRORS.md. Clean synthetic merge tree **`f52f59cab0af6ab9218e40c8058a6710333dd0c9`** отличается от implementation только этими файлами; оба blobs равны current main.
- #406/#410/#414/#416/#419 остаются closed/superseded. Старые stage PASS относятся к их exact heads и не переносятся на correction. Task #1 ChatGPT-control и Task #3 Admin/Moderation AI не менялись.

## Пакет исправлений и независимая диагностика

### FINAL-F01-R1 — общая граница physical interactive egress

На reviewed `0d98e90` реальный PG diagnostic независимо подтвердил обратное направление гонки. После последней native AccountState/exact-session проверки выполнялся public source proof; во время его ожидающего ACK persisted session удалялась. Native freshness уже возвращала false, но физический binding всё равно вызывался **1 раз вместо 0**. Positive control без отзыва — PASS; negative — FAIL. Это не вывод из одного только coordinator report.

`requestUserAiEgressFence` в `app/consultant/dependencies.server.ts` теперь выполняет final interactive proof в **одном свежем native REPEATABLE READ / READ ONLY view**: AccountState, exact persisted session, effective native RBAC/AP-10, обычные restrictions, точный request disclosure и caller public source. `WorkersAiProvider.call` использует этот proof после reserve/startDispatch, которые могут ждать блокировок. Grounded callback получает тот же snapshot; query proof не создаёт второй actor read. После него остаются только commit/cleanup и synchronous clock/abort/closed/bookkeeping-health checks / dispatch registration; health fence сохранён в dispatch microtask.

Editor и direct Help перед semantic lookup выставляют только усиливающее требование topic creation. Перед dispatch заново проверяются `forum.topic.create` и отсутствие `topics.create`; late downgrade до final view даёт 0 physical calls. Уже допущенный reserve сохраняет прежний no-refund contract. При недопуске owned attempt завершается без автоматического inference retry/refund; прежние reserve/unknown/settlement/lifetime semantics сохранены.

Production construction census: единственный interactive factory — `workers/user-ai.ts`, он всегда передаёт coherent fence; второй production constructor — inactive actor-free translation factory с собственным canonical job proof. Это закреплено static consumer/wiring guards. Standalone test/fixture и background job adapters сохраняют свои injected current/job callbacks; они не выдаются за native interactive runtime.

**Точная оставшаяся граница:** authoritative point — MVCC view этой финальной операции. Изменение после этой точки может относиться уже к следующему view; network write не атомарен с произвольным concurrent writer commit. Не обещается блокировка всех writers или отсутствие dispatch при любом изменении после snapshot. Реальный read-only/repeatable-view control доказывает согласованное old view и полностью новое view следующей операции. Восемь новых PG cases проверяют положительный dispatch, late session/disclosure/hide/edit и фактический Editor semantic path с late create-permission/restriction; до новой общей операции обе стороны изменений дают **0 dispatch**, positive даёт **1**, повторного inference нет.

### FINAL-F02 — discovery, no-match, correct placement и один вопрос

`discovery.server.ts` распознаёт принятые естественные RU/HE/EN формы, включая «Есть уже тема про …?». Неопределённые «такую ошибку» не отправляются как содержательный semantic query. Новый `placement.server.ts` использует только canonical ordinary tree / текущий section/category context и публичный Help. Точные текущие имена и проверяемое пересечение native Help terms дают подходящий destination; неоднозначность либо отсутствие предмета дают **один короткий вопрос о технологии/цели**.

Genuine no-hit явно сообщает, что подходящая тема не найдена, и даёт текущий section/category/Help path. Create wording появляется только при действующих permission/restriction predicates; иначе остаётся browse wording без обещания публикации. При недоступной структуре сохраняется публичный Search/Help fallback. Новый результат/continuation несёт только закрытые notice/clarifyIntent enums; явный новый navigation/discovery запрос заменяет ожидающее уточнение. Предыдущий свободный transcript обратно серверу/модели не отправляется. Provider-off lexical/local paths сохранены, повторного inference для placement/final validation нет.

HTTP contract tests охватывают hit, no-hit, denied create, три языка, underspecification, ambiguity, unavailable structure и clarification reply/смену намерения. Реальный U4 browser проходит natural discovery, no-hit и clarification → current section.

### FINAL-F03 — exact-head U2 acceptance

U2 checkout использует то же выражение, что U4/U5/U6: PR-label event → `pull_request.head.sha`, `workflow_dispatch` без PR → `github.sha`. Новый static guard проверяет все четыре workflows. Scenario semantics/timeouts не расширены; автор workflows не запускал.

### FINAL-F04 — native Watch / Bookmark state

Consultant использует существующие `readTopicWatch` / `readTopicBookmark` текущего actor и того же canonical target. При off остаётся Watch/Save; при on выводится нейтральное подтверждённое состояние с переходом к текущей теме; unavailable даёт fallback. Эти же native readers включены в общий output snapshot, поэтому поздний переход состояния не оставляет obsolete new-action card. Проверены on/off/unavailable и late change; четыре дополнительных реальных PG controls/late-state cases. Mute/Block без нового подтверждённого основания не переписывались.

### FINAL-F05 — current visible best-answer indicator

`hasBestAnswer` — bounded server-derived boolean из canonical visible `bestAnswerPostId`; он проходит public retrieval / Consultant DTO, strict decoders и обе UI presentation paths. Внутренний best-answer post/revision ID в DTO не добавлен. Current output proof по-прежнему включает best-answer identity/visibility. Presentation test проверяет наличие флага при title match; U4 реальным native writer выбирает best answer и показывает badge при **semantic**, а не best-answer match reason.

### FINAL-F06 — текущие category/section names без vector reindex

Canonical public source теперь содержит bounded current names; Help implementation section name не используется. `readStructureRetrievalIds` выбирает максимум 16 текущих visible ordinary topic IDs по canonical structure. Они проходят обычную current hydration / ranking вместе с исходными lexical/semantic candidates. Reasons `section`/`category` используют существующие локализованные labels и проверяемое текущее имя.

Native Search/Help lexical predicates и исходный lexical result не менялись. Names не стали vector/document identity: rename немедленно меняет read-side ranking, не требует reindex и не расходует document inference. Реальный PG rename test проверяет old-name disappearance, new/category-name match, no-match, Help isolation и **неизменный index document identity**. Unit tests проверяют текущие names, неоднозначное routing/clarification и отсутствие слабого добора.

### FINAL-F07 — real selected-tag context и связанные границы

Help/Section entries получают только текущие bounded selected keys из **единственного native tags field**. Title/body/attachments/DOM не читаются для payload. Stable ref/change/reset adapter сохраняет native uncontrolled form behavior; обновление tags меняет bounded consultation context и отменяет obsolete pending через существующий store fence. Повторное открытие floating launcher также видит изменённые значения.

Дополнительный same-class проход выявил и закрыл три seams:

1. Native form разрешает 10 tags, API context — 8. Не увеличивать cap и не объявлять обрезанный набор полным: при >8/invalid/incomplete selection tagIds не передаются, **только tag advice** закрывается до понятного selection. Title/placement и native publication остаются доступны. Нормализация соответствует native NFKC/whitespace/en-US lowercase.
2. Selected hint привязан к текущему аккаунту. Focused real HeaderAuthProvider/retained-input test сначала воспроизвёл перенос прежних selected keys при смене actor (1 FAIL), после исправления — PASS. Новый actor получает unknown context до собственного актуального selection; native form AI-кодом не переписывается.
3. Старый `boundedConsultantPage` терял `tagIds: []`, смешивая known empty с unknown. Реальные U2/U4/U5 выявили это; boundary теперь сохраняет explicit empty и закрывает неполный набор. Unit store regression и реальные формы это проверяют.

U4 для **обеих** форм проверяет selected/unselected tag suggestions, изменение selection с floating reopen, title/body privacy canaries и native-valid ten-tag selection без false duplicate advice. U2 context test теперь отдельно допускает выбранный существующий public tag key и продолжает запрещать raw title/body; сценарий не подменён отсутствующим Editor input.

## Локальные проверки и границы результатов

- **Final full unit:** 263 files / **3550 tests PASS**, 210.63s, `user-ai-r2-official-unit.log`. Это уже включает actor/empty-selection regressions. Прежний промежуточный 3548 PASS не подставляется вместо нового результата.
- **Contract differential:** одинаковые 14 новых cases — **14 FAIL** на exact reviewed baseline `0d98e90` / **14 PASS** на correction source. Изолированный baseline worktree; без product-source patch, skipped cases не объявляются выполненными. Отдельный real-PG pre-egress reverse-session diagnostic: positive PASS / negative FAIL, физический call 1 вместо 0.
- **PG target matrix:** 2 files / **93 PASS** в промежуточном targeted run, включая 8 coherent egress, 4 personal-state и current-name rename case. **Final full PG: 127 files / 2156 tests PASS**, 232.30s, `user-ai-r2-official-pg.log`; sequentially after full unit. Прежний localization timeout не воспроизвёлся в этом полном прогоне; timeout и чужой localization code не менялись, прежняя точная причина замедления не объявляется установленной.
- **U2/U4/U5/U6 local connected:** все PASS на application source этого head; U2 — **15/15 groups**, включая реальный native OS hide/return, same-session downgrade, RTL/focus/visual viewport. U4 расширен реальными Editor/discovery/indicator cases; U5 — default production composition/privacy/currentness/admission/replay.
- **U6 corpus:** 66/66, по 22 EN/RU/HE; recall@3 / route / exact accuracy **1.0** для каждой locale, misses 0; 22 cross-language/code cases. `u6-v1`, SHA256 `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`. Local synthetic request median 267.6ms / max 508.6ms; unresolved 0, hidden indexed false, maintenance clear/reindex 1/1. Это controlled orchestration, **не live-model quality/cost/deployed performance**.
- **Types / lint / metadata:** official `pnpm typecheck` PASS; explicit `tsc -b` PASS; lint exit 0 с одним прежним unrelated unused-disable warning в `app/forum/ui.test.tsx:174`; `pnpm db:check` PASS. New EN/RU/HE strings имеют отдельные reviewed fingerprints, старые не регенерировались.
- **Final production build / restored config:** `pnpm build` PASS после всех fixture runs; original production `wrangler.jsonc` восстановлен byte-for-byte, fixture entrypoint в final build не выбран. Implementation worktree clean.
- `git diff --check` PASS. Census 134 paths и current-main merge proof проверены механически. Correction не меняет schema/migrations/manifest/grants, dependency versions, model/cost policy, external bindings/cron/secrets либо native writers.

Воспроизводимые commands: `pnpm typecheck`, `pnpm lint`, `pnpm db:check`, `pnpm test`, `pnpm db:test`, `pnpm build`; targeted PG — `pnpm exec vitest run --config vitest.database.config.ts tests/database/forum-retrieval-index.test.ts tests/database/forum-retrieval-source.test.ts`. Только собственная disposable PostgreSQL 17 / pgvector DB с loopback *_test guards. Browser entrypoints — `tests/browser/user-ai-u{2,4,5,6}/check.py`; U2 production entrypoint/native X11, U4/U5/U6 temporary local synthetic entrypoint. Pinned Node 24.21 / pnpm 12.3.4 / Playwright 1.62; actual Chromium 156.0.8078.79. Branded Chrome path отсутствует, local launch adapter выбирает установленный Chromium без изменения assertions.

### Initial failures и устранённые ограничения диагностики

- Старые assertions ожидали DTO без `hasBestAnswer` и generic no-hit fallback; они изменены только по новому проверяемому контракту. PG intermediate first run: 2 старых strict DTO expectations FAIL / остальные 82 PASS; затем исправленная матрица PASS.
- Первый U4 canary check использовал `textarea[name=body]`; native MarkdownEditor имеет hidden named input и unnamed textarea. Исправлен selector по фактическому native UI; timeouts не увеличены.
- TS6307 / missing Env возникли из-за импорта Worker factory в Node PG project. Общий server helper размещён в уже включённом dependencies module, новый chooser явно включён в Node project. Никакого Env cast/workaround не добавлено.
- Промежуточные U2/U4/U5 обнаружили потерю known empty selection; после исправления U4/U5/U6 прошли. Последний U2 context failure был старым запретом на любой selected-tag hint; реальный public selected key выделен из raw title/body canaries, после чего 15/15 groups PASS.
- Один superseded full-unit attempt намеренно остановлен до проверки нового cap/scope seam; он не объявляется PASS. Утерянный transport wait браузерной команды разрешён проверкой файлов/phase и восстановленного config на том же running environment; результаты не угаданы по живому порту.

GitHub CI/acceptance автор **не запускал и не анализировал**. Локальные diagnostics не присваивают final coordinator runtime PASS. Исторические stage results — [U6 review](U6-REVIEW.md). Raw cookies, credentials, transcripts и provider payload logs в service package не публикуются.

## Повторный assembled source / contract / blast-radius pass

| Область | Проверенный конечный контракт |
| --- | --- |
| Product / intents | D-25–D-32, current function catalog, natural discovery / no-hit / ordinary creation destination / one clarification, contextual native applicability, Editor advisory only, natural grounded current-topic explanation. |
| Actor / disclosure / privacy | POST/same-origin/DTO bounds, active exact persisted session, current permission/Owner/AP-10, unavailable fail-closed, private/no-store aliases/errors, no private catalog/source/role/profile/attachment/credential data in inference. Both pre-egress and final-output native views traced through each await. |
| Browser / memory | Single tab-local panel, guest gate/no allocation, Close/Finish/logout/relogin/account-switch/pagehide/locale/focus, stale result cancellation, credential-route exclusion; selected-only hint reachability/cap/actor/empty-state verified from native forms. No raw transcript/personal persistent memory introduced. |
| Retrieval / metadata | Native lexical independence, bounded source public eligibility/current revisions, title/tag/code priority/RRF/solved/best answer, current structure names/rename, honest reasons/no padding, Help service isolation, final source/resource/personal-state revalidation. |
| Index / native writes | 0079/0080 and generation/model/projection/digest/lease/CAS/backfill/retry/cleanup remain unchanged by correction; canonical writer invalidation/rollback and lexical visibility retained; no model call inside transaction. |
| Provider / account / translation | Exact production constructor census and query/document/generation/translation consumers; request/surface/source fences, fixed text-only models/input bounds, purpose-scoped identities, reserve/concurrency/translation priority, owned attempt/settlement, unknown retention/no retry/no refund, event lifetime. Translation consumer inactive. |
| DTO / locale / UI | Closed new enums/boolean, no unnecessary IDs, literal bounded BDI-safe evidence, common EN/RU/HE/manual fingerprints, dynamic LocaleRegistry and RTL/native controls. Mobile viewport/CDP model is not a physical mobile keyboard/device test. |
| Integration / downgrade | Worker default composition, source/TS include/workflow/test consumers, no schema/grants/cost/dep drift, production config restoration, current main process blobs preserved, ordinary Search/Help/Editor/local navigation survive no provider/index/outage, no paid fallback. |

Этот проход не ограничивался 42-path correction diff или ранее зелёными stage tests. Changed hunks/control flow/canonical consumers проверены в полном contract matrix; test fixtures — по reached boundaries/assertions, generated metadata — структурно. Census ниже фиксирует полный cumulative scope, а не заявление о построчном чтении generated snapshots или выполнении всех GitHub workflows.

## Внешние gates и следующий переход

Информация не проверена: live Cloudflare/Neon account quota/plan/retention/logging, реальные model quality/tokenization/cost, deployed Worker/Queue/Hyperdrive capacity/timing, production pgvector/grants и физические mobile devices. Controlled vectors/answers этого не доказывают. Semantic exact corpus остаётся bounded 1024 rows с lexical fallback; source/provider excerpts также bounded.

External Stage 6 **inactive**: production provider/translation consumer/binding/secret/cron/traffic не активированы. [Operations / disable / future live gates](U6-OPERATIONS.md). Unrelated AUTH-04 не возвращена в implementation ради regression green; [baseline diagnosis](../../research/auth-04-json-cast-baseline.md) сохраняется отдельно. Permanent product/runtime docs / PROJECT_STATE и prepared common logic-log entries — отдельный final docs PR после acceptance.

Author omission review-2 уже записана Мирой в `AGENT_ERRORS.md` и независимо подтверждена автором; соответствующая запись подготовлена также в service copy `AGENT_LOGIC_ERRORS.md`. Routine compiler/selector/assertion iterations не маскируются под новые product findings.

**Следующая — Business-Мира:** повторить весь assembled U1–U6 source/contract/blast-radius review exact **`0b14ca93a592d72f1907a61fe38a9c3df44f32bd`** против then-current main, включая все семь corrected findings и adjacent seams. Только SOURCE-CLEAN допускает final coordinator runtime на том же stable head. После coordinator PASS — independent whole-feature reviewer, не участвовавший в реализации. Лёва как автор U5/U6/F01/R2 не eligible. Merge выполняет владелец после полного цикла.

## Census 134 cumulative paths

`git diff --name-only origin/main...0b14ca93a592d72f1907a61fe38a9c3df44f32bd`:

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
060 app/forum/request-context.ts
061 app/forum/retrieval-contract.ts
062 app/forum/retrieval-navigation.test.tsx
063 app/forum/retrieval-presentation.test.ts
064 app/forum/retrieval-presentation.ts
065 app/forum/retrieval-routes.test.ts
066 app/forum/retrieval-view.tsx
067 app/forum/views.tsx
068 app/localization/catalog.ts
069 app/localization/manual-fingerprints.ts
070 app/localization/manual-values.ts
071 app/routes.ts
072 app/routes/consultant.ts
073 app/routes/locale-boundary.test.ts
074 app/routes/locale-boundary.tsx
075 app/routes/not-found.test.ts
076 app/routes/search-related.ts
077 app/routes/search.tsx
078 app/styles.css
079 db/forum-help-similarity-terms.ts
080 db/forum-output-snapshot.ts
081 db/forum-repository.ts
082 db/forum-retrieval-document.test.ts
083 db/forum-retrieval-document.ts
084 db/forum-retrieval-index.ts
085 db/forum-retrieval-ranking.test.ts
086 db/forum-retrieval-ranking.ts
087 db/forum-retrieval-source.ts
088 db/forum-retrieval.ts
089 db/hyperdrive-consultant-admission.ts
090 db/hyperdrive-forum.ts
091 db/schema.ts
092 db/user-measure-admin-forum.ts
093 db/user-measure-read.ts
094 db/web-runtime-wiring.test.ts
095 db/workers-ai-admission.ts
096 drizzle/0079_forum_retrieval_index.sql
097 drizzle/0080_workers_ai_admission.sql
098 drizzle/meta/0079_snapshot.json
099 drizzle/meta/0080_snapshot.json
100 drizzle/meta/_journal.json
101 tests/browser/sa05/check.py
102 tests/browser/user-ai-u2/check.py
103 tests/browser/user-ai-u2/native_browser.py
104 tests/browser/user-ai-u2/native_isolation.py
105 tests/browser/user-ai-u2/pg.mjs
106 tests/browser/user-ai-u4/check.py
107 tests/browser/user-ai-u4/fixture.ts
108 tests/browser/user-ai-u4/pg.mjs
109 tests/browser/user-ai-u4/worker-entry.ts
110 tests/browser/user-ai-u5/check.py
111 tests/browser/user-ai-u5/mock.ts
112 tests/browser/user-ai-u5/pg.mjs
113 tests/browser/user-ai-u5/policy.ts
114 tests/browser/user-ai-u5/worker-entry.ts
115 tests/browser/user-ai-u6/check.py
116 tests/browser/user-ai-u6/corpus.json
117 tests/browser/user-ai-u6/fixture.ts
118 tests/browser/user-ai-u6/pg.mjs
119 tests/browser/user-ai-u6/worker-entry.ts
120 tests/database/account-state.test.ts
121 tests/database/forum-retrieval-index.test.ts
122 tests/database/forum-retrieval-source.test.ts
123 tests/database/global-setup.ts
124 tests/database/migrations.test.ts
125 tests/database/owner-authorization.test.ts
126 tests/database/sa07-data-monitoring.test.ts
127 tests/database/user-ai-u6-account.test.ts
128 tests/database/workers-ai-admission.test.ts
129 tsconfig.cloudflare.json
130 tsconfig.node.json
131 vitest.database.config.ts
132 workers/app.ts
133 workers/private-failure-response.ts
134 workers/user-ai.ts
```
