Этот файл задаёт единый aggregate correction package после fresh P0–P16 whole-PR review #399.

# Full whole-PR correction 1

## Основание

- implementation PR: #399 `feature/chatgpt-forum-control`;
- frozen reviewed head: `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`;
- current main at P16 freeze: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`;
- review evidence: только fresh P0–P16 из `stages/FULL-WHOLE-PR-REVIEW-LEDGER.md`;
- исполнитель: Лена по D-22.

Цель correction — закрыть весь подтверждённый current repository/local-CI defect set одним циклом и одним stable author handoff. Это не Stage 6 и не production rollout.

## Aggregate set — 12 current-task finding IDs

### A. Tool/protocol truthfulness — P3-F01, P3-F02

Публичные input/output JSON Schema должны описывать тот же допустимый протокол, который реально принимает/эмитит сервер.

Закрыть весь подтверждённый класс:
- write coordinates и task coordinates/total bounds;
- prepare-task mode/cardinality/uniqueness constraints;
- cross-field inspection invariants Help moderation и measure appeal;
- committed/non-committed identity/effect fields;
- `eventId`/changed invariants;
- operation-specific inspection target kind.

### B. Canonical read semantics — P4-F01

Сохранить в model-facing protected projections обязательную canonical семантику:
- targeted authorization: trusted `authoritySource:"owner"` при server-bound Owner без переписывания raw role/grants/overrides;
- Admin History: stable `actorId` и сохранённый `reason` вместе с уже разрешённой protected History projection.

### C. Data Monitoring addressability — P4-F02

`read_monitor_data` должен позволять получить обязательное текущее состояние `data.application`, `data.compatibility`, `data.retention` и явные compatibility/retention/unchecked boundaries на реальной текущей native DTO shape. Просто `coverage:"partial"` при навсегда недостижимом обязательном later state не закрывает контракт.

### D. Immutable manifest capacity — P5-F01

Устранить противоречие между утверждённым paged fixed-set contract и whole-artifact cutoff: валидный закрытый набор, который укладывается в опубликованные target/step/individual-operation bounds, не должен становиться непредставимым только из-за скрытого несогласованного whole-manifest byte cap. Проверить boundary-класс, включая эквивалент 27 независимых valid 10k Complaint notes под одним manifest.

### E. Pre-confirmation create-target identity — P5-F02

Исправить exact intended-subject identity для всех create inspections/prepared steps. В частности нельзя представлять collection sentinel, parent category или role slug как ID ещё не существующего category/section/role. Семантика должна согласовываться с уже существующей attempted-target классификацией; `create_measure` остаётся clean control.

### F. Runtime result/progress target identity — P7-F01

Сохранить canonical target identity в model-facing write/task progress для состояний без verified receipt, включая pending, outcome-unknown и skipped. После потери conversational context/status recovery per-target/per-step результат должен идентифицировать фактическую цель, а не только numeric coordinate. Не расширять private-data disclosure.

### G. Unexpected-error classification — P10-F01

Сделать availability classification узкой. Неизвестные programming/schema/configuration/неожиданные DB failures не должны превращаться в обычный controlled `unavailable`. Закрыть тот же подтверждённый класс в common canonical-read classifier и непосредственно потребляемых broad adapters. Approved per-source Super-admin Overview `source-incompatible` contract не ломать. Ошибки остаются bounded/no-secret.

### H. Stale/false-positive tests — P13-F01

Удалить ожидания, которые прямо закрепляют ошибочное поведение A/B/D/G. После source correction тесты должны падать на возврате старой семантики, а не требовать её.

### I. Missing semantic assertions — P13-F02

Добавить regression assertions для подтверждённых invariants A–F:
- schema truthfulness;
- Owner authority source и Admin History identity/reason;
- Data compatibility/retention addressability;
- create intended-target identity;
- target identity для skipped/pending/outcome-unknown/nonreceipt progress.

### J. Connected acceptance fail-fast masking — P13-F03

Независимые later connected scenarios не должны полностью исчезать из evidence только из-за раннего независимого assertion failure. Сохранить зависимые цепочки там, где они действительно зависят от predecessor, но сделать current acceptance способной сообщить независимые failures в одном проходе вместо serial one-defect discovery. Secret-safe diagnostics сохранить.

### K. Production application-injection seam coverage — P13-F04

Добавить repository/local test evidence для изменённого `createApplication(..., forumControl)` seam: injected Forum-control route реально делегируется в supplied ingress с корректным deferred/waitUntil boundary, а default production composition без ingress остаётся private/no-store 404. Реальная activation/deploy не требуется.

## Test-layer relationship

P13-F01/F02 — обязательные test-layer companions к source roots, а не дополнительные product roots. Source fix без обновления stale expectations и отсутствующих assertions не считается завершённым.

P13-F03/F04 — самостоятельные current quality/coverage findings текущего #399 acceptance surface.

## Явно вне correction

1. **P14-F01** — external current-stage process constraint, не #399 product correction. P18 использует уже установленный exact-head route: dispatch-mode CI + exact frozen feature ref для старых acceptance workflows + head-safe label workflows.
2. **P10-D01** — current-main Hyperdrive documentation drift; отдельный documentation closeout, не причина менять #399 lock design.
3. Live ChatGPT Project/Site confirmation behavior, real OAuth client/account permissions, GitHub App/inbox, production migrations/ACL/Hyperdrive/Cloudflare/Owner binding и deployed acceptance — Stage 6, сейчас не активируются.
4. User AI и Admin/Moderation AI не входят в scope #399.
5. Не расширять product capabilities и не делать широкие refactor без необходимости этих findings.

## Definition of done для авторского handoff

1. Все 12 finding IDs закрыты на одном exact #399 head.
2. Выполнен полный same-class census по каждому изменённому механизму; не останавливаться на перечисленных примерах.
3. Public schemas и runtime validators/emitted shapes согласованы.
4. Protected read semantics B/C фактически доступны через final closed projection.
5. Task preparation/result identity D/E/F сохраняет immutable/exact-target/replay/privacy contracts.
6. Error classification G сохраняет known availability, но неожиданные ошибки остаются unexpected и не раскрывают private details.
7. Tests H/I реально проваливаются при возврате соответствующих старых дефектов.
8. Connected acceptance J не маскирует независимые later failures; K покрывает production application injection локально.
9. Current web/domain behavior, canonical writers, History, replay, Stage-6-off default и unrelated consumers не регрессировали.
10. Автор выполняет доступный локальный self-check по затронутому scope, но **не запускает и не анализирует GitHub CI/acceptance**.
11. Handoff содержит: один stable exact head, полный changed-path list, mapping 12 IDs → изменения/tests, same-class/blast-radius census, локальный self-check и известные ограничения.

После stable author handoff Мира начинает P17 fresh correction verification. До P17 SOURCE-CLEAN никакой independent review/CI/acceptance не запускается.
