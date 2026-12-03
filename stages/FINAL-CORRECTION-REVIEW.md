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

## Pass 2/3 — HOLD

### M-04 — NOT CLOSED: FC-F01

Основная M-04 correction корректна для post-page text/structural budget:
- обязательные ID/locale/version/path-like strings не расходуют descriptive text budget;
- descriptive strings режутся только после построения полного addressable skeleton;
- `read_topic` при structural overflow повторяет native read с меньшим page size от исходного cursor, поэтому отброшенные посты не перепрыгиваются;
- connected regressions покрывают text exhaustion, structural overflow и mixed Attention pagination.

Но same-class scan выявил подтверждённый current-task defect:

**FC-F01 — valid post with >200 attachments делает `read_topic` непроходимым.**

Факты:
1. `read_topic.posts[].attachments` — массив projection schema с `maxItems: 200`.
2. Новый `projectRead` бросает `ProjectionTooLargeError` для любого массива >200.
3. `read_topic` может уменьшать число posts до 1, но attachment array внутри одного post не имеет отдельного cursor/page.
4. Authoritative publish path не ограничивает `selectedAttachmentIds` по количеству: form parser проверяет тип/UUID/уникальность, repository `finishPublishedDraft` проверяет принадлежность/доступность и вставляет весь выбранный список; DB-схема не содержит per-post count ceiling.
5. Поэтому 201+ валидных attachment refs к одному опубликованному post являются допустимым текущим состоянием. При таком состоянии `read_topic` дойдёт до page size 1 и всё равно вернёт `projection-too-large`; получить полный список вложений или продолжить его cursor-ом невозможно.
6. Это прямой blast-radius M-04 и текущий read scope, не future work/Stage 6.

Критерий закрытия: любой допустимый published post должен оставаться полностью доступным через утверждённый read contract без потери attachment identities; если доменная модель ограничивает количество вложений, этот invariant должен быть authoritative и не оставлять допустимые текущие rows непроходимыми. Нужна regression на >200 attachment identities и фактический continuation/complete-read outcome выбранного решения.

Same-class scan остальных очевидных массивов:
- topic tags authoritative max = 10;
- measure timeline source-side bounded to 200 + honest `partial`;
- topic posts, sessions/history, queues и settings roles имеют native pagination/bounds;
- permission/grant-like arrays ограничены конечным permission catalog.
Других подтверждённых current-scope findings этого класса в доступном review не найдено.

### M-05 — CLOSED source-level

- `read_authorization_settings` принимает opaque cursor.
- Native role projection использует stable keyset `is_system DESC, slug COLLATE "C"`, page size 25.
- Переход system→custom и последующие custom pages не повторяют уже пройденные строки.
- Grants читаются только для ролей текущей страницы в том же read snapshot; полный user/override catalog больше не загружается.
- Connected fixture проходит 201 custom roles + 3 system roles, проверяет IDs/slugs/display names/grants и полный cursor traversal.
- Fresh projection revalidation M-02 применяется и к каждой странице settings.
Новых findings в M-05 blast radius не найдено.

### M-06 — CLOSED source-level

- `completeOverview` измеряет UTF-8 JSON result/artifact по общим constants 65536/262144.
- Known oversize преобразуется до durable update в terminal `conflict` (`result-too-large` / `artifact-too-large`), payload/artifact/id/expiry очищаются.
- Request получает `finished_at`; повторный claim/complete невозможен, replay сохраняет terminal state.
- Verified receipt publication и `readPublished` поддерживают negative read outcomes; ordinary request и status-path возвращают terminal conflict, а не pending/outcome-unknown.
- Oversized preparation не создаёт command row и не оставляет usable task artifact; write по отвергнутому task недоступен.
- Real-PG regression строит валидные native 40-target manifests на 262143/262144/262145 bytes и проверяет accepted boundary, terminal rejection, replay/status storage и отсутствие domain effects. Отдельный UTF-8 result test проверяет 65535/65536/65537 bytes.
Новых findings в M-06 blast radius не найдено.

## Pass 2/3 итог

Pass 2/3 — **HOLD** из-за одного подтверждённого current-task finding `FC-F01`.
M-05 и M-06 source-closed. M-04 частично закрыт, но не может считаться CLOSED до устранения FC-F01.

Correction handoff пока не выполняется: по плану review сначала должен завершиться Pass 3/3 (M-07 + общий blast radius), после чего все findings будут переданы одним aggregate package.
