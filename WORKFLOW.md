# WORKFLOW.md — текущее оперативное состояние

## Текущий этап и назначения

- Служебный PR #369, **не merge**. Канонический технический план — PLAN.md.
- Delivery: stacked P0 → P1 → P2 → P3 → P4 → P5, затем merge владельцем и P6.
- **Активно: P4 coordinator checkpoint → Мира.** Исполнитель Лёва завершил bounded реализацию и авторскую самопроверку; Draft #418 exact `cc1e577d867cbd17b30eeb04cb082a0b9a5e5190`.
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
| P4 | #418 / cc1e577d867cbd17b30eeb04cb082a0b9a5e5190 | author self-check complete; Mira checkpoint pending |

P3 принят по управляющему [сообщению Миры](https://github.com/iliya1947/vico-forum/pull/369#issuecomment-7360646210); Лёва не проверял результаты GitHub CI. Superseded P2/P3 operational snapshots доступны в Git history этого файла до service commit 61b8b4b и stages/P3-*-CORRECTION.md; они не являются текущим HOLD.

## P4 handoff и следующий шаг

- Полный bounded diff: 5 commits / 13 files / +855 −29: P4 browser/build checks, CI exact-head correction и scoped P4-F01 lifecycle fixture correction.
- Current P4-F01 author self-check cc1e577: full unit suite 298/298 files / 3840/3840 tests PASS; весь interaction-файл 59/59 PASS; full typecheck, targeted lint и diff checks PASS. Только один test-файл +7 −2, исходные команды/assertions/timeouts сохранены.
- Источник доказательств, команды, ограничения и source-review checklist — stages/P4-ACCEPTANCE.md. Это author self-check, не независимая проверка и не coordinator PASS.
- Последний пакет Миры P4-F01 закрыт авторской correction: в jsdom наблюдалась замена post-Note v4 более ранней фоновой revalidation с v3. Сценарий теперь использует hidden document с восстановлением getter, сохраняя явные реальные activity POSTs. Нужен новый полный применимый corrected-head source/blast-radius review Миры, затем fresh run:ci и run:acceptance. P4 HOLD до coordinator PASS; подробный диагноз/границы — заключительный раздел stages/P4-ACCEPTANCE.md.
- При findings вернуть Лёве один полный correction package после завершения всех доступных проверок scope.
- После **P4 coordinator PASS → P5 Лёва**. Это уже зафиксированное прямое назначение разработчика, повторный выбор реализатора не нужен.
- Лёва не запускает других агентов. Разработчик только подключает следующего агента; технический контекст уже зафиксирован здесь.

## Оставшийся маршрут

P4 coordinator PASS → P5 (Лёва: atomic cutover, удаление old parallel preview, main-only publication/source metadata и final CI wiring) → fold stack в первый implementation PR → final author self-check → whole-feature coordinator review Миры → независимая техническая проверка другим назначенным проверяющим, поскольку Лёва участвовал в реализации → merge владельцем → P6 deployed Pages smoke и отдельный documentation closeout.

No production/Stage-6 activation. Служебный #369 никогда не merge.
