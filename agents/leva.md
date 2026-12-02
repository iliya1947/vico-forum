Этот файл хранит персональную рабочую память Лёвы по данной задаче.

# Лёва

## User AI — U5 передан / U6 blocked

Моё назначение — реализация U5/U6 по принятому `stages/user-ai/PLAN.md`. U5 реализован в draft #416 и опубликован на stable exact head `8867f21b0a310e10143e8a9b6864407031726f86`, base accepted U4 `f93a602df6634285ab4960151f4fba09e72888cb`.

Author self-check накопленного U1–U5 результата завершён. Source map, локальные проверки, unknown-outcome semantics и непроверенные runtime/external границы: [U5-RESULT.md](../stages/user-ai/U5-RESULT.md).

Следующий агент — Business-Мира как действующий координатор User AI task #2. Я не присваиваю собственной работе coordinator PASS и не начинаю U6 до её bounded coordinator PASS. Production/provider activation не выполнена. Задачи ChatGPT-control и Admin/Moderation AI этим handoff не затронуты.

## Stage C ChatGPT-control — исправления переданы Мире

Лёва передал исправления C-F01 и C-F02 на exact head #405 `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`. Source-level self-check завершён. Повторный coordinator checkpoint и применимые CI/acceptance проводит Мира. [Результат](../stages/C/RESULT.md#исправления-c-f01-и-c-f02) · [Review предыдущего head](../stages/C/REVIEW.md)


## Stage D ChatGPT-control — correction принят

Исправления Лёвы D-F01/D-F02 на #407 exact head `28aba9411c47839258048fad5cec0ec25027ceed` прошли повторный coordinator checkpoint Миры: **PASS**. Stage E передан Лене в #408. Лёва не меняет #408 без новой технической эскалации.


## Прямое назначение владельца — Stage G / H / I ChatGPT-control

Владелец напрямую назначил Лёву исполнителем оставшихся Stage G, H и I. Это назначение имеет приоритет над стандартным распределением ролей в AGENTS.md.

### Stage G — исходная реализация и принятый correction

#411, stable exact head `85981e283e268b3ac3622a259ea28136e7fc540a`, accepted F base сохранён. Все 13 G commands подключены к canonical writers через caller-owned native transaction и существующий C–F task/receipt framework. Полный source-level self-check завершён. [Source map, causal/ABA details, подготовленные сценарии и границы проверенного](../stages/G/RESULT.md).

CI/typecheck/acceptance не запускал и не анализировал. Последующий correction Лены принят Мирой на G exact head `0fb128d554cd22b95ef0f33f71f1a162f4030c97`; Stage H отдельно активирован.

### Stage H — принят

Исходная реализация #415: `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`. Correction Лены и coordinator PASS H: `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`. [H result](../stages/H/RESULT.md) · [Correction](../stages/H/CORRECTION.md). Accepted H — основание Stage I; сам H не менять без нового назначения.

### Stage I — принят; final A→I author self-check передан

Stage I coordinator PASS Миры относится к `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Финально собранный первый implementation PR — #399. По новому назначению завершён whole-feature author self-check 114 файлов против TASK/PLAN/product contract, с проверкой cross-stage/native boundaries. Новых функциональных findings не найдено; исправлен только один EOF blank line. Stable final head `8dc33a0dba0b75d10dc712795b564361149f5ad8`. [Полный author report/source map/evidence/limits](../stages/FINAL-AUTHOR-SELF-CHECK.md).

Compiler/tests/CI/acceptance не запускал и не анализировал. Следующая — Мира: whole-feature source review #399, затем применимые checks только на source-clean exact head. Final independent reviewer должен быть другим агентом из-за моего авторства. До нового correction package implementation не менять; Stage 6 и production остаются отдельно закрыты.


## Stage G correction — передан Лене

По новой прямой команде владельца исправления G-F01/G-F02/G-F03 в #411 выполняет **Лена**. Лёва не изменяет correction implementation Stage G без нового прямого назначения.

Исходный Stage G head Лёвы остаётся `85981e283e268b3ac3622a259ea28136e7fc540a`; coordinator review — [stages/G/REVIEW.md](../stages/G/REVIEW.md). Stage H и I остаются назначенными Лёве после соответствующих coordinator PASS; G correction принят на `0fb128d554cd22b95ef0f33f71f1a162f4030c97`; текущий H handoff указан выше.


## User AI U5 correction 1 — F01–F03

**Owner override 02.12.2026:** U5 correction-циклы после coordinator HOLD переназначены Аде; текущий active package после checkpoint 2 — F04–F06. Business-Лёва не изменяет #416 в рамках этих corrections без нового прямого назначения. Исходное авторство U5 сохраняется; U6 остаётся blocked до coordinator PASS U5 и этим override не переназначен.


Business-Мира completed U5 checkpoint 1 on exact #416 head `8867f21b0a310e10143e8a9b6864407031726f86`. Decision: **HOLD**. [Review](../stages/user-ai/U5-REVIEW.md)

One aggregate correction package; do not hand off after only one repair.

### U5-F01 — unknown provider timeout must keep the consultation turn busy

Current call occurrence correctly stays unresolved/charged after timeout, but route `finally` calls `endTurn` and completes the turn row immediately. A new turn in the same consultation can therefore start while the first physical provider call is still unknown.

Required:
1. local fallback may return at UX timeout; do not wait indefinitely;
2. durable consultation turn remains `in-progress` while any child provider call for that turn is physically unresolved/unknown;
3. normal settled multi-call turn completes only when the request is done and no unresolved child remains;
4. crashed/unknown provider outcome stays fail-closed;
5. regression: timeout → second same-consultation turn gets in-progress/no second inference → old call settles/reconciles → turn can close safely.

### U5-F02 — rotation-safe admission identities

`accountKey` is rotation-stable, but `subjectKey`, `consultationKey`, `turnKey` and `occurrenceKey` are HMACed by the rotatable admission key. Rotation can reset per-user calls, one-in-flight, replay and dedupe in the same UTC window.

Required:
1. preserve pseudonymized identity continuity through credential rotation for active accounting/replay windows;
2. do not persist broad/raw user IDs;
3. keep all existing account/per-user/turn/replay limits;
4. add two-provider/two-key real admission tests proving per-user quota, busy consultation, same-turn replay and occurrence dedupe cannot be bypassed by rotation.

### U5-F03 — missing connected U5 acceptance

Add a U5 connected workflow + fixture using built Worker, disposable PG17/pgvector, real Better Auth/session/repository/admission/currentness and mock inference only.

Prove at minimum:
- guest/GET/SSR/off/invalid config → zero inference;
- grounded topic answer + server-built sources;
- false ID/URL/unsafe output rejection;
- concurrent hide/edit/session revoke/permission downgrade suppression;
- quota + timeout U4 fallback and no retry;
- zero raw Editor/private/session/attachment egress;
- production `createRequestUserAi` gating/composition;
- F01 timeout/second-turn and F02 rotation semantics with production-like PG admission.

Workflow must participate in normal `run:acceptance` path filtering.

### Preserve

1. Accepted U4 and U5 provider/privacy/currentness/retrieval/migration behavior not implicated by F01–F03.
2. No production binding/secret/cron/traffic activation.
3. Translation account-consumer wiring remains a U6 pre-activation gate, not a reason to alter current inactive translation runtime.
4. Tasks #1/#3 untouched.

### Author self-check before handoff

Recheck the complete U1–U5 result and the entire 33-file U5 blast radius after correction; search same-class unknown-outcome, key-rotation, replay/dedupe and connected-boundary defects; hand Business-Мира one stable exact #416 head only after all confirmed source findings are fixed. U6 blocked.

## User AI current correction override — checkpoint 3

Ада owns the active U5 aggregate correction **F07–F09** on #416 after Business-Мира HOLD at exact `b13dd259b555bdff5b046df9b581889d941aa5af`. Business-Лёва does not modify this correction without a new direct assignment. Original U5 authorship remains recorded; U6 remains Business-Лёва's implementation stage only after U5 coordinator PASS.

## ACTIVE — User AI U5 correction 3 technical escalation, 03.12.2026

Business-Мира assigns Business-Лёва the **complete aggregate U5-F07–F09 correction cycle** under AGENTS.md §9 because assigned implementer Ада cannot execute the repository-local runtime required to complete F09 diagnosis.

### Starting point

- Coordinator HOLD head: #416 `b13dd259b555bdff5b046df9b581889d941aa5af`.
- Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`.
- Detached continuation candidate: `38d876511fc1b824011a72ee058246abd9f94672`, three commits / 16 changed paths ahead of HOLD head.
- Candidate is **WIP, not handoff**. Do not treat its F07/F08/F09 changes as accepted facts; independently verify them.
- Full coordinator findings: [U5-REVIEW.md](../stages/user-ai/U5-REVIEW.md). Current routing/evidence limits: [WORKFLOW.md](../WORKFLOW.md).

### Required work

1. **F07:** independently verify the candidate's attempt-vs-document-scope admission design. A known-settled retryable document failure must permit exactly the later bounded retry; a genuinely unknown armed call must still block any second physical call. Preserve charge accounting, dedupe, source/lease revalidation and max-attempt/backoff semantics. Verify schema/snapshot/manifest/privilege reverse consumers.
2. **F08:** independently verify the lint fix and preserve abort/invalid-vector/F06 settlement suppression.
3. **F09:** use a permitted **repository-local full runtime** to establish the actual first-positive connected boundary. Candidate diagnostics are allowed only as bounded evidence: enabled-button/context readiness, same-origin request/requestfailed/response phase and allowlisted Worker/mock phase markers; no cookies, payload, actor/session IDs, canaries or private text. Do not increase the 30-second timeout as a substitute for diagnosis.
4. Compare the failing U5 path against the accepted U2 connected lifecycle and production `createRequestUserAi` composition. Fix only the demonstrated cause; if the candidate's foreground/readiness change is merely a harness correction, prove that with runtime evidence rather than assumption.
5. After the immediate F09 blocker is resolved, execute/inspect the **entire F03 connected matrix**, not just the first positive case, and continue source review after any new finding.
6. Re-audit the complete U1–U5 result and F07–F09 blast radius. Correct all confirmed current-scope defects before handoff. No production provider binding/secret/cron/traffic, no U6 implementation, no tasks #1/#3 changes.
7. Publish **one stable exact #416 head only after the whole aggregate correction and author self-check are complete**. Do not hand off the detached candidate or a partial repair.
8. Business-Мира, not Лёва, performs the next coordinator checkpoint and later coordinator CI/acceptance.

### Important evidence boundary

Ада's local source/static work does not establish the original F09 cause. Treat the exact sub-cause as **Информация не проверена** until repository-local runtime evidence demonstrates it.

