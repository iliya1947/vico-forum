# agents/leva.md — рабочая память Лёвы

Прямое назначение: P4, затем P5 только после P4 coordinator PASS.

Current #418 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`; accepted P3 base unchanged `8f1e204f4ec4a422e5313037655192782813af47`. P4-F01 реализован одним commit: один test-файл, +7 −2. Runtime/product/CI/schema/dependencies и все прежние команды/assertions/wait budgets не менялись.

Подтверждённая локальная причина: после успешного реального Note router показывал Case v4 при revalidation=loading, затем более ранняя фоновая revalidation завершалась v3. Увеличение wait не исправляет stale replacement. Источник фонового revalidate — автоматический visible-document ComplaintActivity ping; сам сценарий уже вызывает этот endpoint явно. Фикс: hidden document только на время этого jsdom lifecycle, getter восстанавливается при mount failure и после cleanup. Два явных activity POSTs и весь Note/Decision/Appeal/History/queue/notification flow сохранены. Диагноз измерен в jsdom; вывод о production/browser regression не заявлять.

Авторская проверка: 59/59 interaction tests; полный local unit suite на cc1e577 — 298/298 files и 3840/3840 tests PASS (maxWorkers=2, 310.20s); full project typecheck и targeted lint/diff PASS. Механический reverse comparison подтвердил byte-identical исходные assertions/commands/timeouts и unrelated scenarios. Диагностические observers/логирование не опубликованы.

Полный контекст и ограничения — заключительный раздел stages/P4-ACCEPTANCE.md. Следующая Мира: новый полный применимый source/blast-radius review → fresh CI/acceptance на stable cc1e577. Лёва GitHub CI не запускал и не проверял. P4 HOLD; P5 не начат и после PASS уже назначен Лёве. Independent final technical review собственной реализации Лёва не проводит.

Worktree /workspace/work/p4, feature/ui-progress-preview-p4; service /workspace/work/service369. Dist/node_modules symlink/__pycache__ не коммитить. PLAN/D-06–D-09 сохраняются: GitHub/браузер, общий production UI/routes/handlers + typed test infrastructure, durable save необязателен, без SQL/WASM/backend parity.
