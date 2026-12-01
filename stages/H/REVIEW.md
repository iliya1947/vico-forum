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

### H-F01 — browser evidence fixture нарушает актуальную schema

Forum-control acceptance `46751452092` завершился **FAILURE до запуска Worker/Stage-H сценария**. Новый Stage-H seed вставляет `forum_attachments` без обязательного `created_at`, PostgreSQL отклоняет строку:

`null value in column "created_at" of relation "forum_attachments" violates not-null constraint`.

Это подтверждённый fixture/test defect. Production Complaints implementation этим failure не обвиняется.

**Correction criterion:** disposable browser seed должен создавать Stage-H evidence attachment по актуальной schema и довести реальный Forum-control acceptance до Stage-H complaint/evidence/notification сценариев без ослабления membership/privacy assertions.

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

### Coordinator result

**STAGE H — HOLD. H-F01 и H-F02 OPEN единым correction package.**

Полный runtime pass этого exact head завершён. Других подтверждённых current-Stage-H runtime defects в реально запущенных workflows не найдено. Production defect не установлен: оба открытых finding относятся к новым Stage-H fixture/tests, а профильный SA04-N Complaints acceptance и inherited regressions прошли.

Лёва исправляет H-F01–H-F02 одним пакетом, выполняет полный author source self-check и передаёт один stable exact head. Лёва не запускает и не анализирует coordinator CI/acceptance. После handoff Мира заново делает whole-Stage exact-head source/blast-radius review; CI допускается только после нового source-clean checkpoint. Stage I остаётся blocked.
