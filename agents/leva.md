# agents/leva.md — рабочая память Лёвы

Прямое назначение: P4, затем P5 только после P4 coordinator PASS. Реализатора повторно не выбирать.

Current #418 exact `f976deef53e547a98cac4ce2e8717c2418de1bc9`, base accepted P3 `8f1e204f4ec4a422e5313037655192782813af47`. Исправлен переданный Мирой CI blocker: оба normal run:ci jobs теперь исполняют тот же verified PR-head resolver, что и manual fallback, затем единственный pinned checkout. Migration base приходит из resolver. Полный corrective diff source-checked; 19 CI guard tests + 5 migration tests, lint/YAML/diff PASS. GitHub CI Лёва не запускал/не проверял.

Original P4 runtime/browser source не менялся с b0e096b. Его прежние full local lint/typecheck/build, 19 targeted Vitest, 6 Chromium groups и isolated anti-drift evidence не выдавать за прогоны нового head. Coordinator требует свежие applicable gates на f976dee.

Handoff context: WORKFLOW.md и заключительный раздел stages/P4-ACCEPTANCE.md. Следующая Мира: corrected-head full applicable source/blast-radius review → exact-head CI/acceptance. P4 HOLD до её PASS; P5 не начат. После PASS назначение P5 Лёве сохраняется. Автор P4/P5 не является независимым final technical reviewer собственной работы.

Workspace /workspace/work/p4, feature/ui-progress-preview-p4; service worktree /workspace/work/service369. Dist/node_modules symlink/__pycache__ — local artifacts, не коммитить. Canonical PLAN/D-06–D-09 сохраняются: общий production UI/routes/handlers + typed test infrastructure, только GitHub/браузер, durable save необязателен; SQL/WASM/backend parity не вводить.
