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

## Pass 3/3 — PASS

### M-07 — CLOSED source-level

Механическая сверка реального read registry и connected scenario:
- registry: **57** canonical read tools;
- actual positive call names: **57/57**;
- missing: **0**.

Coverage guard не основан на вручную поддерживаемом списке:
1. read-only `tools/list` формирует `canonical_reader_names` из фактического connected catalog;
2. исключаются только planning/status tools и inspection descriptors зарегистрированных writes;
3. Stage-C contract отдельно доказывает, что полученный canonical set точно равен `readToolNames`;
4. `positive_readers` пополняется только после реального `tools/call`, terminal `read-ok`, совпадения `op` и наличия object projection;
5. финальный assert требует точного равенства `positive_readers == canonical_reader_names`.

Содержательные проверки результата присутствуют для всех групп:
- discovery/structure/topic/history/hidden/security — IDs, locales, revisions, visibility и protected evidence;
- users/authorization/registration/measures — lifecycle, grants, overrides, versions, appeals и pagination;
- Complaints — queue, triage/review, context/evidence, history, appeals и settings;
- 12 Monitoring readers — area-specific native measure key/value predicates под отдельным read-only OAuth grant;
- infrastructure — точный placeholder/partial contract;
- Super-admin overview — полный набор 13 areas и measured connection facts;
- Owner history / event log — scope/filter semantics и совпадение event identities.

Добавленный catalog validator проверяет полный фактический `tools/list` для read-only и read+write scope через pinned MCP 2025-11-25 ListToolsResult schema. Локальный schema subset содержит 5 definitions (`ListToolsResult`, `Tool`, `ToolAnnotations`, `ToolExecution`, `Icon`) и все 5 семантически совпадают с официальным upstream `schema/2025-11-25/schema.json` на SHA `c722dd45ba83610bec2b3f576a7658d5d6dc1553`. Сохранённый license-файл точно совпадает с upstream LICENSE. Workflow добавляет только test dependency `jsonschema==4.26.0`; production dependency/runtime не меняются.

### Общий correction / whole-feature blast radius

Проверены все 23 paths correction delta относительно rejected `8dc33a0d...`:
- production changes M-01/M-02/M-03/M-04/M-05/M-06;
- adapters/repositories, затронутые pagination/dependency semantics;
- contract tests, real-PG boundary tests, connected browser fixture/seed;
- workflow-only validator dependency и pinned MCP schema/license.

Дополнительные проверки hard-array ceiling:
- `read_measure.appeals` — authoritative quota максимум 3;
- `read_complaint_appeal.appeals` — appeal policy максимум 3;
- topic tags — authoritative максимум 10;
- monitor measures — source flatten cap 200 с honest partial;
- complaint nested pages, users, roles, topic posts, revisions, queues, sessions/history имеют native bounds/pagination;
- role grants / permission-like collections ограничены конечным permission catalog.

Проверка M-05 raw-authorization path: `withForumAdministrativeRestrictions` изменяет только `forUser(...)` effective permission resolution; management/listRole methods распространяются неизменёнными. Поэтому live access gate остаётся restricted wrapper, а paged role/grant projection через raw capability не обходит скрывающую role projection политику — такой политики в wrapper нет.

Новых подтверждённых current-task defects в Pass 3 не найдено.

## Aggregate coordinator source-review result

- Pass 1/3: **PASS** — M-01–M-03 source-closed.
- Pass 2/3: **HOLD** — M-05/M-06 source-closed; M-04 оставил `FC-F01`.
- Pass 3/3: **PASS** — M-07 source-closed; новых blast-radius findings нет.

**Общий статус exact head `bf50d5671333fb426eb66a9732527a890c6717f8`: HOLD, не SOURCE-CLEAN.**

Единственный открытый confirmed current-task finding после полного coordinator source review:
- **FC-F01:** допустимый published post с >200 attachments невозможно полностью прочитать через `read_topic`: publish/domain path не имеет authoritative count ceiling, `projectRead` hard-rejects array >200, attachment-level pagination отсутствует.

Coordinator CI/acceptance не запускались и не должны запускаться до исправления FC-F01 и нового source-clean review.

## FC-F01 correction review — PASS / SOURCE-CLEAN

Проверяемый stable exact head: `6ad83844780c81d7016752d651c1c7d2a8ecb907`.
Предыдущий HOLD head: `bf50d5671333fb426eb66a9732527a890c6717f8`.

Correction delta: 6 paths:
- `db/forum-repository.ts`
- `db/hyperdrive-forum.ts`
- `app/forum-control/canonical-reads.server.ts`
- `app/forum-control/task-tool-contract.ts`
- `tests/browser/forum-control/check.py`
- `tests/browser/forum-control/seed.ts`

### FC-F01 — CLOSED source-level

1. Native `readTopicPostsPage` теперь поддерживает два cursor-режима:
   - обычный completed-post key;
   - nested attachment continuation, привязанный к exact post key + last attachment key + current revisionId + visibilityVersion.
2. Connected reader ограничивает суммарные attachment rows текущей native page с lookahead:
   - полностью завершённые posts выдаются целиком;
   - первый незавершённый последующий post откладывается целиком;
   - если один post сам превышает attachment page, выдаётся slice этого же post и nested continuation.
3. Attachment key использует тот же deterministic order, что запрос: relation createdAt + attachmentId; одинаковый timestamp разрешается ID.
4. Nested continuation не может продолжиться поверх изменённого post:
   - edit/source revision меняет current revisionId;
   - Hide/Restore меняет visibilityVersion;
   - скрытый post не присоединяет attachment metadata;
   - missing/replaced post отклоняет continuation.
5. Published attachment rows защищены FK/cleanup lifecycle: referenced attachment не является cleanup-candidate; attachment FK restrict предотвращает удаление при существующей post reference.
6. Output contract не расширен:
   - один emitted post slice имеет не более 200 attachments и остаётся в существующем MCP schema;
   - result-byte ceiling 65536 и descriptive truncation/retry semantics сохранены;
   - structural overflow retry сначала уменьшает posts 15→7→3→1, затем attachments 200→50→10→1, всегда с исходной позиции.
7. Unpaginated web `readTopicPage` сохраняет прежнее поведение: без post/attachment limit и с прежним attachment ordering.
8. Общий `canonical read()` для остальных readers семантически не изменён: retry ladder применяется только `read_topic`; для остальных остаётся одна попытка.
9. Descriptor явно сообщает клиенту, что повторённый post на continuation page — тот же post с очередным attachment slice и должен объединяться по post ID.
10. Connected regression использует реальные publication refs и native writer: 0/1/200/401/0 attachments; доказывает полный обход 602 identities, отсутствие duplicates/loss, exact characteristic fields, valid emitted schema, <=65536 bytes, unique advancing cursors, replay, Hide stale, denied hidden continuation и Hide/Restore ABA invalidation.
11. Privacy projection не расширена: objectKey не попадает в read result/transport.

### Blast radius

Проверены:
- обычный post-only cursor и nested cursor transitions;
- exact-200 boundary;
- one-post >200 continuation;
- resumed post + later posts;
- zero-attachment posts;
- equal attachment createdAt ordering;
- edit attachment membership: edit всегда создаёт новый revisionId, поэтому старый nested cursor инвалидируется;
- cleanup/FK lifecycle опубликованных attachments;
- web reader compatibility;
- M-02 fresh-result revalidation для `read_topic`;
- M-04 structural/text budget behavior;
- MCP output schema/descriptor;
- Hyperdrive adapter/call signature;
- same-class nested arrays: ранее проверенные bounded/paginated collections не изменены.

Новых confirmed current-task findings не найдено.

### Main drift

Во время review main изменился `79c16e8e90b1a58972b7befaf1b59320ebcb758b → 34ba66a583c1920dec2483a3ac1f2a5cc62575e0`.
Единственный commit `34ba66a...` меняет только `AGENT_LOGIC_ERRORS.md`; implementation, requirements и `AGENTS.md` не затронуты. Актуальный AGENTS content SHA остаётся `6e8b6113f3839e2c84c67f827f3777e34a040e5e`.

## Aggregate source status after FC-F01

M-01–M-07 и FC-F01 source-level закрыты. Stable exact #399 head `6ad83844780c81d7016752d651c1c7d2a8ecb907` — **SOURCE-CLEAN**.

Compiler/tests/CI/connected acceptance на этом exact head ещё не запускались coordinator-ом. Следующий отдельный gate — coordinator CI + applicable acceptance этого exact head.


## Coordinator runtime gate exact `6ad83844780c81d7016752d651c1c7d2a8ecb907` — HOLD

Coordinator запустил одноразовые `run:ci` и `run:acceptance` на неизменившемся exact head.

### Acceptance

- Все 20 sibling/applicable acceptance, кроме Forum-control, завершились **SUCCESS** с первой попытки.
- `Forum control local OAuth Chromium acceptance` run `47026195348` сначала завершился FAILURE после marker `stage-f-native-visibility` и до `stage-f-native-help-moderation`.
- Source/log tracing не установил production/domain defect на этом участке: текущая final correction не меняет Help-moderation write path; первые шесть request/receipt cycles после marker завершились, следующий transport cycle не дошёл до publication.
- Разрешённый диагностический same-head rerun только failed job того же workflow run завершился **SUCCESS**, job `143982715436`. Падение не воспроизвелось; отдельный current-task finding по нему не подтверждён.

### CI

Main CI run `47026191785`:
- job `checks` — **SUCCESS**: lint, typecheck, application tests, build, preview build и schema/parity checks прошли;
- job `database` — **FAILURE**: `tests/database/forum-admin-history.test.ts` имеет 5/5 падающих Move-сценариев внутри Stage-D durable transaction suite; общий итог database invocation — 5 failed / 2116 passed.

Подтверждённый current-task finding:

**FC-F02 — M-03 correction оставила legacy dependency в ручном Move test helper.**

Факты:
1. Production preflight для `move_topic` уже сохраняет `["topic:<id>", "forum-structure:read"]` через `forumStructureReadDependency`.
2. `selectPreparedMove` корректно требует тот же новый dependency key.
3. Но helper в `tests/database/forum-admin-history.test.ts` по-прежнему вручную собирает Move manifest с `["topic:<id>", "forum-structure"]` (и ещё один локальный helper использует старый `forum-structure`).
4. Поэтому все пять Move tests детерминированно отклоняются в `orderedTopicFlagBaseline` как `prepared-step-mismatch`; это не evidence product Move regression, а stale reverse-consumer/test-fixture regression M-03.
5. Finding относится к текущей final correction: coordinator CI должен быть green на accepted exact head; future/Stage-6 границ здесь нет.

Критерий закрытия FC-F02:
- привести все ручные prepared-Move fixtures к той же `forumStructureReadDependency` semantics, что production preflight/selector;
- просканировать repository tests/fixtures на другие ручные Move manifests с legacy `forum-structure` dependency и устранить только относящиеся к Move stale consumers;
- не откатывать M-03: structure writes должны оставаться `forum-structure`, Move read dependency — `forum-structure:read`;
- выполнить полный author self-check correction delta и вернуть один stable exact head;
- после нового source-clean coordinator повторяет CI + applicable acceptance на новом exact head.

### Итог runtime gate

Exact head `6ad83844780c81d7016752d651c1c7d2a8ecb907` — **HOLD** из-за одного confirmed current-task finding `FC-F02`.
Forum-control initial failure после успешного same-head rerun не классифицирован как defect. Stage 6 не активирован.


## FC-F02 correction source review — PASS / SOURCE-CLEAN

Проверяемый stable exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.
Предыдущий runtime-HOLD head: `6ad83844780c81d7016752d651c1c7d2a8ecb907`.

Correction delta: один файл, 3 additions / 3 deletions:
- `tests/database/forum-admin-history.test.ts`.

### FC-F02 — CLOSED source-level

1. Manual `moveTask` fixture теперь использует тот же `forumStructureReadDependency` (`forum-structure:read`), который production preflight сохраняет для `move_topic` и который `selectPreparedMove` требует при разборе persisted manifest.
2. Structure writes не ослаблены: `reparent_section` и отдельный structure helper сохраняют write dependency `forum-structure`.
3. Causal `after` edges больше не вычисляются прямым пересечением строк dependency keys; fixture переиспользует canonical `taskDependenciesConflict`, поэтому:
   - два Move разных topics делят только read-dependency и остаются независимыми;
   - Move того же topic остаются зависимыми через `topic:<id>`;
   - Move ↔ structure write остаются конфликтующими через pair `forum-structure:read ↔ forum-structure`;
   - visibility/closure того же topic сохраняют topic edge.
4. Никакие production paths, schemas, contracts или migrations correction не меняет.

### Reverse-consumer / fixture census

Независимо проверены изменённые test/fixture source files #399 и default-main кандидаты по `move_topic` / `forum-structure`:
- Stage-E positive Move fixtures уже используют `forumStructureReadDependency`;
- Stage-E `["topic:one","forum-structure"]` остаётся только намеренным negative test и должен отвергаться selector-ом;
- connected browser Move scenarios готовятся через canonical `prepare_task`/inspection path, ручной persisted dependency там не собирается;
- остальные изменённые forum-control tests не содержат второго ручного Move manifest с legacy key;
- baseline topic/structure route/domain tests не строят Forum-control `PreparedManifest` и не являются stale consumers M-03.

Других confirmed current-task findings в correction blast radius не найдено.

### Main/head stability

На завершении source review:
- implementation head остаётся `e6b02386a4c6f65e28376cd95919a42e0220e2fd`;
- current `main` — `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`;
- correction относительно предыдущего HOLD head содержит только указанный test-file diff.

## Aggregate source status after FC-F02

M-01–M-07, FC-F01 и FC-F02 source-level закрыты. Stable exact #399 head `e6b02386a4c6f65e28376cd95919a42e0220e2fd` — **SOURCE-CLEAN**.

Runtime нового head не запускался coordinator-ом. Следующий отдельный gate — `run:ci` + applicable `run:acceptance` только этого exact head; при implementation head drift source validation повторяется. Stage 6 не активирован.


## FC-F02 coordinator runtime gate — PASS

Проверяемый stable exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.
Implementation head на завершении gate не изменился. Current `main` — `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`.

Coordinator запустил одноразовые `run:ci` и `run:acceptance` после завершённого SOURCE-CLEAN review.

### CI

Main CI run `47030229458` (#10140) — **SUCCESS**:
- `checks` — SUCCESS;
- `database` — SUCCESS.

Тем самым подтверждённый FC-F02 runtime blocker закрыт: ранее падавшие Move scenarios больше не ломают database suite на новом exact head.

### Applicable acceptance

Фактически исполнявшиеся applicable acceptance: **21/21 SUCCESS**.

Ключевой targeted workflow:
- Forum-control local OAuth Chromium acceptance `47030231924` (#60) — **SUCCESS** с первой фактической попытки на новом head; дополнительный diagnostic rerun не потребовался.

Все остальные 20 фактически исполнявшихся connected/regression acceptance workflows также завершились SUCCESS. Failure/cancelled/timed-out conclusions отсутствуют.

Две label-событийные волны оказались комплементарными: в CI-wave acceptance workflows завершились `skipped`, в acceptance-wave CI завершился `skipped`; полноценного повторного выполнения тех же test suites не было. Оба Manual PR test controls завершились SUCCESS.

## Final coordinator result after FC-F02

M-01–M-07, FC-F01 и FC-F02 закрыты. Exact #399 head `e6b02386a4c6f65e28376cd95919a42e0220e2fd` — **COORDINATOR PASS**.

Stage 6 не активирован. Следующий отдельный этап полного review cycle — независимый whole-feature review того же stable exact head агентом, не участвовавшим в его реализации.
