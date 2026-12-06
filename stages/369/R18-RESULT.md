Этот файл фиксирует заключительный cross-check R0–R18 по exact #373 и конечный статус исходного прохода.

# R18 завершён. Итог исходного прохода — SOURCE HOLD

Точный head #373 `9206ffe586479c1149f4409e4222490507a78136` повторно сверён; frozen main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`, merge-base `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. Stack-base metadata PR отдельно `cfc47e98d7a3b8e801a2f91fd6d40a7f9db2ec6d`, не переносить её в сравнение с main. Это независимая команда Искры, результаты Миры/Норы и старые PASS/HOLD не использованы. #369/#373/main не менялись. Статический проход R0–R18 и единый пакет готовы; реализация **не принята**. Ни build, базы, CI, Playwright/harness, ни деплой не запускались.

## Контроль полноты

| Объект | Сошлось по точным ID | Что ещё не является доказательством |
|---|---|---|
| Пути | Все 295 в [исходном реестре](PATHS.md), [R2 содержательной карте](R2-CLASSIFICATION.md) и exact changed set; сопоставлены по ID+path без missing. +27722/−3479 пересчитаны из diff, не из неполного GitHub summary. | Source architecture/domain assessment не фактический release behavior. Ранний белый список оставался UNREVIEWED как стартовая фотография, результат R2/R18 не переписывает его историю. |
| REQUIREMENTS | 78 технических + 136 UI + 30 contract + 450 предметных = 694 уникальных IDs в [crosswalk](R1-CROSSWALK.md), пропусков IDs нет. | Связь с source/test — не достаточность, все 687 mixed source/runtime rows всё ещё без фактического runtime proof на этом проходе. Пять rows вне внешнего scope, одна итоговая сверка и одна post-merge runtime-only. |
| Routes / actions / controls | [87 IDs](R13-ROUTE-EXPORTS.md), 86 loaders, [29 server actions](R13-ACTIONS.md), 3 delegated clientAction, 15 actual HTTP resources + separate alias classes, visible/client-only maps in [R13 result](R13-RESULT.md). | Наличие пункта в 99-label inventory или source assertion не запуск; R13/R14/R17 перечисляют оставшиеся actor/negative/browser conditions. Endpoints без формы не названы visible action. |
| Test sources | [62 active changed + 205 unchanged direct reverse-test candidates](R14-RESULT.md), exact body scopes and caveats, отдельный browser harness. | Ни один тест не принят как выполненный или зелёный. В ранней матрице есть 2 ссылки-кандидата на удалённый `preview-app.test.tsx`; здесь они **сняты как доказательство**. Для active controls — реальные P3 источники R13/R14 и P4 R17, для отложенного deployed proof — P6 после merge, не старый файл. |
| Production seams | [142 changed non-preview seams, 555 direct consumers](R15-CONSUMERS.md), плюс шесть actual defaults comparisons. | Static import scan не dynamic module/SSR/host trace. No newly confirmed native-default regression in R15 не снимает унаследованные и текущие preview blockers. |
| Findings | 53 source observations/cases of insufficient proof reconciled by the team; each ID has class, evidence link, neighbor notes and fail-capable criterion in one [correction package](CORRECTION-PACKAGE.md). | 44 current scope entries incl tests and evidence, 9 inherited, не суммарное число product bugs. Унаследованные связанные риски и future work отдельно, двойного product count за слабый тест нет. |

## Cross-block gate matrix

- **arch (12)** → R2/R15: 7 source+runtime; 5 N/A для реализации внешнего контура; source-проверка отсутствия scope creep.
- **pub (5)** → R16: 5 source+runtime.
- **forum (64)** → R10: 64 source+runtime.
- **routes (12)** → R3: 12 source+runtime.
- **pctx (5)** → R8: 5 source+runtime.
- **graph (2)** → R3/R15: 2 source+runtime.
- **http (7)** → R5: 7 source+runtime.
- **xhr (2)** → R5/R11: 2 source+runtime.
- **life (4)** → R6: 4 source+runtime.
- **url (15)** → R4: 15 source+runtime.
- **attach (24)** → R11: 24 source+runtime.
- **fixture (3)** → R7: 3 source+runtime.
- **acct (28)** → R9: 28 source+runtime.
- **loc (26)** → R4/R10: 26 source+runtime.
- **inventory (1)** → R13: 1 source+runtime.
- **editor (79)** → R10/R11: 79 source+runtime.
- **adm (98)** → R12: 98 source+runtime.
- **measures (45)** → R12: 45 source+runtime.
- **complaints (67)** → R12: 67 source+runtime.
- **owner (75)** → R12: 75 source+runtime.
- **browser (25)** → R17: 25 source+runtime; final execution pending.
- **deployed (1)** → P6 après merge: 1 runtime-only; deferred until authorized deployment.
- **tests (2)** → R14/R16/R17: 2 source+runtime.
- **all (1)** → R18/R15: 1 aggregate reconciliation; runtime separately.
- **help (21)** → R10/R12: 21 source+runtime.
- **sets (25)** → R9: 25 source+runtime.
- **register (9)** → R9: 9 source+runtime.
- **mail (14)** → R9: 14 source+runtime.
- **authz (22)** → R8/R9/R12: 22 source+runtime.

Same-class sweep: address/canonical/history identity and stale POP separately; Fetch/XHR native boundary and post-body abort separated from complete lifecycle/Blob retirement; per-request/actor scope is not same-frame rendered snapshot; clock/filter/page and typed fault differences compared with trusted native originals; standalone guard/test/harness omissions don't become runtime pass. Accepted mail display path and diagnostic leakage tracked separately (one R4 issue across all sinks); no values, repro, vulnerabilities exercised or external mail used. Runtime exclusions and inherited lane listed explicitly in correction package.

**HOLD.** Дальше: один исправленный head, новый exact diff и повтор соответствующих классов, затем independent PASS прежде любых runtime gates. Сборка для public Pages и post-merge smoke не подтверждены, и не подменяют premerge. Никакой потребности в ручном «…» для текущей проверки уже нет: согласованный исходный проход завершён, дальнейший verdict требует нового исправленного head.
