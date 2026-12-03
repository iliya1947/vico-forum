# Final correction coordinator review — Part 1/3

Проверен correction-scope Лены на final implementation PR #373 exact:

`1c0d8dd1c92a9b726e1839b628cfaa17ecf71860`

Scope этой части: handoff integrity и все 11 обязательных findings из `stages/INDEPENDENT-REVIEW-TRIAGE.md`. Whole-feature blast radius и fresh CI/acceptance в эту часть не входят.

## Handoff integrity

- Corrected head является прямым продолжением старого HOLD: compare `e5159bc6… → 1c0d8dd1…` = 56 commits ahead / 0 behind, 32 modified files, без added/removed.
- Ошибочный tree-replacement commit `8822a410…` не входит в текущую историю: corrected head diverges from него через восстановленный parent `52efe809…`.
- После author handoff main сдвинулся только log-only commit до `a678051c0403d1734a2aab649b3458c987b4cf22`; implementation/source-of-truth contract для #369 не изменён.

## Итог Part 1

**HOLD — 2 current-task defects.**

Из исходных 11 correction items пункты 1, 2, 4–8, 10 и 11 source-level закрыты по критериям triage; пункты 3 и 9 закрыты не полностью.

### FC-R1-F01 — server middleware выполняется как client middleware

`app/ui-preview/p0/route-adapter.ts` в screen mode объединяет `clientMiddleware` и Framework `middleware` в одно Data Router `route.middleware`.

Это меняет семантику Framework Mode:
- `middleware` — server middleware, оборачивающий server document/data handler;
- `clientMiddleware` — browser middleware, выполняющийся на client navigation;
- Data Router `route.middleware` является client-side middleware.

Сейчас поэтому server middleware запускается в browser-chain даже до `clientLoader/clientAction`, включая случай, когда client handler вообще не вызывает `serverLoader/serverAction`. Одновременно `previewLoader/previewAction` делегируют напрямую в original server handler и не пропускают этот вызов через отдельный server-middleware pipeline. Синтетический regression в `route-adapter.test.ts` закрепляет неправильный порядок `client middleware → server middleware → client loader → server loader`.

Это нарушает текущий PLAN §6.2: client middleware должен исполняться в Data Router, server middleware — как часть локального server-handler pipeline. Это **current-task**, не future-only: generic `clientLoader/clientAction/clientMiddleware + server middleware` contract входит в обязательный adapter scope, даже если текущие 87 product modules пока не экспортируют clientMiddleware/clientLoader.

Критерий исправления: browser middleware и server middleware сохраняют Framework semantics. Client handler без server delegation не запускает server middleware; при delegation server middleware оборачивает именно original server loader/action и получает/возвращает ожидаемый server-side result/Response contract. Direct server handler path также сохраняет server middleware. Regression должен проверять оба случая, а не только наличие вызовов.

### FC-R1-F02 — удаление root Layout обходит anti-drift guard

`app/ui-preview/build/route-exports.ts` вызывает `assertRootLayout(...)` только когда parsed exports уже содержат `Layout`:

`if (id === "root" && names.includes("Layout")) assertRootLayout(...)`

Поэтому обычное удаление `Layout` из `app/root.tsx` не вызывает build failure. Preview продолжит использовать собственный Vite document shell и может молча разойтись с новым Framework root/document поведением.

Это неполное исправление triage item 9 и нарушает PLAN §6.3/§13: root/document drift должен либо автоматически попасть в оба entry, либо быть остановлен build/test contract. Текущий regression проверяет добавление UI внутрь Layout, но не исчезновение самого Layout.

Критерий исправления: исчезновение/замена ожидаемого root document contract не проходит guard молча; добавить regression как минимум на удаление Layout.

## Закрытые source-level correction items

1. Backend duplication: receipt/replay, notification fanout/suppression и measure fingerprint replay удалены; shared production validation переиспользована, representative storage outcomes отделены.
2. Route arguments: hosted request/url/pattern/params/context normalization согласована, foreign Origin сохраняется.
4. BFCache: persisted pagehide не уничтожает runtime; non-persisted/reset cleanup сохранён; browser regression добавлен.
5. Markdown links: authored internal screen links идут через generated route matching/Pages codec; external/resources остаются native.
6. Hash/scroll: Data Router ScrollRestoration + browser-entry keys + P4 anchor/history regression добавлены.
7. Locale controller: active registry locales, pathname-based locale, query/hash preservation.
8. Bootstrap: original query валидируется до normalization; duplicate/invalid fields дают visible boot failure.
10. Publication concurrency: deploy serialized with non-cancelling queue and current-main SHA check; stale rerun больше не отменяет актуальный deploy.
11. P3 timing: affected mutation/navigation assertions синхронизированы с committed router/revalidation state и bounded local waits.

Эти пункты считаются закрытыми **только на source-review уровне**; execution evidence будет отдельным gate после чистого полного coordinator source review.

## Следующий шаг

Part 2/3 whole-feature blast-radius review и CI **не начинаются**, пока FC-R1-F01/F02 не исправлены. Следующая отдельная подзадача — передать Лене оба findings одним correction package.
