Этот файл хранит начало R6 и текущий обязательный объём lifecycle/controller.

# R6 — в работе

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. R5 завершён со статусом HOLD, без передачи исправлений. Проверить boot/runtime ownership, fixture generation/root request context, reset/actor/scenario changes, stale state, teardown and BFCache, preview-only storage keys, Blob/shared-resource/timer/subscription cleanup и parent/child controller boundaries; сопоставить original PLAN §12 и actual code/test oracle. Перенесённый open source candidate R2/R4: scroll restoration storage key не видно в списке сброса. Проверить всю ветку, не засчитывать прежние verdict. CI/acceptance не запускать.

## Exact storage census and R6-F01

Source-only defect: Reset does not clear its preview-owned scroll key. In exact tree, direct app/Worker scan of localStorage/sessionStorage/indexedDB/Cache and ScrollRestoration configuration found shared app preference storage (theme, editor account options, admin device options, personal bookmark/filter actor keys) and one explicit preview-only persisted scroll key at `p3/runtime.ts:109–114`. The common preferences are not owned by preview reset; do not clear whole origin storage. `pages-location.ts` carries current history entry scroll identity as document-owned state, not a substitute for persisted key.

The exact [React Router 8.3.1 ScrollRestoration source](https://raw.githubusercontent.com/remix-run/react-router/react-router@8.3.1/packages/react-router/lib/dom/lib.tsx#L2996-L3034) stores scroll positions under configured key on pagehide and reads that key on new runtime. Existing origin sessionStorage can survive recreation of the same-origin iframe. This audit does **not** assume that synthetic Reset's own pagehide listener necessarily writes the key: ordinary persisted pagehide retains the runtime and can save it; previously stored positions are enough to establish the cleanup obligation. `controller.tsx:77–86` dispatches synthetic cleanup/reset and remounts; `main.tsx:33–44`, `runtime.ts:87–104` and `pages-location.ts:176–184` abort/dispose live ownership, but there is no deletion of that preview-owned key in any reset path. PLAN §12 expressly requires clearing preview-specific keys. This is source evidence, not browser execution or user data access.

Criterion later: remove only preview-owned persisted scroll state at the Reset boundary after relevant old-generation writes have stopped, preserve shared controls/preferences, and verify ordinary BFCache restore still works. Audit all related storage classes together; no correction handoff before full review.

Other assigned source work remains open: installation and restoration, generation/late work, controller message authority, attachment Blob lifetime, and protected stale display. R7 not started.
