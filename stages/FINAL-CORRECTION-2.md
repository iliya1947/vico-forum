# Final correction 2 — aggregate package R2-01…R2-06

Назначение файла — единый correction package для финального #399 после independent whole-feature review Марка и независимой coordinator verification Миры.

## База

- Implementation PR: #399.
- Проверенный HOLD exact head: `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.
- Все R2-01…R2-06 подтверждены Мирой как дефекты текущей ChatGPT-control задачи.
- Исходный independent report: [FINAL-INDEPENDENT-REVIEW-2.md](FINAL-INDEPENDENT-REVIEW-2.md).
- Исправления выполняются одним aggregate package; не делать частичный handoff по отдельным findings.
- Stage 6, production/external configuration и несвязанный product scope не затрагивать.

## Требуемый результат

Новый stable exact head #399 закрывает все шесть дефектов ниже без ослабления действующих identity/authorization/privacy/replay/CAS/History границ и без расширения продукта.

### R2-01 — stale protected inspection/preparation projection

**Дефект.** Сохранённая inspection/preparation-проекция может повторно выдать защищённые данные после изменения текущей видимости/допуска, хотя новый нативный inspection уже не раскрыл бы их.

**Готово, когда:**
- повторная выдача inspection, preparation и страниц подготовки проверяет актуальный допуск к защищённым полям;
- изменение видимости/допуска не позволяет получить старую защищённую проекцию;
- неизменившийся допустимый снимок сохраняет тот же immutable task/digest;
- есть проверка как минимум на один ресурс, переходящий из разрешённого состояния в запрещённое, и на неизменившийся разрешённый вариант.

### R2-02 — подготовленная задача с непоказываемой поздней целью

**Дефект.** `prepare_task` может сохранить и вернуть usable taskId, хотя цель за пределами первой страницы превышает page ceiling и её невозможно показать владельцу до подтверждения.

**Готово, когда:**
- до выдачи пригодной к исполнению задачи установлено, что каждая цель может быть полностью выдана допустимой последовательностью страниц;
- либо oversized later target приводит к определённому отказу до появления usable executable manifest/task;
- проверка покрывает oversized цель вне первой страницы и нормальный многостраничный task.

### R2-03 — недолговечный terminal outcome зависимого шага блокирует независимую bulk-цель

**Дефект.** Терминальный causal failure зависимого шага может возникнуть до создания durable command row. Клиент получает terminal ответ, но task progress считает координату pending и следующая независимая цель блокируется.

**Готово, когда:**
- для любой допущенной задачи установленный terminal outcome шага сохраняется так, чтобы повторное чтение task status видело его как terminal, а не pending;
- остальные шаги той же составной цели корректно stop/skipped;
- следующая независимая bulk-цель может продолжиться без повторного запуска уже завершённых команд;
- проверка покрывает causal `createdBy` sequence с локальным terminal failure и отдельную независимую цель.

### R2-04 — worst-case task-status page превышает Worker Free subrequest budget

**Дефект.** Страница из 10 завершённых, ещё не опубликованных receipts может потребовать 91 external GitHub subrequest при принятом лимите Workers Free 50/request.

**Готово, когда:**
- худшая допустимая ветка одной `read_task_status` страницы, включая поиск/публикацию/проверку ещё не опубликованных receipts и обязательные GitHub identity checks, гарантированно укладывается в принятый per-request subrequest ceiling;
- продолжения возвращают все шаги ровно по исходным координатам без потери/повтора;
- тест измеряет фактическое число внешних GitHub fetch/subrequests в worst-case unpublished-receipt path, а не только обычный уже-published path.

### R2-05 — receipts-only не позволяет восстановить фактическую цель по одному taskId

**Дефект.** После expiry/rebind task progress оставляет operation/commandId/status, но отбрасывает фактическую canonical target identity и пригодный для индивидуального status lookup requestId.

**Готово, когда:**
- по одному retained `taskId` можно для каждого выполненного шага установить разрешённую минимальную фактическую цель непосредственно либо через выдаваемую пригодную для status lookup ссылку/ID;
- две одинаковые операции на разных объектах остаются однозначно различимы;
- старые приватные аргументы/снимок не возвращаются и rebind не возобновляет исполнение;
- retention/permission admission существующей receipt-модели сохраняются.

### R2-06 — transient poll failure теряет уже известный requestId для read/preparation

**Дефект.** После успешной регистрации read/inspection/preparation и получения pending с UUID временная ошибка следующего status poll превращается connected MCP adapter в generic tool error без известного requestId.

**Готово, когда:**
- после подтверждённой регистрации transient poll failure возвращает структурированный безопасный результат с тем же известным requestId и честным pending/unavailable/outcome state;
- последующий `read_request_status` по этому ID получает исходную запись/квитанцию без создания нового запроса;
- закрытый/revoked доступ не раскрывает защищённый payload;
- проверка покрывает именно non-write read/preparation path после успешной регистрации и сбоя polling.

## Cross-cutting self-check

Перед handoff Лена проверяет весь изменённый correction scope и его blast radius, а не только шесть точечных тестов:

1. сохранить закрытый tool registry, authoritative Owner/grant/session/permission admission и untrusted-content isolation;
2. не ослабить replay/duplicate protection и различение committed/denied/stale/conflict/unavailable/outcome-unknown;
3. сохранить immutable task coordinates/digest и continue-per-independent-target semantics;
4. не раскрыть private preparation args или protected content через retained/status/rebind paths;
5. не создавать новый административный backend, generic executor, SQL/shell/fetch escape hatch или новую Stage-6 зависимость;
6. добавить/обновить targeted tests, которые доказуемо воспроизводят каждый R2 до correction и закрывают его после correction;
7. просмотреть весь затронутый класс потребителей/fixtures на аналогичную ошибку, чтобы не передать следующий одиночный finding отдельным циклом.

## Author handoff

Лена не запускает coordinator CI/acceptance. После полного исправления и self-check она фиксирует:
- один stable exact #399 head;
- изменённые файлы и краткую связь каждого изменения с R2-01…R2-06;
- результаты собственных доступных source/test проверок;
- blast-radius census и фактически непроверенные части, если они есть.

После handoff Мира повторяет whole-feature/source review нового exact head и correction blast-radius. CI/acceptance разрешены только после SOURCE-CLEAN. Затем требуется новая независимая whole-feature проверка stable exact head.

## Author result — R2-01…R2-06 / stable exact head

**Author handoff — Lena.** #399 exact head `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`; base of this correction `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. All six corrections are implemented; author source/blast-radius self-check completed. Coordinator acceptance and independent review are pending; this is not their PASS.

### Changes (12 files)

| Finding | Implementation and regression coverage |
|---|---|
| R2-01 | `app/forum-control/preflight.server.ts`: reuse native snapshot validation; reconstruct immutable selected page, resolving createdBy from its digest-validated group; compare against retained public result. `overview-ingress.server.ts`: after verified receipt and before final bearer admission/result release, revalidate planning/inspection payload, including original request-ID replay and status-only paths. `stage-c-contract.test.ts`: unchanged inspection/continuation, later-page protection after visibility loss; browser `check.py`: actual outdated Help signal inspection + preparation + page, same-ID/status replay before/after native Hide, fresh denied page, Restore. |
| R2-02 | `preflight.server.ts`: check every target's raw and public UTF-8 JSON size against 52000 before task issuance; pages preserve original targetIndex and deterministic task/digest cursor. `stage-c-contract.test.ts`: 21 independent pins + late 6-note group >52k rejected before artifact, normal 22-target task paginated without loss. Existing Stage I aggregate artifact ceiling retained. |
| R2-03 | `request-store.server.ts`: orderedAccountBaseline registration keeps coordinate and predecessor/order admission, removes premature createdBy causal advancement. Durable claimed completion still validates causal identity/history/baseline before native effect and again under admission locks; proven no-effect failure uses existing writeReceipt. `tests/database/forum-control-stage-g.test.ts`: created role→delete→rename stale→grants skipped→independent registration flag commits; terminal replay and history checked; forged receipt regression now uses separate immutable chains for each variant to preserve terminal semantics. |
| R2-04 | `github-transport.server.ts`: extract unchanged receipt comment verification/repair/CAS race sequence into ensureReceiptComment. `overview-ingress.server.ts`: use helper. `task-progress.server.ts`: bounded 2-step page. `github-transport.test.ts`: real GitHub client + same reconciliation helper counts two full search pages, per-operation token refresh, missing old comment and racing recorded comment; all 10 receipts observed across cursors. `stage-e-contract.test.ts` and browser `check.py`: coordinate-preserving continuation including split groups. |
| R2-05 | `overview-ingress.server.ts`: add canonical requestId only after verified admitted receipt; `task-tool-contract.ts`: closed step schema and lookup guidance (required for committed). Browser `check.py`: read-only rebound grant reconciles two pin operations on different targets by IDs from taskId alone; no args/preconditions. Existing store expiry/rebind tests check same receipts-only sequence after artifact expiry. |
| R2-06 | `tests/browser/forum-control/worker-entry.ts`: known registered pending UUID retained on poll failure, safe pending/status-unavailable envelope, correct op shape for each tool; no payload or redispatch. Local secret-gated fault seam only in acceptance entry. Browser `check.py`: real held webhook after registration + failed poll for read, inspection, prepare and preparation page; output-schema validation and same-ID read_request_status recovery, exactly one delivery; published private read then existing native refresh/revoke and foreign-grant denial. |

### Author source/self-check evidence

- Current main compared with previous verified main `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`: identical. AGENTS, service assignment and accepted task/plan constraints retained.
- Reviewed R2 causal chains through native Help visibility/decision and all closed inspection branches; artifact grant/owner/session/publication/expiry binding, readPreparedTask digest/coordinates/independence, publicAccount/Complaint projection filtering, saved vs fresh projection comparison, final bearer/grant/receipt check. No new tool or backend.
- Reviewed byte bounds (individual target, page, full stored result 65536 bytes, artifact 262144 bytes); no silent truncation or repagination with new task IDs.
- Reviewed orderedCommands, orderedAccountBaseline, accountBaselineBeforeAdmission, completeTopicFlag, writeReceipt, claim and alias replay, native role.deleted History, independent bulk admission; transient out-of-order and invalid/unadmitted coordinates remain rejection paths, terminal admitted causal failures go through durable no-effect receipt path.
- Reviewed entire GitHub receipt IO path, including token cache threshold and rotation, identity checks, bounded search pages, opaque envelope matching and publication CAS race: worst per receipt = initial verify 4 + find 5 + publish 4 + verify 4 + race verify 4 = 21 actual external GitHub calls; two-step page <=42 of 50. Non-receipt status path uses in-process auth and DB; reserve 8 for other work. No retry loops added. Conservative page-size choice prioritizes hard bound.
- Reviewed inspectTaskProgress, withStatusRequest, readPublishedWrite and final live admission. Only verified receipt's canonical requestId added; old args/snapshots never returned to rebound grant; no new execution permission.
- Reviewed connected worker-entry polling/recovery, MCP fixture admission/error conversion, closed output schemas for ordinary reads, inspections, preparation, status and write receipts; fault seam is local test-only and after successful registration.
- Blast radius census: exact feature comparison from `c49897181388b4a78f8e8248dc6508551df576c4` enumerated 118 changed paths. Scanned the app/db/test TypeScript/Python consumers in small batches for createPreflight/readPublished/read_task_status/taskProgressPage/registerWrite/publishReceipt/ensureReceiptComment/createOverviewIngress/MCP fixture entry points. Actual consumers: overview-ingress, request-store, preflight, task contracts and wire, Stage C/E/I and GitHub transport contracts, browser check/entry, DB admin history/OAuth/G parity/G/H/I, MCP/OAuth fixtures. Existing test assumptions about page length/full task status, same-ID receipts and prior rejection without row were updated where changed. No production Worker consumer of new MCP fixture; migrations/dependencies/workflows unchanged by correction.
- Exact correction diff restricted to the 12 listed implementation/test files. No schema, public domain capability, dependencies, production/external or Stage-6 changes.

**Not verified:** tests, compiler/lint, CI and browser runtime were not executed by Lena (coordinator-only); actual measured GitHub counts are assertions in added regression, not a claimed execution result. Live Site/OAuth/production/free-tier external acceptance remains Stage 6. No coordinator PASS claimed.

**Next — Mira:** whole-feature/source review and full correction blast radius on exact `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`; only SOURCE-CLEAN permits coordinator CI/acceptance. Then independent stable-head whole-feature review.

## Coordinator review — Pass 1/3 and Pass 2/3

- Exact reviewed implementation head: `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`.
- Pass 1/3: R2-01 and R2-02 source/blast-radius **PASS**; no new current-task finding.
- Pass 2/3: R2-03 **PASS**. Durable terminal causal account failure is now recorded after rollback on a canonical command row; replay/skipped/independent-target progression remains ordered.
- Pass 2/3: R2-05 **HOLD** due **R2-05-F01**. The committed receipt path is corrected: task progress exposes verified `requestId`, and `read_request_status` can return the canonical target under fresh permission/rebind admission. However non-committed terminal receipts do not retain or return a target: `writeReceipt` records no target for generic failures, `readPublishedWrite` returns only correlation/status fields when `row.outcome !== "committed"`, and task progress forwards only that receipt's `requestId`. Consequently, after preparation artifact expiry/rebind, two identical terminal failures against distinct objects cannot be mapped to their factual targets from the retained `taskId`, contrary to this package's R2-05 readiness criterion for each completed step.
- Review continues with Pass 3/3 (R2-04/R2-06 + remaining cross-stage correction blast radius). No correction handoff and no coordinator CI/acceptance until the full source review is complete.

## Coordinator review — Pass 3/3 / final aggregate result

- Exact reviewed implementation head: `ea2a1d739b077a2ded33a6d2d52a141fcbfc5e99`.
- R2-04: **PASS**. Receipt reconciliation is centralized in `ensureReceiptComment`; the current worst branch is bounded by `maxReceiptGitHubSubrequests = 21`. `taskProgressPageSize = floor((50-8)/21) = 2`, so one progress page consumes at most 42 external GitHub fetches for receipt work. The real-client regression measures the stale-ID + two-search-page + publish + verify + race-verify path and walks all 10 receipts through cursors without coordinate loss. Current Cloudflare Workers Free documentation (last updated 2026-11-25) still gives 50 external subrequests per invocation. The surrounding task-progress ingress was traced: other work is in-process auth/runtime or DB-backed; no second external fetch path was found. Existing direct/browser consumers were checked for the former 10-step page assumption; multi-page reassembly preserves targetIndex/stepIndex, including a target spanning pages.
- Original R2-06: **PASS**. Once initial registration returns pending, a transient status-poll failure returns only safe correlation (`requestId`, optional canonical `op`, pending/status-unavailable) and no protected payload. The same UUID is accepted by the independent status tool; tests cover canonical read, inspection, prepare_task and preparation-page read_task_status plus revocation/rebind denial.
- **R2-06-F01 CONFIRMED:** the adjacent initial-response-loss path is still broken for all non-write tools. `connected.call` generates `requestId` before calling the Vico request endpoint, but if that first transport call throws after the server may already have registered the row, the catch returns correlation only for write tools and rethrows for reads/inspections/preparation. `createOAuthForumControlMcpFixture` then converts the error to generic `isError: true` text without structured `requestId`. The caller therefore cannot use `read_request_status` to reconcile the possibly registered non-write operation, despite the UUID already being known locally. This is current repository/local MCP behavior and conflicts with PLAN v1's result contract (request ID plus honest pending/unknown and separate status lookup), not Stage-6-only work.
- Final coordinator source/blast-radius result on this head: **HOLD with exactly two confirmed remaining defects — R2-05-F01 and R2-06-F01.** No third current-task finding was confirmed across the 12-file correction delta, its production consumers, task-status pagination/correlation schemas, connected MCP fixture, database causal execution, browser recovery/rebind paths, and unchanged current main. Coordinator CI/acceptance were not run.
