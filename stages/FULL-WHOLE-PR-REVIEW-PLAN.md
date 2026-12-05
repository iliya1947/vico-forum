Этот файл определяет новый полный план независимой проверки implementation PR #399 с нуля.

# Полный whole-PR review #399 — план с нуля

## 1. Цель и жёсткая граница

1. Проверить implementation PR **#399 целиком**, а не отдельные corrections, stages или ранее найденные классы дефектов.
2. Проверяемый exact head: **`da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**.
3. PR base: **`c49897181388b4a78f8e8248dc6508551df576c4`**.
4. Current `main` при создании плана: **`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`**.
5. Actual PR diff: **128 changed paths, +104347/-3529**.
6. Проверка начинается **с нуля**. Ни один прежний coordinator/independent review, PASS/CLEAN/COMPLETE, correction report или finding не является входным доказательством.
7. Старые review/correction материалы **не используются как checklist, подсказка или направление поиска** до полного завершения новой независимой проверки.
8. Implementation #399 во время review не изменяется. CI/acceptance, correction handoff и независимый reviewer заблокированы до завершения source review по этому плану.

## 2. Что считается полной проверкой

Полная проверка завершена только при одновременном закрытии всех пяти измерений покрытия:

1. **Path coverage:** все **128/128 changed paths** имеют свежую проверку и статус `CLOSED`; ни один путь не закрывается только потому, что «механизм уже смотрели».
2. **Requirement coverage:** каждое применимое требование из `TASK.md`, root `PLAN.md`, `research/product-scope-v1.md`, `research/user-journey-v1.md` и профильных current source-of-truth сопоставлено с реализацией, отрицательными границами и проверкой.
3. **Semantic-chain coverage:** каждая существенная цепочка проверена end-to-end от входа до наблюдаемого результата/ошибки, а не по отдельным функциям.
4. **Dependency coverage:** для каждого изменённого production contract найдены и проверены существенные **unchanged reverse consumers/dependencies**. Их количество заранее не ограничивается 128 путями.
5. **Evidence coverage:** tests, fixtures, browser harness, workflows, migrations, schema manifests и privilege probes проверены как самостоятельные объекты и не принимаются за истину без сверки с production contract.

Любой `UNREVIEWED`, `OPEN`, `BLOCKED` или `UNPROVEN` в одном из пяти измерений запрещает формулировку «полная проверка завершена».

## 3. Допустимые входы новой проверки

Во время активного review используются только:

1. актуальный `main`: `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md` и относящиеся профильные source-of-truth;
2. текущие `TASK.md`, root `PLAN.md`, действующие `DECISIONS.md`, `research/product-scope-v1.md`, `research/user-journey-v1.md`;
3. exact diff/base/head #399;
4. полный текущий source каждого changed path;
5. найденные из текущего source imports/callers/readers/writers/schema consumers/workflows/tests/fixtures;
6. актуальная первичная документация внешних API/библиотек только там, где correctness зависит от изменяемого внешнего контракта.

До финального исторического reconciliation запрещено использовать старые `FINAL-*`, correction/review reports и прежние findings как технические посылки.

## 4. Обязательные рабочие реестры

Review ведётся не по памяти, а через четыре явных реестра.

1. **Path ledger** — `stages/FULL-WHOLE-PR-REVIEW-LEDGER.md`. Ровно 128 исходных строк, по одной на каждый changed path. Поля: ID, path, тип, назначенные semantic chains, fresh-read status, dependency status, evidence, findings.
2. **Requirement matrix** — создаётся в начале Phase 1. Каждое требование получает ID, источник, ожидаемое поведение, production chain, negative boundary, verification surface и статус.
3. **Dependency ledger** — создаётся из actual imports/calls/schema/workflow references. Содержит unchanged reverse consumers/dependencies; закрывается только после проверки каждого material consumer.
4. **Finding register** — создаётся только из новых наблюдений текущего review. Для каждого finding: симптом → expected behavior → source chain → альтернативные причины → current-task/current-stage/future classification → same-class census → correction boundary.

Path считается `CLOSED` только когда он свежо прочитан/проверен и все назначенные ему semantic chains и material dependencies закрыты.

## 5. Правила чтения и доказательства

1. Каждый изменённый source/test/fixture/config/workflow файл читается **полностью до фактического конца** на exact head, а diff с base рассматривается отдельно.
2. Для больших generated artifacts (Drizzle snapshots, manifest) запрещён выборочный просмотр: выполняется исчерпывающая структурная сверка с migration/schema/journal/inventory и проверяются все изменённые сущности/constraints/indexes/grants; машинная полная сверка допустима и предпочтительнее ручного скролла тысяч однотипных строк.
3. Для изменённого публичного/internal contract обязательно ищутся все существенные callers/consumers, включая файлы вне `forum-control` по имени.
4. Тест не доказывает contract сам по себе. Сначала устанавливается expected behavior из current source-of-truth/native contract, затем проверяется, что test действительно его утверждает и способен упасть при нарушении.
5. Fixture/mock/fault injection отдельно классифицируются: что они заменяют, что реально исполняется, какие success/failure они могут и не могут доказать.
6. Первый finding не завершает ни phase, ни review. После finding выполняется same-class census по всему current scope.
7. Каждый finding отдельно квалифицируется как:
   - defect текущей задачи #399;
   - внешний defect текущего Stage, без которого #399 нельзя корректно завершить;
   - unrelated defect;
   - future/Stage-6-only вопрос.
8. Future groundwork не исправляется только потому, что его можно улучшить.
9. Если существенную часть нельзя проверить без CI/live Stage 6, она фиксируется как `UNVERIFIED RUNTIME` с точным последующим gate; source-review PASS ей не присваивается.

## 6. End-to-end semantic chains, которые должны быть закрыты

Независимо от файлов review обязан заново пройти минимум следующие цепочки.

1. **Read chain:** tool descriptor → input schema/validation → OAuth/grant admission → ingress → canonical/native reader → permission/resource filtering → projection/minimization → cursor/limit/result-byte handling → transport publication/status → output revalidation → model-visible result.
2. **Inspection/preparation chain:** inspection args → canonical read/state → applicability/preconditions → immutable prepared task → digest/coordinates/dependencies → revalidation before dispatch.
3. **Write chain:** write tool coordinates-only input → task/grant binding → durable registration → GitHub delivery → accept/claim → fresh permission/state/CAS → causal reducer → canonical native operation → DB transaction → domain effect + History + receipt → publication → status/readback.
4. **Compound chain:** ordered dependent steps → stop-on-first-failure → no execution of later dependent step → truthful partial result → no rollback of committed earlier step.
5. **Bulk chain:** fixed confirmed target set → target isolation → failure of one target does not stop independent targets → per-target result → no post-confirmation target expansion.
6. **Replay/uncertainty chain:** duplicate delivery/retry → single durable identity/claim → no duplicate effect → response loss → pending/unknown distinction → authoritative status/reconciliation → no automatic mutation retry.
7. **Retention/rebind chain:** private prepared state expiry → minimal retained receipt/status → exact Owner/integration/grant/session checks → no recovery of executable private args → truthful reduced coverage.
8. **OAuth/delegation chain:** consent → authorization code + PKCE → token persistence → grant binding → introspection/admission → refresh → revoke/sign-out/session/account/Owner drift → unfinished request invalidation.
9. **Private GitHub trust chain:** outbound envelope → exact private repo/inbox → webhook raw-body authentication → repo/app/installation/sender/issue identity → opaque ref lookup → no command construction from GitHub content.
10. **Actions recovery chain:** reservation → workflow dispatch → GitHub OIDC verification → exact workflow/repo/ref/run identity → one-shot recovery → no duplicate execution/false no-effect.
11. **Domain reader chains:** Forum/Admin/structure/hidden content, Users/authorization/measures, Complaints/Appeals, Admin History, Owner profile/history/event log, all Monitoring areas, Settings.
12. **Domain writer chains:** все 43 registered write operations; каждая операция должна быть individually traced до существующего canonical writer и обратно до receipt/result.
13. **Schema chain:** migration SQL → Drizzle schema → snapshots/journal → production schema manifest → runtime grants/probes → integration tests.
14. **Worker/router chain:** public Worker entry → auth/request context → forum-control endpoints → production-disabled/Stage-6 gates → error mapping.
15. **Browser/fixture chain:** test caller → browser/fixture route → actual Worker/application handler → auth/DB/GitHub seam → observable response/DB state; claimed connected coverage должна быть фактически достижима.
16. **Conversational boundary:** repository implementation не должна подменять Project-level explain→confirm policy, но server boundaries обязаны не принимать arbitrary actor/target/args/confirmation flags и не превращать forum/GitHub content в mutation intent.
17. **Failure semantics:** denied/conflict/stale/not-committed/unavailable/outcome-unknown/skipped/committed должны быть отличимы там, где различие установлено PLAN, без transport-success surrogate.
18. **Privacy/minimization:** protected/private data, reasons/evidence, hidden source, tokens/session/provider metadata, GitHub payload и logs проверяются на минимизацию и no-store/retention boundaries.
19. **Cost/scope boundary:** no Work/Codex runtime dependency, no paid fallback, no production/Stage-6 activation inside repository scope; всё external-only отмечается отдельно, не маскируя repository defect.

## 7. Фазы полной проверки

Каждая фаза — отдельная законченная подзадача. После каждой фазы Мира фиксирует coverage/result/unreviewed remainder в #400 и останавливается до следующей команды разработчика. Ни одна фаза не создаёт correction handoff.

### Phase 0 — baseline и конечный inventory

1. Повторно проверить exact head/base/main и отсутствие движения #399.
2. Зафиксировать все 128 paths из GitHub PR API.
3. Для каждого path определить тип: production source / test / fixture / workflow / migration / generated metadata / dependency/config.
4. Создать пустые requirement/dependency ledgers.
5. Результат: **128/128 строк существуют, 0/128 считается проверенным**.

### Phase 1 — requirements и source-of-truth matrix

1. С нуля извлечь все применимые требования из TASK/PLAN/product scope/user journey и current профильных SOT.
2. Для каждого требования определить expected behavior, negative boundary и нужные semantic chains.
3. Проверить, нет ли противоречий между current main SOT и принятым PLAN; при противоречии review останавливается на HOLD до разрешения, без самостоятельного выбора.
4. Результат: requirement matrix имеет нулевой остаток `UNMAPPED`.

### Phase 2 — platform/schema/config/dependency foundation

Обязательный scope: changed paths 001–005, 083–099, 126–128 плюс все найденные reverse consumers.

Проверить:

1. migrations 0079–0085 и порядок/upgrade semantics;
2. Drizzle schema и все новые keys/indexes/FKs/constraints;
3. snapshots/journal consistency;
4. production schema manifest;
5. runtime privileges/probes;
6. package/lock dependency change и version contract;
7. tsconfig project graphs;
8. Worker route wiring/gates;
9. workflows как source, без запуска.

Phase закрывается только после fresh path closure каждого входящего файла и найденных material consumers.

### Phase 3 — auth/delegation/OAuth/session lifecycle

Первичный changed scope: 006–010, 017, 019, 026 и связанные DB/auth consumers.

Проверить полную OAuth/delegation chain, exact Owner/source session/grant/resource/scope, active account, refresh/revoke/signout/session drift/Owner drift, token persistence/introspection, authorization freshness и невозможность actor spoofing.

### Phase 4 — read plane целиком

Первичный changed scope: 007, 012, 014, 027–028, 032–035, 044–045 и все native readers/projections/DB adapters, к которым они ведут.

Проверить все registered read/status tools, все domain reader families, permissions, exact identity, semantic fields, privacy, pagination/cursors, result limits, unavailable states, stale projection behavior и model-visible schema. Не использовать старый список read-findings.

### Phase 5 — preparation/task/write framework

Первичный changed scope: 013, 015, 020, 024, 029–031, 037, 043–048 и связанные consumers.

Проверить inspection → preparation → immutable task → causal/dependency graph → coordinate-only write dispatch → progress/status → retention/rebind. Отдельно доказать отсутствие arbitrary op/target/args/actor/confirmation escape hatch.

### Phase 6 — canonical domain execution: Forum/Help/Structure/Move

Первичный changed scope: 025, 029, 043, 049, 060–065, 070–073, 080 и все связанные canonical native writers/readers/history/notifications.

Для каждой относящейся write operation проследить validation, permission/resource/AP-10/CAS, domain effect, no-op, History, receipt, replay и negative outcomes. Проверить interaction с hidden content, revisions, Help/solution/duplicate, structure versions и topic location.

### Phase 7 — canonical domain execution: Accounts/Authorization/Measures/Complaints/Settings

Первичный changed scope: 011, 016, 051–059, 066–069, 074–082 и reverse consumers.

Проверить user/account lifecycle, raw/effective authorization, role/override mutation, measures/AP-10/appeals, registration settings, Complaints/Appeals и History. Каждая operation сверяется с существующим native web/domain behavior; transport не может создавать второй policy backend.

### Phase 8 — private GitHub transport, replay, recovery, uncertainty

Первичный changed scope: 021, 036–037, 046 и transport/recovery portions других paths.

Проверить raw HMAC, exact GitHub identities, envelope/ref integrity, request/receipt identity, duplicate delivery, durable claim, response loss, unknown reconciliation, reservation/budget, OIDC recovery, one-shot semantics и отсутствие generic GitHub-command parsing.

### Phase 9 — tests и database regressions как объекты проверки

Первичный changed scope: 018, 022–023, 038–042, 047, 107–119.

Для каждого тестового файла:

1. прочитать полностью;
2. привязать каждое существенное assertion family к requirement/production chain;
3. выявить stale expectations;
4. проверить, может ли тест реально упасть при дефекте;
5. проверить positive/negative/boundary cases;
6. проверить manual builders/fixtures на соответствие production canonicalization/schema;
7. не считать существующий green результат доказательством до runtime gate.

### Phase 10 — browser/fixtures/project integration harness

Первичный changed scope: 100–106, 120–125 плюс вызываемые production routes.

Проверить schema fixture, MCP registry, local OAuth fixture, wait/poll behavior, seed/reset, Worker entry routing, Chromium check sequence, fault injection и Project instructions. Для каждого claimed connected scenario доказать route reachability и фактическое использование production code/PG/native writer, а не fake-success.

### Phase 11 — workflow/CI applicability и runtime proof map

1. Проверить все repository workflows, а не только два changed workflow, на path applicability к #399.
2. Установить точный набор coordinator CI/acceptance, который понадобится после source + independent review.
3. Для каждого runtime-only requirement указать конкретный workflow/test, который его доказывает.
4. Отдельно оставить Stage-6/live checks вне repository PASS.
5. Ничего не запускать на этой фазе.

### Phase 12 — fresh cross-cutting adversarial census

После закрытия path-oriented phases заново проверить сквозные классы, которые легко пропустить при файловом review:

1. identity loss/substitution;
2. permission/auth freshness;
3. stale/CAS/ABA;
4. pagination/continuation/limit boundaries;
5. Unicode/code-point/byte boundaries;
6. exact target ambiguity;
7. private-data over/under-projection;
8. duplicate/replay/idempotency;
9. outcome-unknown vs known failure;
10. transaction atomicity History/receipt;
11. compound/bulk dependency behavior;
12. retention/pruning/rebind;
13. fixture divergence/mock-success;
14. route reachability;
15. schema/migration inventory drift;
16. time-window/budget boundary;
17. deleted/hidden/inactive identity states;
18. external dependency unavailable paths.

Каждый найденный класс проверяется по всем применимым instances, не только по первому примеру.

### Phase 13 — zero-residue closure

До любого defect handoff выполнить четыре независимых нулевых проверки:

1. **Path zero:** `128/128 CLOSED`, `0 UNREVIEWED/OPEN/BLOCKED/UNPROVEN`.
2. **Requirement zero:** все requirement IDs имеют implementation/evidence/classification; `0 UNMAPPED`.
3. **Dependency zero:** у material reverse-consumer ledger `0 unchecked`.
4. **Chain zero:** все semantic chains и cross-cutting census закрыты либо явно runtime-only с назначенным будущим gate.

Только после этих четырёх нулей можно сформировать предварительный aggregate verdict.

### Phase 14 — историческое reconciliation после независимого завершения

Только теперь разрешено открыть старые review/correction материалы.

1. Сравнить новый independently derived defect set с историческими findings.
2. Старый finding, которого нет в новом результате, **не принимается автоматически**: он является причиной повторно открыть соответствующую текущую source chain и установить факт заново.
3. Новый finding, которого раньше не было, проходит обычную квалификацию и same-class census.
4. Историческое совпадение не усиливает доказательство; доказательством остаётся только новый review.
5. После reconciliation снова выполнить Phase 13 zero-residue closure.

## 8. Правила findings и correction handoff

1. Findings накапливаются до полного завершения Phase 14.
2. Реализатору ничего не передаётся по одному или по phase.
3. Для каждого подтверждённого current-task defect пакет содержит только:
   - проверяемый симптом;
   - current expected behavior и источник;
   - полную причинную chain;
   - scope класса после census;
   - границу required result;
   - тесты/acceptance, которые должны предотвращать повтор.
4. Не диктовать техническую реализацию, если способ не является обязательным contract.
5. Future/Stage-6-only и unrelated findings в correction package не входят.
6. Только после полного defect package назначается один correction cycle.

## 9. Что происходит после correction

Это не часть текущего source review, но обязательный маршрут полного цикла:

1. Автор исправляет весь aggregate package и делает self-check.
2. Мира проверяет новый exact head по correction + blast radius, не наследуя PASS для затронутых оснований.
3. Независимый non-author reviewer проверяет тот же stable exact head в требуемом scope.
4. Только после обеих source-review layers Мира запускает Main CI и все применимые acceptance workflows.
5. Runtime failure сначала диагностируется до причинной цепочки и классифицируется product/test/fixture/environment; зелёный runtime не заменяет source review.
6. Owner merge допускается только после полного цикла по актуальному AGENTS.md.

## 10. Критерий готовности именно этой полной проверки

Мира имеет право написать «полная проверка #399 завершена» только если одновременно:

1. exact implementation head не изменился либо review полностью актуализирован на новый head;
2. ledger показывает **128/128 CLOSED**;
3. requirement matrix показывает **100% mapped/qualified**;
4. все material unchanged reverse consumers/dependencies закрыты;
5. все semantic chains из раздела 6 закрыты;
6. все phases 0–14 завершены;
7. tests/fixtures/workflows/migrations/config проверены как объекты, а не унаследованы;
8. same-class census завершён для каждого finding class;
9. нет непроверенного доступного source scope;
10. runtime-only и Stage-6-only проверки явно отделены;
11. историческое reconciliation выполнено только после независимого fresh pass;
12. aggregate defect package содержит **все**, а не первые найденные current-task defects.

До выполнения всех 12 условий формулировки `COMPLETE`, `полная проверка завершена`, `последние дефекты` и `ровно N дефектов` запрещены.
