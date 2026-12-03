# User AI — final author self-check / FINAL-F01 correction

03.12.2026 · Business-Лёва · author verification, не independent review.

## Проверяемый объект и статус

- Единственный implementation merge target — [#403](https://github.com/iliya1947/vico-forum/pull/403), `feature/user-ai-u1`, draft.
- **Corrected exact head: `0d98e90ca1077063ad72c5168ad3517c6ecaefcc`**; 100 commits / **133 cumulative changed paths**. Aggregate correction от reviewed `25a16b2d409ace0ccdc93419a62d196a199dc6eb`: один commit, 20 paths, 638 additions / 105 deletions.
- Проверенный current main — `a678051c0403d1734a2aab649b3458c987b4cf22`; merge base / planning baseline `99b40480cb4d777298aafb1ffae7f28cf0c6085d`. Main-only application drift отсутствует: изменены только AGENTS.md/AGENT_LOGIC_ERRORS.md. Synthetic merge сохраняет их текущие версии; tree `ee690157153b037a93cd7837395265d2b4eaa0f2`.
- [Coordinator HOLD на предыдущем head](FINAL-COORDINATOR-REVIEW.md) независимо подтверждён. **FINAL-F01 addressed автором** одним пакетом; coordinator closure/PASS и final runtime pending. Полный assembled U1–U6 source/contract/blast-radius проход повторён, других открытых функциональных findings текущей задачи не подтверждено.
- #406/#410/#414/#416/#419 closed/superseded; не отдельные merge targets. U6 coordinator PASS относится к predecessor `48b039d6`, не к этому исправленному head. H01 EOF cleanup уже содержится в baseline `25a16b2`.

Основания: [назначение](FINAL-AUTHOR-SELF-CHECK.md), [технический план](PLAN.md), [D-25–D-32 / product concept](../../research/user-ai-product-concept.md), текущие main/AGENTS и весь [FINAL-F01 package](FINAL-COORDINATOR-REVIEW.md). Stage checkpoints не заменяли cumulative review.

## FINAL-F01: причина, полный scope и исправление

Предыдущий author self-check пропустил обратные race interleavings: source/applicability были доказаны, после чего ещё выполнялись реальные DB gates. Это было ошибочно отнесено к неизбежному последнему интервалу. Ошибка зафиксирована в AGENT_ERRORS.md и служебной копии AGENT_LOGIC_ERRORS.md; подготовленную общую запись переносить в final documentation PR с сохранением актуального main log.

1. **HTTP output:** Search/Help/Consultant могли вернуть уже materialized title/excerpt/summary/action после hide/edit/restriction во время позднего session/authority read. Теперь после прежних gates выполняется свежая общая native validation operation.
2. **Provider-free catalog:** собственный поиск однотипных дефектов подтвердил старые privileged links после отзыва session/permission во время первоначального permission-resolver read. Все обычные ответы Consultant теперь заканчиваются той же общей финальной проверкой, включая local navigation без provider.
3. **Physical inference egress:** дополнительно независимо подтверждено: `WorkersAiProvider.call` выполнял source proof, затем ещё один blocking actor read. Hide/edit в этом read позволял отправить старый текст модели. Теперь все actor/admission waits предшествуют последнему canonical source/job proof; после него остаются только synchronous health/closed/abort checks и dispatch registration. Grounded input proof использует общий snapshot. Синхронный bookkeeping-health fence сохранён также после ожидающего source proof и в physical dispatch microtask.

`db/forum-output-snapshot.ts` создаёт новый **REPEATABLE READ / READ ONLY** PostgreSQL snapshot после предыдущих gates конкретной операции: до physical egress для input proof либо после inference/request-side close перед HTTP output. В одном view проверяются native AccountState, точные persisted session id/user/token/expiry, native RBAC + administrative measures, обычные user restrictions и canonical public resources. Используются исходные predicates/repositories; второй permission engine не создан. Native readers работают через savepoints того же transaction. Inference, external I/O и admission writes внутри snapshot отсутствуют.

- Search перепроверяет exact selected public source projection/live metadata и отбрасывает изменённые/скрытые cards.
- Help hybrid заново получает native lexical result и проверяет semantic source в том же final view после session/permission/restriction gates. Обычный no-provider/no-JS Help contract сохранён.
- Consultant перепроверяет disclosure, Editor applicability, discovery/editor evidence и grounded source. Contextual topic/post/section/category navigation пересчитывается по native readers/restrictions этого view с отключёнными retrieval/provider; исходный и новый result сравниваются. Повторного inference нет.
- Общие native predicates вынесены в shared helpers без изменения их SQL/Owner/issuer-floor semantics. Constructor ForumRepository принимает необходимый read/transaction interface; schema и writers не переписаны.

**Оставшаяся неизбежная граница:** authoritative point — свежий MVCC snapshot. Canonical writer может commit после этой точки; read-only snapshot, commit/serialization/network не обещают блокировки писателей или невозможной атомарности network write. Все финальные proofs относятся к одному view; после него нет нового unrelated authoritative DB gate. Отдельный реальный PG test подтверждает согласованный old view при concurrent mutation и полностью новый view при следующей операции, включая native nested reader.

## Доказательства до/после

- Первая матрица 18 PG cases: 6 positive PASS, 12 negative FAIL. Две cleanup-FK ошибки в первых negatives устранены в test fixture; restriction negatives после этого отдельно воспроизвели именно stale action.
- Pre-egress positive PASS, hide/edit **2 FAIL**: физический binding вызывался один раз, хотя source уже изменён/скрыт. После correction — 0 dispatch в обоих negatives, positive по-прежнему 1.
- Provider-free catalog positive PASS, session/permission withdrawal **2 FAIL**; после общего final boundary — правильный 401 либо public fallback, без private link.
- Final real-PG file: **77/77 PASS** (42 new / 35 existing). Новые cases охватывают Search/Help/discovery/summary, Editor, report topic/post/restriction, placement rename/restriction, selected-answer candidate state, provider-delayed native Help results, late session/permission changes, local catalog, coherent snapshot и pre-egress. У cases есть positive controls; повторный inference запрещён counters.
- При перестановке pre-egress checks отдельный concurrency test обнаружил потерю local settlement-health fence во время ожидающего source proof. Сохранены synchronous health checks после proof/в dispatch microtask; test стал PASS. Его deadline harness затем сделан детерминированным через fake clock + explicit proof-start gate, без reliance на скорость crypto/runner.
- В промежуточной expanded матрице два assertions неверно считали сохранённый пользовательский draft stale result: assertions сужены к опубликованным results/related; native draft не очищался. Оба controls PASS. Product code ради этого не менялся.

## Повторный whole-feature source / blast-radius pass

| Область | Проверенный контракт и обратные потребители |
| --- | --- |
| Product / navigation / disclosure | Navigator/discovery/placement, guest-visible gate, up to three relevant topics, current effective User/Moderator/Administrator anchors, exact trusted Owner, role-name-independent catalog, continuation canonical checks, natural grounded summary. |
| Request / privacy | Closed bounded POST/same-origin/session/AccountState, header correlation не credentials, private/no-store/aliases/errors; no hidden/private/profile/credential/attachment/role-data inference input. Final session/authority/source epoch согласован для local и provider paths. |
| Panel / lifecycle / locale | One tab-local panel; Close/Finish/logout/session break/account switch/pagehide/route/focus fences, one pending turn and late-response rejection; credential-route isolation, five context entries, explicit Editor input only; EN/RU/HE, RTL, native modal/keyboard/focus/visual viewport. Физическая OS keyboard не заявлена проверенной. |
| Retrieval / source / rank | Shared Search/Help/Consultant hybrid orchestration; native lexical independence; owner-matched current revisions, public question/best answer/replies/tags; exact code-token priority/RRF/solved tie, honest reasons/no padding; final projection/current membership/location/solved/selected-answer proof. |
| Index lifecycle | SQL invalidation/writer rollback, generations/lease/model/projection/source digests, source locale/current revisions/tags/hide/restore/best answer, bounded backfill/retry/defer/cleanup, no provider in transaction, CAS and late-completion fences. |
| Provider / account / translation | Query/document/generation/translation identities and all physical dispatch callers; fixed models/payload bounds, account/subject/consultation/turn/query/document/stable-task/exact-attempt scope; quotas/reserve/concurrency, owned reserve/dispatch/settlement, unknown retention/no retry/no refund, metadata reconciliation and event lifetime. Translation factory inactive/shared ledger. |
| Native helper / runtime blast radius | Native Owner immunity/admin issuer floor/ordinary restrictions/session credential predicate preserved; transaction context never falls back to request caches; read-only native readers and final Worker wiring; runtime grants already cover reused reads. Current Auth/Owner/measure/monitoring/native writers and reverse test consumers checked. |
| Schema / metadata / build | 0079/0080, schema/journal/snapshots/manifest/grants unchanged by correction; generated objects reviewed structurally; fixture/workflow/TS includes and production consumer inventory checked. Local entrypoint substitutes only disposable inference; original production config restored. |
| Downgrade / isolation / main | Local catalog/native Search/Help/Editor available without inference; empty/removed index/provider failures retain lexical fallback, no paid fallback. No Task #1/#3 implementation or Stage-6 activation. Current main process/log changes preserved by synthetic merge. |

## Локальные проверки

- **Final full unit:** 263 files / **3528 tests PASS**; 265.43s, `user-ai-final-f01-full-unit-final.log`, source bytes equal this head.
- **Final targeted:** 10 files / 176 tests PASS; PG file 77/77 PASS; all added positive/negative interleavings reached; provider/no-retry/unknown/translation regressions retained.
- **Types:** official `pnpm typecheck` PASS; explicit final `tsc -b` exit 0. Initial raw tsc preflight lacked generated Wrangler Env; correct project command generated it. No code workaround for missing generated types.
- **Lint:** exit 0, one existing unrelated unused-disable warning in `app/forum/ui.test.tsx`; not changed.
- **Broad PG intermediate run:** 126/127 files, 2136/2140 tests PASS. One localization file had primary 30s timeout, followed by pending-trigger TRUNCATE and stale-count failures. That run overlapped the full unit suite and preceded the final provider-free catalog extension. The same unchanged localization file then passed **17/17 on baseline 48b** (54.98s) and **17/17 on corrected code** (49.11s) in isolation. Test/catalog/publisher files unchanged. Точная причина замедления не установлена; initial timeout/cascade и isolated non-reproduction подтверждены. Не заявляется один полностью зелёный final global DB run. Timeout и чужой localization code не менялись; final coordinator runtime принадлежит Мире.
- **Connected U2/U4/U5/U6:** все PASS на source этого exact head с pinned Node 24.21 / pnpm 12.3.4 / Playwright 1.62 и actual Chromium 156.0.8078.79. U2: все 15 groups, включая actual native OS hide/return, same-session permission downgrade, RTL modal/keyboard/focus/visual viewport. U4: retrieval surfaces PASS; U5: production composition/privacy/currentness/admission/replay PASS. U6: **66/66 cases**, по 22 EN/RU/HE, в каждой locale recall@3 / canonical route accuracy / exact accuracy **1.0**, misses 0; 22 cross-language/code cases. Corpus `u6-v1`, SHA256 `b8749cb8188260c8d1123bfae798bf3cf1d71277d3bbbd7e3f9628dd1901e7aa`. Synthetic inference only. Local request median 281ms / max 428ms — не deployed performance claim; unresolved 0, hidden indexed false, maintenance clear/reindex 1/1.
- **Browser harness diagnosis:** первые U4/U5/U6 не достигли scenarios из-за отсутствующего branded Chrome path. Локальный launch adapter выбрал установленный `/usr/bin/chromium`; repository tests/assertions не менялись. Следующий setup attempt обнаружил оставшийся U2 Worker: `pnpm` wrapper был остановлен, дочерний Vite продолжал занимать 4242, поэтому новый preview не стартовал и fixture proof отсутствовал в своей DB. Подтверждены `Port 4242 is already in use` и process chain/path; завершены только собственные PIDs. Harness исправлен на отдельную process group + whole-group cleanup, проверку свободного порта и readiness собственного нового процесса/log. После reset собственных disposable DB U4/U5/U6 прошли полностью. Эти failed attempts не выдаются за application regressions либо PASS.
- **Final production build after fixture restoration:** `pnpm build` PASS, exit 0; original `wrangler.jsonc` restored byte-for-byte; no fixture entrypoint in final production build. Implementation worktree clean after removal of generated Python bytecode.
- `git diff --check` PASS. Current-main merge proof PASS: `merge-tree --write-tree origin/main HEAD` → `ee690157153b037a93cd7837395265d2b4eaa0f2`; merge отличается от implementation только AGENTS.md/AGENT_LOGIC_ERRORS.md, оба blobs равны current main. Полный census 133 paths совпадает с git; correction ровно 20 paths. Schema, migrations, metadata/manifest/grants, locale catalogs, production config/dependencies не менялись correction.

Повторяемые project commands: `pnpm test`; `pnpm exec vitest run --config vitest.database.config.ts tests/database/forum-retrieval-index.test.ts` (только собственная disposable PostgreSQL 17 / pgvector DB с test guards); `pnpm typecheck`; `pnpm lint`; `pnpm build`. Connected entrypoints: `tests/browser/user-ai-u2/check.py --output …` (реальный native X11/browser return), `user-ai-u4/check.py`, `user-ai-u5/check.py`, `user-ai-u6/check.py --output …` в `tests/browser/`, с matching disposable DB и временным local test worker entrypoint для U4/U5/U6. U2 использует production entrypoint. Локальные env/reset/harness scripts не включены в implementation; assertions и проверяемые source bytes не подменяются.

GitHub CI/acceptance автор не запускал и не анализировал. Предыдущие stage checks — [U6 review](U6-REVIEW.md); они не объявляются PASS нового head. Артефакты выше — repository-local diagnostics/regression evidence; raw cookie/header/provider payload logs не опубликованы.

## Непроверенные внешние границы и handoff

Информация не проверена: live availability/model quality/tokenization/cost, реальные Cloudflare/Neon quotas/account-wide cutoff/stateless retention, production pgvector/grants/Hyperdrive, deployed timing/capacity и физические mobile devices. Controlled corpus/response доказывают orchestration, не live-model quality. Exact semantic lookup остаётся bounded 1024 derived rows с lexical fallback при превышении; source/provider excerpts также bounded.

External Stage 6 **inactive**: production provider/translation consumer/binding/secret/cron/traffic не активированы. [Operations / disable / future live gates](U6-OPERATIONS.md). Unrelated AUTH-04 остаётся [отдельной diagnosis](../../research/auth-04-json-cast-baseline.md); она не возвращена в #403. Постоянные product/runtime docs/PROJECT_STATE и prepared common logic-log entries — отдельный final docs PR после acceptance.

**Следующая — Business-Мира:** повторить весь assembled U1–U6 source/contract/blast-radius review exact `0d98e90ca1077063ad72c5168ad3517c6ecaefcc` против current main, включая все FINAL-F01 variants. Только SOURCE-CLEAN допускает final coordinator runtime. Затем independent whole-feature reviewer, не участвовавший в реализации; Лёва как автор U5/U6/F01 не eligible. Merge выполняет владелец после полного цикла. Task #1/#3 идут по своим маршрутам.

## Census 133 cumulative paths

Полный набор `git diff --name-only origin/main...0d98e90ca1077063ad72c5168ad3517c6ecaefcc`; control-flow/changed hunks и canonical consumers проверены, tests/fixtures — по boundaries/scenarios/assertions, generated JSON — структурно. Это не утверждение о построчном аудите snapshots или новом выполнении всех CI workflows.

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
079 db/forum-output-snapshot.ts
080 db/forum-repository.ts
081 db/forum-retrieval-document.test.ts
082 db/forum-retrieval-document.ts
083 db/forum-retrieval-index.ts
084 db/forum-retrieval-ranking.test.ts
085 db/forum-retrieval-ranking.ts
086 db/forum-retrieval-source.ts
087 db/forum-retrieval.ts
088 db/hyperdrive-consultant-admission.ts
089 db/hyperdrive-forum.ts
090 db/schema.ts
091 db/user-measure-admin-forum.ts
092 db/user-measure-read.ts
093 db/web-runtime-wiring.test.ts
094 db/workers-ai-admission.ts
095 drizzle/0079_forum_retrieval_index.sql
096 drizzle/0080_workers_ai_admission.sql
097 drizzle/meta/0079_snapshot.json
098 drizzle/meta/0080_snapshot.json
099 drizzle/meta/_journal.json
100 tests/browser/sa05/check.py
101 tests/browser/user-ai-u2/check.py
102 tests/browser/user-ai-u2/native_browser.py
103 tests/browser/user-ai-u2/native_isolation.py
104 tests/browser/user-ai-u2/pg.mjs
105 tests/browser/user-ai-u4/check.py
106 tests/browser/user-ai-u4/fixture.ts
107 tests/browser/user-ai-u4/pg.mjs
108 tests/browser/user-ai-u4/worker-entry.ts
109 tests/browser/user-ai-u5/check.py
110 tests/browser/user-ai-u5/mock.ts
111 tests/browser/user-ai-u5/pg.mjs
112 tests/browser/user-ai-u5/policy.ts
113 tests/browser/user-ai-u5/worker-entry.ts
114 tests/browser/user-ai-u6/check.py
115 tests/browser/user-ai-u6/corpus.json
116 tests/browser/user-ai-u6/fixture.ts
117 tests/browser/user-ai-u6/pg.mjs
118 tests/browser/user-ai-u6/worker-entry.ts
119 tests/database/account-state.test.ts
120 tests/database/forum-retrieval-index.test.ts
121 tests/database/forum-retrieval-source.test.ts
122 tests/database/global-setup.ts
123 tests/database/migrations.test.ts
124 tests/database/owner-authorization.test.ts
125 tests/database/sa07-data-monitoring.test.ts
126 tests/database/user-ai-u6-account.test.ts
127 tests/database/workers-ai-admission.test.ts
128 tsconfig.cloudflare.json
129 tsconfig.node.json
130 vitest.database.config.ts
131 workers/app.ts
132 workers/private-failure-response.ts
133 workers/user-ai.ts
```
