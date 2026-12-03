# WORKFLOW.md — текущее оперативное состояние

## Текущий этап и назначения

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- Delivery: stacked P0 → P1 → P2 → P3 → P4 → P5, затем merge владельцем и P6.
- **Активно: P4 coordinator checkpoint → Мира.** Исполнитель Лёва завершил bounded реализацию и авторскую самопроверку; Draft #418 exact `b0e096b117d7b7d757893f90d42381b8b0607a3b`.
- Base #418: feature/ui-progress-preview-p3 exact `8f1e204f4ec4a422e5313037655192782813af47` (#412).
- Cloud blocker снят: та же среда восстановлена, локальные файлы сохранены, итоговые проверки завершены. P4 код опубликован; handoff — stages/P4-ACCEPTANCE.md.
- **P4 coordinator PASS пока не заявлен. P5 не начат.**

## Принятое основание stack

| Этап | PR / exact head | Статус |
|---|---|---|
| P0 | #373 / b91adfc256dccc5a0179d173d3221fb7d5961c78 | coordinator PASS |
| P1 | #375 / 2d6224010eed6dd55026ee91c061447245ea4909 | coordinator PASS |
| P2 | #385 / 57637a768ce71161289b20c7e088a9e54c19b015 | whole-stage coordinator PASS, B1–B15 завершены |
| P3 | #412 / 8f1e204f4ec4a422e5313037655192782813af47 | coordinator PASS Миры, comment #7360646210 |
| P4 | #418 / b0e096b117d7b7d757893f90d42381b8b0607a3b | author self-check complete; Mira checkpoint pending |

P3 принят по управляющему [сообщению Миры](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210); Лёва не проверял результаты GitHub CI. Superseded P2/P3 operational snapshots доступны в Git history этого файла до service commit 61b8b4b и stages/P3-*-CORRECTION.md; они не являются текущим HOLD.

## P4 handoff и следующий шаг

- Полный bounded diff: 3 commits / 10 files / +741, только browser acceptance, build guards и соответствующий workflow.
- Author local checks на exact head: release build, full lint (0 errors, одно прежнее warning), full project typecheck, 5 targeted files / 19 tests; 6/6 Chromium acceptance groups с нулём page errors/unexpected network; isolated shared-code anti-drift experiment PASS, disposable checkout удалён.
- Источник доказательств, команды, ограничения и source-review checklist — stages/P4-ACCEPTANCE.md. Это author self-check, не независимая проверка и не coordinator PASS.
- Мира завершила bounded source/blast-radius review original #418 head `b0e096b…`: 3/3 PASS. P4 browser acceptance `46999534761` на exact head SUCCESS (6/6, zero page errors/unexpected network). P4 HOLD: общий `run:ci` label-path в `.github/workflows/ci.yml` default-checkout'ит PR merge ref и не удовлетворяет exact-head gate AGENTS. Correction → Лёва; после нового head Мира повторяет применимый review и PR gates.
- При findings вернуть Лёве один полный correction package после завершения всех доступных проверок scope.
- После **P4 coordinator PASS → P5 Лёва**. Это уже зафиксированное прямое назначение разработчика, повторный выбор реализатора не нужен.
- Лёва не запускает других агентов. Разработчик только подключает следующего агента; технический контекст уже зафиксирован здесь.

## Оставшийся маршрут

P4 coordinator PASS → P5 (Лёва: atomic cutover, удаление old parallel preview, main-only publication/source metadata и final CI wiring) → fold stack в первый implementation PR → final author self-check → whole-feature coordinator review Миры → независимая техническая проверка другим назначенным проверяющим, поскольку Лёва участвовал в реализации → merge владельцем → P6 deployed Pages smoke и отдельный documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
