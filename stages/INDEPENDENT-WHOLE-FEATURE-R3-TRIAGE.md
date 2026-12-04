# Independent whole-feature R3 — coordinator triage

Implementation PR #373 exact reviewed head:

`3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`

Мира независимо проверила пять findings из `INDEPENDENT-WHOLE-FEATURE-R3.md` против актуальных `main`, `AGENTS.md`, `PROJECT.md`, `PROJECT_STATE.md`, `TASK.md`, `PLAN.md`, текущего исходного кода #373 и применимых version-specific React Router 8.3.1 semantics.

## Итог

Из пяти findings **четыре подтверждены как дефекты текущей задачи #369**. **R3-F05 отклонён как current-task blocker**: это необязательная совместимость прямого `/index.html` alias, которой текущий контракт не требует.

### R3-F01 — CONFIRMED current-task defect

`browserAddress().replace(...)` в Pages adapter меняет внешний history URL и внутренний `visible`, но Data Router location остаётся со старым hash. Контроллер получает текущий path только из `vico-preview-path`, который runtime формирует из `activeRouter.state.location`; поэтому после штатного credential-proof scrub панель/Forum path/share могут продолжать распространять уже удалённый fragment.

Это уже используется текущим общим auth/settings кодом через `takeCredentialProof()`. Нарушены действующие §9.1 и §12: внешний/current virtual path и share должны отражать канонический адрес после общей address operation.

### R3-F02 — CONFIRMED current-task defect

Runtime вызывает `documentAdapter.sync(activeRouter.state)` сразу после создания/subscription router и до проверки `state.initialized`. Document adapter при этом уже вызывает реальные `meta` exports и передаёт `state.loaderData[routeId]`.

Synthetic route Марка не является будущей feature: он воспроизводит generic contract текущей #369. PLAN §6.3 требует реальные meta exports, а §13 — автоматическое подключение обычного route/UI без preview-specific правки. Сам preview unit contract также проверяет loaderData-aware meta. Поэтому direct-entry вызов meta до успешного loader — дефект текущего generic runtime.

### R3-F03 — CONFIRMED current-task defect

Screen/resource classification в `route-adapter.ts` и `resource-transport.ts` считает route component существующим только если `typeof module.default === "function"`.

У React Router 8.3.1 официальный `getRouteModuleComponent` принимает любой непустой default export; `React.memo(...)` является object component и остаётся действительным Framework route component. Preview поэтому способен ошибочно убрать экран и зарегистрировать его как resource.

Эксперимент с memo проверяет текущий anti-drift contract, а не будущую feature: §6.2 требует generic module adapter, §13 прямо требует не игнорировать неподдержанный runtime export и автоматически подхватывать обычные изменения route/UI.

### R3-F04 — CONFIRMED current-task defect

Поставляемый baseline содержит 6 пользователей, а общий preview reader режет Admin Users страницу по 25. Доступные controller scenarios не добавляют paging dataset. Расширенный `pagingBaseline` существует только внутри теста и недоступен владельцу через Pages UI.

PLAN §10.1 требует baseline, достаточный для meaningful navigation **и pagination**; §14 прямо включает Admin indexes/search/pagination. Следовательно, в поставляемом preview нельзя выполнить обязательную UI-проверку второй страницы.

### R3-F05 — REJECTED as current-task blocker

Текущий PLAN определяет публичный bootstrap как `<pages-base>/?...`; controller/share и постоянные codec tests также канонизируют entry на directory base. Ни PLAN, ни актуальный UI/UX preview contract, ни P4/P5 acceptance не требуют отдельной пользовательской совместимости с прямым `<pages-base>/index.html`.

То, что старый entry и локальный static host технически позволяли открыть файл по этому alias, само по себе не создаёт current-scope contract. На текущем Stage это **optional/future compatibility hardening**, не основание менять #373.

Если фактический P6 Pages smoke позже покажет, что реальный опубликованный canonical entry приходит именно через `/index.html` и из-за этого bootstrap не работает, это станет новым фактическим current blocker P6; такого evidence сейчас нет.

## Correction scope

Следующий correction package должен включать только **R3-F01–R3-F04** и их прямой blast radius. R3-F05 не передавать на исправление.

До correction handoff новых CI/acceptance запусков нет. После correction новый exact head проходит полный coordinator source/blast review до fresh CI/acceptance по AGENTS.md.
