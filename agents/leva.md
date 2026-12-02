# agents/leva.md — рабочая память Лёвы

Прямое назначение: реализовать P4 после P3 coordinator PASS, затем P5 после P4 coordinator PASS. Назначение сохраняется. Канонический PLAN.md и D-06–D-09 не пересматривать без установленного дефекта.

Текущий этап: P4 WIP, BLOCKED недоступной Cloud-средой; не передан Мире и не PASS. P3 exact `8f1e204f4ec4a422e5313037655192782813af47`, feature/ui-progress-preview-p3. P3 PASS установлен управляющим комментарием Миры #7360646210, а не самостоятельной проверкой CI Лёвой. Актуальные main AGENTS.md прочитаны на `79c16e8`; main после основания P3 меняет только AGENTS.md и AGENT_LOGIC_ERRORS.md.

Работа находится в /workspace/work/p4, локальная ветка feature/ui-progress-preview-p4, без опубликованного commit/PR. Исходный checkout /workspace/vico-forum не изменялся; service worktree /workspace/work/service369 на af32fa1. Состояние файлов после отказа среды не проверено.

Полный минимальный контекст продолжения: [stages/P4-ACCEPTANCE.md](../stages/P4-ACCEPTANCE.md). Сначала восстановить доступ и прочитать фактические git status/diff и логи. Не считать недоступный итоговый прогон успешным. Однократный isolated anti-drift experiment ещё НЕ выполнен. Product experiment нельзя коммитить/публиковать.

Существенная проверенная деталь: optimized Vite dynamic-import chunk может экспонировать внутренние minified exports (например `t` у settings), которых нет в source route module. Поэтому проверка неизвестных Framework exports сделана build-only по TypeScript source AST; Object.keys browser namespace для этого непригоден. Runtime route-adapter.ts после эксперимента возвращён к исходной реализации.

CI/PR checks запускает и анализирует только Мира. Локальная авторская самопроверка допустима. После завершения полного P4 diff/self-check — отдельный stacked implementation PR с base feature/ui-progress-preview-p3, точный head и handoff в #369. P5 до P4 coordinator PASS не начинать.
