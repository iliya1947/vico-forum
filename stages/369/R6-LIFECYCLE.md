Этот файл хранит начало R6 и текущий обязательный объём lifecycle/controller.

# R6 — в работе

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. R5 завершён со статусом HOLD, без передачи исправлений. Проверить boot/runtime ownership, fixture generation/root request context, reset/actor/scenario changes, stale state, teardown and BFCache, preview-only storage keys, Blob/shared-resource/timer/subscription cleanup и parent/child controller boundaries; сопоставить original PLAN §12 и actual code/test oracle. Перенесённый open source candidate R2/R4: scroll restoration storage key не видно в списке сброса. Проверить всю ветку, не засчитывать прежние verdict. CI/acceptance не запускать.

## Exact storage census and R6-F01

Source-only defect: Reset does not clear its preview-owned scroll key. In exact tree, direct app/Worker scan of localStorage/sessionStorage/indexedDB/Cache and ScrollRestoration configuration found shared app preference storage (theme, editor account options, admin device options, personal bookmark/filter actor keys) and one explicit preview-only persisted scroll key at `p3/runtime.ts:109–114`. The common preferences are not owned by preview reset; do not clear whole origin storage. `pages-location.ts` carries current history entry scroll identity as document-owned state, not a substitute for persisted key.

The exact [React Router 8.3.1 ScrollRestoration source](https://raw.githubusercontent.com/remix-run/react-router/react-router@8.3.1/packages/react-router/lib/dom/lib.tsx#L2996-L3034) stores scroll positions under configured key on pagehide and reads that key on new runtime. Existing origin sessionStorage can survive recreation of the same-origin iframe. This audit does **not** assume that synthetic Reset's own pagehide listener necessarily writes the key: ordinary persisted pagehide retains the runtime and can save it; previously stored positions are enough to establish the cleanup obligation. `controller.tsx:77–86` dispatches synthetic cleanup/reset and remounts; `main.tsx:33–44`, `runtime.ts:87–104` and `pages-location.ts:176–184` abort/dispose live ownership, but there is no deletion of that preview-owned key in any reset path. PLAN §12 expressly requires clearing preview-specific keys. This is source evidence, not browser execution or user data access.

Criterion later: remove only preview-owned persisted scroll state at the Reset boundary after relevant old-generation writes have stopped, preserve shared controls/preferences, and verify ordinary BFCache restore still works. Audit all related storage classes together; no correction handoff before full review.

Other assigned source work remains open: installation and restoration, generation/late work, controller message authority, attachment Blob lifetime, and protected stale display. R7 not started.

### R6-F02 — исключение из XHR callback может оборвать восстановление обёрток

Source finding. `xhr-transport.ts:54–58,69–75` вызывает property callbacks прямо в стеке abort; исключение может прервать `reset/dispose:170–190` до обработки остальных активных запросов и восстановления XMLHttpRequest. В `resource-transport.ts:360–370` XHR dispose вызывается до восстановления fetch и снятия ownership; `p3/runtime.ts:87–103` после transport освобождает другие resources. Флаги closed/disposed уже установлены, повтор не завершает очистку. Критерий: восстановление и owned cleanup завершаются независимо от исключения в отдельном callback и не затрагивают чужую обёртку. Текущие editor handlers не были показаны бросающими исключение; runtime не запускался.

### R6-F03 — document adapter оставляет lang/dir после dispose

Source finding для same-document teardown/boot failure. `p0/document.ts:18,41–50` сохраняет title, но меняет lang/dir ещё до проверки дескрипторов; `dispose:114–117` возвращает title и head ownership, но не исходные атрибуты. Обычный Reset уничтожает iframe, так что это не утверждение о языке нового iframe. Критерий: атомарное применение owned document attrs и их восстановление на dispose/error без потери чужого состояния. Тест L83–97 проверяет title/head, не locale restoration.

### R6-F04 — отменённый bootstrap инициирует оставшиеся импорты старого поколения

`main.tsx:33–56` отменяет сигнал и transport на pagehide, но `runtime.ts:31–47` последовательно загружает original modules и проверяет abort только после цикла. Уже начатый native import не прерывается, однако после его разрешения отменённое поколение может само инициировать ещё module loads. Не доказаны mount или реальные side effects: поздний guard предотвращает конфигурацию router, если abort виден. Критерий: прекратить выдачу новых imports и init work на отменённой generation, уже начатый import обрабатывать без side-effect adoption.

### R6-F05 — выход в том же iframe не всегда сразу скрывает загруженный приватный экран

Source finding по известному sign-out, не доказанный ingress/auth bypass и не утверждение о длительности в браузере. `p2/session-context.ts:743–765` удаляет текущую fixture-сессию; `auth-controls.tsx:88–98` сразу обнуляет собственный HeaderAuth snapshot и затем ждёт revalidation. `locale-boundary.tsx:195–207` продолжает unkeyed Outlet. Admin/Owner/Attention и Complaint mounted views используют прежний loaderData без общего identity gate до новых данных. ProfileView L44–62, Settings Account L152–179 и Privacy L114–128 уже имеют соответствующие actor-match checks; screen admission новых запросов отдельно остаётся защищённой. Это shared-source поведение было до #373, теперь касается текущего preview из-за реального общего auth/route runtime. `docs/SUPER_ADMIN.md:211–215,403–409` и current PLAN R6 требуют stale privacy boundary. Существующий test сначала уходит с protected route, затем делает logout; future route denial не доказывает уход уже показанного body. Критерий: при известной смене владельца/сессии не оставлять и не оживлять уже загруженные private sections во время revalidation, сохранять свежие штатные data flows. Same-user/new-session и полная матрица view/fetcher остаются в R9/R12/R17.

## Подтверждённые ветки и явные ограничения

- Final bootstrap/shared wrapper ownership: `main.tsx:19–57`, `resource-transport.ts:91–99,294–304,360–370`, `xhr-transport.ts:178–190`, owner-checked BrowserAddress/provider hooks. Normal reset changes iframe realm; diagnostics reset keeps wrapper identity; install before actual route modules. P4 source covers BFCache and nonpersisted teardown, not exact interrupted import/exception cases.
- Controller `controller.tsx:17–37,39–86,110–151` scopes owner same-origin/source; peer `runtime.ts:72–84,127–159` validates accepted theme/navigation/opaque mail messages and returns current locale/ready only. Fixtures choose authorized actor via known enum, not author/grants/actions. Locale actual route selection, theme shared app preference, viewport real iframe resize; synthetic reset clears ephemeral controller state. Diagnostics independent R4.
- Draft Blob leases in `p0/attachment-urls.ts:41–113` and `forum/attachment-url.tsx:79–95` release on final consumer or dispose. Published and successful private evidence download Blob URLs remain generation-owned to avoid killing ongoing native downloads; fixture actor/bytes admission checked before allocation, private read current session checked after body. Actual revocation for issued URLs on same-frame identity/visibility transition and native save/dispose ordering stays R11/R17, not proven by normal generation cleanup.
- Class caveat: no deployment/CI/browser/test execution; retained-flow checks use exact source/tests as planned evidence, not a prior PASS.

Остаток: закончить независимое чтение request-generation/observer states и проверку cross-cutting stale handlers. До закрытия R6 не переходить к R7.
