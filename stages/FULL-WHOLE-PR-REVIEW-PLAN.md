Этот файл задаёт новый полный review-план реализации ChatGPT-control #399 с нуля.

# #399 — полный whole-PR review с нуля

Дата перезапуска: 2026-12-05.

## 0. Цель проверки

Доказать на одном stable exact head, что вся реализация #399 соответствует актуальной задаче ChatGPT-control, продуктовому scope v1, принятому техническому плану, текущим source-of-truth проекта и действующим границам Stage — либо собрать полный подтверждённый набор дефектов текущей задачи.

Это первая проверка #399, которую разрешено считать настоящей полной проверкой. Результатов прошлой проверки не существует: прежние PASS/CLEAN, findings, corrections, coverage claims и любые выводы не являются результатами проверки, доказательствами, baseline, checklist или ориентиром. Они представляют только исторические записи некачественных/неполных попыток и не участвуют в новом review.

## 1. Зафиксированный исходный baseline

На момент создания плана:

- implementation PR: #399;
- head: `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`;
- branch: `feature/chatgpt-forum-control`;
- PR metadata: 568 commits, 128 changed paths;
- recorded PR base SHA: `c49897181388b4a78f8e8248dc6508551df576c4`;
- наблюдаемый current `main`: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Это только исходная запись. Перед фактическим review P0 обязан заново проверить head, current main, changed-path inventory и merge/base relation. Если head изменился до начала P0, baseline пересобирается; старый head не проверяется.

Текущий changed-path inventory:

- 38 — `app/forum-control/*`;
- 7 — прочие `app/*`;
- 32 — `db/*`;
- 15 — migrations/Drizzle metadata;
- 7 — browser forum-control;
- 13 — database tests;
- 6 — fixtures;
- 5 — GitHub workflows/scripts/schema manifest;
- 4 — package/lock/tsconfig;
- 1 — `workers/app.ts`;
- итого 128.

Полный пофайловый inventory хранится в `stages/FULL-WHOLE-PR-REVIEW-LEDGER.md`.

## 2. Неподлежащие сокращению правила review

1. Каждый блок продолжается столько сообщений и проходов, сколько нужно для фактического 100% закрытия его конечного inventory. Один ответ не является единицей завершения.
2. Нельзя переходить к следующему блоку, пока в текущем остаётся доступная обязательная непроверенная часть.
3. Первый finding не завершает блок. После finding проверяется весь оставшийся scope и все относящиеся экземпляры найденного класса.
4. Каждый существенный source-файл и документ читается до фактического конца до закрытия относящегося к нему пункта.
5. 128 changed paths — обязательный coverage-control, но не определение scope. Scope строится от требований, функциональных цепочек, зависимостей и current Stage.
6. Для каждого changed path проверяются не только строки diff, но роль файла в цепочке, входы/выходы, direct dependencies, material reverse consumers, связанные tests/fixtures и current-main drift.
7. Тест не считается истиной только потому, что он проходит. Проверяется актуальность expectation относительно source-of-truth и реального current contract; устаревший тест исправляется как тест, а не заставляет менять корректный product code.
8. Mock/fake/fixture не считается доказательством production/domain behavior, если он сам задаёт ожидаемый success. Проверяется, какую реальную границу он способен доказать.
9. Любой finding до исправления квалифицируется: current-task defect / внешний дефект текущего Stage, без которого задачу нельзя завершить / future or Stage-6-only. Задел на будущее сам по себе не исправляется.
10. До завершения P16 никакой correction package не передаётся.
11. До завершения whole-feature source review и последующей независимой проверки CI/acceptance не запускаются.
12. Исторические review/finding/correction материалы #400 никогда не считаются результатами прошлой проверки. До P16 они вообще не используются. После P16 их можно открыть только как исторические записи для журналирования ошибок процесса; они не становятся evidence, checklist, baseline или подтверждением нового verdict.
13. После correction могут повторно использоваться только доказательства, полученные в ЭТОМ новом проходе, и только после подтверждения неизменности их оснований по AGENTS.md. Всё, что было до этого перезапуска, доказательством не становится.
14. PASS запрещён при любой обязательной непроверенной части, открытом current-task finding, неразрешённой противоречивой source-of-truth границе или непройденном обязательном runtime gate.

## 3. Формат доказательства каждого блока

Для каждого закрываемого элемента в ledger фиксируется:

- объект проверки;
- применимое требование/контракт;
- метод;
- фактический результат;
- конкретное основание: source path/symbol/test/runtime evidence;
- direct dependencies;
- material reverse consumers;
- негативные/граничные сценарии;
- относящийся same-class census;
- что осталось непроверенным.

Статус `CLOSED` допустим только когда последний пункт равен `none` для доступной source-проверки либо явно вынесен в разрешённый runtime/Stage-6 gate.

# 4. Блоки полного review

## P0 — stable baseline и конечный inventory

Проверить заново:

1. exact #399 head и неизменность head на время блока;
2. current main и merge/base relation;
3. полный 128-path changed inventory;
4. полный diff/commit metadata;
5. классификацию каждого changed path;
6. отсутствие changed paths вне ledger;
7. создать пустые requirement, chain, reverse-consumer и runtime-gate ledgers.

P0 не даёт product/source verdict и не закрывает ни один changed path.

**Выход P0:** finite baseline зафиксирован; 128/128 путей присутствуют; все последующие ledgers существуют и пусты/OPEN.

## P1 — требования и source-of-truth

Полностью прочитать и извлечь проверяемые требования минимум из:

1. актуальных `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, применимого `ROADMAP.md`;
2. #400 `TASK.md`, `PLAN.md`, `DECISIONS.md`;
3. `research/product-scope-v1.md`, `research/user-journey-v1.md`;
4. актуальных domain source-of-truth, на которые реально опирается #399: authorization, Admin, Super-admin, Settings, Complaints и любые дополнительные документы, обнаруженные по фактическим зависимостям;
5. current Stage boundaries и Stage-6 exclusions.

Каждое требование получает ID и связывается с одной или несколькими функциональными цепочками. Отдельно фиксируются исключённые/future/Stage-6-only свойства.

**Выход P1:** каждое утверждённое требование и запрет имеет строку в requirement ledger; нет неразобранных ссылок на source-of-truth.

## P2 — архитектурная топология и reverse-consumer inventory

По фактическому коду построить заново:

1. entrypoints Worker/MCP/OAuth/GitHub;
2. tool registries и schemas;
3. read path до canonical reader/DB;
4. inspection/preflight/prepare path;
5. write path до canonical writer/transaction/History/notification/receipt;
6. task/progress/replay/reconciliation path;
7. auth/session/grant/Owner/AccountState path;
8. GitHub webhook/recovery/OIDC path;
9. schema/migration/runtime privilege path;
10. test/fixture/workflow path.

Для каждого изменённого публичного/общего symbol найти material reverse consumers по всему repository, а не только в 128 changed paths. Незатронутые reverse consumers добавляются отдельными строками ledger и обязаны быть проверены до P15.

**Выход P2:** конечный graph функциональных цепочек и конечный reverse-consumer inventory.

## P3 — закрытый tool/protocol registry

С нуля вывести фактический inventory tools из текущего source; старые цифры не использовать.

Для каждого tool проверить:

1. наличие в утверждённом product scope;
2. отсутствие unsupported/generic escape hatch;
3. точную input/output schema и отказ неизвестных полей;
4. operation/target identity;
5. bigint/version/cursor canonicalization;
6. read/write annotation/effect semantics;
7. request/task/command correlation;
8. отсутствие model-controlled actor/permission/confirmation;
9. schema ↔ dispatcher ↔ implementation ↔ test correspondence.

Также провести отрицательный census неизвестных tools, arbitrary SQL/shell/fetch/proxy и unsupported operations.

**Выход P3:** registry 100% сопоставлен с scope и кодом; каждая registry entry закрыта.

## P4 — весь read contour

Проверить каждую read capability из product scope, не по примерам, а по полному fresh registry:

1. Forum/Admin/structure/topic/post/current actions;
2. moderation: visibility queue/inspection, Help/Attention/Security/attachment evidence;
3. Users/profile/authorization/measures/private Owner projections;
4. Complaints queue/review/reports/notes/evidence/history/appeals/priorities;
5. Admin History, Super-admin Overview, все реализованные Monitoring areas, scoped History/Event log;
6. registration/authorization settings;
7. Infrastructure только в допустимой текущей projection.

Для каждого reader пройти `tool schema → ingress → authorization → canonical reader → DB/native source → projection → limits/cursor → wire result`.

Обязательно проверить:

- все разрешённые semantic fields и отсутствие запрещённых;
- permission/resource freshness;
- target/filter/cursor binding;
- native pagination, empty/end pages, malformed cursor;
- partial/degraded monitoring coverage;
- hidden/deleted/private identities;
- no side effects: read-state/presence/heartbeat/reviewer activity;
- минимизацию приватных данных;
- same-class field-loss/field-leak census по ВСЕМ projections.

**Выход P4:** закрыт каждый read tool и каждый product read requirement.

## P5 — inspection, preflight и immutable task preparation

Проверить весь путь до mutation без эффекта:

1. inspection operation registry;
2. target resolution и ambiguity rejection;
3. exact parameters/reasons/outcomes;
4. current versions/CAS/preconditions;
5. consequences/high-impact metadata;
6. immutable task manifest;
7. task/target/step identity;
8. deduplication и full target set closure;
9. manifest digest;
10. expiry/retention;
11. отсутствие mutation side effects;
12. невозможность расширить/заменить target/args после подготовки;
13. связь causal steps с ожидаемым postcondition предыдущего шага.

**Выход P5:** каждый write из scope имеет корректный pre-effect path, а prepare path не может выполнить write.

## P6 — все canonical writes и web/domain parity

Свежим census из registry проверить КАЖДУЮ write operation по семьям:

1. Forum/topic/post/visibility/source-locale;
2. Help/duplicate/review/appeal terminal outcomes;
3. structure/category/section/topic Move;
4. authorization roles/grants/assignment/overrides;
5. measures/appeals/account deactivation;
6. registration flags;
7. Complaints priority/note/decision/appeal/global weights.

Для каждой операции пройти `prepared step → dispatch → fresh admission → native lock/precondition → canonical writer → DB effect → native History/event/notification → receipt/progress`.

Сравнить с существующим web/domain path на равном исходном состоянии:

- permissions и exact Owner-only границы;
- active AccountState;
- AP-10/hierarchy/issuer floor;
- reserved Help/hidden resource rules;
- CAS/version/A→B→A;
- no-op semantics;
- exact History/effect/notification parity;
- rollback при History/effect failure;
- target/result identity.

**Выход P6:** все фактические write entries закрыты; нет operation без canonical parity evidence.

## P7 — compound/bulk, causal ordering, receipts и reconciliation

Проверить как отдельный контур:

1. one-step task;
2. compound success;
3. compound stop-on-first-failure;
4. committed partial result без rollback;
5. bulk independent targets continue;
6. compound target внутри bulk;
7. immutable fixed target set;
8. no new target after confirmation;
9. causal postcondition links;
10. external interference between steps;
11. durable task progress;
12. duplicate request/delivery/command;
13. stable command identity;
14. committed/denied/conflict/stale/unavailable/outcome-unknown/skipped;
15. unknown after possible commit;
16. receipt publication independent from domain effect;
17. status lookup/rebind/recovery;
18. expiry and retained minimal receipt;
19. replay after manifest/private detail expiry;
20. reconciliation must not create a second effect.

Для каждого terminal/non-terminal status проверить model-facing target/op identity и честность результата.

**Выход P7:** все orchestration/replay/result semantics доказаны на source level.

## P8 — OAuth, session, delegation и authorization lifecycle

Проверить полную цепочку:

1. Better Auth integration и pinned compatible dependency;
2. exact server-bound Owner;
3. active account;
4. source session;
5. OAuth Authorization Code + PKCE boundary, scopes/audience/resource;
6. persisted grant/client binding;
7. refresh/revoke/sign-out/session replacement;
8. read-only vs write scope;
9. grant/session/Owner recheck на registration, execution, status/result;
10. stale/revoked grant blocks unfinished work;
11. same Owner rebind допускает только разрешённую receipt recovery;
12. чужой user/session/audience/client/repository не получает доступ;
13. no token/cookie/secret leakage.

Stage-6-only live Site/account behavior фиксируется отдельно и не превращается в current correction без current repository defect.

**Выход P8:** все доступные repository/local auth invariants закрыты; внешние gates явно отделены.

## P9 — GitHub transport, webhook и recovery

Проверить:

1. request/receipt envelope minimization;
2. private repository/issue identity;
3. GitHub App numeric repo/app/installation/author checks;
4. HMAC raw-body verification;
5. accepted event type;
6. registered ref before execution;
7. no command/args/actor from issue text;
8. race create-comment ↔ webhook;
9. duplicate/comment replay;
10. receipt publication;
11. lost response/search recovery;
12. optional Actions recovery admission;
13. OIDC issuer/audience/repo/workflow/ref/event verification;
14. runner permissions;
15. no DB/forum credential in runner;
16. single-claim execution;
17. delivery loss before start vs after start;
18. recovery cannot retry possible committed mutation.

**Выход P9:** транспорт не может создать authority/effect из недоверенного содержимого и корректно сохраняет unknown/replay semantics.

## P10 — schema, migrations, transactions, locks и retention

Полностью проверить все 0079–0085 SQL и metadata плюс schema consumers:

1. migration ordering/journal/snapshots;
2. clean-install compatibility;
3. upgrade from accepted previous schema;
4. PK/FK/unique/check/index semantics;
5. request/task/grant/receipt/replay storage;
6. 5m/24h/30d retention semantics;
7. reserve/budget persistence;
8. transaction boundaries;
9. lock order;
10. write effect + History + receipt/progress atomicity;
11. rollback behavior;
12. concurrent duplicate/admission/claim;
13. authorization mutation serialization;
14. command identity uniqueness;
15. runtime privilege/schema manifest consumers;
16. current-main migration inventory consumers.

**Выход P10:** schema/migration path и все material consumers закрыты.

## P11 — security, privacy и untrusted-content isolation

Проверить full data-flow:

1. forum content, complaint text, notes, evidence metadata, History and GitHub text remain data;
2. no prompt/forum/GitHub content chooses command, actor, permission, target expansion or confirmation;
3. no arbitrary HTML/Markdown execution in control path;
4. canonical Vico links only where required;
5. protected projection least-data;
6. secrets/tokens/hashes/provider payload/storage keys absent from tool/GitHub/log envelopes;
7. `private, no-store` where required;
8. error responses do not leak private state;
9. status/recovery does not bypass current permission;
10. production ingress remains structurally disabled before Stage 6.

**Выход P11:** every ingress/egress trust boundary accounted for.

## P12 — bounds, pagination, budgets, deadlines и $0 boundary

Проверить фактические limits от source и current platform-dependent assumptions separately:

1. page/result caps for every reader;
2. cursor and filter binding;
3. bounded task/target/step sizes;
4. GitHub subrequest ceilings;
5. DB statement/request budgets;
6. poll/recovery deadlines;
7. timeout races and late resolution/rejection;
8. hard-stop before overspend;
9. optional Actions disabled when zero-cost bound cannot be guaranteed;
10. no background poller/scheduler in v1;
11. no accidental provider/R2/Queue activation;
12. local evidence vs Stage-6 external quota/account evidence.

Изменяемые внешние лимиты проверяются по актуальной первичной документации только когда они материальны для current conclusion.

**Выход P12:** repository limits internally coherent; external unknowns explicitly isolated.

## P13 — tests и fixtures: полнота и актуальность

Провести fresh inventory всех:

1. changed unit/contract tests;
2. changed database tests;
3. changed browser/connected tests;
4. changed fixtures;
5. unchanged tests that consume changed public/shared behavior.

Для каждого теста установить:

- какое current требование он доказывает;
- способен ли он упасть при нарушении этого требования;
- не задаёт ли fixture сам ожидаемый success;
- использует ли real canonical writer/reader там, где claim именно про domain behavior;
- не устарела ли expectation;
- не ослаблена ли negative assertion;
- не скрывает ли fail-fast независимые later scenarios;
- не расходится ли test transport/router с production topology.

Отдельно census manual persisted manifests, ordered inventories, route fixtures, schema counts и copied projections.

**Выход P13:** каждый current requirement имеет достаточную проверку либо явный gap; stale/false-positive tests квалифицированы.

## P14 — workflows, build, CI/acceptance applicability без запуска

С нуля inventory всех repository workflows и path filters, применимых к #399. Проверить changed:

- `.github/workflows/forum-control-browser.yml`;
- `.github/workflows/forum-control-recovery.yml`;
- runtime privilege scripts;
- production schema manifest;
- package/lock;
- Cloudflare/node tsconfig;
- Worker composition.

Для каждого применимого runtime gate определить:

1. что именно он доказывает;
2. какой exact head должен запускать;
3. prerequisites/fixtures;
4. path-filter applicability;
5. какие claims он НЕ доказывает;
6. какой failure требует source diagnosis, а не автоматического product change.

Ничего не запускать в P14.

**Выход P14:** finite runtime-gate matrix готова для P18.

## P15 — whole-feature seam matrix, current-main drift и 128/128 closure

До любых aggregate выводов пройти все cross-boundary seams:

1. Project policy ↔ tool contract;
2. OAuth ↔ Worker ingress;
3. ingress ↔ request store ↔ GitHub envelope;
4. webhook ↔ registered request ↔ execution claim;
5. read registry ↔ canonical reader ↔ projection;
6. inspection ↔ prepared task ↔ write tool;
7. causal preparation ↔ native writer;
8. native writer ↔ History/notification ↔ receipt;
9. task progress ↔ status/rebind/recovery;
10. webhook ↔ optional Actions recovery;
11. schema ↔ migrations ↔ runtime privileges;
12. fixture/router ↔ production composition;
13. feature head ↔ current main changes since original base.

Затем закрыть changed-path ledger:

- 128/128 EOF-read;
- 128/128 requirement-role mapped;
- 128/128 dependencies checked;
- 128/128 tests/fixtures/current-main impact checked;
- all material reverse consumers CLOSED.

Если хотя бы одна строка OPEN — P15 не завершён.

**Выход P15:** source coverage доказан не словами, а закрытыми finite ledgers.

## P16 — aggregate qualification и только затем correction package

После P0–P15:

1. собрать все fresh observations;
2. для каждого доказать причинную цепочку;
3. квалифицировать current-task / external-current-Stage blocker / future-Stage6-only / non-defect;
4. для каждого подтверждённого класса выполнить final same-class census по всему scope;
5. проверить противоречия между findings;
6. заморозить aggregate finding set;
7. только теперь разрешено открыть старую историю review/finding для сравнения и журналирования;
8. если current-task findings есть — сформировать ОДИН aggregate correction package;
9. если current-task findings нет — переход к independent review без correction.

**Выход P16:** либо один полный correction package, либо SOURCE-CLEAN whole-feature verdict. Никаких «нашла первый — передала».

## P17 — correction verification на новом stable head

Если была correction:

1. автор делает self-check всего пакета;
2. Мира фиксирует новый exact head и сравнивает с проверенным P16 head;
3. определяет полный blast radius: direct/reverse dependencies, shared mechanisms, tests/fixtures, current-main relation;
4. перепроверяет каждый finding;
5. перепроверяет все затронутые requirements и seams;
6. делает same-class census для новых/изменённых классов;
7. проверяет вновь выявленные проблемы до конца, не формируя следующий пакет преждевременно.

Использовать можно только доказательства этого нового review, чьи основания доказанно не изменились.

Если correction выявила новую причину сомневаться в ранее закрытом блоке, блок открывается снова полностью в затронутом объёме.

**Выход P17:** stable corrected head SOURCE-CLEAN либо новый полный aggregate package после исчерпания blast radius.

## P18 — независимая проверка → CI → acceptance → final verdict

На stable SOURCE-CLEAN head:

1. независимый reviewer, не участвовавший в реализации проверяемых изменений, выполняет собственный whole-feature review того же scope/head;
2. при finding возвращаемся в correction cycle; CI не запускается;
3. только после independent CLEAN Мира запускает применимый main CI на том же exact head;
4. любой red диагностируется до классификации как product/test/fixture/environment issue;
5. после CI SUCCESS и повторной проверки exact head Мира запускает применимый browser/connected acceptance;
6. проверить все applicable runs, а не только основной workflow;
7. Stage-6-only live Site/OAuth/account/deployed проверки остаются явно `НЕ ПРОВЕРЕНО` до отдельного разрешения и не маскируются repository PASS;
8. final current-task PASS допустим только если все обязательные repository/local gates закрыты и нет блокирующего external gate для именно текущего результата;
9. после PASS — docs closeout отдельным PR и только затем owner merge route по AGENTS.md.

# 5. Условие «полная проверка завершена»

Фраза «полная проверка #399 завершена» разрешена только при одновременном выполнении:

1. P0–P16 CLOSED;
2. 128/128 changed paths CLOSED;
3. 100% requirement ledger CLOSED либо явно вынесено в разрешённый Stage-6 gate;
4. 100% functional-chain ledger CLOSED;
5. 100% material reverse-consumer ledger CLOSED;
6. all current-task findings либо отсутствуют, либо исправлены и P17 CLOSED;
7. independent whole-feature review CLEAN;
8. применимый CI SUCCESS;
9. применимый acceptance SUCCESS;
10. нет обязательных непроверенных частей текущего scope.

До этого статус только `IN PROGRESS/HOLD`.

# 6. Рабочий ритм

По правилу проекта после завершения каждого P-блока Мира кратко фиксирует результат в #400 и останавливается. Следующий блок начинается только после явной команды владельца; сообщение `...` означает продолжить следующий очевидный блок.

Внутри одного P-блока остановка по количеству сообщений запрещена: если блок не закрыт на 100%, следующий ответ продолжает тот же блок.
