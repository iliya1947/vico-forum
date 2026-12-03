# WORKFLOW.md — текущее оперативное состояние

## Coordinator source gates

Final implementation #373 stable exact:

`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`

1. **Part 1/3 full correction recheck — SOURCE PASS.**
   - Evidence: `stages/FINAL-CORRECTION-COORDINATOR-PART1-R2.md`.
2. **Part 2/3 whole-feature source/blast-radius review P0–P5 — SOURCE PASS.**
   - Evidence: `stages/FINAL-CORRECTION-COORDINATOR-PART2.md`.
   - Open current-task findings: **0**.

Актуальный main к завершению Part 2: `f40bc6e76cad778b2cf768e22d03c7d269beae61`. Его движение после PR base затрагивает только `AGENT_LOGIC_ERRORS.md`; implementation/source-of-truth drift для #369 отсутствует.

External current-Stage observation остаётся прежним: RU privileged-header long-name overflow на 703/704 px, воспроизводимый на unchanged main и не являющийся defect #369.

## Следующий отдельный gate

**Mira Part 3/3 — fresh exact-head CI/acceptance на `f2b8443b…`.**

До отдельной команды разработчика Part 3 не запускать.

После Part 3 PASS → independent whole-feature review Марком на том же stable exact head → owner merge → P6 deployed Pages/source-SHA smoke → documentation closeout.

#373 остаётся open/draft. Служебный #369 никогда не merge.
