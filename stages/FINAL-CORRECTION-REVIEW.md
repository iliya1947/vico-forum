Этот файл хранит повторный coordinator source review финального correction M-01–M-07 в #399.

# Final correction review

Проверяемый stable exact head: `bf50d5671333fb426eb66a9732527a890c6717f8`.
Rejected predecessor: `8dc33a0dba0b75d10dc712795b564361149f5ad8`.

Correction delta: 23 paths. Coordinator CI/acceptance не запускались.

## План review

1. Pass 1/3 — M-01–M-03: MCP contract, protected projection freshness, independent bulk Move.
2. Pass 2/3 — M-04–M-06: projection addressability/pagination, authorization settings pagination, oversized preparation terminal semantics.
3. Pass 3/3 — M-07 + общий correction/whole-feature blast radius.

Correction handoff не выполняется до завершения всех трёх passes.

## Pass 1/3 — PASS

### M-01 — CLOSED source-level

- `read_task_status.outputSchema` теперь имеет root `type: "object"`, сохраняя обе прежние object-варианты через `anyOf`.
- Stage-C contract проверяет object-root для всех connected read/write descriptors и обе task-status variants.
- Browser fixture использует protocol `2025-11-25`; полный реальный `tools/list` для read и read+write каталогов валидируется pinned Draft 2020-12 ListToolsResult schema, а не только отдельным локальным descriptor assertion.
- Новых descriptor-regression findings не найдено.

### M-02 — CLOSED source-level

- Release сохранённого read-result теперь по умолчанию повторно вызывает canonical reader и сравнивает source/coverage/nextCursor/projection; исключены только явно перечисленные retained operational Monitoring observations.
- `list_users` и `read_attention_signals` больше не исключены и проходят fresh revalidation.
- Ordinary same-ID replay и отдельный status path сходятся в одном `result()` пути.
- Connected regressions проверяют user deactivation → старый list receipt становится `stale/projection-changed`, и Help topic hide → старый Attention receipt также становится stale; новые reads показывают актуальную projection.
- HMAC cursor deterministic для той же позиции/scope, поэтому сравнение `nextCursor` не создаёт ложный stale само по себе.
- Same-class scan revalidation policy не выявил нового подтверждённого current-scope дефекта.

### M-03 — CLOSED source-level

- Move теперь зависит от `topic:<id>` + `forum-structure:read`; два независимых Move-read одного structure baseline не конфликтуют друг с другом.
- Dependency matcher сохраняет read/write edge `forum-structure:read ↔ forum-structure`; реальные structure writes продолжают конфликтовать с Move baseline.
- Persisted-manifest validator и Move selector требуют ту же новую dependency semantics; forged legacy/wrong dependency отклоняется.
- Native Move по-прежнему сверяет `structureVersion`, `locationVersion`, section/category baseline и обновляет только выбранную тему/location version.
- Unit/connected source scenarios покрывают: два независимых Move success; локальный stale первой цели с продолжением второй; реальная structure mutation делает обе сохранённые Move цели stale; same-topic bulk остаётся dependent.
- Новых findings в preparation/manifest/selector/native Move blast radius не найдено.

## Main drift

На момент Pass 1 текущий `main` — `79c16e8e90b1a58972b7befaf1b59320ebcb758b`. От implementation base `c49897181388b4a78f8e8248dc6508551df576c4` изменены только `AGENTS.md` и `AGENT_LOGIC_ERRORS.md`; implementation overlap с #399 отсутствует. Актуальный AGENTS content SHA остаётся `6e8b6113f3839e2c84c67f827f3777e34a040e5e`.

## Текущее состояние

Pass 1/3 — **PASS**.
Общий correction source status ещё **не SOURCE-CLEAN**: Pass 2/3 и Pass 3/3 не выполнены.
