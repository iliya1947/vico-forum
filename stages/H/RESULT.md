Этот файл хранит результат реализации и точный handoff Stage H для coordinator checkpoint.

# Stage H — Complaints

Implementation PR: [#415](https://github.com/iliya1947/vico-forum/pull/415), draft.
Stable exact head: `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
Branch: `feature/chatgpt-forum-control-stage-h`.
Stacked base: `feature/chatgpt-forum-control-stage-g`, accepted exact head `0fb128d554cd22b95ef0f33f71f1a162f4030c97`.
Автор: Лёва по прямому назначению владельца. Stage I заблокирован до coordinator PASS H.

## Реализация

Подключены все пять отдельных prepared writes: `set_complaint_priority_override`, `append_complaint_note`, `decide_complaint`, `resolve_complaint_appeal`, `set_complaint_priority_weights`. Model-facing input остаётся только `{taskId,targetIndex,stepIndex}`. Нет generic executor, прямого model SQL или замены канонических mutation queries.

`db/complaint-command.ts` вызывает настоящий `ComplaintsService` и `DrizzleComplaintsRepository` на том же native PG client, которым владеет существующий `AuthLifecycleTransaction` request store. Узкий optional native seam сохраняет standalone Drizzle transactions для web; integration присоединяет только пять административных writers к caller-owned transaction. Native actor/Case либо settings locks предшествуют свежей проверке Owner/session/grant, immutable manifest, ordered predecessors и текущих условий. После admission canonical domain effects, immutable events, notification producers и минимальная task receipt коммитятся вместе. GitHub IO остаётся вне транзакции.

Сохранено фактическое поведение native домена:

- Повторное значение priority override всё равно увеличивает Case version и добавляет `priority-changed` event.
- Сохранение равных weights увеличивает settings version; native writer не создаёт Case event, Admin History или notification. Искусственный audit event не добавлен.
- Private note append разрешён и после resolution, увеличивает Case version, создаёт native `noted` event, не уведомляет участников.
- Initial Decision неизменяем, закрывает Case и вызывает штатный deduplicated fanout actual reporters + affected author; не назначает санкцию и не меняет контент.
- Appeal resolution сохраняет initial Decision, разрешает только точную pending Appeal, использует native upheld/overturned effective-outcome policy и native result notifications. Case version эта операция не увеличивает: pending/resolved collection входит в frozen CAS.
- Другой reviewer предпочтителен; тот же reviewer допустим при нативном разрешении. Это отражено в последствиях inspection.

## Подготовка, зависимости, privacy

`db/hyperdrive-complaint-command.ts` получает bounded read-only repeatable-read projection без activity writes: Case version/state/immutable target and Decision references, максимум три Appeal, distinct reason set, число notification recipients; weights/version читаются только по необходимости. Не копируются bodies, participant identities, evidence object keys или credentials. Public preconditions допускают только необходимые версии/состояния/эффективный outcome и число получателей.

`app/forum-control/complaint-command.server.ts` строго проверяет закрытый frozen projection, target/dependency keys и минимальную receipt каждого op. `request-store.server.ts` восстанавливает same-goal причинные изменения только по ранее committed immutable task rows с совпадающими manifest/coordinates/op/command/receipt и нативным event/entity/outcome. Notes после собственных Decisions разрешены; повторное initial decision/priority после resolution не допускается. Native same-value version increments не превращены в no-op.

Case operations конфликтуют по `case:<id>`. Automatic reset дополнительно читает `complaint-priority-settings:read`; weights write использует `complaint-priority-settings`. Shared read/read не запрещает независимый bulk двух Automatic resets; read/write конфликтует в обоих направлениях и требует same-goal causal order. Automatic commit удерживает settings row FOR SHARE до commit против параллельных native settings writes других администраторов.

Protected evidence metadata и web evidence access используют существующие канонические session/permission и Case/asset-membership проверки. H не копирует storage keys в inspection/receipt и не создаёт публичную ссылку на private bytes. Изменение/скрытие live source не ретаргетирует retained revision/evidence.

## Source-level author self-check

Просмотрен весь H diff: native transaction/replay/fanout/measure admission, read-only snapshot и privacy projection, strict prepared-step/receipt validators, causal reconstruction, register/claim/execute/status/replay/rollback/unknown paths, asymmetric dependency matching и actual web-route fixture delegation. G base сохранён; production ingress, Stage 6, схемы, зависимости, CI workflow и AI tracks не изменялись.

Выполнены только проверки исходников:

- TypeScript `createSourceFile` parsing: 18 изменённых/новых TS/TSX sources, 0 parse diagnostics.
- Проверка разрешения относительных imports этих sources: 0 отсутствующих targets; AST import-use inspection не нашла single-use imports.
- Python AST для browser driver: valid.
- `git diff --check`: clean.
- Сверены текущие официальные [Drizzle transactions](https://orm.drizzle.team/docs/transactions) и [node-postgres transactions](https://node-postgres.com/features/transactions), включая требование одного Client для всей транзакции; установленные Drizzle declarations просмотрены для same-client composition.

Это source inspection/parsing, **не compiler/typecheck/lint и не выполнение тестов**.

## Подготовленные сценарии

1. `app/forum-control/stage-h-contract.test.ts`: пять закрытых coordinate-only writes, native normalization, strict frozen projection/receipt rejection, settings read/write vs read/read independence, note→decision→resolved note и exact pending Appeal/effective outcome.
2. `tests/database/forum-control-stage-h.test.ts`: полный disposable migration chain, настоящий preflight→immutable artifacts→register/claim→native writer→published receipt; equal-state standalone native web-writer parity всех пяти ops и full complaint/notification snapshots; same-value priority/weights; immutable decisions; оба Appeal outcome; author=reporter dedup; replay с сохранением read_at; same-Case и weights→Automatic chains; независимый bulk после stale и skipped dependents; priority/settings ABA, intervening note/report/Appeal; rollback всех пяти ops вместе с receipt/event/fanout; revoked grant/expired delivery; digest binding; lost commit ACK и наблюдение исходного command без повторного fanout; evidence membership/permission и retained revision/attachments после live edit/hide.
3. `tests/browser/forum-control/{seed.ts,worker-entry.ts,check.py}`: существующий genuine OAuth/MCP→local private GitHub→built Worker→PG→published receipt path дополнен H; все пять реальных web actions делегируются `createApplication()`, также real participant Appeal action и denied protected evidence GET. Покрыты compound, resolved note, replay, immutable Decision, exact Appeal/effective outcome, weights version, stale/skip/independent bulk и отсутствие private payload в GitHub comments. H использует уже существующую свежую G OAuth session; native token/mint/refresh/final reset-verifier logic не изменён.

Новые browser markers:
`stage-h-native-compound-decisions-appeal-evidence-replay`,
`stage-h-native-web-parity-stale-independent-bulk`.

## Границы проверенного и следующий переход

**Информация не проверена:** compilation/typecheck/lint, builds, unit/database tests, CI, Chromium/connected acceptance, runtime timing/cost и deployed behavior. Лёва не запускал и не анализировал эти проверки. Наличие сценариев не доказывает их PASS; bytes настоящего R2 в этом fixture не проверяются.

Мире: выполнить полный bounded coordinator source review #415 на указанном exact head, включая H scope и blast radius существующих C–G task/receipt/OAuth/native Complaints paths. Только после завершения самостоятельной проверки без открытых findings запускать применимые CI/acceptance по актуальному main AGENTS.md. Подтверждённые current-H defects передать одним завершённым correction package. Stage I активировать отдельно только после H PASS. Промежуточный merge не выполнять. Из-за авторства Лёвы финальная независимая whole-feature проверка A–I требует другого назначенного reviewer.
