# User AI U4 — Coordinator Review

## Checkpoint 4 — exact head 0ab58073: HOLD

Reviewed exact head: `0ab580730ba533fd67085d888e0e262a819fb3cc`.  
Accepted U3 base: `d4be17cf363587c5fe31dffc5db0d648cebcc983`.  
PR: #414, branch `feature/user-ai-u4`.

Итог: **HOLD**.

Business-Мира завершила independent source review всего U4 result **до CI**: все 43 changed files / 17 commits, shared ranking/retrieval/currentness, PostgreSQL snapshot + fixture provider, Search, Help, Consultant, Editor, client fences/decoders, privacy/failure boundaries, localization, TS graphs, connected fixture/workflow и reverse consumers. Проверка не остановлена после первого finding.

## 1. Что source-level принято

1. Shared `ForumRetrievalService` сохраняет canonical lexical Search/Help как отдельный baseline/fallback и не заменяет native выдачу semantic candidates.
2. Semantic query boundary остаётся только `fixture:*`; production Worker не получает external provider binding, Workers AI, paid fallback или U5 generation.
3. Query-provider вызов выполняется вне PostgreSQL transaction.
4. Ready semantic identity + canonical public source сверяются в одном repeatable-read snapshot; stale/hidden/model-mismatched candidates не считаются current evidence.
5. Ranking bounded/deterministic, dedupe по canonical topic id, weak/nonfinite semantic candidates не используются как padding.
6. Public card presentation повторно проверяет reason/evidence against current source и допускает только canonical topic/post links.
7. Consultant cap = 3, ordinary Search остаётся более полной lexical surface.
8. Help сохраняет native body/tag/title lexical semantics; semantic query не получает unsent body/tags.
9. Editor U4 использует typed bounded context и explicit submitted term; raw draft/body/attachments/DOM не входят в retrieval provider input.
10. New U4 fixture/workflow local-only: disposable PG17+pgvector, synthetic vectors, local Worker entrypoint; production config не переключён.
11. Новые EN/RU/HE keys и fingerprints согласованы.
12. Других confirmed source defects после полного 43-file прохода не найдено.

## 2. U4-F01 — OPEN: late retrieval response не подтверждает, что исходная Better Auth session всё ещё существует

Подтверждённый session-freshness defect.

U4 делает initial pre-routing Better Auth resolution и затем после potentially long retrieval повторно проверяет active AccountState / local expiry / session binding. Но Search-related, Help hybrid и Consultant retrieval **не выполняют fresh persisted-session check** после lookup.

Факты:
1. `authSessionContext` содержит snapshot, полученный до React Router.
2. `forumRetrievalAdmissionContext` / `createHyperdriveConsultantAdmission` проверяет active account, но не exact session row.
3. Повторное сравнение binding, построенного из исходного `AuthSession`, не доказывает, что session не была revoked/deleted параллельно.
4. План U4 требует после долгого retrieval/provider boundary повторно проверить session/disclosure/evidence.
5. Cache-disabled web Hyperdrive уже является canonical freshness path для auth/session/permission.

Следствие: exact session может быть удалена/revoked во время lookup при всё ещё active account, а текущий request способен завершить U4 response на старом session snapshot.

### Correction F01

1. Добавить bounded **fresh late-session admission** через cache-disabled web DB path.
2. После retrieval и **до U4 output** доказать существование/актуальность той же exact session и того же actor, что были admitted в начале. Не считать `authSessionContext`, старый binding или локальное `expiresAt` fresh proof.
3. Применить late gate ко всем long U4 authenticated paths: Consultant retrieval, Search-related и Help check-similar/hybrid.
4. Не делать global auth-runtime redesign и не ослаблять pre-routing single-resolution contract без отдельного доказанного основания. Предпочтителен отдельный read-only exact-session freshness capability на `WEB_HYPERDRIVE`.
5. Missing/revoked/changed session должна fail closed до публикации U4 cards/suggestions с текущими private/no-store boundaries.
6. Добавить concurrency regression: lookup paused → exact persisted session revoked/deleted → lookup resumes → U4 result не публикуется. Проверить все три surface-class paths, а не один mock.

## 3. U4-F02 — OPEN: post-lookup permission/disclosure recheck использует request-local cached authorization snapshot

Подтверждённый authorization-freshness defect.

`createHyperdriveAuthorization` намеренно кэширует `forUser(userId).resolve()` на request в `Map`. Поэтому:
1. initial Help `requireForumPermission` и post-lookup `requireForumPermission` читают один cached snapshot;
2. initial Editor disclosure и final `deps.disclosure(actor)` также читают один cached snapshot;
3. test mocks сейчас способны вернуть allow → deny на двух вызовах и поэтому моделируют freshness, которой production `forUser` не имеет.

При permission downgrade во время lookup late guard формально вызывается, но не видит изменение.

### Correction F02

1. Сохранить обычный request-local authorization cache для существующих request semantics.
2. Для **late U4 gate** использовать explicit fresh capability, который действительно читает текущий authorization state через cache-disabled web path. Existing management capability `resolveUser(userId)` выполняет отдельный `run(...)` и не использует `forUser` cache; допустим dedicated equivalent.
3. Help: после lookup заново доказать current `forum.topic.create` прежде чем возвращать hybrid similarity result.
4. Editor: после lookup заново построить current disclosure/permission eligibility прежде чем возвращать title/tag/placement suggestion.
5. Не подменять freshness вторым вызовом того же cached `forUser().has/resolve`.
6. Добавить concurrency regressions against production-like authorization semantics: initial allow → lookup pause → persisted permission/role/override revoke → resume → protected U4 output не публикуется.
7. Перепроверить остальные U4 paths на ту же ошибку «повторный вызов cached capability считается fresh recheck».

## 4. U4-F03 — OPEN: Search-related invalidation permanently disarms hybrid on the current query

Подтверждённый client lifecycle defect в `SearchRelatedResults`.

Current flow:
1. successful attempt records `attempted.current = attemptKey`;
2. `blur`, `pagehide`, hidden visibility или auth-session notification вызывает `invalidate()`;
3. `invalidate()` aborts request / clears result, но также оставляет `attempted.current = current attemptKey`;
4. effect refuses a new request while `attempted.current === attemptKey`;
5. focus/visible recovery не создаёт новый attempt epoch и не требует fresh committed identity observation.

Таким образом обычный window blur/alt-tab убирает hybrid cards и на той же Search URL/query они больше не восстанавливаются до новой navigation/query. Это не краткий fail-closed fence, а permanent per-location disarm.

### Correction F03

1. Сохранить немедленный abort/clear на blur/pagehide/hidden/auth change.
2. Не просто обнулять latch на `focus` и повторно отправлять запрос со старым identity snapshot.
3. На безопасном return/re-arm сначала получить fresh committed auth/session identity observation (через canonical revalidation/fence), дождаться idle state и только затем разрешить новый related attempt.
4. Stale pre-invalidation promise никогда не должен publish после re-arm.
5. Добавить React Router regression: initial related result → blur/invalidate → fresh observation/revalidation → exactly one new attempt → current result; old delayed response rejected.
6. Проверить тот же lifecycle для visibility restore и auth notification, а не только mouse/window focus.

## 5. U4-F04 — OPEN: новый route test не проходит project ESLint

Main CI `46671671746` / #10090 останавливается на Lint.

`app/forum/retrieval-routes.test.ts:58`:

```text
'_scope'  is defined but never used  @typescript-eslint/no-unused-vars
'_query'  is defined but never used  @typescript-eslint/no-unused-vars
'_signal' is defined but never used  @typescript-eslint/no-unused-vars
```

Это новый U4 test file, поэтому blocker относится к U4. Unused `no-eval` warning в unchanged `app/forum/ui.test.tsx` не является U4 correction.

### Correction F04

1. Исправить fixture callback без disable/weakening lint rules и без global config change.
2. Проверить все U4 changed tests against actual project ESLint rules, не только эту строку.
3. Correction head должен пройти normal main checks до Typecheck/Test/Build/metadata/Drizzle parity.

## 6. Coordinator runtime evidence

### Main CI

Run `46671671746` / #10090:
- migration/privilege guards before lint PASS;
- `checks`: **FAIL on Lint U4-F04**;
- Typecheck, full Test, Build, UI preview, migration metadata and Drizzle parity в main checks **не выполнены**, потому что lint остановил job.

### PostgreSQL

Initial database attempt выполнил **125/125 files / 2019/2019 assertions PASS**, но Vitest зарегистрировал один unhandled `topic does not exist` из byte-identical `tests/database/personal-filters-concurrency.test.ts`.

Причинная проверка:
1. failing test blob идентичен accepted U3;
2. `setTopicMute` logic в relevant repository range не изменён U4;
3. same-head database job rerun `142731601625` завершён **SUCCESS**;
4. rerun: **125/125 files, 2019/2019 tests PASS**;
5. U4 `tests/database/forum-retrieval-index.test.ts`: **16/16 PASS**;
6. retrieval-source: **3/3 PASS**;
7. production schema manifest parity: **77 public tables**;
8. runtime privileges, split-authority provisioning и Worker smokes PASS.

Поэтому initial unhandled concurrency error не включается как U4 finding.

### Connected acceptance

Все фактически выполнявшиеся exact-head connected/regression acceptance завершились **SUCCESS**; active runs отсутствуют.

Включая:
- dedicated **User AI U4 retrieval connected acceptance** run `46671682362` / #2 — PASS: actual built Worker + disposable PG17/pgvector + Chromium;
- User AI U2 Consultant regression;
- Forum Structure;
- AUTH-02b / AUTH-05;
- AP-10;
- SA-01 / SA-03;
- SA04-J12/K5/L3/M2/N/S;
- SA05/06/07/08;
- Topic Watch / Bookmarks / Own title / Personal Mute-Block;
- manual PR controls.

U4 browser happy/failure/privacy flow не моделирует concurrent exact-session revocation или permission downgrade, поэтому его PASS не опровергает F01/F02.

## 7. Decision and correction package

U4 checkpoint 4: **HOLD** on exact head `0ab580730ba533fd67085d888e0e262a819fb3cc`.

Correction owner: Ада.

Один aggregate correction cycle:
1. **U4-F01** — fresh exact-session late admission after retrieval on Consultant/Search-related/Help.
2. **U4-F02** — fresh authorization/disclosure late admission; cached `forUser` snapshot не считать recheck.
3. **U4-F03** — Search hybrid must safely re-arm after invalidation using fresh committed identity observation.
4. **U4-F04** — project lint failure in new retrieval route test.

После исправлений:
1. повторно проверить **весь U4 result**, не только четыре patches;
2. re-audit same-class late gates on all Search/Help/Consultant/Editor paths;
3. re-audit all U4 client invalidation/re-arm paths;
4. recheck all changed tests against lint/type graphs;
5. передать один stable exact head #414 только после complete author source self-check;
6. Ада CI/acceptance не запускает и не анализирует.

Business-Мира затем выполняет новый полный exact-head coordinator checkpoint. Требуется normal full main checks + database + dedicated U4 connected acceptance + applicable regressions.

U5 blocked. #414 no merge. No real provider, production resources/secrets or tasks #1/#3.

**Информация не проверена:** actual production `vico_forum_migrator` first-time pgvector extension capability; remains U6 prerequisite.
