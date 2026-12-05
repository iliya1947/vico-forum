# Полный план повторной whole-feature проверки #373

Этот файл задаёт новый полный план проверки implementation PR #373 после признания преждевременного вывода о завершённом review.

## 1. Объект и цель

Implementation PR: **#373**  
Проверяемый stable exact head на момент составления плана:  
`9206ffe586479c1149f4409e4222490507a78136`

Current main на момент baseline-сверки:  
`a990bff7d1f41933733c8d6cbcee2d66f7286b6d`

Текущий compare `main...head`:
- status: `diverged`;
- #373 ahead of current main: **462 commits**;
- #373 behind current main: **15 commits**;
- merge base: `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`;
- PR metadata: **295 changed files**, +27,722 / -3,479.

Старая карта `WHOLE-FEATURE-COORDINATOR-COVERAGE.md` фиксировала 250 commits, а текущий compare с движущимся `main` показывает 462 ahead commits. Это **не означает изменение проверяемого exact head**: head #373 остаётся `9206ffe586479c1149f4409e4222490507a78136`, а relative commit count может меняться при изменении базы/merge-base. Поэтому прежние B1–B13 **не удаляются и не объявляются ложными**: они остаются результатами прошлой проверки. Но новая полная проверка R0–R18 выполняется **независимо**. Старые B1–B13 не засчитываются как выполненные пункты нового R0–R18, не закрывают проверки внутри R-блоков и не используются как доказательство нового verdict. Их разрешено читать только как историю ранее найденных рисков/finding'ов, чтобы целенаправленно проверить известные классы проблем повторно.

Цель новой проверки: получить доказуемый verdict по **всему P0–P5**, всему фактическому diff #373, всем затронутым production seams, всем требованиям PLAN и всем применимым тестам/fixtures на одном exact head.

## 2. Что означает «полная проверка» в этом плане

Проверка считается полной только если одновременно выполнены все условия:

1. Зафиксирован exact head и проверена актуальность current main/source-of-truth.
2. Все требования TASK/PLAN P0–P5 превращены в конечный traceability census без непокрытых требований.
3. Весь фактический diff классифицирован и покрыт хотя бы одним смысловым блоком.
4. Проверены все текущие route/action/control/capability/resource families, а не выборочные примеры.
5. Проверены все затронутые тесты и fixtures на актуальность и способность обнаруживать реальный отказ.
6. Первый finding не останавливает блок или общий проход.
7. Для каждого нового класса дефекта выполнен census всех его текущих экземпляров.
8. Каждый finding классифицирован: current-task defect / посторонний current-Stage defect / future work.
9. Будущий scope сам по себе не исправляется.
10. После source review проводится reverse-consumer/cross-block проход.
11. Все недоступные проверки явно перечислены и не получают PASS.
12. Correction handoff возможен только после завершения **всего** доступного прохода и формируется одним пакетом.
13. После correction выполняется corrected-head review по blast radius; прежние результаты переиспользуются только там, где подтверждена неизменность оснований.
14. Independent review и coordinator CI/browser acceptance идут только в порядке AGENTS.md.

## 3. Авторитетные источники

Для каждого существенного вывода применяются:

1. актуальный `main/AGENTS.md`;
2. `RULES.md` служебного PR;
3. `TASK.md`;
4. этот план проверки;
5. канонический `PLAN.md`;
6. `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`;
7. `docs/UI_UX_PASS.md` в части progress preview и текущего UI/UX Stage;
8. фактический #373 exact diff, route tree, production consumers, тесты и workflows.

При противоречии — остановить затронутый вывод и зафиксировать противоречие, а не выбирать удобную трактовку.

## 4. Формат evidence для каждого блока

Каждый блок R0–R18 записывается отдельно и обязан содержать:

1. exact head;
2. объект проверки;
3. полный список/census проверенных элементов и итоговое количество;
4. метод проверки;
5. фактические основания;
6. confirmed findings;
7. same-class census для каждого найденного класса;
8. что проверено отрицательными/граничными сценариями;
9. актуальность относящихся тестов/fixtures;
10. классификацию finding по Stage/scope;
11. недоступные проверки;
12. итог блока: PASS / HOLD / BLOCKED.

Нельзя писать `PASS`, если census не сошёлся или остаётся неизвестная обязательная часть.

## 5. Правила прохождения

### Полное завершение каждого R-блока

Каждый R-блок выполняется как неделимая проверочная подзадача до полного покрытия собственного scope.

1. Нельзя переходить к следующему R-блоку, пока текущий не проверен полностью.
2. Если одного ответа/сеанса недостаточно, работа продолжается в следующих сообщениях **внутри того же R-блока**.
3. Любой промежуточный результат — только checkpoint; он не является PASS/HOLD завершённого блока.
4. Перед завершением блока нужно убедиться, что покрыты все его подпункты, census сошёлся, same-class проверки завершены, findings классифицированы, а непроверенное явно перечислено.
5. Только после полного завершения блока фиксируется его итоговый verdict и работа останавливается перед следующим R-блоком до отдельной команды разработчика.
6. Нельзя «добрать остатки позже» после перехода к следующему R-блоку. Если обнаружен пропуск в уже закрытом блоке до финального whole-feature verdict, блок снова открывается и доводится до полного покрытия.


1. Проверка идёт на одном stable exact head. Если implementation head изменился — остановить проход и определить по AGENTS.md, какие результаты можно сохранить, а какие нужно повторить.
2. Старые B/R файлы не считаются результатами полной проверки и не засчитываются как evidence нового R0–R18. Их допустимо использовать только как исторические заметки о ранее просмотренных местах и найденных дефектах. Каждый R-блок новой проверки должен получить собственное новое evidence на проверяемом exact head.
3. Исправления во время review не выполняются.
4. Найденный дефект не передаётся реализатору до завершения всех R0–R18, кроме случая, когда он объективно делает дальнейшую проверку невозможной; даже тогда остальные независимые блоки продолжаются.
5. Не запускать coordinator CI/acceptance до independent PASS на том же exact head.
6. Не проверять future Stage как будто он уже обязан быть реализован.
7. Не считать green test доказательством, пока не установлено, что assertion действительно связан с требуемым поведением.

---

# 6. Полный конечный проход

## R0 — Baseline, head freeze и расхождение с main

Проверить:
- точный head #373;
- текущий main и merge base;
- полный commit/file/addition/deletion census;
- main-only изменения после merge base;
- изменились ли TASK/PLAN/source-of-truth/production contracts;
- нет ли уже включённых в main аналогичных или конфликтующих изменений;
- нет ли stale branch assumptions.

Выход: новый baseline для полного независимого R0–R18. Никакие старые B1–B13 не считаются результатами полной проверки и не засчитываются как выполненная часть последующих R1–R18.

## R1 — Requirements traceability: TASK + PLAN P0–P5

Построить конечную матрицу требований:
- TASK goal/completion;
- PLAN §§2–18;
- P0, P1, P2, P3, P4, P5 gates;
- обязательные cross-cutting свойства;
- explicit non-goals;
- UI/UX preview contract.

Для каждого требования указать:
- код/механизм, который его реализует;
- тест/evidence;
- блок проверки R2–R18;
- runtime-only ли это требование.

Нулевой допустимый остаток: требований без владельца проверки быть не должно.

## R2 — Полный diff census и архитектурная граница

Классифицировать все **295 changed files**:
- preview runtime/build/controller;
- production shared seams;
- routes;
- domain/application modules;
- DB-neutral extracted contracts/errors;
- tests;
- workflows/scripts;
- deletions старого preview layer.

Проверить:
- каждый changed file относится к цели #373;
- нет незаявленного product/domain расширения;
- нет второго backend/product layer;
- нет случайных production behavior changes;
- удалённый старый preview не оставил consumers/imports/dead contracts;
- shared seam действительно минимален и нужен preview.

Census обязан сходиться с GitHub changed-file list.

## R3 — Generated routes, route modules и Framework/Data Router adaptation

Проверить всё дерево `app/routes.ts`:
- все route IDs;
- path/index/pathless/wildcard/caseSensitive;
- module resolution;
- Component/default/ErrorBoundary;
- loader/action/clientLoader/clientAction;
- middleware;
- shouldRevalidate/handle/meta/links и другие поддерживаемые exports;
- unsupported runtime exports fail closed;
- params/request/context normalization;
- client↔server invocation ровно один раз;
- thrown Response/redirect/error semantics;
- root/document behavior;
- route IDs для `useMatches/useRouteLoaderData`.

Отдельно: browser import graph, server-only constructors, error-class identity, отсутствие реального DB/Worker/provider bootstrap.

## R4 — URL/address boundary, Pages codec и history

Полный census всех способов получить/использовать адрес:
- React Router Link/NavLink;
- Form/fetcher action targets;
- relative links;
- native anchors;
- reloadDocument;
- copy/open/new-tab/share;
- redirects;
- resource/download/external/mailto;
- wildcard/not-found;
- query/hash;
- locale;
- Pages project subpath;
- controller parameters/build key.

Проверить round-trip, strict parsing, malformed/duplicate fields, deep link, refresh, Back/Forward/BFCache, stale history race и синхронизацию controller↔virtual path.

## R5 — Local HTTP, Static Handler, fetch и XHR

Проверить все классы application requests:
- method, query, headers, body, FormData, File;
- Origin/same-origin;
- screen vs resource route;
- middleware;
- status/headers/body;
- plain value/Data/Response/thrown Response/errors;
- redirects и redirect-loop boundary;
- 404/405/HEAD/204;
- abort/signal;
- stale-generation fencing;
- unknown internal API fail closed;
- native external delegation allowlist.

XHR отдельно:
- open;
- request headers;
- send;
- upload progress;
- response/status;
- load/error/abort;
- cancellation;
- отсутствие обхода local transport.

## R6 — Runtime lifecycle, isolation и controller

Проверить:
- transport ставится до auth/product imports;
- wrapper не наслаивается при StrictMode/remount;
- dispose восстанавливает только свой transport;
- generation fencing;
- request/timer/subscription/object-URL cleanup;
- reset;
- actor switch;
- scenario switch;
- locale/theme/viewport;
- iframe/controller origin/source boundary;
- stale private data;
- preview-specific storage keys;
- controller не подменяет ownership/permissions/action result.

## R7 — Fixture database, identity и consistency

Полный census raw fixture domains из PLAN §10:
- identities/sessions/auth methods;
- roles/grants/assignments/overrides/Owner;
- forum entities/revisions/tags/Help;
- personal states;
- settings/privacy;
- measures;
- complaints/evidence/history;
- localization/translations;
- attachments;
- Owner monitoring facts.

Проверить:
- referential integrity;
- stable IDs;
- один объект имеет согласованную identity во всех readers;
- public/private/Owner projections не протекают;
- actor switch не переписывает ownership;
- даты/reference clock;
- pagination/cardinality;
- overlays минимальны;
- transient state не превращён во второй persistence engine.

## R8 — Capability/context inventory

Снять фактический production context/capability census из текущего кода, а не из старого списка.

Для каждого required context:
- есть typed preview adapter;
- signature не broad-any;
- нет silent default;
- неизвестная capability падает явно;
- adapter не возвращает универсальный success;
- reader/writer pair согласован;
- fault/delay profile привязан к operation, а не к кнопке.

Сверить Forum/Auth/Authz/Admin/Settings/Complaints/Localization/Owner/Observability группы и все добавившиеся к текущему main contracts.

## R9 — Auth/session/account/settings end-to-end chains

Проверить связно, а не отдельными helper tests:
- sign-up;
- email verification;
- resend;
- sign-in;
- sign-out;
- forgot/reset password;
- password create/change;
- email change;
- Google simulated sign-in/link/unlink;
- own sessions/revocation;
- registration flags;
- inactive account;
- privacy;
- user/admin preferences;
- все актуальные AuthMailPurpose.

Для каждого flow:
UI/control → real client/route handler → typed preview infrastructure → redirect/revalidation/result → observable UI.

Отдельно проверить failure/rate/expired/invalid/replay/permission paths, где они существуют в current product.

## R10 — Public forum, personal, Help, editor и localization

Полный функциональный census PLAN §14:
- home/category/section/topic/profile;
- pagination/search/tags/popular/unanswered/unread;
- permanent anchors/not-found/empty;
- create topic/reply;
- reply/quote;
- own post/title edit;
- solved/best answer;
- Help modes/signals/duplicate;
- Watch/bookmarks/Mute/Block/Reveal;
- read state/notifications/presence;
- editor Simple/Advanced/Preview/Split/Fullscreen;
- Markdown/code/table/spoiler/clipboard/mentions;
- translation presentation/generation/status/original.

Для каждого visible control доказать реальное действие или реальное client-only behavior, а не наличие кнопки/fixture success string.

## R11 — Attachments и все native resources

Проверить:
- upload через настоящий route;
- validation;
- progress/cancel/error;
- draft и published references;
- download/inline/text;
- image/text/filename/MIME;
- range;
- private hidden attachment;
- complaint evidence/protected downloads;
- edit/remove/hide/unavailability;
- route/presentation replacement;
- reset/dispose/stale generation.

Object URL lifetime проверяется как матрица:
**reference kind × mode × consumer count × lifecycle transition**.

Обязательное свойство: активный consumer не ломается, последний исчезнувший consumer освобождает ресурс.

## R12 — Admin, authorization, measures, complaints, Attention и Owner

Проверить весь current product surface:
- Admin indexes/details/search/pagination;
- structure/topic/move/close/reopen/visibility/history;
- roles/grants/assignments/overrides;
- Owner-only writes vs authorized read-only;
- measures restrictions/expiry/appeals;
- complaint submission/queue/priority/activity/review/context/evidence/decision/history/result/appeal/notes/settings;
- Attention Signals/Security;
- unified profile protected sections;
- deactivation;
- Super-admin Overview;
- все текущие monitoring areas;
- scoped/global events/history;
- Infrastructure placeholder как placeholder.

Для каждого защищённого surface: guest/user/privileged/Owner/inactive/restricted/denied cases где применимо.

## R13 — Route/action/control census

Вычислить заново по текущему source, не наследуя результаты B10:
- все current route IDs;
- все action exports;
- все mutation intents/command variants;
- все видимые controls без route action;
- resource endpoints;
- client-only interactions.

Каждый элемент должен иметь:
- representative entry;
- actor/scenario;
- ожидаемый result/refusal;
- тест либо явную runtime-проверку.

Census counts должны сходиться с source. Никакого «примерно 87/99».

## R14 — Полный аудит актуальности тестов и fixtures

Проверить вручную:
- все новые/изменённые #373 tests;
- все существующие tests, затронутые изменёнными shared production seams;
- route/action/control inventory tests;
- browser harness assertions;
- workflow guard tests.

Искать:
- assertion на уже истинное состояние;
- ожидание `idle`, не доказывающее действие;
- старый DOM/result;
- fixture, который делает тест тривиально зелёным;
- internal shortcut вместо visible product control;
- тест, проверяющий implementation detail вместо requirement;
- skipped/условно неисполняемый путь;
- obsolete requirement.

Для каждого regression test по найденному defect установить, что faulty behavior не удовлетворяет новому доказательству.

## R15 — Production-default и reverse-dependency blast radius

Для каждого shared production seam, добавленного/изменённого #373:
- найти все production consumers;
- проверить default behavior без preview environment;
- request/authz/error/URL semantics;
- import graph;
- SSR/Worker compatibility;
- отсутствие preview dependency в production composition;
- отсутствие изменения public contract без необходимости.

Особенно:
- browser address;
- root document;
- provider navigation;
- attachment URL/resource presentation;
- extracted DB-neutral contracts/errors;
- authorization/service refactors.

## R16 — Build, P5 cutover, CI/workflows и publication safety

Проверить:
- один canonical public preview entry;
- P0/P1 diagnostics не опубликованы как второй продукт;
- old Preview screens/actions/manual permission rules/blockers удалены;
- package scripts/build config;
- build source SHA/schema provenance;
- hashed entry/build key;
- exact-head PR check resolution;
- main-only Pages deploy;
- stale main/run suppression;
- concurrency;
- failed build не заменяет accepted artifact;
- feature/service branch не может перезаписать canonical Pages.

Внешний P6 deployed smoke остаётся после merge и не превращается в defect #373 до наступления gate.

## R17 — Browser acceptance harness и anti-drift: source validity

До реального запуска проверить сам harness:
- что каждый сценарий действительно выполняет указанный control/path;
- что network boundary fail-closed;
- что EN/RU/HE и RTL не hard-code locale universe;
- desktop/mobile/intermediate coverage, где обязателен current preview gate;
- auth/private/Owner/editor/complaints/attachments;
- pending/error/success;
- navigation/new tab/refresh/back/forward/hash;
- reset/race/abort/cleanup;
- anti-drift эксперимент меняет общий product surface и обычный route без preview-specific правки;
- эксперимент не может пройти при неизменённом preview artifact.

Actual coordinator browser acceptance запускается только после independent PASS.

## R18 — Historical-class re-census, future-scope filter и final gap audit

Повторно проверить все классы, которые уже всплывали в R1–R4 и текущем review:
- route/export adaptation;
- address/navigation;
- HTTP/error semantics;
- async DOM commit/races;
- fixture cardinality;
- mail consumers;
- Blob lifetime;
- test false-positive;
- lifecycle cleanup;
- production-default regressions.

Затем выполнить cross-block 질문:
- какое требование ещё не имеет evidence;
- какой changed file не имеет блока;
- какой visible control не имеет proof;
- какой shared seam не имеет reverse-consumer review;
- какой finding не прошёл same-class census;
- какой finding не классифицирован по Stage.

Каждый finding отдельно классифицировать:
1. defect текущей #373;
2. unrelated defect текущего UI/UX Stage;
3. future Stage/product work.

Future work сам по себе в correction package не попадает.

---

# 7. Итог source review

После R0–R18 разрешены только два результата:

### SOURCE PASS
- все блоки завершены;
- census counts сошлись;
- open current-task source findings = 0;
- все недоступные части явно перечислены.

### HOLD
- все доступные блоки всё равно завершены;
- подтверждён полный набор current-task findings;
- findings передаются **одним correction package**;
- нет передачи «по одному дефекту».

Если часть обязательного scope объективно нельзя проверить — итог не PASS, а BLOCKED/HOLD с точной причиной.

## 8. Correction package

Пакет создаётся только после R18 и содержит для каждого finding:
- симптом;
- требуемое поведение;
- доказанный scope;
- все найденные same-class instances;
- критерий исправления;
- требуемое regression evidence;
- явно исключённый future scope.

Способ реализации не диктуется, если он не закреплён контрактом.

## 9. Corrected-head review

После одного correction head:

1. Зафиксировать новый exact head.
2. Compare old reviewed head → corrected head.
3. Для каждого изменения определить прямой и обратный blast radius.
4. Повторить все исправленные findings.
5. Повторить все same-class census.
6. Повторить все блоки R0–R18, основания которых изменились либо стали сомнительными.
7. Результаты текущего нового R0–R18 можно сохранять после correction только при доказанной неизменности соответствующего кода, зависимостей, requirements и consumers; старые B1–B13 к этому правилу не относятся.
8. Если снова найден ранее проверенный класс — определить, был ли это прежний пропуск, неполное исправление или новая регрессия; расширить метод на весь класс.
9. До нового complete corrected-head verdict никакой independent/CI/acceptance.

## 10. Independent review

Только после coordinator SOURCE PASS на stable exact head:
- назначить независимого reviewer;
- дать neutral task на весь P0–P5, без передачи coordinator verdict как основания;
- reviewer самостоятельно проходит whole-feature scope;
- HOLD → сначала coordinator triage/classification, затем единый correction package;
- PASS → разрешает coordinator runtime gates.

## 11. Coordinator CI и browser/connected acceptance

Только после independent PASS того же exact head.

Запустить применимые:
- основной CI;
- unit/integration/build/provenance/schema checks;
- preview browser acceptance;
- anti-backend-network assertions;
- exact-head checks.

Результаты относятся только к запущенному exact head.

Любой correction после gates возвращает цикл к corrected-head review и затем independent review до fresh gates.

## 12. Финальный verdict до merge

PASS возможен только если:
- coordinator full review complete;
- independent full review PASS;
- applicable CI/checks PASS;
- applicable browser acceptance PASS;
- open current-task findings = 0;
- обязательных непроверенных частей = 0;
- future Stage gaps не выданы за defects и не выданы за выполненные функции;
- exact head остаётся неизменным.

Только после этого владелец может решать merge #373. P6 Pages smoke и docs closeout остаются после merge по PLAN.

## 13. Запрет прежней ошибки

Нельзя утверждать «полная проверка завершена» по:
- наличию старых B1–B13 файлов, их старым PASS/HOLD надписям или заявлениям о завершённом whole-feature review;
- чужому review;
- старому exact head;
- зелёному CI;
- отсутствию новых findings в нескольких последних блоках;
- проверке только correction diff;
- количеству уже выполненных review rounds.

Полная проверка считается завершённой только по фактически заполненному R0–R18 evidence на проверяемом exact head и последующим gates этого плана.
