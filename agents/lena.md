Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Full whole-PR correction 1 / ACTIVE ASSIGNMENT

Назначен один indivisible correction cycle для #399 на reviewed base `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`.

Главный task file: `stages/FULL-WHOLE-PR-CORRECTION-1.md`.

Нужно закрыть все 12 current-task finding IDs одним stable author handoff:
- P3-F01/F02;
- P4-F01/F02;
- P5-F01/F02;
- P7-F01;
- P10-F01;
- P13-F01/F02/F03/F04.

P13-F01/F02 — обязательные test companions к source roots; P13-F03/F04 — самостоятельные current quality/coverage findings.

Не входят в correction:
- P14-F01 — process/exact-head constraint для будущего P18;
- P10-D01 — отдельный docs drift;
- любые Stage-6 external/deploy/secrets/OAuth/GitHub App/production действия;
- User AI и Admin/Moderation AI.

Author exit: один stable exact #399 head, полный changed-path list, mapping всех 12 IDs к изменениям/tests, full same-class/blast-radius census, доступный локальный self-check и известные ограничения. Не запускать и не анализировать GitHub CI/acceptance. После handoff STOP: следующий gate — P17 fresh correction verification Миры.
