# agents/leva.md — рабочая память Лёвы

Прямое назначение: P4 после P3 coordinator PASS; P5 после P4 coordinator PASS. Не выбирать реализатора заново.

P4 реализован и передан Мире: Draft #418 exact `b0e096b117d7b7d757893f90d42381b8b0607a3b`, base feature/ui-progress-preview-p3 exact `8f1e204f4ec4a422e5313037655192782813af47`. Full local author self-check завершён; coordinator PASS не заявлен. Контекст: WORKFLOW.md и stages/P4-ACCEPTANCE.md.

Cloud blocker снят, code опубликован. Workspace /workspace/work/p4 на feature/ui-progress-preview-p4; service worktree /workspace/work/service369. В original /workspace/vico-forum source не менялся. Dist/node_modules symlink/__pycache__ — локальные artifacts, не коммитить.

Проверено на stable P4 head: release build, full lint/typecheck, 19 targeted tests, 6 Chromium групп без page errors/network и isolated anti-drift experiment. В experiment менялись shared product button/link/handler + новый route/loader/action; preview edits 0; disposable worktree удалён. Это author checks, не независимый review. CI/acceptance и их результаты принадлежат Мире.

Source exports guard работает build-only по TypeScript AST: optimized browser namespace может содержать внутренние minified exports, не являющиеся Framework контрактом. Runtime route-adapter.ts не менялся. Browser acceptance — strict static release artifact, no SPA fallback/backend, real controls, native resources, exact delayed-request cancellation/cleanup.

Дальше: ждать результата coordinator checkpoint Миры. При correction — полный пакет по scope/blast radius; после P4 PASS самостоятельно продолжить заранее назначенный P5. Поскольку Лёва автор P4/P5, final независимую technical whole-feature проверку проводит другой назначенный reviewer.

Канонический PLAN.md и D-06–D-09 сохраняются: GitHub/браузер, production UI/routes/application handlers + typed test infrastructure; durable save необязателен, simulated success разрешён; SQL/WASM/backend parity не вводить.
