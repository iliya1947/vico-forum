# Mira triage — independent review #373

Independent review Марка на exact `e5159bc6a460da04813ba8ed52717d9a05602ca9` перепроверен Мирой против канонического PLAN, текущего исходного кода и актуального `main` (`cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`). После проверки Марка `main` не менялся; его единственное отличие от assembly base — строка в `AGENT_LOGIC_ERRORS.md`, поэтому техническая классификация не устарела.

## Итог

**HOLD подтверждён.** Из 12 findings Марка:

- **11 подтверждены как current-task defects #369** и входят в correction package.
- **Finding 10 (последовательный import всех route modules)** подтверждён как реальная текущая потеря cold-start performance, но **не принят как merge-blocking defect**: PLAN не задаёт latency/SLA и не требует lazy/parallel route loading. Это допустимая оптимизация, но сама по себе не нарушает критерии P0–P5. Исправление не включается в обязательный correction package, если не понадобится как часть другого исправления.

## Подтверждённые current-task defects

1. **Backend logic duplicated in preview writers.** `forum-writer.ts` реализует receipt/replay, notification fanout, mute/block suppression и дедупликацию; `measure-state.ts` — replay/fingerprint/transition semantics; preview authorization writer повторяет slug/application validation, которая уже находится в production `AuthorizationService`. Это прямо противоречит PLAN §4/§11: test infrastructure должна отдавать representative storage outcomes и переиспользовать доступную общую application validation, а не становиться вторым backend.
2. **Route entry arguments diverge.** Data Router loader/middleware остаются на Memory Router `http://localhost`, context получает отдельный hosted-origin Request; `clientAction` вручную ставит `pattern: ""`, а server action вызывается без полного Framework argument set. PLAN §6.2 требует единый normalized virtual URL/params/context/pattern для обеих сторон.
3. **`clientLoader` / `clientMiddleware` не поддержаны.** Route export guard их не допускает, adapter явно падает на `clientLoader`. Это не future-only пожелание: PLAN §6.2 прямо включает эти Framework exports в generic adapter contract и §13 требует anti-drift failure/coverage.
4. **BFCache restore уничтожает embedded runtime.** И bootstrap, и runtime dispose на `pagehide`; восстановления на `pageshow.persisted` нет. PLAN §14/P4 требует deep-link/refresh/new-tab/Back/Forward, поэтому реальный междокументный Back/Forward входит в текущий scope.
5. **Markdown internal links обходят Pages subpath.** Markdown adapter переписывает только topic-post и profile URL; остальные root-absolute forum routes (например search) остаются `/en/...` и открываются вне Pages project path. Это нарушает §9/§13 native-address/project-subpath contract.
6. **Hash/scroll restoration отсутствует.** Production `Layout` содержит `ScrollRestoration`, но preview `Layout` не монтирует; document/runtime adapters не реализуют замену. PLAN §6.3 прямо возлагает scroll restoration и hash anchor на Data Router/runtime, а §14/P4 требует permanent post anchors.
7. **Controller locale handling hard-coded и теряет query/hash.** Regex работает по всей строке virtual path и не распознаёт `/ru?...`/ `/ru#...`; список языков жёстко задан EN/RU/HE вместо active registry. PLAN §10.3 говорит, что EN/RU/HE — acceptance sample, не hard-coded universe; §12 требует locale switch с сохранением применимого path/query.
8. **Malformed share bootstrap validation обходится/падает без UI error.** Controller нормализует `embed` до codec validation, поэтому duplicate `embed` может быть скрыт; исключение во время controller initialization не имеет error UI. Это ломает strict bootstrap boundary и текущую share/deep-link функцию.
9. **Root `Layout` anti-drift contract не обеспечен.** Export guard разрешает `Layout`, но preview document adapter переносит только известные document свойства и не рендерит произвольный root-level UI. PLAN §6.3 прямо требует: root-level product UI либо появляется в обоих entry, либо build/test останавливается.
10. **Pages deployment concurrency race.** Workflow использует постоянную concurrency group + `cancel-in-progress: true`. GitHub официально сохраняет исходные `GITHUB_SHA/GITHUB_REF` при re-run, а новый run той же group отменяет текущий running run. Поэтому re-run старого A способен отменить актуальный B, после чего A корректно skip deploy как stale — и актуальный main останется неопубликован. Это нарушает PLAN §13/§17 publication guarantee.
11. **Новые P3 interaction tests timing-sensitive.** В новых сценариях используются default Testing Library waits на асинхронные route/revalidation transitions. Для exact head уже есть два независимых наблюдения одного класса: author run терял несколько P3 waits под нагрузкой, Mark на проектных Node/pnpm воспроизвёл 8/59 failures, а увеличение только стандартного wait budget дало 8/8. Это current-task test reliability defect; исправление должно синхронизировать assertions с завершением операции/перехода, а не просто глобально увеличить timeout.

## Не принято как обязательный defect

### Finding 10 Марка — sequential import / cold start

Исходник действительно делает `await importRoute(id)` последовательно для всех route IDs, и измерение Марка показывает заметную задержку при искусственной 100 ms latency. Однако PLAN требует полный generic module graph, transport-before-product-imports и функциональную browser acceptance, но не задаёт cold-start budget, lazy-loading contract или требование не импортировать все modules до router creation. Поэтому это **current performance observation / optional optimization**, не основание удерживать merge само по себе.

Если обязательные исправления затронут import orchestration и безопасное распараллеливание получится естественным локальным изменением без расширения scope, его можно включить; отдельного обязательного rework ради finding 10 нет.

## Следующий gate

Нужно назначить одного реализатора на **единый correction package из 11 подтверждённых defects**. Первый finding не передаётся отдельно. Если в ходе исправления выяснится, что §4/§11 невозможно выполнить без изменения технического PLAN, тогда только этот технический вопрос эскалируется Лёве.

После correction: author self-check → полный новый Mira coordinator cycle на новом stable exact head → fresh CI/acceptance → independent whole-feature review Марком на том же SHA → owner merge → P6.
