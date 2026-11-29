Этот файл хранит coordinator review Stage D ChatGPT-control.

# Stage D — coordinator review

## Проверяемый срез

- Implementation PR: `#407`.
- Exact head: `4b997a3c5a74a5c316673a9a0c02ce34b91308a1`.
- Base: принятый Stage C `#405` exact head `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`.
- Scope: Stage D принятого root `PLAN.md` — первый canonical Pin/Unpin write, immutable single-step dispatch, replay/duplicate safety, stale/conflict, transactional effect+History+receipt и честный unknown/reconciliation boundary без Stage E+.

## Source review

Проверен весь bounded diff Stage D: 19 файлов. Отдельно проверены:

1. общий canonical `applyTopicPin` для существующего web path и integration path;
2. topic/state lock, active-account/AP-10 admission, fresh Owner/grant/permission checks и request-row claim;
3. immutable prepared manifest/digest и ABA-safe pin baseline через `pinPosition`;
4. canonical command/replay alias storage, single durable claim и отсутствие второго dispatch;
5. effect + native History + minimal receipt в одной native transaction;
6. lost COMMIT ACK: connection становится unusable, negative receipt не изобретается;
7. expiry reconciliation не запускает write повторно;
8. receipt publication остаётся вне DB transaction и protected result требует fresh admission;
9. migration `0082`, journal/snapshot/manifest parity; snapshot 0082 отличается от 0081 только новым id/prevId, `command_id`, `replay_of` и unique constraint, причём 0082.prevId точно равен 0081.id;
10. connected MCP fixture экспонирует только Pin/Unpin из Stage D; остальные write families не подключены;
11. PostgreSQL tests покрывают ABA stale, replay aliases, revoke, manifest replacement, History/receipt rollback и оба варианта lost COMMIT acknowledgement.

Нового подтверждённого архитектурного blocker по source review не найдено.

## Проверки

### Основной CI

Run `46224249562` — **FAILURE**.

- `database` job — **SUCCESS**, включая clean PostgreSQL 17 migrations/constraints, schema manifest parity, runtime privilege probes и Worker smokes.
- `checks` job — **FAILURE** на шаге `Lint`.
- Typecheck/Test/Build и последующие checks в этом job не выполнялись из-за раннего lint failure.

### Connected acceptance

Все реально запущенные path-triggered suites, кроме Forum-control, завершились **SUCCESS**, включая AP-10, SA08, SA07, SA06, SA04, SA03, AUTH, forum structure, Watch/Bookmarks/Mute-Block и own-title.

`Forum control local OAuth Chromium acceptance` run `46224251766` — **FAILURE**. Один диагностический rerun того же exact head также завершился **FAILURE**.

## Findings

### D-F01 — Stage D test fixture не проходит обязательный lint

**Статус: blocker текущего Stage.**

`tests/database/forum-admin-history.test.ts:406`:

```ts
let claims: Awaited<ReturnType<PostgresOverviewRequests["claim"]>>[] = [];
```

ESLint `no-useless-assignment` сообщает: initial value, присвоенное `claims`, не используется до следующего присваивания внутри `try`. Это новый Stage-D test code, поэтому дефект относится непосредственно к текущему PR.

**Correction contract:** устранить только подтверждённый lint defect без изменения semantics concurrent-claim test; затем выполнить полный source-level self-check затронутого test path. Не ослаблять lint или test assertions.

### D-F02 — обязательный Forum-control connected acceptance воспроизводимо не завершается

**Статус: blocker текущего Stage; точная первопричина пока не установлена.**

Первый run:
- Stage B canonical Overview полностью проходит;
- `stage-d-start` не достигается;
- failure происходит во время следующего Stage-C read/preflight transport sequence;
- aggregate disposable DB state после failure: `registered=5 accepted=4 started=4 finished=4 published=4 read_ok=4 denied=0 unavailable=0`;
- последний безопасный transport marker — local GitHub installation-token path; assertion/error detail намеренно не выводится harness.

Диагностический rerun:
- Stage B и Stage C завершаются;
- `stage-d-start` достигается;
- проходят реальные Stage-D GitHub request/webhook paths, включая маркеры `github-lost-write-request-ack` и `github-lost-write-receipt-ack`;
- до failure появляется один завершённый non-read terminal row: aggregate state `registered=16 accepted=14 started=14 finished=14 published=14 read_ok=13 denied=0 unavailable=0`;
- финальный marker `stage-d-canonical-pin-unpin-durable-receipts` не достигается;
- второй run падает позже первого, поэтому по имеющейся диагностике нельзя честно назвать конкретную production/root cause.

Это не можно принять как случайный flake: два запуска exact head завершились failure. Одновременно нельзя исправлять transport/domain code по догадке, поскольку fail point между запусками различается и безопасный harness скрывает точное исключение.

**Correction contract:** сначала локализовать D-F02 bounded безопасной диагностикой в disposable local fixture, не выводя bearer/code/cookies/private payload/IDs/Worker secrets; установить конкретную причинную цепочку и сравнить с принятым Stage C path. Затем исправить только подтверждённую причину. Сохранить реальные lost-request-ACK и lost-receipt-ACK сценарии, HMAC/GitHub identity, replay/unknown semantics и production-off boundary. Не считать один случайный PASS достаточным без устранения/объяснения воспроизводимой причины.

## Итог

**HOLD.**

Stage E не активировать. По прямой команде владельца correction cycle передан Лёве. Лёва исправляет D-F01 и диагностирует/исправляет D-F02 одним correction cycle. После полного source-level self-check передаёт Мире новый stable exact head. CI/acceptance Лёва не запускает и не анализирует; новый coordinator cycle выполняет Мира.
