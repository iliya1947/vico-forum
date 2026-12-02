Этот файл хранит coordinator review и runtime checkpoint Stage H.

# Stage H — coordinator review

Implementation PR: **#415**. Exact head: `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
Accepted Stage G base: `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.

## Exhaustive source/contract review

Мира выполнила whole-Stage source review до CI на всех **19 changed files** и затронутых canonical Complaints paths.

Проверено:

- пять H writes: priority override, private note, initial Decision, exact Appeal resolution, global priority weights;
- closed inspection/write schemas, Unicode/text normalization и PostgreSQL integer bounds;
- immutable preparation, public/private projection split, Case/settings versions и exact pending Appeal;
- dependency graph: Case-local writes, settings write/read dependency для Automatic, compound/bulk ordering;
- caller-owned transaction, native actor/Case/settings locks, late grant/task/baseline admission и user-measure admission;
- canonical ComplaintsService/DrizzleComplaintsRepository effects, immutable events, replay fingerprints и settings semantics;
- Decision/Appeal notification fanout: affected author ∪ actual reporters с native dedupe, transactional rollback и one-time replay;
- causal receipts: note→decision→resolved note, weights→Automatic, Appeal without invented Case-version bump;
- stale/ABA, extra-report invalidation, exact Appeal outcome, rollback, lost COMMIT ACK/reconciliation;
- protected complaint evidence route/membership and absence of storage-key leakage;
- real application routing in browser fixture, not fake service success;
- reverse consumers in Stage E/G contracts and shared write/output/status publication paths.

Отдельно проверены и сняты как не-дефекты кандидаты вокруг public Appeal projection, Automatic priority formula, recipient count, notification failure, version limits и same-reviewer policy: реализация соответствует принятому `PLAN.md` и canonical `docs/moderation/COMPLAINTS.md`.

**SOURCE REVIEW PASS** на exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.

Дополнительных подтверждённых current-Stage-H source blocker'ов после полного доступного прохода нет. Это ещё не runtime PASS; coordinator CI/acceptance разрешены только на этом неизменном exact head.


## Coordinator runtime checkpoint — `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`

После SOURCE REVIEW PASS Мира запустила coordinator-only CI/acceptance на неизменном exact head и дождалась завершения **всех** реально запущенных runs до формирования correction handoff.

### Успешные проверки

- SA04-N Complaints `46751452329` — **SUCCESS**.
- AUTH-05 `46751452189` — **SUCCESS**.
- AUTH-02b `46751452585` — **SUCCESS**.
- Topic Watch `46751452296` — **SUCCESS**.
- Topic Bookmarks `46751452448` — **SUCCESS**.
- Personal Mute/Block `46751452174` — **SUCCESS**.
- Own topic title `46751452097` — **SUCCESS**.
- Manual PR controls `46751451313` и `46751452140` — **SUCCESS**.

### H-F01 — Stage-H evidence fixtures нарушают актуальную attachment schema

Первый runtime failure проявился в Forum-control acceptance `46751452092`: browser seed вставляет `forum_attachments` без обязательного `created_at`.

После failure выполнен дополнительный статический проход **за blocker'ом**, а не handoff по первой ошибке. Он подтвердил, что тот же schema-drift повторён шире:

- `tests/browser/forum-control/seed.ts`:
  - `forum_attachments.created_at` не передаётся;
  - следующая строка `forum_post_attachments` также не передаёт обязательный `created_at` и стала бы следующим deterministic failure после исправления первой вставки.
- `tests/database/forum-control-stage-h.test.ts`, evidence scenario:
  - `forum_attachments.created_at` не передаётся;
  - `forum_post_attachments.created_at` также не передаётся.

Canonical Complaints/attachment fixtures в проекте передают оба timestamps явно. Это один root finding — устаревший raw evidence fixture относительно актуальной schema — а не четыре независимых production defects.

**Correction criterion:** исправить **все четыре raw evidence inserts** в browser + Stage-H DB fixture по актуальной attachment schema. После этого browser acceptance должен реально пройти Stage-H complaint/evidence/notification tail, а DB evidence test — выполнить membership/privacy assertions. Не ослаблять schema или production attachment requirements.


### H-F02 — Stage-H DB test fixture не использует каноническую authorization capability

Main CI `46751451651` завершился **FAILURE**.

`checks`:
- Typecheck падает на `tests/database/forum-control-stage-h.test.ts`:
  - переданный `AuthorizationService` не совместим с требуемой `AuthorizationCapability`;
  - сохранённый transport `row.id: string` передаётся туда, где требуется существующий UUID-тип.

`database`:
- 126 прежних test files / 2102 tests прошли;
- новый `forum-control-stage-h.test.ts` не выполнил ни одного из 10 сценариев: **10 skipped** из-за setup failure;
- корневая runtime ошибка: `TypeError: this.authorization.forUser is not a function` при создании Complaint fixture.

Это один test-fixture finding: тест собран с неправильной authorization зависимостью и одновременно не проходит TypeScript contract.

**Correction criterion:** Stage-H database fixture должен использовать штатную Complaint authorization capability и существующие transport UUID contracts без ослабления типов; все 10 Stage-H DB scenarios должны реально выполняться. Сохранить заявленные проверки five-write parity, causal/bulk, stale/ABA, rollback/fanout, late grant/expiry, evidence privacy, replay и lost-COMMIT reconciliation.

### Coordinator status after blocked-runtime follow-through

**STAGE H — HOLD. H-F01 и H-F02 — известные blockers, НЕ окончательный список дефектов Stage H.**

Формулировка прежнего checkpoint «полный runtime pass завершён» была неверной. Завершились все запущенные workflows, но два ключевых Stage-H runtime-scope не были достигнуты:

1. Forum-control browser acceptance остановился в seed до Worker и до обоих Stage-H browser markers. Поэтому весь real browser complaint/evidence/notification/replay/stale tail остаётся **runtime-unverified** до H-F01 correction.
2. Новый `forum-control-stage-h.test.ts` остановился в setup: 10/10 H tests skipped. Поэтому five-write parity, causal/bulk, stale/ABA, rollback/fanout, late grant/expiry, evidence privacy, transport/replay и lost-COMMIT scenarios остаются **runtime-unverified** до H-F02 correction.

После обнаружения blockers Мира выполнила весь доступный статический разбор недостигнутых H-сценариев и raw fixture paths. Дополнительного отдельного current-Stage-H production blocker по этому статическому follow-through не подтверждено; H-F01 расширен на все обнаруженные attachment timestamp inserts.

Лёва исправляет H-F01–H-F02 одним blocker-unblocking package и передаёт один stable exact head. Этот package **не считается доказанно окончательным defect package Stage H**: после correction Мира обязана заново провести source/blast-radius review и затем, только при source-clean результате, запустить runtime и фактически выполнить ранее недостигнутые H DB/browser сценарии. Если там проявятся H-F03+ — сначала завершается весь новый доступный pass, затем формируется следующий единый correction package. Stage I остаётся blocked.


## Coordinator correction review — `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`

Лена закрыла H-F01/H-F02 и во время self-check дополнительно устранила evidence-fixture Owner-binding blocker. Coordinator повторно проверил correction diff, оба fixture-файла, все 10 ранее недостигнутых H DB scenarios, весь Stage-H browser tail и blast radius unchanged H production sources **до CI**.

### Закрытые source findings

- **H-F01 source-closed:** обязательный `created_at` теперь присутствует во всех четырёх raw evidence inserts: `forum_attachments` и `forum_post_attachments` в browser seed и H DB evidence fixture. Schema/production requirements не ослаблены.
- **H-F02 source-closed:** H DB fixture использует штатный `createAuthorizationCapability(PostgresAuthorizationRepository(...))`; transport replay использует один явный UUID без cast/relaxed type.
- **Evidence Owner binding source-closed:** native `DrizzleForumRepository` H DB fixture получает exact Owner binding в штатном пятом constructor argument; visibility assertion проверяет реальный `hidden=true / visibilityVersion=1 / changed=true`.

### H-F03 — browser Appeal actor не соответствует canonical participant policy

В `tests/browser/forum-control/seed.ts` Case `stage-h-web` создаётся на post автора `fixture-nonowner`, но Complaint для этого Case подаёт только exact Owner. Следовательно:

- affected author = `fixture-nonowner`;
- actual reporter = Owner;
- после web Decision `not-confirmed` canonical Appeal policy делает eligible side **reporter**;
- browser `check.py` затем отправляет Appeal через `other`, который аутентифицирован как `fixture-nonowner`, и ожидает HTTP 200.

По canonical `docs/moderation/COMPLAINTS.md` и `DrizzleComplaintsRepository.appeal()` этот actor не является reporter-side participant для такого outcome, поэтому запрос должен быть запрещрещён. Это deterministic fixture/acceptance defect, который проявится сразу после H-F01/H-F02 correction, если запустить acceptance.

**Correction criterion:** browser Stage-H web-parity fixture должен согласовать seeded Case participation, Decision outcome и actor Appeal с canonical effective-outcome policy. Не ослаблять participant admission и не давать лишнее право пользователю. После correction реальный web Appeal route должен проверять именно законного participant и H flow должен сохранять intended author/reporter coverage.

### Coordinator result

**HOLD — H-F03 OPEN. CI/acceptance не запускались на `e959a7a1…`.**

Все доступные без запуска проверки нового exact head завершены; других подтверждённых source-level H blockers в 10 DB scenarios и оставшемся browser tail этим pass не найдено. Это не runtime PASS и не утверждение об отсутствии runtime defects за H-F03.

Лена исправляет H-F03 локально, выполняет author source/blast-radius self-check и передаёт новый stable exact head без CI. Мира затем снова проверяет whole Stage H; только source-clean head может идти в coordinator CI/acceptance. Stage I blocked.


## H-F03 reconciliation — false finding, exact head `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`

H-F03 **снят** после повторной проверки exact call sites. Реализация и fixture не изменялись.

Мира ошибочно смешала два разных browser Case:

- `ha`: Decision = `confirmed`; affected author = `fixture-nonowner`; Appeal явно отправляется через `other` = `fixture-nonowner`. Это корректная author-side Appeal.
- `hw`: Decision = `not-confirmed`; actual reporter = Owner; вызов `web_post(...)` не передаёт `actor_context`, поэтому используется default `owner`. Это корректная reporter-side Appeal.

Seed подтверждает: все H cases имеют Owner reporter; только `stage-h-case-a` дополнительно имеет `fixture-nonowner` reporter. Canonical Appeal policy не нарушена.

После reconciliation coordinator повторно прошёл:
- correction diff H-F01/H-F02 + Owner binding;
- весь `tests/database/forum-control-stage-h.test.ts` (10 scenarios);
- весь Stage-H browser tail в `check.py`;
- fixture identities, notification cardinality, evidence membership, replay/unknown-COMMIT, stale/ABA и causal ordering;
- unchanged Stage-H production paths остаются покрыты предыдущим whole-Stage review.

Дополнительных подтверждённых current-Stage-H source blockers на exact head не осталось.

**SOURCE REVIEW PASS** на `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`. Coordinator CI/acceptance разрешены только на этом неизменном head.


## Final coordinator checkpoint — `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`

После source-review PASS Мира запустила coordinator-only CI/acceptance на неизменном exact head и проверила все реально запущенные workflows.

### Runtime evidence

- Main CI `46807669381` — **SUCCESS**.
  - `database` job `143209665945` — **SUCCESS**.
  - Stage-H DB suite: `tests/database/forum-control-stage-h.test.ts` — **10/10 PASS**.
  - Полный database suite: **127/127 files, 2112/2112 tests PASS**.
  - `checks` job — **SUCCESS**: lint/typecheck/test/build и остальные main checks прошли.
- Forum-control local OAuth Chromium acceptance `46807669371` — **SUCCESS**.
  - достигнут `stage-h-native-compound-decisions-appeal-evidence-replay`;
  - достигнут `stage-h-native-web-parity-stale-independent-bulk`;
  - достигнут `final-token-budget-native-count-1`;
  - достигнут `original-session-termination`;
  - `terminal-status-timeout`, `receipt-observation-timeout` и acceptance failure отсутствуют.
- SA04-N connected Complaints acceptance `46807669393` — **SUCCESS**.
- AUTH-05 `46807669415`, AUTH-02b `46807669412`, Topic Watch `46807669360`, Bookmarks `46807669387`, Mute/Block `46807669359`, Own title `46807669362` — **SUCCESS**.
- Manual PR controls `46807669367` и `46807669391` — **SUCCESS**.
- Duplicate label-event runs с `skipped` не считаются выполненными проверками.

### Coordinator result

**STAGE H — PASS** на exact head `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.

H-F01/H-F02 закрыты source + runtime. Evidence Owner-binding correction подтверждён runtime. H-F03 снят как ложный finding и не является defect. Все ранее заблокированные 10 H DB scenarios и оба Stage-H browser markers фактически выполнены. Дополнительных подтверждённых current-Stage-H blockers после полного exact-head review/runtime pass не осталось.

Следующий bounded этап по принятому PLAN — **Stage I**. Его реализация в рамках этого checkpoint не начинается.
