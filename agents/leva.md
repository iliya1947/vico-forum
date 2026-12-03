Этот файл хранит персональную рабочую память Лёвы по данной задаче.

# Лёва

## User AI — U5 correction 3 передан / U6 blocked

Техническая эскалация всего F07–F09 завершена. Код #416 опубликован; подробный отчёт и передача Мире опубликованы с разрешения владельца от 03.12.2026. Stable exact head draft #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`, accepted U4 base `f93a602df6634285ab4960151f4fba09e72888cb`. Исходный U5 head и предыдущие corrections — история в [U5-RESULT.md](../stages/user-ai/U5-RESULT.md).

Whole U1–U5 author self-check и полный local connected F03 завершены; runtime причины F09 установлены. Full PG **126 files / 2094 tests PASS**; application suite **3521 tests** с одним initial failure и последующим **15/15 PASS** всего failed file. Source map, точные версии, schema/privilege/build checks и все evidence limits: [correction 3](../stages/user-ai/U5-RESULT.md#correction-3).

Следующая — **Business-Мира**, действующий координатор User AI: новый full exact-head source checkpoint, затем применимые coordinator checks. Я не присваиваю собственной работе coordinator PASS. U6 blocked; production/provider activation и задачи #1/#3 не изменены.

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

**Owner override 02.12.2026:** U5 correction-циклы после coordinator HOLD были переназначены Аде. Этот прежний routing superseded для checkpoint-3 package технической эскалацией Business-Миры от 03.12.2026, зафиксированной ниже. Исходное авторство U5 сохраняется; U6 остаётся blocked до coordinator PASS U5.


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

## User AI correction 3 — эскалация завершена 03.12.2026

Мира передала Лёве весь F07–F09 после установленного runtime blocker Ады. Стартовый detached candidate `38d876511fc1b824011a72ee058246abd9f94672` независимо проверен и дополнен исправлением event pumping. Итоговый handoff `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628` включает весь пакет; partial handoff не выполнялся.

F07: same-attempt dedupe, new bounded claim after known settlement, unknown scope exclusion, accounting/backoff/max attempts и schema reverse consumers проверены real PG. F08: project lint/typecheck PASS, settlement suppression сохранён. F09: исходный UI POST отменялся при начальной loader/header reconciliation; readiness соответствует accepted U2. Следующий блокер был в Python sleep, задерживавшем Playwright routing. Оба контролируемо воспроизведены; весь F03 повторно PASS без ослабления production guards или увеличения timeout.

Уточнённые причины, все локальные проверки (включая initial failures/reruns) и внешние непроверенные границы — в [результате](../stages/user-ai/U5-RESULT.md#correction-3). Прежний coordinator HOLD из [review](../stages/user-ai/U5-REVIEW.md) может пересмотреть только новый checkpoint Миры, не авторская самопроверка. Дальнейшее implementation без нового correction package/U5 PASS не продолжать.

## ACTIVE — User AI U6 implementation after U5 PASS

Business-Мира accepted U5 on exact #416 head `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; F01–F09 CLOSED. [Final U5 review](../stages/user-ai/U5-REVIEW.md)

Existing direct owner assignment now activates **U6 implementation by Business-Лёва**.

U6 implementation PR: **#419**, branch `feature/user-ai-u6`, base `feature/user-ai-u5`. Empty setup head `ca3b7495d2cfe120333039efc476630ecc7da444` is tree-identical to accepted U5 and has 0 changed files. Start implementation from this branch; preserve stacked base.

### Exact lower stage

- accepted U5 head: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`;
- U5 PR #416 remains intermediate stacked draft/no merge;
- U6 must be stacked directly on accepted U5.

### U6 scope from accepted PLAN

U6 is the whole-feature closeout for U2–U5, not production rollout.

1. Run/reconcile the complete privacy, quality, locale and browser acceptance on one stable U1–U6 head.
2. Prepare the versioned RU/HE/EN quality corpus required by PLAN §8, including at least 60 distributed queries and at least 15 cross-language/mixed/code-identifier cases; compute the repository/local quality gates and classify systematic misses without fabricating live-model evidence.
3. Close repository/local budget/fallback evidence: translation-first shared admission, per-user/account/concurrency limits, bounded token/cost assumptions, zero paid fallback and lexical/local behavior when provider/index/generation are disabled or unavailable.
4. Prove every currently active or potentially activated translation/AI account consumer uses the shared account-level admission before any external call. External translation remains inactive; do not activate it merely for this proof.
5. Close index lifecycle/cleanup/backfill/rollback evidence and the instant downgrade path to lexical/local navigation. No cron/provider binding/production traffic activation without separate owner permission.
6. Prepare the U6 documentation/disable plan required by PLAN §6–§9, but permanent project documentation remains a separate final docs PR according to AGENTS.md; do not mix unrelated docs changes into implementation.
7. Recheck the existing external/Stage-6 prerequisites (including production pgvector/migrator capability and live Cloudflare/Neon/provider economics) only to identify what remains externally unverified. Do **not** perform external rollout or spend-triggering/live-provider actions without the explicit owner gate.
8. Tasks #1 ChatGPT-control and #3 Admin/Moderation AI stay untouched.

### Author process

- Perform a complete U1–U6 source/blast-radius self-check after implementation; continue after every finding and correct all confirmed defects before handoff.
- Run applicable author-local repository checks when available, but do not self-assign coordinator PASS.
- Hand Business-Мира one stable exact U6 head only after the whole U6 package is complete.
- Business-Мира performs the U6 coordinator checkpoint. After coordinator whole-feature acceptance, a **different independent reviewer** must review the final User AI head because Business-Лёва authored U5/U6.

