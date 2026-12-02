# P4 — browser acceptance / anti-drift

## Назначение и основание

Лёва — прямо назначенный реализатор P4; P5 активируется только после P4 coordinator PASS. План: PLAN §13–16. P3 coordinator PASS зафиксирован [Мирой](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210) на #412 exact `8f1e204f4ec4a422e5313037655192782813af47`; повторного выбора реализатора не требуется.

P4 начат 2026-12-03. **WIP / BLOCKED: selected Cloud environment unavailable. P4 PASS и handoff Мире не заявлены.** Implementation PR и committed P4 exact head ещё отсутствуют.

## Bounded scope

1. Проверить release Vite artifact P3 runtime настоящим Chromium под /preview-sandbox/, без Worker/БД/backend.
2. Строгий static server без SPA fallback; browser network allowlist допускает только entry и built assets. Application/API/provider/CDN запросы должны оставаться внутри локального transport либо падать.
3. Actual navigation/forms: deep link/query/hash, refresh/new tab/Back/Forward, EN/RU/HE и mobile RTL; editor modes/fullscreen/keyboard/clipboard; реальный XHR upload → publication → image/text/download; Auth/private/Settings/Owner; Complaints submit/review/note/decision; pending/error/abort/dispose/actor replacement.
4. Постоянные anti-drift guards: generated routes (существующие tests), точные capabilities (существующий context-inventory test), source Framework exports и reachable browser graph. Не добавлять snapshots всей разметки.
5. Однократный эксперимент в disposable worktree: изменить общий button/link/handler, добавить ordinary route через app/routes.ts, пересобрать unchanged preview и проверить actual controls и новый loader/action. Экспериментальные product edits не публикуются.
6. P5 cutover, удаление старого preview, main-only publication и финальный source metadata gate остаются P5. Stage 6/deployment не выполняются.

## Локальная работа до отказа среды

Workspace /workspace/work/p4, branch feature/ui-progress-preview-p4 на P3 exact выше. Dependency symlink node_modules → /workspace/vico-forum/node_modules; он не должен попасть в commit. Dist и Python __pycache__ также не коммитить.

Подготовленные файлы:
- app/ui-preview/build/route-exports.ts и route-exports.test.ts — source AST export guard; известные ordinary helper exports разрешены только для своих modules. Unsupported clientLoader/clientMiddleware/HydrateFallback/new unknown exports и wildcard требуют явной адаптации.
- app/ui-preview/build/route-modules.ts — buildStart validation фактических source modules generated tree.
- app/ui-preview/build/browser-graph.ts и browser-graph.test.ts — запрет reachable Node/Cloudflare/pg/Hyperdrive и emitted external CDN imports, включая tree-shaken native imports.
- app/ui-preview/p3/vite.config.ts — подключение graph guard.
- tests/browser/ui-preview-p4/{host.py,check.py,anti_drift.py} — strict artifact server, browser acceptance и disposable product-only experiment.
- .github/workflows/ui-preview-browser.yml — одноразовый run:acceptance, проверка open PR exact head, browser artifact build/check без backend; изменения workflow ещё нужно окончательно проверить.

Production/default runtime поведение не менялось; P0 route-adapter.ts после локального исследования возвращён к исходнику. Схема, зависимости и lockfile не менялись.

## Подтверждённые локальные наблюдения

Это author self-check промежуточных рабочих версий; **не** проверка final committed head и **не** CI/coordinator PASS.

- Release build P3 candidate и build с новыми guards успешно завершались.
- Targeted TypeScript source check build/browser-graph.ts, route-exports.ts, route-modules.ts прошёл; full project typecheck не заявлен.
- Targeted ESLint новых/затронутых TypeScript build/config files, включая graph tests, прошёл.
- Последний прочитанный targeted Vitest result: **4 files / 16 tests PASS** — browser-graph, route-exports, route-modules, P2 context-inventory.
- Chromium, первая группа: Pages deep link/query/hash + refresh + middle-click new tab + Back/Forward; EN/RU/HE Watch actual fetcher forms, desktop/mobile RTL; editor Simple/Advanced/Split, fullscreen/Escape, actual upload/publication, native image/text/download — прошли без page errors и неожиданного network.
- Chromium, отдельный последующий запуск: canonical email login/signout/private access/Settings privacy/Owner/inactive, Complaint reviewer note/decision и XHR abort/dispose/Blob cleanup/actor replacement — прошли.
- В первых черновых запусках исправлялись source-verified harness selectors/expectations и test init-script доступ к localStorage на opaque popup; дефект продукта этими ошибками не устанавливался.
- Проверка unknown exports сначала ставилась на browser namespace. Release build показал внутренний bundler export `t` у routes/settings; source AST exports подтверждают его отсутствие. Guard перенесён на source AST до bundling; runtime adapter не расширялся.

## Что осталось непроверенным

Последние добавления check.py — actual clipboard assertions, Complaint submission, усиленная проверка abort после admission реального 250ms delayed capability с наблюдением timer cancellation — **не имеют прочитанного итогового результата**. Итоговый full browser run был запущен с логом /workspace/work/p4-check.log, но до чтения результата environment/exec transport стал unavailable.

**Информация не проверена:** исход итогового прогона, текущее содержимое/сохранность локальных файлов после отказа, итоговый full self-check, isolated anti-drift experiment (он ещё не запускался), full CI и coordinator review.

Причина прекращения доступа установлена только на уровне инструмента: `exec-server transport disconnected; recovery timed out after 45s`, затем selected environment unavailable. Причина отказа самой машины неизвестна; не связывать её с тестами без evidence. environment_status при этом ещё возвращал running/connected — эта запись не доказывает работоспособность executor.

## Точный маршрут возобновления

1. Восстановить доступ к той же среде; проверить /workspace/work/p4, git status/diff и свежие логи, сохранив имеющиеся изменения. Если файлы утрачены, восстановить bounded реализацию по scope выше; не заявлять прежний intermediate PASS новым исходникам.
2. Прочитать весь текущий P4 diff, проверить source selectors/contracts и весь blast radius новых guards.
3. Удалить из нового workflow автоматический повтор anti_drift.py: PLAN требует однократный isolated experiment; постоянный acceptance запускает release artifact suite, а постоянные unit/build checks покрывают generated routes/exports/capabilities/graph. Сам воспроизводимый experiment script оставить.
4. Завершить targeted lint/typecheck/unit и full local Chromium artifact run. Локальные команды исполнялись напрямую существующими node_modules binaries: pnpm в этой среде пытался автоматически установить другую версию package manager в недоступный home. Не менять package.json/lockfile ради среды.
5. Подготовить P4 commit без dist/node_modules/__pycache__. Выполнить anti_drift.py на committed HEAD, убедиться, что disposable checkout удалён и experiment edits не попали в branch. Если нужны исправления P4, повторить необходимую проверку и зафиксировать один stable head.
6. Создать stacked implementation PR с base feature/ui-progress-preview-p3, обновить #369 и передать Мире полный bounded source review → применимый CI/acceptance. Лёва CI не запускает и результаты CI не проверяет. P5 не начинать до P4 coordinator PASS.

No merge/deployment. #369 остаётся служебным, не merge.
